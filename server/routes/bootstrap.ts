import { Router } from 'express';
import { pool } from '../db';
import { asyncHandler } from '../http';
import { requireAuth } from '../middleware';
import { getAllowedGroupIds } from '../permissions';

export const bootstrapRoutes = Router();

bootstrapRoutes.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const isAdmin = user.role === 'admin';
    const allowed = [...await getAllowedGroupIds(user.id)];
    const scope = '(team_id is null or user_id = $1 or team_id = any($2::uuid[]))';

    const reports = (await pool.query(
      `select id, title, category, severity, status, owner, initials, updated, description,
              asset, cve, cvss, assignee_id, team_id, due_date, evidence, retest_status, sla_status
       from reports where ${scope} order by id desc`,
      [user.id, allowed],
    )).rows;

    const priority = (await pool.query(
      `select p.report_id from priorities p join reports r on r.id = p.report_id
       where ${scope} order by p.report_id`,
      [user.id, allowed],
    )).rows.map((row: { report_id: string }) => row.report_id);

    const checkRows = (await pool.query(
      'select key, checked from checks where user_id = $1',
      [user.id],
    )).rows;
    const checks: Record<string, boolean> = {};
    for (const row of checkRows) checks[row.key] = row.checked;

    const users = isAdmin
      ? (await pool.query(
          `select u.id, u.name, u.email, u.role, u.active, u.team_id, t.name as team_name,
                  (select count(*)::int from reports r where r.user_id = u.id) as reports
           from users u left join teams t on t.id = u.team_id order by u.name`,
        )).rows
      : [];

    const teams = (await pool.query(
      `select t.id, t.name, t.visibility,
              (select count(*)::int from team_members m where m.team_id = t.id and m.status = 'active') as members
       from teams t
       where t.visibility = 'open' or exists (
         select 1 from team_members m where m.team_id = t.id and m.user_id = $1
       )
       order by t.name`,
      [user.id],
    )).rows;

    res.json({ reports, priority, checks, users, teams, me: user });
  }),
);
