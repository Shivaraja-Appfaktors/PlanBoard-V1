export interface PlanShareProps {
  planShareId: string;
  planId: string;
  teamMemberId: string;
  responsibility?: string;
}

export class PlanShare {
  private readonly _planShareId: string;
  private readonly _planId: string;
  private readonly _teamMemberId: string;
  private _responsibility: string;

  constructor(props: PlanShareProps) {
    if (!props.planId) throw new Error('PlanShare requires a planId');
    if (!props.teamMemberId) throw new Error('PlanShare requires a teamMemberId');
    this._planShareId = props.planShareId;
    this._planId = props.planId;
    this._teamMemberId = props.teamMemberId;
    this._responsibility = props.responsibility ?? '';
  }

  get planShareId(): string { return this._planShareId; }
  get planId(): string { return this._planId; }
  get teamMemberId(): string { return this._teamMemberId; }
  get responsibility(): string { return this._responsibility; }

  assignResponsibility(responsibility: string): void {
    if (!responsibility || responsibility.trim().length === 0) {
      throw new Error('Responsibility must not be empty');
    }
    this._responsibility = responsibility;
  }

  toDTO() {
    return {
      planShareId: this._planShareId,
      planId: this._planId,
      teamMemberId: this._teamMemberId,
      responsibility: this._responsibility,
    };
  }
}
