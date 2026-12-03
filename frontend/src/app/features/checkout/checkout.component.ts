import { DOCUMENT } from '@angular/common';
import {
  Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, distinctUntilChanged, firstValueFrom, forkJoin, map } from 'rxjs';
import { mapAuthError } from '../../core/auth/auth-error';
import { AuthService } from '../../core/auth/auth.service';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { ErrorSummaryComponent } from '../../shared/error-summary.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { FlightApiService } from '../flight/flight-api.service';
import { cop, flightDateTime } from '../flight/flight-data';
import type { FlightDetail, Seat, SeatMap, Selection } from '../flight/flight-data';
import { SelectionCountdownComponent } from '../flight/selection-countdown.component';
import { BookingApiService } from './booking-api.service';
import { formatExpiryInput, invalidPaymentFields, isPaymentField, normalizeExpiry, paymentFields } from './payment-validation';
import type { PaymentField, PaymentInput } from './payment-validation';

interface Checkout {
  flight: FlightDetail;
  selection: Selection;
  seats: Seat[];
}

interface FieldIssue {
  id: string;
  label: string;
  message: string;
}

const expiredMessage = 'Tu selección caducó antes de confirmar. No se ha hecho ninguna reserva.';
const cancelledMessage = 'El vuelo fue cancelado. No se ha hecho ninguna reserva.';

