import { describe, expect, it } from 'vitest';
import { hashPassword, hashRefresh, signToken, verifyPassword, verifyToken } from './auth';

const secret = 'test-secret-key-with-at-least-32-characters';

describe('auth helpers', () => {
  it('hashes and verifies a password', async () => {
    const hash = await hashPassword('guclu-sifre-123');
    expect(hash).toMatch(/^scrypt:/);
    expect(await verifyPassword('guclu-sifre-123', hash)).toBe(true);
    expect(await verifyPassword('yanlis-sifre', hash)).toBe(false);
  });

  it('produces different hashes for the same password', async () => {
    const first = await hashPassword('ayni-sifre');
    const second = await hashPassword('ayni-sifre');
    expect(first).not.toBe(second);
  });

  it('signs and verifies a token with role and subject', () => {
    const token = signToken({ id: 'user-1', role: 'admin' }, secret, '15m');
    expect(verifyToken(token, secret)).toEqual({ id: 'user-1', role: 'admin' });
    expect(verifyToken(token, 'wrong-secret')).toBeNull();
    expect(verifyToken(undefined, secret)).toBeNull();
  });

  it('hashes refresh tokens deterministically', () => {
    expect(hashRefresh('token-a')).toBe(hashRefresh('token-a'));
    expect(hashRefresh('token-a')).not.toBe(hashRefresh('token-b'));
  });
});
