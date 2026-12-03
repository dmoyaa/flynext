import { DomainError } from '../common/domain-error';
import { flightSummarySelect, toFlightSummary } from '../flights/flight-summary';
import type { FlightSummary } from '../flights/flight-summary';
import type { Prisma } from '../generated/prisma/client';

export const bookingTicketSelect = {
  code: true,
  userId: true,
  flightId: true,
  seatCount: true,
  totalAmount: true,
  cardLast4: true,
  createdAt: true,
  ticketFlight: true,
  seats: {
    orderBy: [{ seat: { row: 'asc' } }, { seat: { letter: 'asc' } }],
    select: { passengerName: true, seat: { select: { seatCode: true } } },
  },
} satisfies Prisma.BookingSelect;

type BookingRow = Prisma.BookingGetPayload<{ select: typeof bookingTicketSelect }>;

export async function readFlightSummary(tx: Prisma.TransactionClient, id: string): Promise<FlightSummary> {
  const flight = await tx.flight.findUnique({ where: { id }, select: flightSummarySelect });
  if (!flight) throw new DomainError('FLIGHT_NOT_FOUND', 'No encontramos el vuelo solicitado.');
  return toFlightSummary(flight);
}

export async function toBookingTicket(tx: Prisma.TransactionClient, booking: BookingRow) {
  const flight = (booking.ticketFlight as FlightSummary | null) ?? await readFlightSummary(tx, booking.flightId);
  return {
    code: booking.code,
    flight,
    seats: booking.seats.map(({ passengerName, seat }) => ({ seatCode: seat.seatCode, passengerName })),
    seatCount: booking.seatCount,
    totalAmount: booking.totalAmount,
    currency: 'COP' as const,
    cardLast4: booking.cardLast4,
    createdAt: booking.createdAt.toISOString(),
  };
}

export type BookingTicket = Awaited<ReturnType<typeof toBookingTicket>>;
