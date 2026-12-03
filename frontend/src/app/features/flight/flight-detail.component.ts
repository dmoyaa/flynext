import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, distinctUntilChanged, firstValueFrom, forkJoin, map, of, switchMap } from 'rxjs';
import type { Observable } from 'rxjs';
import { mapAuthError } from '../../core/auth/auth-error';
import { safeReturnUrl } from '../../core/auth/auth.guards';
import { AuthService } from '../../core/auth/auth.service';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { ErrorSummaryComponent } from '../../shared/error-summary.component';
import { FlightStatusBadgeComponent } from '../../shared/flight-status-badge.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { FlightApiService } from './flight-api.service';
import { applySeatEvent, cop, flightDateTime, flightTime } from './flight-data';
import type { FlightDetail, Seat, SeatMap, Selection } from './flight-data';
import { SeatLegendComponent } from './seat-legend.component';
import { SeatMapComponent } from './seat-map.component';
import { SelectionPanelComponent } from './selection-panel.component';
import type { SelectionTiming } from './selection-countdown.component';

@Component({
  selector: 'app-flight-detail',
  imports: [
    RouterLink, FlightStatusBadgeComponent, ErrorSummaryComponent, SkeletonComponent,
    SeatLegendComponent, SeatMapComponent, SelectionPanelComponent, ConfirmDialogComponent,
  ],
  template: `
    <header class="flight-heading">
      <div class="flight-summary">
        <h1 tabindex="-1">Elige tus asientos</h1>
        @if (flight(); as detail) {
          <p class="route">
            {{ detail.origin }} <span class="route-line" aria-hidden="true"></span><span class="sr-only"> a </span> {{ detail.destination }}
          </p>
          <p class="flight-meta">
            <code>{{ detail.flightNumber }}</code> · {{ formatDate(detail.departureAt) }}–{{ formatTime(detail.arrivalAt) }}
          </p>
        }
      </div>
      @if (flight(); as detail) {
        <app-flight-status-badge [status]="detail.status" [soldOut]="detail.soldOut" />
        <div class="flight-fare">
          <img src="assets/aircraft-profile.svg" width="300" height="78" alt="" />
          <p>{{ formatFare(detail.fare) }} por asiento</p>
        </div>
      }
    </header>

    @if (flight()?.status === 'CANCELLED') {
      <p class="banner cancelled" role="status">Vuelo cancelado: no se pueden seleccionar asientos.</p>
    }
    @if (seatMap() && !synchronized() && !loadError() && flight()?.status !== 'CANCELLED') {
      <p class="banner" role="status">Los asientos pueden estar desactualizados. Las acciones se habilitarán al sincronizar.</p>
    }
    @if (loadError(); as message) {
      <app-error-summary [message]="message" [retryable]="true" (retry)="retry()" />
    }

    <div class="layout">
      <section class="seat-panel" aria-labelledby="map-title">
        <h2 id="map-title">Mapa de asientos</h2>
        <app-seat-legend />
        @if (actionError(); as message) {
          <app-error-summary [message]="message" />
        }
        @if (flight() && seatMap()) {
          <app-seat-map [flightNumber]="flight()!.flightNumber" [letters]="letters()" [seats]="seatMap()!.seats"
            [disabled]="!canInteract()" [pendingSeat]="pending()" (seatActivated)="choose($event)" />
          <p class="occupancy">{{ seatMap()!.counts.available }} de {{ seatMap()!.counts.total }} asientos disponibles</p>
        } @else if (!loadError()) {
          <app-skeleton variant="seats" label="Cargando mapa de asientos" />
        }
      </section>

      <div class="selection">
        @if (flight() && seatMap() && auth.user()?.role !== 'ADMIN') {
          <app-selection-panel [flightId]="flightId()" [fare]="flight()!.fare"
            [seats]="ownSeats()" [disabled]="!canInteract() || pending() !== null" [timing]="timing()"
            (remove)="choose($event)" (releaseAll)="releaseAll()" />
        }
        <a class="dashboard-link" [routerLink]="['/flights', flightId(), 'dashboard']">Ver ocupación del vuelo</a>
      </div>
    </div>

    <app-confirm-dialog #loginDialog heading="Inicia sesión para seleccionar asientos"
      message="Usa tu cuenta para bloquear un asiento en este vuelo." confirmLabel="Iniciar sesión" />
    <dialog class="selection-notice" [open]="notice() !== null" aria-label="Selección liberada"
      aria-describedby="selection-notice-text" (keydown.escape)="notice.set(null)">
      <p id="selection-notice-text" role="status">{{ notice() }}</p>
      <button type="button" (click)="notice.set(null)">Cerrar aviso</button>
    </dialog>
  `,
  styles: `
    :host { display: grid; gap: var(--space-4); }
    .flight-heading {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: start;
      gap: var(--space-2) var(--space-4);
      padding: clamp(var(--space-4), 3vw, var(--space-8));
      background: var(--color-primary);
      color: var(--color-on-primary);
      border-radius: var(--radius-card);
      --scheduled-badge-bg: var(--color-accent);
      --scheduled-badge-color: var(--color-primary);
    }
    h1 { margin: 0; font-size: clamp(2.35rem, 4vw, 3.375rem); }
    h1:focus-visible { outline-color: var(--color-accent); }
    .flight-summary { grid-column: 1 / -1; }
    .route {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-3);
      margin: var(--space-2) 0;
      font: 600 clamp(2.5rem, 4vw, 3.25rem)/1 var(--font-display);
    }
    .route-line {
      position: relative;
      inline-size: clamp(1.25rem, 5vw, 3.25rem);
      border-block-start: 1px solid var(--color-accent);
    }
    .route-line::after {
      content: '';
      position: absolute;
      inset: -3px 0 auto auto;
      inline-size: 5px;
      block-size: 5px;
      border-radius: 50%;
      background: var(--color-accent);
    }
    .flight-meta, .flight-fare p { margin: 0; font-size: var(--text-caption); }
    .flight-meta { color: var(--color-on-dark-muted); }
    .flight-fare { grid-row: 2; grid-column: 1; color: var(--color-accent); font-weight: 700; }
    .flight-fare img { display: none; }
    .occupancy { color: var(--color-muted); font-variant-numeric: tabular-nums; }
    @media (min-width: 51rem) {
      .flight-heading { grid-template-columns: minmax(0, 1fr) minmax(12rem, 22rem) auto; }
      .flight-summary, .flight-fare { grid-row: 1; }
      .flight-summary { grid-column: 1; }
      app-flight-status-badge { grid-column: 3; }
      .flight-fare { grid-column: 2; align-self: end; }
      .flight-fare img { display: block; max-inline-size: 100%; block-size: auto; }
    }

    .layout { display: grid; gap: var(--space-4); align-items: start; }
    .seat-panel {
      display: grid;
      gap: var(--space-4);
      min-inline-size: 0;
      padding: var(--space-3);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-surface);
    }
    .seat-panel h2, .occupancy, .banner { margin: 0; }
    .selection { display: grid; gap: var(--space-2); }
    .dashboard-link { display: inline-flex; justify-self: start; align-items: center; min-block-size: 44px; }

    .banner {
      padding: var(--space-2) var(--space-3);
      color: var(--color-warn);
      background: var(--color-warn-bg);
      border: var(--border-width) solid currentColor;
      border-radius: var(--radius-control);
    }
    .cancelled { color: var(--color-error); background: var(--color-error-bg); }

    .selection-notice[open] {
      position: fixed;
      z-index: 2;
      inset: auto var(--space-4) var(--space-4) auto;
      max-inline-size: min(24rem, calc(100% - 2 * var(--space-4)));
      margin: 0;
      padding: var(--space-4);
      color: var(--color-ink);
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-card);
    }
    .selection-notice p { margin-block: 0 var(--space-2); }
    .selection-notice button {
      min-block-size: 44px;
      padding-inline: var(--space-3);
      background: var(--color-surface);
      color: var(--color-primary);
      border: var(--border-width) solid currentColor;
      border-radius: var(--radius-control);
    }

    @media (min-width: 64rem) {
      .layout { grid-template-columns: minmax(0, 2fr) minmax(17rem, 1fr); }
      .seat-panel { padding: var(--space-6); }
      .selection { position: sticky; inset-block-start: 8rem; }
    }
  `,
})
export class FlightDetailComponent {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(FlightApiService);
  private readonly realtime = inject(RealtimeService);
  private readonly router = inject(Router);
  private readonly loginDialog = viewChild.required<ConfirmDialogComponent>('loginDialog');
  private watchers = new Subscription();
  private selectionId: string | null = null;
  private readonly mapReady = signal(false);
  private readonly flightReady = signal(false);

