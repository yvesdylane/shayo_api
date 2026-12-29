import type { BranchWalletModel } from '../models/branchWalletModel';
import type { RestaurantBranchModel } from '../models/restaurantBranchModel';
import type { RestaurantModel } from '../models/restaurantModel';
import { BranchSummaryDto } from './branchSummaryDto';
import { BranchWalletResponseDto } from './branchWalletResponseDto';

/** A branch wallet, with the names that platform admins need. */
export class AdminWalletResponseDto extends BranchWalletResponseDto {
  branch: BranchSummaryDto;

  static from(
    wallet: BranchWalletModel & {
      branch: RestaurantBranchModel & { restaurant: RestaurantModel };
    },
  ): AdminWalletResponseDto {
    const dto = Object.assign(
      new AdminWalletResponseDto(),
      BranchWalletResponseDto.from(wallet),
    );
    dto.branch = BranchSummaryDto.from(wallet.branch);
    return dto;
  }
}
