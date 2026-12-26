import { IsEmail, IsString, MaxLength } from 'class-validator';
import { Lowercase } from '../decorators/validationDecorators';

export class LoginDto {
  @Lowercase()
  @IsEmail()
  @MaxLength(100)
  email: string;

  @IsString()
  @MaxLength(72)
  password: string;
}
