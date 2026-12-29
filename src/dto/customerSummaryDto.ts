import type { UserModel } from '../models/userModel';

/** Enough to recognise a customer in a list. */
export class CustomerSummaryDto {
  id: string;
  userName: string;
  firstName: string | null;
  surName: string | null;
  email: string;
  phone: string | null;

  static from(user: UserModel): CustomerSummaryDto {
    const dto = new CustomerSummaryDto();
    dto.id = user.id;
    dto.userName = user.userName;
    dto.firstName = user.firstName;
    dto.surName = user.surName;
    dto.email = user.email;
    dto.phone = user.phone;
    return dto;
  }
}
