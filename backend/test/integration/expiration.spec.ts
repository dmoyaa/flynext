import { expect, it } from '@jest/globals';
import { connectTwoClients } from '../helpers/socket-clients';
import { createUs1Fixture, waitForUs1 } from '../helpers/us1-fixture';

type Fixture = Awaited<ReturnType<typeof createUs1Fixture>>;

async function expectExpired(fixture: Fixture, selectionId: string, seatId: string) {
  expect(await fixture.prisma.selection.findUnique({ where: { id: selectionId } })).toMatchObject({ status: 'EXPIRED' });
  expect(await fixture.prisma.flightSeat.findUnique({ where: { id: seatId } })).toMatchObject({
    status: 'AVAILABLE', selectionId: null, lockedByUserId: null, lockExpiresAt: null,
  });
}

it('libera el asiento mediante el barrido periódico', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start({ sweep: 100 });
    const [seatId] = f.seatIds;
    const selection = await f.seedLock(0, [seatId], new Date(Date.now() - 1000));
    await waitForUs1(async () => (await f.prisma.selection.findUnique({ where: { id: selection.id } }))?.status === 'EXPIRED', 'el barrido');
    await expectExpired(f, selection.id, seatId);
  } finally {
    await f.dispose();
  }
}, 10_000);

it('libera selecciones vencidas al arrancar, antes del primer intervalo', async () => {
  const f = await createUs1Fixture();
  try {
    const [seatId] = f.seatIds;
    const selection = await f.seedLock(0, [seatId], new Date(Date.now() - 1000));
    await f.start({ sweep: 60_000 });
    await expectExpired(f, selection.id, seatId);
  } finally {
    await f.dispose();
  }
}, 10_000);

it('reasigna un asiento vencido en el siguiente bloqueo sin esperar al barrido', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start({ sweep: 60_000 });
    const [seatId] = f.seatIds;
    const prior = await f.seedLock(0, [seatId], new Date(Date.now() - 1000));
    const result = await f.lock([seatId], 1);
    expect(result).toMatchObject({ status: 200, body: { seatIds: [seatId] } });
    expect(await f.prisma.selection.findUnique({ where: { id: prior.id } })).toMatchObject({ status: 'EXPIRED' });
    expect(await f.prisma.flightSeat.findUnique({ where: { id: seatId } })).toMatchObject({
      status: 'LOCKED', lockedByUserId: f.users[1].id,
    });
  } finally {
    await f.dispose();
  }
}, 10_000);

it('conserva el bloqueo al desconectar al dueño hasta su vencimiento', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start({ ttl: 2, sweep: 100 });
    const { sockets, close } = await connectTwoClients(f.url, [f.tokens[0], f.tokens[1]]);
    try {
      const [seatId] = f.seatIds;
      expect((await f.lock([seatId], 0)).status).toBe(200);
      const selection = await f.prisma.selection.findFirstOrThrow({ where: { flightId: f.flight.id, status: 'ACTIVE' } });
      sockets[0].disconnect();
      expect(await f.lock([seatId], 1)).toMatchObject({ status: 409, body: { error: { code: 'SEAT_UNAVAILABLE' } } });
      await waitForUs1(async () => (await f.prisma.selection.findUnique({ where: { id: selection.id } }))?.status === 'EXPIRED', 'la expiración tras desconectar');
      await expectExpired(f, selection.id, seatId);
    } finally {
      close();
    }
  } finally {
    await f.dispose();
  }
}, 10_000);
