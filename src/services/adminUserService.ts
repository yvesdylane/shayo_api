import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminUpdateUserDto } from '../dto/adminUpdateUserDto';
import { AdminUserResponseDto } from '../dto/adminUserResponseDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { UserQueryDto } from '../dto/userQueryDto';
import { UserWalletResponseDto } from '../dto/userWalletResponseDto';
import type { AdminModel } from '../models/adminModel';
import { UserModel } from '../models/userModel';
import { AdminRank } from '../types/ranks';
import { PrismaService } from './prismaService';

@Injectable()
export class AdminUserService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: UserQueryDto) {
    const search = query.search && {
      contains: query.search,
      mode: 'insensitive' as const,
    };
    const where: Prisma.UserWhereInput = {
      isVerified: query.isVerified,
      isBanned: query.isBanned,
      ...(search && {
        OR: [
          { email: search },
          { userName: search },
          { firstName: search },
          { surName: search },
          { phone: search },
        ],
      }),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.user.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => AdminUserResponseDto.from(new UserModel(row))),
      total,
      query,
    );
  }

  async get(id: string) {
    const row = await this.prisma.user.findUnique({
      where: { id },
      include: { wallet: true, _count: { select: { orders: true } } },
    });
    if (!row) throw new NotFoundException('User not found');
    return {
      ...AdminUserResponseDto.from(row),
      wallet: row.wallet && UserWalletResponseDto.from(row.wallet),
      orderCount: row._count.orders,
    };
  }

  async update(
    admin: AdminModel,
    id: string,
    dto: AdminUpdateUserDto,
  ): Promise<AdminUserResponseDto> {
    const target = await this.prisma.user.findUnique({
      where: { id },
      include: { admin: true },
    });
    if (!target) throw new NotFoundException('User not found');
    if (target.admin && admin.rank !== AdminRank.Super) {
      throw new ForbiddenException('Only a super admin can change an admin');
    }
    if (dto.isBanned && id === admin.userId) {
      throw new ForbiddenException('You cannot ban yourself');
    }

    const verifiedAt = dto.isVerified
      ? (target.verifiedAt ?? new Date())
      : null;
    const row = await this.prisma.user.update({
      where: { id },
      data: {
        ...dto,
        verifiedAt: dto.isVerified === undefined ? undefined : verifiedAt,
      },
    });
    return AdminUserResponseDto.from(new UserModel(row));
  }
}
