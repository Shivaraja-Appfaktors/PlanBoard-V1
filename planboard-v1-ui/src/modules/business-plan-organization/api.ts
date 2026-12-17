import { apiRequest } from '@/src/lib/api-client';

export interface Plan {
  id: string;
  name: string;
  goals: string;
  ownerId: string;
  status: 'Active' | 'Completed' | 'Archived';
  workspaceId: string;
}

export interface CreatePlanPayload {
  name: string;
  goals: string;
  ownerId: string;
}

export interface UpdatePlanPayload {
  name?: string;
  goals?: string;
  ownerId?: string;
  status?: 'Active' | 'Completed';
}

export class PlanApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'PlanApiError';
  }
}

function extractStatus(err: unknown): number | null {
  if (err instanceof Error) {
    const match = err.message.match(/^API error (\d+):/);
    if (match) return parseInt(match[1], 10);
  }
  return null;
}

export async function createPlan(payload: CreatePlanPayload, token: string): Promise<Plan> {
  try {
    return await apiRequest<Plan>('/plans', token, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new PlanApiError(status, `Create plan failed: ${status}`);
    throw err;
  }
}

export async function getPlanById(planId: string, token: string): Promise<Plan> {
  try {
    return await apiRequest<Plan>(`/plans/${planId}`, token);
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new PlanApiError(status, `Get plan failed: ${status}`);
    throw err;
  }
}

export async function updatePlan(planId: string, payload: UpdatePlanPayload, token: string): Promise<Plan> {
  try {
    return await apiRequest<Plan>(`/plans/${planId}`, token, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new PlanApiError(status, `Update plan failed: ${status}`);
    throw err;
  }
}

export async function archivePlan(planId: string, token: string): Promise<Plan> {
  try {
    return await apiRequest<Plan>(`/plans/${planId}/archive`, token, {
      method: 'POST',
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new PlanApiError(status, `Archive plan failed: ${status}`);
    throw err;
  }
}
