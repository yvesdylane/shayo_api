/** A row of the `user_wallet` table. */
export class UserWalletModel {
  id: number;
  userId: string;
  currentPoint: number;
  lifetimePoint: number;

  constructor(
    data: Partial<UserWalletModel> & Pick<UserWalletModel, 'userId'>,
  ) {
    Object.assign(this, data);
  }
}
