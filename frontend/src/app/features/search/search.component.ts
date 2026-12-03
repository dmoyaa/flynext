import { Component, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorSummaryComponent } from '../../shared/error-summary.component';
import { FlightStatusBadgeComponent } from '../../shared/flight-status-badge.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { cop, flightTime } from '../flight/flight-data';
import type { FlightSummary } from '../flight/flight-data';
import { FlightList } from '../flight/flight-list.service';
import { FlightSearchFormComponent } from '../flight/flight-search-form.component';

const searchDate = new Intl.DateTimeFormat('es-CO', {
  weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/Bogota',
});

@Component({
  selector: 'app-search',
  providers: [FlightList],
  imports: [RouterLink, EmptyStateComponent, ErrorSummaryComponent, FlightStatusBadgeComponent, SkeletonComponent, FlightSearchFormComponent],
  templateUrl: './search.component.html',
  styleUrl: './search.component.css',
})
export class SearchComponent {
  protected readonly list = inject(FlightList);
  private readonly filters = viewChild.required<FlightSearchFormComponent>('filters');

  protected date(value: string): string { return searchDate.format(new Date(`${value}T12:00:00Z`)); }
  protected time(value: string): string { return flightTime.format(new Date(value)); }
  protected money(value: number): string { return cop.format(value); }
  protected chooseDate(): void { this.filters().focusDate(); }
  protected duration(flight: FlightSummary): string {
    const minutes = Math.round((Date.parse(flight.arrivalAt) - Date.parse(flight.departureAt)) / 60_000);
    const hours = Math.floor(minutes / 60);
    return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
  }
}
