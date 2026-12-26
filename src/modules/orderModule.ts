import { Module } from '@nestjs/common';
import { OrderController } from '../controllers/orderController';
import { OrderService } from '../services/orderService';
import { AuthModule } from './authModule';
import { NotificationModule } from './notificationModule';
import { WalletModule } from './walletModule';

@Module({
  imports: [AuthModule, WalletModule, NotificationModule],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}
