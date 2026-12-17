import { apiRequest } from '@/src/lib/api-client';

export interface SignInResponse {
  userId: string;
  email: string;
  token: string;
}

export interface CurrentUser {
  userId: string;
  email: string;
  role: 'WORKSPACE_ADMIN' | 'TEAM_MEMBER';
  workspaceId: string;
}

export class AuthApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'AuthApiError';
  }
}

function extractStatus(err: unknown): number | null {
  if (err instanceof Error) {
    const match = err.message.match(/^API error (\d+):/);
    if (match) return parseInt(match[1], 10);
  }
  return null;
}

export async function signIn(email: string, password: string): Promise<SignInResponse> {
  try {
    return await apiRequest<SignInResponse>('/sign-in', null, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new AuthApiError(status, `Sign in failed: ${status}`);
    throw err;
  }
}

export async function signOut(token: string): Promise<void> {
  try {
    await apiRequest<void>('/sign-out', token, { method: 'POST' });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new AuthApiError(status, `Sign out failed: ${status}`);
    throw err;
  }
}

export async function getCurrentUser(token: string): Promise<CurrentUser> {
  try {
    return await apiRequest<CurrentUser>('/me', token);
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new AuthApiError(status, `Get current user failed: ${status}`);
    throw err;
  }
}
