import { Body, Get, Param, Patch, Query } from '@nestjs/common';
import { BranchAdminController } from '../decorators/branchAdminControllerDecorator';
import { CurrentBranchId } from '../decorators/currentBranchIdDecorator';
import { OrderQueryDto } from '../dto/orderQueryDto';
import { UpdateOrderStatusDto } from '../dto/updateOrderStatusDto';
import { ParseBigIdPipe } from '../pipes/parseBigIdPipe';
import { OrderService } from '../services/orderService';

@BranchAdminController('branch-admin/orders')
export class BranchOrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get()
  list(@CurrentBranchId() branchId: number, @Query() query: OrderQueryDto) {
    return this.orderService.listForBranch(branchId, query);
  }

  @Get(':id')
  get(
    @CurrentBranchId() branchId: number,
    @Param('id', ParseBigIdPipe) id: bigint,
  ) {
    return this.orderService.getForBranch(branchId, id);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentBranchId() branchId: number,
    @Param('id', ParseBigIdPipe) id: bigint,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateStatus(branchId, id, dto);
  }
}
