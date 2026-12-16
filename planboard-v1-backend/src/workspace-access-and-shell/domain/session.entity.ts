export interface SessionProps {
  sessionId: string;
  userId: string;
  workspaceId: string;
  expiresAt: Date;
  revokedAt?: Date;
}

export class Session {
  readonly sessionId: string;
  readonly userId: string;
  readonly workspaceId: string;
  readonly expiresAt: Date;
  readonly revokedAt?: Date;

  constructor(props: SessionProps) {
    this.sessionId = props.sessionId;
    this.userId = props.userId;
    this.workspaceId = props.workspaceId;
    this.expiresAt = props.expiresAt;
    this.revokedAt = props.revokedAt;
  }

  get isActive(): boolean {
    return !this.revokedAt && this.expiresAt > new Date();
  }

  toDTO() {
    return {
      sessionId: this.sessionId,
      userId: this.userId,
      workspaceId: this.workspaceId,
      expiresAt: this.expiresAt.toISOString(),
      active: this.isActive,
    };
  }
}
