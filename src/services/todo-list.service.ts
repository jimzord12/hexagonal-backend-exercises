import { TodoListRepository } from '../repositories/todo-list.repository.js';

export class TodoListService {
  private readonly todoListRepository = new TodoListRepository();

  async create(userId: string, input: { title: string; description?: string }) {
    return this.todoListRepository.create({ ...input, userId });
  }

  async findAll(userId: string) {
    return this.todoListRepository.findAllByUser(userId);
  }

  async findById(userId: string, id: string) {
    return this.todoListRepository.findByIdForUser(id, userId);
  }

  async update(userId: string, id: string, input: { title?: string; description?: string }) {
    return this.todoListRepository.update(id, userId, input);
  }

  async delete(userId: string, id: string) {
    return this.todoListRepository.delete(id, userId);
  }
}
