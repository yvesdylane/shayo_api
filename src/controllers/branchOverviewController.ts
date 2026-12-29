import { Body, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { BranchAdminController } from '../decorators/branchAdminControllerDecorator';
import { CurrentBranchId } from '../decorators/currentBranchIdDecorator';
import { CurrentUser } from '../decorators/currentUserDecorator';
import { NotificationQueryDto } from '../dto/notificationQueryDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { ReportQueryDto } from '../dto/reportQueryDto';
import { RequestPayoutDto } from '../dto/requestPayoutDto';
import { ReviewQueryDto } from '../dto/reviewQueryDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { BranchWalletService } from '../services/branchWalletService';
import { MenuService } from '../services/menuService';
import { NotificationService } from '../services/notificationService';
import { PayoutService } from '../services/payoutService';
import { ReportService } from '../services/reportService';
import { ReviewService } from '../services/reviewService';
import type { AuthUser } from '../types/authUser';

@BranchAdminController('branch-admin')
export class BranchOverviewController {
  constructor(
    private readonly menuService: MenuService,
    private readonly reviewService: ReviewService,
    private readonly walletService: BranchWalletService,
    private readonly payoutService: PayoutService,
    private readonly notificationService: NotificationService,
    private readonly reportService: ReportService,
  ) {}

  @Get('menu')
  getMenu(
    @CurrentBranchId() branchId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.menuService.getMenu(branchId, query);
  }

  @Get('reviews')
  listReviews(
    @CurrentBranchId() branchId: number,
    @Query() query: ReviewQueryDto,
  ) {
    return this.reviewService.listForBranch(branchId, query);
  }

  @Get('reports')
  getReport(
    @CurrentBranchId() branchId: number,
    @Query() query: ReportQueryDto,
  ) {
    return this.reportService.forBranch(branchId, query);
  }

  @Get('wallet')
  getWallet(@CurrentBranchId() branchId: number) {
    return this.walletService.getForBranch(branchId);
  }

  @Post('payout-request')
  requestPayout(
    @CurrentBranchId() branchId: number,
    @CurrentUser() user: AuthUser,
    @Body() dto: RequestPayoutDto,
  ) {
    return this.payoutService.request(branchId, user.userId, dto);
  }

  @Get('payout-requests')
  listPayouts(
    @CurrentBranchId() branchId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.payoutService.listForBranch(branchId, query);
  }

  @Get('notifications')
  listNotifications(
    @CurrentBranchId() branchId: number,
    @Query() query: NotificationQueryDto,
  ) {
    return this.notificationService.listForBranch(branchId, query);
  }

  @Patch('notifications/:id/read')
  markRead(
    @CurrentBranchId() branchId: number,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.notificationService.markReadForBranch(branchId, id);
  }
}
