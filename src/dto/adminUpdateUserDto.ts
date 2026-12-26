import { IsBoolean } from 'class-validator';
import { IsOmittable } from '../decorators/validationDecorators';
import { UpdateProfileDto } from './updateProfileDto';

export class AdminUpdateUserDto extends UpdateProfileDto {
  @IsOmittable()
  @IsBoolean()
  isVerified?: boolean;

  @IsOmittable()
  @IsBoolean()
  isBanned?: boolean;
}
