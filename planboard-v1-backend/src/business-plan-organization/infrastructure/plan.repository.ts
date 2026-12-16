import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseService } from '../../database/database.service';
import { Plan } from '../domain/plan.aggregate';
import { PlanStatus } from '../domain/plan-status';

@Injectable()
export class PlanRepository {
  private readonly mockById = new Map<string, Plan>();

  constructor(private readonly db: DatabaseService) {}

  private get pool() { return this.db.getPool(); }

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
    const r = res.rows[0];
    return new Plan({
      planId: r.plan_id,
      workspaceId: r.workspace_id,
      name: r.name,
      goals: r.goals,
      ownerId: r.owner_id,
      status: r.status as PlanStatus,
    });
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
    return res.rows.map(r => new Plan({
      planId: r.plan_id,
      workspaceId: r.workspace_id,
      name: r.name,
      goals: r.goals,
      ownerId: r.owner_id,
      status: r.status as PlanStatus,
    }));
  }
}
