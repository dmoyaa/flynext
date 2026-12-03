import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import type { Subscription } from 'rxjs';
import { mapAuthError } from '../../core/auth/auth-error';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { FlightStatusBadgeComponent } from '../../shared/flight-status-badge.component';
import { FlightApiService } from '../flight/flight-api.service';
import type { FlightQuery, FlightStatusSummary } from '../flight/flight-data';
import { summaryAnnouncement, summaryDescription, summaryFilter } from './status-summary';
import type { SummaryScope } from './status-summary';

/** Resumen de vuelos por estado (D-69). El servidor cuenta; se recarga con cada `flight.updated`. */
@Component({
  selector: 'app-flight-status-summary',
  imports: [FlightStatusBadgeComponent],
  template: `
    <section class="status-summary" aria-labelledby="status-summary-title">
      <div class="summary-head">
        <h2 id="status-summary-title">Resumen de vuelos por estado</h2>
        <fieldset>
          <legend class="sr-only">Vuelos incluidos en el resumen</legend>
          <label><input type="radio" name="summary-scope" [checked]="scope() === 'all'" (change)="scope.set('all')" />
            Todos los vuelos</label>
          <label><input type="radio" name="summary-scope" [checked]="scope() === 'search'" (change)="scope.set('search')" />
            Según la búsqueda</label>
        </fieldset>
      </div>
      <p class="scope-note">{{ description() }}</p>
      @if (error(); as message) {
        <p class="summary-error" role="alert">{{ message }}</p>
      }
      @if (summary(); as current) {
        <ul class="cards">
          <li><app-flight-status-badge status="SCHEDULED" [soldOut]="false" /><strong>{{ current.byStatus.SCHEDULED }}</strong></li>
          <li><app-flight-status-badge status="DELAYED" [soldOut]="false" /><strong>{{ current.byStatus.DELAYED }}</strong></li>
          <li><app-flight-status-badge status="CANCELLED" [soldOut]="false" /><strong>{{ current.byStatus.CANCELLED }}</strong></li>
          <li><app-flight-status-badge status="SCHEDULED" [soldOut]="true" /><strong>{{ current.soldOut }}</strong></li>
        </ul>
        <p class="total">Total <strong>{{ current.total }}</strong> {{ current.total === 1 ? 'vuelo' : 'vuelos' }}.
          Agotado cuenta los vuelos sin asientos disponibles que no están cancelados.</p>
      } @else if (!error()) {
        <p role="status">Cargando resumen…</p>
      }
      <div class="sr-only" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
    </section>
  `,
  styles: `
    .status-summary {
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      margin-block: var(--space-4);
    }
    .summary-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); }
    h2 { margin: 0; }
    fieldset { display: flex; flex-wrap: wrap; gap: var(--space-4); border: 0; margin: 0; padding: 0; }
    fieldset label { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 44px; cursor: pointer; }
    .scope-note, .total { color: var(--color-muted); margin-block: var(--space-2); }
    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
      gap: var(--space-3);
      margin: var(--space-3) 0;
      padding: 0;
      list-style: none;
    }
    .cards li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-control);
      padding: var(--space-3);
    }
    .cards strong { font-size: 1.5rem; font-variant-numeric: tabular-nums; }
    .summary-error { color: var(--color-error); }
  `,
})
export class FlightStatusSummaryComponent {
  readonly query = input.required<FlightQuery>();
  protected readonly scope = signal<SummaryScope>('all');
  protected readonly summary = signal<FlightStatusSummary | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly announcement = signal('');
  protected readonly description = computed(() => summaryDescription(this.scope(), this.query()));
  private readonly api = inject(FlightApiService);
  private readonly realtime = inject(RealtimeService);

  constructor() {
    let subscription: Subscription | undefined;
    inject(DestroyRef).onDestroy(() => subscription?.unsubscribe());
    effect(() => {
      const filter = summaryFilter(this.scope(), this.query());
      untracked(() => {
        subscription?.unsubscribe();
        this.summary.set(null);
        this.announcement.set('');
        let loaded = false;
        // Sin versiones: cada flight.updated provoca una recarga del resumen desde el servidor.
        subscription = this.realtime.watch({
          room: { kind: 'flights' },
          event: 'flight.updated',
          loadSnapshot: () => this.api.statusSummary(filter),
          versions: () => [],
        }).subscribe(update => {
          if (update.kind === 'snapshot') {
            this.summary.set(update.snapshot);
            this.error.set(null);
            if (loaded) this.announcement.set(summaryAnnouncement(update.snapshot));
            loaded = true;
          } else if (update.kind === 'error') {
            this.error.set(mapAuthError(update.error).message);
          }
        });
      });
    });
  }
}
