import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { BookingsModule } from './bookings/bookings.module';
import { CommonModule } from './common/common.module';
import { ConfigModule } from './config/config.module';
import { ExpirationModule } from './expiration/expiration.module';
import { FlightsModule } from './flights/flights.module';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { RealtimeModule } from './realtime/realtime.module';
import { SeatsModule } from './seats/seats.module';
import { SelectionsModule } from './selections/selections.module';

@Module({
  imports: [
    ConfigModule, PrismaModule, CommonModule, AuthModule, RealtimeModule,
    FlightsModule, SeatsModule, SelectionsModule, ExpirationModule, BookingsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
