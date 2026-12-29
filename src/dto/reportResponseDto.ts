/** The sales of one day, in Cameroon time. */
export class DailySalesDto {
  /** YYYY-MM-DD */
  day: string;
  orders: number;
  sales: number;
}

export class BranchSalesDto {
  branchId: number;
  branchName: string;
  restaurantId: number;
  restaurantName: string;
  orders: number;
  sales: number;
}

export class ItemSalesDto {
  type: 'dish' | 'drink';
  /** The id in the catalogue. */
  itemId: number;
  name: string;
  quantity: number;
  sales: number;
}

/** Sales count orders that were delivered, by the day they were placed. */
export class ReportResponseDto {
  from: Date;
  to: Date;
  /** FCFA */
  sales: number;
  orders: number;
  averageOrder: number;
  cancelledOrders: number;
  days: DailySalesDto[];
  branches: BranchSalesDto[];
  bestSellers: ItemSalesDto[];
}
