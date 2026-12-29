import { Module } from '@nestjs/common';
import { RestaurantBranchController } from '../controllers/restaurantBranchController';
import { RestaurantDishController } from '../controllers/restaurantDishController';
import { RestaurantDrinkController } from '../controllers/restaurantDrinkController';
import { RestaurantOverviewController } from '../controllers/restaurantOverviewController';
import { RestaurantStaffController } from '../controllers/restaurantStaffController';
import { BranchWalletService } from '../services/branchWalletService';
import { RestaurantDishService } from '../services/restaurantDishService';
import { RestaurantDrinkService } from '../services/restaurantDrinkService';
import { StaffService } from '../services/staffService';
import { AuthModule } from './authModule';
import { OrderModule } from './orderModule';
import { ReportModule } from './reportModule';
import { RestaurantModule } from './restaurantModule';

@Module({
  imports: [AuthModule, OrderModule, RestaurantModule, ReportModule],
  controllers: [
    RestaurantBranchController,
    RestaurantDishController,
    RestaurantDrinkController,
    RestaurantStaffController,
    RestaurantOverviewController,
  ],
  providers: [
    RestaurantDishService,
    RestaurantDrinkService,
    StaffService,
    BranchWalletService,
  ],
  exports: [BranchWalletService],
})
export class RestaurantAdminModule {}
