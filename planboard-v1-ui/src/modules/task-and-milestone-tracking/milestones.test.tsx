import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('next/navigation', () => {
  const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
  const searchParams = { get: (key: string) => (key === 'milestoneId' ? 'milestone-uuid-1' : null) };
  return {
    useRouter: () => router,
    useSearchParams: () => searchParams,
  };
});

vi.mock('@/src/modules/task-and-milestone-tracking/milestones-api', () => {
  class MilestoneApiError extends Error {
    constructor(public status: number, message: string) {
      super(message);
      this.name = 'MilestoneApiError';
    }
  }
  return {
    listMilestones: vi.fn(),
    createMilestone: vi.fn(),
    getMilestoneById: vi.fn(),
    updateMilestone: vi.fn(),
    completeMilestone: vi.fn(),
    MilestoneApiError,
  };
});

vi.mock('@/src/auth/auth-context', () => {
  const session = { userId: 'user-1', email: 'user@example.com', token: 'tok', role: 'TEAM_MEMBER' };
  const signOut = vi.fn();
  return {
    useAuth: () => ({ session, signOut }),
    AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

vi.mock('@/src/components/NavDrawer', () => ({
  NavDrawer: () => <nav data-testid="nav-drawer" />,
}));

import { afterEach } from 'vitest';
import MilestoneTimelinePage from '@/src/app/milestone-timeline/page';
import DefineMilestonePage from '@/src/app/define-milestone/page';
import MilestoneDetailPage from '@/src/app/milestone-detail/page';
import * as milestonesApi from '@/src/modules/task-and-milestone-tracking/milestones-api';

const { MilestoneApiError } = milestonesApi as typeof milestonesApi & {
  MilestoneApiError: new (status: number, msg: string) => InstanceType<typeof milestonesApi.MilestoneApiError>;
};

const mockMilestone = {
  id: 'milestone-uuid-1',
  planId: 'plan-uuid-1',
  name: 'Q1 Launch',
  description: 'Launch v1',
  targetDate: '2026-03-31T00:00:00.000Z',
  status: 'Open' as const,
  progress: 60,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('Milestone Timeline — renders list', () => {
  it('renders milestone timeline page with milestones', async () => {
    vi.mocked(milestonesApi.listMilestones).mockResolvedValue([mockMilestone]);
    render(<MilestoneTimelinePage />);
    expect(screen.getByTestId('milestone-timeline-page')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('milestone-row')).toBeInTheDocument();
      expect(screen.getByText('Q1 Launch')).toBeInTheDocument();
    });
  });
});

describe('Milestone Timeline — empty state', () => {
  it('shows empty state when no milestones', async () => {
    vi.mocked(milestonesApi.listMilestones).mockResolvedValue([]);
    render(<MilestoneTimelinePage />);
    await waitFor(() => {
      expect(screen.getByTestId('milestone-timeline-empty')).toBeInTheDocument();
    });
  });
});

describe('Milestone Timeline — progress display', () => {
  it('displays progress percentage for each milestone', async () => {
    vi.mocked(milestonesApi.listMilestones).mockResolvedValue([mockMilestone]);
    render(<MilestoneTimelinePage />);
    await waitFor(() => {
      expect(screen.getByText('60%')).toBeInTheDocument();
    });
  });
});

describe('Define Milestone — renders form', () => {
  it('renders define milestone form with required fields', () => {
    render(<DefineMilestonePage />);
    expect(screen.getByTestId('define-milestone-page')).toBeInTheDocument();
    expect(screen.getByTestId('milestone-name-input')).toBeInTheDocument();
    expect(screen.getByTestId('milestone-target-date-input')).toBeInTheDocument();
    expect(screen.getByTestId('submit-define-milestone')).toBeInTheDocument();
  });
});

describe('Define Milestone — blocked without name', () => {
  it('blocks submission and shows validation error when name is empty', async () => {
    render(<DefineMilestonePage />);
    await userEvent.type(screen.getByTestId('milestone-target-date-input'), '2026-06-30');
    await userEvent.click(screen.getByTestId('submit-define-milestone'));
    await waitFor(() => {
      expect(screen.getByTestId('milestone-name-error')).toBeInTheDocument();
      expect(screen.getByText(/milestone name is required/i)).toBeInTheDocument();
    });
    expect(milestonesApi.createMilestone).not.toHaveBeenCalled();
  });
});

describe('Define Milestone — blocked without targetDate', () => {
  it('blocks submission and shows validation error when targetDate is empty', async () => {
    render(<DefineMilestonePage />);
    await userEvent.type(screen.getByTestId('milestone-name-input'), 'My Milestone');
    await userEvent.click(screen.getByTestId('submit-define-milestone'));
    await waitFor(() => {
      expect(screen.getByTestId('milestone-target-date-error')).toBeInTheDocument();
      expect(screen.getByText(/target date is required/i)).toBeInTheDocument();
    });
    expect(milestonesApi.createMilestone).not.toHaveBeenCalled();
  });
});

describe('Define Milestone — success', () => {
  it('shows success message after creating a milestone', async () => {
    vi.mocked(milestonesApi.createMilestone).mockResolvedValue({ ...mockMilestone, id: 'new-id' });
    render(<DefineMilestonePage />);
    await userEvent.type(screen.getByTestId('milestone-name-input'), 'New Milestone');
    await userEvent.type(screen.getByTestId('milestone-target-date-input'), '2026-06-30');
    await userEvent.click(screen.getByTestId('submit-define-milestone'));
    await waitFor(() => {
      expect(screen.getByTestId('define-milestone-success')).toBeInTheDocument();
    });
  });
});

describe('Milestone Detail — renders milestone with progress', () => {
  it('renders milestone detail with progress percentage', async () => {
    vi.mocked(milestonesApi.getMilestoneById).mockResolvedValue(mockMilestone);
    render(<MilestoneDetailPage />);
    expect(screen.getByTestId('milestone-detail-page')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('milestone-progress')).toBeInTheDocument();
      expect(screen.getByText('60%')).toBeInTheDocument();
    });
  });
});

describe('Milestone Detail — 409 on completion', () => {
  it('shows 409 error when completing with unfinished tasks', async () => {
    vi.mocked(milestonesApi.getMilestoneById).mockResolvedValue(mockMilestone);
    vi.mocked(milestonesApi.completeMilestone).mockRejectedValue(
      new MilestoneApiError(409, 'API error 409: Linked tasks are not all complete')
    );
    render(<MilestoneDetailPage />);
    await waitFor(() => {
      expect(screen.getByTestId('complete-milestone-btn')).toBeInTheDocument();
    });
    await userEvent.click(screen.getByTestId('complete-milestone-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('complete-milestone-error')).toBeInTheDocument();
      expect(screen.getByText(/linked tasks are not all complete/i)).toBeInTheDocument();
    });
  });
});

describe('Milestone Detail — 404 on load', () => {
  it('shows milestone not found error', async () => {
    vi.mocked(milestonesApi.getMilestoneById).mockRejectedValue(
      new MilestoneApiError(404, 'API error 404: Not Found')
    );
    render(<MilestoneDetailPage />);
    await waitFor(() => {
      expect(screen.getByTestId('milestone-detail-error')).toBeInTheDocument();
      expect(screen.getByText(/milestone not found/i)).toBeInTheDocument();
    });
  });
});
