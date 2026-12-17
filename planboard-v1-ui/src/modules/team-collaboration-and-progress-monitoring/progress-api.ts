import { apiRequest } from '@/src/lib/api-client';

export interface PlanProgress {
  planId: string;
  planName: string;
  totalTasks: number;
  completedTasks: number;
  totalMilestones: number;
  completedMilestones: number;
}

export interface ProgressDashboard {
  plans: PlanProgress[];
  totalPlans: number;
  overallTaskCompletion: number;
  overallMilestoneCompletion: number;
}

export interface OverdueItem {
  id: string;
  type: 'TASK' | 'MILESTONE';
  title: string;
  planId: string;
  planName: string;
  dueDate: string;
  status: string;
}

export interface OverdueItemsPage {
  data: OverdueItem[];
  total: number;
  pageNumber: number;
  pageSize: number;
}

export class ProgressApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ProgressApiError';
  }
}

function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

async function progressRequest<T>(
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
        throw new ProgressApiError(parseInt(match[1], 10), err.message);
      }
    }
    throw err;
  }
}

export async function getProgressDashboard(
  token: string,
  planId?: string
): Promise<ProgressDashboard> {
  const params = planId && isValidUuid(planId) ? `?planId=${encodeURIComponent(planId)}` : '';
  return progressRequest<ProgressDashboard>(`/progress-dashboard${params}`, token);
}

export async function listOverdueItems(
  token: string,
  pageNumber: number,
  pageSize: number,
  planId?: string
): Promise<OverdueItemsPage> {
  const params = new URLSearchParams({
    pageNumber: String(pageNumber),
    pageSize: String(pageSize),
  });
  if (planId && isValidUuid(planId)) {
    params.set('planId', planId);
  }
  return progressRequest<OverdueItemsPage>(`/overdue-items?${params.toString()}`, token);
}
