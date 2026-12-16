import { apiRequest } from '@/src/lib/api-client';

export interface PlanShare {
  id: string;
  planId: string;
  teamMemberId: string;
  responsibility?: string;
}

export interface Comment {
  id: string;
  targetType: 'PLAN' | 'TASK';
  targetId: string;
  planId: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export class CollaborationApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'CollaborationApiError';
  }
}

async function collaborationRequest<T>(
  path: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  try {
    return await apiRequest<T>(path, token, options as Parameters<typeof apiRequest>[2]);
  } catch (err) {
    if (err instanceof Error) {
      const match = err.message.match(/^API error (\d+):/);
      if (match) {
        throw new CollaborationApiError(parseInt(match[1], 10), err.message);
      }
    }
    throw err;
  }
}

export async function listPlanShares(planId: string, token: string): Promise<PlanShare[]> {
  return collaborationRequest<PlanShare[]>(
    `/plan-shares?planId=${encodeURIComponent(planId)}`,
    token
  );
}

export async function sharePlan(
  planId: string,
  teamMemberId: string,
  token: string,
  responsibility?: string
): Promise<PlanShare> {
  return collaborationRequest<PlanShare>('/plan-shares', token, {
    method: 'POST',
    body: JSON.stringify({ planId, teamMemberId, ...(responsibility ? { responsibility } : {}) }),
  });
}

export async function revokePlanShare(planShareId: string, token: string): Promise<void> {
  return collaborationRequest<void>(`/plan-shares/${encodeURIComponent(planShareId)}`, token, {
    method: 'DELETE',
  });
}

export async function assignResponsibility(
  planShareId: string,
  responsibility: string,
  token: string
): Promise<PlanShare> {
  return collaborationRequest<PlanShare>(
    `/plan-shares/${encodeURIComponent(planShareId)}/responsibility`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify({ responsibility }),
    }
  );
}

export async function listComments(
  targetType: string,
  targetId: string,
  token: string
): Promise<Comment[]> {
  return collaborationRequest<Comment[]>(
    `/comments?targetType=${encodeURIComponent(targetType)}&targetId=${encodeURIComponent(targetId)}`,
    token
  );
}

export async function addComment(
  targetType: string,
  targetId: string,
  planId: string,
  body: string,
  token: string
): Promise<Comment> {
  return collaborationRequest<Comment>('/comments', token, {
    method: 'POST',
    body: JSON.stringify({ targetType, targetId, planId, body }),
  });
}
