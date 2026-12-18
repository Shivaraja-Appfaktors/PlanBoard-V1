import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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
    createPlan: vi.fn(),
    getPlanById: vi.fn(),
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

import CreatePlanPage from '@/src/app/create-plan/page';
import EditPlanPage from '@/src/app/edit-plan/page';
import * as planApi from '@/src/modules/business-plan-organization/api';

const { PlanApiError } = planApi as typeof planApi & {
  PlanApiError: new (status: number, msg: string) => InstanceType<typeof planApi.PlanApiError>;
};

const mockPlan = {
  id: 'plan-uuid-1',
  name: 'Test Plan',
  goals: 'Achieve goals',
  ownerId: 'owner-uuid-1',
  status: 'Active' as const,
  workspaceId: 'ws-1',
};

describe('Create Plan — renders form', () => {
  it('renders the create plan page with form fields', () => {
    render(<CreatePlanPage />);
    expect(screen.getByTestId('create-plan-page')).toBeInTheDocument();
    expect(screen.getByTestId('plan-name-input')).toBeInTheDocument();
    expect(screen.getByTestId('owner-id-input')).toBeInTheDocument();
    expect(screen.getByTestId('plan-goals-input')).toBeInTheDocument();
    expect(screen.getByTestId('submit-create-plan')).toBeInTheDocument();
  });
});

describe('Create Plan — 400 validation error', () => {
  beforeEach(() => {
    vi.mocked(planApi.createPlan).mockRejectedValue(new PlanApiError(400, 'API error 400: Bad Request'));
  });

  it('shows validation error on 400 response', async () => {
    render(<CreatePlanPage />);

    await userEvent.type(screen.getByTestId('plan-name-input'), 'My Plan');
    await userEvent.type(screen.getByTestId('owner-id-input'), 'owner-uuid');
    await userEvent.click(screen.getByTestId('submit-create-plan'));

    await waitFor(() => {
      expect(screen.getByTestId('create-plan-error')).toBeInTheDocument();
      expect(screen.getByText(/invalid plan details/i)).toBeInTheDocument();
    });
  });
});

describe('Create Plan — success shows Active status', () => {
  beforeEach(() => {
    vi.mocked(planApi.createPlan).mockResolvedValue({
      ...mockPlan,
      status: 'Active',
    });
  });

  it('shows the created plan with Active status on success', async () => {
    render(<CreatePlanPage />);

    await userEvent.type(screen.getByTestId('plan-name-input'), 'Test Plan');
    await userEvent.type(screen.getByTestId('owner-id-input'), 'owner-uuid');
    await userEvent.click(screen.getByTestId('submit-create-plan'));

    await waitFor(() => {
      expect(screen.getByTestId('create-plan-success')).toBeInTheDocument();
      expect(screen.getByText(/active/i)).toBeInTheDocument();
    });
  });
});

describe('Edit Plan — 409 on save of archived plan', () => {
  beforeEach(() => {
    vi.mocked(planApi.getPlanById).mockResolvedValue(mockPlan);
    vi.mocked(planApi.updatePlan).mockRejectedValue(new PlanApiError(409, 'API error 409: Plan is archived'));
  });

  it('surfaces 409 response when saving an archived plan', async () => {
    render(<EditPlanPage />);

    await waitFor(() => {
      expect(screen.getByTestId('save-plan-button')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId('save-plan-button'));

    await waitFor(() => {
      expect(screen.getByTestId('edit-plan-error')).toBeInTheDocument();
      expect(screen.getByText(/archived and cannot be edited/i)).toBeInTheDocument();
    });
  });
});

describe('Edit Plan — archived plan is read-only', () => {
  beforeEach(() => {
    vi.mocked(planApi.getPlanById).mockResolvedValue({ ...mockPlan, status: 'Archived' });
  });

  it('shows read-only state for an archived plan', async () => {
    render(<EditPlanPage />);

    await waitFor(() => {
      expect(screen.getByTestId('archived-badge')).toBeInTheDocument();
    });

    expect(screen.getByTestId('edit-plan-name-input')).toBeDisabled();
    expect(screen.queryByTestId('save-plan-button')).not.toBeInTheDocument();
  });
});

describe('Edit Plan — 409 on archive already archived plan', () => {
  beforeEach(() => {
    vi.mocked(planApi.getPlanById).mockResolvedValue(mockPlan);
    vi.mocked(planApi.archivePlan).mockRejectedValue(new PlanApiError(409, 'API error 409: Plan already archived'));
  });

  it('surfaces 409 when archiving an already archived plan', async () => {
    render(<EditPlanPage />);

    await waitFor(() => {
      expect(screen.getByTestId('archive-plan-button')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId('archive-plan-button'));

    await waitFor(() => {
      expect(screen.getByTestId('archive-error')).toBeInTheDocument();
      expect(screen.getByText(/already archived/i)).toBeInTheDocument();
    });
  });
});
