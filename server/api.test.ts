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
      .mockResolvedValueOnce({ rows: [{ group_id: 'team-2' }] });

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
      .mockResolvedValueOnce({ rows: [{ group_id: 'group-1' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ hours: 12 }] });

    const response = await request(app)
      .get('/api/stats/activity')
      .set('Cookie', `cg_access=${access}`);

    expect(response.status).toBe(200);
    expect(response.body.mttrHours).toBe(12);
    const mttrCall = query.mock.calls.find(([sql]) => String(sql).includes('status_history'));
    expect(String(mttrCall?.[0])).toContain('r.user_id = $1');
    expect(mttrCall?.[1]).toEqual(['user-1', ['group-1']]);
  });
});

describe('statistics privacy', () => {
  it('filters daily activity by the current user', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 'user-1', name: 'User', initials: 'UU', role: 'user', active: true, email_verified: true }] })
      .mockResolvedValueOnce({ rows: [{ group_id: 'group-1' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ hours: 0 }] });

    const response = await request(app)
      .get('/api/stats/activity')
      .set('Cookie', `cg_access=${access}`);

    expect(response.status).toBe(200);
    const activityCall = query.mock.calls[2];
    expect(String(activityCall[0])).toContain('user_id = $1');
    expect(activityCall[1]).toEqual(['user-1', ['group-1']]);
  });
});

describe('comment write access', () => {
  it('rejects POST from a user who is neither owner nor team member', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 'user-1', name: 'User', initials: 'UU', role: 'user', active: true, email_verified: true }] })
      .mockResolvedValueOnce({ rows: [{ id: 'r1', user_id: 'user-9', team_id: 'team-1' }] })
      .mockResolvedValueOnce({ rows: [{ group_id: 'team-2' }] });

    const response = await request(app)
      .post('/api/reports/r1/comments')
      .set('Cookie', `cg_access=${access}`)
      .send({ body: 'icazəsiz şərh' });

    expect(response.status).toBe(403);
  });
});

describe('groups', () => {
  it('creates a group with the creator as owner', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 'user-1', name: 'User', initials: 'UU', role: 'user', active: true, email_verified: true }] })
      .mockResolvedValueOnce({ rows: [{ id: 'group-1', name: 'Qrup', visibility: 'closed', description: '', owner_id: 'user-1' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const response = await request(app)
      .post('/api/groups')
      .set('Cookie', `cg_access=${access}`)
      .send({ name: 'Qrup', visibility: 'closed' });

    expect(response.status).toBe(201);
    expect(response.body.group.visibility).toBe('closed');
    expect(String(query.mock.calls[1][0])).toContain('insert into teams');
    expect(String(query.mock.calls[2][0])).toContain("'owner'");
  });

  it('marks join to a closed group as pending', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 'user-1', name: 'User', initials: 'UU', role: 'user', active: true, email_verified: true }] })
      .mockResolvedValueOnce({ rows: [{ visibility: 'closed' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const response = await request(app)
      .post('/api/groups/group-1/join')
      .set('Cookie', `cg_access=${access}`);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('pending');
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
