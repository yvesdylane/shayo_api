import { Module } from '@nestjs/common';
import { BranchDishController } from '../controllers/branchDishController';
import { BranchDrinkController } from '../controllers/branchDrinkController';
import { BranchOrderController } from '../controllers/branchOrderController';
import { BranchOverviewController } from '../controllers/branchOverviewController';
import { BranchDishService } from '../services/branchDishService';
import { BranchDrinkService } from '../services/branchDrinkService';
import { AuthModule } from './authModule';
import { NotificationModule } from './notificationModule';
import { OrderModule } from './orderModule';
import { PayoutModule } from './payoutModule';
import { ReportModule } from './reportModule';
import { RestaurantAdminModule } from './restaurantAdminModule';
import { RestaurantModule } from './restaurantModule';
import { ReviewModule } from './reviewModule';

@Module({
  imports: [
    AuthModule,
    RestaurantModule,
    RestaurantAdminModule,
    OrderModule,
    ReviewModule,
    PayoutModule,
    NotificationModule,
    ReportModule,
  ],
  controllers: [
    BranchDishController,
    BranchDrinkController,
    BranchOrderController,
    BranchOverviewController,
  ],
  providers: [BranchDishService, BranchDrinkService],
})
export class BranchAdminModule {}
