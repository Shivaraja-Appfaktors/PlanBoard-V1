import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { JwtPayload } from 'jsonwebtoken';

@Injectable()
export class SessionRevocationService {
  private readonly revokedKeys = new Set<string>();

  async isRevoked(rawToken: string, payload: JwtPayload): Promise<boolean> {
    const key =
      payload.jti ??
      createHash('sha256').update(rawToken).digest('hex');
    return this.revokedKeys.has(key);
  }

  async revoke(rawToken: string, payload: JwtPayload): Promise<void> {
    const key =
      payload.jti ??
      createHash('sha256').update(rawToken).digest('hex');
    this.revokedKeys.add(key);
  }
}
