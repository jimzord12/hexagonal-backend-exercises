import { UserRepository } from '../repositories/user.repository.js';

export class UserService {
  private readonly userRepository = new UserRepository();

  async create(input: { email: string; name: string; supabaseUserId: string }) {
    return this.userRepository.create(input);
  }

  async findAll() {
    return this.userRepository.findAll();
  }

  async findById(id: string) {
    return this.userRepository.findById(id);
  }

  async update(id: string, input: { email?: string; name?: string; isActive?: boolean }) {
    return this.userRepository.update(id, input);
  }

  async delete(id: string) {
    return this.userRepository.delete(id);
  }
}
