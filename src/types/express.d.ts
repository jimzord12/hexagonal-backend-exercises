import type { AuthenticatedUser } from '../auth/auth-provider.js';

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
      appUserId?: string;
    }
  }
}

export {};

