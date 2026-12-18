'use client';

import { Suspense } from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import {
  getPlanById,
  updatePlan,
  archivePlan,
  PlanApiError,
  Plan,
} from '@/src/modules/business-plan-organization/api';

function EditPlanForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session, signOut } = useAuth();

  const planId = searchParams?.get('id') ?? '';

  const [plan, setPlan] = useState<Plan | null>(null);
  const [name, setName] = useState('');
  const [goals, setGoals] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [status, setStatus] = useState<'Active' | 'Completed'>('Active');
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [archiveError, setArchiveError] = useState('');
  const [archiveSuccess, setArchiveSuccess] = useState('');

  useEffect(() => {
    if (session === null) {
      router.replace('/sign-in');
    }
  }, [session, router]);

  useEffect(() => {
    if (!session || !planId) {
      setFetchLoading(false);
      return;
    }
    setFetchLoading(true);
    getPlanById(planId, session.token)
      .then((p) => {
        setPlan(p);
        setName(p.name);
        setGoals(p.goals ?? '');
        setOwnerId(p.ownerId);
        if (p.status !== 'Archived') {
          setStatus(p.status as 'Active' | 'Completed');
        }
      })
      .catch((err) => {
        if (err instanceof PlanApiError) {
          if (err.status === 401) {
            router.replace('/sign-in');
          } else if (err.status === 403) {
            setError('You do not have permission to view this plan.');
          } else if (err.status === 404) {
            setError('Plan not found.');
          } else {
            setError('Failed to load plan.');
          }
        } else {
          setError('Failed to load plan.');
        }
      })
      .finally(() => setFetchLoading(false));
  }, [session, planId, router]);

  if (!session) return null;

  const isArchived = plan?.status === 'Archived';

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    setLoading(true);
    try {
      const updated = await updatePlan(planId, { name, goals, ownerId, status }, session!.token);
      setPlan(updated);
      setSuccessMessage('Plan updated successfully.');
    } catch (err) {
      if (err instanceof PlanApiError) {
        if (err.status === 400) {
          setError('Invalid plan details. Please check the form and try again.');
        } else if (err.status === 401) {
          router.replace('/sign-in');
          return;
        } else if (err.status === 403) {
          setError('You do not have permission to edit this plan.');
        } else if (err.status === 404) {
          setError('Plan not found.');
        } else if (err.status === 409) {
          setError('This plan is archived and cannot be edited.');
        } else {
          setError('An unexpected error occurred. Please try again.');
        }
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleArchive() {
    setArchiveError('');
    setArchiveSuccess('');

    setLoading(true);
    try {
      const archived = await archivePlan(planId, session!.token);
      setPlan(archived);
      setArchiveSuccess('Plan archived successfully.');
    } catch (err) {
      if (err instanceof PlanApiError) {
        if (err.status === 401) {
          router.replace('/sign-in');
          return;
        } else if (err.status === 403) {
          setArchiveError('You do not have permission to archive this plan.');
        } else if (err.status === 404) {
          setArchiveError('Plan not found.');
        } else if (err.status === 409) {
          setArchiveError('This plan is already archived.');
        } else {
          setArchiveError('An unexpected error occurred. Please try again.');
        }
      } else {
        setArchiveError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div data-testid="edit-plan-page" style={{ display: 'flex', minHeight: '100vh' }}>
      <NavDrawer role={session.role} onSignOut={handleSignOut} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#faf9f6' }}>
        {/* Top bar */}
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
          <span
            style={{
              fontFamily: 'Lato, sans-serif',
              fontSize: '20px',
              fontWeight: 700,
              color: '#1e3a5f',
            }}
          >
            PlanBoard
          </span>
          {isArchived && (
            <span
              data-testid="archived-badge"
              style={{
                padding: '4px 12px',
                borderRadius: '4px',
                backgroundColor: 'rgba(0,106,97,0.1)',
                color: '#006a61',
                fontSize: '11px',
                fontFamily: 'IBM Plex Mono, monospace',
                fontWeight: 500,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}
            >
              Archived — Read Only
            </span>
          )}
        </header>

        <main style={{ flex: 1, padding: '32px', maxWidth: '800px', width: '100%', margin: '0 auto' }}>
          {/* Breadcrumb */}
          <nav style={{ marginBottom: '8px', fontSize: '12px', color: '#43474e', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span
              onClick={() => router.back()}
              style={{ cursor: 'pointer', color: '#43474e' }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && router.back()}
            >
              ← Back to Plan Detail
            </span>
            <span>/</span>
            <span style={{ color: '#1e3a5f', fontWeight: 600 }}>Edit Plan</span>
          </nav>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '32px',
            }}
          >
            <div>
              <h1
                style={{
                  fontFamily: 'Lato, sans-serif',
                  fontSize: '24px',
                  fontWeight: 700,
                  color: '#1e3a5f',
                  marginBottom: '4px',
                }}
              >
                Edit Plan
              </h1>
              <p style={{ fontSize: '14px', color: '#43474e', fontFamily: 'Source Sans Pro, sans-serif' }}>
                {isArchived
                  ? 'This plan is archived and cannot be edited.'
                  : 'Modify plan details, goals, owner and status.'}
              </p>
            </div>
            {!isArchived && plan && (
              <span
                style={{
                  padding: '4px 12px',
                  borderRadius: '4px',
                  backgroundColor: 'rgba(0,106,97,0.1)',
                  color: '#006a61',
                  fontSize: '11px',
                  fontFamily: 'IBM Plex Mono, monospace',
                  fontWeight: 500,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}
              >
                Active Editing
              </span>
            )}
          </div>

          {fetchLoading && (
            <p style={{ color: '#43474e', fontSize: '14px', fontFamily: 'Source Sans Pro, sans-serif' }}>
              Loading plan…
            </p>
          )}

          {!fetchLoading && error && !plan && (
            <p
              role="alert"
              data-testid="edit-plan-load-error"
              style={{ color: '#ba1a1a', fontSize: '14px', fontFamily: 'Source Sans Pro, sans-serif' }}
            >
              {error}
            </p>
          )}

          {!fetchLoading && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '4px',
                border: '1px solid rgba(196,198,207,0.3)',
                padding: '32px',
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              }}
            >
              <form onSubmit={handleSave} noValidate>
                {/* Row 1: Plan Name & Owner */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '24px',
                    marginBottom: '24px',
                  }}
                >
                  <div>
                    <label
                      htmlFor="edit-plan-name"
                      style={{
                        display: 'block',
                        marginBottom: '6px',
                        fontSize: '12px',
                        fontFamily: 'IBM Plex Mono, monospace',
                        fontWeight: 500,
                        color: '#1a1c1a',
                        letterSpacing: '0.04em',
                      }}
                    >
                      Plan Name
                    </label>
                    <input
                      id="edit-plan-name"
                      data-testid="edit-plan-name-input"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={isArchived}
                      style={{
                        width: '100%',
                        padding: '10px 16px',
                        fontSize: '14px',
                        borderRadius: '4px',
                        border: '1px solid rgba(196,198,207,0.4)',
                        backgroundColor: isArchived ? '#efeeeb' : '#faf9f6',
                        boxSizing: 'border-box',
                        fontFamily: 'Source Sans Pro, sans-serif',
                        color: '#1a1c1a',
                        outline: 'none',
                        cursor: isArchived ? 'not-allowed' : 'text',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-owner-id"
                      style={{
                        display: 'block',
                        marginBottom: '6px',
                        fontSize: '12px',
                        fontFamily: 'IBM Plex Mono, monospace',
                        fontWeight: 500,
                        color: '#1a1c1a',
                        letterSpacing: '0.04em',
                      }}
                    >
                      Owner / Coordinator
                    </label>
                    <input
                      id="edit-owner-id"
                      data-testid="edit-owner-id-input"
                      type="text"
                      value={ownerId}
                      onChange={(e) => setOwnerId(e.target.value)}
                      disabled={isArchived}
                      style={{
                        width: '100%',
                        padding: '10px 16px',
                        fontSize: '14px',
                        borderRadius: '4px',
                        border: '1px solid rgba(196,198,207,0.4)',
                        backgroundColor: isArchived ? '#efeeeb' : '#faf9f6',
                        boxSizing: 'border-box',
                        fontFamily: 'Source Sans Pro, sans-serif',
                        color: '#1a1c1a',
                        outline: 'none',
                        cursor: isArchived ? 'not-allowed' : 'text',
                      }}
                    />
                  </div>
                </div>

                {/* Goals */}
                <div style={{ marginBottom: '24px' }}>
                  <label
                    htmlFor="edit-plan-goals"
                    style={{
                      display: 'block',
                      marginBottom: '6px',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono, monospace',
                      fontWeight: 500,
                      color: '#1a1c1a',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Goals
                  </label>
                  <textarea
                    id="edit-plan-goals"
                    data-testid="edit-plan-goals-input"
                    value={goals}
                    onChange={(e) => setGoals(e.target.value)}
                    disabled={isArchived}
                    rows={3}
                    style={{
                      width: '100%',
                      padding: '10px 16px',
                      fontSize: '14px',
                      borderRadius: '4px',
                      border: '1px solid rgba(196,198,207,0.4)',
                      backgroundColor: isArchived ? '#efeeeb' : '#faf9f6',
                      boxSizing: 'border-box',
                      fontFamily: 'Source Sans Pro, sans-serif',
                      color: '#1a1c1a',
                      outline: 'none',
                      resize: 'vertical',
                      cursor: isArchived ? 'not-allowed' : 'text',
                    }}
                  />
                </div>

                {/* Status */}
                <div style={{ marginBottom: '24px' }}>
                  <label
                    htmlFor="edit-plan-status"
                    style={{
                      display: 'block',
                      marginBottom: '6px',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono, monospace',
                      fontWeight: 500,
                      color: '#1a1c1a',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Status
                  </label>
                  {isArchived ? (
                    <div
                      data-testid="archived-status-display"
                      style={{
                        padding: '10px 16px',
                        fontSize: '14px',
                        borderRadius: '4px',
                        border: '1px solid rgba(196,198,207,0.4)',
                        backgroundColor: '#efeeeb',
                        color: '#43474e',
                        fontFamily: 'Source Sans Pro, sans-serif',
                      }}
                    >
                      Archived
                    </div>
                  ) : (
                    <select
                      id="edit-plan-status"
                      data-testid="edit-plan-status-select"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as 'Active' | 'Completed')}
                      style={{
                        width: '100%',
                        padding: '10px 16px',
                        fontSize: '14px',
                        borderRadius: '4px',
                        border: '1px solid rgba(196,198,207,0.4)',
                        backgroundColor: '#faf9f6',
                        boxSizing: 'border-box',
                        fontFamily: 'Source Sans Pro, sans-serif',
                        color: '#1a1c1a',
                        outline: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                    </select>
                  )}
                </div>

                {/* Errors / success */}
                {error && (
                  <p
                    role="alert"
                    data-testid="edit-plan-error"
                    style={{
                      color: '#ba1a1a',
                      fontSize: '13px',
                      marginBottom: '16px',
                      fontFamily: 'Source Sans Pro, sans-serif',
                    }}
                  >
                    {error}
                  </p>
                )}

                {successMessage && (
                  <div
                    role="status"
                    data-testid="edit-plan-success"
                    style={{
                      padding: '12px 16px',
                      backgroundColor: '#d1fae5',
                      border: '1px solid #10b981',
                      borderRadius: '4px',
                      color: '#065f46',
                      fontSize: '14px',
                      marginBottom: '16px',
                      fontFamily: 'Source Sans Pro, sans-serif',
                    }}
                  >
                    {successMessage}
                  </div>
                )}

                {/* Form actions */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '12px',
                    paddingTop: '24px',
                    borderTop: '1px solid rgba(196,198,207,0.2)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => router.back()}
                    style={{
                      padding: '10px 24px',
                      borderRadius: '4px',
                      border: '1px solid rgba(196,198,207,0.4)',
                      backgroundColor: '#faf9f6',
                      color: '#1a1c1a',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'Lato, sans-serif',
                    }}
                  >
                    Cancel
                  </button>
                  {!isArchived && (
                    <button
                      type="submit"
                      data-testid="save-plan-button"
                      disabled={loading}
                      style={{
                        padding: '10px 24px',
                        borderRadius: '4px',
                        border: 'none',
                        backgroundColor: '#1e3a5f',
                        color: '#ffffff',
                        fontSize: '14px',
                        fontWeight: 600,
                        cursor: loading ? 'not-allowed' : 'pointer',
                        opacity: loading ? 0.7 : 1,
                        fontFamily: 'Lato, sans-serif',
                      }}
                    >
                      {loading ? 'Saving…' : 'Save Changes'}
                    </button>
                  )}
                </div>
              </form>

              {/* Archive section */}
              {!isArchived && plan && (
                <div
                  style={{
                    marginTop: '24px',
                    paddingTop: '24px',
                    borderTop: '1px solid rgba(196,198,207,0.2)',
                  }}
                >
                  <h3
                    style={{
                      fontFamily: 'Lato, sans-serif',
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#1a1c1a',
                      marginBottom: '8px',
                    }}
                  >
                    Archive Plan
                  </h3>
                  <p
                    style={{
                      fontSize: '13px',
                      color: '#43474e',
                      marginBottom: '12px',
                      fontFamily: 'Source Sans Pro, sans-serif',
                    }}
                  >
                    Archived plans remain readable but cannot be edited.
                  </p>

                  {archiveError && (
                    <p
                      role="alert"
                      data-testid="archive-error"
                      style={{
                        color: '#ba1a1a',
                        fontSize: '13px',
                        marginBottom: '12px',
                        fontFamily: 'Source Sans Pro, sans-serif',
                      }}
                    >
                      {archiveError}
                    </p>
                  )}

                  {archiveSuccess && (
                    <div
                      role="status"
                      data-testid="archive-success"
                      style={{
                        padding: '10px 16px',
                        backgroundColor: '#d1fae5',
                        border: '1px solid #10b981',
                        borderRadius: '4px',
                        color: '#065f46',
                        fontSize: '13px',
                        marginBottom: '12px',
                        fontFamily: 'Source Sans Pro, sans-serif',
                      }}
                    >
                      {archiveSuccess}
                    </div>
                  )}

                  <button
                    type="button"
                    data-testid="archive-plan-button"
                    onClick={handleArchive}
                    disabled={loading}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '4px',
                      border: '1px solid rgba(186,26,26,0.4)',
                      backgroundColor: 'transparent',
                      color: '#ba1a1a',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: loading ? 'not-allowed' : 'pointer',
                      opacity: loading ? 0.7 : 1,
                      fontFamily: 'Lato, sans-serif',
                    }}
                  >
                    Archive Plan
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function EditPlanPage() {
  return (
    <Suspense fallback={<div style={{ padding: '32px', fontFamily: 'Source Sans Pro, sans-serif', color: '#43474e' }}>Loading…</div>}>
      <EditPlanForm />
    </Suspense>
  );
}
