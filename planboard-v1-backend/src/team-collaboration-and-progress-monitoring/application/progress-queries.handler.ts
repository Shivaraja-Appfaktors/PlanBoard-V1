import { Injectable, Logger, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

export interface PlanProgress {
  planId: string;
  planName: string;
  taskTotal: number;
  taskDone: number;
  milestoneTotal: number;
  milestoneDone: number;
}

export interface ProgressDashboard {
  plans: PlanProgress[];
}

export interface OverdueItem {
  type: 'task' | 'milestone';
  id: string;
  planId: string;
  title: string;
  dueDate: string;
  status: string;
}

export interface PagedOverdueItems {
  items: OverdueItem[];
  total: number;
  pageNumber: number;
  pageSize: number;
}

export const MOCK_WORKSPACE_ID = 'wk000000-0000-0000-0000-000000000001';
export const MOCK_PLAN_ID = '00000001-0000-4000-8000-000000000001';

@Injectable()
export class ProgressQueriesHandler implements OnApplicationBootstrap {
  private readonly logger = new Logger(ProgressQueriesHandler.name);

  private mockDashboard: ProgressDashboard = { plans: [] };
  private mockOverdueItems: OverdueItem[] = [];

  constructor(private readonly db: DatabaseService) {}

  private get pool() { return this.db.getPool(); }

  onApplicationBootstrap(): void {
    if (process.env.MOCK_INFRA !== '1') return;
    this.mockDashboard = {
      plans: [
        {
          planId: MOCK_PLAN_ID,
          planName: 'Test Plan',
          taskTotal: 3,
          taskDone: 1,
          milestoneTotal: 2,
          milestoneDone: 1,
        },
      ],
    };
    this.mockOverdueItems = [
      {
        type: 'task',
        id: 'ot000001-0000-4000-8000-000000000001',
        planId: MOCK_PLAN_ID,
        title: 'Overdue Task Alpha',
        dueDate: '2026-01-01',
        status: 'To Do',
      },
      {
        type: 'task',
        id: 'ot000002-0000-4000-8000-000000000002',
        planId: MOCK_PLAN_ID,
        title: 'Overdue Task Beta',
        dueDate: '2026-06-15',
        status: 'In Progress',
      },
      {
        type: 'milestone',
        id: 'om000001-0000-4000-8000-000000000001',
        planId: MOCK_PLAN_ID,
        title: 'Overdue Milestone',
        dueDate: '2026-09-01',
        status: 'Open',
      },
    ];
  }

  async getProgressDashboard(workspaceId: string, planId?: string): Promise<ProgressDashboard> {
    this.logger.log(`getProgressDashboard workspaceId=${workspaceId} planId=${planId ?? 'all'}`);

    if (!this.pool) {
      if (planId) {
        const matched = this.mockDashboard.plans.filter(p => p.planId === planId);
        if (!matched.length) throw new NotFoundException('Plan not found');
        return { plans: matched };
      }
      return this.mockDashboard;
    }

    const params: unknown[] = [workspaceId];
    let planWhere = '';
    if (planId) {
      params.push(planId);
      planWhere = ` AND p.plan_id = $${params.length}`;
    }

    const sql = `
      SELECT p.plan_id, p.name AS plan_name,
             COUNT(DISTINCT t.task_id) AS task_total,
             COUNT(DISTINCT t.task_id) FILTER (WHERE t.status = 'DONE') AS task_done,
             COUNT(DISTINCT m.milestone_id) AS milestone_total,
             COUNT(DISTINCT m.milestone_id) FILTER (WHERE m.status = 'COMPLETED') AS milestone_done
      FROM plans p
      LEFT JOIN tasks t ON t.plan_id = p.plan_id
      LEFT JOIN milestones m ON m.plan_id = p.plan_id
      WHERE p.workspace_id = $1${planWhere}
      GROUP BY p.plan_id, p.name
      ORDER BY p.name`;

    const res = await this.pool.query(sql, params);

    if (planId && !res.rows.length) throw new NotFoundException('Plan not found');

    return {
      plans: res.rows.map(r => ({
        planId: r['plan_id'] as string,
        planName: r['plan_name'] as string,
        taskTotal: parseInt(r['task_total'] as string, 10),
        taskDone: parseInt(r['task_done'] as string, 10),
        milestoneTotal: parseInt(r['milestone_total'] as string, 10),
        milestoneDone: parseInt(r['milestone_done'] as string, 10),
      })),
    };
  }

  async listOverdueItems(
    workspaceId: string,
    planId?: string,
    pageNumber = 1,
    pageSize = 20,
  ): Promise<PagedOverdueItems> {
    this.logger.log(`listOverdueItems workspaceId=${workspaceId} planId=${planId ?? 'all'}`);
    const offset = (pageNumber - 1) * pageSize;

    if (!this.pool) {
      let items = [...this.mockOverdueItems];
      if (planId) items = items.filter(i => i.planId === planId);
      const total = items.length;
      return {
        items: items.slice(offset, offset + pageSize),
        total,
        pageNumber,
        pageSize,
      };
    }

    const baseParams: unknown[] = [workspaceId];
    let planFilter = '';
    if (planId) {
      baseParams.push(planId);
      planFilter = ` AND plan_id = $2`;
    }

    const countSql = `
      SELECT (
        SELECT COUNT(*) FROM tasks t
         WHERE t.workspace_id = $1 AND t.status != 'DONE' AND t.due_date < CURRENT_DATE${planFilter}
      ) + (
        SELECT COUNT(*) FROM milestones m
         WHERE m.workspace_id = $1 AND m.status != 'COMPLETED' AND m.target_date < CURRENT_DATE${planFilter}
      ) AS total`;
    const countRes = await this.pool.query(countSql, baseParams);
    const total = parseInt((countRes.rows[0] as Record<string, string>)['total'], 10);

    const pLimit = baseParams.length + 1;
    const pOffset = baseParams.length + 2;
    const dataParams = [...baseParams, pageSize, offset];

    const dataSql = `
      SELECT * FROM (
        SELECT 'task' AS type, t.task_id AS id, t.plan_id, t.title,
               t.due_date::text AS due_date,
               CASE t.status
                 WHEN 'TO_DO' THEN 'To Do'
                 WHEN 'IN_PROGRESS' THEN 'In Progress'
                 ELSE t.status
               END AS status
          FROM tasks t
         WHERE t.workspace_id = $1 AND t.status != 'DONE' AND t.due_date < CURRENT_DATE${planFilter}
        UNION ALL
        SELECT 'milestone' AS type, m.milestone_id AS id, m.plan_id, m.name AS title,
               m.target_date::text AS due_date, 'Open' AS status
          FROM milestones m
         WHERE m.workspace_id = $1 AND m.status != 'COMPLETED' AND m.target_date < CURRENT_DATE${planFilter}
      ) combined
      ORDER BY due_date ASC
      LIMIT $${pLimit} OFFSET $${pOffset}`;

    const dataRes = await this.pool.query(dataSql, dataParams);

    return {
      items: dataRes.rows.map(r => ({
        type: r['type'] as 'task' | 'milestone',
        id: r['id'] as string,
        planId: r['plan_id'] as string,
        title: r['title'] as string,
        dueDate: r['due_date'] as string,
        status: r['status'] as string,
      })),
      total,
      pageNumber,
      pageSize,
    };
  }
}
