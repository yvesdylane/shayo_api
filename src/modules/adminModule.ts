import { Module } from '@nestjs/common';
import { AdminAuthController } from '../controllers/adminAuthController';
import { AdminDishController } from '../controllers/adminDishController';
import { AdminDrinkController } from '../controllers/adminDrinkController';
import { AdminMoneyController } from '../controllers/adminMoneyController';
import { AdminNotificationController } from '../controllers/adminNotificationController';
import { AdminOrderController } from '../controllers/adminOrderController';
import { AdminPlatformController } from '../controllers/adminPlatformController';
import { AdminPointGrantController } from '../controllers/adminPointGrantController';
import { AdminPromotionController } from '../controllers/adminPromotionController';
import { AdminRestaurantController } from '../controllers/adminRestaurantController';
import { AdminReviewController } from '../controllers/adminReviewController';
import { AdminUserController } from '../controllers/adminUserController';
import { AdminOrderService } from '../services/adminOrderService';
import { AdminRestaurantService } from '../services/adminRestaurantService';
import { AdminReviewService } from '../services/adminReviewService';
import { AdminService } from '../services/adminService';
import { AdminUserService } from '../services/adminUserService';
import { AdminWalletService } from '../services/adminWalletService';
import { BroadcastService } from '../services/broadcastService';
import { CatalogueDishService } from '../services/catalogueDishService';
import { CatalogueDrinkService } from '../services/catalogueDrinkService';
import { DashboardService } from '../services/dashboardService';
import { PointGrantService } from '../services/pointGrantService';
import { TransactionService } from '../services/transactionService';
import { AuthModule } from './authModule';
import { NotificationModule } from './notificationModule';
import { OrderModule } from './orderModule';
import { PayoutModule } from './payoutModule';
import { RestaurantModule } from './restaurantModule';
import { ReviewModule } from './reviewModule';
import { WalletModule } from './walletModule';

@Module({
  imports: [
    AuthModule,
    WalletModule,
    NotificationModule,
    PayoutModule,
    RestaurantModule,
    OrderModule,
    ReviewModule,
  ],
  controllers: [
    AdminAuthController,
    AdminUserController,
    AdminRestaurantController,
    AdminMoneyController,
    AdminPromotionController,
    AdminPlatformController,
    AdminOrderController,
    AdminReviewController,
    AdminDishController,
    AdminDrinkController,
    AdminNotificationController,
    AdminPointGrantController,
  ],
  providers: [
    AdminService,
    AdminUserService,
    AdminRestaurantService,
    AdminOrderService,
    AdminReviewService,
    DashboardService,
    PointGrantService,
    TransactionService,
    CatalogueDishService,
    CatalogueDrinkService,
    BroadcastService,
    AdminWalletService,
  ],
})
export class AdminModule {}
