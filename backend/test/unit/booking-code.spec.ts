import { expect, it } from '@jest/globals';
import { generateBookingCode } from '../../src/bookings/booking-code';

it('genera códigos de ocho caracteres con el alfabeto base32 Crockford', () => {
  for (let index = 0; index < 64; index++) {
    expect(generateBookingCode()).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
  }
});
