import { afterEach, beforeEach, expect, it } from '@jest/globals';
import { createUs1Fixture } from '../helpers/us1-fixture';

let fixture: Awaited<ReturnType<typeof createUs1Fixture>> | undefined;

beforeEach(async () => {
  fixture = await createUs1Fixture(['CLIENT', 'CLIENT', 'ADMIN']);
  await fixture.start();
});
afterEach(async () => {
  await fixture?.dispose();
  fixture = undefined;
});

it('revierte el bloqueo completo si uno de los asientos es ajeno', async () => {
  const f = fixture!;
  const [available, blocked] = f.seatIds;
  await f.seedLock(1, [blocked], new Date(Date.now() + 60_000));
  const result = await f.lock([available, blocked], 0);
  expect(result).toMatchObject({
    status: 409, body: { error: { code: 'SEAT_UNAVAILABLE', details: { unavailableSeatIds: [blocked] } } },
  });
  expect(await f.prisma.flightSeat.findUnique({ where: { id: available } })).toMatchObject({ status: 'AVAILABLE' });
  expect(await f.prisma.selection.count({ where: { flightId: f.flight.id, userId: f.users[0].id } })).toBe(0);
});

it('rechaza los asientos ocupados', async () => {
  const f = fixture!;
  const [occupied] = f.seatIds;
  await f.prisma.flightSeat.update({ where: { id: occupied }, data: { status: 'OCCUPIED' } });
  expect(await f.lock([occupied], 0)).toMatchObject({ status: 409, body: { error: { code: 'SEAT_UNAVAILABLE' } } });
  expect(await f.prisma.flightSeat.findUnique({ where: { id: occupied } })).toMatchObject({ status: 'OCCUPIED' });
});

it('mantiene el máximo configurable al ampliar una selección', async () => {
  const f = fixture!;
  expect((await f.lock(f.seatIds.slice(0, 4), 0)).status).toBe(200);
  expect(await f.lock([f.seatIds[4]], 0)).toMatchObject({
    status: 422, body: { error: { code: 'SEAT_LIMIT_EXCEEDED', details: { max: 4 } } },
  });
  expect(await f.prisma.flightSeat.count({ where: { flightId: f.flight.id, status: 'LOCKED' } })).toBe(4);
});

it('rechaza bloquear en un vuelo cancelado', async () => {
  const f = fixture!;
  await f.prisma.flight.update({ where: { id: f.flight.id }, data: { status: 'CANCELLED' } });
  expect(await f.lock([f.seatIds[0]], 0)).toMatchObject({ status: 409, body: { error: { code: 'FLIGHT_CANCELLED' } } });
});

it.each([[undefined, 401, 'UNAUTHENTICATED'], [2, 403, 'FORBIDDEN_ROLE']] as const)(
  'rechaza clientes sin acceso de compra (%s)',
  async (index, status, code) => {
    const f = fixture!;
    expect(await f.lock([f.seatIds[0]], index)).toMatchObject({ status, body: { error: { code } } });
    expect(await f.prisma.flightSeat.count({ where: { flightId: f.flight.id, status: 'LOCKED' } })).toBe(0);
  },
);

it('amplía la misma selección activa sin cambiar expiresAt', async () => {
  const f = fixture!;
  const [first, second] = f.seatIds;
  const initial = await f.lock([first], 0);
  expect(initial.status).toBe(200);
  const where = { flightId: f.flight.id, userId: f.users[0].id, status: 'ACTIVE' as const };
  const before = await f.prisma.selection.findFirstOrThrow({ where });
  expect(await f.lock([second], 0)).toMatchObject({
    status: 200, body: { id: before.id, status: 'ACTIVE', seatIds: expect.arrayContaining([first, second]) },
  });
  const active = await f.prisma.selection.findMany({ where });
  expect(active).toHaveLength(1);
  expect(active[0]).toMatchObject({ id: before.id, expiresAt: before.expiresAt });
  expect(await f.prisma.flightSeat.count({
    where: { flightId: f.flight.id, selectionId: before.id, lockExpiresAt: before.expiresAt },
  })).toBe(2);
});
