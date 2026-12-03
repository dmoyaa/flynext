import { Controller, Get, Param, ParseUUIDPipe, Req, UseGuards } from '@nestjs/common';
import type { AuthRequest } from '../auth/auth-request';
import { OptionalJwtAuthGuard } from '../auth/jwt-auth.guard';
import { SeatsService } from './seats.service';

@Controller('flights/:flightId/seats')
export class SeatsController {
  constructor(private readonly seats: SeatsService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  map(@Param('flightId', ParseUUIDPipe) flightId: string, @Req() request: AuthRequest) {
    return this.seats.map(flightId, request.user?.id);
  }
}
