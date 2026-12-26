/** A row of the `admins` table. */
export class AdminModel {
  id: number;
  userId: string;
  rank: string;
  createdAt: Date;

  constructor(data: Partial<AdminModel> & Pick<AdminModel, 'userId' | 'rank'>) {
    Object.assign(this, data);
  }
}
