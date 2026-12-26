import { PromotionType } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { QueryBoolean } from '../decorators/validationDecorators';
import { PaginationQueryDto } from './paginationQueryDto';

export class PromotionQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(PromotionType)
  type?: PromotionType;

  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  isActive?: boolean;
}
