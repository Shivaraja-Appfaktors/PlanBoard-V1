'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';

interface Session {
  userId: string;
  email: string;
  token: string;
}

interface AuthContextValue {
  session: Session | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);

  const signIn = useCallback(async (email: string, _password: string) => {
    // Stub: replace with real API call via apiRequest
    const stubToken = `stub-token-${Date.now()}`;
    setSession({ userId: 'stub-user', email, token: stubToken });
  }, []);

  const signOut = useCallback(() => {
    setSession(null);
  }, []);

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
