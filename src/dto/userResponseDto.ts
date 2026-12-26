import type { UserModel } from '../models/userModel';

export class UserResponseDto {
  id: string;
  firstName: string | null;
  surName: string | null;
  email: string;
  phone: string | null;
  userName: string;
  bio: string | null;
  dob: Date | null;
  region: string | null;
  image: string | null;
  isVerified: boolean;
  createdAt: Date;
  verifiedAt: Date | null;

  static from(user: UserModel): UserResponseDto {
    const dto = new UserResponseDto();
    dto.id = user.id;
    dto.firstName = user.firstName;
    dto.surName = user.surName;
    dto.email = user.email;
    dto.phone = user.phone;
    dto.userName = user.userName;
    dto.bio = user.bio;
    dto.dob = user.dob;
    dto.region = user.region;
    dto.image = user.image;
    dto.isVerified = user.isVerified;
    dto.createdAt = user.createdAt;
    dto.verifiedAt = user.verifiedAt;
    return dto;
  }
}
