import { Router } from 'express';
import { pool } from '../db';
import { asyncHandler } from '../http';
import { getAllowedGroupIds } from '../permissions';

export const statsRoutes = Router();

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

statsRoutes.get(
  '/activity',
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const allowed = [...await getAllowedGroupIds(user.id)];
    const reportScope = ' and (team_id is null or user_id = $1 or team_id = any($2::uuid[]))';
    // status_history ve reports tablolarının ikisinde de user_id var: join'de r. ile nitelemek gerekir.
    const mttrScope = ' and (r.team_id is null or r.user_id = $1 or r.team_id = any($2::uuid[]))';
    const params: unknown[] = [user.id, allowed];
    const { rows } = await pool.query(
      `select date_trunc('day', created_at)::date as day, count(*)::int as count
       from reports
       where created_at >= (current_date - interval '13 days')${reportScope}
       group by 1`,
      params,
    );

    const byDay = new Map<string, number>();
    for (const row of rows) byDay.set(String(row.day).slice(0, 10), row.count);

    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      return {
        label: date.toLocaleDateString('az-AZ', { day: 'numeric', month: 'short' }),
        count: byDay.get(dateKey(date)) ?? 0,
      };
    });

    let previous = 0;
    for (let offset = 7; offset < 14; offset += 1) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - offset);
      previous += byDay.get(dateKey(date)) ?? 0;
    }

    const current = days.reduce((total, day) => total + day.count, 0);
    const changePercent = previous > 0
      ? Math.round(((current - previous) / previous) * 100)
      : current > 0 ? 100 : 0;

    let mttrHours = 0;
    try {
      const mttrRows = await pool.query(
        `select avg(extract(epoch from (h.created_at - r.created_at)) / 3600)::int as hours
         from status_history h join reports r on r.id = h.report_id
         where h.to_status = 'Həll edildi'${mttrScope}`,
        params,
      );
      mttrHours = mttrRows.rows[0]?.hours ?? 0;
    } catch {
      // status_history hələ yoxdursa pano yenə də işləyir.
    }

    res.json({ days, current, previous, changePercent, mttrHours });
  }),
);
