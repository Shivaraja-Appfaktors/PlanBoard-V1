import { apiRequest } from '@/src/lib/api-client';

export interface Plan {
  id: string;
  name: string;
  goals: string;
  ownerId: string;
  status: 'Active' | 'Completed' | 'Archived';
  workspaceId: string;
}

export interface ListPlansParams {
  status?: 'Active' | 'Completed' | 'Archived';
  ownerId?: string;
  sortBy?: 'name' | 'status' | 'owner';
  pageNumber?: number;
  pageSize?: number;
}

export interface PlanListResponse {
  data: Plan[];
  total: number;
  pageNumber: number;
  pageSize: number;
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

export async function listPlans(params: ListPlansParams, token: string): Promise<PlanListResponse> {
  try {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.ownerId) query.set('ownerId', params.ownerId);
    if (params.sortBy) query.set('sortBy', params.sortBy);
    if (params.pageNumber !== undefined) query.set('pageNumber', String(params.pageNumber));
    if (params.pageSize !== undefined) query.set('pageSize', String(params.pageSize));
    const qs = query.toString();
    return await apiRequest<PlanListResponse>(`/plans${qs ? `?${qs}` : ''}`, token);
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new PlanApiError(status, `List plans failed: ${status}`);
    throw err;
  }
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
