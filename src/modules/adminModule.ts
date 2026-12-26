import { Module } from '@nestjs/common';
import { AdminAuthController } from '../controllers/adminAuthController';
import { AdminMoneyController } from '../controllers/adminMoneyController';
import { AdminPlatformController } from '../controllers/adminPlatformController';
import { AdminPromotionController } from '../controllers/adminPromotionController';
import { AdminRestaurantController } from '../controllers/adminRestaurantController';
import { AdminUserController } from '../controllers/adminUserController';
import { AdminRestaurantService } from '../services/adminRestaurantService';
import { AdminService } from '../services/adminService';
import { AdminUserService } from '../services/adminUserService';
import { DashboardService } from '../services/dashboardService';
import { PointGrantService } from '../services/pointGrantService';
import { TransactionService } from '../services/transactionService';
import { AuthModule } from './authModule';
import { NotificationModule } from './notificationModule';
import { PayoutModule } from './payoutModule';
import { RestaurantModule } from './restaurantModule';
import { WalletModule } from './walletModule';

@Module({
  imports: [
    AuthModule,
    WalletModule,
    NotificationModule,
    PayoutModule,
    RestaurantModule,
  ],
  controllers: [
    AdminAuthController,
    AdminUserController,
    AdminRestaurantController,
    AdminMoneyController,
    AdminPromotionController,
    AdminPlatformController,
  ],
  providers: [
    AdminService,
    AdminUserService,
    AdminRestaurantService,
    DashboardService,
    PointGrantService,
    TransactionService,
  ],
})
export class AdminModule {}
