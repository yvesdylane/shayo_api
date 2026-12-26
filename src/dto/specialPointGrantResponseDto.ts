import type { SpecialPointGrantModel } from '../models/specialPointGrantModel';

export class SpecialPointGrantResponseDto {
  id: number;
  amount: number;
  remaining: number;
  expiresAt: Date;
  source: string | null;
  createdAt: Date;

  static from(
    specialPointGrant: SpecialPointGrantModel,
  ): SpecialPointGrantResponseDto {
    const dto = new SpecialPointGrantResponseDto();
    dto.id = specialPointGrant.id;
    dto.amount = specialPointGrant.amount;
    dto.remaining = specialPointGrant.remaining;
    dto.expiresAt = specialPointGrant.expiresAt;
    dto.source = specialPointGrant.source;
    dto.createdAt = specialPointGrant.createdAt;
    return dto;
  }
}
