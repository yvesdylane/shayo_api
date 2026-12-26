import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../decorators/currentUserDecorator';
import { TopUpDto } from '../dto/topUpDto';
import { TransactionQueryDto } from '../dto/transactionQueryDto';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { VerifiedUserGuard } from '../guards/verifiedUserGuard';
import { WalletService } from '../services/walletService';
import type { AuthUser } from '../types/authUser';

@Controller('wallet')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get()
  getWallet(@CurrentUser() user: AuthUser) {
    return this.walletService.getWallet(user.userId);
  }

  @Post('top-up')
  @UseGuards(VerifiedUserGuard)
  @Throttle({ global: { limit: 10, ttl: 60_000 } })
  topUp(@CurrentUser() user: AuthUser, @Body() dto: TopUpDto) {
    return this.walletService.topUp(user.userId, dto);
  }

  @Get('transactions')
  listTransactions(
    @CurrentUser() user: AuthUser,
    @Query() query: TransactionQueryDto,
  ) {
    return this.walletService.listTransactions(user.userId, query);
  }
}
