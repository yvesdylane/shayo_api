import { IsIn, IsUUID } from 'class-validator';
import { AdminRank } from '../types/ranks';

export class CreateAdminDto {
  /** An existing account. */
  @IsUUID()
  userId: string;

  @IsIn(Object.values(AdminRank))
  rank: AdminRank = AdminRank.Standard;
}
