import { expect, it } from '@jest/globals';
import { confirm, confirmationBody } from '../helpers/confirmation-fixture';
import { createUs1Fixture, waitForUs1 } from '../helpers/us1-fixture';

it('permite las transiciones del administrador y mantiene Cancelado como estado final', async () => {
  const f = await createUs1Fixture(['CLIENT', 'CLIENT', 'ADMIN']);
  try {
    await f.start();
    const path = `${f.flightPath}/status`;
    expect(await f.http(path, 'PATCH', 0, { status: 'DELAYED' })).toMatchObject({
      status: 403, body: { error: { code: 'FORBIDDEN_ROLE' } },
    });
    for (const status of ['DELAYED', 'SCHEDULED', 'CANCELLED']) {
      expect(await f.http(path, 'PATCH', 2, { status })).toMatchObject({
        status: 200, body: { status, displayStatus: status },
      });
    }
    expect(await f.http(path, 'PATCH', 2, { status: 'SCHEDULED' })).toMatchObject({
      status: 409, body: { error: { code: 'INVALID_FLIGHT_TRANSITION' } },
    });
    expect(await f.prisma.flight.findUnique({ where: { id: f.flight.id } })).toMatchObject({
      status: 'CANCELLED', seatVersion: f.flight.seatVersion + 3,
    });
  } finally {
    await f.dispose();
  }
});

it('cancela las selecciones, libera los bloqueos y conserva el asiento ocupado y su boleto', async () => {
  const f = await createUs1Fixture(['CLIENT', 'CLIENT', 'ADMIN']);
  try {
    await f.start();
    const [occupied, first, second, extra] = f.seatIds;
    const expiry = new Date(Date.now() + 60_000);
    const booked = await f.seedLock(0, [occupied], expiry);
    expect((await confirm(f, booked.id, confirmationBody([occupied]))).status).toBe(201);
    const before = await f.prisma.booking.findUniqueOrThrow({ where: { selectionId: booked.id }, include: { seats: true } });
    const previousSeat = await f.prisma.flightSeat.findUniqueOrThrow({ where: { id: occupied } });
    const firstSelection = await f.seedLock(0, [first], expiry);
    const secondSelection = await f.seedLock(1, [second], expiry);

    expect(await f.http(`${f.flightPath}/status`, 'PATCH', 2, { status: 'CANCELLED' })).toMatchObject({
      status: 200, body: { status: 'CANCELLED', availableSeats: f.seatIds.length - 1 },
    });
    const ids = [firstSelection.id, secondSelection.id];
    expect(await f.prisma.selection.count({ where: { id: { in: ids }, status: 'CANCELLED' } })).toBe(2);
    expect(await f.prisma.flightSeat.count({ where: {
      id: { in: [first, second] }, status: 'AVAILABLE', selectionId: null, lockedByUserId: null, lockExpiresAt: null,
    } })).toBe(2);
    expect(await f.prisma.flightSeat.findUnique({ where: { id: occupied } })).toEqual(previousSeat);
    expect(await f.prisma.booking.findUnique({ where: { selectionId: booked.id }, include: { seats: true } })).toEqual(before);
    expect(await f.lock([extra], 1)).toMatchObject({ status: 409, body: { error: { code: 'FLIGHT_CANCELLED' } } });
  } finally {
    await f.dispose();
  }
});

it('liberar o expirar otras selecciones no cambia un asiento ocupado', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start({ sweep: 100 });
    const [occupied, released, expired] = f.seatIds;
    const expiry = new Date(Date.now() + 60_000);
    const booked = await f.seedLock(0, [occupied], expiry);
    expect((await confirm(f, booked.id, confirmationBody([occupied]))).status).toBe(201);
    const before = await f.prisma.flightSeat.findUniqueOrThrow({ where: { id: occupied } });
    await f.seedLock(1, [released], expiry);
    expect((await f.releaseAll(1)).status).toBe(204);
    expect(await f.prisma.flightSeat.findUnique({ where: { id: occupied } })).toEqual(before);
    const expiredSelection = await f.seedLock(1, [expired], new Date(Date.now() - 1000));
    await waitForUs1(async () => (await f.prisma.selection.findUnique({
      where: { id: expiredSelection.id },
    }))?.status === 'EXPIRED', 'la expiración del otro asiento');
    expect(await f.prisma.flightSeat.findUnique({ where: { id: occupied } })).toEqual(before);
  } finally {
    await f.dispose();
  }
});
