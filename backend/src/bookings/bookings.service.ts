import { Injectable, Logger } from '@nestjs/common';
import { DomainError } from '../common/domain-error';
import { expireFlightLocks } from '../expiration/expire-flight-locks';
import type { ChangedSeat } from '../expiration/expire-flight-locks';
import { flightInventoryEvents, lockFlight } from '../flights/flight-mutation';
import { Prisma } from '../generated/prisma/client';
import type { SelectionStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { RealtimeEvent } from '../realtime/realtime-events';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import { generateBookingCode } from './booking-code';
import { bookingTicketSelect, readFlightSummary, toBookingTicket } from './booking-ticket';
import type { BookingTicket } from './booking-ticket';
import { validateSimulatedPayment } from './payment';
import type { SimulatedPayment } from './payment';

interface Passenger {
  seatId: string;
  name: string;
}

type Confirmation = { kind: 'created'; ticket: BookingTicket } | { kind: 'expired' };

class AlreadyConfirmed extends Error {
  constructor(readonly ticket: BookingTicket) {
    super('La selección ya fue confirmada.');
  }
}

const maxCodeRetries = 3;

function bookingCodeCollision(error: Prisma.PrismaClientKnownRequestError): boolean {
  const target = error.meta?.['target'];
  if (target === 'booking_code_key' || (Array.isArray(target) && target.length === 1 && target[0] === 'code')) {
    return true;
  }
  const adapterError = error.meta?.['driverAdapterError'] as {
    cause?: { constraint?: { index?: string; fields?: string[] } };
  } | undefined;
  const constraint = adapterError?.cause?.constraint;
  return constraint?.index === 'booking_code_key' ||
    (constraint?.fields?.length === 1 && constraint.fields[0] === 'code');
}

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(private readonly prisma: PrismaService, private readonly publisher: RealtimePublisher) {}

  async confirm(selectionId: string, userId: string, passengers: Passenger[], payment: SimulatedPayment) {
    const { cardLast4 } = validateSimulatedPayment(payment);
    const selection = await this.prisma.selection.findUnique({ where: { id: selectionId }, select: { flightId: true } });
    if (!selection) throw new DomainError('SELECTION_NOT_FOUND', 'No encontramos la selección.');

    for (let retry = 0; ; retry++) {
      try {
        const { result } = await this.prisma.runInTransaction<Confirmation, RealtimeEvent>(
          tx => this.confirmLocked(tx, selection.flightId, selectionId, userId, passengers, cardLast4),
          events => this.publisher.publish(events),
        );
        if (result.kind === 'expired') throw this.expiredError();
        return { ticket: result.ticket, created: true };
      } catch (error) {
        if (error instanceof AlreadyConfirmed) return { ticket: error.ticket, created: false };
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
        if (bookingCodeCollision(error) && retry < maxCodeRetries) continue;

        // Log only operation metadata. Payment fields and Prisma error payloads stay out of logs.
        this.logger.warn({ message: 'Conflicto de unicidad al confirmar una reserva.', selectionId, code: error.code });
        throw new DomainError('SEAT_UNAVAILABLE', 'No se pudo confirmar la reserva. Intenta de nuevo.');
      }
    }
  }

  get(code: string, userId: string): Promise<BookingTicket> {
    return this.prisma.$transaction(async tx => {
      const booking = await tx.booking.findUnique({ where: { code: code.toUpperCase() }, select: bookingTicketSelect });
      if (!booking) throw new DomainError('BOOKING_NOT_FOUND', 'No encontramos la reserva.');
      if (booking.userId !== userId) {
        throw new DomainError('NOT_SELECTION_OWNER', 'La reserva pertenece a otro usuario.');
      }
      return toBookingTicket(tx, booking);
    }, { isolationLevel: 'RepeatableRead' });
  }

  private async confirmLocked(
    tx: Prisma.TransactionClient, flightId: string, selectionId: string, userId: string,
    passengers: Passenger[], cardLast4: string,
  ): Promise<{ result: Confirmation; events: RealtimeEvent[] }> {
    const flight = await lockFlight(tx, flightId);
    const [selection] = await tx.$queryRaw<{ userId: string; status: SelectionStatus; expired: boolean }[]>`
      SELECT user_id AS "userId", status, expires_at <= clock_timestamp() AS expired
      FROM selection
      WHERE id = ${selectionId}::uuid AND flight_id = ${flightId}::uuid
      FOR UPDATE
    `;
    if (!selection) throw new DomainError('SELECTION_NOT_FOUND', 'No encontramos la selección.');
    if (selection.userId !== userId) {
      throw new DomainError('NOT_SELECTION_OWNER', 'La selección pertenece a otro usuario.');
    }
    if (selection.status === 'CONFIRMED') {
      const existing = await tx.booking.findUniqueOrThrow({
        where: { selectionId }, select: bookingTicketSelect,
      });
      throw new AlreadyConfirmed(await toBookingTicket(tx, existing));
    }
    if (selection.status === 'EXPIRED') throw this.expiredError();
    if (selection.status === 'CANCELLED') {
      throw new DomainError('FLIGHT_CANCELLED', 'El vuelo está cancelado.');
    }
    if (selection.status !== 'ACTIVE') {
      throw new DomainError('SELECTION_NOT_ACTIVE', 'La selección ya no está activa.');
    }

    const available = await tx.flightSeat.count({ where: { flightId, status: 'AVAILABLE' } });
    if (selection.expired) {
      const expired = await expireFlightLocks(tx, flightId);
      if (!expired) throw this.expiredError();
      const inventory = await flightInventoryEvents(tx, flight, available);
      return { result: { kind: 'expired' }, events: [expired.seatsChanged, ...inventory, ...expired.ended] };
    }
    if (flight.status === 'CANCELLED') {
      throw new DomainError('FLIGHT_CANCELLED', 'El vuelo está cancelado.');
    }

    const locked = await tx.flightSeat.findMany({
      where: { flightId, selectionId, lockedByUserId: userId, status: 'LOCKED' },
      select: { id: true },
    });
    const names = new Map(passengers.map(passenger => [passenger.seatId, passenger.name.trim()]));
    const bookingSeats = locked.map(seat => ({ seatId: seat.id, passengerName: names.get(seat.id) ?? '' }));
    if (!locked.length || locked.length !== passengers.length ||
        names.size !== passengers.length || bookingSeats.some(seat => !seat.passengerName)) {
      throw new DomainError('VALIDATION_ERROR', 'Indica un pasajero por cada asiento de la selección.');
    }

    const occupied = await tx.$queryRaw<ChangedSeat[]>`
      UPDATE flight_seat
      SET status = 'OCCUPIED', selection_id = NULL, locked_by_user_id = NULL, lock_expires_at = NULL
      WHERE flight_id = ${flightId}::uuid AND selection_id = ${selectionId}::uuid
        AND locked_by_user_id = ${userId}::uuid AND status = 'LOCKED'
      RETURNING id, seat_code AS "seatCode", status, locked_by_user_id AS "lockedByUserId"
    `;
    if (occupied.length !== locked.length) {
      throw new DomainError('SEAT_UNAVAILABLE', 'Los asientos de la selección cambiaron.');
    }
    const ticketFlight = await readFlightSummary(tx, flightId);
    const booking = await tx.booking.create({
      data: {
        code: generateBookingCode(), selectionId, flightId, userId, cardLast4, ticketFlight,
        seatCount: occupied.length, totalAmount: ticketFlight.fare * occupied.length,
        seats: { create: bookingSeats },
      },
      select: bookingTicketSelect,
    });
    await tx.selection.update({ where: { id: selectionId }, data: { status: 'CONFIRMED' } });

    const events: RealtimeEvent[] = [{
      name: 'seats.changed',
      payload: { flightId, seatVersion: flight.seatVersion, reason: 'CONFIRMED', seats: occupied },
    }, ...await flightInventoryEvents(tx, flight, available)];
    return { result: { kind: 'created', ticket: await toBookingTicket(tx, booking) }, events };
  }

  private expiredError(): DomainError {
    return new DomainError('SELECTION_EXPIRED', 'Tu selección caducó. Vuelve a elegir tus asientos.');
  }
}
