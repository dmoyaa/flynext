import { inspect } from 'node:util';
import { createUs1Fixture } from './us1-fixture';

type Fixture = Awaited<ReturnType<typeof createUs1Fixture>>;

export function confirmationBody(seatIds: string[]) {
  return {
    passengers: seatIds.map((seatId, index) => ({ seatId, name: `Pasajero de prueba ${index + 1}` })),
    payment: {
      cardNumber: '4111 1111 1111 1111',
      expiry: `12/${String(new Date().getUTCFullYear() + 2).slice(-2)}`,
      cvv: '123',
      holderName: 'Titular de prueba',
    },
  };
}

export function confirm(fixture: Fixture, selectionId: string, body: ReturnType<typeof confirmationBody>, user = 0) {
  return fixture.http(`/api/selections/${selectionId}/confirm`, 'POST', user, body);
}

export function captureTestLogger() {
  const entries: string[] = [];
  const capture = (...args: unknown[]) => {
    entries.push(inspect(args, { depth: 6 }));
  };
  return {
    entries,
    logger: { log: capture, error: capture, warn: capture, debug: capture, verbose: capture, fatal: capture },
  };
}
