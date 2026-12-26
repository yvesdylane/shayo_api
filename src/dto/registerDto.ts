import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsPhone, Lowercase } from '../decorators/validationDecorators';

export class RegisterDto {
  @Lowercase()
  @IsEmail()
  @MaxLength(100)
  email: string;

  // bcrypt ignores everything after 72 bytes
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Username can only contain letters, numbers, and underscores',
  })
  userName: string;

  @IsString()
  @IsPhone()
  phone: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  surName?: string;
}
