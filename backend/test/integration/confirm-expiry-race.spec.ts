import { setTimeout as delay } from 'node:timers/promises';
import { expect, it } from '@jest/globals';
import { confirm, confirmationBody } from '../helpers/confirmation-fixture';
import { createUs1Fixture } from '../helpers/us1-fixture';

it.each([-20, -5, 5, 20])('confirma completo o libera completo cerca del vencimiento (%i ms)', async offset => {
  const f = await createUs1Fixture();
  try {
    await f.start({ sweep: 25 });
    const ids = f.seatIds.slice(0, 2);
    const [{ now }] = await f.prisma.$queryRaw<{ now: Date }[]>`SELECT clock_timestamp() AS now`;
    const expiresAt = new Date(now.getTime() + 200);
    const selection = await f.seedLock(0, ids, expiresAt);
    await delay(Math.max(0, expiresAt.getTime() + offset - Date.now()));
    const response = await confirm(f, selection.id, confirmationBody(ids));
    expect([201, 409]).toContain(response.status);

    const bookings = await f.prisma.booking.findMany({ where: { selectionId: selection.id }, include: { seats: true } });
    const final = await f.prisma.selection.findUniqueOrThrow({ where: { id: selection.id } });
    const seats = await f.prisma.flightSeat.findMany({ where: { id: { in: ids } } });
    expect(seats).toHaveLength(2);
    for (const seat of seats) {
      expect(seat).toMatchObject({ selectionId: null, lockedByUserId: null, lockExpiresAt: null });
    }
    if (response.status === 201) {
      expect(final.status).toBe('CONFIRMED');
      expect(bookings).toHaveLength(1);
      expect(bookings[0].seats.map(seat => seat.seatId).sort()).toEqual([...ids].sort());
      expect(seats.map(seat => seat.status)).toEqual(['OCCUPIED', 'OCCUPIED']);
    } else {
      expect(response.body).toMatchObject({ error: { code: 'SELECTION_EXPIRED' } });
      expect(final.status).toBe('EXPIRED');
      expect(bookings).toHaveLength(0);
      expect(seats.map(seat => seat.status)).toEqual(['AVAILABLE', 'AVAILABLE']);
    }
  } finally {
    await f.dispose();
  }
}, 10_000);
