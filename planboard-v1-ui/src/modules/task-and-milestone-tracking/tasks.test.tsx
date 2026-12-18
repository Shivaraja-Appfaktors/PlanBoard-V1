import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => ({ get: (key: string) => (key === 'taskId' ? 'task-uuid-1' : null) }),
}));

vi.mock('@/src/modules/task-and-milestone-tracking/tasks-api', () => {
  class TaskApiError extends Error {
    constructor(public status: number, message: string) {
      super(message);
      this.name = 'TaskApiError';
    }
  }
  return {
    listTasks: vi.fn(),
    createTask: vi.fn(),
    getTaskById: vi.fn(),
    updateTask: vi.fn(),
    assignTask: vi.fn(),
    changeTaskStatus: vi.fn(),
    linkTaskToMilestone: vi.fn(),
    TaskApiError,
  };
});

vi.mock('@/src/auth/auth-context', () => ({
  useAuth: () => ({
    session: { userId: 'user-1', email: 'user@example.com', token: 'tok', role: 'TEAM_MEMBER' },
    signOut: vi.fn(),
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/src/components/NavDrawer', () => ({
  NavDrawer: () => <nav data-testid="nav-drawer" />,
}));

import TaskListPage from '@/src/app/task-list/page';
import CreateTaskPage from '@/src/app/create-task/page';
import TaskDetailPage from '@/src/app/task-detail/page';
import * as tasksApi from '@/src/modules/task-and-milestone-tracking/tasks-api';

const { TaskApiError } = tasksApi as typeof tasksApi & {
  TaskApiError: new (status: number, msg: string) => InstanceType<typeof tasksApi.TaskApiError>;
};

const mockTask = {
  id: 'task-uuid-1',
  planId: 'plan-uuid-1',
  title: 'Test Task',
  description: 'Test description',
  assigneeId: 'user-1',
  dueDate: '2027-01-01',
  status: 'To Do' as const,
  milestoneId: undefined,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('Task List — renders list', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.listTasks).mockResolvedValue([mockTask]);
  });

  it('renders the task list page with tasks', async () => {
    render(<TaskListPage />);
    expect(screen.getByTestId('task-list-page')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Test Task')).toBeInTheDocument();
    });
  });
});

describe('Task List — empty state', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.listTasks).mockResolvedValue([]);
  });

  it('shows empty state when no tasks', async () => {
    render(<TaskListPage />);
    await waitFor(() => {
      expect(screen.getByTestId('task-list-empty')).toBeInTheDocument();
    });
  });
});

describe('Task List — overdue badge', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.listTasks).mockResolvedValue([
      { ...mockTask, dueDate: '2020-01-01', status: 'In Progress' },
    ]);
  });

  it('shows overdue badge for past due tasks not Done', async () => {
    render(<TaskListPage />);
    await waitFor(() => {
      expect(screen.getByTestId('overdue-badge')).toBeInTheDocument();
    });
  });
});

describe('Create Task — renders form', () => {
  it('renders the create task page with form fields', () => {
    render(<CreateTaskPage />);
    expect(screen.getByTestId('create-task-page')).toBeInTheDocument();
    expect(screen.getByTestId('plan-id-input')).toBeInTheDocument();
    expect(screen.getByTestId('task-title-input')).toBeInTheDocument();
    expect(screen.getByTestId('submit-create-task')).toBeInTheDocument();
  });
});

describe('Create Task — success', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.createTask).mockResolvedValue({ ...mockTask, status: 'To Do' });
  });

  it('shows success message after creating a task', async () => {
    render(<CreateTaskPage />);
    await userEvent.type(screen.getByTestId('plan-id-input'), 'plan-uuid-1');
    await userEvent.type(screen.getByTestId('task-title-input'), 'New Task');
    await userEvent.click(screen.getByTestId('submit-create-task'));
    await waitFor(() => {
      expect(screen.getByTestId('create-task-success')).toBeInTheDocument();
      expect(screen.getByText(/To Do/)).toBeInTheDocument();
    });
  });
});

