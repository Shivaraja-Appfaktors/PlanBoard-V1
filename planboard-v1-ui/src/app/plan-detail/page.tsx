'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import { getPlanById, Plan, PlanApiError } from '@/src/modules/business-plan-organization/api';

const STATUS_BADGE: Record<string, { bg: string; text: string }> = {
  Active: { bg: '#006a6115', text: '#006a61' },
  Completed: { bg: '#02244815', text: '#022448' },
  Archived: { bg: '#ba1a1a15', text: '#ba1a1a' },
};

function PlanDetailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session, signOut } = useAuth();

  const planId = searchParams?.get('id') ?? null;

  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (session === null) {
      router.replace('/sign-in');
    }
  }, [session, router]);

  useEffect(() => {
    if (!session || !planId) return;

    async function fetch() {
      setLoading(true);
      setError('');
      setNotFound(false);
      try {
        const result = await getPlanById(planId!, session!.token);
        setPlan(result);
      } catch (err) {
        if (err instanceof PlanApiError) {
          if (err.status === 404) {
            setNotFound(true);
          } else if (err.status === 401) {
            router.replace('/sign-in');
            return;
          } else if (err.status === 403) {
            setError('You do not have permission to view this plan.');
          } else {
            setError('Failed to load plan. Please try again.');
          }
        } else {
          setError('Failed to load plan. Please try again.');
        }
      } finally {
        setLoading(false);
      }
    }

    fetch();
  }, [session, planId, router]);

  if (!session) return null;

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  const badge = plan ? STATUS_BADGE[plan.status] ?? { bg: '#efeeeb', text: '#43474e' } : null;

  return (
    <div data-testid="plan-detail-page" style={{ display: 'flex', minHeight: '100vh' }}>
      <NavDrawer role={session.role} onSignOut={handleSignOut} />
      <main
        style={{
          flex: 1,
          padding: '32px',
          backgroundColor: '#faf9f6',
          fontFamily: 'Source Sans Pro, sans-serif',
        }}
      >
        {/* Breadcrumb */}
        <nav
          aria-label="breadcrumb"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            color: '#43474e',
            marginBottom: '24px',
          }}
        >
          <button
            onClick={() => router.push('/plan-list')}
            style={{
              background: 'none',
              border: 'none',
              color: '#006a61',
              cursor: 'pointer',
              fontSize: '13px',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            ← Plans List
          </button>
          {plan && (
            <>
              <span>/</span>
              <span style={{ color: '#1a1c1a', fontWeight: 500 }}>{plan.name}</span>
            </>
          )}
        </nav>

        {/* Not found state */}
        {notFound && (
          <div
            data-testid="not-found-state"
            role="alert"
            style={{
              padding: '48px 24px',
              textAlign: 'center',
              backgroundColor: '#ffffff',
              border: '1px solid #c4c6cf4d',
              borderRadius: '4px',
            }}
          >
            <div
              style={{
                fontFamily: 'Lato, sans-serif',
                fontSize: '20px',
                fontWeight: 700,
                color: '#ba1a1a',
                marginBottom: '8px',
              }}
            >
              Plan Not Found
            </div>
            <p style={{ color: '#43474e', fontSize: '14px', margin: '0 0 16px' }}>
              The plan you are looking for does not exist or has been removed.
            </p>
            <button
              onClick={() => router.push('/plan-list')}
              style={{
                padding: '10px 20px',
                backgroundColor: '#022448',
                color: '#ffffff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '14px',
                fontFamily: 'IBM Plex Mono, monospace',
                fontWeight: 600,
              }}
            >
              Back to Plans
            </button>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div
            data-testid="error-message"
            role="alert"
            style={{
              padding: '12px 16px',
              backgroundColor: '#ffdad6',
              border: '1px solid #ba1a1a40',
              borderRadius: '4px',
              color: '#93000a',
              fontSize: '14px',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div
            data-testid="loading-indicator"
            style={{ color: '#43474e', fontSize: '14px', padding: '16px 0' }}
          >
            Loading plan...
          </div>
        )}

        {/* Plan detail content */}
        {!loading && !notFound && !error && plan && (
          <div>
            {/* Plan header card */}
            <div
              data-testid="plan-header"
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #c4c6cf4d',
                borderRadius: '4px',
                padding: '24px',
                marginBottom: '24px',
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  marginBottom: '20px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {badge && (
                    <span
                      data-testid="plan-status"
                      style={{
                        display: 'inline-block',
                        padding: '3px 8px',
                        borderRadius: '2px',
                        backgroundColor: badge.bg,
                        color: badge.text,
                        fontSize: '11px',
                        fontFamily: 'IBM Plex Mono, monospace',
                        fontWeight: 600,
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                      }}
                    >
                      {plan.status}
                    </span>
                  )}
                </div>
                <h1
                  data-testid="plan-name"
                  style={{
                    fontFamily: 'Lato, sans-serif',
                    fontSize: '28px',
                    fontWeight: 700,
                    color: '#022448',
                    margin: 0,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {plan.name}
                </h1>
              </div>

              {/* Meta row */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: '16px',
                  paddingTop: '16px',
                  borderTop: '1px solid #c4c6cf33',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: '11px',
                      fontFamily: 'IBM Plex Mono, monospace',
                      color: '#43474e',
                      fontWeight: 500,
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      marginBottom: '4px',
                    }}
                  >
                    Owner
                  </div>
                  <div
                    data-testid="plan-owner"
                    style={{ fontSize: '14px', fontWeight: 600, color: '#1a1c1a' }}
                  >
                    {plan.ownerId}
                  </div>
                </div>
              </div>

              {/* Goals */}
              {plan.goals && (
                <div>
                  <div
                    style={{
                      fontSize: '11px',
                      fontFamily: 'IBM Plex Mono, monospace',
                      color: '#43474e',
                      fontWeight: 500,
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      marginBottom: '8px',
                    }}
                  >
                    Goals
                  </div>
                  <p
                    data-testid="plan-goals"
                    style={{
                      fontSize: '14px',
                      color: '#1a1c1a',
                      margin: 0,
                      lineHeight: '20px',
                    }}
                  >
                    {plan.goals}
                  </p>
                </div>
              )}

              {/* Action buttons */}
              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  paddingTop: '20px',
                  borderTop: '1px solid #c4c6cf33',
                  marginTop: '20px',
                }}
              >
                <button
                  data-testid="archive-plan-btn"
                  style={{
                    padding: '8px 16px',
                    border: '1px solid #ba1a1a40',
                    borderRadius: '4px',
                    backgroundColor: '#ffffff',
                    color: '#ba1a1a',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontFamily: 'IBM Plex Mono, monospace',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                  aria-label="Archive plan"
                >
                  Archive Plan
                </button>
                <button
                  data-testid="edit-plan-btn"
                  onClick={() =>
                    router.push(`/edit-plan?id=${encodeURIComponent(plan.id)}`)
                  }
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#022448',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontFamily: 'IBM Plex Mono, monospace',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                  aria-label="Edit plan"
                >
                  Edit Plan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Missing plan ID */}
        {!loading && !planId && !notFound && !error && (
          <div
            data-testid="no-plan-id-state"
            role="alert"
            style={{
              padding: '48px 24px',
              textAlign: 'center',
              color: '#43474e',
              fontSize: '14px',
              backgroundColor: '#ffffff',
              border: '1px solid #c4c6cf4d',
              borderRadius: '4px',
            }}
          >
            No plan ID provided. Please navigate from the Plans List.
          </div>
        )}
      </main>
    </div>
  );
}

export default function PlanDetailPage() {
  return (
    <Suspense fallback={<div style={{ padding: '32px', color: '#43474e' }}>Loading...</div>}>
      <PlanDetailContent />
    </Suspense>
  );
}
