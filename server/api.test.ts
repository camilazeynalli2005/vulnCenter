import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.DATABASE_URL ||= 'postgresql://test:test@127.0.0.1:5432/test';
  process.env.JWT_SECRET ||= 'test-secret-key-12345678901234567890';
});

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('./db', () => ({ pool: { query }, checkDb: vi.fn() }));

import app from './app';
import { signToken } from './auth';
import { env } from './env';

const access = signToken({ id: 'user-1', role: 'user' }, env.JWT_SECRET, '15m');

beforeEach(() => query.mockReset());

describe('readiness', () => {
  it('returns 200 when the database responds', async () => {
    query.mockResolvedValueOnce({ rows: [] });
    const response = await request(app).get('/api/ready');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ready: true });
  });

  it('returns 503 when the database is unavailable', async () => {
    query.mockRejectedValueOnce(new Error('db down'));
    const response = await request(app).get('/api/ready');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ ready: false });
  });
});

describe('report comment access', () => {
  it('denies a user who is neither owner nor team member', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 'user-1', name: 'User', initials: 'UU', role: 'user', active: true, email_verified: true }] })
      .mockResolvedValueOnce({ rows: [{ id: 'r1', user_id: 'user-9', team_id: 'team-1' }] })
      .mockResolvedValueOnce({ rows: [{ team_id: 'team-2' }] });

    const response = await request(app)
      .get('/api/reports/r1/comments')
      .set('Cookie', `cg_access=${access}`);

    expect(response.status).toBe(403);
  });
});

describe('activity statistics', () => {
  it('uses a qualified user filter for MTTR and returns the scoped result', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 'user-1', name: 'User', initials: 'UU', role: 'user', active: true, email_verified: true }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ hours: 12 }] });

    const response = await request(app)
      .get('/api/stats/activity')
      .set('Cookie', `cg_access=${access}`);

    expect(response.status).toBe(200);
    expect(response.body.mttrHours).toBe(12);
    const mttrCall = query.mock.calls.find(([sql]) => String(sql).includes('status_history'));
    expect(String(mttrCall?.[0])).toContain('r.user_id = $1');
    expect(mttrCall?.[1]).toEqual(['user-1']);
  });
});

describe('logout', () => {
  it('revokes the refresh token even without a valid access token', async () => {
    query.mockResolvedValueOnce({ rows: [] });
    const refresh = signToken({ id: 'user-1', role: 'user' }, env.JWT_SECRET, '30d');
    const response = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', `cg_refresh=${refresh}`);

    expect(response.status).toBe(200);
    expect(query).toHaveBeenCalledWith('update users set refresh_hash = null where id = $1', ['user-1']);
  });
});
