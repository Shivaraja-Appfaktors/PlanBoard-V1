'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import {
  listComments,
  addComment,
  CollaborationApiError,
  type Comment,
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
const textareaStyle = {
  width: '100%',
  padding: '10px 12px',
  fontSize: '14px',
  borderRadius: '4px',
  border: '1px solid #d1d5db',
  boxSizing: 'border-box' as const,
  outline: 'none',
  minHeight: '100px',
  resize: 'vertical' as const,
  fontFamily: 'Source Sans Pro, sans-serif',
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
const errorAlertStyle = {
  backgroundColor: '#fef2f2',
  border: '1px solid #fca5a5',
  borderRadius: '4px',
  padding: '12px 16px',
  color: '#dc2626',
  fontSize: '14px',
  marginBottom: '16px',
};
const forbiddenAlertStyle = {
  backgroundColor: '#fef2f2',
  border: '1px solid #fca5a5',
  borderRadius: '4px',
  padding: '12px 16px',
  color: '#dc2626',
  fontSize: '14px',
  marginBottom: '16px',
};
const validationErrorStyle = {
  color: '#dc2626',
  fontSize: '13px',
  marginTop: '4px',
  display: 'block',
};
const commentItemStyle = {
  padding: '16px 0',
  borderBottom: '1px solid #f3f4f6',
};
const commentHeaderStyle = {
  display: 'flex',
  alignItems: 'baseline',
  gap: '12px',
  marginBottom: '8px',
};
const commentAuthorStyle = {
  fontSize: '13px',
  fontWeight: 600,
  color: '#1e3a5f',
  fontFamily: 'IBM Plex Mono, monospace',
};
const commentDateStyle = { fontSize: '12px', color: '#9ca3af' };
const commentBodyStyle = {
  fontSize: '14px',
  color: '#1a1a1a',
  lineHeight: 1.6,
  whiteSpace: 'pre-wrap' as const,
  wordBreak: 'break-word' as const,
};
const emptyStateStyle = {
  textAlign: 'center' as const,
  color: '#9ca3af',
  fontSize: '14px',
  padding: '24px 0',
};

function DiscussionThreadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session } = useAuth();

  const targetType = searchParams?.get('targetType') ?? 'PLAN';
  const targetId = searchParams?.get('targetId') ?? '';
  const planId = searchParams?.get('planId') ?? targetId;

  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const [bodyError, setBodyError] = useState('');
  const [forbiddenError, setForbiddenError] = useState(false);
  const [postError, setPostError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadComments = useCallback(async () => {
    if (!session || !targetId) return;
    try {
      const data = await listComments(targetType, targetId, session.token);
      setComments(data);
    } catch {
      // non-blocking
    }
  }, [session, targetType, targetId]);

  useEffect(() => {
    if (!session) {
      router.push('/sign-in');
      return;
    }
    loadComments();
  }, [session, router, loadComments]);

  async function handlePost(e: React.FormEvent) {
    e.preventDefault();
    setBodyError('');
    setForbiddenError(false);
    setPostError('');

    if (!body.trim()) {
      setBodyError('Comment body cannot be empty.');
      return;
    }

    if (!session || !targetId) return;
    setLoading(true);
    try {
      await addComment(targetType, targetId, planId, body.trim(), session.token);
      setBody('');
      await loadComments();
    } catch (err) {
      if (err instanceof CollaborationApiError && err.status === 403) {
        setForbiddenError(true);
      } else {
        setPostError('Failed to post comment. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  function formatDate(iso: string): string {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  }

  return (
    <>
      <div style={cardStyle}>
        <div style={sectionTitleStyle}>Post a comment</div>

        {forbiddenError && (
          <div role="alert" data-testid="forbidden-error" style={forbiddenAlertStyle}>
            You do not have access to this plan.
          </div>
        )}
        {postError && (
          <div role="alert" style={errorAlertStyle}>
            {postError}
          </div>
        )}

        {!targetId && (
          <p style={{ color: '#9ca3af', fontSize: '14px' }}>
            No target selected. Add <code>?targetType=PLAN&targetId=…&planId=…</code> to the URL.
          </p>
        )}

        {targetId && (
          <form onSubmit={handlePost} noValidate>
            <div style={fieldStyle}>
              <label htmlFor="commentBody" style={labelStyle}>
                Comment
              </label>
              <textarea
                id="commentBody"
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (bodyError) setBodyError('');
                }}
                placeholder="Write your comment…"
                aria-required="true"
                aria-invalid={!!bodyError}
                aria-describedby={bodyError ? 'body-error' : undefined}
                style={{
                  ...textareaStyle,
                  border: bodyError ? '1px solid #ef4444' : '1px solid #d1d5db',
                }}
              />
              {bodyError && (
                <span
                  id="body-error"
                  role="alert"
                  style={validationErrorStyle}
                  data-testid="body-error"
                >
                  {bodyError}
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{
                ...primaryBtnStyle,
                opacity: loading ? 0.7 : 1,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? 'Posting…' : 'Post comment'}
            </button>
          </form>
        )}
      </div>

      <div style={cardStyle}>
        <div style={sectionTitleStyle} data-testid="comments-section">
          Comments
        </div>
        {comments.length === 0 ? (
          <p style={emptyStateStyle} data-testid="no-comments">
            No comments yet.
          </p>
        ) : (
          <div>
            {comments.map((comment) => (
              <div key={comment.id} style={commentItemStyle} data-testid="comment-item">
                <div style={commentHeaderStyle}>
                  <span style={commentAuthorStyle}>{comment.authorId}</span>
                  <span style={commentDateStyle}>{formatDate(comment.createdAt)}</span>
                </div>
                <div style={commentBodyStyle} data-testid="comment-body">
                  {comment.body}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function DiscussionThreadPage() {
  return (
    <main style={pageStyle}>
      <div style={containerStyle}>
        <h1 style={headingStyle} data-testid="discussion-thread-heading">
          Discussion Thread
        </h1>
        <p style={subheadingStyle}>Comments and discussion</p>
        <Suspense fallback={<p style={{ color: '#9ca3af', fontSize: '14px' }}>Loading…</p>}>
          <DiscussionThreadContent />
        </Suspense>
      </div>
    </main>
  );
}
