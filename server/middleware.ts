import type { NextFunction, Request, Response } from 'express';
import { COOKIE, verifyToken } from './auth';
import { pool } from './db';
import { env } from './env';

export interface AuthUser {
  id: string;
  name: string;
  initials: string;
  role: 'admin' | 'user';
  avatarUrl?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      cookies: Record<string, string>;
      authUser?: AuthUser;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const claims = verifyToken(req.cookies?.[COOKIE.access], env.JWT_SECRET);
  if (!claims) {
    res.status(401).json({ error: 'Giriş tələb olunur.' });
    return;
  }
  try {
    const { rows } = await pool.query(
      'select id, name, initials, role, active, email_verified, avatar_url from users where id = $1',
      [claims.id],
    );
    const user = rows[0];
    if (!user || !user.active) {
      res.status(401).json({ error: 'Hesap aktiv deyil.' });
      return;
    }
    if (!user.email_verified) {
      res.status(403).json({ error: 'E-poçt təsdiqlənməyib.' });
      return;
    }
    req.authUser = { id: user.id, name: user.name, initials: user.initials, role: user.role, avatarUrl: user.avatar_url };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.authUser?.role !== 'admin') {
    res.status(403).json({ error: 'Bu əməliyyat üçün admin icazəsi tələb olunur.' });
    return;
  }
  next();
}
