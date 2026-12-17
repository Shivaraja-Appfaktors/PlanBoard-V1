'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import {
  getProgressDashboard,
  listOverdueItems,
  ProgressDashboard,
  OverdueItem,
  ProgressApiError,
} from '@/src/modules/team-collaboration-and-progress-monitoring/progress-api';

const OVERDUE_PAGE_SIZE = 10;

function ProgressBar({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <div
        style={{
          flex: 1,
          height: '6px',
          backgroundColor: '#c4c6cf33',
          borderRadius: '2px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            backgroundColor: '#006a61',
            borderRadius: '2px',
            transition: 'width 0.3s',
          }}
        />
      </div>
      <span
        style={{
          fontSize: '12px',
          fontFamily: 'IBM Plex Mono, monospace',
          color: '#43474e',
          minWidth: '36px',
          textAlign: 'right',
        }}
      >
        {pct}%
      </span>
    </div>
  );
}

function ProgressDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session, signOut } = useAuth();

  const planIdParam = searchParams?.get('planId') ?? undefined;
  const token = session?.token ?? null;

  const [dashboard, setDashboard] = useState<ProgressDashboard | null>(null);
  const [overdueItems, setOverdueItems] = useState<OverdueItem[]>([]);
  const [overdueTotal, setOverdueTotal] = useState(0);
  const [overduePage, setOverduePage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [overdueLoading, setOverdueLoading] = useState(false);
  const [error, setError] = useState('');
  const [planNotFound, setPlanNotFound] = useState(false);

  useEffect(() => {
    if (session === null) {
      router.replace('/sign-in');
    }
  }, [session, router]);

  const fetchDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    setPlanNotFound(false);
    try {
      const data = await getProgressDashboard(token, planIdParam);
      setDashboard(data);
    } catch (err) {
      if (err instanceof ProgressApiError) {
        if (err.status === 401) {
          router.replace('/sign-in');
          return;
        } else if (err.status === 403) {
          setError('You do not have permission to view the progress dashboard.');
        } else if (err.status === 404) {
          setPlanNotFound(true);
        } else {
          setError('Failed to load progress dashboard. Please try again.');
        }
      } else {
        setError('Failed to load progress dashboard. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, planIdParam, router]);

  const fetchOverdueItems = useCallback(async () => {
    if (!token) return;
    setOverdueLoading(true);
    try {
      const result = await listOverdueItems(
        token,
        overduePage,
        OVERDUE_PAGE_SIZE,
        planIdParam
      );
      setOverdueItems(result.data ?? []);
      setOverdueTotal(result.total ?? 0);
    } catch (err) {
      if (err instanceof ProgressApiError && err.status === 401) {
        router.replace('/sign-in');
      }
    } finally {
      setOverdueLoading(false);
    }
  }, [token, overduePage, planIdParam, router]);

  useEffect(() => {
    if (token) {
      fetchDashboard();
    }
  }, [token, fetchDashboard]);

  useEffect(() => {
    if (token) {
      fetchOverdueItems();
    }
  }, [token, overduePage, fetchOverdueItems]);

  if (!session) return null;

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  const overdueTotalPages = Math.max(1, Math.ceil(overdueTotal / OVERDUE_PAGE_SIZE));

  return (
    <div data-testid="progress-dashboard-page" style={{ display: 'flex', minHeight: '100vh' }}>
      <NavDrawer role={session.role} onSignOut={handleSignOut} />
      <main
        style={{
          flex: 1,
          padding: '32px',
          backgroundColor: '#faf9f6',
          fontFamily: 'Source Sans Pro, sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            marginBottom: '24px',
          }}
        >
          <h1
            style={{
              fontFamily: 'Lato, sans-serif',
              fontSize: '28px',
              fontWeight: 700,
              color: '#022448',
              margin: 0,
              letterSpacing: '-0.01em',
            }}
          >
            Progress Dashboard
          </h1>
          <p style={{ color: '#43474e', fontSize: '14px', margin: 0 }}>
            Monitor plan, task and milestone progress and review overdue items.
          </p>
        </div>

        {/* Plan not found state */}
        {planNotFound && (
          <div
            data-testid="plan-not-found"
            role="alert"
            style={{
              padding: '24px',
              backgroundColor: '#fff8f0',
              border: '1px solid #f4b942',
              borderRadius: '4px',
              color: '#7c4c00',
              fontSize: '15px',
              textAlign: 'center',
            }}
          >
            Plan not found. The requested plan does not exist or you do not have access to it.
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
            Loading progress dashboard...
          </div>
        )}

        {/* Dashboard content */}
        {!loading && !error && !planNotFound && dashboard && (
          <>
            {/* Summary stats */}
            <div
              data-testid="progress-summary"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '16px',
                marginBottom: '32px',
              }}
            >
              <div
                data-testid="stat-total-plans"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #c4c6cf4d',
                  borderRadius: '4px',
                  padding: '20px',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                    color: '#43474e',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: '8px',
                  }}
                >
                  Total Plans
                </div>
                <div
                  style={{
                    fontSize: '32px',
                    fontWeight: 700,
                    color: '#022448',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                >
                  {dashboard.totalPlans}
                </div>
              </div>

              <div
                data-testid="stat-task-completion"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #c4c6cf4d',
                  borderRadius: '4px',
                  padding: '20px',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                    color: '#43474e',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: '8px',
                  }}
                >
                  Task Completion
                </div>
                <div
                  style={{
                    fontSize: '32px',
                    fontWeight: 700,
                    color: '#022448',
                    fontFamily: 'IBM Plex Mono, monospace',
                    marginBottom: '8px',
                  }}
                >
                  {dashboard.overallTaskCompletion}%
                </div>
              </div>

              <div
                data-testid="stat-milestone-completion"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #c4c6cf4d',
                  borderRadius: '4px',
                  padding: '20px',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                    color: '#43474e',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: '8px',
                  }}
                >
                  Milestone Completion
                </div>
                <div
                  style={{
                    fontSize: '32px',
                    fontWeight: 700,
                    color: '#022448',
                    fontFamily: 'IBM Plex Mono, monospace',
                    marginBottom: '8px',
                  }}
                >
                  {dashboard.overallMilestoneCompletion}%
                </div>
              </div>
            </div>

            {/* Per-plan progress */}
            {dashboard.plans.length > 0 && (
              <section style={{ marginBottom: '32px' }}>
                <h2
                  style={{
                    fontFamily: 'Lato, sans-serif',
                    fontSize: '18px',
                    fontWeight: 700,
                    color: '#022448',
                    marginBottom: '16px',
                    marginTop: 0,
                  }}
                >
                  Plan Progress
                </h2>
                <div
                  data-testid="plan-progress-list"
                  style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
                >
                  {dashboard.plans.map((plan) => (
                    <div
                      key={plan.planId}
                      data-testid={`plan-progress-${plan.planId}`}
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #c4c6cf4d',
                        borderRadius: '4px',
                        padding: '20px',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                      }}
                    >
                      <h3
                        style={{
                          fontFamily: 'Lato, sans-serif',
                          fontSize: '15px',
                          fontWeight: 700,
                          color: '#1a1c1a',
                          margin: '0 0 16px',
                        }}
                      >
                        {plan.planName}
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: '#43474e',
                              marginBottom: '4px',
                            }}
                          >
                            Tasks ({plan.completedTasks}/{plan.totalTasks})
                          </div>
                          <ProgressBar value={plan.completedTasks} total={plan.totalTasks} />
                        </div>
                        <div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: '#43474e',
                              marginBottom: '4px',
                            }}
                          >
                            Milestones ({plan.completedMilestones}/{plan.totalMilestones})
                          </div>
                          <ProgressBar
                            value={plan.completedMilestones}
                            total={plan.totalMilestones}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Overdue items section */}
        {!planNotFound && !error && (
          <section>
            <h2
              style={{
                fontFamily: 'Lato, sans-serif',
                fontSize: '18px',
                fontWeight: 700,
                color: '#022448',
                marginBottom: '16px',
                marginTop: 0,
              }}
            >
              Overdue Items
            </h2>

            {overdueLoading && (
              <div
                data-testid="overdue-loading"
                style={{ color: '#43474e', fontSize: '14px', padding: '8px 0' }}
              >
                Loading overdue items...
              </div>
            )}

            {!overdueLoading && overdueItems.length === 0 && (
              <div
                data-testid="overdue-empty"
                style={{
                  padding: '24px',
                  textAlign: 'center',
                  color: '#43474e',
                  fontSize: '14px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #c4c6cf4d',
                  borderRadius: '4px',
                }}
              >
                No overdue items.
              </div>
            )}

            {!overdueLoading && overdueItems.length > 0 && (
              <>
                <div
                  data-testid="overdue-items-list"
                  style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}
                >
                  {overdueItems.map((item) => (
                    <div
                      key={item.id}
                      data-testid={`overdue-item-${item.id}`}
                      style={{
                        backgroundColor: '#fff3f0',
                        border: '1px solid #ba1a1a40',
                        borderLeft: '4px solid #ba1a1a',
                        borderRadius: '4px',
                        padding: '14px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 6px',
                              borderRadius: '2px',
                              backgroundColor: item.type === 'TASK' ? '#022448' : '#3c6478',
                              color: '#ffffff',
                              fontSize: '10px',
                              fontFamily: 'IBM Plex Mono, monospace',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                            }}
                          >
                            {item.type}
                          </span>
                          <span
                            style={{
                              fontSize: '14px',
                              fontWeight: 600,
                              color: '#1a1c1a',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.title}
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#43474e' }}>
                          Plan: {item.planName}
                        </div>
                      </div>
                      <div style={{ flexShrink: 0, textAlign: 'right' }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontFamily: 'IBM Plex Mono, monospace',
                            color: '#ba1a1a',
                            fontWeight: 600,
                          }}
                        >
                          Due: {item.dueDate}
                        </div>
                        <div
                          style={{
                            fontSize: '11px',
                            color: '#43474e',
                            marginTop: '2px',
                          }}
                        >
                          {item.status}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Overdue pagination */}
                {overdueTotalPages > 1 && (
                  <div
                    data-testid="overdue-pagination"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      border: '1px solid #c4c6cf4d',
                      borderRadius: '4px',
                    }}
                  >
                    <span style={{ fontSize: '13px', color: '#43474e' }}>
                      Showing {(overduePage - 1) * OVERDUE_PAGE_SIZE + 1}–
                      {Math.min(overduePage * OVERDUE_PAGE_SIZE, overdueTotal)} of {overdueTotal}{' '}
                      overdue items
                    </span>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        data-testid="overdue-prev-page"
                        onClick={() => setOverduePage((p) => Math.max(1, p - 1))}
                        disabled={overduePage === 1}
                        style={{
                          padding: '6px 12px',
                          border: '1px solid #c4c6cf4d',
                          borderRadius: '4px',
                          cursor: overduePage === 1 ? 'default' : 'pointer',
                          opacity: overduePage === 1 ? 0.5 : 1,
                          fontSize: '12px',
                          fontFamily: 'IBM Plex Mono, monospace',
                          backgroundColor: '#faf9f6',
                          color: '#1a1c1a',
                        }}
                        aria-label="Previous page of overdue items"
                      >
                        Previous
                      </button>
                      <button
                        data-testid="overdue-next-page"
                        onClick={() => setOverduePage((p) => Math.min(overdueTotalPages, p + 1))}
                        disabled={overduePage === overdueTotalPages}
                        style={{
                          padding: '6px 12px',
                          border: '1px solid #c4c6cf4d',
                          borderRadius: '4px',
                          cursor: overduePage === overdueTotalPages ? 'default' : 'pointer',
                          opacity: overduePage === overdueTotalPages ? 0.5 : 1,
                          fontSize: '12px',
                          fontFamily: 'IBM Plex Mono, monospace',
                          backgroundColor: '#faf9f6',
                          color: '#1a1c1a',
                        }}
                        aria-label="Next page of overdue items"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default function ProgressDashboardPage() {
  return (
    <Suspense fallback={<div style={{ padding: '32px', color: '#43474e' }}>Loading...</div>}>
      <ProgressDashboardContent />
    </Suspense>
  );
}
