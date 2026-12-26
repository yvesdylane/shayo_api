import { Module } from '@nestjs/common';
import { NotificationController } from '../controllers/notificationController';
import { NotificationService } from '../services/notificationService';
import { AuthModule } from './authModule';

@Module({
  imports: [AuthModule],
  controllers: [NotificationController],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
