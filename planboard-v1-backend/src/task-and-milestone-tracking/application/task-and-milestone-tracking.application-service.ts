import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Milestone, MilestoneStatus } from '../domain/milestone.aggregate';
import { MilestoneCompletionService } from '../domain/milestone-completion.service';
import { MilestoneRepositoryImpl, TaskRepositoryImpl } from '../infrastructure/milestone.repository';

const STATUS_MAP: Record<string, MilestoneStatus> = {
  Open: MilestoneStatus.OPEN,
  Completed: MilestoneStatus.COMPLETED,
};

@Injectable()
export class TaskAndMilestoneTrackingApplicationService {
  private readonly logger = new Logger(TaskAndMilestoneTrackingApplicationService.name);

  constructor(
    private readonly milestoneRepo: MilestoneRepositoryImpl,
    private readonly taskRepo: TaskRepositoryImpl,
  ) {}

  async defineMilestone(
    workspaceId: string,
    planId: string,
    name: string,
    description: string,
    targetDate: Date,
  ) {
    this.logger.log(`defineMilestone planId=${planId} workspaceId=${workspaceId}`);
    const pool = (this.milestoneRepo as any).pool;
    if (pool) {
      const res = await pool.query(
        `SELECT 1 FROM plans WHERE plan_id = $1 AND workspace_id = $2 LIMIT 1`,
        [planId, workspaceId],
      );
      if (!res.rows.length) throw new NotFoundException('Plan not found');
    }
    const milestone = Milestone.define(workspaceId, planId, name, description, targetDate);
    await this.milestoneRepo.save(milestone);
    return milestone.toDTO(0);
  }

  async updateMilestone(
    milestoneId: string,
    name?: string,
    description?: string,
    targetDate?: Date,
  ) {
    this.logger.log(`updateMilestone milestoneId=${milestoneId}`);
    const milestone = await this.milestoneRepo.findById(milestoneId);
    if (!milestone) throw new NotFoundException('Milestone not found');
    milestone.update({ name, description, targetDate });
    await this.milestoneRepo.save(milestone);
    const progress = await this.milestoneRepo.getProgress(milestoneId);
    return milestone.toDTO(progress);
  }

  async completeMilestone(milestoneId: string) {
    this.logger.log(`completeMilestone milestoneId=${milestoneId}`);
    const completionSvc = new MilestoneCompletionService(this.taskRepo, this.milestoneRepo);
    try {
      const milestone = await completionSvc.completeMilestone(milestoneId);
      return milestone.toDTO(1);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.includes('not found')) throw new NotFoundException('Milestone not found');
      if (msg.includes('IN_PROGRESS') || msg.includes('TO_DO') || msg.includes('not Done') || msg.includes('expected DONE')) {
        throw new ConflictException('Linked tasks are not all complete');
      }
      throw err;
    }
  }

  async getMilestoneById(milestoneId: string) {
    this.logger.log(`getMilestoneById milestoneId=${milestoneId}`);
    const milestone = await this.milestoneRepo.findById(milestoneId);
    if (!milestone) throw new NotFoundException('Milestone not found');
    const progress = await this.milestoneRepo.getProgress(milestoneId);
    return milestone.toDTO(progress);
  }

  async listMilestones(
    workspaceId: string,
    planId?: string,
    status?: string,
    pageNumber = 1,
    pageSize = 20,
  ) {
    this.logger.log(`listMilestones workspaceId=${workspaceId}`);
    const domainStatus = status ? STATUS_MAP[status] : undefined;
    const milestones = await this.milestoneRepo.findByPlan(
      workspaceId,
      planId,
      domainStatus,
      pageNumber,
      pageSize,
    );
    return milestones.map(m => m.toDTO(0));
  }
}
