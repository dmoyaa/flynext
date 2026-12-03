import { Module } from '@nestjs/common';
import { ConfigModule } from '../config/config.module';
import { PrismaModule } from '../prisma/prisma.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { ExpirationScheduler } from './expiration.scheduler';

@Module({
  imports: [ConfigModule, PrismaModule, RealtimeModule],
  providers: [ExpirationScheduler],
})
export class ExpirationModule {}
