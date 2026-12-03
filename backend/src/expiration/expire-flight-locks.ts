import { Prisma } from '../generated/prisma/client';
import type { RealtimeEvent } from '../realtime/realtime-events';

type SeatsChanged = Extract<RealtimeEvent, { name: 'seats.changed' }>;
type SelectionEnded = Extract<RealtimeEvent, { name: 'selection.ended' }>;
export type ChangedSeat = SeatsChanged['payload']['seats'][number];

export async function expireFlightLocks(tx: Prisma.TransactionClient, flightId: string) {
  const expired = await tx.$queryRaw<{ id: string; userId: string }[]>`
    SELECT id, user_id AS "userId"
    FROM selection
    WHERE flight_id = ${flightId}::uuid AND status = 'ACTIVE' AND expires_at <= clock_timestamp()
    ORDER BY id
    FOR UPDATE
  `;
  if (expired.length === 0) return null;

  const ids = expired.map(({ id }) => id);
  const seats = await tx.$queryRaw<ChangedSeat[]>`
    UPDATE flight_seat
    SET status = 'AVAILABLE', selection_id = NULL, locked_by_user_id = NULL, lock_expires_at = NULL
    WHERE flight_id = ${flightId}::uuid AND status = 'LOCKED'
      AND selection_id IN (${Prisma.join(ids.map(id => Prisma.sql`${id}::uuid`))})
    RETURNING id, seat_code AS "seatCode", status, locked_by_user_id AS "lockedByUserId"
  `;
  await tx.selection.updateMany({ where: { id: { in: ids } }, data: { status: 'EXPIRED' } });

  const { seatVersion } = await tx.flight.findUniqueOrThrow({
    where: { id: flightId }, select: { seatVersion: true },
  });
  const seatsChanged: SeatsChanged = {
    name: 'seats.changed',
    payload: { flightId, seatVersion, reason: 'EXPIRED', seats },
  };
  const ended: SelectionEnded[] = expired.map(selection => ({
    name: 'selection.ended',
    userId: selection.userId,
    payload: { flightId, seatVersion, selectionId: selection.id, reason: 'EXPIRED' },
  }));
  return { seatsChanged, ended };
}
