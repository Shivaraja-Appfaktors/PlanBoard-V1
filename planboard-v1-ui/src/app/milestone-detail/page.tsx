'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import {
  getMilestoneById,
  updateMilestone,
  completeMilestone,
  Milestone,
  MilestoneApiError,
} from '@/src/modules/task-and-milestone-tracking/milestones-api';

function MilestoneDetailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session, signOut } = useAuth();
  const milestoneId = searchParams?.get('milestoneId') ?? '';

  const [milestone, setMilestone] = useState<Milestone | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [editName, setEditName] = useState('');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');

  const [completeError, setCompleteError] = useState('');
  const [completeSuccess, setCompleteSuccess] = useState('');

  useEffect(() => {
    if (session === null) {
      router.replace('/sign-in');
      return;
    }
    if (!milestoneId) {
      setLoadError('No milestone ID provided.');
      setLoading(false);
      return;
    }
    async function load() {
      if (!session) return;
      setLoading(true);
      try {
        const data = await getMilestoneById(milestoneId, session.token);
        setMilestone(data);
        setEditName(data.name);
        setEditTargetDate(data.targetDate ? data.targetDate.substring(0, 10) : '');
        setEditDescription(data.description ?? '');
      } catch (err) {
        if (err instanceof MilestoneApiError) {
          if (err.status === 401) { router.replace('/sign-in'); return; }
          if (err.status === 403) { setLoadError('You do not have permission to view this milestone.'); return; }
          if (err.status === 404) { setLoadError('Milestone not found.'); return; }
        }
        setLoadError('Failed to load milestone.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [session, router, milestoneId]);

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !milestone) return;
    const newErrors: Record<string, string> = {};
    if (!editName.trim()) newErrors.name = 'Name cannot be blank.';
    if (!editTargetDate) newErrors.targetDate = 'Target date is required.';
    if (Object.keys(newErrors).length > 0) { setEditErrors(newErrors); return; }
    setEditErrors({});
    setUpdateError('');
    setUpdateSuccess('');
    try {
      const updated = await updateMilestone(
        milestone.id,
        {
          name: editName.trim(),
          targetDate: new Date(editTargetDate).toISOString(),
          description: editDescription || undefined,
        },
        session.token
      );
      setMilestone(updated);
      setUpdateSuccess('Milestone updated.');
    } catch (err) {
      if (err instanceof MilestoneApiError) {
        if (err.status === 401) { router.replace('/sign-in'); return; }
        if (err.status === 403) { setUpdateError('Not permitted.'); return; }
        if (err.status === 404) { setUpdateError('Milestone not found.'); return; }
        if (err.status === 400) { setUpdateError('Invalid update details.'); return; }
      }
      setUpdateError('Failed to update milestone.');
    }
  }

  async function handleComplete() {
    if (!session || !milestone) return;
    setCompleteError('');
    setCompleteSuccess('');
    try {
      const updated = await completeMilestone(milestone.id, session.token);
      setMilestone(updated);
      setCompleteSuccess('Milestone completed!');
    } catch (err) {
      if (err instanceof MilestoneApiError) {
        if (err.status === 401) { router.replace('/sign-in'); return; }
        if (err.status === 403) { setCompleteError('Not permitted.'); return; }
        if (err.status === 409) { setCompleteError('Linked tasks are not all complete.'); return; }
        if (err.status === 404) { setCompleteError('Milestone not found.'); return; }
      }
      setCompleteError('Failed to complete milestone.');
    }
  }

  if (!session) return null;

  return (
    <div data-testid="milestone-detail-page" style={{ display: 'flex', minHeight: '100vh' }}>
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

        <main style={{ flex: 1, padding: '32px', maxWidth: '700px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <button
              onClick={() => router.push('/milestone-timeline')}
              style={{
                padding: '8px 12px',
                borderRadius: '4px',
                border: '1px solid rgba(196,198,207,0.5)',
                backgroundColor: 'transparent',
                color: '#43474e',
                cursor: 'pointer',
                fontSize: '14px',
                fontFamily: 'Source Sans Pro, sans-serif',
              }}
            >
              ← Milestone Timeline
            </button>
            <h1 style={{ fontFamily: 'Lato, sans-serif', fontSize: '24px', fontWeight: 700, color: '#1a1c1a', margin: 0 }}>
              Milestone Detail
            </h1>
          </div>

          {loading && (
            <p data-testid="milestone-detail-loading" style={{ color: '#43474e', fontFamily: 'Source Sans Pro, sans-serif' }}>
              Loading…
            </p>
          )}
          {loadError && (
            <p
              role="alert"
              data-testid="milestone-detail-error"
              style={{ color: '#ba1a1a', fontSize: '13px', fontFamily: 'Source Sans Pro, sans-serif' }}
            >
              {loadError}
            </p>
          )}

          {milestone && !loading && (
            <>
              <div
                style={{
                  backgroundColor: '#ffffff',
                  padding: '20px',
                  borderRadius: '4px',
                  border: '1px solid rgba(196,198,207,0.3)',
                  marginBottom: '24px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <span style={{ fontFamily: 'Source Sans Pro, sans-serif', fontSize: '14px', color: '#43474e' }}>
                    Progress
                  </span>
                  <span
                    data-testid="milestone-progress"
                    style={{
                      fontFamily: 'IBM Plex Mono, monospace',
                      fontSize: '16px',
                      fontWeight: 700,
                      color: '#1a1c1a',
                    }}
                  >
                    {milestone.progress}%
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: '8px',
                    backgroundColor: '#e5e7eb',
                    borderRadius: '2px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${milestone.progress}%`,
                      height: '100%',
                      backgroundColor: '#0d9488',
                      borderRadius: '2px',
                    }}
                  />
                </div>
                <div
                  style={{
                    marginTop: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontFamily: 'Source Sans Pro, sans-serif', fontSize: '13px', color: '#43474e' }}>
                    Status: <strong>{milestone.status}</strong>
                  </span>
                  <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: '13px', color: '#43474e' }}>
                    Target: {milestone.targetDate}
                  </span>
                </div>
              </div>

              {milestone.status !== 'Completed' && (
                <div style={{ marginBottom: '24px' }}>
                  <button
                    data-testid="complete-milestone-btn"
                    onClick={handleComplete}
                    style={{
                      padding: '10px 24px',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: '#0d9488',
                      color: '#ffffff',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'Lato, sans-serif',
                    }}
                  >
                    Mark Complete
                  </button>
                  {completeError && (
                    <p
                      role="alert"
                      data-testid="complete-milestone-error"
                      style={{
                        color: '#ba1a1a',
                        fontSize: '13px',
                        marginTop: '8px',
                        fontFamily: 'Source Sans Pro, sans-serif',
                      }}
                    >
                      {completeError}
                    </p>
                  )}
                  {completeSuccess && (
                    <p
                      data-testid="complete-milestone-success"
                      style={{
                        color: '#065f46',
                        fontSize: '13px',
                        marginTop: '8px',
                        fontFamily: 'Source Sans Pro, sans-serif',
                      }}
                    >
                      {completeSuccess}
                    </p>
                  )}
                </div>
              )}

              <form
                onSubmit={handleUpdate}
                style={{
                  backgroundColor: '#ffffff',
                  padding: '24px',
                  borderRadius: '4px',
                  border: '1px solid rgba(196,198,207,0.3)',
                }}
              >
                <h2
                  style={{
                    fontFamily: 'Lato, sans-serif',
                    fontSize: '16px',
                    fontWeight: 700,
                    color: '#1a1c1a',
                    marginTop: 0,
                    marginBottom: '16px',
                  }}
                >
                  Edit Milestone
                </h2>

                {updateError && (
                  <p
                    role="alert"
                    data-testid="update-milestone-error"
                    style={{
                      color: '#ba1a1a',
                      fontSize: '13px',
                      marginBottom: '16px',
                      fontFamily: 'Source Sans Pro, sans-serif',
                    }}
                  >
                    {updateError}
                  </p>
                )}
                {updateSuccess && (
                  <p
                    data-testid="update-milestone-success"
                    style={{
                      color: '#065f46',
                      fontSize: '13px',
                      marginBottom: '16px',
                      fontFamily: 'Source Sans Pro, sans-serif',
                    }}
                  >
                    {updateSuccess}
                  </p>
                )}

                <div style={{ marginBottom: '16px' }}>
                  <label
                    htmlFor="edit-name"
                    style={{
                      display: 'block',
                      marginBottom: '6px',
                      fontWeight: 600,
                      color: '#1a1c1a',
                      fontSize: '14px',
                      fontFamily: 'Source Sans Pro, sans-serif',
                    }}
                  >
                    Name <span style={{ color: '#ba1a1a' }}>*</span>
                  </label>
                  <input
                    id="edit-name"
                    data-testid="edit-name-input"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    aria-invalid={!!editErrors.name}
                    aria-describedby={editErrors.name ? 'edit-name-error' : undefined}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      fontSize: '14px',
                      borderRadius: '4px',
                      border: editErrors.name ? '2px solid #ba1a1a' : '1px solid #d1d5db',
                      fontFamily: 'Source Sans Pro, sans-serif',
                      boxSizing: 'border-box',
                    }}
                  />
                  {editErrors.name && (
                    <span
                      id="edit-name-error"
                      style={{ color: '#ba1a1a', fontSize: '13px', marginTop: '4px', display: 'block' }}
                    >
                      {editErrors.name}
                    </span>
                  )}
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label
                    htmlFor="edit-target-date"
                    style={{
                      display: 'block',
                      marginBottom: '6px',
                      fontWeight: 600,
                      color: '#1a1c1a',
                      fontSize: '14px',
                      fontFamily: 'Source Sans Pro, sans-serif',
                    }}
                  >
                    Target Date <span style={{ color: '#ba1a1a' }}>*</span>
                  </label>
                  <input
                    id="edit-target-date"
                    data-testid="edit-target-date-input"
                    type="date"
                    value={editTargetDate}
                    onChange={(e) => setEditTargetDate(e.target.value)}
                    aria-invalid={!!editErrors.targetDate}
                    aria-describedby={editErrors.targetDate ? 'edit-target-date-error' : undefined}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      fontSize: '14px',
                      borderRadius: '4px',
                      border: editErrors.targetDate ? '2px solid #ba1a1a' : '1px solid #d1d5db',
                      fontFamily: 'IBM Plex Mono, monospace',
                      boxSizing: 'border-box',
                    }}
                  />
                  {editErrors.targetDate && (
                    <span
                      id="edit-target-date-error"
                      style={{ color: '#ba1a1a', fontSize: '13px', marginTop: '4px', display: 'block' }}
                    >
                      {editErrors.targetDate}
                    </span>
                  )}
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label
                    htmlFor="edit-description"
                    style={{
                      display: 'block',
                      marginBottom: '6px',
                      fontWeight: 600,
                      color: '#1a1c1a',
                      fontSize: '14px',
                      fontFamily: 'Source Sans Pro, sans-serif',
                    }}
                  >
                    Description
                  </label>
                  <textarea
                    id="edit-description"
                    data-testid="edit-description-input"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    rows={3}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      fontSize: '14px',
                      borderRadius: '4px',
                      border: '1px solid #d1d5db',
                      fontFamily: 'Source Sans Pro, sans-serif',
                      resize: 'vertical',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  data-testid="save-milestone-btn"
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
                  Save Changes
                </button>
              </form>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function MilestoneDetailPage() {
  return (
    <Suspense>
      <MilestoneDetailContent />
    </Suspense>
  );
}
