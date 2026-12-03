import { DomainError } from '../common/domain-error';
import { Prisma } from '../generated/prisma/client';
import type { FlightStatus } from '../generated/prisma/client';
import type { RealtimeEvent } from '../realtime/realtime-events';
import { getFlightAvailability } from './display-status';

export interface LockedFlight {
  id: string;
  status: FlightStatus;
  seatVersion: number;
}

export async function lockFlight(tx: Prisma.TransactionClient, flightId: string, rejectCancelled = false) {
  const [flight] = await tx.$queryRaw<LockedFlight[]>`
    UPDATE flight SET seat_version = seat_version + 1, updated_at = clock_timestamp()
    WHERE id = ${flightId}::uuid
      ${rejectCancelled ? Prisma.sql`AND status <> 'CANCELLED'` : Prisma.empty}
    RETURNING id, status, seat_version AS "seatVersion"
  `;
  if (flight) return flight;
  if (rejectCancelled && await tx.flight.findUnique({ where: { id: flightId }, select: { id: true } })) {
    throw new DomainError('FLIGHT_CANCELLED', 'El vuelo está cancelado.');
  }
  throw new DomainError('FLIGHT_NOT_FOUND', 'No encontramos el vuelo solicitado.');
}

export async function flightInventoryEvents(
  tx: Prisma.TransactionClient, flight: LockedFlight, previouslyAvailable: number,
): Promise<RealtimeEvent[]> {
  const rows = await tx.flightSeat.groupBy({
    by: ['status'], where: { flightId: flight.id }, _count: { _all: true },
  });
  const totals = { AVAILABLE: 0, LOCKED: 0, OCCUPIED: 0 };
  for (const row of rows) totals[row.status] = row._count._all;
  const { AVAILABLE: available, LOCKED: locked, OCCUPIED: occupied } = totals;
  const version = { flightId: flight.id, seatVersion: flight.seatVersion };
  const availability = getFlightAvailability(flight.status, available);
  const events: RealtimeEvent[] = [{
    name: 'occupancy.changed',
    payload: {
      ...version,
      counts: { available, locked, occupied, total: available + locked + occupied },
      displayStatus: availability.displayStatus,
    },
  }];
  if (available !== previouslyAvailable) {
    events.push({
      name: 'flight.updated',
      payload: { ...version, ...availability, status: flight.status, availableSeats: available },
    });
  }
  return events;
}
