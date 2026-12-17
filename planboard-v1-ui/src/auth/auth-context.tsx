'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import * as authApi from '@/src/modules/workspace-access-and-shell/auth-api';

export interface Session {
  userId: string;
  email: string;
  token: string;
  role: string;
}

interface AuthContextValue {
  session: Session | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await authApi.signIn(email, password);
    const me = await authApi.getCurrentUser(result.token);
    setSession({ userId: me.userId, email: me.email, token: result.token, role: me.role });
  }, []);

  const signOut = useCallback(async () => {
    if (session?.token) {
      try {
        await authApi.signOut(session.token);
      } catch {
        // Always clear local session even if sign-out call fails
      }
    }
    setSession(null);
  }, [session]);

  return (
    <AuthContext.Provider value={{ session, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
