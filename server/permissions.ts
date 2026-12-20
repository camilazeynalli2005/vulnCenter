import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';

export interface AccessUser {
  id: string;
  role: string;
}

export interface AccessReport {
  id: string;
  user_id: string;
  team_id?: string | null;
}

export function canAccessReport(user: AccessUser, report: AccessReport, userTeamId?: string | null): boolean {
  if (user.role === 'admin') return true;
  if (report.user_id === user.id) return true;
  return Boolean(report.team_id && userTeamId && report.team_id === userTeamId);
}

export async function requireReportAccess(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { rows } = await pool.query('select id, user_id, team_id from reports where id = $1', [req.params.id]);
    if (!rows.length) {
      res.status(404).json({ error: 'Hesabat tapılmadı.' });
      return;
    }
    const user = req.authUser!;
    if (user.role !== 'admin') {
      const team = await pool.query('select team_id from users where id = $1', [user.id]);
      if (!canAccessReport(user, rows[0], team.rows[0]?.team_id)) {
        res.status(403).json({ error: 'Bu hesabata icazəniz yoxdur.' });
        return;
      }
    }
    next();
  } catch (error) {
    next(error);
  }
}
