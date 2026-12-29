import { Injectable, NotFoundException } from '@nestjs/common';
import { AccessResponseDto } from '../dto/accessResponseDto';
import { RestaurantAccessDto } from '../dto/restaurantAccessDto';
import { UpdateProfileDto } from '../dto/updateProfileDto';
import { UserResponseDto } from '../dto/userResponseDto';
import { UserModel } from '../models/userModel';
import { PrismaService } from './prismaService';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(id: string): Promise<UserResponseDto> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('User not found');
    return UserResponseDto.from(new UserModel(row));
  }

  /** The platform rank and the restaurant roles of a user. */
  async getAccess(id: string): Promise<AccessResponseDto> {
    const [admin, staff] = await this.prisma.$transaction([
      this.prisma.admin.findUnique({ where: { userId: id } }),
      this.prisma.restaurantUser.findMany({
        where: { userId: id },
        include: { restaurant: true, branch: true },
        orderBy: { id: 'asc' },
      }),
    ]);
    const dto = new AccessResponseDto();
    dto.adminRank = admin?.rank ?? null;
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
