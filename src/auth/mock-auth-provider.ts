import { randomUUID } from 'node:crypto';
import { AuthProvider, AuthResult, AuthSession, AuthenticatedUser } from './auth-provider.js';

type StoredAuthUser = AuthenticatedUser & {
  password: string;
};

export class MockAuthProvider implements AuthProvider {
  private readonly usersByEmail = new Map<string, StoredAuthUser>();
  private readonly usersByToken = new Map<string, StoredAuthUser>();

  async signUp(input: { email: string; password: string; name: string }): Promise<AuthResult> {
    const email = input.email.toLowerCase();
    const existingUser = this.usersByEmail.get(email);
    if (existingUser) {
      return {
        user: this.toAuthenticatedUser(existingUser),
        session: this.createSession(existingUser),
      };
    }

    const timestamp = new Date().toISOString();
    const user: StoredAuthUser = {
      id: randomUUID(),
      email,
      aud: 'authenticated',
      role: 'authenticated',
      app_metadata: { provider: 'mock', providers: ['mock'] },
      user_metadata: { name: input.name },
      created_at: timestamp,
      updated_at: timestamp,
      password: input.password,
    };

    this.usersByEmail.set(email, user);

    return {
      user: this.toAuthenticatedUser(user),
      session: this.createSession(user),
    };
  }

  async signIn(input: {
    email: string;
    password: string;
  }): Promise<AuthResult & { session: AuthSession }> {
    const user = this.usersByEmail.get(input.email.toLowerCase());
    if (!user || user.password !== input.password) {
      throw new Error('Invalid email or password');
    }

    return {
      user: this.toAuthenticatedUser(user),
      session: this.createSession(user),
    };
  }

  async getUser(token: string): Promise<AuthenticatedUser | null> {
    const user = this.usersByToken.get(token);
    return user ? this.toAuthenticatedUser(user) : null;
  }

  private createSession(user: StoredAuthUser): AuthSession {
    const accessToken = `mock-token-${randomUUID()}`;
    const refreshToken = `mock-refresh-${randomUUID()}`;
    const expiresIn = 60 * 60;
    const session = {
      access_token: accessToken,
      token_type: 'bearer' as const,
      expires_in: expiresIn,
      expires_at: Math.floor(Date.now() / 1000) + expiresIn,
      refresh_token: refreshToken,
      user: this.toAuthenticatedUser(user),
    };

    this.usersByToken.set(accessToken, user);
    return session;
  }

  private toAuthenticatedUser(user: StoredAuthUser): AuthenticatedUser {
    const { password, ...authenticatedUser } = user;
    void password;
    return authenticatedUser;
  }
}
