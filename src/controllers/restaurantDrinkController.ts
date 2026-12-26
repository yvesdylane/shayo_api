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
import { AddRestaurantDrinkDto } from '../dto/addRestaurantDrinkDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { UpdateMenuItemDto } from '../dto/updateMenuItemDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { RestaurantDrinkService } from '../services/restaurantDrinkService';

@RestaurantAdminController('restaurant-admin/drinks')
export class RestaurantDrinkController {
  constructor(private readonly drinkService: RestaurantDrinkService) {}

  @Get()
  list(
    @CurrentRestaurantId() restaurantId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.drinkService.list(restaurantId, query);
  }

  @Post()
  add(
    @CurrentRestaurantId() restaurantId: number,
    @Body() dto: AddRestaurantDrinkDto,
  ) {
    return this.drinkService.add(restaurantId, dto);
  }

  @Patch(':id')
  update(
    @CurrentRestaurantId() restaurantId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.drinkService.update(restaurantId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentRestaurantId() restaurantId: number,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.drinkService.remove(restaurantId, id);
  }
}
