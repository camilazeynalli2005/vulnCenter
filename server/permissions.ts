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

export function canAccessReport(user: AccessUser, report: AccessReport, allowedGroupIds: Set<string>): boolean {
  if (report.user_id === user.id) return true;
  // Qrupsuz hesabatlar açıq bildirim sayılır — hər kəs görə bilər.
  if (!report.team_id) return true;
  return allowedGroupIds.has(report.team_id);
}

export async function getAllowedGroupIds(userId: string): Promise<Set<string>> {
  const { rows } = await pool.query(
    `select id as group_id from teams where visibility = 'open'
     union
     select team_id as group_id from team_members where user_id = $1 and status = 'active'`,
    [userId],
  );
  return new Set(rows.map((row: { group_id: string }) => row.group_id));
}

export async function getGroupRole(teamId: string, userId: string): Promise<'owner' | 'member' | null> {
  const { rows } = await pool.query(
    `select role_in_team from team_members where team_id = $1 and user_id = $2 and status = 'active'`,
    [teamId, userId],
  );
  return rows[0]?.role_in_team ?? null;
}

export async function requireReportAccess(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { rows } = await pool.query('select id, user_id, team_id from reports where id = $1', [req.params.id]);
    if (!rows.length) {
      res.status(404).json({ error: 'Hesabat tapılmadı.' });
      return;
    }
    const allowed = await getAllowedGroupIds(req.authUser!.id);
    if (!canAccessReport(req.authUser!, rows[0], allowed)) {
      res.status(403).json({ error: 'Bu hesabata icazəniz yoxdur.' });
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}
