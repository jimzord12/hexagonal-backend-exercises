import { authProvider } from '../auth/auth-provider-instance.js';
import { UserRepository } from '../repositories/user.repository.js';

export class AuthService {
  private readonly userRepository = new UserRepository();

  async signUp(input: { email: string; password: string; name: string }) {
    const { user } = await authProvider.signUp(input);

    const existing = await this.userRepository.findBySupabaseUserId(user.id);
    if (existing) return existing;

    return this.userRepository.create({
      email: input.email,
      name: input.name,
      supabaseUserId: user.id,
    });
  }

  async signIn(input: { email: string; password: string }) {
    return authProvider.signIn(input);
  }
}

