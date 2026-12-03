import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_ORIGIN } from '../../core/auth/api-origin';
import type { FlightDetail } from '../flight/flight-data';
import type { PaymentInput } from './payment-validation';

export interface Ticket {
  code: string;
  flight: Omit<FlightDetail, 'aircraft'>;
  seats: Array<{ seatCode: string; passengerName: string }>;
  seatCount: number;
  totalAmount: number;
  currency: 'COP';
  cardLast4: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class BookingApiService {
  private readonly http = inject(HttpClient);
  private readonly origin = inject(API_ORIGIN);

  confirm(selectionId: string, passengers: { seatId: string; name: string }[], payment: PaymentInput) {
    const url = new URL(`/api/selections/${encodeURIComponent(selectionId)}/confirm`, this.origin);
    return this.http.post<Ticket>(url.href, { passengers, payment });
  }

  ticket(code: string) {
    const url = new URL(`/api/bookings/${encodeURIComponent(code)}`, this.origin);
    return this.http.get<Ticket>(url.href);
  }
}
