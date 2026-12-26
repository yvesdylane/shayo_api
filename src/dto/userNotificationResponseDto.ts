import type { UserNotificationModel } from '../models/userNotificationModel';

export class UserNotificationResponseDto {
  id: number;
  content: string;
  isRead: boolean;
  createdAt: Date;

  static from(
    userNotification: UserNotificationModel,
  ): UserNotificationResponseDto {
    const dto = new UserNotificationResponseDto();
    dto.id = userNotification.id;
    dto.content = userNotification.content;
    dto.isRead = userNotification.isRead;
    dto.createdAt = userNotification.createdAt;
    return dto;
  }
}
