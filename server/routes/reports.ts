import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { pool } from '../db';
import { AppError, asyncHandler, parseOrThrow, reportSchema, statusSchema } from '../http';
import { requireAdmin } from '../middleware';

export const reportRoutes = Router();

reportRoutes.get(
  '/',
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const isAdmin = user.role === 'admin';
    const query = isAdmin
      ? 'select * from reports order by id desc'
      : 'select * from reports where user_id = $1 order by id desc';
    const { rows } = await pool.query(query, isAdmin ? [] : [user.id]);
    res.json({ reports: rows });
  }),
);

reportRoutes.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(reportSchema, req.body);
    const user = req.authUser!;
    const id = `CG-${new Date().getFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const { rows } = await pool.query(
      `insert into reports
         (id, title, category, severity, status, owner, initials, updated, description, user_id)
       values ($1, $2, $3, $4, 'Açıq', $5, $6, 'İndi', $7, $8)
       returning *`,
      [id, input.title, input.category, input.severity, user.name, user.initials, input.description, user.id],
    );
    res.status(201).json({ report: rows[0] });
  }),
);

reportRoutes.patch(
  '/:id/status',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(statusSchema, req.body);
    const { rows } = await pool.query(
      "update reports set status = $1, updated = 'İndi' where id = $2 returning *",
      [input.status, req.params.id],
    );
    if (!rows.length) throw new AppError(404, 'Hesabat tapılmadı.');
    res.json({ report: rows[0] });
  }),
);

reportRoutes.post(
  '/:id/priority',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const exists = await pool.query('select id from reports where id = $1', [req.params.id]);
    if (!exists.rowCount) throw new AppError(404, 'Hesabat tapılmadı.');

    const current = await pool.query('select report_id from priorities where report_id = $1', [req.params.id]);
    if (current.rowCount) {
      await pool.query('delete from priorities where report_id = $1', [req.params.id]);
    } else {
      await pool.query('insert into priorities (report_id) values ($1)', [req.params.id]);
    }

    const priority = (await pool.query('select report_id from priorities order by report_id')).rows.map(
      (row: { report_id: string }) => row.report_id,
    );
    res.json({ priority });
  }),
);
