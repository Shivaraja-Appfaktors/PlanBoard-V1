import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Plan, PlanAlreadyArchivedError, PlanArchivedError } from '../domain/plan.aggregate';
import { PlanStatus } from '../domain/plan-status';
import { PlanRepository } from '../infrastructure/plan.repository';

@Injectable()
export class BusinessPlanOrganizationApplicationService {
  private readonly logger = new Logger(BusinessPlanOrganizationApplicationService.name);

  constructor(private readonly planRepo: PlanRepository) {}

  async createPlan(workspaceId: string, name: string, goals: string, ownerId: string) {
    this.logger.log(`createPlan workspaceId=${workspaceId} ownerId=${ownerId}`);
    const plan = Plan.create(workspaceId, name, goals, ownerId);
    await this.planRepo.save(plan);
    return plan.toDTO();
  }

  async updatePlan(
    planId: string,
    name?: string,
    goals?: string,
    ownerId?: string,
    status?: PlanStatus,
  ) {
    this.logger.log(`updatePlan planId=${planId}`);
    const plan = await this.planRepo.findById(planId);
    if (!plan) throw new NotFoundException('Plan not found');
    try {
      plan.update(name, goals, ownerId, status);
    } catch (err) {
      if (err instanceof PlanArchivedError) throw new ConflictException('Plan is archived');
      throw err;
    }
    await this.planRepo.save(plan);
    return plan.toDTO();
  }

  async archivePlan(planId: string) {
    this.logger.log(`archivePlan planId=${planId}`);
    const plan = await this.planRepo.findById(planId);
    if (!plan) throw new NotFoundException('Plan not found');
    try {
      plan.archive();
    } catch (err) {
      if (err instanceof PlanAlreadyArchivedError) throw new ConflictException('Plan already archived');
      throw err;
    }
    await this.planRepo.save(plan);
    return plan.toDTO();
  }

  async listPlans(workspaceId: string) {
    const plans = await this.planRepo.findByWorkspace(workspaceId);
    return plans.map(p => p.toDTO());
  }
}
