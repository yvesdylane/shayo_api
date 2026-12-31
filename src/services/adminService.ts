import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdminResponseDto } from '../dto/adminResponseDto';
import { CreateAdminDto } from '../dto/createAdminDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { AdminModel } from '../models/adminModel';
import { AdminRank } from '../types/ranks';
import { PrismaService } from './prismaService';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationQueryDto) {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.admin.findMany({
        include: { user: true },
        orderBy: { id: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.admin.count(),
    ]);
    return new PaginatedDto(
      rows.map((row) => AdminResponseDto.from(row)),
      total,
      query,
    );
  }

  async create(dto: CreateAdminDto): Promise<AdminResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      include: { admin: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (!user.isVerified) {
      throw new ConflictException('This person must verify their email first');
    }
    if (user.admin) throw new ConflictException('This user is already admin');

    const row = await this.prisma.admin.create({
      data: new AdminModel({ userId: user.id, rank: dto.rank }),
      include: { user: true },
    });
    return AdminResponseDto.from(row);
  }

  async remove(actor: AdminModel, id: number): Promise<void> {
    if (actor.id === id) {
      throw new ForbiddenException('You cannot remove yourself');
    }
    await this.prisma.$transaction(async (tx) => {
      // Two super admins removing each other would leave the platform without
      // one, so take turns and check that the actor is still there.
      await tx.$queryRaw`SELECT id FROM admins WHERE rank = ${AdminRank.Super} ORDER BY id FOR UPDATE`;
      const current = await tx.admin.findUnique({ where: { id: actor.id } });
      if (!current) throw new ForbiddenException('Super admin access required');
      await tx.admin.delete({ where: { id } });
    });
  }
}
