import { Injectable, NotFoundException } from '@nestjs/common';
import { AccessResponseDto } from '../dto/accessResponseDto';
import { RestaurantAccessDto } from '../dto/restaurantAccessDto';
import { UpdateProfileDto } from '../dto/updateProfileDto';
import { UserResponseDto } from '../dto/userResponseDto';
import { UserModel } from '../models/userModel';
import type { AuthUser } from '../types/authUser';
import { PrismaService } from './prismaService';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(id: string): Promise<UserResponseDto> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('User not found');
    return UserResponseDto.from(new UserModel(row));
  }

  /** What this session opens. The rank only counts after the admin login. */
  async getAccess({ userId: id, token }: AuthUser): Promise<AccessResponseDto> {
    const [admin, staff] = await this.prisma.$transaction([
      this.prisma.admin.findUnique({ where: { userId: id } }),
      this.prisma.restaurantUser.findMany({
        where: { userId: id },
        include: { restaurant: true, branch: true },
        orderBy: { id: 'asc' },
      }),
    ]);
    const dto = new AccessResponseDto();
    dto.adminRank = (token.isAdminSession && admin?.rank) || null;
    dto.restaurants = staff.map((row) => RestaurantAccessDto.from(row));
    return dto;
  }

  async updateProfile(
    id: string,
    dto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    const row = await this.prisma.user.update({ where: { id }, data: dto });
    return UserResponseDto.from(new UserModel(row));
  }
}
