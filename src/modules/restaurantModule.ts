import { Module } from '@nestjs/common';
import { BranchController } from '../controllers/branchController';
import { RestaurantController } from '../controllers/restaurantController';
import { MenuService } from '../services/menuService';
import { RestaurantService } from '../services/restaurantService';

@Module({
  controllers: [RestaurantController, BranchController],
  providers: [RestaurantService, MenuService],
  exports: [MenuService],
})
export class RestaurantModule {}
