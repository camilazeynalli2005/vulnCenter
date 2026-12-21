import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { logAudit } from '../audit';
import { pool } from '../db';
import {
  AppError,
  asyncHandler,
  commentSchema,
  detailsSchema,
  parseOrThrow,
  reportSchema,
  retestSchema,
  statusSchema,
} from '../http';
import { requireAdmin } from '../middleware';
import { notifyReportChange, syncJira } from '../notify';
import { getAllowedGroupIds, requireReportAccess } from '../permissions';
import { slaStatus } from '../sla';

export const reportRoutes = Router();

const REPORT_COLUMNS = `id, title, category, severity, status, owner, initials, updated, description,
  asset, cve, cvss, assignee_id, team_id, due_date, evidence, retest_status, sla_status`;

reportRoutes.get(
  '/',
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const allowed = [...await getAllowedGroupIds(user.id)];
    const team = typeof req.query.team === 'string' && req.query.team ? req.query.team : null;
    const conditions = ['(team_id is null or user_id = $1 or team_id = any($2::uuid[]))'];
    const values: unknown[] = [user.id, allowed];
    if (team) { values.push(team); conditions.push(`team_id = $${values.length}`); }
    const { rows } = await pool.query(`select ${REPORT_COLUMNS} from reports where ${conditions.join(' and ')} order by id desc`, values);
    res.json({ reports: rows });
  }),
);

reportRoutes.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(reportSchema, req.body);
    const user = req.authUser!;
    const id = `CG-${new Date().getFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const allowed = await getAllowedGroupIds(user.id);
    if (input.groupId && !allowed.has(input.groupId)) {
      throw new AppError(403, 'Bu qrupa hesabat göndərə bilməzsiniz.');
    }
    const ownTeam = await pool.query('select team_id from users where id = $1', [user.id]);
    const fallback = ownTeam.rows[0]?.team_id;
    const teamId = input.groupId || (fallback && allowed.has(fallback) ? fallback : null);
    const { rows } = await pool.query(
      `insert into reports
         (id, title, category, severity, status, owner, initials, updated, description,
          asset, cve, cvss, due_date, user_id, team_id, sla_status)
       values ($1, $2, $3, $4, 'Açıq', $5, $6, 'İndi', $7, $8, $9, $10, $11, $12, $13, $14)
       returning ${REPORT_COLUMNS}`,
      [id, input.title, input.category, input.severity, user.name, user.initials, input.description,
        input.asset, input.cve, input.cvss, input.dueDate || null, user.id, teamId,
        slaStatus(input.dueDate, 'Açıq')],
    );
    await logAudit(user.id, 'report_created', 'reports', id, { severity: input.severity });
    void syncJira(id);
    res.status(201).json({ report: rows[0] });
  }),
);

reportRoutes.patch(
  '/:id/status',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(statusSchema, req.body);
    const before = await pool.query('select status, due_date from reports where id = $1', [req.params.id]);
    if (!before.rowCount) throw new AppError(404, 'Hesabat tapılmadı.');
    const { rows } = await pool.query(
      "update reports set status = $1, sla_status = $2, updated = 'İndi' where id = $3 returning *",
      [input.status, slaStatus(before.rows[0].due_date, input.status), req.params.id],
    );
    await pool.query(
      'insert into status_history (report_id, user_id, from_status, to_status) values ($1,$2,$3,$4)',
      [req.params.id, req.authUser!.id, before.rows[0].status, input.status],
    );
    await logAudit(req.authUser!.id, 'status_changed', 'reports', req.params.id, { from: before.rows[0].status, to: input.status });
    void notifyReportChange(req.params.id, `Status dəyişildi: ${input.status}`);
    res.json({ report: rows[0] });
  }),
);

reportRoutes.patch(
  '/:id/details',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(detailsSchema, req.body);
    const current = await pool.query('select status from reports where id = $1', [req.params.id]);
    if (!current.rowCount) throw new AppError(404, 'Hesabat tapılmadı.');
    const { rows } = await pool.query(
      `update reports set
         asset = $1, cve = $2, cvss = $3, due_date = $4, assignee_id = $5,
         evidence = $6, retest_status = $7, team_id = $8, sla_status = $9, updated = 'İndi'
       where id = $10 returning ${REPORT_COLUMNS}`,
      [input.asset, input.cve, input.cvss, input.dueDate || null, input.assigneeId || null,
        input.evidence, input.retestStatus, input.teamId || null,
        slaStatus(input.dueDate, current.rows[0].status), req.params.id],
    );
    if (!rows.length) throw new AppError(404, 'Hesabat tapılmadı.');
    await logAudit(req.authUser!.id, 'report_details', 'reports', req.params.id);
    res.json({ report: rows[0] });
  }),
);

reportRoutes.get(
  '/:id/comments',
  requireReportAccess,
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query(
      `select c.id, c.body, c.created_at, u.name as author, u.initials
       from comments c join users u on u.id = c.user_id
       where c.report_id = $1 order by c.created_at`,
      [req.params.id],
    );
    res.json({ comments: rows });
  }),
);

reportRoutes.post(
  '/:id/comments',
  requireReportAccess,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(commentSchema, req.body);
    const exists = await pool.query('select id from reports where id = $1', [req.params.id]);
    if (!exists.rowCount) throw new AppError(404, 'Hesabat tapılmadı.');
    const { rows } = await pool.query(
      `insert into comments (report_id, user_id, body) values ($1,$2,$3)
       returning id, body, created_at`,
      [req.params.id, req.authUser!.id, input.body],
    );
    await logAudit(req.authUser!.id, 'comment_added', 'reports', req.params.id);
    res.status(201).json({ comment: rows[0] });
  }),
);

reportRoutes.post(
  '/:id/retest',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(retestSchema, req.body);
    const current = await pool.query('select due_date from reports where id = $1', [req.params.id]);
    if (!current.rowCount) throw new AppError(404, 'Hesabat tapılmadı.');
    const resultingStatus = input.passed ? 'Həll edildi' : 'Araşdırılır';
    const { rows } = await pool.query(
      `update reports set retest_status = $1, status = $2, sla_status = $3, updated = 'İndi'
       where id = $4 returning ${REPORT_COLUMNS}`,
      [input.passed ? 'Təsdiqləndi' : 'Uğursuz', resultingStatus,
        slaStatus(current.rows[0].due_date, resultingStatus), req.params.id],
    );
    if (!rows.length) throw new AppError(404, 'Hesabat tapılmadı.');
    await pool.query(
      'insert into status_history (report_id, user_id, from_status, to_status) values ($1,$2,$3,$4)',
      [req.params.id, req.authUser!.id, 'Yenidən yoxlama', rows[0].status],
    );
    await logAudit(req.authUser!.id, 'retest', 'reports', req.params.id, { passed: input.passed });
    void notifyReportChange(req.params.id, 'Yenidən yoxlama tamamlandı');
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
    await logAudit(req.authUser!.id, 'priority_toggled', 'reports', req.params.id);

    const priority = (await pool.query('select report_id from priorities order by report_id')).rows.map(
      (row: { report_id: string }) => row.report_id,
    );
    res.json({ priority });
  }),
);
