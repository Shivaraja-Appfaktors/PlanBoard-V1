'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/src/auth/auth-context';
import { NavDrawer } from '@/src/components/NavDrawer';
import { listTasks, Task, TaskApiError } from '@/src/modules/task-and-milestone-tracking/tasks-api';

function isOverdue(task: Task): boolean {
  if (!task.dueDate || task.status === 'Done') return false;
  return new Date(task.dueDate) < new Date();
}

export default function TaskListPage() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (session === null) {
      router.replace('/sign-in');
      return;
    }
    async function load() {
      if (!session) return;
      setLoading(true);
      try {
        const data = await listTasks({}, session.token);
        setTasks(data);
      } catch (err) {
        if (err instanceof TaskApiError) {
          if (err.status === 401) { router.replace('/sign-in'); return; }
          if (err.status === 403) { setError('You do not have permission to view tasks.'); return; }
        }
        setError('Failed to load tasks.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [session, router]);

  async function handleSignOut() {
    await signOut();
    router.push('/sign-in');
  }

  if (!session) return null;

  return (
    <div data-testid="task-list-page" style={{ display: 'flex', minHeight: '100vh' }}>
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

        <main style={{ flex: 1, padding: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h1 style={{ fontFamily: 'Lato, sans-serif', fontSize: '24px', fontWeight: 700, color: '#1a1c1a' }}>
              Task List
            </h1>
            <button
              data-testid="create-task-btn"
              onClick={() => router.push('/create-task')}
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
              New Task
            </button>
          </div>

          {error && (
            <p
              role="alert"
              data-testid="task-list-error"
              style={{ color: '#ba1a1a', fontSize: '13px', marginBottom: '16px', fontFamily: 'Source Sans Pro, sans-serif' }}
            >
              {error}
            </p>
          )}

          {loading ? (
            <p data-testid="task-list-loading" style={{ color: '#43474e', fontFamily: 'Source Sans Pro, sans-serif' }}>
              Loading tasks…
            </p>
          ) : tasks.length === 0 ? (
            <div
              data-testid="task-list-empty"
              style={{
                textAlign: 'center',
                padding: '48px',
                color: '#43474e',
                fontFamily: 'Source Sans Pro, sans-serif',
                backgroundColor: '#ffffff',
                borderRadius: '4px',
                border: '1px solid rgba(196,198,207,0.3)',
              }}
            >
              <p style={{ fontSize: '16px' }}>No tasks found.</p>
              <button
                onClick={() => router.push('/create-task')}
                style={{
                  marginTop: '16px',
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
                Create your first task
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', borderRadius: '4px', border: '1px solid rgba(196,198,207,0.3)' }}>
              <table
                style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Source Sans Pro, sans-serif' }}
              >
                <thead style={{ backgroundColor: '#1e3a5f' }}>
                  <tr>
                    {['Title', 'Status', 'Assignee', 'Due Date'].map((col) => (
                      <th
                        key={col}
                        scope="col"
                        style={{
                          padding: '12px 16px',
                          color: '#ffffff',
                          fontWeight: 700,
                          textAlign: 'left',
                          fontSize: '13px',
                        }}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task, idx) => (
                    <tr
                      key={task.id}
                      data-testid="task-row"
                      onClick={() => router.push(`/task-detail?taskId=${encodeURIComponent(task.id)}`)}
                      style={{
                        backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8f7f4',
                        borderBottom: '1px solid rgba(196,198,207,0.2)',
                        cursor: 'pointer',
                      }}
                    >
                      <td style={{ padding: '12px 16px', color: '#1a1c1a', fontSize: '14px' }}>
                        {task.title}
                        {isOverdue(task) && (
                          <span
                            data-testid="overdue-badge"
                            style={{
                              marginLeft: '8px',
                              fontSize: '11px',
                              backgroundColor: '#fee2e2',
                              color: '#dc2626',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontWeight: 600,
                            }}
                          >
                            Overdue
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: 600,
                            backgroundColor:
                              task.status === 'Done'
                                ? '#d1fae5'
                                : task.status === 'In Progress'
                                ? '#fef3c7'
                                : '#f3f4f6',
                            color:
                              task.status === 'Done'
                                ? '#065f46'
                                : task.status === 'In Progress'
                                ? '#92400e'
                                : '#374151',
                          }}
                        >
                          {task.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#43474e', fontSize: '14px' }}>
                        {task.assigneeId ?? '—'}
                      </td>
                      <td
                        style={{
                          padding: '12px 16px',
                          color: '#43474e',
                          fontSize: '13px',
                          fontFamily: 'IBM Plex Mono, monospace',
                        }}
                      >
                        {task.dueDate ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
