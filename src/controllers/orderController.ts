import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../decorators/currentUserDecorator';
import { CreateOrderDto } from '../dto/createOrderDto';
import { OrderQueryDto } from '../dto/orderQueryDto';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { VerifiedUserGuard } from '../guards/verifiedUserGuard';
import { IdempotencyKeyPipe } from '../pipes/idempotencyKeyPipe';
import { ParseBigIdPipe } from '../pipes/parseBigIdPipe';
import { OrderService } from '../services/orderService';
import type { AuthUser } from '../types/authUser';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @UseGuards(VerifiedUserGuard)
  place(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateOrderDto,
    @Headers('idempotency-key', IdempotencyKeyPipe) key: string | null,
  ) {
    return this.orderService.place(user.userId, dto, key);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: OrderQueryDto) {
    return this.orderService.listForUser(user.userId, query);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseBigIdPipe) id: bigint) {
    return this.orderService.getForUser(user.userId, id);
  }

  @Patch(':id/cancel')
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseBigIdPipe) id: bigint,
  ) {
    return this.orderService.cancel(user.userId, id);
  }
}
