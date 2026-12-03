import { Injectable } from '@nestjs/common';
import { DomainError } from '../common/domain-error';
import { PrismaService } from '../prisma/prisma.service';
import { getFlightAvailability } from './display-status';

@Injectable()
export class FlightsService {
  constructor(private readonly prisma: PrismaService) {}

  async detail(id: string) {
    const flight = await this.prisma.$transaction(tx => tx.flight.findUnique({
      where: { id },
      select: {
        id: true,
        flightNumber: true,
        origin: true,
        destination: true,
        departureAt: true,
        arrivalAt: true,
        fare: true,
        status: true,
        seatVersion: true,
        aircraftModel: { select: { code: true, rows: true, seatLetters: true } },
        _count: { select: { seats: { where: { status: 'AVAILABLE' } } } },
      },
    }), { isolationLevel: 'RepeatableRead' });
    if (!flight) {
      throw new DomainError('FLIGHT_NOT_FOUND', 'No encontramos el vuelo solicitado.');
    }
    const { aircraftModel, _count, ...summary } = flight;
    const availableSeats = _count.seats;
    return {
      ...summary,
      currency: 'COP',
      ...getFlightAvailability(flight.status, availableSeats),
      availableSeats,
      aircraft: aircraftModel,
    };
  }
}
