import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { sign, type JwtPayload } from 'jsonwebtoken';
import { UserRepository } from '../infrastructure/user.repository';
import { SessionRevocationService } from '../../auth/session-revocation.service';
import { InvalidCredentialsError, ForbiddenUserError } from '../domain/user.aggregate';

@Injectable()
export class WorkspaceAccessApplicationService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly revocationService: SessionRevocationService,
  ) {}

  async signIn(email: string, password: string): Promise<{
    token: string;
    userId: string;
    workspaceId: string;
    role: string;
    displayName: string;
  }> {
    const user = await this.userRepo.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ttl = parseInt(process.env.JWT_ACCESS_TTL_SECONDS ?? '3600', 10);

    let session;
    try {
      session = await user.signIn(password, ttl);
    } catch (err) {
      if (err instanceof ForbiddenUserError) throw new ForbiddenException('Account deactivated');
      if (err instanceof InvalidCredentialsError) throw new UnauthorizedException('Invalid credentials');
      throw err;
    }

    const token = sign(
      {
        sub: user.userId,
        email: user.email,
        displayName: user.displayName,
        workspaceId: user.workspaceId,
        role: user.role,
        jti: session.sessionId,
      },
      process.env.JWT_SECRET!,
      {
        issuer: process.env.JWT_ISSUER,
        audience: process.env.JWT_AUDIENCE,
        expiresIn: ttl,
      },
    );

    await this.userRepo.saveSession(session, session.sessionId);

    return {
      token,
      userId: user.userId,
      workspaceId: user.workspaceId,
      role: user.role,
      displayName: user.displayName,
    };
  }

  async signOut(rawToken: string, payload: JwtPayload): Promise<void> {
    await this.revocationService.revoke(rawToken, payload);
    if (payload.jti) {
      await this.userRepo.revokeSession(payload.jti);
    }
  }

  getCurrentUserContext(payload: JwtPayload): {
    userId: string;
    email: string;
    displayName: string;
    workspaceId: string;
    role: string;
  } {
    return {
      userId: payload.sub!,
      email: payload['email'] as string,
      displayName: payload['displayName'] as string,
      workspaceId: payload['workspaceId'] as string,
      role: payload['role'] as string,
    };
  }
}
