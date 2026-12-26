import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { QueryBoolean } from '../decorators/validationDecorators';
import { PaginationQueryDto } from './paginationQueryDto';

export class UserQueryDto extends PaginationQueryDto {
  /** Part of the name, username, email or phone number. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  isVerified?: boolean;

  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  isBanned?: boolean;
}
