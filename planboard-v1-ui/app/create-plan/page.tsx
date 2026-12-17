'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import { createPlan, PlanApiError } from '@/src/modules/business-plan-organization/api';

export default function CreatePlanPage() {
  const router = useRouter();
  const { session, signOut } = useAuth();

  const [name, setName] = useState('');
  const [goals, setGoals] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (session === null) {
      router.replace('/sign-in');
    }
  }, [session, router]);

  if (!session) return null;

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!name.trim()) {
      setError('Plan name is required');
      return;
    }
    if (!ownerId.trim()) {
      setError('Owner ID is required');
      return;
    }

    setLoading(true);
    try {
      const plan = await createPlan({ name: name.trim(), goals: goals.trim(), ownerId: ownerId.trim() }, session!.token);
      setSuccessMessage(`Plan "${plan.name}" created successfully with status: ${plan.status}`);
      setName('');
      setGoals('');
      setOwnerId('');
    } catch (err) {
      if (err instanceof PlanApiError) {
        if (err.status === 400) {
          setError('Invalid plan details. Please check the form and try again.');
        } else if (err.status === 401) {
          router.replace('/sign-in');
          return;
        } else if (err.status === 403) {
          setError('You do not have permission to create plans.');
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

  return (
    <div data-testid="create-plan-page" style={{ display: 'flex', minHeight: '100vh' }}>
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
        </header>

        <main style={{ flex: 1, padding: '32px', maxWidth: '800px', width: '100%', margin: '0 auto' }}>
          {/* Breadcrumb */}
          <nav style={{ marginBottom: '8px', fontSize: '12px', color: '#43474e', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ color: '#43474e' }}>Plans</span>
            <span>›</span>
            <span style={{ color: '#1e3a5f', fontWeight: 600 }}>New Plan</span>
          </nav>

          <h1
            style={{
              fontFamily: 'Lato, sans-serif',
              fontSize: '24px',
              fontWeight: 700,
              color: '#1a1c1a',
              marginBottom: '8px',
            }}
          >
            Create Plan
          </h1>
          <p style={{ fontSize: '14px', color: '#43474e', marginBottom: '32px', fontFamily: 'Source Sans Pro, sans-serif' }}>
            Create a new business plan with goals and an accountable owner.
          </p>

          {successMessage && (
            <div
              role="status"
              data-testid="create-plan-success"
              style={{
                padding: '12px 16px',
                backgroundColor: '#d1fae5',
                border: '1px solid #10b981',
                borderRadius: '4px',
                color: '#065f46',
                fontSize: '14px',
                marginBottom: '24px',
                fontFamily: 'Source Sans Pro, sans-serif',
              }}
            >
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* General Details section */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '4px',
                border: '1px solid rgba(196,198,207,0.3)',
                padding: '24px',
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                marginBottom: '24px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '16px',
                  paddingBottom: '8px',
                  borderBottom: '1px solid rgba(196,198,207,0.2)',
                }}
              >
                <h2
                  style={{
                    fontFamily: 'Lato, sans-serif',
                    fontSize: '16px',
                    fontWeight: 600,
                    color: '#1e3a5f',
                  }}
                >
                  Plan Details
                </h2>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label
                  htmlFor="plan-name"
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
                  Plan Name <span style={{ color: '#ba1a1a' }}>*</span>
                </label>
                <input
                  id="plan-name"
                  data-testid="plan-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Q3 Business Development"
                  aria-required="true"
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
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label
                  htmlFor="owner-id"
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
                  Owner ID <span style={{ color: '#ba1a1a' }}>*</span>
                </label>
                <input
                  id="owner-id"
                  data-testid="owner-id-input"
                  type="text"
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  placeholder="e.g., user-uuid"
                  aria-required="true"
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
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="plan-goals"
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
                  id="plan-goals"
                  data-testid="plan-goals-input"
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  placeholder="Describe the principal objectives and targets for this plan..."
                  rows={4}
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
                    resize: 'vertical',
                  }}
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                data-testid="create-plan-error"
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

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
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
              <button
                type="submit"
                data-testid="submit-create-plan"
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
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {loading ? 'Submitting…' : 'Submit New Plan'}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
