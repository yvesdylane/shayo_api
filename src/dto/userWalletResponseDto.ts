import type { UserWalletModel } from '../models/userWalletModel';

export class UserWalletResponseDto {
  id: number;
  currentPoint: number;
  lifetimePoint: number;

  static from(userWallet: UserWalletModel): UserWalletResponseDto {
    const dto = new UserWalletResponseDto();
    dto.id = userWallet.id;
    dto.currentPoint = userWallet.currentPoint;
    dto.lifetimePoint = userWallet.lifetimePoint;
    return dto;
  }
}
