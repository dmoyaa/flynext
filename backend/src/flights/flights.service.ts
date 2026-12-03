import { Injectable } from '@nestjs/common';
import { DomainError } from '../common/domain-error';
import type { FlightStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import { bogotaDepartureRange } from './bogota-day';
import { cancelFlightSelections } from './cancel-flight-selections';
import { flightInventoryEvents, lockFlight } from './flight-mutation';
import { flightSummarySelect, toFlightSummary } from './flight-summary';

@Injectable()
export class FlightsService {
  constructor(private readonly prisma: PrismaService, private readonly publisher: RealtimePublisher) {}

  async search(origin: string, destination: string, date: string) {
    const departureAt = bogotaDepartureRange(date);
    const flights = await this.prisma.$transaction(tx => tx.flight.findMany({
      where: { origin, destination, departureAt },
      orderBy: [{ departureAt: 'asc' }, { id: 'asc' }],
      select: flightSummarySelect,
    }), { isolationLevel: 'RepeatableRead' });
    return flights.map(toFlightSummary);
  }

  async changeStatus(flightId: string, status: FlightStatus) {
    const { result } = await this.prisma.runInTransaction(async tx => {
      const flight = await lockFlight(tx, flightId);
      if (flight.status === 'CANCELLED' || flight.status === status) {
        throw new DomainError('INVALID_FLIGHT_TRANSITION', 'El vuelo no puede cambiar al estado indicado.');
      }
      const available = await tx.flightSeat.count({ where: { flightId, status: 'AVAILABLE' } });
      await tx.flight.update({ where: { id: flightId }, data: { status }, select: { id: true } });
      const updated = { ...flight, status };
      const changes = status === 'CANCELLED' ? await cancelFlightSelections(tx, updated) : [];
      const inventory = await flightInventoryEvents(tx, updated, available, true);
      const summary = await tx.flight.findUniqueOrThrow({ where: { id: flightId }, select: flightSummarySelect });
      return { result: toFlightSummary(summary), events: [...changes, ...inventory] };
    }, events => this.publisher.publish(events));
    return result;
  }

  async cancellationPreview(flightId: string) {
    const [preview] = await this.prisma.$queryRaw<{ activeSelections: number }[]>`
      SELECT (
        SELECT count(*)::int FROM selection
        WHERE flight_id = flight.id AND status = 'ACTIVE' AND expires_at > clock_timestamp()
      ) AS "activeSelections"
      FROM flight WHERE id = ${flightId}::uuid
    `;
    if (!preview) throw new DomainError('FLIGHT_NOT_FOUND', 'No encontramos el vuelo solicitado.');
    return preview;
  }

  async detail(id: string) {
    const flight = await this.prisma.$transaction(tx => tx.flight.findUnique({
      where: { id },
      select: {
        ...flightSummarySelect,
        aircraftModel: { select: { code: true, rows: true, seatLetters: true } },
      },
    }), { isolationLevel: 'RepeatableRead' });
    if (!flight) {
      throw new DomainError('FLIGHT_NOT_FOUND', 'No encontramos el vuelo solicitado.');
    }
    const { aircraftModel, ...summary } = flight;
    return { ...toFlightSummary(summary), aircraft: aircraftModel };
  }
}
