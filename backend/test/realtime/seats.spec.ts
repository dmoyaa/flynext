import { expect, it } from '@jest/globals';
import { connectTwoClients } from '../helpers/socket-clients';
import { createUs1Fixture, waitForUs1 } from '../helpers/us1-fixture';
import type { RealtimeEvent } from '../../src/realtime/realtime-events';

type Payload<Name> = Extract<RealtimeEvent, { name: Name }>['payload'];

it('envía bloqueo, liberación y expiración versionados a dos clientes y avisa solo al dueño', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start({ ttl: 2, sweep: 100 });
    const { sockets: [owner, observer], close } = await connectTwoClients(f.url, [f.tokens[0], f.tokens[1]]);
    try {
      const room = { flightId: f.flight.id };
      const [seatId] = f.seatIds;
      const seen: Payload<'seats.changed'>[] = [];
      const ownerEnded: Payload<'selection.ended'>[] = [];
      const observerEnded: Payload<'selection.ended'>[] = [];
      observer.on('seats.changed', event => seen.push(event));
      owner.on('selection.ended', event => ownerEnded.push(event));
      observer.on('selection.ended', event => observerEnded.push(event));
      for (const socket of [owner, observer]) {
        expect(await socket.timeout(1500).emitWithAck('subscribe:flight', room)).toEqual({ ok: true });
      }
      expect((await f.lock([seatId], 0)).status).toBe(200);
      await waitForUs1(() => seen.some(event => event.reason === 'LOCKED'), 'el evento LOCKED');
      expect(seen[0]).toMatchObject({
        ...room, seatVersion: f.flight.seatVersion + 1, reason: 'LOCKED',
        seats: [expect.objectContaining({ id: seatId, status: 'LOCKED', lockedByUserId: f.users[0].id })],
      });
      expect((await f.releaseAll(0)).status).toBe(204);
      await waitForUs1(() => seen.some(event => event.reason === 'RELEASED'), 'el evento RELEASED');
      expect(seen[1]).toMatchObject({ ...room, seatVersion: f.flight.seatVersion + 2, reason: 'RELEASED' });

      expect((await f.lock([seatId], 0)).status).toBe(200);
      const selection = await f.prisma.selection.findFirstOrThrow({ where: { flightId: f.flight.id, status: 'ACTIVE' } });
      const newcomers = await connectTwoClients(f.url);
      try {
        const [visitor] = newcomers.sockets;
        expect(await visitor.timeout(1500).emitWithAck('subscribe:flight', room)).toEqual({ ok: true });
        expect(await visitor.timeout(1500).emitWithAck('subscribe:dashboard', room)).toEqual({ ok: false, code: 'UNAUTHENTICATED' });
        const snapshot = await f.http(`${f.flightPath}/seats`);
        expect(snapshot).toMatchObject({
          status: 200, body: { seatVersion: f.flight.seatVersion + 3,
            seats: expect.arrayContaining([expect.objectContaining({ id: seatId, status: 'LOCKED', mine: false })]) },
        });
      } finally {
        newcomers.close();
      }
      await waitForUs1(() => seen.some(event => event.reason === 'EXPIRED') && ownerEnded.length > 0, 'la expiración y su aviso privado');
      expect(seen.find(event => event.reason === 'EXPIRED')).toMatchObject({
        ...room, seatVersion: f.flight.seatVersion + 4, seats: [expect.objectContaining({ id: seatId, status: 'AVAILABLE' })],
      });
      expect(ownerEnded).toEqual([{
        ...room, selectionId: selection.id, seatVersion: f.flight.seatVersion + 4, reason: 'EXPIRED',
      }]);
      expect(observerEnded).toEqual([]);
    } finally {
      close();
    }
  } finally {
    await f.dispose();
  }
}, 10_000);
