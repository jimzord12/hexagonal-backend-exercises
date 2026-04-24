export type AuthenticatedUser = {
  id: string;
  email: string;
  aud: string;
  role: string;
  app_metadata: Record<string, unknown>;
  user_metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type AuthSession = {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
  expires_at: number;
  refresh_token: string;
  user: AuthenticatedUser;
};

export type AuthResult = {
  user: AuthenticatedUser;
  session: AuthSession | null;
};

export interface AuthProvider {
  signUp(input: { email: string; password: string; name: string }): Promise<AuthResult>;
  signIn(input: {
    email: string;
    password: string;
  }): Promise<AuthResult & { session: AuthSession }>;
  getUser(token: string): Promise<AuthenticatedUser | null>;
}
