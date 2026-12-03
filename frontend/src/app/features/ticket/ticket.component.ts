import { DOCUMENT } from '@angular/common';
import { Component, ElementRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, catchError, distinctUntilChanged, map, of, startWith, switchMap, tap } from 'rxjs';
import { mapAuthError } from '../../core/auth/auth-error';
import { ErrorSummaryComponent } from '../../shared/error-summary.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { BookingApiService } from '../checkout/booking-api.service';
import type { Ticket } from '../checkout/booking-api.service';
import { cop, flightDateTime } from '../flight/flight-data';

const bogotaTime = new Intl.DateTimeFormat('es-CO', {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Bogota',
});

@Component({
  selector: 'app-booking-ticket',
  imports: [RouterLink, ErrorSummaryComponent, SkeletonComponent],
  templateUrl: './ticket.component.html',
  styleUrl: './ticket.component.css',
})
export class TicketComponent {
  private readonly bookings = inject(BookingApiService);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly heading = viewChild<ElementRef<HTMLHeadingElement>>('ticketTitle');
  private readonly reload = new Subject<void>();

  protected readonly ticket = signal<Ticket | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(ActivatedRoute).paramMap.pipe(
      map(params => params.get('code') ?? ''),
      distinctUntilChanged(),
      switchMap(code => this.reload.pipe(
        startWith(undefined),
        tap(() => {
          this.ticket.set(null);
          this.error.set(null);
        }),
        switchMap(() => this.bookings.ticket(code).pipe(
          catchError(error => {
            this.error.set(mapAuthError(error).message);
            return of(null);
          }),
        )),
      )),
      takeUntilDestroyed(),
    ).subscribe(ticket => {
      this.ticket.set(ticket);
      if (ticket) {
        afterNextRender(() => this.heading()?.nativeElement.focus(), { injector: this.injector });
      }
    });
  }

  protected departure(value: string): string { return flightDateTime.format(new Date(value)); }
  protected arrival(value: string): string { return bogotaTime.format(new Date(value)); }
  protected amount(value: number): string { return cop.format(value); }
  protected retry(): void { this.reload.next(); }
  protected print(): void { this.document.defaultView?.print(); }
}
