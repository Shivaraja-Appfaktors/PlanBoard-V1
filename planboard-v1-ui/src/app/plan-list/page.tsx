'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import {
  listPlans,
  Plan,
  PlanApiError,
} from '@/src/modules/business-plan-organization/api';

type StatusFilter = 'All' | 'Active' | 'Completed' | 'Archived';
type SortBy = 'name' | 'status' | 'owner';

const PAGE_SIZE = 10;

const STATUS_BADGE: Record<string, { bg: string; text: string }> = {
  Active: { bg: '#006a6115', text: '#006a61' },
  Completed: { bg: '#02244815', text: '#022448' },
  Archived: { bg: '#ba1a1a15', text: '#ba1a1a' },
};

export default function PlanListPage() {
  const router = useRouter();
  const { session, signOut } = useAuth();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('name');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (session === null) {
      router.replace('/sign-in');
    }
  }, [session, router]);

  const fetchPlans = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError('');
    try {
      const result = await listPlans(
        {
          ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
          ...(ownerFilter.trim() ? { ownerId: ownerFilter.trim() } : {}),
          sortBy,
          pageNumber: page,
          pageSize: PAGE_SIZE,
        },
        session.token
      );
      setPlans(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err) {
      if (err instanceof PlanApiError) {
        if (err.status === 400) {
          setError('Invalid filter parameters.');
        } else if (err.status === 401) {
          router.replace('/sign-in');
          return;
        } else if (err.status === 403) {
          setError('You do not have permission to view plans.');
        } else {
          setError('Failed to load plans. Please try again.');
        }
      } else {
        setError('Failed to load plans. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [session, statusFilter, ownerFilter, sortBy, page, router]);

  useEffect(() => {
    if (session) {
      fetchPlans();
    }
  }, [session, fetchPlans]);

  if (!session) return null;

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div data-testid="plan-list-page" style={{ display: 'flex', minHeight: '100vh' }}>
      <NavDrawer role={session.role} onSignOut={handleSignOut} />
      <main
        style={{
          flex: 1,
          padding: '32px',
          backgroundColor: '#faf9f6',
          fontFamily: 'Source Sans Pro, sans-serif',
        }}
      >
        {/* Page header */}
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
            Business Plans
          </h1>
          <p style={{ color: '#43474e', fontSize: '14px', margin: 0 }}>
            Manage, review and track operational initiatives and strategic growth plans.
          </p>
        </div>

        {/* Controls bar */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #c4c6cf4d',
            borderRadius: '4px',
            padding: '16px',
            marginBottom: '24px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            alignItems: 'center',
          }}
        >
          {/* Owner filter input */}
          <input
            data-testid="owner-filter"
            type="text"
            placeholder="Filter by owner ID..."
            value={ownerFilter}
            onChange={(e) => {
              setOwnerFilter(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '8px 12px',
              border: '1px solid #c4c6cf66',
              borderRadius: '4px',
              fontSize: '14px',
              color: '#1a1c1a',
              backgroundColor: '#faf9f6',
              minWidth: '200px',
            }}
            aria-label="Filter by owner ID"
          />

          {/* Status filter tabs */}
          <div
            role="group"
            aria-label="Filter by status"
            style={{ display: 'flex', gap: '4px' }}
          >
            {(['All', 'Active', 'Completed', 'Archived'] as StatusFilter[]).map((s) => (
              <button
                key={s}
                data-testid={`status-filter-${s.toLowerCase()}`}
                onClick={() => {
                  setStatusFilter(s);
                  setPage(1);
                }}
                style={{
                  padding: '6px 14px',
                  border: statusFilter === s ? 'none' : '1px solid #c4c6cf4d',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontFamily: 'IBM Plex Mono, monospace',
                  fontWeight: statusFilter === s ? 700 : 400,
                  cursor: 'pointer',
                  backgroundColor: statusFilter === s ? '#1e3a5f' : '#faf9f6',
                  color: statusFilter === s ? '#ffffff' : '#43474e',
                  transition: 'all 0.15s',
                }}
                aria-pressed={statusFilter === s}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Sort control */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
            <label
              htmlFor="sort-by"
              style={{
                fontSize: '12px',
                fontFamily: 'IBM Plex Mono, monospace',
                color: '#43474e',
              }}
            >
              Sort by:
            </label>
            <select
              id="sort-by"
              data-testid="sort-select"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortBy);
                setPage(1);
              }}
              style={{
                padding: '6px 10px',
                border: '1px solid #c4c6cf66',
                borderRadius: '4px',
                fontSize: '12px',
                fontFamily: 'IBM Plex Mono, monospace',
                color: '#1a1c1a',
                backgroundColor: '#faf9f6',
                cursor: 'pointer',
              }}
            >
              <option value="name">Name</option>
              <option value="status">Status</option>
              <option value="owner">Owner</option>
            </select>
          </div>
        </div>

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
            Loading plans...
          </div>
        )}

        {/* Plans grid */}
        {!loading && !error && (
          <>
            {plans.length === 0 ? (
              <div
                data-testid="empty-state"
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
                No plans found.
              </div>
            ) : (
              <div
                data-testid="plan-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                  gap: '16px',
                  marginBottom: '24px',
                }}
              >
                {plans.map((plan) => {
                  const badge = STATUS_BADGE[plan.status] ?? {
                    bg: '#efeeeb',
                    text: '#43474e',
                  };
                  return (
                    <div
                      key={plan.id}
                      data-testid={`plan-card-${plan.id}`}
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #c4c6cf4d',
                        borderRadius: '4px',
                        padding: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                        }}
                      >
                        <span
                          data-testid={`plan-status-${plan.id}`}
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
                      </div>

                      <h3
                        style={{
                          fontFamily: 'Lato, sans-serif',
                          fontSize: '16px',
                          fontWeight: 700,
                          color: '#1a1c1a',
                          margin: 0,
                        }}
                      >
                        {plan.name}
                      </h3>

                      {plan.goals && (
                        <p
                          style={{
                            fontSize: '13px',
                            color: '#43474e',
                            margin: 0,
                            overflow: 'hidden',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                          }}
                        >
                          {plan.goals}
                        </p>
                      )}

                      <div
                        style={{
                          borderTop: '1px solid #c4c6cf33',
                          paddingTop: '12px',
                          display: 'flex',
                          justifyContent: 'flex-end',
                        }}
                      >
                        <button
                          data-testid={`view-plan-${plan.id}`}
                          onClick={() =>
                            router.push(`/plan-detail?id=${encodeURIComponent(plan.id)}`)
                          }
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#006a61',
                            fontSize: '12px',
                            fontFamily: 'IBM Plex Mono, monospace',
                            fontWeight: 600,
                            cursor: 'pointer',
                            padding: '4px 0',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                          aria-label={`View plan ${plan.name}`}
                        >
                          View Plan →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div
                data-testid="pagination"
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
                  Showing {(page - 1) * PAGE_SIZE + 1}–
                  {Math.min(page * PAGE_SIZE, total)} of {total} plans
                </span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    style={{
                      padding: '6px 12px',
                      border: '1px solid #c4c6cf4d',
                      borderRadius: '4px',
                      cursor: page === 1 ? 'default' : 'pointer',
                      opacity: page === 1 ? 0.5 : 1,
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono, monospace',
                      backgroundColor: '#faf9f6',
                      color: '#1a1c1a',
                    }}
                    aria-label="Previous page"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    style={{
                      padding: '6px 12px',
                      border: '1px solid #c4c6cf4d',
                      borderRadius: '4px',
                      cursor: page === totalPages ? 'default' : 'pointer',
                      opacity: page === totalPages ? 0.5 : 1,
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono, monospace',
                      backgroundColor: '#faf9f6',
                      color: '#1a1c1a',
                    }}
                    aria-label="Next page"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
