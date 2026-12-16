import { scrypt, randomBytes, timingSafeEqual, ScryptOptions } from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import { Session } from './session.entity';

const SCRYPT_KEYLEN = 64;

function scryptAsync(password: string, salt: string, keylen: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

export enum UserRole {
  WORKSPACE_ADMIN = 'WORKSPACE_ADMIN',
  TEAM_MEMBER = 'TEAM_MEMBER',
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid credentials');
    this.name = 'InvalidCredentialsError';
  }
}

export class ForbiddenUserError extends Error {
  constructor() {
    super('Account deactivated');
    this.name = 'ForbiddenUserError';
  }
}

export interface UserProps {
  userId: string;
  email: string;
  passwordHash: string;
  displayName: string;
  workspaceId: string;
  role: UserRole;
  active: boolean;
}

export class User {
  readonly userId: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly displayName: string;
  readonly workspaceId: string;
  readonly role: UserRole;
  readonly active: boolean;

  constructor(props: UserProps) {
    this.userId = props.userId;
    this.email = props.email;
    this.passwordHash = props.passwordHash;
    this.displayName = props.displayName;
    this.workspaceId = props.workspaceId;
    this.role = props.role;
    this.active = props.active;
  }

  async signIn(password: string, ttlSeconds: number): Promise<Session> {
    if (!this.active) throw new ForbiddenUserError();
    const valid = await verifyPassword(password, this.passwordHash);
    if (!valid) throw new InvalidCredentialsError();
    return new Session({
      sessionId: uuidv4(),
      userId: this.userId,
      workspaceId: this.workspaceId,
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
    });
  }

  toDTO() {
    return {
      userId: this.userId,
      email: this.email,
      displayName: this.displayName,
      workspaceId: this.workspaceId,
      role: this.role,
      active: this.active,
    };
  }
}

export async function hashPassword(password: string, N = 16384): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const hash = (await scryptAsync(password, salt, SCRYPT_KEYLEN, { N })) as Buffer;
  return `scrypt:${N}:${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 4 || parts[0] !== 'scrypt') return false;
  const [, nStr, salt, hashHex] = parts;
  const N = parseInt(nStr, 10);
  if (!N || N < 1) return false;
  try {
    const derived = (await scryptAsync(password, salt, SCRYPT_KEYLEN, { N })) as Buffer;
    const storedHash = Buffer.from(hashHex, 'hex');
    if (derived.length !== storedHash.length) return false;
    return timingSafeEqual(derived, storedHash);
  } catch {
    return false;
  }
}
