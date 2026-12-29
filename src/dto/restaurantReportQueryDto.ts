import { Type } from 'class-transformer';
import { IsOptional } from 'class-validator';
import { IsId } from '../decorators/validationDecorators';
import { ReportQueryDto } from './reportQueryDto';

export class RestaurantReportQueryDto extends ReportQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsId()
  branchId?: number;
}
