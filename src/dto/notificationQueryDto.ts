import { IsBoolean, IsOptional } from 'class-validator';
import { QueryBoolean } from '../decorators/validationDecorators';
import { PaginationQueryDto } from './paginationQueryDto';

export class NotificationQueryDto extends PaginationQueryDto {
  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  isRead?: boolean;
}
