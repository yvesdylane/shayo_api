import { IsEmail, IsIn, MaxLength, ValidateIf } from 'class-validator';
import { IsId, Lowercase } from '../decorators/validationDecorators';
import { StaffRank } from '../types/ranks';

export class AddStaffDto {
  /** The email of an existing account. */
  @Lowercase()
  @IsEmail()
  @MaxLength(100)
  email: string;

  @IsIn(Object.values(StaffRank))
  rank: StaffRank;

  /** Required for everyone but a restaurant admin, who covers all branches. */
  @ValidateIf(
    (dto: AddStaffDto) =>
      dto.rank !== StaffRank.RestaurantAdmin || dto.branchId !== undefined,
  )
  @IsId()
  branchId?: number;
}
