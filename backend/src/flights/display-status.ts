import type { FlightStatus } from '../generated/prisma/client';

export function getFlightAvailability(
  status: FlightStatus, availableSeats: number,
): { soldOut: boolean; displayStatus: FlightStatus | 'SOLD_OUT' } {
  const soldOut = availableSeats === 0;
  const displayStatus = status === 'CANCELLED' ? status : soldOut ? 'SOLD_OUT' : status;
  return { soldOut, displayStatus };
}
