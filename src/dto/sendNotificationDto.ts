import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { IsId } from '../decorators/validationDecorators';

export const AUDIENCES = [
  'all_users',
  'all_branches',
  'users',
  'restaurant',
  'branches',
] as const;
export type Audience = (typeof AUDIENCES)[number];

const MAX_RECIPIENTS = 1000;

export class SendNotificationDto {
  @IsIn(AUDIENCES)
  audience: Audience;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  content: string;

  @ValidateIf((dto: SendNotificationDto) => dto.audience === 'users')
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_RECIPIENTS)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  userIds?: string[];

  @ValidateIf((dto: SendNotificationDto) => dto.audience === 'branches')
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_RECIPIENTS)
  @ArrayUnique()
  @IsId({ each: true })
  branchIds?: number[];

  /** Every branch of this restaurant. */
  @ValidateIf((dto: SendNotificationDto) => dto.audience === 'restaurant')
  @IsId()
  restaurantId?: number;
}
