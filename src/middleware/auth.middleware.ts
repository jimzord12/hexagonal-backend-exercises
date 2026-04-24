import { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { authProvider } from '../auth/auth-provider-instance.js';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ message: 'Missing bearer token' });
    }

    const authUser = await authProvider.getUser(token);

    if (!authUser) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const appUser = await db.query.users.findFirst({
      where: eq(users.supabaseUserId, authUser.id),
    });

    if (!appUser) {
      return res.status(401).json({ message: 'User profile not found in app database' });
    }

    req.authUser = authUser;
    req.appUserId = appUser.id;
    next();
  } catch (error) {
    next(error);
  }
}

