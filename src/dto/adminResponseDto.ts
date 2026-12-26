import type { AdminModel } from '../models/adminModel';
import type { UserModel } from '../models/userModel';

export class AdminResponseDto {
  id: number;
  userId: string;
  rank: string;
  email: string;
  userName: string;
  createdAt: Date;

  static from(admin: AdminModel & { user: UserModel }): AdminResponseDto {
    const dto = new AdminResponseDto();
    dto.id = admin.id;
    dto.userId = admin.userId;
    dto.rank = admin.rank;
    dto.email = admin.user.email;
    dto.userName = admin.user.userName;
    dto.createdAt = admin.createdAt;
    return dto;
  }
}
