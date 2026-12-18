import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => ({
    get: (key: string) => {
      if (key === 'planId') return 'plan-uuid-1';
      if (key === 'targetId') return 'plan-uuid-1';
      if (key === 'targetType') return 'PLAN';
      return null;
    },
  }),
}));

vi.mock('@/src/auth/auth-context', () => ({
  useAuth: () => ({
    session: { userId: 'user-1', email: 'user@example.com', token: 'test-token' },
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock('@/src/modules/team-collaboration-and-progress-monitoring/collaboration-api', async () => {
  const actual = await vi.importActual<
    typeof import('@/src/modules/team-collaboration-and-progress-monitoring/collaboration-api')
  >('@/src/modules/team-collaboration-and-progress-monitoring/collaboration-api');
  return {
    ...actual,
    listPlanShares: vi.fn().mockResolvedValue([]),
    sharePlan: vi.fn(),
    revokePlanShare: vi.fn(),
    assignResponsibility: vi.fn(),
    listComments: vi.fn().mockResolvedValue([]),
    addComment: vi.fn(),
  };
});

import PlanSharingPage from '@/src/app/plan-sharing/page';
import DiscussionThreadPage from '@/src/app/discussion-thread/page';
import {
  sharePlan,
  addComment,
  CollaborationApiError,
} from '@/src/modules/team-collaboration-and-progress-monitoring/collaboration-api';

describe('Plan Sharing — duplicate share shows 409 conflict', () => {
  beforeEach(() => {
    vi.mocked(sharePlan).mockRejectedValue(new CollaborationApiError(409, 'API error 409: conflict'));
  });

  it('shows conflict message when sharing with an already shared member', async () => {
    render(<PlanSharingPage />);

    const memberInput = await screen.findByLabelText(/team member id/i);
    await userEvent.type(memberInput, 'member-uuid-123');

    const shareButton = screen.getByRole('button', { name: /share plan/i });
    await userEvent.click(shareButton);

    await waitFor(() => {
      expect(screen.getByTestId('conflict-error')).toBeInTheDocument();
      expect(screen.getByText(/already shared with this member/i)).toBeInTheDocument();
    });
  });
});

describe('Discussion Thread — posting without plan access shows 403', () => {
  beforeEach(() => {
    vi.mocked(addComment).mockRejectedValue(new CollaborationApiError(403, 'API error 403: forbidden'));
  });

  it('shows forbidden message when user has no plan access', async () => {
    render(<DiscussionThreadPage />);

    const textarea = await screen.findByLabelText(/comment/i);
    await userEvent.type(textarea, 'My comment text');

    const postButton = screen.getByRole('button', { name: /post comment/i });
    await userEvent.click(postButton);

    await waitFor(() => {
      expect(screen.getByTestId('forbidden-error')).toBeInTheDocument();
      expect(screen.getByText(/do not have access to this plan/i)).toBeInTheDocument();
    });
  });
});

describe('Discussion Thread — empty body is blocked client-side', () => {
  beforeEach(() => {
    vi.mocked(addComment).mockClear();
  });

  it('shows validation error and sends no request when body is empty', async () => {
    render(<DiscussionThreadPage />);

    await screen.findByLabelText(/comment/i);

    const postButton = screen.getByRole('button', { name: /post comment/i });
    await userEvent.click(postButton);

    await waitFor(() => {
      expect(screen.getByTestId('body-error')).toBeInTheDocument();
      expect(screen.getByText(/cannot be empty/i)).toBeInTheDocument();
    });

    expect(addComment).not.toHaveBeenCalled();
  });

  it('sends no request when body is only whitespace', async () => {
    render(<DiscussionThreadPage />);

    const textarea = await screen.findByLabelText(/comment/i);
    await userEvent.type(textarea, '   ');

    const postButton = screen.getByRole('button', { name: /post comment/i });
    await userEvent.click(postButton);

    await waitFor(() => {
      expect(screen.getByTestId('body-error')).toBeInTheDocument();
    });

    expect(addComment).not.toHaveBeenCalled();
  });
});
