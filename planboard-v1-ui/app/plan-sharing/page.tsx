'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import {
  listPlanShares,
  sharePlan,
  revokePlanShare,
  assignResponsibility,
  CollaborationApiError,
  type PlanShare,
} from '@/src/modules/team-collaboration-and-progress-monitoring/collaboration-api';

const pageStyle = {
  minHeight: '100vh',
  backgroundColor: '#f8f7f4',
  fontFamily: 'Source Sans Pro, sans-serif',
  padding: '32px 24px',
};
const containerStyle = { maxWidth: '720px', margin: '0 auto' };
const headingStyle = {
  fontFamily: 'Lato, sans-serif',
  fontSize: '24px',
  fontWeight: 700,
  color: '#1e3a5f',
  marginBottom: '4px',
};
const subheadingStyle = { fontSize: '14px', color: '#9ca3af', marginBottom: '32px' };
const cardStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #e5e7eb',
  borderRadius: '4px',
  padding: '24px',
  marginBottom: '24px',
  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
};
const sectionTitleStyle = {
  fontSize: '14px',
  fontWeight: 700,
  color: '#1a1a1a',
  marginBottom: '16px',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.5px',
};
const fieldStyle = { marginBottom: '16px' };
const labelStyle = {
  display: 'block',
  marginBottom: '6px',
  fontSize: '14px',
  fontWeight: 600,
  color: '#1a1a1a',
};
const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  fontSize: '14px',
  borderRadius: '4px',
  border: '1px solid #d1d5db',
  boxSizing: 'border-box' as const,
  outline: 'none',
};
const primaryBtnStyle = {
  padding: '10px 20px',
  backgroundColor: '#1e3a5f',
  color: '#ffffff',
  border: 'none',
  borderRadius: '4px',
  fontSize: '14px',
  fontWeight: 600,
  cursor: 'pointer',
};
const dangerBtnStyle = {
  padding: '6px 12px',
  backgroundColor: '#ffffff',
  color: '#dc2626',
  border: '1px solid #dc2626',
  borderRadius: '4px',
  fontSize: '13px',
  fontWeight: 600,
  cursor: 'pointer',
};
const accentBtnStyle = {
  padding: '6px 12px',
  backgroundColor: '#0d9488',
  color: '#ffffff',
  border: 'none',
  borderRadius: '4px',
  fontSize: '13px',
  fontWeight: 600,
  cursor: 'pointer',
};
const errorAlertStyle = {
  backgroundColor: '#fef2f2',
  border: '1px solid #fca5a5',
  borderRadius: '4px',
  padding: '12px 16px',
  color: '#dc2626',
  fontSize: '14px',
  marginBottom: '16px',
};
const conflictAlertStyle = {
  backgroundColor: '#fffbeb',
  border: '1px solid #fcd34d',
  borderRadius: '4px',
  padding: '12px 16px',
  color: '#92400e',
  fontSize: '14px',
  marginBottom: '16px',
};
const shareRowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '12px 0',
  borderBottom: '1px solid #f3f4f6',
};
const memberIdStyle = {
  fontSize: '14px',
  fontWeight: 600,
  color: '#1a1a1a',
  fontFamily: 'IBM Plex Mono, monospace',
};
const responsibilityStyle = { fontSize: '13px', color: '#6b7280', marginTop: '2px' };
const rowActionsStyle = { display: 'flex', gap: '8px', marginLeft: '16px' };
const emptyStateStyle = {
  textAlign: 'center' as const,
  color: '#9ca3af',
  fontSize: '14px',
  padding: '24px 0',
};

function PlanSharingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session } = useAuth();
  const planId = searchParams?.get('planId') ?? '';

  const [shares, setShares] = useState<PlanShare[]>([]);
  const [loading, setLoading] = useState(false);
  const [shareError, setShareError] = useState('');
  const [conflictError, setConflictError] = useState(false);
  const [teamMemberId, setTeamMemberId] = useState('');
  const [responsibility, setResponsibility] = useState('');
  const [responsibilityEdit, setResponsibilityEdit] = useState<Record<string, string>>({});

  const loadShares = useCallback(async () => {
    if (!session || !planId) return;
    try {
      const data = await listPlanShares(planId, session.token);
      setShares(data);
    } catch {
      // non-blocking
    }
  }, [session, planId]);

  useEffect(() => {
    if (!session) {
      router.push('/sign-in');
      return;
    }
    loadShares();
  }, [session, router, loadShares]);

  async function handleShare(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !planId || !teamMemberId.trim()) return;
    setShareError('');
    setConflictError(false);
    setLoading(true);
    try {
      await sharePlan(planId, teamMemberId.trim(), session.token, responsibility.trim() || undefined);
      setTeamMemberId('');
      setResponsibility('');
      await loadShares();
    } catch (err) {
      if (err instanceof CollaborationApiError && err.status === 409) {
        setConflictError(true);
      } else {
        setShareError('Failed to share plan. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRevoke(shareId: string) {
    if (!session) return;
    try {
      await revokePlanShare(shareId, session.token);
      await loadShares();
    } catch {
      setShareError('Failed to revoke share. Please try again.');
    }
  }

  async function handleAssignResponsibility(shareId: string) {
    if (!session) return;
    const value = responsibilityEdit[shareId]?.trim();
    if (!value) return;
    try {
      await assignResponsibility(shareId, value, session.token);
      setResponsibilityEdit((prev) => {
        const next = { ...prev };
        delete next[shareId];
        return next;
      });
      await loadShares();
    } catch {
      setShareError('Failed to assign responsibility. Please try again.');
    }
  }

  return (
    <>
      <div style={cardStyle}>
        <div style={sectionTitleStyle}>Share with a team member</div>

        {conflictError && (
          <div role="alert" data-testid="conflict-error" style={conflictAlertStyle}>
            Plan is already shared with this member.
          </div>
        )}
        {shareError && (
          <div role="alert" style={errorAlertStyle}>
            {shareError}
          </div>
        )}

        {!planId && (
          <p style={{ color: '#9ca3af', fontSize: '14px' }}>
            No plan selected. Add <code>?planId=…</code> to the URL to manage shares.
          </p>
        )}

        {planId && (
          <form onSubmit={handleShare} noValidate>
            <div style={fieldStyle}>
              <label htmlFor="teamMemberId" style={labelStyle}>
                Team member ID
              </label>
              <input
                id="teamMemberId"
                type="text"
                value={teamMemberId}
                onChange={(e) => setTeamMemberId(e.target.value)}
                placeholder="Enter team member UUID"
                aria-required="true"
                style={inputStyle}
              />
            </div>
            <div style={fieldStyle}>
              <label htmlFor="responsibility" style={labelStyle}>
                Responsibility (optional)
              </label>
              <input
                id="responsibility"
                type="text"
                value={responsibility}
                onChange={(e) => setResponsibility(e.target.value)}
                placeholder="e.g. Owner, Reviewer"
                style={inputStyle}
              />
            </div>
            <button
              type="submit"
              disabled={loading || !teamMemberId.trim()}
              style={{
                ...primaryBtnStyle,
                opacity: loading || !teamMemberId.trim() ? 0.7 : 1,
                cursor: loading || !teamMemberId.trim() ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? 'Sharing…' : 'Share plan'}
            </button>
          </form>
        )}
      </div>

      <div style={cardStyle}>
        <div style={sectionTitleStyle}>Current shares</div>
        {shares.length === 0 ? (
          <p style={emptyStateStyle} data-testid="no-shares">
            No shares yet.
          </p>
        ) : (
          <div>
            {shares.map((share) => (
              <div key={share.id} style={shareRowStyle} data-testid="share-row">
                <div style={{ flex: 1 }}>
                  <div style={memberIdStyle}>{share.teamMemberId}</div>
                  {share.responsibility && (
                    <div style={responsibilityStyle}>{share.responsibility}</div>
                  )}
                </div>
                <div style={rowActionsStyle}>
                  {responsibilityEdit[share.id] !== undefined ? (
                    <>
                      <input
                        type="text"
                        value={responsibilityEdit[share.id]}
                        onChange={(e) =>
                          setResponsibilityEdit((prev) => ({
                            ...prev,
                            [share.id]: e.target.value,
                          }))
                        }
                        aria-label="New responsibility"
                        style={{ ...inputStyle, width: '160px', padding: '6px 8px' }}
                      />
                      <button onClick={() => handleAssignResponsibility(share.id)} style={accentBtnStyle}>
                        Save
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() =>
                        setResponsibilityEdit((prev) => ({
                          ...prev,
                          [share.id]: share.responsibility ?? '',
                        }))
                      }
                      style={accentBtnStyle}
                    >
                      Set role
                    </button>
                  )}
                  <button onClick={() => handleRevoke(share.id)} style={dangerBtnStyle}>
                    Revoke
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function PlanSharingPage() {
  return (
    <main style={pageStyle}>
      <div style={containerStyle}>
        <h1 style={headingStyle} data-testid="plan-sharing-heading">
          Plan Sharing
        </h1>
        <p style={subheadingStyle}>Manage who has access to this plan</p>
        <Suspense fallback={<p style={{ color: '#9ca3af', fontSize: '14px' }}>Loading…</p>}>
          <PlanSharingForm />
        </Suspense>
      </div>
    </main>
  );
}
