import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { FlightsService } from './flights.service';

@Controller('flights')
export class FlightsController {
  constructor(private readonly flights: FlightsService) {}

  @Get(':id')
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.flights.detail(id);
  }
}
