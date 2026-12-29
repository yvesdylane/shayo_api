import { Injectable, NotFoundException } from '@nestjs/common';
import { SendNotificationDto } from '../dto/sendNotificationDto';
import { BranchNotificationModel } from '../models/branchNotificationModel';
import { UserNotificationModel } from '../models/userNotificationModel';
import { PrismaService } from './prismaService';

/** Notifications that an admin writes by hand. */
@Injectable()
export class BroadcastService {
  constructor(private readonly prisma: PrismaService) {}

  /** Tells every recipient, or nobody when one of them does not exist. */
  async send(dto: SendNotificationDto) {
    return { recipients: await this.deliver(dto) };
  }

  private deliver(dto: SendNotificationDto): Promise<number> {
    switch (dto.audience) {
      // One statement, so the accounts are not loaded into memory
      case 'all_users':
        return this.prisma.$executeRaw`
          INSERT INTO user_notifications (user_id, content)
          SELECT id, ${dto.content} FROM users WHERE NOT is_banned`;
      case 'all_branches':
        return this.prisma.$executeRaw`
          INSERT INTO branch_notifications (branch_id, content)
          SELECT id, ${dto.content} FROM restaurant_branches`;
      case 'users':
        return this.toUsers(dto.userIds!, dto.content);
      case 'branches':
        return this.toBranches({ id: { in: dto.branchIds! } }, dto);
      case 'restaurant':
        return this.toBranches({ restaurantId: dto.restaurantId! }, dto);
    }
  }

  private async toUsers(userIds: string[], content: string): Promise<number> {
    const known = await this.prisma.user.count({
      where: { id: { in: userIds } },
    });
    if (known !== userIds.length) {
      throw new NotFoundException('Some of these users do not exist');
    }
    const { count } = await this.prisma.userNotification.createMany({
      data: userIds.map(
        (userId) => new UserNotificationModel({ userId, content }),
      ),
    });
    return count;
  }

  private async toBranches(
    where: { id: { in: number[] } } | { restaurantId: number },
    dto: SendNotificationDto,
  ): Promise<number> {
    const branches = await this.prisma.restaurantBranch.findMany({
      where,
      select: { id: true },
    });
    const expected = dto.audience === 'branches' ? dto.branchIds!.length : 1;
    if (branches.length < expected) {
      throw new NotFoundException('No branch matches, or some do not exist');
    }
    const { count } = await this.prisma.branchNotification.createMany({
      data: branches.map(
        (branch) =>
          new BranchNotificationModel({
            branchId: branch.id,
            content: dto.content,
          }),
      ),
    });
    return count;
  }
}
