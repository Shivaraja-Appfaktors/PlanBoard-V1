import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Milestone, MilestoneStatus } from '../domain/milestone.aggregate';
import { MilestoneCompletionService } from '../domain/milestone-completion.service';
import { MilestoneRepositoryImpl, TaskRepositoryImpl } from '../infrastructure/milestone.repository';
import { TaskCrudRepositoryImpl, ListTasksFilter } from '../infrastructure/task.repository';
import { Task, TaskStatus, TASK_STATUS_FROM_LABEL } from '../domain/task.aggregate';

const MILESTONE_STATUS_MAP: Record<string, MilestoneStatus> = {
  Open: MilestoneStatus.OPEN,
  Completed: MilestoneStatus.COMPLETED,
};

@Injectable()
export class TaskAndMilestoneTrackingApplicationService {
  private readonly logger = new Logger(TaskAndMilestoneTrackingApplicationService.name);

  constructor(
    private readonly milestoneRepo: MilestoneRepositoryImpl,
    private readonly taskRepo: TaskRepositoryImpl,
    private readonly taskCrudRepo: TaskCrudRepositoryImpl,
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
    const domainStatus = status ? MILESTONE_STATUS_MAP[status] : undefined;
    const milestones = await this.milestoneRepo.findByPlan(
      workspaceId,
      planId,
      domainStatus,
      pageNumber,
      pageSize,
    );
    return milestones.map(m => m.toDTO(0));
  }

  // ── Task commands and queries ────────────────────────────────────────────────

  async createTask(
    workspaceId: string,
    planId: string,
    title: string,
    description?: string,
    assigneeId?: string,
    dueDate?: Date,
  ) {
    this.logger.log(`createTask planId=${planId} workspaceId=${workspaceId}`);
    const planOk = await this.taskCrudRepo.planExists(planId, workspaceId);
    if (!planOk) throw new NotFoundException('Plan not found');
    if (assigneeId) {
      const memberOk = await this.taskCrudRepo.isMember(assigneeId, workspaceId);
      if (!memberOk) throw new BadRequestException('Assignee is not a member of this workspace');
    }
    const task = Task.create(workspaceId, planId, title, description, assigneeId, dueDate);
    await this.taskCrudRepo.save(task);
    return task.toDTO();
  }

  async getTaskById(taskId: string) {
    this.logger.log(`getTaskById taskId=${taskId}`);
    const task = await this.taskCrudRepo.findById(taskId);
    if (!task) throw new NotFoundException('Task not found');
    return task.toDTO();
  }

  async listTasks(
    workspaceId: string,
    planId?: string,
    assigneeId?: string,
    milestoneId?: string,
    status?: string,
    overdueOnly?: boolean,
    pageNumber?: number,
    pageSize?: number,
  ) {
    this.logger.log(`listTasks workspaceId=${workspaceId}`);
    const domainStatus = status ? TASK_STATUS_FROM_LABEL[status] : undefined;
    const filter: ListTasksFilter = {
      workspaceId,
      planId,
      assigneeId,
      milestoneId,
      status: domainStatus,
      overdueOnly,
      pageNumber,
      pageSize,
    };
    const tasks = await this.taskCrudRepo.findAll(filter);
    return tasks.map(t => t.toDTO());
  }

  async updateTask(
    taskId: string,
    title?: string,
    description?: string,
    dueDate?: Date | null,
  ) {
    this.logger.log(`updateTask taskId=${taskId}`);
    const task = await this.taskCrudRepo.findById(taskId);
    if (!task) throw new NotFoundException('Task not found');
    task.update({ title, description, dueDate });
    await this.taskCrudRepo.save(task);
    return task.toDTO();
  }

  async assignTask(taskId: string, assigneeId: string, workspaceId: string) {
    this.logger.log(`assignTask taskId=${taskId} assigneeId=${assigneeId}`);
    const task = await this.taskCrudRepo.findById(taskId);
    if (!task) throw new NotFoundException('Task not found');
    const memberOk = await this.taskCrudRepo.isMember(assigneeId, workspaceId);
    if (!memberOk) throw new BadRequestException('Assignee is not a member of this workspace');
    task.assign(assigneeId);
    await this.taskCrudRepo.save(task);
    return task.toDTO();
  }

  async changeTaskStatus(taskId: string, statusLabel: string) {
    this.logger.log(`changeTaskStatus taskId=${taskId} status=${statusLabel}`);
    const task = await this.taskCrudRepo.findById(taskId);
    if (!task) throw new NotFoundException('Task not found');
    const domainStatus = TASK_STATUS_FROM_LABEL[statusLabel];
    task.changeStatus(domainStatus);
    await this.taskCrudRepo.save(task);
    return task.toDTO();
  }

  async linkTaskToMilestone(taskId: string, milestoneId: string) {
    this.logger.log(`linkTaskToMilestone taskId=${taskId} milestoneId=${milestoneId}`);
    const task = await this.taskCrudRepo.findById(taskId);
    if (!task) throw new NotFoundException('Task not found');
    const milestonePlanId = await this.taskCrudRepo.getMilestonePlanId(milestoneId);
    if (milestonePlanId === null) throw new NotFoundException('Milestone not found');
    try {
      task.linkToMilestone(milestoneId, milestonePlanId);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.includes('different plan')) throw new ConflictException(msg);
      throw err;
    }
    await this.taskCrudRepo.save(task);
    return task.toDTO();
  }
}
