import { expect, it } from '@jest/globals';
import type { RealtimeEvent } from '../../src/realtime/realtime-events';
import { connectTwoClients } from '../helpers/socket-clients';
import { createUs1Fixture, waitForUs1 } from '../helpers/us1-fixture';

type FlightUpdated = Extract<RealtimeEvent, { name: 'flight.updated' }>['payload'];

it('difunde el cambio del administrador a la sala pública flights', async () => {
  const f = await createUs1Fixture(['CLIENT', 'CLIENT', 'ADMIN']);
  try {
    await f.start();
    const { sockets: [visitor], close } = await connectTwoClients(f.url);
    try {
      const events: FlightUpdated[] = [];
      visitor.on('flight.updated', event => { if (event.flightId === f.flight.id) events.push(event); });
      expect(await visitor.timeout(1500).emitWithAck('subscribe:flights')).toEqual({ ok: true });
      expect((await f.http(`${f.flightPath}/status`, 'PATCH', 2, { status: 'DELAYED' })).status).toBe(200);
      await waitForUs1(() => events.length > 0, 'la actualización de vuelo');
      expect(events).toEqual([expect.objectContaining({
        status: 'DELAYED', displayStatus: 'DELAYED', soldOut: false, seatVersion: f.flight.seatVersion + 1,
      })]);
    } finally {
      close();
    }
  } finally {
    await f.dispose();
  }
});

it('difunde el paso a Agotado y la disponibilidad recuperada', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start();
    const { sockets: [visitor], close } = await connectTwoClients(f.url);
    try {
      const events: FlightUpdated[] = [];
      visitor.on('flight.updated', event => { if (event.flightId === f.flight.id) events.push(event); });
      expect(await visitor.timeout(1500).emitWithAck('subscribe:flights')).toEqual({ ok: true });
      const expiry = new Date(Date.now() + 60_000);
      await f.seedLock(0, f.seatIds.slice(0, 3), expiry);
      await f.seedLock(1, f.seatIds.slice(3, 5), expiry);
      const last = f.seatIds[5];
      expect((await f.lock([last], 0)).status).toBe(200);
      await waitForUs1(() => events.length >= 1, 'Agotado');
      expect(events[0]).toMatchObject({
        soldOut: true, displayStatus: 'SOLD_OUT', availableSeats: 0, seatVersion: f.flight.seatVersion + 1,
      });
      expect((await f.releaseSeat(last, 0)).status).toBe(200);
      await waitForUs1(() => events.length >= 2, 'la disponibilidad recuperada');
      expect(events[1]).toMatchObject({
        soldOut: false, displayStatus: 'SCHEDULED', availableSeats: 1, seatVersion: f.flight.seatVersion + 2,
      });
    } finally {
      close();
    }
  } finally {
    await f.dispose();
  }
});
