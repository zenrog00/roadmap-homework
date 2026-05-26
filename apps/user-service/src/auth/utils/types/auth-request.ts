import { Request } from 'express';
import { AuthUser } from '@app/auth/utils/types';

export interface AuthRequest extends Request {
  user: AuthUser;
}
