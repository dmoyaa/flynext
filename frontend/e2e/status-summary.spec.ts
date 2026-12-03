import { expect, test } from '@playwright/test';
import { summaryAnnouncement, summaryDescription, summaryFilter } from '../src/app/features/admin/status-summary';

test('el resumen usa todos los vuelos o la búsqueda actual (D-69)', () => {
  const query = { origin: 'BOG', destination: 'MDE', date: '2026-12-08' };
  expect(summaryFilter('all', query)).toEqual({});
  expect(summaryFilter('search', query)).toEqual(query);
  expect(summaryDescription('all', query)).toBe('Todos los vuelos, incluidos los que ya salieron.');
  expect(summaryDescription('search', query)).toBe('Vuelos de BOG a MDE del 8 dic 2026, incluidos los que ya salieron.');
});

test('anuncia el resumen actualizado (D-69)', () => {
  const summary = { total: 12, soldOut: 1, byStatus: { SCHEDULED: 9, DELAYED: 2, CANCELLED: 1 } };
  expect(summaryAnnouncement(summary)).toBe(
    'Resumen actualizado: 12 vuelos; 9 programados, 2 retrasados, 1 cancelado y 1 agotado.');
});
