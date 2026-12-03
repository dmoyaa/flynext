import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged, forkJoin, map } from 'rxjs';
import { mapAuthError } from '../../core/auth/auth-error';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { ErrorSummaryComponent } from '../../shared/error-summary.component';
import { FlightStatusBadgeComponent } from '../../shared/flight-status-badge.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { FlightApiService } from '../flight/flight-api.service';
import type { FlightDetail, Occupancy } from '../flight/flight-data';

const percent = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 0 });

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, ErrorSummaryComponent, FlightStatusBadgeComponent, SkeletonComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  private readonly api = inject(FlightApiService);
  private readonly realtime = inject(RealtimeService);
  private readonly updates = new Subject<Occupancy['counts'] | null>();
  private watching = new Subscription();
  private readonly synchronized = signal(false);

  protected readonly flightId = signal('');
  protected readonly flight = signal<FlightDetail | null>(null);
  protected readonly occupancy = signal<Occupancy | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly announcement = signal('');
  protected readonly ready = computed(() => {
    const state = this.realtime.connection();
    return this.synchronized() && (state === 'connected' || state === 'reconnected');
  });
  protected readonly status = computed(() => {
    const displayStatus = this.occupancy()?.displayStatus;
    if (!displayStatus || displayStatus === 'SOLD_OUT') return this.flight()?.status ?? 'SCHEDULED';
    return displayStatus;
  });
  protected readonly metrics = computed(() => {
    const counts = this.occupancy()?.counts;
    if (!counts) return [];
    return [
      { state: 'available', label: 'Disponibles', value: counts.available },
      { state: 'locked', label: 'Bloqueados', value: counts.locked },
      { state: 'occupied', label: 'Ocupados', value: counts.occupied },
    ].map(metric => {
      const fraction = counts.total === 0 ? 0 : metric.value / counts.total;
      return { ...metric, width: fraction * 100, percentage: percent.format(fraction) };
    });
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.watching.unsubscribe());
    this.updates.pipe(debounceTime(2000), takeUntilDestroyed()).subscribe(counts => {
      this.announcement.set(counts ? this.describe(counts) : '');
    });
    inject(ActivatedRoute).paramMap.pipe(
      map(params => params.get('id') ?? ''),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(id => {
      this.flightId.set(id);
      this.flight.set(null);
      this.occupancy.set(null);
      this.announcement.set('');
      this.updates.next(null);
      this.watch(id);
    });
  }

  protected retry(): void { this.watch(this.flightId()); }

  protected describe(counts: Occupancy['counts']): string {
    return `${counts.available} disponibles, ${counts.locked} bloqueados y ${counts.occupied} ocupados de ${counts.total} asientos.`;
  }

  private watch(id: string): void {
    this.watching.unsubscribe();
    this.watching = new Subscription();
    this.synchronized.set(false);
    this.error.set(null);
    const snapshot = () => forkJoin({ flight: this.api.detail(id), occupancy: this.api.occupancy(id) });
    this.watching.add(this.realtime.watch({
      room: { kind: 'dashboard', flightId: id },
      event: 'occupancy.changed',
      loadSnapshot: snapshot,
      versions: ({ occupancy }) => [[id, occupancy.seatVersion]],
    }).subscribe(update => {
      switch (update.kind) {
        case 'snapshot':
          this.flight.set(update.snapshot.flight);
          this.setOccupancy(update.snapshot.occupancy);
          this.synchronized.set(true);
          this.error.set(null);
          break;
        case 'event':
          this.setOccupancy(update.event);
          break;
        case 'error':
          this.synchronized.set(false);
          this.error.set(mapAuthError(update.error).message);
          break;
        default:
          this.synchronized.set(false);
          this.updates.next(null);
      }
    }));
    const connection = this.realtime.connection();
    if (!this.occupancy() && (connection === 'connecting' || connection === 'disconnected')) {
      this.watching.add(snapshot().subscribe({
        next: data => {
          if (!this.occupancy()) {
            this.flight.set(data.flight);
            this.occupancy.set(data.occupancy);
          }
        },
        error: error => { if (!this.ready()) this.error.set(mapAuthError(error).message); },
      }));
    }
  }

  private setOccupancy(next: Occupancy): void {
    const previous = this.occupancy();
    if (previous && previous.seatVersion > next.seatVersion) return;
    this.occupancy.set(next);
    if (previous && this.describe(previous.counts) !== this.describe(next.counts)) this.updates.next(next.counts);
  }
}
