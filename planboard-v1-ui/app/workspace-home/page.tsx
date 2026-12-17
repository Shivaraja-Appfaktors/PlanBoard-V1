'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';

export default function WorkspaceHomePage() {
  const router = useRouter();
  const { session, signOut } = useAuth();

  useEffect(() => {
    if (session === null) {
      router.replace('/sign-in');
    }
  }, [session, router]);

  if (!session) {
    return null;
  }

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  return (
    <div
      data-testid="workspace-home"
      style={{ display: 'flex', minHeight: '100vh' }}
    >
      <NavDrawer role={session.role} onSignOut={handleSignOut} />
      <main
        style={{
          flex: 1,
          padding: '32px',
          backgroundColor: '#f8f7f4',
        }}
      >
        <h1
          style={{
            fontFamily: 'Lato, sans-serif',
            fontSize: '24px',
            fontWeight: 700,
            color: '#1e3a5f',
            marginBottom: '8px',
          }}
        >
          Workspace
        </h1>
        <p
          style={{
            fontFamily: 'Source Sans Pro, sans-serif',
            color: '#9ca3af',
            fontSize: '14px',
          }}
        >
          Select an area from the navigation to get started.
        </p>
      </main>
    </div>
  );
}
