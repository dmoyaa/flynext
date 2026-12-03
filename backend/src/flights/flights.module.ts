import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { FlightsController } from './flights.controller';
import { FlightsService } from './flights.service';

@Module({
  imports: [AuthModule, PrismaModule, RealtimeModule],
  controllers: [FlightsController],
  providers: [FlightsService],
})
export class FlightsModule {}
