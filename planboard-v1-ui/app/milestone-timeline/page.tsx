'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import { listMilestones, Milestone, MilestoneApiError } from '@/src/modules/task-and-milestone-tracking/milestones-api';

export default function MilestoneTimelinePage() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (session === null) {
      router.replace('/sign-in');
      return;
    }
    async function load() {
      if (!session) return;
      setLoading(true);
      try {
        const data = await listMilestones({}, session.token);
        setMilestones(
          [...data].sort(
            (a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime()
          )
        );
      } catch (err) {
        if (err instanceof MilestoneApiError) {
          if (err.status === 401) { router.replace('/sign-in'); return; }
          if (err.status === 403) { setError('You do not have permission to view milestones.'); return; }
        }
        setError('Failed to load milestones.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [session, router]);

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  if (!session) return null;

  return (
    <div data-testid="milestone-timeline-page" style={{ display: 'flex', minHeight: '100vh' }}>
      <NavDrawer role={session.role} onSignOut={handleSignOut} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#faf9f6' }}>
        <header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            backgroundColor: '#faf9f6',
            borderBottom: '1px solid rgba(196,198,207,0.3)',
            padding: '16px 32px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontFamily: 'Lato, sans-serif', fontSize: '20px', fontWeight: 700, color: '#1e3a5f' }}>
            PlanBoard
          </span>
        </header>

        <main style={{ flex: 1, padding: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h1 style={{ fontFamily: 'Lato, sans-serif', fontSize: '24px', fontWeight: 700, color: '#1a1c1a', margin: 0 }}>
              Milestone Timeline
            </h1>
            <button
              data-testid="define-milestone-btn"
              onClick={() => router.push('/define-milestone')}
              style={{
                padding: '10px 24px',
                borderRadius: '4px',
                border: 'none',
                backgroundColor: '#1e3a5f',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'Lato, sans-serif',
              }}
            >
              New Milestone
            </button>
          </div>

          {error && (
            <p
              role="alert"
              data-testid="milestone-timeline-error"
              style={{ color: '#ba1a1a', fontSize: '13px', marginBottom: '16px', fontFamily: 'Source Sans Pro, sans-serif' }}
            >
              {error}
            </p>
          )}

          {loading ? (
            <p data-testid="milestone-timeline-loading" style={{ color: '#43474e', fontFamily: 'Source Sans Pro, sans-serif' }}>
              Loading milestones…
            </p>
          ) : milestones.length === 0 ? (
            <div
              data-testid="milestone-timeline-empty"
              style={{
                textAlign: 'center',
                padding: '48px',
                color: '#43474e',
                fontFamily: 'Source Sans Pro, sans-serif',
                backgroundColor: '#ffffff',
                borderRadius: '4px',
                border: '1px solid rgba(196,198,207,0.3)',
              }}
            >
              <p style={{ fontSize: '16px' }}>No milestones yet.</p>
              <button
                onClick={() => router.push('/define-milestone')}
                style={{
                  marginTop: '16px',
                  padding: '10px 24px',
                  borderRadius: '4px',
                  border: 'none',
                  backgroundColor: '#1e3a5f',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'Lato, sans-serif',
                }}
              >
                Create your first milestone
              </button>
            </div>
          ) : (
            <div style={{ position: 'relative', paddingLeft: '24px' }}>
              <div
                style={{
                  position: 'absolute',
                  left: '11px',
                  top: '20px',
                  width: '2px',
                  height: 'calc(100% - 40px)',
                  backgroundColor: '#e5e7eb',
                }}
              />
              {milestones.map((m) => {
                const isCompleted = m.status === 'Completed';
                return (
                  <div
                    key={m.id}
                    data-testid="milestone-row"
                    onClick={() => router.push(`/milestone-detail?milestoneId=${encodeURIComponent(m.id)}`)}
                    style={{
                      display: 'flex',
                      gap: '16px',
                      marginBottom: '24px',
                      alignItems: 'flex-start',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        flexShrink: 0,
                        zIndex: 1,
                        backgroundColor: isCompleted ? '#0d9488' : '#1e3a5f',
                        border: '3px solid #faf9f6',
                        marginTop: '16px',
                      }}
                    />
                    <div
                      style={{
                        flex: 1,
                        padding: '16px',
                        backgroundColor: '#ffffff',
                        borderRadius: '4px',
                        border: '1px solid rgba(196,198,207,0.3)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '8px',
                        }}
                      >
                        <h3
                          style={{
                            fontFamily: 'Lato, sans-serif',
                            fontSize: '15px',
                            fontWeight: 700,
                            color: '#1a1c1a',
                            margin: 0,
                          }}
                        >
                          {m.name}
                        </h3>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: 600,
                            backgroundColor: isCompleted ? '#d1fae5' : '#fef3c7',
                            color: isCompleted ? '#065f46' : '#92400e',
                          }}
                        >
                          {m.status}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span
                          style={{
                            fontSize: '13px',
                            color: '#43474e',
                            fontFamily: 'IBM Plex Mono, monospace',
                          }}
                        >
                          {m.targetDate}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '80px',
                              height: '6px',
                              backgroundColor: '#e5e7eb',
                              borderRadius: '2px',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${m.progress}%`,
                                height: '100%',
                                backgroundColor: '#0d9488',
                                borderRadius: '2px',
                              }}
                            />
                          </div>
                          <span
                            style={{
                              fontSize: '12px',
                              color: '#43474e',
                              fontFamily: 'IBM Plex Mono, monospace',
                            }}
                          >
                            {m.progress}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
