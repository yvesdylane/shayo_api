import { ReportResponseDto } from './reportResponseDto';

export class RestaurantSalesDto {
  restaurantId: number;
  restaurantName: string;
  orders: number;
  sales: number;
}

export class PlatformReportResponseDto extends ReportResponseDto {
  restaurants: RestaurantSalesDto[];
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
