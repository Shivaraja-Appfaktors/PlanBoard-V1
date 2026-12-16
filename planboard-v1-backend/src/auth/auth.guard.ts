import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { verify, type JwtPayload } from 'jsonwebtoken';
import { IS_PUBLIC_KEY } from './public.decorator';
import { SessionRevocationService } from './session-revocation.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly revocationService: SessionRevocationService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();

    let token: string | undefined;
    const authHeader: string | undefined = request.headers['authorization'];
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else {
      const cookieHeader: string | undefined = request.headers['cookie'];
      if (cookieHeader) {
        const match = cookieHeader.match(/(?:^|;\s*)session=([^;]+)/);
        if (match) token = match[1];
      }
    }

    if (!token) throw new UnauthorizedException();

    try {
      const payload = verify(token, process.env.JWT_SECRET as string, {
        issuer: process.env.JWT_ISSUER,
        audience: process.env.JWT_AUDIENCE,
      }) as JwtPayload;

      const revoked = await this.revocationService.isRevoked(token, payload);
      if (revoked) throw new UnauthorizedException();

      request['user'] = payload;
      request['_rawToken'] = token;
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
