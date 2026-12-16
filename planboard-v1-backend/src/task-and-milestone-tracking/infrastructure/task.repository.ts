import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Task, TaskStatus } from '../domain/task.aggregate';

export interface ListTasksFilter {
  workspaceId: string;
  planId?: string;
  assigneeId?: string;
  milestoneId?: string;
  status?: TaskStatus;
  overdueOnly?: boolean;
  pageNumber?: number;
  pageSize?: number;
}

const MOCK_WORKSPACE_ID = 'wk000000-0000-0000-0000-000000000001';
// Valid UUID v4 — seeded as a plan the test workspace owns
const MOCK_PLAN_ID = '00000001-0000-4000-8000-000000000001';
// Valid UUID v4 for a cross-plan milestone (different plan from MOCK_PLAN_ID)
const MOCK_CROSS_PLAN_MILESTONE_ID = '00000002-0000-4000-8000-000000000002';
const MOCK_CROSS_PLAN_PLAN_ID = '00000003-0000-4000-8000-000000000003';

@Injectable()
export class TaskCrudRepositoryImpl implements OnApplicationBootstrap {
  private mockById = new Map<string, Task>();
  private mockPlanIds = new Set<string>();
  private mockMemberWorkspaces = new Map<string, string>();

  constructor(private readonly db: DatabaseService) {}

  private get pool() { return this.db.getPool(); }

  onApplicationBootstrap(): void {
    if (process.env.MOCK_INFRA !== '1') return;
    this.mockPlanIds.add(MOCK_PLAN_ID);
    // alice (WORKSPACE_ADMIN) and bob (TEAM_MEMBER) from UserRepository mock
    this.mockMemberWorkspaces.set('aa000000-0000-0000-0000-000000000001', MOCK_WORKSPACE_ID);
    this.mockMemberWorkspaces.set('bb000000-0000-0000-0000-000000000002', MOCK_WORKSPACE_ID);
  }

  async findById(taskId: string): Promise<Task | null> {
    if (!this.pool) return this.mockById.get(taskId) ?? null;
    const res = await this.pool.query(
      `SELECT task_id, workspace_id, plan_id, title, description,
              assignee_id, due_date, status, milestone_id
       FROM tasks WHERE task_id = $1`,
      [taskId],
    );
    if (!res.rows.length) return null;
    return this.rowToTask(res.rows[0]);
  }

  async findAll(filter: ListTasksFilter): Promise<Task[]> {
    if (!this.pool) {
      const now = new Date();
      let results = Array.from(this.mockById.values())
        .filter(t => t.workspaceId === filter.workspaceId);
      if (filter.planId) results = results.filter(t => t.planId === filter.planId);
      if (filter.assigneeId) results = results.filter(t => t.assigneeId === filter.assigneeId);
      if (filter.milestoneId) results = results.filter(t => t.milestoneId === filter.milestoneId);
      if (filter.status) results = results.filter(t => t.status === filter.status);
      if (filter.overdueOnly) {
        results = results.filter(
          t => t.dueDate != null && t.dueDate < now && t.status !== TaskStatus.DONE,
        );
      }
      const page = filter.pageNumber ?? 1;
      const size = filter.pageSize ?? 20;
      return results.slice((page - 1) * size, (page - 1) * size + size);
    }
    const params: unknown[] = [filter.workspaceId];
    let sql = `SELECT task_id, workspace_id, plan_id, title, description,
                      assignee_id, due_date, status, milestone_id
               FROM tasks WHERE workspace_id = $1`;
    if (filter.planId) { params.push(filter.planId); sql += ` AND plan_id = $${params.length}`; }
    if (filter.assigneeId) { params.push(filter.assigneeId); sql += ` AND assignee_id = $${params.length}`; }
    if (filter.milestoneId) { params.push(filter.milestoneId); sql += ` AND milestone_id = $${params.length}`; }
    if (filter.status) { params.push(filter.status); sql += ` AND status = $${params.length}`; }
    if (filter.overdueOnly) sql += ` AND due_date < CURRENT_DATE AND status != 'DONE'`;
    sql += ` ORDER BY task_id`;
    const page = filter.pageNumber ?? 1;
    const size = filter.pageSize ?? 20;
    params.push(size, (page - 1) * size);
    sql += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;
    const res = await this.pool.query(sql, params);
    return res.rows.map(r => this.rowToTask(r));
  }

  async save(task: Task): Promise<Task> {
    if (!this.pool) {
      this.mockById.set(task.taskId, task);
      return task;
    }
    await this.pool.query(
      `INSERT INTO tasks
         (task_id, workspace_id, plan_id, title, description, assignee_id, due_date, status, milestone_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (task_id) DO UPDATE
         SET title        = EXCLUDED.title,
             description  = EXCLUDED.description,
             assignee_id  = EXCLUDED.assignee_id,
             due_date     = EXCLUDED.due_date,
             status       = EXCLUDED.status,
             milestone_id = EXCLUDED.milestone_id`,
      [
        task.taskId,
        task.workspaceId,
        task.planId,
        task.title,
        task.description,
        task.assigneeId,
        task.dueDate,
        task.status,
        task.milestoneId,
      ],
    );
    return task;
  }

  async planExists(planId: string, workspaceId: string): Promise<boolean> {
    if (!this.pool) return this.mockPlanIds.has(planId);
    const res = await this.pool.query(
      `SELECT 1 FROM plans WHERE plan_id = $1 AND workspace_id = $2 LIMIT 1`,
      [planId, workspaceId],
    );
    return res.rows.length > 0;
  }

  async isMember(userId: string, workspaceId: string): Promise<boolean> {
    if (!this.pool) return this.mockMemberWorkspaces.get(userId) === workspaceId;
    const res = await this.pool.query(
      `SELECT 1 FROM users WHERE user_id = $1 AND workspace_id = $2 AND active = true LIMIT 1`,
      [userId, workspaceId],
    );
    return res.rows.length > 0;
  }

  async getMilestonePlanId(milestoneId: string): Promise<string | null> {
    if (!this.pool) {
      if (milestoneId === MOCK_CROSS_PLAN_MILESTONE_ID) return MOCK_CROSS_PLAN_PLAN_ID;
      return null;
    }
    const res = await this.pool.query(
      `SELECT plan_id FROM milestones WHERE milestone_id = $1 LIMIT 1`,
      [milestoneId],
    );
    if (!res.rows.length) return null;
    return res.rows[0]['plan_id'] as string;
  }

  private rowToTask(r: Record<string, unknown>): Task {
    return new Task({
      taskId: r['task_id'] as string,
      workspaceId: r['workspace_id'] as string,
      planId: r['plan_id'] as string,
      title: r['title'] as string,
      description: r['description'] as string,
      assigneeId: r['assignee_id'] as string | null,
      dueDate: r['due_date'] ? new Date(r['due_date'] as string) : null,
      status: r['status'] as TaskStatus,
      milestoneId: r['milestone_id'] as string | null,
    });
  }
}
