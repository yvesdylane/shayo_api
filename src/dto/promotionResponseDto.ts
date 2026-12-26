import type { Prisma, PromotionType } from '@prisma/client';
import type { PromotionModel } from '../models/promotionModel';

export class PromotionResponseDto {
  id: number;
  name: string;
  description: string | null;
  type: PromotionType;
  config: Prisma.InputJsonValue;
  startDate: Date;
  endDate: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;

  static from(promotion: PromotionModel): PromotionResponseDto {
    const dto = new PromotionResponseDto();
    dto.id = promotion.id;
    dto.name = promotion.name;
    dto.description = promotion.description;
    dto.type = promotion.type;
    dto.config = promotion.config;
    dto.startDate = promotion.startDate;
    dto.endDate = promotion.endDate;
    dto.isActive = promotion.isActive;
    dto.createdAt = promotion.createdAt;
    dto.updatedAt = promotion.updatedAt;
    return dto;
  }
}
