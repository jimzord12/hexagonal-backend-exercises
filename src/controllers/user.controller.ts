import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { UserService } from '../services/user.service.js';

const userService = new UserService();
type UserIdParams = { id: string };

const createSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  supabaseUserId: z.string().uuid(),
});

const updateSchema = z.object({
  email: z.string().email().optional(),
  name: z.string().min(2).optional(),
  isActive: z.boolean().optional(),
});

export class UserController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const body = createSchema.parse(req.body);
      const user = await userService.create(body);
      return res.status(201).json(user);
    } catch (error) {
      next(error);
    }
  }

  async findAll(_req: Request, res: Response, next: NextFunction) {
    try {
      const users = await userService.findAll();
      return res.status(200).json(users);
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request<UserIdParams>, res: Response, next: NextFunction) {
    try {
      const user = await userService.findById(req.params.id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request<UserIdParams>, res: Response, next: NextFunction) {
    try {
      const body = updateSchema.parse(req.body);
      const user = await userService.update(req.params.id, body);
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request<UserIdParams>, res: Response, next: NextFunction) {
    try {
      const user = await userService.delete(req.params.id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  }
}

