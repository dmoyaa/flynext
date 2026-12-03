import type { FlightStatus, SeatStatus } from '../generated/prisma/client';

type DisplayStatus = 'SCHEDULED' | 'DELAYED' | 'CANCELLED' | 'SOLD_OUT';

interface FlightEvent {
  flightId: string;
  seatVersion: number;
}

export type RealtimeEvent =
  | {
    name: 'seats.changed';
    payload: FlightEvent & {
      reason: 'LOCKED' | 'RELEASED' | 'EXPIRED' | 'FLIGHT_CANCELLED' | 'CONFIRMED';
      seats: Array<{ id: string; seatCode: string; status: SeatStatus; lockedByUserId: string | null }>;
    };
  }
  | {
    name: 'occupancy.changed';
    payload: FlightEvent & {
      counts: { available: number; locked: number; occupied: number; total: number };
      displayStatus: DisplayStatus;
    };
  }
  | {
    name: 'flight.updated';
    payload: FlightEvent & {
      status: FlightStatus;
      soldOut: boolean;
      displayStatus: DisplayStatus;
      availableSeats: number;
    };
  }
  | {
    name: 'selection.ended';
    userId: string;
    payload: FlightEvent & { selectionId: string; reason: 'EXPIRED' | 'FLIGHT_CANCELLED' };
  };
