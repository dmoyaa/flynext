import type { Prisma } from '../generated/prisma/client';
import { getFlightAvailability } from './display-status';

export const flightSummarySelect = {
  id: true,
  flightNumber: true,
  origin: true,
  destination: true,
  departureAt: true,
  arrivalAt: true,
  fare: true,
  status: true,
  seatVersion: true,
  _count: { select: { seats: { where: { status: 'AVAILABLE' } } } },
} satisfies Prisma.FlightSelect;

type SummaryRow = Prisma.FlightGetPayload<{ select: typeof flightSummarySelect }>;

export function toFlightSummary({ _count, departureAt, arrivalAt, ...flight }: SummaryRow) {
  const availableSeats = _count.seats;
  return {
    ...flight,
    departureAt: departureAt.toISOString(),
    arrivalAt: arrivalAt.toISOString(),
    currency: 'COP' as const,
    ...getFlightAvailability(flight.status, availableSeats),
    availableSeats,
  };
}

export type FlightSummary = ReturnType<typeof toFlightSummary>;
