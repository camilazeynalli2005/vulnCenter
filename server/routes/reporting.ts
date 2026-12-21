import { Router, type Request } from 'express';
import * as PDFDocument from 'pdfkit';
import { logAudit } from '../audit';
import { pool } from '../db';
import { AppError, asyncHandler } from '../http';
import { requireAdmin, requireAuth } from '../middleware';
import { getAllowedGroupIds } from '../permissions';

export const reportingRoutes = Router();
reportingRoutes.use(requireAuth);

function reportFilter(req: Request) {
  const { severity, status, from, to, team } = req.query;
  return {
    severity: typeof severity === 'string' && severity !== 'all' ? severity : null,
    status: typeof status === 'string' && status !== 'all' ? status : null,
    from: typeof from === 'string' && from ? from : null,
    to: typeof to === 'string' && to ? to : null,
    team: typeof team === 'string' && team !== 'all' && team ? team : null,
  };
}

async function fetchReports(req: Request) {
  const filters = reportFilter(req);
  const allowed = [...await getAllowedGroupIds(req.authUser!.id)];
  const conditions = ['(r.team_id is null or r.user_id = $1 or r.team_id = any($2::uuid[]))'];
  const values: unknown[] = [req.authUser!.id, allowed];
  if (filters.severity) { values.push(filters.severity); conditions.push(`r.severity = $${values.length}`); }
  if (filters.status) { values.push(filters.status); conditions.push(`r.status = $${values.length}`); }
  if (filters.from) { values.push(filters.from); conditions.push(`r.created_at >= $${values.length}::date`); }
  if (filters.to) { values.push(filters.to); conditions.push(`r.created_at < ($${values.length}::date + interval '1 day')`); }
  if (filters.team) { values.push(filters.team); conditions.push(`r.team_id = $${values.length}`); }
  const { rows } = await pool.query(
    `select r.*, t.name as team_name from reports r left join teams t on t.id = r.team_id
     where ${conditions.join(' and ')} order by r.id desc`,
    values,
  );
  return rows;
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

reportingRoutes.get(
  '/csv',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const reports = await fetchReports(req);
    const header = ['ID', 'Başlıq', 'Kateqoriya', 'Risk', 'Status', 'Müəllif', 'Komanda', 'Varlıq', 'CVE', 'CVSS', 'Son tarix', 'SLA', 'Yenilənib'];
    const lines = [header.map(csvCell).join(',')];
    for (const report of reports) {
      lines.push([report.id, report.title, report.category, report.severity, report.status, report.owner,
        report.team_name, report.asset, report.cve, report.cvss, report.due_date, report.sla_status, report.updated].map(csvCell).join(','));
    }
    await logAudit(req.authUser!.id, 'export_csv', 'reports', undefined, { count: reports.length });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="vulncenter-reports.csv"');
    res.send(`\uFEFF${lines.join('\n')}`);
  }),
);

reportingRoutes.get(
  '/pdf',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const reports = await fetchReports(req);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="vulncenter-reports.pdf"');
    const doc = new PDFDocument.default({ margin: 40, size: 'A4' });
    doc.pipe(res);
    doc.fontSize(20).text('VulnCENTER — Hesabatlar');
    doc.moveDown().fontSize(10).text(`Tarix: ${new Date().toLocaleDateString('az-AZ')}   Ümumi: ${reports.length}`);
    doc.moveDown();
    for (const report of reports) {
      doc.fontSize(12).text(`${report.id} — ${report.title}`);
      doc.fontSize(9).text(`Risk: ${report.severity} | Status: ${report.status} | Kateqoriya: ${report.category} | Müəllif: ${report.owner}`);
      if (report.asset) doc.text(`Varlıq: ${report.asset}`);
      if (report.team_name) doc.text(`Komanda: ${report.team_name}`);
      if (report.cve) doc.text(`CVE: ${report.cve} | CVSS: ${report.cvss ?? '—'} | Son tarix: ${report.due_date ?? '—'}`);
      doc.text(`SLA: ${report.sla_status ?? '—'}`);
      doc.text(report.description || '').moveDown(0.5);
    }
    await logAudit(req.authUser!.id, 'export_pdf', 'reports', undefined, { count: reports.length });
    doc.end();
  }),
);

reportingRoutes.get(
  '/audit',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const { rows } = await pool.query(
      `select a.id, a.action, a.entity, a.entity_id, a.detail, a.created_at, u.name as actor
       from audit_log a left join users u on u.id = a.actor_id
       order by a.created_at desc limit 200`,
    );
    res.json({ entries: rows });
  }),
);

reportingRoutes.get(
  '/views',
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query('select id, name, filters from saved_views where user_id = $1 order by name', [req.authUser!.id]);
    res.json({ views: rows });
  }),
);

reportingRoutes.post(
  '/views',
  asyncHandler(async (req, res) => {
    const name = String(req.body?.name ?? '').trim().slice(0, 60);
    const filters = req.body?.filters ?? {};
    if (!name) throw new AppError(400, 'Görünüm adı boş ola bilməz.');
    const { rows } = await pool.query(
      `insert into saved_views (user_id, name, filters) values ($1,$2,$3::jsonb)
       on conflict (user_id, name) do update set filters = excluded.filters
       returning id, name, filters`,
      [req.authUser!.id, name, JSON.stringify(filters)],
    );
    res.status(201).json({ view: rows[0] });
  }),
);

reportingRoutes.delete(
  '/views/:id',
  asyncHandler(async (req, res) => {
    await pool.query('delete from saved_views where id = $1 and user_id = $2', [req.params.id, req.authUser!.id]);
    res.json({ ok: true });
  }),
);

reportingRoutes.post(
  '/bulk',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids.filter((id: unknown) => typeof id === 'string') : [];
    if (!ids.length) throw new AppError(400, 'Heç bir hesabat seçilmədi.');
    const status = typeof req.body.status === 'string' ? req.body.status : null;
    const priority = req.body.priority === true;
    if (status) {
      await pool.query(`update reports set status = $1, updated = 'İndi' where id = any($2::text[])`, [status, ids]);
    }
    if (priority) {
      await pool.query(`insert into priorities (report_id) select unnest($1::text[]) on conflict do nothing`, [ids]);
    }
    await logAudit(req.authUser!.id, 'bulk_update', 'reports', undefined, { ids, status, priority });
    res.json({ updated: ids.length });
  }),
);
