import type { BranchNotificationModel } from '../models/branchNotificationModel';

export class BranchNotificationResponseDto {
  id: number;
  branchId: number;
  content: string;
  isRead: boolean;
  createdAt: Date;

  static from(
    branchNotification: BranchNotificationModel,
  ): BranchNotificationResponseDto {
    const dto = new BranchNotificationResponseDto();
    dto.id = branchNotification.id;
    dto.branchId = branchNotification.branchId;
    dto.content = branchNotification.content;
    dto.isRead = branchNotification.isRead;
    dto.createdAt = branchNotification.createdAt;
    return dto;
  }
}
