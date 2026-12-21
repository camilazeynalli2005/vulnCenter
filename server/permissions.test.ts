import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.DATABASE_URL ||= 'postgresql://test:test@127.0.0.1:5432/test';
  process.env.JWT_SECRET ||= 'test-secret-key-12345678901234567890';
});

import { canAccessReport } from './permissions';

const user = { id: 'user-1', role: 'user' };
const groups = new Set(['team-1']);

describe('report access', () => {
  it('allows the report owner', () => {
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-1' }, new Set())).toBe(true);
  });

  it('allows everyone to see group-less reports', () => {
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-9', team_id: null }, new Set())).toBe(true);
  });

  it('allows a member of the report group', () => {
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-9', team_id: 'team-1' }, groups)).toBe(true);
  });

  it('allows any user for an open group present in allowed ids', () => {
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-9', team_id: 'open-1' }, new Set(['open-1']))).toBe(true);
  });

  it('denies a user without group access', () => {
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-9', team_id: 'team-1' }, new Set(['team-2']))).toBe(false);
    expect(canAccessReport(user, { id: 'r1', user_id: 'user-9', team_id: 'team-3' }, new Set())).toBe(false);
  });
});
