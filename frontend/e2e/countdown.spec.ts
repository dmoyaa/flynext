import { expect, test } from '@playwright/test';
import { countdownAnnouncement, formatRemaining, remainingSeconds } from '../src/app/features/flight/selection-countdown';

test('el contador usa la hora del servidor y no baja de cero (D-66)', () => {
  const serverTime = '2026-12-03T12:00:00.000Z';
  const expiresAt = '2026-12-03T12:05:00.000Z';
  const receivedAt = Date.parse(serverTime);
  expect(remainingSeconds(expiresAt, serverTime, receivedAt, receivedAt + 30_000)).toBe(270);
  const skewed = receivedAt + 10_000;
  expect(remainingSeconds(expiresAt, serverTime, skewed, skewed + 30_000)).toBe(270);
  expect(remainingSeconds(expiresAt, serverTime, receivedAt, receivedAt + 400_000)).toBe(0);
});

test('formatea m:ss y solo anuncia a 1:00 y 0:30 (D-66)', () => {
  expect(formatRemaining(75)).toBe('1:15');
  expect(formatRemaining(5)).toBe('0:05');
  expect(countdownAnnouncement(61)).toBe('');
  expect(countdownAnnouncement(60)).toBe(countdownAnnouncement(31));
  expect(countdownAnnouncement(60)).toContain('1 minuto');
  expect(countdownAnnouncement(30)).toBe(countdownAnnouncement(1));
  expect(countdownAnnouncement(30)).toContain('30 segundos');
  expect(countdownAnnouncement(0)).toBe('');
});
