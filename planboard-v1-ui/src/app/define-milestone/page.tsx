'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import { createMilestone, MilestoneApiError } from '@/src/modules/task-and-milestone-tracking/milestones-api';

export default function DefineMilestonePage() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [planId, setPlanId] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!session) return null;

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Milestone name is required.';
    if (!targetDate) newErrors.targetDate = 'Target date is required.';
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    setSubmitError('');

    try {
      await createMilestone(
        {
          planId: planId || undefined,
          name: name.trim(),
          description: description || undefined,
          targetDate: new Date(targetDate).toISOString(),
        },
        session.token
      );
      setSuccess(true);
    } catch (err) {
      if (err instanceof MilestoneApiError) {
        if (err.status === 401) { router.replace('/sign-in'); return; }
        if (err.status === 403) { setSubmitError('You do not have permission to create milestones.'); return; }
        if (err.status === 400) { setSubmitError('Invalid milestone details. Please check the form.'); return; }
        if (err.status === 404) { setSubmitError('Plan not found.'); return; }
      }
      setSubmitError('Failed to create milestone.');
    }
  }

  return (
    <div data-testid="define-milestone-page" style={{ display: 'flex', minHeight: '100vh' }}>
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

        <main style={{ flex: 1, padding: '32px', maxWidth: '600px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <button
              onClick={() => router.back()}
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
              ← Back
            </button>
            <h1 style={{ fontFamily: 'Lato, sans-serif', fontSize: '24px', fontWeight: 700, color: '#1a1c1a', margin: 0 }}>
              Define Milestone
            </h1>
          </div>

          {success ? (
            <div
              data-testid="define-milestone-success"
              style={{
                padding: '16px',
                backgroundColor: '#d1fae5',
                borderRadius: '4px',
                border: '1px solid #6ee7b7',
                color: '#065f46',
                fontFamily: 'Source Sans Pro, sans-serif',
                fontSize: '14px',
              }}
            >
              Milestone created successfully.{' '}
              <button
                onClick={() => router.push('/milestone-timeline')}
                style={{
                  color: '#065f46',
                  fontWeight: 700,
                  textDecoration: 'underline',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'Source Sans Pro, sans-serif',
                  fontSize: '14px',
                }}
              >
                View Timeline
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              style={{
                backgroundColor: '#ffffff',
                padding: '24px',
                borderRadius: '4px',
                border: '1px solid rgba(196,198,207,0.3)',
              }}
            >
              {submitError && (
                <p
                  role="alert"
                  data-testid="define-milestone-error"
                  style={{
                    color: '#ba1a1a',
                    fontSize: '13px',
                    marginBottom: '16px',
                    fontFamily: 'Source Sans Pro, sans-serif',
                  }}
                >
                  {submitError}
                </p>
              )}

              <div style={{ marginBottom: '20px' }}>
                <label
                  htmlFor="milestone-name"
                  style={{
                    display: 'block',
                    marginBottom: '6px',
                    fontWeight: 600,
                    color: '#1a1c1a',
                    fontSize: '14px',
                    fontFamily: 'Source Sans Pro, sans-serif',
                  }}
                >
                  Milestone Name <span style={{ color: '#ba1a1a' }}>*</span>
                </label>
                <input
                  id="milestone-name"
                  data-testid="milestone-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter milestone name"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? 'milestone-name-error' : undefined}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    fontSize: '14px',
                    borderRadius: '4px',
                    border: errors.name ? '2px solid #ba1a1a' : '1px solid #d1d5db',
                    fontFamily: 'Source Sans Pro, sans-serif',
                    boxSizing: 'border-box',
                  }}
                />
                {errors.name && (
                  <span
                    id="milestone-name-error"
                    data-testid="milestone-name-error"
                    style={{ color: '#ba1a1a', fontSize: '13px', marginTop: '4px', display: 'block' }}
                  >
                    {errors.name}
                  </span>
                )}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label
                  htmlFor="milestone-target-date"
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
                  id="milestone-target-date"
                  data-testid="milestone-target-date-input"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  aria-invalid={!!errors.targetDate}
                  aria-describedby={errors.targetDate ? 'milestone-target-date-error' : undefined}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    fontSize: '14px',
                    borderRadius: '4px',
                    border: errors.targetDate ? '2px solid #ba1a1a' : '1px solid #d1d5db',
                    fontFamily: 'IBM Plex Mono, monospace',
                    boxSizing: 'border-box',
                  }}
                />
                {errors.targetDate && (
                  <span
                    id="milestone-target-date-error"
                    data-testid="milestone-target-date-error"
                    style={{ color: '#ba1a1a', fontSize: '13px', marginTop: '4px', display: 'block' }}
                  >
                    {errors.targetDate}
                  </span>
                )}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label
                  htmlFor="milestone-plan-id"
                  style={{
                    display: 'block',
                    marginBottom: '6px',
                    fontWeight: 600,
                    color: '#1a1c1a',
                    fontSize: '14px',
                    fontFamily: 'Source Sans Pro, sans-serif',
                  }}
                >
                  Plan ID
                </label>
                <input
                  id="milestone-plan-id"
                  data-testid="milestone-plan-id-input"
                  type="text"
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  placeholder="Enter plan ID (optional)"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    fontSize: '14px',
                    borderRadius: '4px',
                    border: '1px solid #d1d5db',
                    fontFamily: 'IBM Plex Mono, monospace',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label
                  htmlFor="milestone-description"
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
                  id="milestone-description"
                  data-testid="milestone-description-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter description (optional)"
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
                data-testid="submit-define-milestone"
                style={{
                  width: '100%',
                  padding: '12px',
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
                Create Milestone
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
