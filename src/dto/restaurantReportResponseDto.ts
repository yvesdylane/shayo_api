import { ItemSalesDto, ReportResponseDto } from './reportResponseDto';

export class RestaurantReportResponseDto extends ReportResponseDto {
  /** Items on the menu that sold the least, starting with those never sold. */
  leastSold: ItemSalesDto[];
}
