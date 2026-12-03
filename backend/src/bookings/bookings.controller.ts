import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { Allow, ArrayNotEmpty, IsArray, IsNotEmpty, IsObject, IsString, IsUUID, ValidateNested } from 'class-validator';
import type { AuthenticatedRequest } from '../auth/auth-request';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BookingsService } from './bookings.service';

class PassengerDto {
  @IsUUID()
  seatId!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;
}

class PaymentDto {
  @Allow()
  cardNumber?: unknown;

  @Allow()
  expiry?: unknown;

  @Allow()
  cvv?: unknown;

  @Allow()
  holderName?: unknown;
}

class ConfirmDto {
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => PassengerDto)
  passengers!: PassengerDto[];

  @IsObject()
  @ValidateNested()
  @Type(() => PaymentDto)
  payment!: PaymentDto;
}

interface StatusResponse {
  status(code: number): unknown;
}

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CLIENT')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post('selections/:selectionId/confirm')
  @HttpCode(201)
  async confirm(
    @Param('selectionId', ParseUUIDPipe) selectionId: string,
    @Req() request: AuthenticatedRequest,
    @Body() body: ConfirmDto,
    @Res({ passthrough: true }) response: StatusResponse,
  ) {
    const { ticket, created } = await this.bookings.confirm(selectionId, request.user.id, body.passengers, body.payment);
    if (!created) response.status(200);
    return ticket;
  }

  @Get('bookings/:code')
  get(@Param('code') code: string, @Req() request: AuthenticatedRequest) {
    return this.bookings.get(code, request.user.id);
  }
}
