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
import { AddRestaurantDishDto } from '../dto/addRestaurantDishDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { UpdateMenuItemDto } from '../dto/updateMenuItemDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { RestaurantDishService } from '../services/restaurantDishService';

@RestaurantAdminController('restaurant-admin/dishes')
export class RestaurantDishController {
  constructor(private readonly dishService: RestaurantDishService) {}

  @Get()
  list(
    @CurrentRestaurantId() restaurantId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.dishService.list(restaurantId, query);
  }

  @Post()
  add(
    @CurrentRestaurantId() restaurantId: number,
    @Body() dto: AddRestaurantDishDto,
  ) {
    return this.dishService.add(restaurantId, dto);
  }

  @Patch(':id')
  update(
    @CurrentRestaurantId() restaurantId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.dishService.update(restaurantId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentRestaurantId() restaurantId: number,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.dishService.remove(restaurantId, id);
  }
}
