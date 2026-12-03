import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { IsEnum, IsOptional, Matches } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { FlightStatus } from '../generated/prisma/client';
import { FlightsService } from './flights.service';

class SearchFlightsDto {
  @Matches(/^[A-Z]{3}$/)
  origin!: string;

  @Matches(/^[A-Z]{3}$/)
  destination!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;
}

class FlightStatusSummaryDto {
  @IsOptional()
  @Matches(/^[A-Z]{3}$/)
  origin?: string;

  @IsOptional()
  @Matches(/^[A-Z]{3}$/)
  destination?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;
}

class FlightStatusDto {
  @IsEnum(FlightStatus)
  status!: FlightStatus;
}

@Controller('flights')
export class FlightsController {
  constructor(private readonly flights: FlightsService) {}

  @Get()
  search(@Query() query: SearchFlightsDto) {
    return this.flights.search(query.origin, query.destination, query.date);
  }

  /** Resumen por estado para el administrador (D-69). Va antes de `:id` para que `summary` no se lea como un id. */
  @Get('summary')
  @Roles('ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  statusSummary(@Query() query: FlightStatusSummaryDto) {
    return this.flights.statusSummary(query);
  }

  @Get(':id')
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.flights.detail(id);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  changeStatus(@Param('id', ParseUUIDPipe) id: string, @Body() body: FlightStatusDto) {
    return this.flights.changeStatus(id, body.status);
  }

  @Get(':id/status')
  @Roles('ADMIN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  cancellationPreview(@Param('id', ParseUUIDPipe) id: string) {
    return this.flights.cancellationPreview(id);
  }
}
