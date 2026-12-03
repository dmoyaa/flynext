import { Injectable, Logger } from '@nestjs/common';
import type { OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '../config/config.service';
import { flightInventoryEvents, lockFlight } from '../flights/flight-mutation';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import { expireFlightLocks } from './expire-flight-locks';

class NoExpiredSelections extends Error {}

@Injectable()
export class ExpirationScheduler implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(ExpirationScheduler.name);
  private timer?: ReturnType<typeof setInterval>;
  private running?: Promise<void>;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly publisher: RealtimePublisher,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.sweep();
    this.timer = setInterval(() => {
      if (this.running) return;
      this.running = this.sweep()
        .catch(error => this.logger.error('No se pudo completar el barrido de selecciones.', error))
        .finally(() => { this.running = undefined; });
    }, this.config.sweepIntervalMs);
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.timer);
    await this.running;
  }

  private async sweep(): Promise<void> {
    const candidates = await this.prisma.$queryRaw<{ flightId: string }[]>`
      SELECT DISTINCT flight_id AS "flightId"
      FROM selection
      WHERE status = 'ACTIVE' AND expires_at <= clock_timestamp()
    `;
    for (const { flightId } of candidates) {
      try {
        await this.prisma.runInTransaction(async tx => {
          const flight = await lockFlight(tx, flightId);
          const available = await tx.flightSeat.count({ where: { flightId, status: 'AVAILABLE' } });
          const expired = await expireFlightLocks(tx, flightId);
          if (!expired) throw new NoExpiredSelections();
          const inventory = await flightInventoryEvents(tx, flight, available);
          return { result: undefined, events: [expired.seatsChanged, ...inventory, ...expired.ended] };
        }, events => this.publisher.publish(events));
      } catch (error) {
        if (!(error instanceof NoExpiredSelections)) throw error;
      }
    }
  }
}
