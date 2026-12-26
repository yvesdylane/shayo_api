import type { Request } from 'express';
import type { AdminModel } from '../models/adminModel';
import type { AuthUser } from './authUser';

/** What the guards leave on the request for the controllers. */
export interface AuthenticatedRequest extends Request {
  user: AuthUser;
  admin?: AdminModel;
  restaurantId?: number;
  branchId?: number;
}
