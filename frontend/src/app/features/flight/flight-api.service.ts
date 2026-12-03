import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, of, throwError } from 'rxjs';
import { API_ORIGIN } from '../../core/auth/api-origin';
import { mapAuthError } from '../../core/auth/auth-error';
import type { FlightDetail, FlightQuery, FlightStatusSummary, FlightSummary, Occupancy, SeatMap, Selection } from './flight-data';

@Injectable({ providedIn: 'root' })
export class FlightApiService {
  private readonly http = inject(HttpClient);
  private readonly origin = inject(API_ORIGIN);

  search(query: FlightQuery) {
    return this.http.get<FlightSummary[]>(new URL('/api/flights', this.origin).href, {
      params: { origin: query.origin, destination: query.destination, date: query.date },
    });
  }

  statusSummary(filter: Partial<FlightQuery> = {}) {
    const params: Record<string, string> = {};
    for (const [key, value] of Object.entries(filter)) if (value) params[key] = value;
    return this.http.get<FlightStatusSummary>(new URL('/api/flights/summary', this.origin).href, { params });
  }

  occupancy(flightId: string) {
    return this.http.get<Occupancy>(this.url(flightId, '/occupancy'));
  }

  cancellationPreview(flightId: string) {
    return this.http.get<{ activeSelections: number }>(this.url(flightId, '/status'));
  }

  changeStatus(flightId: string, status: FlightSummary['status']) {
    return this.http.patch<FlightSummary>(this.url(flightId, '/status'), { status });
  }

  detail(flightId: string) {
    return this.http.get<FlightDetail>(this.url(flightId));
  }

  seats(flightId: string) {
    return this.http.get<SeatMap>(this.url(flightId, '/seats'));
  }

  selection(flightId: string) {
    return this.http.get<Selection>(this.url(flightId, '/selection')).pipe(
      catchError(error => {
        const mapped = mapAuthError(error);
        return mapped.code === 'SELECTION_NOT_FOUND' ? of(null) : throwError(() => error);
      }),
    );
  }

  lock(flightId: string, seatId: string) {
    return this.http.post<Selection>(this.url(flightId, '/selection/seats'), { seatIds: [seatId] });
  }

  releaseSeat(flightId: string, seatId: string) {
    return this.http.delete<Selection | null>(this.url(flightId, `/selection/seats/${encodeURIComponent(seatId)}`));
  }

  releaseAll(flightId: string) {
    return this.http.delete<null>(this.url(flightId, '/selection'));
  }

  private url(flightId: string, suffix = ''): string {
    return new URL(`/api/flights/${encodeURIComponent(flightId)}${suffix}`, this.origin).href;
  }
}
