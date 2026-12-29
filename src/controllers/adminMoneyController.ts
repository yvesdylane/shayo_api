import { Body, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { AdminController } from '../decorators/adminControllerDecorator';
import { CurrentAdmin } from '../decorators/currentAdminDecorator';
import { AdminTransactionQueryDto } from '../dto/adminTransactionQueryDto';
import { AdminWalletQueryDto } from '../dto/adminWalletQueryDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { ProcessPayoutDto } from '../dto/processPayoutDto';
import { ReviewTransactionDto } from '../dto/reviewTransactionDto';
import { AdminModel } from '../models/adminModel';
import { ParseBigIdPipe } from '../pipes/parseBigIdPipe';
import { AdminWalletService } from '../services/adminWalletService';
import { PayoutService } from '../services/payoutService';
import { TransactionService } from '../services/transactionService';

@AdminController('admin')
export class AdminMoneyController {
  constructor(
    private readonly transactionService: TransactionService,
    private readonly payoutService: PayoutService,
    private readonly walletService: AdminWalletService,
  ) {}

  @Get('transactions')
  listTransactions(@Query() query: AdminTransactionQueryDto) {
    return this.transactionService.list(query);
  }

  @Patch('transactions/:id/verify')
  verifyTransaction(
    @CurrentAdmin() admin: AdminModel,
    @Param('id', ParseBigIdPipe) id: bigint,
    @Body() dto: ReviewTransactionDto,
  ) {
    return this.transactionService.review(admin, id, dto);
  }

  @Get('wallets')
  listWallets(@Query() query: AdminWalletQueryDto) {
    return this.walletService.list(query);
  }

  @Get('payouts')
  listPayouts(@Query() query: PaginationQueryDto) {
    return this.payoutService.listPending(query);
  }

  @Post('payouts/:id/process')
  @HttpCode(200)
  processPayout(
    @CurrentAdmin() admin: AdminModel,
    @Param('id', ParseBigIdPipe) id: bigint,
    @Body() dto: ProcessPayoutDto,
  ) {
    return this.payoutService.process(admin, id, dto);
  }
}
