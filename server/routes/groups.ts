import { Router } from 'express';
import { logAudit } from '../audit';
import { pool } from '../db';
import { AppError, asyncHandler } from '../http';
import { requireAuth } from '../middleware';
import { getGroupRole } from '../permissions';

export const groupRoutes = Router();
groupRoutes.use(requireAuth);

groupRoutes.get(
  '/',
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query(
      `select t.id, t.name, t.visibility, t.description, t.owner_id,
              (select count(*)::int from team_members m where m.team_id = t.id and m.status = 'active') as members,
              (select m.role_in_team from team_members m where m.team_id = t.id and m.user_id = $1 and m.status = 'active') as my_role,
              (select m.status from team_members m where m.team_id = t.id and m.user_id = $1) as my_status,
              u.name as owner_name
       from teams t left join users u on u.id = t.owner_id
       where t.visibility = 'open' or exists (
         select 1 from team_members m where m.team_id = t.id and m.user_id = $1
       )
       order by t.name`,
      [req.authUser!.id],
    );
    res.json({ groups: rows });
  }),
);

groupRoutes.post(
  '/',
  asyncHandler(async (req, res) => {
    const name = String(req.body?.name ?? '').trim().slice(0, 80);
    if (!name) throw new AppError(400, 'Qrup adı boş ola bilməz.');
    const visibility = req.body?.visibility === 'closed' ? 'closed' : 'open';
    const description = String(req.body?.description ?? '').trim().slice(0, 300);
    const { rows } = await pool.query(
      `insert into teams (name, visibility, description, owner_id)
       values ($1, $2, $3, $4) returning id, name, visibility, description, owner_id`,
      [name, visibility, description, req.authUser!.id],
    );
    await pool.query(
      `insert into team_members (team_id, user_id, role_in_team, status) values ($1, $2, 'owner', 'active')`,
      [rows[0].id, req.authUser!.id],
    );
    await logAudit(req.authUser!.id, 'group_created', 'teams', rows[0].id, { name, visibility });
    res.status(201).json({ group: rows[0] });
  }),
);

groupRoutes.post(
  '/:id/join',
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query('select visibility from teams where id = $1', [req.params.id]);
    if (!rows.length) throw new AppError(404, 'Qrup tapılmadı.');
    const status = rows[0].visibility === 'open' ? 'active' : 'pending';
    await pool.query(
      `insert into team_members (team_id, user_id, status) values ($1, $2, $3)
       on conflict (team_id, user_id) do update set status = excluded.status`,
      [req.params.id, req.authUser!.id, status],
    );
    await logAudit(req.authUser!.id, status === 'active' ? 'group_joined' : 'group_join_requested', 'teams', req.params.id);
    res.json({ status });
  }),
);

groupRoutes.get(
  '/:id/members',
  asyncHandler(async (req, res) => {
    const role = await getGroupRole(req.params.id, req.authUser!.id);
    if (!role) throw new AppError(403, 'Bu qrupun üzvü deyilsiniz.');
    const { rows } = await pool.query(
      `select m.user_id, u.name, u.email, m.role_in_team, m.status, m.joined_at
       from team_members m join users u on u.id = m.user_id
       where m.team_id = $1 order by m.status, u.name`,
      [req.params.id],
    );
    res.json({ members: rows });
  }),
);

groupRoutes.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    if (await getGroupRole(req.params.id, req.authUser!.id) !== 'owner') throw new AppError(403, 'Yalnız qrup sahibi dəyişə bilər.');
    const name = String(req.body?.name ?? '').trim().slice(0, 80);
    const visibility = req.body?.visibility === 'closed' ? 'closed' : 'open';
    const description = String(req.body?.description ?? '').trim().slice(0, 300);
    const { rows } = await pool.query(
      'update teams set name = $1, visibility = $2, description = $3 where id = $4 returning id, name, visibility, description',
      [name, visibility, description, req.params.id],
    );
    if (!rows.length) throw new AppError(404, 'Qrup tapılmadı.');
    await logAudit(req.authUser!.id, 'group_updated', 'teams', req.params.id, { visibility });
    res.json({ group: rows[0] });
  }),
);

groupRoutes.patch(
  '/:id/members/:userId',
  asyncHandler(async (req, res) => {
    if (await getGroupRole(req.params.id, req.authUser!.id) !== 'owner') throw new AppError(403, 'Yalnız qrup sahibi rolleri dəyişə bilər.');
    const status = req.body?.status === 'active' || req.body?.status === 'pending' ? req.body.status : 'active';
    const roleInTeam = req.body?.roleInTeam === 'owner' ? 'owner' : 'member';
    if (req.params.userId === req.authUser!.id && roleInTeam !== 'owner') {
      throw new AppError(400, 'Özünüzü sahiblikdən çıxara bilməzsiniz.');
    }
    const { rows } = await pool.query(
      `update team_members set status = $1, role_in_team = $2
       where team_id = $3 and user_id = $4 returning user_id, role_in_team, status`,
      [status, roleInTeam, req.params.id, req.params.userId],
    );
    if (!rows.length) throw new AppError(404, 'Üzv tapılmadı.');
    await logAudit(req.authUser!.id, 'group_member_updated', 'teams', req.params.id, { userId: req.params.userId, roleInTeam, status });
    res.json({ member: rows[0] });
  }),
);

groupRoutes.delete(
  '/:id/members/:userId',
  asyncHandler(async (req, res) => {
    const role = await getGroupRole(req.params.id, req.authUser!.id);
    if (!role) throw new AppError(403, 'Bu qrupun üzvü deyilsiniz.');
    if (role !== 'owner' && req.params.userId !== req.authUser!.id) throw new AppError(403, 'Yalnız sahibi başqa üzvü çıxara bilər.');
    if (req.params.userId === req.authUser!.id && role === 'owner') throw new AppError(400, 'Qrup sahibi qrupu tərk edə bilməz; qrupu silin.');
    await pool.query('delete from team_members where team_id = $1 and user_id = $2', [req.params.id, req.params.userId]);
    await logAudit(req.authUser!.id, 'group_member_removed', 'teams', req.params.id, { userId: req.params.userId });
    res.json({ ok: true });
  }),
);

groupRoutes.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    if (await getGroupRole(req.params.id, req.authUser!.id) !== 'owner') throw new AppError(403, 'Yalnız qrup sahibi silə bilər.');
    await pool.query('delete from teams where id = $1', [req.params.id]);
    await logAudit(req.authUser!.id, 'group_deleted', 'teams', req.params.id);
    res.json({ ok: true });
  }),
);
