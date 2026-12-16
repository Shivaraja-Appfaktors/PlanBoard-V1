import { v4 as uuidv4 } from 'uuid';

export enum TaskStatus {
  TO_DO = 'TO_DO',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  [TaskStatus.TO_DO]: 'To Do',
  [TaskStatus.IN_PROGRESS]: 'In Progress',
  [TaskStatus.DONE]: 'Done',
};

export const TASK_STATUS_FROM_LABEL: Record<string, TaskStatus> = {
  'To Do': TaskStatus.TO_DO,
  'In Progress': TaskStatus.IN_PROGRESS,
  'Done': TaskStatus.DONE,
};

export interface TaskProps {
  taskId: string;
  workspaceId: string;
  planId: string;
  title: string;
  description?: string;
  assigneeId?: string | null;
  dueDate?: Date | null;
  status?: TaskStatus;
  milestoneId?: string | null;
  version?: number;
}

export interface TaskDTO {
  taskId: string;
  workspaceId: string;
  planId: string;
  title: string;
  description: string;
  assigneeId: string | null;
  dueDate: string | null;
  status: string;
  milestoneId: string | null;
  isOverdue: boolean;
}

export class Task {
  private readonly _taskId: string;
  private readonly _workspaceId: string;
  private readonly _planId: string;
  private _title: string;
  private _description: string;
  private _assigneeId: string | null;
  private _dueDate: Date | null;
  private _status: TaskStatus;
  private _milestoneId: string | null;
  private _version: number;

  constructor(props: TaskProps) {
    if (!props.planId) throw new Error('Task requires a plan');
    if (!props.title || props.title.trim().length === 0) throw new Error('Task requires a title');
    this._taskId = props.taskId;
    this._workspaceId = props.workspaceId;
    this._planId = props.planId;
    this._title = props.title;
    this._description = props.description ?? '';
    this._assigneeId = props.assigneeId ?? null;
    this._dueDate = props.dueDate ?? null;
    this._status = props.status ?? TaskStatus.TO_DO;
    this._milestoneId = props.milestoneId ?? null;
    this._version = props.version ?? 0;
  }

  static create(
    workspaceId: string,
    planId: string,
    title: string,
    description?: string,
    assigneeId?: string,
    dueDate?: Date,
  ): Task {
    return new Task({ taskId: uuidv4(), workspaceId, planId, title, description, assigneeId, dueDate });
  }

  get taskId(): string { return this._taskId; }
  get workspaceId(): string { return this._workspaceId; }
  get planId(): string { return this._planId; }
  get title(): string { return this._title; }
  get description(): string { return this._description; }
  get assigneeId(): string | null { return this._assigneeId; }
  get dueDate(): Date | null { return this._dueDate; }
  get status(): TaskStatus { return this._status; }
  get milestoneId(): string | null { return this._milestoneId; }
  get version(): number { return this._version; }

  assign(assigneeId: string): void {
    this._assigneeId = assigneeId;
    this._version += 1;
  }

  update(fields: { title?: string; description?: string; dueDate?: Date | null }): void {
    if (fields.title !== undefined) {
      if (fields.title.trim().length === 0) throw new Error('Task title cannot be blank');
      this._title = fields.title;
    }
    if (fields.description !== undefined) this._description = fields.description;
    if (fields.dueDate !== undefined) this._dueDate = fields.dueDate;
    this._version += 1;
  }

  changeStatus(status: TaskStatus): void {
    this._status = status;
    this._version += 1;
  }

  linkToMilestone(milestoneId: string, milestonePlanId: string): void {
    if (milestonePlanId !== this._planId) {
      throw new Error(
        `Cannot link task to a milestone from a different plan: task.planId=${this._planId}, milestone.planId=${milestonePlanId}`,
      );
    }
    this._milestoneId = milestoneId;
    this._version += 1;
  }

  unlinkFromMilestone(): void {
    this._milestoneId = null;
    this._version += 1;
  }

  isOverdue(): boolean {
    if (this._status === TaskStatus.DONE) return false;
    if (!this._dueDate) return false;
    return this._dueDate < new Date();
  }

  toDTO(): TaskDTO {
    const pad = (n: number) => String(n).padStart(2, '0');
    let dueDateStr: string | null = null;
    if (this._dueDate) {
      const d = this._dueDate;
      dueDateStr = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    }
    return {
      taskId: this._taskId,
      workspaceId: this._workspaceId,
      planId: this._planId,
      title: this._title,
      description: this._description,
      assigneeId: this._assigneeId,
      dueDate: dueDateStr,
      status: TASK_STATUS_LABEL[this._status],
      milestoneId: this._milestoneId,
      isOverdue: this.isOverdue(),
    };
  }

  // planId is immutable — no setter exposed.
  // Calling this method always throws to surface the invariant violation clearly.
  reassignPlan(_newPlanId: string): never {
    throw new Error('planId is immutable on Task and cannot be changed after creation');
  }
}
