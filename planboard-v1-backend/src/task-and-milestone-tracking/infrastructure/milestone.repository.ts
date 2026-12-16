import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Milestone, MilestoneStatus } from '../domain/milestone.aggregate';
import { Task, TaskStatus } from '../domain/task.aggregate';
import {
  MilestoneRepository,
  TaskRepository,
} from '../domain/milestone-completion.service';

const MOCK_WORKSPACE_ID = 'wk000000-0000-0000-0000-000000000001';
// Pre-seeded milestone with linked in-progress task for the 409 test.
const MOCK_BLOCKER_MILESTONE_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const MOCK_BLOCKER_PLAN_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

@Injectable()
export class MilestoneRepositoryImpl implements MilestoneRepository, OnApplicationBootstrap {
  private mockById = new Map<string, Milestone>();

  constructor(private readonly db: DatabaseService) {}

  private get pool() { return this.db.getPool(); }

  onApplicationBootstrap(): void {
    if (process.env.MOCK_INFRA !== '1') return;
    const blocker = new Milestone({
      milestoneId: MOCK_BLOCKER_MILESTONE_ID,
      workspaceId: MOCK_WORKSPACE_ID,
      planId: MOCK_BLOCKER_PLAN_ID,
      name: 'Milestone With Blocking Task',
      targetDate: new Date('2026-12-31'),
    });
    this.mockById.set(blocker.milestoneId, blocker);
  }

  async findById(milestoneId: string): Promise<Milestone | null> {
    if (!this.pool) return this.mockById.get(milestoneId) ?? null;
    const res = await this.pool.query(
      `SELECT milestone_id, workspace_id, plan_id, name, description,
              target_date, status, completed_at
       FROM milestones WHERE milestone_id = $1`,
      [milestoneId],
    );
    if (!res.rows.length) return null;
    return this.rowToMilestone(res.rows[0]);
  }

  async findByPlan(
    workspaceId: string,
    planId?: string,
    status?: MilestoneStatus,
    pageNumber = 1,
    pageSize = 20,
  ): Promise<Milestone[]> {
    if (!this.pool) {
      let results = Array.from(this.mockById.values())
        .filter(m => m.workspaceId === workspaceId);
      if (planId) results = results.filter(m => m.planId === planId);
      if (status) results = results.filter(m => m.status === status);
      results.sort((a, b) => a.targetDate.getTime() - b.targetDate.getTime());
      const offset = (pageNumber - 1) * pageSize;
      return results.slice(offset, offset + pageSize);
    }
    const params: unknown[] = [workspaceId];
    let sql = `SELECT milestone_id, workspace_id, plan_id, name, description,
                      target_date, status, completed_at
               FROM milestones WHERE workspace_id = $1`;
    if (planId) { params.push(planId); sql += ` AND plan_id = $${params.length}`; }
    if (status) { params.push(status); sql += ` AND status = $${params.length}`; }
    sql += ` ORDER BY target_date ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(pageSize, (pageNumber - 1) * pageSize);
    const res = await this.pool.query(sql, params);
    return res.rows.map(r => this.rowToMilestone(r));
  }

  async save(milestone: Milestone): Promise<void> {
    if (!this.pool) { this.mockById.set(milestone.milestoneId, milestone); return; }
    await this.pool.query(
      `INSERT INTO milestones
         (milestone_id, workspace_id, plan_id, name, description, target_date, status, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (milestone_id) DO UPDATE
         SET name = EXCLUDED.name,
             description = EXCLUDED.description,
             target_date = EXCLUDED.target_date,
             status = EXCLUDED.status,
             completed_at = EXCLUDED.completed_at`,
      [
        milestone.milestoneId,
        milestone.workspaceId,
        milestone.planId,
        milestone.name,
        milestone.description,
        milestone.targetDate,
        milestone.status,
        milestone.completedAt,
      ],
    );
  }

  async getProgress(milestoneId: string): Promise<number> {
    if (!this.pool) return 0;
    const res = await this.pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'DONE') AS done_count,
         COUNT(*) AS total_count
       FROM tasks WHERE milestone_id = $1`,
      [milestoneId],
    );
    const { done_count, total_count } = res.rows[0];
    const total = parseInt(total_count, 10);
    if (total === 0) return 0;
    return parseInt(done_count, 10) / total;
  }

  private rowToMilestone(r: Record<string, unknown>): Milestone {
    return new Milestone({
      milestoneId: r['milestone_id'] as string,
      workspaceId: r['workspace_id'] as string,
      planId: r['plan_id'] as string,
      name: r['name'] as string,
      description: r['description'] as string,
      targetDate: new Date(r['target_date'] as string),
      status: r['status'] as MilestoneStatus,
      completedAt: r['completed_at'] ? new Date(r['completed_at'] as string) : null,
    });
  }
}

@Injectable()
export class TaskRepositoryImpl implements TaskRepository, OnApplicationBootstrap {
  private mockByMilestoneId = new Map<string, Task[]>();

  constructor(private readonly db: DatabaseService) {}

  private get pool() { return this.db.getPool(); }

  onApplicationBootstrap(): void {
    if (process.env.MOCK_INFRA !== '1') return;
    const blockerTask = new Task({
      taskId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      workspaceId: 'wk000000-0000-0000-0000-000000000001',
      planId: MOCK_BLOCKER_PLAN_ID,
      title: 'Blocking Task',
      status: TaskStatus.IN_PROGRESS,
      milestoneId: MOCK_BLOCKER_MILESTONE_ID,
    });
    this.mockByMilestoneId.set(MOCK_BLOCKER_MILESTONE_ID, [blockerTask]);
  }

  async findByMilestoneId(milestoneId: string): Promise<Task[]> {
    if (!this.pool) return this.mockByMilestoneId.get(milestoneId) ?? [];
    const res = await this.pool.query(
      `SELECT task_id, workspace_id, plan_id, title, description,
              assignee_id, due_date, status, milestone_id
       FROM tasks WHERE milestone_id = $1`,
      [milestoneId],
    );
    return res.rows.map(r => new Task({
      taskId: r['task_id'] as string,
      workspaceId: r['workspace_id'] as string,
      planId: r['plan_id'] as string,
      title: r['title'] as string,
      description: r['description'] as string,
      assigneeId: r['assignee_id'] as string | null,
      dueDate: r['due_date'] ? new Date(r['due_date'] as string) : null,
      status: r['status'] as TaskStatus,
      milestoneId: r['milestone_id'] as string | null,
    }));
  }

  async save(task: Task): Promise<void> {
    if (!this.pool) return;
    await this.pool.query(
      `INSERT INTO tasks
         (task_id, workspace_id, plan_id, title, description, assignee_id, due_date, status, milestone_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (task_id) DO UPDATE
         SET status = EXCLUDED.status,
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
  }
}
