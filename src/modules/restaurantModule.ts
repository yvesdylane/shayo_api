import { Module } from '@nestjs/common';
import { BranchController } from '../controllers/branchController';
import { DishController } from '../controllers/dishController';
import { RestaurantController } from '../controllers/restaurantController';
import { BranchService } from '../services/branchService';
import { DishListingService } from '../services/dishListingService';
import { MenuService } from '../services/menuService';
import { RestaurantService } from '../services/restaurantService';

@Module({
  controllers: [RestaurantController, BranchController, DishController],
  providers: [
    RestaurantService,
    MenuService,
    BranchService,
    DishListingService,
  ],
  exports: [MenuService, BranchService],
})
export class RestaurantModule {}
