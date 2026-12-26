import type { UserModel } from '../models/userModel';
import { UserResponseDto } from './userResponseDto';

/** What platform admins see on top of the public account fields. */
export class AdminUserResponseDto extends UserResponseDto {
  isBanned: boolean;
  lastLogin: Date | null;
  updatedAt: Date;

  static from(user: UserModel): AdminUserResponseDto {
    const dto = Object.assign(
      new AdminUserResponseDto(),
      UserResponseDto.from(user),
    );
    dto.isBanned = user.isBanned;
    dto.lastLogin = user.lastLogin;
    dto.updatedAt = user.updatedAt;
    return dto;
  }
}
