import { Task, TaskStatus } from './task.aggregate';
import { Milestone } from './milestone.aggregate';

export interface TaskRepository {
  findByMilestoneId(milestoneId: string): Promise<Task[]>;
  save(task: Task): Promise<void>;
}

export interface MilestoneRepository {
  findById(milestoneId: string): Promise<Milestone | null>;
  save(milestone: Milestone): Promise<void>;
}

export class MilestoneCompletionService {
  constructor(
    private readonly taskRepo: TaskRepository,
    private readonly milestoneRepo: MilestoneRepository,
  ) {}

  // Verifies every linked Task is Done, then saves the Milestone as Completed with completedAt.
  // The concrete repository implementation must wrap findByMilestoneId + save inside a single
  // PostgreSQL transaction at the SERIALIZABLE isolation level to prevent a concurrent task
  // status change from racing the completion check.
  async completeMilestone(milestoneId: string): Promise<Milestone> {
    const milestone = await this.milestoneRepo.findById(milestoneId);
    if (!milestone) {
      throw new Error(`Milestone ${milestoneId} not found`);
    }

    const linkedTasks = await this.taskRepo.findByMilestoneId(milestoneId);
    for (const task of linkedTasks) {
      if (task.status !== TaskStatus.DONE) {
        throw new Error(
          `Cannot complete milestone: task ${task.taskId} has status ${task.status} (expected DONE)`,
        );
      }
    }

    milestone.complete(new Date());
    await this.milestoneRepo.save(milestone);
    return milestone;
  }
}