@Component({
  selector: 'app-checkout',
  imports: [RouterLink, ErrorSummaryComponent, SkeletonComponent, SelectionCountdownComponent],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css',
})
export class CheckoutComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly flights = inject(FlightApiService);
  private readonly bookings = inject(BookingApiService);
  private readonly realtime = inject(RealtimeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly summary = viewChild<ElementRef<HTMLElement>>('errorSummary');
  private watcher?: Subscription;

  protected readonly flightId = signal('');
  protected readonly checkout = signal<Checkout | null>(null);
  protected readonly ready = signal(false);
  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly fieldIssues = signal<FieldIssue[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly loadFailure = signal(false);
  protected readonly terminal = signal(false);
  protected readonly waitingForSync = computed(() => this.checkout() !== null && !this.ready() && !this.terminal());
  protected readonly canSubmit = computed(() => {
    const connection = this.realtime.connection();
    return this.ready() && !this.terminal() && !this.submitting() && this.auth.user()?.role === 'CLIENT' &&
      (connection === 'connected' || connection === 'reconnected');
  });
  protected readonly total = computed(() => {
    const checkout = this.checkout();
    return cop.format(checkout ? checkout.seats.length * checkout.flight.fare : 0);
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.watcher?.unsubscribe());
    this.route.paramMap.pipe(
      map(params => params.get('id') ?? ''),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(id => {
      this.flightId.set(id);
      this.checkout.set(null);
      this.submitting.set(false);
      this.error.set(null);
      this.fieldIssues.set([]);
      this.terminal.set(false);
      this.watchSelection(id);
    });
    this.realtime.selectionEnded.pipe(takeUntilDestroyed()).subscribe(event => {
      const current = this.checkout();
      if (current?.selection.id !== event.selectionId || event.flightId !== this.flightId()) return;
      this.endCheckout(event.reason === 'EXPIRED' ? expiredMessage : cancelledMessage);
    });
  }

  protected date(value: string): string { return flightDateTime.format(new Date(value)); }
  protected money(amount: number): string { return cop.format(amount); }
  protected passengerId(seat: Seat): string { return `passenger-${seat.id}`; }

  protected issue(id: string): string | undefined {
    return this.fieldIssues().find(issue => issue.id === id)?.message;
  }

  protected onExpiryInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const deleting = event instanceof InputEvent && event.inputType.startsWith('delete');
    input.value = formatExpiryInput(input.value, deleting);
    this.clearIssue('expiry');
  }

  protected clearIssue(id: string): void {
    this.fieldIssues.update(issues => issues.filter(issue => issue.id !== id));
  }

  protected focusField(event: Event, id: string): void {
    event.preventDefault();
    this.document.getElementById(id)?.focus();
  }

  protected retry(): void {
    this.error.set(null);
    this.watchSelection(this.flightId());
  }

  protected async submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const checkout = this.checkout();
    const form = event.currentTarget;
    if (!checkout || !this.canSubmit() || !(form instanceof HTMLFormElement)) return;

    const fields = new FormData(form);
    const read = (key: string) => String(fields.get(key) ?? '');
    const passengers = checkout.seats.map(seat => ({ seatId: seat.id, name: read(this.passengerId(seat)).trim() }));
    const payment: PaymentInput = {
      cardNumber: read('cardNumber'), expiry: normalizeExpiry(read('expiry')), cvv: read('cvv'), holderName: read('holderName'),
    };
    const missingPassengers = checkout.seats.flatMap((seat, index) => passengers[index].name ? [] : [{
      id: this.passengerId(seat), label: `Asiento ${seat.seatCode}`, message: 'Ingresa el nombre del pasajero.',
    }]);
    const issues = [...missingPassengers, ...invalidPaymentFields(payment).map(field => this.paymentIssue(field))];
    this.error.set(null);
    this.fieldIssues.set(issues);
    if (issues.length) {
      this.focusSummary();
      return;
    }

    const id = this.flightId();
    this.submitting.set(true);
    try {
      const ticket = await firstValueFrom(this.bookings.confirm(checkout.selection.id, passengers, payment).pipe(
        takeUntilDestroyed(this.destroyRef),
      ));
      if (this.flightId() === id && !this.destroyRef.destroyed) {
        form.reset();
        await this.router.navigate(['/bookings', ticket.code], { replaceUrl: true });
      }
    } catch (error) {
      if (this.flightId() === id && !this.destroyRef.destroyed) this.handleConfirmationError(error);
    } finally {
      if (this.flightId() === id && !this.destroyRef.destroyed) this.submitting.set(false);
    }
  }

  private watchSelection(id: string): void {
    this.watcher?.unsubscribe();
    this.ready.set(false);
    this.loading.set(this.checkout() === null);
    this.loadFailure.set(false);
    this.watcher = this.realtime.watch({
      room: { kind: 'flight', flightId: id },
      event: 'seats.changed',
      loadSnapshot: () => forkJoin({
        flight: this.flights.detail(id), seats: this.flights.seats(id), selection: this.flights.selection(id),
      }),
      versions: ({ seats }) => [[id, seats.seatVersion]],
    }).subscribe(update => {
      switch (update.kind) {
        case 'snapshot':
          this.applySnapshot(update.snapshot);
          break;
        case 'event': {
          const current = this.checkout();
          const userId = this.auth.user()?.id;
          if (!this.submitting() && !this.terminal() && current && update.event.seats.some(seat =>
            current.selection.seatIds.includes(seat.id) || seat.lockedByUserId === userId,
          )) this.watchSelection(id);
          break;
        }
        case 'error':
          this.ready.set(false);
          this.loading.set(false);
          this.loadFailure.set(true);
          this.error.set(mapAuthError(update.error).message);
          break;
        default:
          this.ready.set(false);
      }
    });
  }

  private applySnapshot(snapshot: { flight: FlightDetail; seats: SeatMap; selection: Selection | null }): void {
    this.loading.set(false);
    if (snapshot.flight.status === 'CANCELLED') {
      this.endCheckout(cancelledMessage);
      return;
    }
    if (!snapshot.selection?.seatIds.length) {
      this.endCheckout(this.checkout() ? expiredMessage : 'Elige asientos en el mapa antes de confirmar.');
      return;
    }
    const selectedIds = new Set(snapshot.selection.seatIds);
    const seats = snapshot.seats.seats.filter(seat => selectedIds.has(seat.id) && seat.status === 'LOCKED' && seat.mine);
    if (seats.length !== selectedIds.size) {
      this.ready.set(false);
      this.loadFailure.set(true);
      this.error.set('La selección cambió. Vuelve a cargar los asientos antes de confirmar.');
      return;
    }

    this.checkout.set({ flight: snapshot.flight, selection: snapshot.selection, seats });
    if (this.loadFailure()) this.error.set(null);
    this.loadFailure.set(false);
    this.ready.set(!this.terminal());
  }

  private handleConfirmationError(error: unknown): void {
    const mapped = mapAuthError(error);
    if (mapped.code === 'SELECTION_EXPIRED' || mapped.code === 'SELECTION_NOT_ACTIVE' ||
        mapped.code === 'SELECTION_NOT_FOUND') {
      this.endCheckout(expiredMessage);
    } else if (mapped.code === 'FLIGHT_CANCELLED') {
      this.endCheckout(cancelledMessage);
    } else if (mapped.code === 'PAYMENT_REJECTED') {
      this.error.set('El pago fue rechazado. Tus asientos siguen reservados para ti hasta que caduque la selección. Prueba con otra tarjeta.');
    } else if (mapped.code === 'INVALID_PAYMENT_DATA' && Array.isArray(mapped.details['fields'])) {
      this.fieldIssues.set(mapped.details['fields'].filter(isPaymentField).map(field => this.paymentIssue(field)));
      if (!this.fieldIssues().length) this.error.set(mapped.message);
    } else {
      this.error.set(mapped.message);
    }
    this.focusSummary();
  }

  private endCheckout(message: string): void {
    this.terminal.set(true);
    this.ready.set(false);
    this.loading.set(false);
    this.loadFailure.set(false);
    this.error.set(message);
  }

  private paymentIssue(field: PaymentField): FieldIssue {
    return { id: field, label: paymentFields[field].label, message: paymentFields[field].error };
  }

  private focusSummary(): void {
    afterNextRender(() => this.summary()?.nativeElement.focus(), { injector: this.injector });
  }
}
