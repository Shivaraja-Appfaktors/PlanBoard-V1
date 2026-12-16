import { v4 as uuidv4 } from 'uuid';
import { PlanStatus } from './plan-status';

export class PlanArchivedError extends Error {
  constructor() {
    super('Plan is archived');
    this.name = 'PlanArchivedError';
  }
}

export class PlanAlreadyArchivedError extends Error {
  constructor() {
    super('Plan already archived');
    this.name = 'PlanAlreadyArchivedError';
  }
}

export interface PlanProps {
  planId: string;
  workspaceId: string;
  name: string;
  goals: string;
  ownerId: string;
  status: PlanStatus;
}

export class Plan {
  readonly planId: string;
  readonly workspaceId: string;
  name: string;
  goals: string;
  ownerId: string;
  status: PlanStatus;

  constructor(props: PlanProps) {
    this.planId = props.planId;
    this.workspaceId = props.workspaceId;
    this.name = props.name;
    this.goals = props.goals;
    this.ownerId = props.ownerId;
    this.status = props.status;
  }

  static create(workspaceId: string, name: string, goals: string, ownerId: string): Plan {
    if (!name || name.trim().length === 0) throw new Error('Plan name is required');
    if (!ownerId) throw new Error('Plan ownerId is required');
    return new Plan({
      planId: uuidv4(),
      workspaceId,
      name: name.trim(),
      goals: goals ?? '',
      ownerId,
      status: PlanStatus.ACTIVE,
    });
  }

  update(name?: string, goals?: string, ownerId?: string, status?: PlanStatus): void {
    if (this.status === PlanStatus.ARCHIVED) throw new PlanArchivedError();
    if (name !== undefined) this.name = name;
    if (goals !== undefined) this.goals = goals;
    if (ownerId !== undefined) this.ownerId = ownerId;
    if (status !== undefined) this.status = status;
  }

  archive(): void {
    if (this.status === PlanStatus.ARCHIVED) throw new PlanAlreadyArchivedError();
    this.status = PlanStatus.ARCHIVED;
  }

  toDTO() {
    return {
      planId: this.planId,
      workspaceId: this.workspaceId,
      name: this.name,
      goals: this.goals,
      ownerId: this.ownerId,
      status: this.status,
    };
  }
}
