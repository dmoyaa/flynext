import { expect, it } from '@jest/globals';
import { confirm, confirmationBody } from '../helpers/confirmation-fixture';
import { connectTwoClients } from '../helpers/socket-clients';
import { createUs1Fixture, waitForUs1 } from '../helpers/us1-fixture';
import type { RealtimeEvent } from '../../src/realtime/realtime-events';

type SeatsChanged = Extract<RealtimeEvent, { name: 'seats.changed' }>['payload'];

it('notifica al segundo cliente los asientos ocupados tras confirmar', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start();
    const ids = f.seatIds.slice(0, 2);
    const selection = await f.seedLock(0, ids, new Date(Date.now() + 30_000));
    const { sockets: [owner, observer], close } = await connectTwoClients(f.url, [f.tokens[0], f.tokens[1]]);
    try {
      const seen: SeatsChanged[] = [];
      observer.on('seats.changed', event => seen.push(event));
      for (const socket of [owner, observer]) {
        expect(await socket.timeout(1500).emitWithAck('subscribe:flight', { flightId: f.flight.id })).toEqual({ ok: true });
      }
      expect((await confirm(f, selection.id, confirmationBody(ids))).status).toBe(201);
      await waitForUs1(() => seen.some(event => event.reason === 'CONFIRMED'), 'el evento CONFIRMED');
      expect(seen).toEqual([expect.objectContaining({
        flightId: f.flight.id, seatVersion: f.flight.seatVersion + 1, reason: 'CONFIRMED',
        seats: expect.arrayContaining(ids.map(id => expect.objectContaining({ id, status: 'OCCUPIED', lockedByUserId: null }))),
      })]);
      expect(await f.http(`${f.flightPath}/seats`, 'GET', 1)).toMatchObject({
        status: 200, body: { counts: { locked: 0, occupied: 2, total: f.seatIds.length } },
      });
    } finally {
      close();
    }
  } finally {
    await f.dispose();
  }
});
