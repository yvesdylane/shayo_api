import { Get, Query } from '@nestjs/common';
import { CurrentRestaurantId } from '../decorators/currentRestaurantIdDecorator';
import { RestaurantAdminController } from '../decorators/restaurantAdminControllerDecorator';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { RestaurantOrderQueryDto } from '../dto/restaurantOrderQueryDto';
import { BranchWalletService } from '../services/branchWalletService';
import { OrderService } from '../services/orderService';

@RestaurantAdminController('restaurant-admin')
export class RestaurantOverviewController {
  constructor(
    private readonly orderService: OrderService,
    private readonly walletService: BranchWalletService,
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

  @Get('wallet')
  getWallet(
    @CurrentRestaurantId() restaurantId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.walletService.getForRestaurant(restaurantId, query);
  }
}
