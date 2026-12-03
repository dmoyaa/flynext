import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ArrayNotEmpty, ArrayUnique, IsArray, IsUUID } from 'class-validator';
import type { AuthenticatedRequest } from '../auth/auth-request';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SelectionsService } from './selections.service';

class LockSeatsDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  seatIds!: string[];
}

interface StatusResponse {
  status(code: number): unknown;
}

@Controller('flights/:flightId/selection')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CLIENT')
export class SelectionsController {
  constructor(private readonly selections: SelectionsService) {}

  @Get()
  get(@Param('flightId', ParseUUIDPipe) flightId: string, @Req() request: AuthenticatedRequest) {
    return this.selections.get(flightId, request.user.id);
  }

  @Post('seats')
  @HttpCode(200)
  lock(
    @Param('flightId', ParseUUIDPipe) flightId: string,
    @Req() request: AuthenticatedRequest,
    @Body() body: LockSeatsDto,
  ) {
    return this.selections.lock(flightId, request.user.id, body.seatIds);
  }

  @Delete('seats/:seatId')
  async releaseSeat(
    @Param('flightId', ParseUUIDPipe) flightId: string,
    @Param('seatId', ParseUUIDPipe) seatId: string,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: StatusResponse,
  ) {
    const selection = await this.selections.release(flightId, request.user.id, seatId);
    if (selection.status === 'RELEASED') {
      response.status(204);
      return;
    }
    return selection;
  }

  @Delete()
  @HttpCode(204)
  async releaseAll(@Param('flightId', ParseUUIDPipe) flightId: string, @Req() request: AuthenticatedRequest) {
    await this.selections.release(flightId, request.user.id);
  }
}
