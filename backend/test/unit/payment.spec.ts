import { describe, expect, it } from '@jest/globals';
import { validateSimulatedPayment } from '../../src/bookings/payment';

const now = new Date('2026-12-02T16:00:00Z');
const valid = { cardNumber: '4111 1111 1111 1111', expiry: '12/26', cvv: '123', holderName: 'Titular de prueba' };

describe('pago simulado (D-47)', () => {
  it.each([
    ['4222222222222', '2222'],
    ['4111 1111 1111 1111', '1111'],
    ['4000000000000000006', '0006'],
  ])('acepta números Luhn entre 13 y 19 dígitos y extrae los últimos cuatro', (cardNumber, cardLast4) => {
    expect(validateSimulatedPayment({ ...valid, cardNumber }, now)).toEqual({ cardLast4 });
  });

  it.each([
    ['cardNumber', '400000000002'],
    ['cardNumber', '40000000000000000002'],
    ['cardNumber', '4111111111111112'],
    ['cardNumber', '4111 1111 1111 11AA'],
    ['expiry', '11/26'],
    ['expiry', '00/27'],
    ['expiry', '13/27'],
    ['expiry', '1/27'],
    ['cvv', '12'],
    ['cvv', '12345'],
    ['cvv', '12A'],
    ['holderName', '   '],
  ] as const)('rechaza %s inválido (%s) y reporta el campo', (field, value) => {
    expect(() => validateSimulatedPayment({ ...valid, [field]: value }, now)).toThrow(expect.objectContaining({
      code: 'INVALID_PAYMENT_DATA',
      details: { fields: expect.arrayContaining([field]) },
    }));
  });

  it('acepta un CVV de cuatro dígitos y el mes de vencimiento vigente', () => {
    expect(validateSimulatedPayment({ ...valid, cvv: '1234' }, now)).toEqual({ cardLast4: '1111' });
  });

  it('simula el rechazo de la tarjeta especial', () => {
    expect(() => validateSimulatedPayment({ ...valid, cardNumber: '4000 0000 0000 0002' }, now))
      .toThrow(expect.objectContaining({ code: 'PAYMENT_REJECTED' }));
  });
});
