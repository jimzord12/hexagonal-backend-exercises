import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import { AuthProvider, AuthResult, AuthSession, AuthenticatedUser } from './auth-provider.js';

export class SupabaseAuthProvider implements AuthProvider {
  private readonly supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);

  async signUp(input: { email: string; password: string; name: string }): Promise<AuthResult> {
    const { data, error } = await this.supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          name: input.name,
        },
      },
    });

    if (error || !data.user) {
      throw new Error(error?.message || 'Could not sign up user');
    }

    return {
      user: this.toAuthenticatedUser(data.user),
      session: data.session ? this.toAuthSession(data.session) : null,
    };
  }

  async signIn(input: {
    email: string;
    password: string;
  }): Promise<AuthResult & { session: AuthSession }> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (error || !data.user || !data.session) {
      throw new Error(error?.message || 'Could not sign in user');
    }

    return {
      user: this.toAuthenticatedUser(data.user),
      session: this.toAuthSession(data.session),
    };
  }

  async getUser(token: string): Promise<AuthenticatedUser | null> {
    const { data, error } = await this.supabase.auth.getUser(token);
    if (error || !data.user) {
      return null;
    }

    return this.toAuthenticatedUser(data.user);
  }

  private toAuthenticatedUser(user: {
    id: string;
    email?: string;
    aud?: string;
    role?: string;
    app_metadata?: Record<string, unknown>;
    user_metadata?: Record<string, unknown>;
    created_at?: string;
    updated_at?: string;
  }): AuthenticatedUser {
    return {
      id: user.id,
      email: user.email ?? '',
      aud: user.aud ?? 'authenticated',
      role: user.role ?? 'authenticated',
      app_metadata: user.app_metadata ?? {},
      user_metadata: user.user_metadata ?? {},
      created_at: user.created_at ?? new Date().toISOString(),
      updated_at: user.updated_at ?? new Date().toISOString(),
    };
  }

  private toAuthSession(session: {
    access_token: string;
    token_type: string;
    expires_in: number;
    expires_at?: number;
    refresh_token: string;
    user: {
      id: string;
      email?: string;
      aud?: string;
      role?: string;
      app_metadata?: Record<string, unknown>;
      user_metadata?: Record<string, unknown>;
      created_at?: string;
      updated_at?: string;
    };
  }): AuthSession {
    return {
      access_token: session.access_token,
      token_type: 'bearer',
      expires_in: session.expires_in,
      expires_at: session.expires_at ?? Math.floor(Date.now() / 1000) + session.expires_in,
      refresh_token: session.refresh_token,
      user: this.toAuthenticatedUser(session.user),
    };
  }
}
