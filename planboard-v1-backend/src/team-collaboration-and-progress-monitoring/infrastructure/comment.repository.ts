import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseService } from '../../database/database.service';
import { Comment, CommentTargetType } from '../domain/comment.aggregate';

@Injectable()
export class CommentRepository {
  private readonly mockById: Map<string, Comment> = new Map();

  constructor(private readonly db: DatabaseService) {}

  private get pool() { return this.db.getPool(); }

  async create(
    targetType: CommentTargetType,
    targetId: string,
    planId: string,
    authorId: string,
    body: string,
  ): Promise<Comment> {
    const id = uuidv4();
    const createdAt = new Date();
    const comment = new Comment({ commentId: id, targetType, targetId, planId, authorId, body, createdAt });
    if (!this.pool) {
      this.mockById.set(id, comment);
      return comment;
    }
    await this.pool.query(
      `INSERT INTO comments (comment_id, target_type, target_id, plan_id, author_id, body, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, targetType, targetId, planId, authorId, body, createdAt],
    );
    return comment;
  }

  async findByTarget(
    targetType: CommentTargetType,
    targetId: string,
    pageNumber = 1,
    pageSize = 20,
  ): Promise<Comment[]> {
    if (!this.pool) {
      const all = Array.from(this.mockById.values())
        .filter(c => c.targetType === targetType && c.targetId === targetId)
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      const offset = (pageNumber - 1) * pageSize;
      return all.slice(offset, offset + pageSize);
    }
    const offset = (pageNumber - 1) * pageSize;
    const res = await this.pool.query(
      `SELECT comment_id, target_type, target_id, plan_id, author_id, body, created_at
       FROM comments
       WHERE target_type = $1 AND target_id = $2
       ORDER BY created_at ASC
       LIMIT $3 OFFSET $4`,
      [targetType, targetId, pageSize, offset],
    );
    return res.rows.map(r => new Comment({
      commentId: r.comment_id,
      targetType: r.target_type as CommentTargetType,
      targetId: r.target_id,
      planId: r.plan_id,
      authorId: r.author_id,
      body: r.body,
      createdAt: r.created_at,
    }));
  }
}
