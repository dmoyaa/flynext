import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { ConfigService } from '../config/config.service';
import { Prisma, PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    super({ adapter: new PrismaPg({ connectionString: config.databaseUrl }) });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  async runInTransaction<Result, Event>(
    fn: (tx: Prisma.TransactionClient) => Promise<{ result: Result; events: Event[] }>,
    publish: (events: Event[]) => void | Promise<void>,
  ): Promise<{ result: Result; events: Event[] }> {
    const committed = await this.$transaction(fn, { isolationLevel: 'ReadCommitted' });
    if (committed.events.length > 0) {
      await publish(committed.events);
    }
    return committed;
  }
}
