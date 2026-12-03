import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { mapAuthError } from '../../core/auth/auth-error';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorSummaryComponent } from '../../shared/error-summary.component';
import { FlightStatusBadgeComponent } from '../../shared/flight-status-badge.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { FlightApiService } from '../flight/flight-api.service';
import { flightDateTime } from '../flight/flight-data';
import type { FlightQuery, FlightSummary } from '../flight/flight-data';
import { FlightList } from '../flight/flight-list.service';
import { FlightSearchFormComponent } from '../flight/flight-search-form.component';
import { FlightStatusSummaryComponent } from './flight-status-summary.component';

type FlightStatus = FlightSummary['status'];

@Component({
  selector: 'app-admin',
  providers: [FlightList],
  imports: [
    RouterLink, ConfirmDialogComponent, EmptyStateComponent, ErrorSummaryComponent,
    FlightStatusBadgeComponent, SkeletonComponent, FlightSearchFormComponent, FlightStatusSummaryComponent,
  ],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent {
  protected readonly list = inject(FlightList);
  private readonly api = inject(FlightApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly confirmDialog = viewChild.required<ConfirmDialogComponent>('confirmDialog');
  private readonly drafts = signal<Record<string, FlightStatus>>({});

  protected readonly pending = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly dialogFlight = signal('');
  protected readonly activeSelections = signal(0);
  protected readonly cancelMessage = computed(() => {
    const count = this.activeSelections();
    return `En este momento hay ${count} ${count === 1 ? 'selección activa' : 'selecciones activas'}. Al cancelar se liberarán los bloqueos vigentes. Las reservas confirmadas se mantienen. Esta acción no se puede deshacer.`;
  });

  protected date(value: string): string { return flightDateTime.format(new Date(value)); }
  protected selected(flight: FlightSummary): FlightStatus { return this.drafts()[flight.id] ?? flight.status; }

  protected search(query: FlightQuery): void {
    this.drafts.set({});
    this.actionError.set(null);
    this.list.search(query);
  }

  protected select(flight: FlightSummary, event: Event): void {
    const status = (event.target as HTMLSelectElement).value;
    if (status === 'SCHEDULED' || status === 'DELAYED' || status === 'CANCELLED') {
      this.drafts.update(drafts => ({ ...drafts, [flight.id]: status }));
    }
  }

  protected async apply(flight: FlightSummary): Promise<void> {
    const status = this.selected(flight);
    if (!this.list.ready() || this.pending() || flight.status === 'CANCELLED' || status === flight.status) return;
    this.pending.set(flight.id);
    this.actionError.set(null);
    try {
      if (status === 'CANCELLED') {
        const preview = await firstValueFrom(this.api.cancellationPreview(flight.id).pipe(takeUntilDestroyed(this.destroyRef)));
        this.dialogFlight.set(flight.flightNumber);
        this.activeSelections.set(preview.activeSelections);
        if (!await this.confirmDialog().open() || !this.list.ready()) return;
      }
      const updated = await firstValueFrom(this.api.changeStatus(flight.id, status).pipe(takeUntilDestroyed(this.destroyRef)));
      this.list.update(updated.id, updated);
      this.drafts.update(drafts => {
        const { [flight.id]: _applied, ...remaining } = drafts;
        return remaining;
      });
    } catch (error) {
      if (!this.destroyRef.destroyed) this.actionError.set(mapAuthError(error).message);
    } finally {
      if (!this.destroyRef.destroyed) this.pending.set(null);
    }
  }
}
