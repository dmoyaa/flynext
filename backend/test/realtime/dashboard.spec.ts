import { expect, it } from '@jest/globals';
import type { RealtimeEvent } from '../../src/realtime/realtime-events';
import { confirm, confirmationBody } from '../helpers/confirmation-fixture';
import { connectTwoClients } from '../helpers/socket-clients';
import { createUs1Fixture, waitForUs1 } from '../helpers/us1-fixture';

type OccupancyChanged = Extract<RealtimeEvent, { name: 'occupancy.changed' }>['payload'];

it('publica los conteos después de bloquear, liberar, expirar y confirmar, solo al cliente autenticado', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start({ sweep: 100 });
    const { sockets: [visitor, observer], close } = await connectTwoClients(f.url, [undefined, f.tokens[1]]);
    try {
      const payload = { flightId: f.flight.id };
      const events: OccupancyChanged[] = [];
      const publicEvents: OccupancyChanged[] = [];
      observer.on('occupancy.changed', event => events.push(event));
      visitor.on('occupancy.changed', event => publicEvents.push(event));
      expect(await visitor.timeout(1500).emitWithAck('subscribe:dashboard', payload)).toEqual({ ok: false, code: 'UNAUTHENTICATED' });
      expect(await observer.timeout(1500).emitWithAck('subscribe:dashboard', payload)).toEqual({ ok: true });

      async function expectEvent(index: number, locked: number, occupied: number) {
        await waitForUs1(() => events.length > index, `el evento de ocupación ${index + 1}`);
        expect(events[index]).toMatchObject({
          ...payload, seatVersion: f.flight.seatVersion + index + 1,
          counts: { available: f.seatIds.length - locked - occupied, locked, occupied, total: f.seatIds.length },
        });
      }
      const [seat] = f.seatIds;
      expect((await f.lock([seat], 0)).status).toBe(200);
      await expectEvent(0, 1, 0);
      expect((await f.releaseAll(0)).status).toBe(204);
      await expectEvent(1, 0, 0);
      await f.seedLock(0, [seat], new Date(Date.now() - 1000));
      await expectEvent(2, 0, 0);
      const selection = await f.seedLock(0, [seat], new Date(Date.now() + 60_000));
      expect((await confirm(f, selection.id, confirmationBody([seat]))).status).toBe(201);
      await expectEvent(3, 0, 1);
      expect(publicEvents).toEqual([]);
    } finally {
      close();
    }
  } finally {
    await f.dispose();
  }
}, 10_000);
