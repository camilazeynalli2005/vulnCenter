import { Router } from 'express';
import { logAudit } from '../audit';
import { pool } from '../db';
import { AppError, asyncHandler } from '../http';

export const userRoutes = Router();

userRoutes.get(
  '/',
  asyncHandler(async (_req, res) => {
    const { rows } = await pool.query(
      `select u.id, u.name, u.email, u.role, u.active, u.team_id, t.name as team_name,
              (select count(*)::int from reports r where r.user_id = u.id) as reports
       from users u left join teams t on t.id = u.team_id order by u.name`,
    );
    res.json({ users: rows });
  }),
);

userRoutes.patch(
  '/:id/active',
  asyncHandler(async (req, res) => {
    if (req.params.id === req.authUser!.id) {
      throw new AppError(400, 'Öz hesabını dayandıra bilməzsən.');
    }
    const { rows } = await pool.query(
      `update users set active = not active where id = $1
       returning id, name, email, role, active`,
      [req.params.id],
    );
    if (!rows.length) throw new AppError(404, 'İstifadəçi tapılmadı.');
    await logAudit(req.authUser!.id, 'user_toggled', 'users', req.params.id, { active: rows[0].active });
    res.json({ user: rows[0] });
  }),
);

userRoutes.patch(
  '/:id/team',
  asyncHandler(async (req, res) => {
    const teamId = typeof req.body?.teamId === 'string' ? req.body.teamId : null;
    const { rows } = await pool.query(
      `update users set team_id = $1 where id = $2
       returning id, name, email, role, active, team_id`,
      [teamId, req.params.id],
    );
    if (!rows.length) throw new AppError(404, 'İstifadəçi tapılmadı.');
    if (teamId) {
      await pool.query(
        `insert into team_members (team_id, user_id, status) values ($1, $2, 'active')
         on conflict (team_id, user_id) do update set status = 'active'`,
        [teamId, req.params.id],
      );
    }
    await logAudit(req.authUser!.id, 'user_team_changed', 'users', req.params.id, { teamId });
    res.json({ user: rows[0] });
  }),
);
