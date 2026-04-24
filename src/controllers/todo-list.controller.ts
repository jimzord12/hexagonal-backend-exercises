import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { TodoListService } from '../services/todo-list.service.js';

const todoListService = new TodoListService();
type TodoListParams = { id: string };

const createSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
});

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
});

export class TodoListController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const body = createSchema.parse(req.body);
      const todoList = await todoListService.create(req.appUserId!, body);
      return res.status(201).json(todoList);
    } catch (error) {
      next(error);
    }
  }

  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const todoLists = await todoListService.findAll(req.appUserId!);
      return res.status(200).json(todoLists);
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request<TodoListParams>, res: Response, next: NextFunction) {
    try {
      const todoList = await todoListService.findById(req.appUserId!, req.params.id);
      if (!todoList) return res.status(404).json({ message: 'Todo list not found' });
      return res.status(200).json(todoList);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request<TodoListParams>, res: Response, next: NextFunction) {
    try {
      const body = updateSchema.parse(req.body);
      const todoList = await todoListService.update(req.appUserId!, req.params.id, body);
      if (!todoList) return res.status(404).json({ message: 'Todo list not found' });
      return res.status(200).json(todoList);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request<TodoListParams>, res: Response, next: NextFunction) {
    try {
      const todoList = await todoListService.delete(req.appUserId!, req.params.id);
      if (!todoList) return res.status(404).json({ message: 'Todo list not found' });
      return res.status(200).json(todoList);
    } catch (error) {
      next(error);
    }
  }
}

