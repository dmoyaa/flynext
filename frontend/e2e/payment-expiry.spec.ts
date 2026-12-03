import { expect, test } from '@playwright/test';
import { formatExpiryInput, invalidPaymentFields, normalizeExpiry } from '../src/app/features/checkout/payment-validation';

test('normaliza el vencimiento a MM/AA (regresión: año de 4 dígitos o sin barra)', () => {
  for (const raw of ['12/28', '1228', '12/2028', '122028', ' 12 / 28 ']) expect(normalizeExpiry(raw)).toBe('12/28');
  const base = { cardNumber: '4111 1111 1111 1111', cvv: '123', holderName: 'Titular Ficticio' };
  const now = new Date('2026-12-02T12:00:00Z');
  expect(invalidPaymentFields({ ...base, expiry: normalizeExpiry('12/2028') }, now)).toEqual([]);
  expect(invalidPaymentFields({ ...base, expiry: normalizeExpiry('11/2026') }, now)).toEqual(['expiry']);
});

test('inserta la barra del vencimiento mientras se escribe (MM/AA por defecto)', () => {
  const typed: [string, string][] = [
    ['1', '1'], ['4', '04/'], ['12', '12/'], ['122', '12/2'], ['1228', '12/28'], ['122028', '12/2028'],
    ['12/28', '12/28'], [' 12 / 28 ', '12/28'], ['ab12cd28', '12/28'], ['1234567', '12/3456'],
  ];
  for (const [raw, expected] of typed) expect(formatExpiryInput(raw, false)).toBe(expected);
  expect(formatExpiryInput('12', true)).toBe('12');
  expect(formatExpiryInput('12/', true)).toBe('12/');
  expect(formatExpiryInput('1', true)).toBe('1');
});
