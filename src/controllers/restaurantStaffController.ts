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
import { AddStaffDto } from '../dto/addStaffDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { UpdateStaffDto } from '../dto/updateStaffDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { StaffService } from '../services/staffService';

@RestaurantAdminController('restaurant-admin/staff')
export class RestaurantStaffController {
  constructor(private readonly staffService: StaffService) {}

  @Get()
  list(
    @CurrentRestaurantId() restaurantId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.staffService.list(restaurantId, query);
  }

  @Post()
  add(@CurrentRestaurantId() restaurantId: number, @Body() dto: AddStaffDto) {
    return this.staffService.add(restaurantId, dto);
  }

  @Patch(':id')
  update(
    @CurrentRestaurantId() restaurantId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateStaffDto,
  ) {
    return this.staffService.update(restaurantId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentRestaurantId() restaurantId: number,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.staffService.remove(restaurantId, id);
  }
}
