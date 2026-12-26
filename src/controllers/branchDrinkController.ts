import { Body, Delete, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { BranchAdminController } from '../decorators/branchAdminControllerDecorator';
import { CurrentBranchId } from '../decorators/currentBranchIdDecorator';
import { OverrideBranchDrinkDto } from '../dto/overrideBranchDrinkDto';
import { UpdateBranchMenuItemDto } from '../dto/updateBranchMenuItemDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { BranchDrinkService } from '../services/branchDrinkService';

@BranchAdminController('branch-admin/drinks')
export class BranchDrinkController {
  constructor(private readonly drinkService: BranchDrinkService) {}

  @Post()
  @HttpCode(200)
  override(
    @CurrentBranchId() branchId: number,
    @Body() dto: OverrideBranchDrinkDto,
  ) {
    return this.drinkService.override(branchId, dto);
  }

  @Patch(':id')
  update(
    @CurrentBranchId() branchId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateBranchMenuItemDto,
  ) {
    return this.drinkService.update(branchId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  reset(
    @CurrentBranchId() branchId: number,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.drinkService.reset(branchId, id);
  }
}
