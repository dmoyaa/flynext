import 'reflect-metadata';
import { expect, it } from '@jest/globals';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/configure-app';
import { RealtimePublisher } from '../../src/realtime/realtime.publisher';
import { concurrentRequests } from '../helpers/concurrent-requests';
import { connectTwoClients } from '../helpers/socket-clients';

it('ejecuta peticiones HTTP concurrentes y entrega el evento a dos sockets independientes', async () => {
  const app = await NestFactory.create(AppModule, { abortOnError: false, logger: false });
  try {
    configureApp(app);
    await app.listen(0, '127.0.0.1');
    const url = await app.getUrl();
    const responses = await concurrentRequests(url, [{ path: '/api/health' }, { path: '/api/health' }]);
    expect(responses).toEqual([
      { status: 200, body: { status: 'ok' } },
      { status: 200, body: { status: 'ok' } },
    ]);

    const { sockets, close } = await connectTwoClients(url);
    try {
      expect(sockets[0].id).not.toBe(sockets[1].id);
      const payload = {
        flightId: 'infrastructure-test',
        seatVersion: 1,
        status: 'SCHEDULED',
        soldOut: false,
        displayStatus: 'SCHEDULED',
        availableSeats: 1,
      } as const;
      for (const socket of sockets) {
        await expect(socket.timeout(2000).emitWithAck('subscribe:flights')).resolves.toEqual({ ok: true });
      }
      const deliveries = sockets.map(socket => new Promise(resolve => socket.once('flight.updated', resolve)));
      app.get(RealtimePublisher).publish([{ name: 'flight.updated', payload }]);
      await expect(Promise.all(deliveries)).resolves.toEqual([payload, payload]);
    } finally {
      close();
    }
  } finally {
    await app.close();
  }
});
