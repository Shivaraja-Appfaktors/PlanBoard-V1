export enum TaskStatus {
  TO_DO = 'TO_DO',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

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

  changeStatus(status: TaskStatus): void {
    this._status = status;
  }

  linkToMilestone(milestoneId: string, milestonePlanId: string): void {
    if (milestonePlanId !== this._planId) {
      throw new Error(
        `Cannot link task to a milestone from a different plan: task.planId=${this._planId}, milestone.planId=${milestonePlanId}`,
      );
    }
    this._milestoneId = milestoneId;
  }

  unlinkFromMilestone(): void {
    this._milestoneId = null;
  }

  // planId is immutable — no setter exposed.
  // Calling this method always throws to surface the invariant violation clearly.
  reassignPlan(_newPlanId: string): never {
    throw new Error('planId is immutable on Task and cannot be changed after creation');
  }
}