describe('Create Task — 400 validation error', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.createTask).mockRejectedValue(new TaskApiError(400, 'API error 400: Bad Request'));
  });

  it('shows validation error on 400 response', async () => {
    render(<CreateTaskPage />);
    await userEvent.type(screen.getByTestId('plan-id-input'), 'plan-uuid-1');
    await userEvent.type(screen.getByTestId('task-title-input'), 'Bad Task');
    await userEvent.click(screen.getByTestId('submit-create-task'));
    await waitFor(() => {
      expect(screen.getByTestId('create-task-error')).toBeInTheDocument();
      expect(screen.getByText(/invalid task details/i)).toBeInTheDocument();
    });
  });
});

describe('Create Task — 404 plan not found', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.createTask).mockRejectedValue(new TaskApiError(404, 'API error 404: Not Found'));
  });

  it('shows plan not found error on 404 response', async () => {
    render(<CreateTaskPage />);
    await userEvent.type(screen.getByTestId('plan-id-input'), 'bad-plan-id');
    await userEvent.type(screen.getByTestId('task-title-input'), 'Task');
    await userEvent.click(screen.getByTestId('submit-create-task'));
    await waitFor(() => {
      expect(screen.getByTestId('create-task-error')).toBeInTheDocument();
      expect(screen.getByText(/plan not found/i)).toBeInTheDocument();
    });
  });
});

describe('Task Detail — renders task', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.getTaskById).mockResolvedValue(mockTask);
  });

  it('renders task detail page with form fields', async () => {
    render(<TaskDetailPage />);
    expect(screen.getByTestId('task-detail-page')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('edit-title-input')).toBeInTheDocument();
      expect(screen.getByTestId('status-select')).toBeInTheDocument();
    });
  });
});

describe('Task Detail — 409 on milestone link', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.getTaskById).mockResolvedValue(mockTask);
    vi.mocked(tasksApi.linkTaskToMilestone).mockRejectedValue(
      new TaskApiError(409, 'API error 409: Milestone belongs to different plan')
    );
  });

  it('shows 409 error when milestone belongs to a different plan', async () => {
    render(<TaskDetailPage />);
    await waitFor(() => {
      expect(screen.getByTestId('milestone-id-input')).toBeInTheDocument();
    });
    await userEvent.type(screen.getByTestId('milestone-id-input'), 'milestone-other-plan');
    await userEvent.click(screen.getByTestId('link-milestone-button'));
    await waitFor(() => {
      expect(screen.getByTestId('milestone-error')).toBeInTheDocument();
      expect(screen.getByText(/different plan/i)).toBeInTheDocument();
    });
  });
});

describe('Task Detail — change status', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.getTaskById).mockResolvedValue(mockTask);
    vi.mocked(tasksApi.changeTaskStatus).mockResolvedValue({ ...mockTask, status: 'In Progress' });
  });

  it('changes status and shows success feedback', async () => {
    render(<TaskDetailPage />);
    await waitFor(() => {
      expect(screen.getByTestId('status-select')).toBeInTheDocument();
    });
    await userEvent.selectOptions(screen.getByTestId('status-select'), 'In Progress');
    await userEvent.click(screen.getByTestId('change-status-button'));
    await waitFor(() => {
      expect(screen.getByTestId('status-success')).toBeInTheDocument();
      expect(screen.getByText(/In Progress/)).toBeInTheDocument();
    });
  });
});

describe('Task Detail — assign task', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.getTaskById).mockResolvedValue(mockTask);
    vi.mocked(tasksApi.assignTask).mockResolvedValue({ ...mockTask, assigneeId: 'new-user' });
  });

  it('assigns task to a new user', async () => {
    render(<TaskDetailPage />);
    await waitFor(() => {
      expect(screen.getByTestId('assignee-id-input')).toBeInTheDocument();
    });
    await userEvent.type(screen.getByTestId('assignee-id-input'), 'new-user');
    await userEvent.click(screen.getByTestId('assign-task-button'));
    await waitFor(() => {
      expect(tasksApi.assignTask).toHaveBeenCalledWith('task-uuid-1', 'new-user', 'tok');
    });
  });
});

describe('Task Detail — 404 on load', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.getTaskById).mockRejectedValue(new TaskApiError(404, 'API error 404: Not Found'));
  });

  it('shows task not found error', async () => {
    render(<TaskDetailPage />);
    await waitFor(() => {
      expect(screen.getByTestId('task-detail-error')).toBeInTheDocument();
      expect(screen.getByText(/task not found/i)).toBeInTheDocument();
    });
  });
});
