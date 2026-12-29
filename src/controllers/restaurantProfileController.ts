import { Body, Get, Patch } from '@nestjs/common';
import { CurrentRestaurantId } from '../decorators/currentRestaurantIdDecorator';
import { RestaurantAdminController } from '../decorators/restaurantAdminControllerDecorator';
import { UpdateOwnRestaurantDto } from '../dto/updateOwnRestaurantDto';
import { RestaurantProfileService } from '../services/restaurantProfileService';

@RestaurantAdminController('restaurant-admin/restaurant')
export class RestaurantProfileController {
  constructor(private readonly profileService: RestaurantProfileService) {}

  @Get()
  get(@CurrentRestaurantId() restaurantId: number) {
    return this.profileService.get(restaurantId);
  }

  @Patch()
  update(
    @CurrentRestaurantId() restaurantId: number,
    @Body() dto: UpdateOwnRestaurantDto,
  ) {
    return this.profileService.update(restaurantId, dto);
  }
}
