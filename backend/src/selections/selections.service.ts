import { Injectable } from '@nestjs/common';
import { DomainError } from '../common/domain-error';
import { ConfigService } from '../config/config.service';
import { expireFlightLocks } from '../expiration/expire-flight-locks';
import type { ChangedSeat } from '../expiration/expire-flight-locks';
import { flightInventoryEvents, lockFlight } from '../flights/flight-mutation';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { RealtimeEvent } from '../realtime/realtime-events';
import { RealtimePublisher } from '../realtime/realtime.publisher';

interface SelectionView {
  id: string;
  flightId: string;
  status: 'ACTIVE' | 'RELEASED';
  seatIds: string[];
  expiresAt: string;
  serverTime: string;
}

@Injectable()
export class SelectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly publisher: RealtimePublisher,
  ) {}

  get(flightId: string, userId: string): Promise<SelectionView> {
    return this.prisma.$transaction(async tx => {
      const [selection] = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM selection
        WHERE flight_id = ${flightId}::uuid AND user_id = ${userId}::uuid
          AND status = 'ACTIVE' AND expires_at > clock_timestamp()
      `;
      if (!selection) throw new DomainError('SELECTION_NOT_FOUND', 'No tienes una selección activa para este vuelo.');
      return this.activeView(tx, flightId, selection.id);
    }, { isolationLevel: 'RepeatableRead' });
  }

  async lock(flightId: string, userId: string, seatIds: string[]): Promise<SelectionView> {
    const { result } = await this.prisma.runInTransaction(async tx => {
      const flight = await lockFlight(tx, flightId, true);
      const available = await tx.flightSeat.count({ where: { flightId, status: 'AVAILABLE' } });
      const expired = await expireFlightLocks(tx, flightId);
      const [active] = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM selection
        WHERE flight_id = ${flightId}::uuid AND user_id = ${userId}::uuid AND status = 'ACTIVE'
        FOR UPDATE
      `;
      const selection = active ?? await this.createSelection(tx, flightId, userId);
      const currentCount = await tx.flightSeat.count({ where: { flightId, selectionId: selection.id, status: 'LOCKED' } });
      const max = this.config.maxSeatsPerSelection;
      if (currentCount + seatIds.length > max) {
        throw new DomainError('SEAT_LIMIT_EXCEEDED', `Puedes seleccionar hasta ${max} asientos.`, { max });
      }

      const locked = await tx.$queryRaw<ChangedSeat[]>`
        UPDATE flight_seat AS seat
        SET status = 'LOCKED', selection_id = active.id, locked_by_user_id = active.user_id,
            lock_expires_at = active.expires_at
        FROM selection AS active
        WHERE active.id = ${selection.id}::uuid AND seat.flight_id = ${flightId}::uuid
          AND seat.status = 'AVAILABLE'
          AND seat.id IN (${Prisma.join(seatIds.map(id => Prisma.sql`${id}::uuid`))})
        RETURNING seat.id, seat.seat_code AS "seatCode", seat.status, seat.locked_by_user_id AS "lockedByUserId"
      `;
      const lockedIds = new Set(locked.map(seat => seat.id));
      if (lockedIds.size !== seatIds.length) {
        throw new DomainError('SEAT_UNAVAILABLE', 'Uno o más asientos ya no están disponibles.', {
          unavailableSeatIds: seatIds.filter(id => !lockedIds.has(id)),
        });
      }

      const released = expired?.seatsChanged.payload.seats.filter(seat => !lockedIds.has(seat.id)) ?? [];
      // Clients use one delta per version. The first event includes every seat changed by this commit.
      const events: RealtimeEvent[] = [{
        name: 'seats.changed',
        payload: { flightId, seatVersion: flight.seatVersion, reason: 'LOCKED', seats: [...released, ...locked] },
      }];
      if (expired) {
        if (released.length > 0) {
          events.push({ ...expired.seatsChanged, payload: { ...expired.seatsChanged.payload, seats: released } });
        }
        events.push(...expired.ended);
      }
      events.push(...await flightInventoryEvents(tx, flight, available));
      return { result: await this.activeView(tx, flightId, selection.id), events };
    }, events => this.publisher.publish(events));
    return result;
  }

  async release(flightId: string, userId: string, seatId?: string): Promise<SelectionView> {
    const { result } = await this.prisma.runInTransaction(async tx => {
      const flight = await lockFlight(tx, flightId);
      const available = await tx.flightSeat.count({ where: { flightId, status: 'AVAILABLE' } });
      const [selection] = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM selection
        WHERE flight_id = ${flightId}::uuid AND user_id = ${userId}::uuid
          AND status = 'ACTIVE' AND expires_at > clock_timestamp()
        FOR UPDATE
      `;
      if (!selection) throw new DomainError('SELECTION_NOT_FOUND', 'No tienes una selección activa para este vuelo.');

      const released = await tx.$queryRaw<ChangedSeat[]>`
        UPDATE flight_seat
        SET status = 'AVAILABLE', selection_id = NULL, locked_by_user_id = NULL, lock_expires_at = NULL
        WHERE flight_id = ${flightId}::uuid AND selection_id = ${selection.id}::uuid
          AND locked_by_user_id = ${userId}::uuid AND status = 'LOCKED'
          ${seatId ? Prisma.sql`AND id = ${seatId}::uuid` : Prisma.empty}
        RETURNING id, seat_code AS "seatCode", status, locked_by_user_id AS "lockedByUserId"
      `;
      if (seatId && released.length === 0) {
        throw new DomainError('SEAT_NOT_IN_SELECTION', 'El asiento no pertenece a tu selección.');
      }
      const result = await this.activeView(tx, flightId, selection.id);
      if (result.seatIds.length === 0) {
        await tx.selection.update({ where: { id: selection.id }, data: { status: 'RELEASED' } });
        result.status = 'RELEASED';
      }
      const events: RealtimeEvent[] = [{
        name: 'seats.changed',
        payload: { flightId, seatVersion: flight.seatVersion, reason: 'RELEASED', seats: released },
      }, ...await flightInventoryEvents(tx, flight, available)];
      return { result, events };
    }, events => this.publisher.publish(events));
    return result;
  }

  private async createSelection(tx: Prisma.TransactionClient, flightId: string, userId: string) {
    const [clock] = await tx.$queryRaw<{ time: Date }[]>`SELECT clock_timestamp() AS time`;
    const expiresAt = new Date(clock.time.getTime() + this.config.lockTtlSeconds * 1000);
    return tx.selection.create({ data: { flightId, userId, expiresAt }, select: { id: true } });
  }

  private async activeView(tx: Prisma.TransactionClient, flightId: string, selectionId: string): Promise<SelectionView> {
    const seats = await tx.flightSeat.findMany({
      where: { flightId, selectionId, status: 'LOCKED' },
      orderBy: [{ row: 'asc' }, { letter: 'asc' }],
      select: { id: true },
    });
    const [timing] = await tx.$queryRaw<{ expiresAt: Date; serverTime: Date }[]>`
      SELECT expires_at AS "expiresAt", clock_timestamp() AS "serverTime" FROM selection WHERE id = ${selectionId}::uuid
    `;
    return {
      id: selectionId, flightId, status: 'ACTIVE', seatIds: seats.map(seat => seat.id),
      expiresAt: timing.expiresAt.toISOString(), serverTime: timing.serverTime.toISOString(),
    };
  }
}
