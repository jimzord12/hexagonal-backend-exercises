import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/auth.service.js';

const authService = new AuthService();

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2)
});

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export class AuthController {
  async signUp(req: Request, res: Response, next: NextFunction) {
    try {
      const body = signUpSchema.parse(req.body);
      const user = await authService.signUp(body);
      return res.status(201).json(user);
    } catch (error) {
      next(error);
    }
  }

  async signIn(req: Request, res: Response, next: NextFunction) {
    try {
      const body = signInSchema.parse(req.body);
      const session = await authService.signIn(body);
      return res.status(200).json(session);
    } catch (error) {
      next(error);
    }
  }
}
