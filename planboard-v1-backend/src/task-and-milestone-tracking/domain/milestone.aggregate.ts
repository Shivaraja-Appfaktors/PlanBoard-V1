import { v4 as uuidv4 } from 'uuid';

export enum MilestoneStatus {
  OPEN = 'OPEN',
  COMPLETED = 'COMPLETED',
}

export interface MilestoneProps {
  milestoneId: string;
  workspaceId: string;
  planId: string;
  name: string;
  description?: string;
  targetDate: Date;
  status?: MilestoneStatus;
  completedAt?: Date | null;
}

export class Milestone {
  private readonly _milestoneId: string;
  private readonly _workspaceId: string;
  private readonly _planId: string;
  private _name: string;
  private _description: string;
  private _targetDate: Date;
  private _status: MilestoneStatus;
  private _completedAt: Date | null;

  constructor(props: MilestoneProps) {
    if (!props.planId) throw new Error('Milestone requires a plan');
    if (!props.name || props.name.trim().length === 0) throw new Error('Milestone requires a name');
    if (!props.targetDate) throw new Error('Milestone requires a target date');
    this._milestoneId = props.milestoneId;
    this._workspaceId = props.workspaceId;
    this._planId = props.planId;
    this._name = props.name;
    this._description = props.description ?? '';
    this._targetDate = props.targetDate;
    this._status = props.status ?? MilestoneStatus.OPEN;
    this._completedAt = props.completedAt ?? null;
  }

  static define(
    workspaceId: string,
    planId: string,
    name: string,
    description: string,
    targetDate: Date,
  ): Milestone {
    return new Milestone({ milestoneId: uuidv4(), workspaceId, planId, name, description, targetDate });
  }

  get milestoneId(): string { return this._milestoneId; }
  get workspaceId(): string { return this._workspaceId; }
  get planId(): string { return this._planId; }
  get name(): string { return this._name; }
  get description(): string { return this._description; }
  get targetDate(): Date { return this._targetDate; }
  get status(): MilestoneStatus { return this._status; }
  get completedAt(): Date | null { return this._completedAt; }

  update(fields: { name?: string; description?: string; targetDate?: Date }): void {
    if (fields.name !== undefined) {
      if (fields.name.trim().length === 0) throw new Error('Milestone name cannot be empty');
      this._name = fields.name;
    }
    if (fields.description !== undefined) this._description = fields.description;
    if (fields.targetDate !== undefined) this._targetDate = fields.targetDate;
  }

  complete(completedAt: Date): void {
    if (this._status !== MilestoneStatus.OPEN) {
      throw new Error('Milestone is already completed');
    }
    this._status = MilestoneStatus.COMPLETED;
    this._completedAt = completedAt;
  }

  toDTO(progress = 0): MilestoneDTO {
    const pad = (n: number) => String(n).padStart(2, '0');
    const d = this._targetDate;
    const targetDateStr = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    return {
      milestoneId: this._milestoneId,
      workspaceId: this._workspaceId,
      planId: this._planId,
      name: this._name,
      description: this._description,
      targetDate: targetDateStr,
      status: this._status === MilestoneStatus.OPEN ? 'Open' : 'Completed',
      completedAt: this._completedAt ? this._completedAt.toISOString() : null,
      progress,
    };
  }

  // planId is immutable — no setter exposed.
  // Calling this method always throws to surface the invariant violation clearly.
  reassignPlan(_newPlanId: string): never {
    throw new Error('planId is immutable on Milestone and cannot be changed after creation');
  }
}

export interface MilestoneDTO {
  milestoneId: string;
  workspaceId: string;
  planId: string;
  name: string;
  description: string;
  targetDate: string;
  status: string;
  completedAt: string | null;
  progress: number;
}
