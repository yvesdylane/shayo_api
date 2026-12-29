import type { SpecialPointGrantModel } from '../models/specialPointGrantModel';
import type { UserModel } from '../models/userModel';
import { CustomerSummaryDto } from './customerSummaryDto';
import { SpecialPointGrantResponseDto } from './specialPointGrantResponseDto';

/** Free points, with the customer who received them. */
export class AdminPointGrantResponseDto extends SpecialPointGrantResponseDto {
  customer: CustomerSummaryDto;

  static from(
    grant: SpecialPointGrantModel & { wallet: { user: UserModel } },
  ): AdminPointGrantResponseDto {
    const dto = Object.assign(
      new AdminPointGrantResponseDto(),
      SpecialPointGrantResponseDto.from(grant),
    );
    dto.customer = CustomerSummaryDto.from(grant.wallet.user);
    return dto;
  }
}
