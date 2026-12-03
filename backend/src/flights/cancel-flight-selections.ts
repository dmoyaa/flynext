import type { ChangedSeat } from '../expiration/expire-flight-locks';
import { Prisma } from '../generated/prisma/client';
import type { RealtimeEvent } from '../realtime/realtime-events';
import type { LockedFlight } from './flight-mutation';

export async function cancelFlightSelections(tx: Prisma.TransactionClient, flight: LockedFlight): Promise<RealtimeEvent[]> {
  const selections = await tx.$queryRaw<{ id: string; userId: string }[]>`
    SELECT id, user_id AS "userId" FROM selection
    WHERE flight_id = ${flight.id}::uuid AND status = 'ACTIVE'
    ORDER BY id
    FOR UPDATE
  `;
  if (!selections.length) return [];

  const ids = selections.map(selection => selection.id);
  const seats = await tx.$queryRaw<ChangedSeat[]>`
    UPDATE flight_seat
    SET status = 'AVAILABLE', selection_id = NULL, locked_by_user_id = NULL, lock_expires_at = NULL
    WHERE flight_id = ${flight.id}::uuid AND status = 'LOCKED'
      AND selection_id IN (${Prisma.join(ids.map(id => Prisma.sql`${id}::uuid`))})
    RETURNING id, seat_code AS "seatCode", status, locked_by_user_id AS "lockedByUserId"
  `;
  await tx.selection.updateMany({ where: { id: { in: ids } }, data: { status: 'CANCELLED' } });

  const version = { flightId: flight.id, seatVersion: flight.seatVersion };
  const events: RealtimeEvent[] = [{
    name: 'seats.changed', payload: { ...version, reason: 'FLIGHT_CANCELLED', seats },
  }];
  for (const { id, userId } of selections) {
    events.push({ name: 'selection.ended', userId, payload: { ...version, selectionId: id, reason: 'FLIGHT_CANCELLED' } });
  }
  return events;
}
