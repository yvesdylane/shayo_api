import { Get, Query } from '@nestjs/common';
import { CurrentRestaurantId } from '../decorators/currentRestaurantIdDecorator';
import { RestaurantAdminController } from '../decorators/restaurantAdminControllerDecorator';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { RestaurantOrderQueryDto } from '../dto/restaurantOrderQueryDto';
import { RestaurantReportQueryDto } from '../dto/restaurantReportQueryDto';
import { BranchWalletService } from '../services/branchWalletService';
import { ReportService } from '../services/reportService';
import { OrderService } from '../services/orderService';

@RestaurantAdminController('restaurant-admin')
export class RestaurantOverviewController {
  constructor(
    private readonly orderService: OrderService,
    private readonly walletService: BranchWalletService,
    private readonly reportService: ReportService,
  ) {}

  @Get('orders')
  listOrders(
    @CurrentRestaurantId() restaurantId: number,
    @Query() query: RestaurantOrderQueryDto,
  ) {
    return this.orderService.listForRestaurant(
      restaurantId,
      query.branchId,
      query,
    );
  }

  @Get('reports')
  getReport(
    @CurrentRestaurantId() restaurantId: number,
    @Query() query: RestaurantReportQueryDto,
  ) {
    return this.reportService.forRestaurant(
      restaurantId,
      query.branchId,
      query,
    );
  }

  @Get('wallet')
  getWallet(
    @CurrentRestaurantId() restaurantId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.walletService.getForRestaurant(restaurantId, query);
  }
}
