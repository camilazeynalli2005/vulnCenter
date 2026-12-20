import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.DATABASE_URL ||= 'postgresql://test:test@127.0.0.1:5432/test';
  process.env.JWT_SECRET ||= 'test-secret-key-12345678901234567890';
});

import { canAccessReport } from './permissions';

const admin = { id: 'admin-1', role: 'admin' };
const user = { id: 'user-1', role: 'user' };

describe('report access', () => {
  it('allows admins to access every report', () => {
    expect(canAccessReport(admin, { id: 'r1', user_id: 'user-9' })).toBe(true);
  });

  it('allows the owner', () => {
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-1' })).toBe(true);
  });

  it('allows a member of the assigned team', () => {
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-9', team_id: 'team-1' }, 'team-1')).toBe(true);
  });

  it('denies an unrelated user', () => {
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-9', team_id: 'team-1' }, 'team-2')).toBe(false);
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-9' })).toBe(false);
  });
});
