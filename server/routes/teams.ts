import { Router } from 'express';
import { logAudit } from '../audit';
import { pool } from '../db';
import { AppError, asyncHandler } from '../http';
import { requireAdmin, requireAuth } from '../middleware';

export const teamRoutes = Router();
teamRoutes.use(requireAuth);

teamRoutes.get(
  '/',
  asyncHandler(async (_req, res) => {
    const { rows } = await pool.query(
      `select t.id, t.name,
              (select count(*)::int from users u where u.team_id = t.id) as members,
              (select count(*)::int from reports r where r.team_id = t.id) as reports
       from teams t order by t.name`,
    );
    res.json({ teams: rows });
  }),
);

teamRoutes.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const name = String(req.body?.name ?? '').trim().slice(0, 80);
    if (!name) throw new AppError(400, 'Komanda adı boş ola bilməz.');
    const { rows } = await pool.query('insert into teams (name) values ($1) returning id, name', [name]);
    await logAudit(req.authUser!.id, 'team_created', 'teams', rows[0].id, { name });
    res.status(201).json({ team: rows[0] });
  }),
);

teamRoutes.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    await pool.query('delete from teams where id = $1', [req.params.id]);
    await logAudit(req.authUser!.id, 'team_deleted', 'teams', req.params.id);
    res.json({ ok: true });
  }),
);
