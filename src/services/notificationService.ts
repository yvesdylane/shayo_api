import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BranchNotificationResponseDto } from '../dto/branchNotificationResponseDto';
import { NotificationQueryDto } from '../dto/notificationQueryDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { UserNotificationResponseDto } from '../dto/userNotificationResponseDto';
import { BranchNotificationModel } from '../models/branchNotificationModel';
import { UserNotificationModel } from '../models/userNotificationModel';
import { PrismaService } from './prismaService';

@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  /** Pass the transaction, so nobody is told about something rolled back. */
  async notifyUser(
    tx: Prisma.TransactionClient,
    notification: UserNotificationModel,
  ): Promise<void> {
    await tx.userNotification.create({ data: notification });
  }

  async notifyBranch(
    tx: Prisma.TransactionClient,
    notification: BranchNotificationModel,
  ): Promise<void> {
    await tx.branchNotification.create({ data: notification });
  }

  async listForUser(userId: string, query: NotificationQueryDto) {
    const where = { userId, isRead: query.isRead };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.userNotification.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.userNotification.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => UserNotificationResponseDto.from(row)),
      total,
      query,
    );
  }

  async markReadForUser(userId: string, id: number) {
    const { count } = await this.prisma.userNotification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
    if (count === 0) throw new NotFoundException('Notification not found');
    return { id, isRead: true };
  }

  async listForBranch(branchId: number, query: NotificationQueryDto) {
    const where = { branchId, isRead: query.isRead };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.branchNotification.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.branchNotification.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => BranchNotificationResponseDto.from(row)),
      total,
      query,
    );
  }

  async markReadForBranch(branchId: number, id: number) {
    const { count } = await this.prisma.branchNotification.updateMany({
      where: { id, branchId },
      data: { isRead: true },
    });
    if (count === 0) throw new NotFoundException('Notification not found');
    return { id, isRead: true };
  }
}
