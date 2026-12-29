import { Module } from '@nestjs/common';
import { RestaurantBranchController } from '../controllers/restaurantBranchController';
import { RestaurantDishController } from '../controllers/restaurantDishController';
import { RestaurantDrinkController } from '../controllers/restaurantDrinkController';
import { RestaurantOverviewController } from '../controllers/restaurantOverviewController';
import { RestaurantProfileController } from '../controllers/restaurantProfileController';
import { RestaurantStaffController } from '../controllers/restaurantStaffController';
import { BranchWalletService } from '../services/branchWalletService';
import { RestaurantDishService } from '../services/restaurantDishService';
import { RestaurantDrinkService } from '../services/restaurantDrinkService';
import { RestaurantProfileService } from '../services/restaurantProfileService';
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
    RestaurantProfileController,
  ],
  providers: [
    RestaurantDishService,
    RestaurantDrinkService,
    StaffService,
    RestaurantProfileService,
    BranchWalletService,
  ],
  exports: [BranchWalletService],
})
export class RestaurantAdminModule {}
