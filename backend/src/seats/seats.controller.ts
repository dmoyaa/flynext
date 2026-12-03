import { Controller, Get, Param, ParseUUIDPipe, Req, UseGuards } from '@nestjs/common';
import type { AuthRequest } from '../auth/auth-request';
import { JwtAuthGuard, OptionalJwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SeatsService } from './seats.service';

@Controller('flights/:flightId')
export class SeatsController {
  constructor(private readonly seats: SeatsService) {}

  @Get('seats')
  @UseGuards(OptionalJwtAuthGuard)
  map(@Param('flightId', ParseUUIDPipe) flightId: string, @Req() request: AuthRequest) {
    return this.seats.map(flightId, request.user?.id);
  }

  @Get('occupancy')
  @Roles('CLIENT', 'ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  occupancy(@Param('flightId', ParseUUIDPipe) flightId: string) {
    return this.seats.occupancy(flightId);
  }
}
