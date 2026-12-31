import { ReportResponseDto } from './reportResponseDto';

export class RestaurantSalesDto {
  restaurantId: number;
  restaurantName: string;
  orders: number;
  sales: number;
}

/** What the promotions paid on the orders of one restaurant. */
export class RestaurantPromotionDto {
  restaurantId: number;
  restaurantName: string;
  /** Delivered orders, and how many of them had a discount. */
  orders: number;
  discountedOrders: number;
  points: number;
}

export class PlatformReportResponseDto extends ReportResponseDto {
  restaurants: RestaurantSalesDto[];
  /** Starting with the restaurant that cost the most. */
  promotionRestaurants: RestaurantPromotionDto[];
  newCustomers: number;
  /** FCFA of the top-ups verified in the period. */
  topUps: number;
  /** FCFA of the payouts sent in the period. */
  payouts: number;
  /** Points that the platform paid on delivered orders. */
  promotionPoints: number;
  /** Special points given in the period. */
  freePoints: number;
}
