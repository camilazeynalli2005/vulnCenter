import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import * as jwt from 'jsonwebtoken';
import type { Response } from 'express';

const scrypt = promisify(scryptCallback);

export type Role = 'admin' | 'user';

export interface JwtUser {
  id: string;
  role: Role;
}

export const COOKIE = {
  access: 'cg_access',
  refresh: 'cg_refresh',
} as const;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, hex] = stored.split(':');
  if (scheme !== 'scrypt' || !salt || !hex) return false;
  const expected = Buffer.from(hex, 'hex');
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function signToken(user: JwtUser, secret: string, expiresIn: string): string {
  return jwt.sign({ role: user.role }, secret, { subject: user.id, expiresIn } as jwt.SignOptions);
}

export function verifyToken(token: string | undefined, secret: string): JwtUser | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, secret) as jwt.JwtPayload;
    if (!payload.sub) return null;
    if (payload.role !== 'admin' && payload.role !== 'user') return null;
    return { id: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export function hashRefresh(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function newToken(): string {
  return randomBytes(32).toString('hex');
}

export const hashToken = hashRefresh;

export function cookieOptions(maxAgeMs: number, production: boolean) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: production,
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function issueCookies(res: Response, access: string, refresh: string, production: boolean): void {
  res.cookie(COOKIE.access, access, cookieOptions(15 * 60 * 1000, production));
  res.cookie(COOKIE.refresh, refresh, cookieOptions(30 * 24 * 60 * 60 * 1000, production));
}

export function clearCookies(res: Response, production: boolean): void {
  const options = cookieOptions(0, production);
  res.cookie(COOKIE.access, '', options);
  res.cookie(COOKIE.refresh, '', options);
}
