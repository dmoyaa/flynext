import { expect, it } from '@jest/globals';
import { createUs1Fixture } from '../helpers/us1-fixture';

it('libera un asiento y marca RELEASED al quitar el último', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start();
    const [first, second] = f.seatIds;
    expect((await f.lock([first, second], 0)).status).toBe(200);
    const selection = await f.prisma.selection.findFirstOrThrow({ where: { flightId: f.flight.id } });
    expect(await f.releaseSeat(first, 0)).toMatchObject({
      status: 200, body: { id: selection.id, status: 'ACTIVE', seatIds: [second] },
    });
    expect((await f.releaseSeat(second, 0)).status).toBe(204);
    expect(await f.prisma.selection.findUnique({ where: { id: selection.id } })).toMatchObject({ status: 'RELEASED' });
    expect(await f.prisma.flightSeat.count({
      where: { id: { in: [first, second] }, status: 'AVAILABLE', selectionId: null, lockExpiresAt: null, lockedByUserId: null },
    })).toBe(2);
  } finally {
    await f.dispose();
  }
});

it('protege los asientos ajenos y permite al dueño liberar todo en una petición', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start();
    const ids = f.seatIds.slice(0, 2);
    expect((await f.lock(ids, 0)).status).toBe(200);
    expect([403, 404, 409]).toContain((await f.releaseSeat(ids[0], 1)).status);
    await f.releaseAll(1);
    const selection = await f.prisma.selection.findFirstOrThrow({ where: { flightId: f.flight.id, userId: f.users[0].id } });
    expect(selection.status).toBe('ACTIVE');
    expect(await f.prisma.flightSeat.count({ where: { id: { in: ids }, selectionId: selection.id, status: 'LOCKED' } })).toBe(2);
    expect((await f.releaseAll(0)).status).toBe(204);
    expect(await f.prisma.selection.findUnique({ where: { id: selection.id } })).toMatchObject({ status: 'RELEASED' });
    expect(await f.prisma.flightSeat.count({
      where: { id: { in: ids }, status: 'AVAILABLE', selectionId: null, lockExpiresAt: null, lockedByUserId: null },
    })).toBe(2);
  } finally {
    await f.dispose();
  }
});
