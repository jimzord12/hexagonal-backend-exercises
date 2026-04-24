import { TodoRepository } from '../repositories/todo.repository.js';

export class TodoService {
  private readonly todoRepository = new TodoRepository();

  async create(userId: string, todoListId: string, input: { title: string; desc?: string; status?: 'pending' | 'in_progress' | 'done' }) {
    const todo = await this.todoRepository.create({ todoListId, ...input });
    return this.todoRepository.findById(todo.id, todoListId, userId);
  }

  async findAll(userId: string, todoListId: string) {
    return this.todoRepository.findAllByList(todoListId, userId);
  }

  async findById(userId: string, todoListId: string, id: string) {
    return this.todoRepository.findById(id, todoListId, userId);
  }

  async update(userId: string, todoListId: string, id: string, input: { title?: string; desc?: string; status?: 'pending' | 'in_progress' | 'done' }) {
    return this.todoRepository.update(id, todoListId, userId, input);
  }

  async delete(userId: string, todoListId: string, id: string) {
    return this.todoRepository.delete(id, todoListId, userId);
  }
}
