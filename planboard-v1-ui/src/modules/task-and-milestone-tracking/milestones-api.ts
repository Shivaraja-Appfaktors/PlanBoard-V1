import { apiRequest } from '@/src/lib/api-client';

export interface Milestone {
  id: string;
  planId: string;
  name: string;
  description?: string;
  targetDate: string;
  status: 'Open' | 'Completed';
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMilestonePayload {
  planId?: string;
  name: string;
  description?: string;
  targetDate: string;
}

export interface UpdateMilestonePayload {
  name?: string;
  description?: string;
  targetDate?: string;
}

export interface ListMilestonesParams {
  planId?: string;
  status?: 'Open' | 'Completed';
  pageNumber?: number;
  pageSize?: number;
}

export class MilestoneApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'MilestoneApiError';
  }
}

function extractStatus(err: unknown): number | null {
  if (err instanceof Error) {
    const match = err.message.match(/^API error (\d+):/);
    if (match) return parseInt(match[1], 10);
  }
  return null;
}

export async function listMilestones(params: ListMilestonesParams, token: string): Promise<Milestone[]> {
  const query = new URLSearchParams();
  if (params.planId) query.set('planId', params.planId);
  if (params.status) query.set('status', params.status);
  if (params.pageNumber !== undefined) query.set('pageNumber', String(params.pageNumber));
  if (params.pageSize !== undefined) query.set('pageSize', String(params.pageSize));
  const qs = query.toString();
  try {
    return await apiRequest<Milestone[]>(`/milestones${qs ? `?${qs}` : ''}`, token);
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new MilestoneApiError(status, `List milestones failed: ${status}`);
    throw err;
  }
}

export async function createMilestone(payload: CreateMilestonePayload, token: string): Promise<Milestone> {
  try {
    return await apiRequest<Milestone>('/milestones', token, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new MilestoneApiError(status, `Create milestone failed: ${status}`);
    throw err;
  }
}

export async function getMilestoneById(milestoneId: string, token: string): Promise<Milestone> {
  try {
    return await apiRequest<Milestone>(`/milestones/${milestoneId}`, token);
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new MilestoneApiError(status, `Get milestone failed: ${status}`);
    throw err;
  }
}

export async function updateMilestone(
  milestoneId: string,
  payload: UpdateMilestonePayload,
  token: string
): Promise<Milestone> {
  try {
    return await apiRequest<Milestone>(`/milestones/${milestoneId}`, token, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new MilestoneApiError(status, `Update milestone failed: ${status}`);
    throw err;
  }
}

export async function completeMilestone(milestoneId: string, token: string): Promise<Milestone> {
  try {
    return await apiRequest<Milestone>(`/milestones/${milestoneId}/completion`, token, {
      method: 'POST',
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new MilestoneApiError(status, `Complete milestone failed: ${status}`);
    throw err;
  }
}
