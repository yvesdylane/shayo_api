import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../decorators/currentUserDecorator';
import { IdempotencyKey } from '../decorators/idempotencyKeyDecorator';
import { CreateOrderDto } from '../dto/createOrderDto';
import { UserOrderQueryDto } from '../dto/userOrderQueryDto';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { VerifiedUserGuard } from '../guards/verifiedUserGuard';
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
    @IdempotencyKey() key: string | null,
  ) {
    return this.orderService.place(user.userId, dto, key);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: UserOrderQueryDto) {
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
