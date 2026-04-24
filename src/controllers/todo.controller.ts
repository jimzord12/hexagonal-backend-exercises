import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { TodoService } from '../services/todo.service.js';

const todoService = new TodoService();
type TodoRouteParams = { todoListId: string; id: string };

const createSchema = z.object({
  title: z.string().min(1),
  desc: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'done']).optional(),
});

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  desc: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'done']).optional(),
});

export class TodoController {
  async create(req: Request<TodoRouteParams>, res: Response, next: NextFunction) {
    try {
      const body = createSchema.parse(req.body);
      const todo = await todoService.create(req.appUserId!, req.params.todoListId, body);
      return res.status(201).json(todo);
    } catch (error) {
      next(error);
    }
  }

  async findAll(req: Request<TodoRouteParams>, res: Response, next: NextFunction) {
    try {
      const todos = await todoService.findAll(req.appUserId!, req.params.todoListId);
      return res.status(200).json(todos);
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request<TodoRouteParams>, res: Response, next: NextFunction) {
    try {
      const todo = await todoService.findById(req.appUserId!, req.params.todoListId, req.params.id);
      if (!todo) return res.status(404).json({ message: 'Todo not found' });
      return res.status(200).json(todo);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request<TodoRouteParams>, res: Response, next: NextFunction) {
    try {
      const body = updateSchema.parse(req.body);
      const todo = await todoService.update(
        req.appUserId!,
        req.params.todoListId,
        req.params.id,
        body
      );
      if (!todo) return res.status(404).json({ message: 'Todo not found' });
      return res.status(200).json(todo);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request<TodoRouteParams>, res: Response, next: NextFunction) {
    try {
      const todo = await todoService.delete(req.appUserId!, req.params.todoListId, req.params.id);
      if (!todo) return res.status(404).json({ message: 'Todo not found' });
      return res.status(200).json(todo);
    } catch (error) {
      next(error);
    }
  }
}

