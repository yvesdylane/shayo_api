/** A row of the `user_notifications` table. */
export class UserNotificationModel {
  id: number;
  userId: string;
  content: string;
  isRead: boolean;
  createdAt: Date;

  constructor(
    data: Partial<UserNotificationModel> &
      Pick<UserNotificationModel, 'userId' | 'content'>,
  ) {
    Object.assign(this, data);
  }
}
