import { Module } from '@nestjs/common';
import { BranchController } from '../controllers/branchController';
import { RestaurantController } from '../controllers/restaurantController';
import { BranchService } from '../services/branchService';
import { MenuService } from '../services/menuService';
import { RestaurantService } from '../services/restaurantService';

@Module({
  controllers: [RestaurantController, BranchController],
  providers: [RestaurantService, MenuService, BranchService],
  exports: [MenuService, BranchService],
})
export class RestaurantModule {}
