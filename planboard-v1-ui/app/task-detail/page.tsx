'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import {
  getTaskById,
  updateTask,
  assignTask,
  changeTaskStatus,
  linkTaskToMilestone,
  Task,
  TaskApiError,
} from '@/src/modules/task-and-milestone-tracking/tasks-api';

function TaskDetailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const taskId = searchParams?.get('taskId') ?? '';
  const { session, signOut } = useAuth();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const [newAssigneeId, setNewAssigneeId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState('');

  const [newStatus, setNewStatus] = useState<'To Do' | 'In Progress' | 'Done'>('To Do');
  const [changingStatus, setChangingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [statusSuccess, setStatusSuccess] = useState('');

  const [milestoneId, setMilestoneId] = useState('');
  const [linkingMilestone, setLinkingMilestone] = useState(false);
  const [milestoneError, setMilestoneError] = useState('');
  const [milestoneSuccess, setMilestoneSuccess] = useState('');

  useEffect(() => {
    if (session === null) { router.replace('/sign-in'); return; }
    if (!taskId) { setError('No task ID provided.'); setLoading(false); return; }
    async function load() {
      if (!session) return;
      setLoading(true);
      setError('');
      try {
        const t = await getTaskById(taskId, session.token);
        setTask(t);
        setTitle(t.title);
        setDescription(t.description ?? '');
        setDueDate(t.dueDate ?? '');
        setNewStatus(t.status);
      } catch (err) {
        if (err instanceof TaskApiError) {
          if (err.status === 401) { router.replace('/sign-in'); return; }
          if (err.status === 403) { setError('You do not have permission to view this task.'); return; }
          if (err.status === 404) { setError('Task not found.'); return; }
        }
        setError('Failed to load task.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [session, taskId, router]);

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !task) return;
    setSaveError('');
    setSaveSuccess('');
    if (!title.trim()) { setSaveError('Title is required.'); return; }
    setSaving(true);
    try {
      const updated = await updateTask(
        task.id,
        { title: title.trim(), description: description.trim() || undefined, dueDate: dueDate || undefined },
        session.token
      );
      setTask(updated);
      setSaveSuccess('Task saved.');
    } catch (err) {
      if (err instanceof TaskApiError) {
        if (err.status === 401) { router.replace('/sign-in'); return; }
        if (err.status === 403) { setSaveError('You do not have permission to edit this task.'); return; }
        if (err.status === 404) { setSaveError('Task not found.'); return; }
        if (err.status === 400) { setSaveError('Invalid task details. Please check the form.'); return; }
      }
      setSaveError('Failed to save task.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAssign() {
    if (!session || !task) return;
    setAssignError('');
    if (!newAssigneeId.trim()) { setAssignError('Assignee ID is required.'); return; }
    setAssigning(true);
    try {
      const updated = await assignTask(task.id, newAssigneeId.trim(), session.token);
      setTask(updated);
      setNewAssigneeId('');
    } catch (err) {
      if (err instanceof TaskApiError) {
        if (err.status === 401) { router.replace('/sign-in'); return; }
        if (err.status === 400) { setAssignError('Invalid assignee.'); return; }
        if (err.status === 404) { setAssignError('Task not found.'); return; }
      }
      setAssignError('Failed to assign task.');
    } finally {
      setAssigning(false);
    }
  }

  async function handleChangeStatus() {
    if (!session || !task) return;
    setStatusError('');
    setStatusSuccess('');
    setChangingStatus(true);
    try {
      const updated = await changeTaskStatus(task.id, newStatus, session.token);
      setTask(updated);
      setStatusSuccess(`Status changed to ${updated.status}.`);
    } catch (err) {
      if (err instanceof TaskApiError) {
        if (err.status === 401) { router.replace('/sign-in'); return; }
        if (err.status === 400) { setStatusError('Invalid status value.'); return; }
        if (err.status === 404) { setStatusError('Task not found.'); return; }
      }
      setStatusError('Failed to change status.');
    } finally {
      setChangingStatus(false);
    }
  }

  async function handleLinkMilestone() {
    if (!session || !task) return;
    setMilestoneError('');
    setMilestoneSuccess('');
    if (!milestoneId.trim()) { setMilestoneError('Milestone ID is required.'); return; }
    setLinkingMilestone(true);
    try {
      const updated = await linkTaskToMilestone(task.id, milestoneId.trim(), session.token);
      setTask(updated);
      setMilestoneId('');
      setMilestoneSuccess('Milestone linked.');
    } catch (err) {
      if (err instanceof TaskApiError) {
        if (err.status === 401) { router.replace('/sign-in'); return; }
        if (err.status === 400) { setMilestoneError('Invalid milestone.'); return; }
        if (err.status === 404) { setMilestoneError('Task or milestone not found.'); return; }
        if (err.status === 409) { setMilestoneError('Milestone belongs to a different plan.'); return; }
      }
      setMilestoneError('Failed to link milestone.');
    } finally {
      setLinkingMilestone(false);
    }
  }

  if (!session) return null;

  return (
    <div data-testid="task-detail-page" style={{ display: 'flex', minHeight: '100vh' }}>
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
              style={{ color: '#1e3a5f', cursor: 'pointer', fontWeight: 500 }}
              onClick={() => router.push('/task-list')}
              role="link"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') router.push('/task-list'); }}
            >
              Tasks
            </span>
            <span>›</span>
            <span style={{ color: '#1a1c1a', fontWeight: 600 }}>Task Detail</span>
          </nav>

          {error && (
            <p
              role="alert"
              data-testid="task-detail-error"
              style={{ color: '#ba1a1a', fontSize: '13px', marginBottom: '16px', fontFamily: 'Source Sans Pro, sans-serif' }}
            >
              {error}
            </p>
          )}

          {loading && (
            <p
              data-testid="task-detail-loading"
              style={{ color: '#43474e', fontFamily: 'Source Sans Pro, sans-serif' }}
            >
              Loading task…
            </p>
          )}

          {task && !loading && (
            <>
              <h1
                style={{
                  fontFamily: 'Lato, sans-serif',
                  fontSize: '24px',
                  fontWeight: 700,
                  color: '#1a1c1a',
                  marginBottom: '24px',
                }}
              >
                {task.title}
              </h1>

              {/* Edit form */}
              <form onSubmit={handleSave} noValidate>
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
                    Edit Task
                  </h2>

                  <div style={{ marginBottom: '16px' }}>
                    <label
                      htmlFor="edit-title"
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
                      id="edit-title"
                      data-testid="edit-title-input"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      maxLength={200}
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
                      htmlFor="edit-description"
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
                      id="edit-description"
                      data-testid="edit-description-input"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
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
                      htmlFor="edit-due-date"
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
                      id="edit-due-date"
                      data-testid="edit-due-date-input"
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

                  {saveError && (
                    <p
                      role="alert"
                      data-testid="save-task-error"
                      style={{ color: '#ba1a1a', fontSize: '13px', marginBottom: '12px', fontFamily: 'Source Sans Pro, sans-serif' }}
                    >
                      {saveError}
                    </p>
                  )}
                  {saveSuccess && (
                    <p
                      role="status"
                      data-testid="save-task-success"
                      style={{ color: '#065f46', fontSize: '13px', marginBottom: '12px', fontFamily: 'Source Sans Pro, sans-serif' }}
                    >
                      {saveSuccess}
                    </p>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="submit"
                      data-testid="save-task-button"
                      disabled={saving}
                      style={{
                        padding: '10px 24px',
                        borderRadius: '4px',
                        border: 'none',
                        backgroundColor: '#1e3a5f',
                        color: '#ffffff',
                        fontSize: '14px',
                        fontWeight: 600,
                        cursor: saving ? 'not-allowed' : 'pointer',
                        opacity: saving ? 0.7 : 1,
                        fontFamily: 'Lato, sans-serif',
                      }}
                    >
                      {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </form>

              {/* Assign */}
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
                  Assignee
                </h2>
                <p style={{ fontSize: '13px', color: '#43474e', marginBottom: '12px', fontFamily: 'Source Sans Pro, sans-serif' }}>
                  Current: <strong>{task.assigneeId ?? 'Unassigned'}</strong>
                </p>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
                  <div style={{ flex: 1 }}>
                    <label
                      htmlFor="new-assignee"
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
                      New Assignee ID
                    </label>
                    <input
                      id="new-assignee"
                      data-testid="assignee-id-input"
                      type="text"
                      value={newAssigneeId}
                      onChange={(e) => setNewAssigneeId(e.target.value)}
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
                  <button
                    type="button"
                    data-testid="assign-task-button"
                    disabled={assigning}
                    onClick={handleAssign}
                    style={{
                      padding: '10px 24px',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: '#0d9488',
                      color: '#ffffff',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: assigning ? 'not-allowed' : 'pointer',
                      opacity: assigning ? 0.7 : 1,
                      fontFamily: 'Lato, sans-serif',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {assigning ? 'Assigning…' : 'Assign'}
                  </button>
                </div>
                {assignError && (
                  <p
                    role="alert"
                    data-testid="assign-error"
                    style={{ color: '#ba1a1a', fontSize: '13px', marginTop: '8px', fontFamily: 'Source Sans Pro, sans-serif' }}
                  >
                    {assignError}
                  </p>
                )}
              </div>

              {/* Status */}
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
                  Status
                </h2>
                <p style={{ fontSize: '13px', color: '#43474e', marginBottom: '12px', fontFamily: 'Source Sans Pro, sans-serif' }}>
                  Current: <strong data-testid="current-status">{task.status}</strong>
                </p>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
                  <div style={{ flex: 1 }}>
                    <label
                      htmlFor="new-status"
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
                      New Status
                    </label>
                    <select
                      id="new-status"
                      data-testid="status-select"
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as 'To Do' | 'In Progress' | 'Done')}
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
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Done">Done</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    data-testid="change-status-button"
                    disabled={changingStatus}
                    onClick={handleChangeStatus}
                    style={{
                      padding: '10px 24px',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: '#0d9488',
                      color: '#ffffff',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: changingStatus ? 'not-allowed' : 'pointer',
                      opacity: changingStatus ? 0.7 : 1,
                      fontFamily: 'Lato, sans-serif',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {changingStatus ? 'Updating…' : 'Change Status'}
                  </button>
                </div>
                {statusError && (
                  <p
                    role="alert"
                    data-testid="status-error"
                    style={{ color: '#ba1a1a', fontSize: '13px', marginTop: '8px', fontFamily: 'Source Sans Pro, sans-serif' }}
                  >
                    {statusError}
                  </p>
                )}
                {statusSuccess && (
                  <p
                    role="status"
                    data-testid="status-success"
                    style={{ color: '#065f46', fontSize: '13px', marginTop: '8px', fontFamily: 'Source Sans Pro, sans-serif' }}
                  >
                    {statusSuccess}
                  </p>
                )}
              </div>

              {/* Link Milestone */}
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
                  Milestone
                </h2>
                <p style={{ fontSize: '13px', color: '#43474e', marginBottom: '12px', fontFamily: 'Source Sans Pro, sans-serif' }}>
                  Current: <strong>{task.milestoneId ?? 'None'}</strong>
                </p>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
                  <div style={{ flex: 1 }}>
                    <label
                      htmlFor="milestone-id"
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
                      Milestone ID
                    </label>
                    <input
                      id="milestone-id"
                      data-testid="milestone-id-input"
                      type="text"
                      value={milestoneId}
                      onChange={(e) => setMilestoneId(e.target.value)}
                      placeholder="e.g., milestone-uuid"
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
                  <button
                    type="button"
                    data-testid="link-milestone-button"
                    disabled={linkingMilestone}
                    onClick={handleLinkMilestone}
                    style={{
                      padding: '10px 24px',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: '#0d9488',
                      color: '#ffffff',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: linkingMilestone ? 'not-allowed' : 'pointer',
                      opacity: linkingMilestone ? 0.7 : 1,
                      fontFamily: 'Lato, sans-serif',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {linkingMilestone ? 'Linking…' : 'Link Milestone'}
                  </button>
                </div>
                {milestoneError && (
                  <p
                    role="alert"
                    data-testid="milestone-error"
                    style={{ color: '#ba1a1a', fontSize: '13px', marginTop: '8px', fontFamily: 'Source Sans Pro, sans-serif' }}
                  >
                    {milestoneError}
                  </p>
                )}
                {milestoneSuccess && (
                  <p
                    role="status"
                    data-testid="milestone-success"
                    style={{ color: '#065f46', fontSize: '13px', marginTop: '8px', fontFamily: 'Source Sans Pro, sans-serif' }}
                  >
                    {milestoneSuccess}
                  </p>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function TaskDetailPage() {
  return (
    <Suspense fallback={<div data-testid="task-detail-page" style={{ padding: '32px' }}>Loading…</div>}>
      <TaskDetailContent />
    </Suspense>
  );
}
