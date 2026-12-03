import type { RealtimeEvents } from '../../core/realtime/realtime-client';

type FlightUpdate = RealtimeEvents['flight.updated'];

export interface FlightSummary extends Pick<FlightUpdate, 'status' | 'displayStatus' | 'soldOut' | 'availableSeats' | 'seatVersion'> {
  id: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
  fare: number;
  currency: 'COP';
}

export interface FlightDetail extends FlightSummary {
  aircraft: { code: string; rows: number; seatLetters: string };
}

/** Resumen por estado de `GET /api/flights/summary` (D-69). */
export interface FlightStatusSummary {
  total: number;
  soldOut: number;
  byStatus: Record<FlightSummary['status'], number>;
}

export interface FlightQuery {
  origin: string;
  destination: string;
  date: string;
}

export type Occupancy = RealtimeEvents['occupancy.changed'];

export interface Seat {
  id: string;
  seatCode: string;
  row: number;
  letter: string;
  status: 'AVAILABLE' | 'LOCKED' | 'OCCUPIED';
  mine: boolean;
}

export interface SeatMap {
  flightId: string;
  seatVersion: number;
  seats: Seat[];
  counts: { available: number; locked: number; occupied: number; total: number };
}

export interface Selection {
  id: string;
  flightId: string;
  status: 'ACTIVE';
  seatIds: string[];
  expiresAt: string;
  serverTime: string;
}

export function applySeatEvent(map: SeatMap, event: RealtimeEvents['seats.changed'], userId?: string): SeatMap {
  if (map.flightId !== event.flightId || event.seatVersion <= map.seatVersion) return map;

  const changes = new Map(event.seats.map(seat => [seat.id, seat]));
  const counts = { available: 0, locked: 0, occupied: 0, total: map.seats.length };
  const keys = { AVAILABLE: 'available', LOCKED: 'locked', OCCUPIED: 'occupied' } as const;
  const seats = map.seats.map(seat => {
    const change = changes.get(seat.id);
    const next = change ? {
      ...seat,
      status: change.status,
      mine: change.status === 'LOCKED' && userId !== undefined && change.lockedByUserId === userId,
    } : seat;
    counts[keys[next.status]]++;
    return next;
  });
  return { ...map, seatVersion: event.seatVersion, seats, counts };
}

export function seatState(seat: Seat): 'available' | 'mine' | 'locked' | 'occupied' {
  if (seat.status === 'LOCKED') return seat.mine ? 'mine' : 'locked';
  return seat.status === 'OCCUPIED' ? 'occupied' : 'available';
}

export function moveSeatFocus(rows: readonly Seat[][], seat: Seat, key: string): Seat | undefined {
  const rowIndex = rows.findIndex(row => row.some(item => item.id === seat.id));
  if (rowIndex < 0) return;
  const row = rows[rowIndex];
  const index = row.findIndex(item => item.id === seat.id);
  switch (key) {
    case 'ArrowLeft': return row[index - 1] ?? seat;
    case 'ArrowRight': return row[index + 1] ?? seat;
    case 'Home': return row[0];
    case 'End': return row.at(-1);
    case 'ArrowUp':
      return rows.slice(0, rowIndex).reverse().flat().find(item => item.letter === seat.letter) ?? seat;
    case 'ArrowDown':
      return rows.slice(rowIndex + 1).flat().find(item => item.letter === seat.letter) ?? seat;
    default: return undefined;
  }
}

export const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', currencyDisplay: 'code', minimumFractionDigits: 0, maximumFractionDigits: 0,
});

export const flightDateTime = new Intl.DateTimeFormat('es-CO', {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  hourCycle: 'h23', timeZone: 'America/Bogota',
});

export const flightTime = new Intl.DateTimeFormat('es-CO', {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Bogota',
});
