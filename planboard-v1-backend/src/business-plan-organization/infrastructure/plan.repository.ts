import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseService } from '../../database/database.service';
import { Plan } from '../domain/plan.aggregate';
import { PlanStatus } from '../domain/plan-status';
import { ListPlansQueryDto, SortByField } from '../interface/dto/list-plans.query.dto';

export interface PagedPlans {
  items: Plan[];
  total: number;
  pageNumber: number;
  pageSize: number;
}

@Injectable()
export class PlanRepository {
  private readonly mockById = new Map<string, Plan>();

  constructor(private readonly db: DatabaseService) {}

  private get pool() { return this.db.getPool(); }

  private rowToPlan(r: Record<string, unknown>): Plan {
    return new Plan({
      planId: r.plan_id as string,
      workspaceId: r.workspace_id as string,
      name: r.name as string,
      goals: r.goals as string,
      ownerId: r.owner_id as string,
      status: r.status as PlanStatus,
    });
  }

  async findById(planId: string): Promise<Plan | null> {
    if (!this.pool) {
      return this.mockById.get(planId) ?? null;
    }
    const res = await this.pool.query(
      `SELECT plan_id, workspace_id, name, goals, owner_id, status
       FROM plans WHERE plan_id = $1`,
      [planId],
    );
    if (!res.rows.length) return null;
    return this.rowToPlan(res.rows[0]);
  }

  async findByWorkspaceAndId(workspaceId: string, planId: string): Promise<Plan | null> {
    if (!this.pool) {
      const plan = this.mockById.get(planId) ?? null;
      if (!plan || plan.workspaceId !== workspaceId) return null;
      return plan;
    }
    const res = await this.pool.query(
      `SELECT plan_id, workspace_id, name, goals, owner_id, status
       FROM plans WHERE plan_id = $1 AND workspace_id = $2`,
      [planId, workspaceId],
    );
    if (!res.rows.length) return null;
    return this.rowToPlan(res.rows[0]);
  }

  async findFiltered(workspaceId: string, query: ListPlansQueryDto): Promise<PagedPlans> {
    const pageNumber = query.pageNumber ?? 1;
    const pageSize = query.pageSize ?? 20;

    if (!this.pool) {
      let items = Array.from(this.mockById.values())
        .filter(p => p.workspaceId === workspaceId);

      if (query.status) {
        items = items.filter(p => p.status === query.status);
      }
      if (query.ownerId) {
        items = items.filter(p => p.ownerId === query.ownerId);
      }

      const sortBy = query.sortBy ?? SortByField.NAME;
      items.sort((a, b) => {
        if (sortBy === SortByField.NAME) return a.name.localeCompare(b.name);
        if (sortBy === SortByField.STATUS) return a.status.localeCompare(b.status);
        if (sortBy === SortByField.OWNER) return a.ownerId.localeCompare(b.ownerId);
        return 0;
      });

      const total = items.length;
      const offset = (pageNumber - 1) * pageSize;
      return { items: items.slice(offset, offset + pageSize), total, pageNumber, pageSize };
    }

    const params: unknown[] = [workspaceId];
    const conditions: string[] = ['workspace_id = $1'];

    if (query.status) {
      params.push(query.status);
      conditions.push(`status = $${params.length}`);
    }
    if (query.ownerId) {
      params.push(query.ownerId);
      conditions.push(`owner_id = $${params.length}`);
    }

    const orderCol =
      query.sortBy === SortByField.STATUS ? 'status' :
      query.sortBy === SortByField.OWNER ? 'owner_id' :
      'name';

    const offset = (pageNumber - 1) * pageSize;
    params.push(pageSize);
    params.push(offset);

    const whereClause = conditions.join(' AND ');
    const dataRes = await this.pool.query(
      `SELECT plan_id, workspace_id, name, goals, owner_id, status
       FROM plans WHERE ${whereClause}
       ORDER BY ${orderCol} ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    const countParams = params.slice(0, params.length - 2);
    const countRes = await this.pool.query(
      `SELECT COUNT(*)::int AS total FROM plans WHERE ${whereClause}`,
      countParams,
    );

    const total = (countRes.rows[0] as Record<string, number>).total;
    return {
      items: dataRes.rows.map(r => this.rowToPlan(r)),
      total,
      pageNumber,
      pageSize,
    };
  }

  async save(plan: Plan): Promise<Plan> {
    if (!this.pool) {
      this.mockById.set(plan.planId, plan);
      return plan;
    }
    await this.pool.query(
      `INSERT INTO plans (plan_id, workspace_id, name, goals, owner_id, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (plan_id) DO UPDATE
         SET name = EXCLUDED.name,
             goals = EXCLUDED.goals,
             owner_id = EXCLUDED.owner_id,
             status = EXCLUDED.status`,
      [plan.planId, plan.workspaceId, plan.name, plan.goals, plan.ownerId, plan.status],
    );
    return plan;
  }

  async findByWorkspace(workspaceId: string): Promise<Plan[]> {
    if (!this.pool) {
      return Array.from(this.mockById.values())
        .filter(p => p.workspaceId === workspaceId);
    }
    const res = await this.pool.query(
      `SELECT plan_id, workspace_id, name, goals, owner_id, status
       FROM plans WHERE workspace_id = $1 ORDER BY name`,
      [workspaceId],
    );
    return res.rows.map(r => this.rowToPlan(r));
  }
}