  protected readonly flightId = signal('');
  protected readonly flight = signal<FlightDetail | null>(null);
  protected readonly seatMap = signal<SeatMap | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly pending = signal<string | null>(null);
  protected readonly timing = signal<SelectionTiming | null>(null);
  protected readonly letters = computed(() => this.flight()?.aircraft.seatLetters.split('') ?? []);
  protected readonly ownSeats = computed(() => this.seatMap()?.seats.filter(seat => seat.mine) ?? []);
  protected readonly synchronized = computed(() => {
    const state = this.realtime.connection();
    return (state === 'connected' || state === 'reconnected') && this.mapReady() && this.flightReady();
  });
  protected readonly canInteract = computed(() =>
    this.synchronized() && this.flight()?.status !== 'CANCELLED' && this.auth.user()?.role !== 'ADMIN' &&
    (!this.auth.token() || this.auth.user() !== null),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.watchers.unsubscribe());
    inject(ActivatedRoute).paramMap.pipe(
      map(params => params.get('id') ?? ''),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(id => {
      this.flightId.set(id);
      this.flight.set(null);
      this.seatMap.set(null);
      this.pending.set(null);
      this.setSelection(null);
      this.actionError.set(null);
      this.notice.set(null);
      this.watchFlight(id);
    });
    this.realtime.selectionEnded.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event.flightId !== this.flightId() || (this.selectionId && event.selectionId !== this.selectionId)) return;
      this.setSelection(null);
      this.notice.set(event.reason === 'EXPIRED'
        ? 'Tu selección ha caducado y los asientos se han liberado.'
        : 'El vuelo ha sido cancelado y tu selección se ha liberado.');
    });
  }

  protected formatDate(value: string): string { return flightDateTime.format(new Date(value)); }
  protected formatTime(value: string): string { return flightTime.format(new Date(value)); }
  protected formatFare(fare: number): string { return cop.format(fare); }

  protected retry(): void { this.watchFlight(this.flightId()); }

  protected async choose(seat: Seat): Promise<void> {
    if (!this.canInteract() || this.pending() || (seat.status !== 'AVAILABLE' && !seat.mine)) return;
    if (!this.auth.user()) {
      const currentUrl = safeReturnUrl(this.router.url);
      if (await this.loginDialog().open()) {
        await this.router.navigate(['/login'], { queryParams: { returnUrl: currentUrl } });
      }
      return;
    }
    const id = this.flightId();
    await this.mutate(id, seat.id, seat.mine ? this.api.releaseSeat(id, seat.id) : this.api.lock(id, seat.id), seat);
  }

  protected async releaseAll(): Promise<void> {
    if (!this.canInteract() || this.pending() || this.auth.user()?.role !== 'CLIENT' || !this.ownSeats().length) return;
    const id = this.flightId();
    await this.mutate(id, 'release-all', this.api.releaseAll(id));
  }

  private watchFlight(id: string): void {
    this.watchers.unsubscribe();
    this.watchers = new Subscription();
    this.mapReady.set(false);
    this.flightReady.set(false);
    this.loadError.set(null);
    const room = { kind: 'flight', flightId: id } as const;

    this.watchers.add(this.realtime.watch({
      room, event: 'flight.updated', loadSnapshot: () => this.api.detail(id),
      versions: detail => [[id, detail.seatVersion]],
    }).subscribe(update => {
      switch (update.kind) {
        case 'snapshot':
          this.flight.set(update.snapshot);
          this.flightReady.set(true);
          break;
        case 'event':
          this.flight.update(detail => detail && update.event.seatVersion > detail.seatVersion ? {
            ...detail, status: update.event.status, displayStatus: update.event.displayStatus,
            soldOut: update.event.soldOut, availableSeats: update.event.availableSeats, seatVersion: update.event.seatVersion,
          } : detail);
          break;
        case 'error':
          this.loadError.set(mapAuthError(update.error).message);
          this.flightReady.set(false);
          break;
        default:
          this.flightReady.set(false);
      }
      if (this.synchronized()) this.loadError.set(null);
    }));

    this.watchers.add(this.realtime.watch({
      room, event: 'seats.changed',
      loadSnapshot: () => forkJoin({
        seats: this.api.seats(id),
        selection: this.auth.currentUser().pipe(switchMap(user => user?.role === 'CLIENT' ? this.api.selection(id) : of(null))),
      }),
      versions: ({ seats }) => [[id, seats.seatVersion]],
    }).subscribe(update => {
      switch (update.kind) {
        case 'snapshot':
          this.seatMap.set(update.snapshot.seats);
          this.setSelection(update.snapshot.selection);
          this.mapReady.set(true);
          break;
        case 'event':
          this.seatMap.update(snapshot => snapshot ? applySeatEvent(snapshot, update.event, this.auth.user()?.id) : null);
          break;
        case 'error':
          this.loadError.set(mapAuthError(update.error).message);
          this.mapReady.set(false);
          break;
        default:
          this.mapReady.set(false);
      }
      if (this.synchronized()) this.loadError.set(null);
    }));

    if (this.realtime.connection() === 'disconnected' || this.realtime.connection() === 'connecting') {
      this.watchers.add(forkJoin({ flight: this.api.detail(id), seats: this.api.seats(id) }).subscribe({
        next: ({ flight, seats }) => {
          if (!this.flight()) this.flight.set(flight);
          if (!this.seatMap()) this.seatMap.set(seats);
        },
        error: error => {
          if (!this.synchronized()) this.loadError.set(mapAuthError(error).message);
        },
      }));
    }
  }

  private setSelection(selection: Selection | null): void {
    this.selectionId = selection?.id ?? null;
    this.timing.set(selection?.seatIds.length ? { expiresAt: selection.expiresAt, serverTime: selection.serverTime } : null);
  }

  private async mutate(id: string, key: string, request: Observable<Selection | null>, seat?: Seat): Promise<void> {
    const token = this.auth.token();
    this.pending.set(key);
    this.actionError.set(null);
    try {
      const selection = await firstValueFrom(request);
      if (this.flightId() === id && this.auth.token() === token) this.setSelection(selection);
    } catch (error) {
      if (this.flightId() !== id) return;
      const mapped = mapAuthError(error);
      const max = mapped.details['max'];
      const message = mapped.code === 'SEAT_UNAVAILABLE' && seat
        ? `El asiento ${seat.seatCode} acaba de ser tomado por otro cliente. Elige otro.`
        : mapped.code === 'SEAT_LIMIT_EXCEEDED' && typeof max === 'number'
          ? `Máximo ${max} asientos por reserva.`
          : mapped.message;
      this.actionError.set(message);
      if (['SEAT_UNAVAILABLE', 'SEAT_NOT_IN_SELECTION', 'SELECTION_NOT_FOUND', 'FLIGHT_CANCELLED'].includes(mapped.code)) {
        this.retry();
      }
    } finally {
      if (this.flightId() === id) this.pending.set(null);
    }
  }
}
