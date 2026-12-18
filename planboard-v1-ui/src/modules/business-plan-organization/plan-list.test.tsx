import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import React from 'react';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => ({ get: (key: string) => (key === 'id' ? 'plan-uuid-1' : null) }),
}));

vi.mock('@/src/modules/business-plan-organization/api', () => {
  class PlanApiError extends Error {
    constructor(public status: number, message: string) {
      super(message);
      this.name = 'PlanApiError';
    }
  }
  return {
    listPlans: vi.fn(),
    getPlanById: vi.fn(),
    createPlan: vi.fn(),
    updatePlan: vi.fn(),
    archivePlan: vi.fn(),
    PlanApiError,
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

import PlanListPage from '@/src/app/plan-list/page';
import PlanDetailPage from '@/src/app/plan-detail/page';
import * as planApi from '@/src/modules/business-plan-organization/api';

const mockPlan = {
  id: 'plan-uuid-1',
  name: 'Test Plan Alpha',
  goals: 'Achieve strategic goals for Q3',
  ownerId: 'owner-uuid-1',
  status: 'Active' as const,
  workspaceId: 'ws-1',
};

const mockPlanResponse = {
  data: [mockPlan],
  total: 1,
  pageNumber: 1,
  pageSize: 10,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Plan List — renders list', () => {
  it('renders the plan list page and displays plans from API', async () => {
    vi.mocked(planApi.listPlans).mockResolvedValue(mockPlanResponse);

    render(<PlanListPage />);

    expect(screen.getByTestId('plan-list-page')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('plan-grid')).toBeInTheDocument();
    });

    expect(screen.getByTestId(`plan-card-${mockPlan.id}`)).toBeInTheDocument();
    expect(screen.getByText('Test Plan Alpha')).toBeInTheDocument();
  });
});

describe('Plan List — status filter', () => {
  it('calls GET /plans with status=Active when Active filter is selected', async () => {
    vi.mocked(planApi.listPlans).mockResolvedValue({
      data: [mockPlan],
      total: 1,
      pageNumber: 1,
      pageSize: 10,
    });

    render(<PlanListPage />);

    await waitFor(() => {
      expect(planApi.listPlans).toHaveBeenCalledTimes(1);
    });

    const activeBtn = screen.getByTestId('status-filter-active');
    fireEvent.click(activeBtn);

    await waitFor(() => {
      expect(planApi.listPlans).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'Active' }),
        'tok'
      );
    });
  });

  it('shows error state when API returns 400 for invalid filter', async () => {
    const { PlanApiError } = planApi as typeof planApi & {
      PlanApiError: new (status: number, msg: string) => InstanceType<typeof planApi.PlanApiError>;
    };
    vi.mocked(planApi.listPlans).mockRejectedValue(new PlanApiError(400, 'Invalid filter'));

    render(<PlanListPage />);

    await waitFor(() => {
      expect(screen.getByTestId('error-message')).toBeInTheDocument();
    });

    expect(screen.getByTestId('error-message')).toHaveTextContent('Invalid filter parameters');
  });
});

describe('Plan Detail — renders plan', () => {
  it('renders plan details when API returns a valid plan', async () => {
    vi.mocked(planApi.getPlanById).mockResolvedValue(mockPlan);

    render(<PlanDetailPage />);

    await waitFor(() => {
      expect(screen.getByTestId('plan-name')).toBeInTheDocument();
    });

    expect(screen.getByTestId('plan-name')).toHaveTextContent('Test Plan Alpha');
    expect(screen.getByTestId('plan-status')).toHaveTextContent('Active');
    expect(screen.getByTestId('plan-owner')).toHaveTextContent('owner-uuid-1');
  });
});

describe('Plan Detail — 404 not-found state', () => {
  it('shows not-found state when plan does not exist', async () => {
    const { PlanApiError } = planApi as typeof planApi & {
      PlanApiError: new (status: number, msg: string) => InstanceType<typeof planApi.PlanApiError>;
    };
    vi.mocked(planApi.getPlanById).mockRejectedValue(new PlanApiError(404, 'Not found'));

    render(<PlanDetailPage />);

    await waitFor(() => {
      expect(screen.getByTestId('not-found-state')).toBeInTheDocument();
    });

    expect(screen.getByTestId('not-found-state')).toHaveTextContent('Plan Not Found');
  });
});
