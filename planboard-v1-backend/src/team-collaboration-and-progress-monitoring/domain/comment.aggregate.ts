export enum CommentTargetType {
  PLAN = 'PLAN',
  TASK = 'TASK',
}

export interface CommentProps {
  commentId: string;
  targetType: CommentTargetType;
  targetId: string;
  planId: string;
  authorId: string;
  body: string;
  createdAt?: Date;
}

export class Comment {
  private readonly _commentId: string;
  private readonly _targetType: CommentTargetType;
  private readonly _targetId: string;
  private readonly _planId: string;
  private readonly _authorId: string;
  private readonly _body: string;
  private readonly _createdAt: Date;

  constructor(props: CommentProps) {
    if (!props.body || props.body.trim().length === 0) throw new Error('Comment body must not be empty');
    if (!props.planId) throw new Error('Comment requires a planId');
    if (!props.targetId) throw new Error('Comment requires a targetId');
    if (!props.authorId) throw new Error('Comment requires an authorId');
    this._commentId = props.commentId;
    this._targetType = props.targetType;
    this._targetId = props.targetId;
    this._planId = props.planId;
    this._authorId = props.authorId;
    this._body = props.body;
    this._createdAt = props.createdAt ?? new Date();
  }

  get commentId(): string { return this._commentId; }
  get targetType(): CommentTargetType { return this._targetType; }
  get targetId(): string { return this._targetId; }
  get planId(): string { return this._planId; }
  get authorId(): string { return this._authorId; }
  get body(): string { return this._body; }
  get createdAt(): Date { return this._createdAt; }

  toDTO() {
    return {
      commentId: this._commentId,
      targetType: this._targetType,
      targetId: this._targetId,
      planId: this._planId,
      authorId: this._authorId,
      body: this._body,
      createdAt: this._createdAt,
    };
  }
}
