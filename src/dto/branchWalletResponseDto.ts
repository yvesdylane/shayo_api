import type { BranchWalletModel } from '../models/branchWalletModel';

export class BranchWalletResponseDto {
  id: number;
  branchId: number;
  restaurantId: number;
  currentBalance: number;
  totalEarned: number;
  totalSpent: number;
  pendingBalance: number;
  createdAt: Date;
  updatedAt: Date;

  static from(branchWallet: BranchWalletModel): BranchWalletResponseDto {
    const dto = new BranchWalletResponseDto();
    dto.id = branchWallet.id;
    dto.branchId = branchWallet.branchId;
    dto.restaurantId = branchWallet.restaurantId;
    dto.currentBalance = branchWallet.currentBalance.toNumber();
    dto.totalEarned = branchWallet.totalEarned.toNumber();
    dto.totalSpent = branchWallet.totalSpent.toNumber();
    dto.pendingBalance = branchWallet.pendingBalance.toNumber();
    dto.createdAt = branchWallet.createdAt;
    dto.updatedAt = branchWallet.updatedAt;
    return dto;
  }
}
