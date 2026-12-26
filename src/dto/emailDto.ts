import { IsEmail, MaxLength } from 'class-validator';
import { Lowercase } from '../decorators/validationDecorators';

/** Body of the endpoints that only need to know which account is meant. */
export class EmailDto {
  @Lowercase()
  @IsEmail()
  @MaxLength(100)
  email: string;
}
