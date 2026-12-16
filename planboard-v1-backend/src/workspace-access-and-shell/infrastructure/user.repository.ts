import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { User, UserRole, hashPassword } from '../domain/user.aggregate';
import { Session } from '../domain/session.entity';

const MOCK_N = 1024;

@Injectable()
export class UserRepository implements OnApplicationBootstrap {
  private mockByEmail = new Map<string, User>();
  private mockById = new Map<string, User>();

  constructor(private readonly db: DatabaseService) {}

  private get pool() {
    return this.db.getPool();
  }

  async onApplicationBootstrap(): Promise<void> {
    if (process.env.MOCK_INFRA !== '1') return;

    const hash = await hashPassword('test-password', MOCK_N);
    const alice = new User({
      userId: 'aa000000-0000-0000-0000-000000000001',
      email: 'alice@example.com',
      passwordHash: hash,
      displayName: 'Alice',
      workspaceId: 'wk000000-0000-0000-0000-000000000001',
      role: UserRole.WORKSPACE_ADMIN,
      active: true,
    });
    this.mockByEmail.set(alice.email, alice);
    this.mockById.set(alice.userId, alice);

    const memberHash = await hashPassword('member-password', MOCK_N);
    const bob = new User({
      userId: 'bb000000-0000-0000-0000-000000000002',
      email: 'bob@example.com',
      passwordHash: memberHash,
      displayName: 'Bob',
      workspaceId: 'wk000000-0000-0000-0000-000000000001',
      role: UserRole.TEAM_MEMBER,
      active: true,
    });
    this.mockByEmail.set(bob.email, bob);
    this.mockById.set(bob.userId, bob);

    const inactiveHash = await hashPassword('inactive-password', MOCK_N);
    const inactive = new User({
      userId: 'cc000000-0000-0000-0000-000000000003',
      email: 'inactive@example.com',
      passwordHash: inactiveHash,
      displayName: 'Inactive User',
      workspaceId: 'wk000000-0000-0000-0000-000000000001',
      role: UserRole.TEAM_MEMBER,
      active: false,
    });
    this.mockByEmail.set(inactive.email, inactive);
    this.mockById.set(inactive.userId, inactive);
  }

  async findByEmail(email: string): Promise<User | null> {
    if (!this.pool) {
      return this.mockByEmail.get(email) ?? null;
    }
    const res = await this.pool.query(
      `SELECT user_id, email, password_hash, display_name, workspace_id, role, active
       FROM users WHERE email = $1 LIMIT 1`,
      [email],
    );
    if (!res.rows.length) return null;
    const r = res.rows[0];
    return new User({
      userId: r.user_id,
      email: r.email,
      passwordHash: r.password_hash,
      displayName: r.display_name,
      workspaceId: r.workspace_id,
      role: r.role as UserRole,
      active: r.active,
    });
  }

  async findById(userId: string): Promise<User | null> {
    if (!this.pool) {
      return this.mockById.get(userId) ?? null;
    }
    const res = await this.pool.query(
      `SELECT user_id, email, password_hash, display_name, workspace_id, role, active
       FROM users WHERE user_id = $1 LIMIT 1`,
      [userId],
    );
    if (!res.rows.length) return null;
    const r = res.rows[0];
    return new User({
      userId: r.user_id,
      email: r.email,
      passwordHash: r.password_hash,
      displayName: r.display_name,
      workspaceId: r.workspace_id,
      role: r.role as UserRole,
      active: r.active,
    });
  }

  async saveSession(session: Session, jti: string): Promise<void> {
    if (!this.pool) return;
    await this.pool.query(
      `INSERT INTO sessions (session_id, user_id, jti, workspace_id, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [session.sessionId, session.userId, jti, session.workspaceId, session.expiresAt],
    );
  }

  async revokeSession(jti: string): Promise<void> {
    if (!this.pool) return;
    await this.pool.query(
      `UPDATE sessions SET revoked_at = NOW() WHERE jti = $1`,
      [jti],
    );
  }
}
