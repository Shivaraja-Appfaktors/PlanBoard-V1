import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('next/navigation', () => {
  const router = { push: vi.fn(), replace: vi.fn() };
  const searchParams = { get: () => null };
  return {
    useRouter: () => router,
    useSearchParams: () => searchParams,
  };
});

vi.mock('@/src/auth/auth-context', () => {
  const session = { userId: 'user-1', email: 'user@example.com', token: 'test-token', role: 'TEAM_MEMBER' };
  return {
    useAuth: () => ({ session, signIn: vi.fn(), signOut: vi.fn() }),
  };
});

vi.mock('@/src/components/NavDrawer', () => ({
  NavDrawer: () => <nav data-testid="nav-drawer" />,
}));

vi.mock('@/src/modules/team-collaboration-and-progress-monitoring/progress-api', () => {
  class ProgressApiError extends Error {
    constructor(public readonly status: number, message: string) {
      super(message);
      this.name = 'ProgressApiError';
    }
  }
  return {
    getProgressDashboard: vi.fn(),
    listOverdueItems: vi.fn(),
    ProgressApiError,
  };
});

import ProgressDashboardPage from '@/src/app/progress-dashboard/page';
import * as progressApi from '@/src/modules/team-collaboration-and-progress-monitoring/progress-api';

const { getProgressDashboard, listOverdueItems, ProgressApiError } = progressApi as typeof progressApi & {
  ProgressApiError: new (status: number, msg: string) => InstanceType<typeof progressApi.ProgressApiError>;
};

const dashboardData = {
  plans: [
    {
      planId: 'plan-uuid-1',
      planName: 'Q1 Strategy',
      totalTasks: 10,
      completedTasks: 6,
      totalMilestones: 4,
      completedMilestones: 2,
    },
  ],
  totalPlans: 1,
  overallTaskCompletion: 60,
  overallMilestoneCompletion: 50,
};

const overdueData = {
  data: [
    {
      id: 'item-1',
      type: 'TASK' as const,
      title: 'Finish report',
      planId: 'plan-uuid-1',
      planName: 'Q1 Strategy',
      dueDate: '2026-11-01',
      status: 'In Progress',
    },
    {
      id: 'item-2',
      type: 'MILESTONE' as const,
      title: 'Phase 1 complete',
      planId: 'plan-uuid-1',
      planName: 'Q1 Strategy',
      dueDate: '2026-10-15',
      status: 'Open',
    },
  ],
  total: 2,
  pageNumber: 1,
  pageSize: 10,
};

describe('Progress Dashboard — renders plan, task and milestone progress', () => {
  beforeEach(() => {
    vi.mocked(getProgressDashboard).mockResolvedValue(dashboardData);
    vi.mocked(listOverdueItems).mockResolvedValue(overdueData);
  });

  it('shows overall stats and plan progress on load', async () => {
    render(<ProgressDashboardPage />);

    await waitFor(() => {
      expect(screen.getByTestId('progress-summary')).toBeInTheDocument();
    });

    expect(screen.getByTestId('stat-total-plans')).toBeInTheDocument();
    expect(screen.getByTestId('stat-task-completion')).toBeInTheDocument();
    expect(screen.getByTestId('stat-milestone-completion')).toBeInTheDocument();
    expect(screen.getByTestId('plan-progress-list')).toBeInTheDocument();
    expect(screen.getByTestId('plan-progress-plan-uuid-1')).toBeInTheDocument();
    expect(screen.getByText('Q1 Strategy')).toBeInTheDocument();
  });

  it('calls getProgressDashboard with bearer token', async () => {
    render(<ProgressDashboardPage />);
    await waitFor(() => {
      expect(getProgressDashboard).toHaveBeenCalledWith('test-token', undefined);
    });
  });
});

describe('Progress Dashboard — overdue items highlighted', () => {
  beforeEach(() => {
    vi.mocked(getProgressDashboard).mockResolvedValue(dashboardData);
    vi.mocked(listOverdueItems).mockResolvedValue(overdueData);
  });

  it('renders overdue items with highlighted styling', async () => {
    render(<ProgressDashboardPage />);

    await waitFor(() => {
      expect(screen.getByTestId('overdue-items-list')).toBeInTheDocument();
    });

    expect(screen.getByTestId('overdue-item-item-1')).toBeInTheDocument();
    expect(screen.getByTestId('overdue-item-item-2')).toBeInTheDocument();
    expect(screen.getByText('Finish report')).toBeInTheDocument();
    expect(screen.getByText('Phase 1 complete')).toBeInTheDocument();
  });

  it('calls listOverdueItems on load', async () => {
    render(<ProgressDashboardPage />);
    await waitFor(() => {
      expect(listOverdueItems).toHaveBeenCalledWith('test-token', 1, 10, undefined);
    });
  });
});

describe('Progress Dashboard — paging overdue items', () => {
  beforeEach(() => {
    vi.mocked(getProgressDashboard).mockResolvedValue(dashboardData);
    vi.mocked(listOverdueItems).mockResolvedValue({
      data: [
        {
          id: 'item-3',
          type: 'TASK' as const,
          title: 'Another task',
          planId: 'plan-uuid-1',
          planName: 'Q1 Strategy',
          dueDate: '2026-09-30',
          status: 'To Do',
        },
      ],
      total: 15,
      pageNumber: 1,
      pageSize: 10,
    });
  });

  it('shows next page button when there are multiple pages', async () => {
    render(<ProgressDashboardPage />);
    await waitFor(() => {
      expect(screen.getByTestId('overdue-pagination')).toBeInTheDocument();
    });
    expect(screen.getByTestId('overdue-next-page')).toBeInTheDocument();
  });

  it('requests next page when next button is clicked', async () => {
    render(<ProgressDashboardPage />);
    await waitFor(() => {
      expect(screen.getByTestId('overdue-pagination')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('overdue-next-page'));

    await waitFor(() => {
      expect(listOverdueItems).toHaveBeenCalledWith('test-token', 2, 10, undefined);
    });
  });
});

describe('Progress Dashboard — unknown planId shows plan-not-found', () => {
  beforeEach(() => {
    vi.mocked(getProgressDashboard).mockRejectedValue(
      new ProgressApiError(404, 'API error 404: Plan not found')
    );
    vi.mocked(listOverdueItems).mockResolvedValue({
      data: [],
      total: 0,
      pageNumber: 1,
      pageSize: 10,
    });
  });

  it('shows plan-not-found state when backend returns 404', async () => {
    render(<ProgressDashboardPage />);

    await waitFor(() => {
      expect(screen.getByTestId('plan-not-found')).toBeInTheDocument();
    });

    expect(screen.getByText(/plan not found/i)).toBeInTheDocument();
  });
});
