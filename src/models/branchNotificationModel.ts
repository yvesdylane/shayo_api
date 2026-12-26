/** A row of the `branch_notifications` table. */
export class BranchNotificationModel {
  id: number;
  branchId: number;
  content: string;
  isRead: boolean;
  createdAt: Date;

  constructor(
    data: Partial<BranchNotificationModel> &
      Pick<BranchNotificationModel, 'branchId' | 'content'>,
  ) {
    Object.assign(this, data);
  }
}
