import type { AdminModel } from '../models/adminModel';

export class AdminResponseDto {
  id: number;
  userId: string;
  rank: string;
  createdAt: Date;

  static from(admin: AdminModel): AdminResponseDto {
    const dto = new AdminResponseDto();
    dto.id = admin.id;
    dto.userId = admin.userId;
    dto.rank = admin.rank;
    dto.createdAt = admin.createdAt;
    return dto;
  }
}
