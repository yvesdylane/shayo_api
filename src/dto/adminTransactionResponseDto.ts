import type { RestaurantBranchModel } from '../models/restaurantBranchModel';
import type { RestaurantModel } from '../models/restaurantModel';
import type { TransactionModel } from '../models/transactionModel';
import type { UserModel } from '../models/userModel';
import { BranchSummaryDto } from './branchSummaryDto';
import { CustomerSummaryDto } from './customerSummaryDto';
import { TransactionResponseDto } from './transactionResponseDto';

/** A top-up or payout as platform admins see it, with who asked for it. */
export class AdminTransactionResponseDto extends TransactionResponseDto {
  customer: CustomerSummaryDto;
  /** The branch that a payout goes to. */
  branch: BranchSummaryDto | null;

  static from(
    transaction: TransactionModel & {
      user: UserModel;
      branch: (RestaurantBranchModel & { restaurant: RestaurantModel }) | null;
    },
  ): AdminTransactionResponseDto {
    const dto = Object.assign(
      new AdminTransactionResponseDto(),
      TransactionResponseDto.from(transaction),
    );
    dto.customer = CustomerSummaryDto.from(transaction.user);
    dto.branch =
      transaction.branch && BranchSummaryDto.from(transaction.branch);
    return dto;
  }
}
