import { Router } from 'express';
import { pool } from '../db';
import { asyncHandler } from '../http';
import { requireAuth } from '../middleware';

export const bootstrapRoutes = Router();

bootstrapRoutes.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const isAdmin = user.role === 'admin';

    const reportQuery = isAdmin
      ? `select id, title, category, severity, status, owner, initials, updated, description,
                asset, cve, cvss, assignee_id, due_date, evidence, retest_status
         from reports order by id desc`
      : `select id, title, category, severity, status, owner, initials, updated, description,
                asset, cve, cvss, assignee_id, due_date, evidence, retest_status
         from reports where user_id = $1 order by id desc`;
    const reports = (await pool.query(reportQuery, isAdmin ? [] : [user.id])).rows;

    const priority = (await pool.query('select report_id from priorities')).rows.map(
      (row: { report_id: string }) => row.report_id,
    );

    const checkRows = (await pool.query(
      'select key, checked from checks where user_id = $1',
      [user.id],
    )).rows;
    const checks: Record<string, boolean> = {};
    for (const row of checkRows) checks[row.key] = row.checked;

    const users = isAdmin
      ? (await pool.query(
          `select u.id, u.name, u.email, u.role, u.active,
                  (select count(*)::int from reports r where r.user_id = u.id) as reports
           from users u order by u.name`,
        )).rows
      : [];

    res.json({ reports, priority, checks, users, me: user });
  }),
);
