import {
  Body,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentRestaurantId } from '../decorators/currentRestaurantIdDecorator';
import { RestaurantAdminController } from '../decorators/restaurantAdminControllerDecorator';
import { CreateBranchDto } from '../dto/createBranchDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { UpdateBranchDto } from '../dto/updateBranchDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { BranchService } from '../services/branchService';

@RestaurantAdminController('restaurant-admin/branches')
export class RestaurantBranchController {
  constructor(private readonly branchService: BranchService) {}

  @Get()
  list(
    @CurrentRestaurantId() restaurantId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.branchService.list(restaurantId, query);
  }

  @Post()
  create(
    @CurrentRestaurantId() restaurantId: number,
    @Body() dto: CreateBranchDto,
  ) {
    return this.branchService.create(restaurantId, dto);
  }

  @Patch(':id')
  update(
    @CurrentRestaurantId() restaurantId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateBranchDto,
  ) {
    return this.branchService.update(restaurantId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentRestaurantId() restaurantId: number,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.branchService.remove(restaurantId, id);
  }
}
