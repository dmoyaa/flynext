import { randomBytes } from 'node:crypto';

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function generateBookingCode(): string {
  return Array.from(randomBytes(8), byte => alphabet[byte & 31]).join('');
}
