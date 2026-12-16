import { User, UserRole, InvalidCredentialsError, ForbiddenUserError, hashPassword } from './user.aggregate';
import { Session } from './session.entity';

const FAST_N = 1024;

describe('User aggregate', () => {
  let activeUser: User;
  let inactiveUser: User;

  beforeAll(async () => {
    const hash = await hashPassword('correct-password', FAST_N);
    activeUser = new User({
      userId: 'user-1',
      email: 'alice@example.com',
      passwordHash: hash,
      displayName: 'Alice',
      workspaceId: 'workspace-1',
      role: UserRole.WORKSPACE_ADMIN,
      active: true,
    });

    const inactiveHash = await hashPassword('password', FAST_N);
    inactiveUser = new User({
      userId: 'user-2',
      email: 'inactive@example.com',
      passwordHash: inactiveHash,
      displayName: 'Inactive',
      workspaceId: 'workspace-1',
      role: UserRole.TEAM_MEMBER,
      active: false,
    });
  }, 30000);

  describe('signIn', () => {
    it('returns a session for valid credentials', async () => {
      const session = await activeUser.signIn('correct-password', 3600);
      expect(session).toBeInstanceOf(Session);
      expect(session.userId).toBe('user-1');
      expect(session.workspaceId).toBe('workspace-1');
      expect(session.isActive).toBe(true);
    });

    it('throws InvalidCredentialsError for wrong password', async () => {
      await expect(activeUser.signIn('wrong-password', 3600)).rejects.toThrow(InvalidCredentialsError);
    });

    it('throws ForbiddenUserError for deactivated user', async () => {
      await expect(inactiveUser.signIn('password', 3600)).rejects.toThrow(ForbiddenUserError);
    });

    it('deactivated check precedes credential check', async () => {
      await expect(inactiveUser.signIn('wrong-password', 3600)).rejects.toThrow(ForbiddenUserError);
    });
  });

  describe('Session', () => {
    it('isActive is true when not expired and not revoked', () => {
      const session = new Session({
        sessionId: 'sess-1',
        userId: 'user-1',
        workspaceId: 'workspace-1',
        expiresAt: new Date(Date.now() + 10000),
      });
      expect(session.isActive).toBe(true);
    });

    it('isActive is false when expired', () => {
      const session = new Session({
        sessionId: 'sess-2',
        userId: 'user-1',
        workspaceId: 'workspace-1',
        expiresAt: new Date(Date.now() - 1000),
      });
      expect(session.isActive).toBe(false);
    });

    it('isActive is false when revokedAt is set', () => {
      const session = new Session({
        sessionId: 'sess-3',
        userId: 'user-1',
        workspaceId: 'workspace-1',
        expiresAt: new Date(Date.now() + 10000),
        revokedAt: new Date(),
      });
      expect(session.isActive).toBe(false);
    });

    it('toDTO exposes sessionId, userId and workspaceId', () => {
      const session = new Session({
        sessionId: 'sess-4',
        userId: 'user-1',
        workspaceId: 'workspace-1',
        expiresAt: new Date(Date.now() + 10000),
      });
      const dto = session.toDTO();
      expect(dto.sessionId).toBe('sess-4');
      expect(dto.userId).toBe('user-1');
      expect(dto.active).toBe(true);
    });
  });
});
