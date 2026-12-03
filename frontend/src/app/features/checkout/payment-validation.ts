export interface PaymentInput {
  cardNumber: string;
  expiry: string;
  cvv: string;
  holderName: string;
}

export type PaymentField = keyof PaymentInput;

export const paymentFields = {
  cardNumber: { label: 'Número de tarjeta', error: 'Ingresa un número válido de 13 a 19 dígitos.' },
  expiry: { label: 'Vencimiento', error: 'Ingresa un mes vigente en formato MM/AA.' },
  cvv: { label: 'CVV', error: 'Ingresa un CVV de 3 o 4 dígitos.' },
  holderName: { label: 'Titular', error: 'Ingresa el nombre del titular.' },
} satisfies Record<PaymentField, { label: string; error: string }>;

const bogotaMonth = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Bogota', year: 'numeric', month: 'numeric',
});

function validLuhn(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  for (let index = digits.length - 1; index >= 0; index--) {
    const factor = (digits.length - index) % 2 === 0 ? 2 : 1;
    const value = Number(digits[index]) * factor;
    sum += value > 9 ? value - 9 : value;
  }
  return sum % 10 === 0;
}

function validExpiry(expiry: string, now: Date): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  const parts = bogotaMonth.formatToParts(now);
  const year = Number(parts.find(part => part.type === 'year')?.value);
  const month = Number(parts.find(part => part.type === 'month')?.value);
  return (2000 + Number(match[2])) * 12 + Number(match[1]) >= year * 12 + month;
}

export function normalizeExpiry(raw: string): string {
  const match = /^(\d{2})\s*\/?\s*(?:20)?(\d{2})$/.exec(raw.trim());
  return match ? `${match[1]}/${match[2]}` : raw.trim();
}

export function invalidPaymentFields(payment: PaymentInput, now = new Date()): PaymentField[] {
  const fields: PaymentField[] = [];
  if (!validLuhn(payment.cardNumber.replace(/[ -]/g, ''))) fields.push('cardNumber');
  if (!validExpiry(payment.expiry, now)) fields.push('expiry');
  if (!/^\d{3,4}$/.test(payment.cvv)) fields.push('cvv');
  if (!payment.holderName.trim()) fields.push('holderName');
  return fields;
}

export function isPaymentField(value: unknown): value is PaymentField {
  return typeof value === 'string' && Object.hasOwn(paymentFields, value);
}

/**
 * Máscara del vencimiento mientras se escribe: inserta la barra tras el mes ("12" → "12/"),
 * completa el mes de un dígito ("4" → "04/") y admite hasta 6 dígitos (MM/AAAA).
 * Al borrar no vuelve a añadir la barra, para que el usuario pueda corregir.
 */
export function formatExpiryInput(raw: string, deleting: boolean): string {
  let digits = raw.replace(/\D/g, '').slice(0, 6);
  if (!deleting && /^[2-9]$/.test(digits)) digits = `0${digits}`;
  if (digits.length < 2) return digits;
  if (digits.length === 2) return deleting && !raw.trim().endsWith('/') ? digits : `${digits}/`;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
