/** A row of the `special_point_grants` table. */
export class SpecialPointGrantModel {
  id: number;
  walletId: number;
  amount: number;
  remaining: number;
  expiresAt: Date;
  source: string | null;
  createdAt: Date;

  constructor(
    data: Partial<SpecialPointGrantModel> &
      Pick<
        SpecialPointGrantModel,
        'walletId' | 'amount' | 'remaining' | 'expiresAt'
      >,
  ) {
    Object.assign(this, data);
  }
}
