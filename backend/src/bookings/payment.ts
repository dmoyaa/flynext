import { DomainError } from '../common/domain-error';

export interface SimulatedPayment {
  cardNumber?: unknown;
  expiry?: unknown;
  cvv?: unknown;
  holderName?: unknown;
}

const bogotaMonth = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Bogota', year: 'numeric', month: 'numeric',
});

function validLuhn(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index--) {
    const value = Number(digits[index]) * (double ? 2 : 1);
    sum += value > 9 ? value - 9 : value;
    double = !double;
  }
  return sum % 10 === 0;
}

function validExpiry(expiry: unknown, now: Date): boolean {
  if (typeof expiry !== 'string') return false;
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  const parts = bogotaMonth.formatToParts(now);
  const year = Number(parts.find(part => part.type === 'year')?.value);
  const month = Number(parts.find(part => part.type === 'month')?.value);
  return (2000 + Number(match[2])) * 12 + Number(match[1]) >= year * 12 + month;
}

export function validateSimulatedPayment(payment: SimulatedPayment, now = new Date()): { cardLast4: string } {
  const digits = typeof payment.cardNumber === 'string' ? payment.cardNumber.replace(/[ -]/g, '') : '';
  const fields: string[] = [];
  if (!validLuhn(digits)) fields.push('cardNumber');
  if (!validExpiry(payment.expiry, now)) fields.push('expiry');
  if (typeof payment.cvv !== 'string' || !/^\d{3,4}$/.test(payment.cvv)) fields.push('cvv');
  if (typeof payment.holderName !== 'string' || !payment.holderName.trim()) fields.push('holderName');
  if (fields.length) {
    throw new DomainError('INVALID_PAYMENT_DATA', 'Revisa los datos del pago simulado.', { fields });
  }
  if (digits === '4000000000000002') {
    throw new DomainError('PAYMENT_REJECTED', 'El pago simulado fue rechazado.');
  }
  return { cardLast4: digits.slice(-4) };
}
