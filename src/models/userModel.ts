/** A row of the `users` table. */
export class UserModel {
  id: string;
  firstName: string | null;
  surName: string | null;
  email: string;
  phone: string | null;
  userName: string;
  password: string | null;
  bio: string | null;
  dob: Date | null;
  region: string | null;
  image: string | null;
  isVerified: boolean;
  code: string | null;
  codeExpireAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  verifiedAt: Date | null;
  lastLogin: Date | null;
  isBanned: boolean;
  passwordChangedAt: Date | null;
  revokedTokens: string[];

  constructor(
    data: Partial<UserModel> & Pick<UserModel, 'email' | 'userName'>,
  ) {
    Object.assign(this, data);
  }
}
