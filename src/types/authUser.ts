import type { TokenPayload } from './tokenPayload';

/** The signed-in user, as attached to the request by JwtAuthGuard. */
export interface AuthUser {
  userId: string;
  email: string;
  isVerified: boolean;
  /** The token that the request came with. */
  token: TokenPayload;
}
