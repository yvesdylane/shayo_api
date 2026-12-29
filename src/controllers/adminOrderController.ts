import { Body, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { AdminController } from '../decorators/adminControllerDecorator';
import { CurrentAdmin } from '../decorators/currentAdminDecorator';
import { AdminOrderQueryDto } from '../dto/adminOrderQueryDto';
import { CancelOrderDto } from '../dto/cancelOrderDto';
import { AdminModel } from '../models/adminModel';
import { ParseBigIdPipe } from '../pipes/parseBigIdPipe';
import { AdminOrderService } from '../services/adminOrderService';

@AdminController('admin/orders')
export class AdminOrderController {
  constructor(private readonly orderService: AdminOrderService) {}

  @Get()
  list(@Query() query: AdminOrderQueryDto) {
    return this.orderService.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseBigIdPipe) id: bigint) {
    return this.orderService.get(id);
  }

  /** Cancels an order that was not delivered yet, and gives the points back. */
  @Post(':id/cancel')
  @HttpCode(200)
  cancel(
    @CurrentAdmin() admin: AdminModel,
    @Param('id', ParseBigIdPipe) id: bigint,
    @Body() dto: CancelOrderDto,
  ) {
    return this.orderService.cancel(admin, id, dto);
  }
}
