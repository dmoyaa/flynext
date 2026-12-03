import type { FlightQuery, FlightStatusSummary } from '../flight/flight-data';

/** Alcance del resumen por estado del administrador (D-69). */
export type SummaryScope = 'all' | 'search';

const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function summaryFilter(scope: SummaryScope, query: FlightQuery): Partial<FlightQuery> {
  return scope === 'search' ? { origin: query.origin, destination: query.destination, date: query.date } : {};
}

export function summaryDescription(scope: SummaryScope, query: FlightQuery): string {
  if (scope === 'all') return 'Todos los vuelos, incluidos los que ya salieron.';
  const [year, month, day] = query.date.split('-').map(Number);
  return `Vuelos de ${query.origin} a ${query.destination} del ${day} ${months[month - 1]} ${year}, incluidos los que ya salieron.`;
}

function count(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`;
}

export function summaryAnnouncement(summary: FlightStatusSummary): string {
  return `Resumen actualizado: ${count(summary.total, 'vuelo', 'vuelos')}; ` +
    `${count(summary.byStatus.SCHEDULED, 'programado', 'programados')}, ` +
    `${count(summary.byStatus.DELAYED, 'retrasado', 'retrasados')}, ` +
    `${count(summary.byStatus.CANCELLED, 'cancelado', 'cancelados')} y ` +
    `${count(summary.soldOut, 'agotado', 'agotados')}.`;
}
