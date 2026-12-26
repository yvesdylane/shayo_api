import { Module } from '@nestjs/common';
import { PayoutService } from '../services/payoutService';
import { NotificationModule } from './notificationModule';

@Module({
  imports: [NotificationModule],
  providers: [PayoutService],
  exports: [PayoutService],
})
export class PayoutModule {}
