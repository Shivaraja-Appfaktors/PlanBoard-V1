import { apiRequest } from '@/src/lib/api-client';

export interface Task {
  id: string;
  planId: string;
  title: string;
  description?: string;
  assigneeId?: string;
  dueDate?: string;
  status: 'To Do' | 'In Progress' | 'Done';
  milestoneId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  planId: string;
  title: string;
  description?: string;
  assigneeId?: string;
  dueDate?: string;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  dueDate?: string;
}

export interface ListTasksParams {
  planId?: string;
  assigneeId?: string;
  milestoneId?: string;
  status?: 'To Do' | 'In Progress' | 'Done';
  overdueOnly?: boolean;
  pageNumber?: number;
  pageSize?: number;
}

export class TaskApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'TaskApiError';
  }
}

function extractStatus(err: unknown): number | null {
  if (err instanceof Error) {
    const match = err.message.match(/^API error (\d+):/);
    if (match) return parseInt(match[1], 10);
  }
  return null;
}

export async function listTasks(params: ListTasksParams, token: string): Promise<Task[]> {
  const query = new URLSearchParams();
  if (params.planId) query.set('planId', params.planId);
  if (params.assigneeId) query.set('assigneeId', params.assigneeId);
  if (params.milestoneId) query.set('milestoneId', params.milestoneId);
  if (params.status) query.set('status', params.status);
  if (params.overdueOnly !== undefined) query.set('overdueOnly', String(params.overdueOnly));
  if (params.pageNumber !== undefined) query.set('pageNumber', String(params.pageNumber));
  if (params.pageSize !== undefined) query.set('pageSize', String(params.pageSize));
  const qs = query.toString();
  try {
    return await apiRequest<Task[]>(`/tasks${qs ? `?${qs}` : ''}`, token);
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new TaskApiError(status, `List tasks failed: ${status}`);
    throw err;
  }
}

export async function createTask(payload: CreateTaskPayload, token: string): Promise<Task> {
  try {
    return await apiRequest<Task>('/tasks', token, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new TaskApiError(status, `Create task failed: ${status}`);
    throw err;
  }
}

export async function getTaskById(taskId: string, token: string): Promise<Task> {
  try {
    return await apiRequest<Task>(`/tasks/${taskId}`, token);
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new TaskApiError(status, `Get task failed: ${status}`);
    throw err;
  }
}

export async function updateTask(taskId: string, payload: UpdateTaskPayload, token: string): Promise<Task> {
  try {
    return await apiRequest<Task>(`/tasks/${taskId}`, token, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new TaskApiError(status, `Update task failed: ${status}`);
    throw err;
  }
}

export async function assignTask(taskId: string, assigneeId: string, token: string): Promise<Task> {
  try {
    return await apiRequest<Task>(`/tasks/${taskId}/assignee`, token, {
      method: 'PUT',
      body: JSON.stringify({ assigneeId }),
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new TaskApiError(status, `Assign task failed: ${status}`);
    throw err;
  }
}

export async function changeTaskStatus(
  taskId: string,
  newStatus: 'To Do' | 'In Progress' | 'Done',
  token: string
): Promise<Task> {
  try {
    return await apiRequest<Task>(`/tasks/${taskId}/status`, token, {
      method: 'PUT',
      body: JSON.stringify({ status: newStatus }),
    });
  } catch (err) {
    const statusCode = extractStatus(err);
    if (statusCode) throw new TaskApiError(statusCode, `Change status failed: ${statusCode}`);
    throw err;
  }
}

export async function linkTaskToMilestone(taskId: string, milestoneId: string, token: string): Promise<Task> {
  try {
    return await apiRequest<Task>(`/tasks/${taskId}/milestone`, token, {
      method: 'PUT',
      body: JSON.stringify({ milestoneId }),
    });
  } catch (err) {
    const status = extractStatus(err);
    if (status) throw new TaskApiError(status, `Link milestone failed: ${status}`);
    throw err;
  }
}
