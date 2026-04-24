import { env } from '../config/env.js';
import { AuthProvider } from './auth-provider.js';
import { MockAuthProvider } from './mock-auth-provider.js';
import { SupabaseAuthProvider } from './supabase-auth-provider.js';

function createAuthProvider(): AuthProvider {
  if (env.USE_MOCK_AUTH) {
    return new MockAuthProvider();
  }

  return new SupabaseAuthProvider();
}

export const authProvider = createAuthProvider();
