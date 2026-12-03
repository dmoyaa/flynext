import { Injectable } from '@nestjs/common';
import { DomainError } from '../common/domain-error';
import { getFlightAvailability } from '../flights/display-status';
import { PrismaService } from '../prisma/prisma.service';
import { readSeatCounts } from './seat-counts';

@Injectable()
export class SeatsService {
  constructor(private readonly prisma: PrismaService) {}

  occupancy(flightId: string) {
    return this.prisma.$transaction(async tx => {
      const flight = await tx.flight.findUnique({
        where: { id: flightId }, select: { seatVersion: true, status: true },
      });
      if (!flight) throw new DomainError('FLIGHT_NOT_FOUND', 'No encontramos el vuelo solicitado.');
      const counts = await readSeatCounts(tx, flightId);
      return {
        flightId,
        seatVersion: flight.seatVersion,
        counts,
        displayStatus: getFlightAvailability(flight.status, counts.available).displayStatus,
      };
    }, { isolationLevel: 'RepeatableRead' });
  }

  async map(flightId: string, userId?: string) {
    const flight = await this.prisma.$transaction(tx => tx.flight.findUnique({
      where: { id: flightId },
      select: {
        seatVersion: true,
        seats: {
          orderBy: [{ row: 'asc' }, { letter: 'asc' }],
          select: { id: true, seatCode: true, row: true, letter: true, status: true, lockedByUserId: true },
        },
      },
    }), { isolationLevel: 'RepeatableRead' });
    if (!flight) {
      throw new DomainError('FLIGHT_NOT_FOUND', 'No encontramos el vuelo solicitado.');
    }

    const totals = { AVAILABLE: 0, LOCKED: 0, OCCUPIED: 0 };
    const seats = flight.seats.map(({ lockedByUserId, ...seat }) => {
      totals[seat.status]++;
      return { ...seat, mine: seat.status === 'LOCKED' && userId !== undefined && lockedByUserId === userId };
    });
    return {
      flightId,
      seatVersion: flight.seatVersion,
      seats,
      counts: {
        available: totals.AVAILABLE, locked: totals.LOCKED, occupied: totals.OCCUPIED, total: seats.length,
      },
    };
  }
}
