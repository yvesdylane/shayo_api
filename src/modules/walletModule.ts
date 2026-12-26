import { Module } from '@nestjs/common';
import { WalletController } from '../controllers/walletController';
import { PromotionService } from '../services/promotionService';
import { SystemSettingService } from '../services/systemSettingService';
import { WalletService } from '../services/walletService';
import { AuthModule } from './authModule';

@Module({
  imports: [AuthModule],
  controllers: [WalletController],
  providers: [WalletService, SystemSettingService, PromotionService],
  exports: [WalletService, SystemSettingService, PromotionService],
})
export class WalletModule {}
