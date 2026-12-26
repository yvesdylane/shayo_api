import { Injectable, NotFoundException } from '@nestjs/common';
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

  async updateProfile(
    id: string,
    dto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    const row = await this.prisma.user.update({ where: { id }, data: dto });
    return UserResponseDto.from(new UserModel(row));
  }
}
