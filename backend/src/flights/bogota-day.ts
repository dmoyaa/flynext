import { DomainError } from '../common/domain-error';

const dayMs = 24 * 60 * 60 * 1000;
const calendar = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Bogota', calendar: 'gregory', year: 'numeric', month: 'numeric', day: 'numeric', era: 'short',
});

function bogotaDateKey(instant: number): number {
  const parts = new Map(calendar.formatToParts(instant).map(part => [part.type, part.value]));
  const year = Number(parts.get('year'));
  const astronomicalYear = parts.get('era') === 'BC' ? 1 - year : year;
  return astronomicalYear * 10_000 + Number(parts.get('month')) * 100 + Number(parts.get('day'));
}

function startInBogota(utcMidnight: Date): Date {
  const target = utcMidnight.getUTCFullYear() * 10_000 +
    (utcMidnight.getUTCMonth() + 1) * 100 + utcMidnight.getUTCDate();
  let before = utcMidnight.getTime() - dayMs;
  let after = utcMidnight.getTime() + dayMs;

  // Find the first instant belonging to the calendar day in the configured zone.
  while (after - before > 1) {
    const middle = Math.floor((before + after) / 2);
    if (bogotaDateKey(middle) < target) before = middle;
    else after = middle;
  }
  return new Date(after);
}

export function bogotaDepartureRange(date: string): { gte: Date; lt: Date } {
  const midnight = new Date(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== date) {
    throw new DomainError('VALIDATION_ERROR', 'Ingresa una fecha de salida válida.');
  }
  return { gte: startInBogota(midnight), lt: startInBogota(new Date(midnight.getTime() + dayMs)) };
}
