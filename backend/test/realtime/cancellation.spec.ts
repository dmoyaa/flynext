import { expect, it } from '@jest/globals';
import { connectTwoClients } from '../helpers/socket-clients';
import { createUs1Fixture, waitForUs1 } from '../helpers/us1-fixture';
import type { RealtimeEvent } from '../../src/realtime/realtime-events';

type Payload<Name> = Extract<RealtimeEvent, { name: Name }>['payload'];

it('avisa al dueño con FLIGHT_CANCELLED y difunde la liberación al cancelar el vuelo (AC-025)', async () => {
  const f = await createUs1Fixture(['CLIENT', 'CLIENT', 'ADMIN']);
  try {
    await f.start();
    const { sockets: [owner, observer], close } = await connectTwoClients(f.url, [f.tokens[0], f.tokens[1]]);
    try {
      const room = { flightId: f.flight.id };
      const seen: Payload<'seats.changed'>[] = [];
      const ownerEnded: Payload<'selection.ended'>[] = [];
      const observerEnded: Payload<'selection.ended'>[] = [];
      observer.on('seats.changed', event => seen.push(event));
      owner.on('selection.ended', event => ownerEnded.push(event));
      observer.on('selection.ended', event => observerEnded.push(event));
      for (const socket of [owner, observer]) {
        expect(await socket.timeout(1500).emitWithAck('subscribe:flight', room)).toEqual({ ok: true });
      }
      const [seatId] = f.seatIds;
      expect((await f.lock([seatId], 0)).status).toBe(200);
      const selection = await f.prisma.selection.findFirstOrThrow({ where: { flightId: f.flight.id, status: 'ACTIVE' } });

      expect((await f.http(`${f.flightPath}/status`, 'PATCH', 2, { status: 'CANCELLED' })).status).toBe(200);
      await waitForUs1(() => ownerEnded.length > 0 && seen.some(event => event.reason === 'FLIGHT_CANCELLED'),
        'el aviso privado de cancelación y la liberación');
      expect(ownerEnded).toEqual([expect.objectContaining({ ...room, selectionId: selection.id, reason: 'FLIGHT_CANCELLED' })]);
      expect(seen.find(event => event.reason === 'FLIGHT_CANCELLED')).toMatchObject({
        ...room, seats: [expect.objectContaining({ id: seatId, status: 'AVAILABLE' })],
      });
      expect(observerEnded).toEqual([]);
    } finally {
      close();
    }
  } finally {
    await f.dispose();
  }
});
