import { expect, it } from '@jest/globals';
import { confirm, confirmationBody } from '../helpers/confirmation-fixture';
import { createUs1Fixture, waitForUs1 } from '../helpers/us1-fixture';

it('exige token y permite leer los conteos a clientes y administradores', async () => {
  const f = await createUs1Fixture(['CLIENT', 'CLIENT', 'ADMIN']);
  try {
    await f.start();
    const path = `${f.flightPath}/occupancy`;
    expect(await f.http(path)).toMatchObject({ status: 401, body: { error: { code: 'UNAUTHENTICATED' } } });
    const client = await f.http(path, 'GET', 0);
    expect(client).toMatchObject({
      status: 200, body: {
        flightId: f.flight.id, seatVersion: f.flight.seatVersion, displayStatus: 'SCHEDULED',
        counts: { available: f.seatIds.length, locked: 0, occupied: 0, total: f.seatIds.length },
      },
    });
    expect(await f.http(path, 'GET', 2)).toEqual(client);
  } finally {
    await f.dispose();
  }
});

it('compara el dashboard con E5 tras bloqueo, liberación, expiración, confirmación y cancelación', async () => {
  const f = await createUs1Fixture(['CLIENT', 'CLIENT', 'ADMIN']);
  const [seatId] = f.seatIds;
  try {
    await f.start({ sweep: 100 });
    async function assertCounts(locked: number, occupied: number, displayStatus = 'SCHEDULED') {
      const [map, dashboard] = await Promise.all([
        f.http(`${f.flightPath}/seats`), f.http(`${f.flightPath}/occupancy`, 'GET', 0),
      ]);
      expect(map.status).toBe(200);
      const snapshot = map.body as { seatVersion: number; counts: { available: number; locked: number; occupied: number; total: number } };
      expect(snapshot.counts).toEqual({ available: f.seatIds.length - locked - occupied, locked, occupied, total: f.seatIds.length });
      expect(dashboard).toEqual({ status: 200, body: {
        flightId: f.flight.id, seatVersion: snapshot.seatVersion, counts: snapshot.counts, displayStatus,
      } });
    }

    expect((await f.lock([seatId], 0)).status).toBe(200);
    await assertCounts(1, 0);
    expect((await f.releaseAll(0)).status).toBe(204);
    await assertCounts(0, 0);
    const expired = await f.seedLock(0, [seatId], new Date(Date.now() - 1000));
    await waitForUs1(async () => (await f.prisma.selection.findUnique({ where: { id: expired.id } }))?.status === 'EXPIRED', 'expiración');
    await assertCounts(0, 0);
    const selection = await f.seedLock(0, [seatId], new Date(Date.now() + 60_000));
    expect((await confirm(f, selection.id, confirmationBody([seatId]))).status).toBe(201);
    await assertCounts(0, 1);
    await f.seedLock(1, [f.seatIds[1]], new Date(Date.now() + 60_000));
    expect((await f.http(`${f.flightPath}/status`, 'PATCH', 2, { status: 'CANCELLED' })).status).toBe(200);
    await assertCounts(0, 1, 'CANCELLED');
  } finally {
    await f.dispose();
  }
});
