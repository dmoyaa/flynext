import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { mapAuthError } from '../../core/auth/auth-error';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { FlightApiService } from './flight-api.service';
import type { FlightQuery, FlightSummary } from './flight-data';

export function defaultFlightQuery(): FlightQuery {
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const tomorrow = new Date(`${today}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return { origin: 'BOG', destination: 'MDE', date: tomorrow.toISOString().slice(0, 10) };
}

const displayLabels: Record<FlightSummary['displayStatus'], string> = {
  SCHEDULED: 'Programado', DELAYED: 'Retrasado', CANCELLED: 'Cancelado', SOLD_OUT: 'Agotado',
};

@Injectable()
export class FlightList {
  private readonly api = inject(FlightApiService);
  private readonly realtime = inject(RealtimeService);
  private subscription = new Subscription();
  private readonly rows = signal<FlightSummary[] | null>(null);
  private readonly criteria = signal(defaultFlightQuery());
  private readonly synchronized = signal(false);
  private readonly failure = signal<string | null>(null);
  private readonly liveMessage = signal('');

  readonly flights = this.rows.asReadonly();
  readonly query = this.criteria.asReadonly();
  readonly error = this.failure.asReadonly();
  readonly announcement = this.liveMessage.asReadonly();
  readonly ready = computed(() => {
    const state = this.realtime.connection();
    return this.synchronized() && (state === 'connected' || state === 'reconnected');
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.subscription.unsubscribe());
    this.search(this.query());
  }

  search(query: FlightQuery): void {
    const previous = this.criteria();
    if (query.origin !== previous.origin || query.destination !== previous.destination || query.date !== previous.date) {
      this.rows.set(null);
    }
    this.criteria.set(query);
    this.failure.set(null);
    this.synchronized.set(false);
    this.liveMessage.set('');
    this.subscription.unsubscribe();
    this.subscription = new Subscription();
    this.subscription.add(this.realtime.watch({
      room: { kind: 'flights' },
      event: 'flight.updated',
      ignoreUnlistedFlights: true,
      loadSnapshot: () => this.api.search(query),
      versions: flights => flights.map(flight => [flight.id, flight.seatVersion] as const),
    }).subscribe(update => {
      switch (update.kind) {
        case 'snapshot':
          this.rows.set(update.snapshot);
          this.synchronized.set(true);
          this.failure.set(null);
          break;
        case 'event':
          this.update(update.event.flightId, update.event);
          break;
        case 'error':
          this.failure.set(mapAuthError(update.error).message);
          this.synchronized.set(false);
          break;
        default:
          this.synchronized.set(false);
      }
    }));

    const connection = this.realtime.connection();
    if (!this.rows() && (connection === 'disconnected' || connection === 'connecting')) {
      this.subscription.add(this.api.search(query).subscribe({
        next: flights => { if (!this.rows()) this.rows.set(flights); },
        error: error => { if (!this.ready()) this.failure.set(mapAuthError(error).message); },
      }));
    }
  }

  retry(): void { this.search(this.query()); }

  update(id: string, update: Pick<FlightSummary, 'status' | 'displayStatus' | 'soldOut' | 'availableSeats' | 'seatVersion'>): void {
    const flights = this.rows();
    const current = flights?.find(flight => flight.id === id);
    if (!flights || !current || update.seatVersion <= current.seatVersion) return;

    const status = update.displayStatus !== current.displayStatus;
    const available = update.availableSeats !== current.availableSeats;
    this.rows.set(flights.map(flight => flight.id === id ? {
      ...flight, status: update.status, displayStatus: update.displayStatus, soldOut: update.soldOut,
      availableSeats: update.availableSeats, seatVersion: update.seatVersion,
    } : flight));
    if (status || available) {
      const state = status ? ` ahora ${displayLabels[update.displayStatus]}` : '';
      const count = available ? `: ${update.availableSeats} asientos disponibles` : '';
      this.liveMessage.set(`${current.flightNumber}${state}${count}.`);
    }
  }
}
