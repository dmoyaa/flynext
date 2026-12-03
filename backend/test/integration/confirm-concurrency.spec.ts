import { expect, it } from '@jest/globals';
import { concurrentRequests } from '../helpers/concurrent-requests';
import { confirmationBody } from '../helpers/confirmation-fixture';
import { createUs1Fixture } from '../helpers/us1-fixture';

it('crea un solo boleto ante ocho confirmaciones concurrentes y responde el mismo contenido', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start();
    const ids = f.seatIds.slice(0, 2);
    const selection = await f.seedLock(0, ids, new Date(Date.now() + 30_000));
    const responses = await concurrentRequests(f.url, Array.from({ length: 8 }, () => ({
      path: `/api/selections/${selection.id}/confirm`, method: 'POST',
      headers: f.authorization(0), body: confirmationBody(ids),
    })));
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 200, 200, 200, 200, 200, 200, 201]);
    const created = responses.find(response => response.status === 201)!;
    for (const response of responses) expect(response.body).toEqual(created.body);

    const bookings = await f.prisma.booking.findMany({ where: { selectionId: selection.id }, include: { seats: true } });
    expect(bookings).toHaveLength(1);
    expect(bookings[0].seats.map(seat => seat.seatId).sort()).toEqual([...ids].sort());
    expect(await f.prisma.selection.findUnique({ where: { id: selection.id } })).toMatchObject({ status: 'CONFIRMED' });
    expect(await f.prisma.flightSeat.count({ where: { id: { in: ids }, status: 'OCCUPIED', selectionId: null } })).toBe(2);
    expect(await f.prisma.flight.findUnique({ where: { id: f.flight.id } })).toMatchObject({ seatVersion: f.flight.seatVersion + 1 });
  } finally {
    await f.dispose();
  }
});
