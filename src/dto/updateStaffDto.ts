import { IsIn } from 'class-validator';
import { IsId, IsOmittable } from '../decorators/validationDecorators';
import { StaffRank } from '../types/ranks';

export class UpdateStaffDto {
  @IsOmittable()
  @IsIn(Object.values(StaffRank))
  rank?: StaffRank;

  @IsOmittable()
  @IsId()
  branchId?: number;
}
