'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import { createTask, TaskApiError } from '@/src/modules/task-and-milestone-tracking/tasks-api';

export default function CreateTaskPage() {
  const router = useRouter();
  const { session, signOut } = useAuth();

  const [planId, setPlanId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (session === null) router.replace('/sign-in');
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

    if (!planId.trim()) { setError('Plan ID is required'); return; }
    if (!title.trim()) { setError('Task title is required'); return; }
    if (title.trim().length > 200) { setError('Task title must be 200 characters or fewer'); return; }

    setLoading(true);
    try {
      const task = await createTask(
        {
          planId: planId.trim(),
          title: title.trim(),
          description: description.trim() || undefined,
          assigneeId: assigneeId.trim() || undefined,
          dueDate: dueDate || undefined,
        },
        session!.token
      );
      setSuccessMessage(`Task "${task.title}" created with status: ${task.status}`);
      setTitle('');
      setDescription('');
      setAssigneeId('');
      setDueDate('');
    } catch (err) {
      if (err instanceof TaskApiError) {
        if (err.status === 400) { setError('Invalid task details. Please check the form and try again.'); }
        else if (err.status === 401) { router.replace('/sign-in'); return; }
        else if (err.status === 403) { setError('You do not have permission to create tasks.'); }
        else if (err.status === 404) { setError('Plan not found. Please check the Plan ID.'); }
        else { setError('An unexpected error occurred. Please try again.'); }
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div data-testid="create-task-page" style={{ display: 'flex', minHeight: '100vh' }}>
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

        <main style={{ flex: 1, padding: '32px', maxWidth: '800px', width: '100%', margin: '0 auto' }}>
          <nav
            style={{
              marginBottom: '8px',
              fontSize: '12px',
              color: '#43474e',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <span
              style={{ color: '#43474e', cursor: 'pointer' }}
              onClick={() => router.push('/task-list')}
              role="link"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') router.push('/task-list'); }}
            >
              Tasks
            </span>
            <span>›</span>
            <span style={{ color: '#1e3a5f', fontWeight: 600 }}>New Task</span>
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
            Create Task
          </h1>
          <p
            style={{
              fontSize: '14px',
              color: '#43474e',
              marginBottom: '32px',
              fontFamily: 'Source Sans Pro, sans-serif',
            }}
          >
            Create a new task under a business plan.
          </p>

          {successMessage && (
            <div
              role="status"
              data-testid="create-task-success"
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
              <h2
                style={{
                  fontFamily: 'Lato, sans-serif',
                  fontSize: '16px',
                  fontWeight: 600,
                  color: '#1e3a5f',
                  marginBottom: '16px',
                  paddingBottom: '8px',
                  borderBottom: '1px solid rgba(196,198,207,0.2)',
                }}
              >
                Task Details
              </h2>

              <div style={{ marginBottom: '16px' }}>
                <label
                  htmlFor="plan-id"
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
                  Plan ID <span style={{ color: '#ba1a1a' }}>*</span>
                </label>
                <input
                  id="plan-id"
                  data-testid="plan-id-input"
                  type="text"
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  placeholder="e.g., plan-uuid"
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
                  htmlFor="task-title"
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
                  Title <span style={{ color: '#ba1a1a' }}>*</span>
                </label>
                <input
                  id="task-title"
                  data-testid="task-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task title (max 200 characters)"
                  aria-required="true"
                  maxLength={200}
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
                  htmlFor="task-description"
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
                  Description
                </label>
                <textarea
                  id="task-description"
                  data-testid="task-description-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the task…"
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

              <div style={{ marginBottom: '16px' }}>
                <label
                  htmlFor="assignee-id"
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
                  Assignee ID
                </label>
                <input
                  id="assignee-id"
                  data-testid="assignee-id-input"
                  type="text"
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  placeholder="e.g., user-uuid"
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
                  htmlFor="due-date"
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
                  Due Date
                </label>
                <input
                  id="due-date"
                  data-testid="due-date-input"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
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
            </div>

            {error && (
              <p
                role="alert"
                data-testid="create-task-error"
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
                data-testid="submit-create-task"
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
                {loading ? 'Creating…' : 'Create Task'}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
