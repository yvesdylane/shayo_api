/** What our own tokens hold. */
export interface TokenPayload {
  /** The id of the user. */
  sub: string;
  /** The id of the token, so that logging out can refuse this one only. */
  jti: string;
  iat: number;
  exp: number;
  /** Set only after both steps of the admin login. */
  isAdminSession?: boolean;
}
