import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseService } from '../../database/database.service';
import { PlanShare } from '../domain/plan-share.aggregate';
import { IPlanShareLookup } from '../domain/comment-access.service';

@Injectable()
export class PlanShareRepository implements IPlanShareLookup {
  // In-memory store used when MOCK_INFRA=1 (no live PostgreSQL pool)
  private readonly mockById: Map<string, PlanShare> = new Map();
  private readonly mockIdxPlanMember: Map<string, string> = new Map(); // "planId:memberId" → planShareId

  constructor(private readonly db: DatabaseService) {}

  private get pool() { return this.db.getPool(); }

  async save(share: PlanShare): Promise<void> {
    if (!this.pool) {
      const key = `${share.planId}:${share.teamMemberId}`;
      if (this.mockIdxPlanMember.has(key) && this.mockIdxPlanMember.get(key) !== share.planShareId) {
        throw new ConflictException('Plan already shared with member');
      }
      this.mockById.set(share.planShareId, share);
      this.mockIdxPlanMember.set(key, share.planShareId);
      return;
    }
    try {
      await this.pool.query(
        `INSERT INTO plan_shares (plan_share_id, plan_id, team_member_id, responsibility)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT ON CONSTRAINT uq_plan_shares_plan_member DO NOTHING`,
        [share.planShareId, share.planId, share.teamMemberId, share.responsibility],
      );
    } catch (err: any) {
      if (err.code === '23505') throw new ConflictException('Plan already shared with member');
      throw err;
    }
  }

  async create(planId: string, teamMemberId: string, responsibility: string): Promise<PlanShare> {
    if (!this.pool) {
      const key = `${planId}:${teamMemberId}`;
      if (this.mockIdxPlanMember.has(key)) {
        throw new ConflictException('Plan already shared with member');
      }
      const share = new PlanShare({ planShareId: uuidv4(), planId, teamMemberId, responsibility });
      this.mockById.set(share.planShareId, share);
      this.mockIdxPlanMember.set(key, share.planShareId);
      return share;
    }
    const id = uuidv4();
    try {
      await this.pool.query(
        `INSERT INTO plan_shares (plan_share_id, plan_id, team_member_id, responsibility)
         VALUES ($1, $2, $3, $4)`,
        [id, planId, teamMemberId, responsibility],
      );
    } catch (err: any) {
      if (err.code === '23505') throw new ConflictException('Plan already shared with member');
      throw err;
    }
    return new PlanShare({ planShareId: id, planId, teamMemberId, responsibility });
  }

  async findById(id: string): Promise<PlanShare | null> {
    if (!this.pool) return this.mockById.get(id) ?? null;
    const res = await this.pool.query(
      `SELECT plan_share_id, plan_id, team_member_id, responsibility FROM plan_shares WHERE plan_share_id = $1`,
      [id],
    );
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return new PlanShare({
      planShareId: r.plan_share_id,
      planId: r.plan_id,
      teamMemberId: r.team_member_id,
      responsibility: r.responsibility,
    });
  }

  async findByPlanId(planId: string): Promise<PlanShare[]> {
    if (!this.pool) {
      return Array.from(this.mockById.values()).filter(s => s.planId === planId);
    }
    const res = await this.pool.query(
      `SELECT plan_share_id, plan_id, team_member_id, responsibility FROM plan_shares WHERE plan_id = $1`,
      [planId],
    );
    return res.rows.map(r => new PlanShare({
      planShareId: r.plan_share_id,
      planId: r.plan_id,
      teamMemberId: r.team_member_id,
      responsibility: r.responsibility,
    }));
  }

  async findByPlanAndMember(planId: string, teamMemberId: string): Promise<PlanShare | null> {
    if (!this.pool) {
      const id = this.mockIdxPlanMember.get(`${planId}:${teamMemberId}`);
      return id ? (this.mockById.get(id) ?? null) : null;
    }
    const res = await this.pool.query(
      `SELECT plan_share_id, plan_id, team_member_id, responsibility FROM plan_shares
       WHERE plan_id = $1 AND team_member_id = $2`,
      [planId, teamMemberId],
    );
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return new PlanShare({
      planShareId: r.plan_share_id,
      planId: r.plan_id,
      teamMemberId: r.team_member_id,
      responsibility: r.responsibility,
    });
  }

  async updateResponsibility(id: string, responsibility: string): Promise<PlanShare> {
    if (!this.pool) {
      const share = this.mockById.get(id);
      if (!share) throw new NotFoundException('Plan share not found');
      share.assignResponsibility(responsibility);
      return share;
    }
    const res = await this.pool.query(
      `UPDATE plan_shares SET responsibility = $1 WHERE plan_share_id = $2
       RETURNING plan_share_id, plan_id, team_member_id, responsibility`,
      [responsibility, id],
    );
    if (res.rows.length === 0) throw new NotFoundException('Plan share not found');
    const r = res.rows[0];
    return new PlanShare({
      planShareId: r.plan_share_id,
      planId: r.plan_id,
      teamMemberId: r.team_member_id,
      responsibility: r.responsibility,
    });
  }

  async delete(id: string): Promise<void> {
    if (!this.pool) {
      const share = this.mockById.get(id);
      if (!share) throw new NotFoundException('Plan share not found');
      this.mockIdxPlanMember.delete(`${share.planId}:${share.teamMemberId}`);
      this.mockById.delete(id);
      return;
    }
    const res = await this.pool.query(
      `DELETE FROM plan_shares WHERE plan_share_id = $1 RETURNING plan_share_id`,
      [id],
    );
    if (res.rowCount === 0) throw new NotFoundException('Plan share not found');
  }
}
