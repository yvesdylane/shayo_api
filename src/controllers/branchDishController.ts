import { Body, Delete, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { BranchAdminController } from '../decorators/branchAdminControllerDecorator';
import { CurrentBranchId } from '../decorators/currentBranchIdDecorator';
import { OverrideBranchDishDto } from '../dto/overrideBranchDishDto';
import { UpdateBranchMenuItemDto } from '../dto/updateBranchMenuItemDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { BranchDishService } from '../services/branchDishService';

@BranchAdminController('branch-admin/dishes')
export class BranchDishController {
  constructor(private readonly dishService: BranchDishService) {}

  @Post()
  @HttpCode(200)
  override(
    @CurrentBranchId() branchId: number,
    @Body() dto: OverrideBranchDishDto,
  ) {
    return this.dishService.override(branchId, dto);
  }

  @Patch(':id')
  update(
    @CurrentBranchId() branchId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateBranchMenuItemDto,
  ) {
    return this.dishService.update(branchId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  reset(
    @CurrentBranchId() branchId: number,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.dishService.reset(branchId, id);
  }
}
