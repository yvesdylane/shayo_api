import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsId, IsOmittable } from '../decorators/validationDecorators';
import { OrderItemDto } from './orderItemDto';

const MAX_LINES = 50;
const itemId = (item: OrderItemDto) => item?.id;

export class CreateOrderDto {
  @IsId()
  branchId: number;

  @IsOmittable()
  @IsArray()
  @ArrayMaxSize(MAX_LINES)
  @ArrayUnique(itemId)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  dishes: OrderItemDto[] = [];

  @IsOmittable()
  @IsArray()
  @ArrayMaxSize(MAX_LINES)
  @ArrayUnique(itemId)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  drinks: OrderItemDto[] = [];

  @IsOmittable()
  @IsBoolean()
  isDelivery: boolean = false;

  @ValidateIf((dto: CreateOrderDto) => dto.isDelivery)
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  deliveryAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  specialInstructions?: string;
}
