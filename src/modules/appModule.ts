import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from '../controllers/appController';
import { ThrottlerBehindProxyGuard } from '../guards/throttlerGuard';
import { AppService } from '../services/appService';
import { AdminModule } from './adminModule';
import { AuthModule } from './authModule';
import { BranchAdminModule } from './branchAdminModule';
import { NotificationModule } from './notificationModule';
import { OrderModule } from './orderModule';
import { PrismaModule } from './prismaModule';
import { RestaurantAdminModule } from './restaurantAdminModule';
import { RestaurantModule } from './restaurantModule';
import { ReviewModule } from './reviewModule';
import { WalletModule } from './walletModule';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ name: 'global', ttl: 60000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    RestaurantModule,
    WalletModule,
    OrderModule,
    ReviewModule,
    NotificationModule,
    AdminModule,
    RestaurantAdminModule,
    BranchAdminModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerBehindProxyGuard },
  ],
})
export class AppModule {}
