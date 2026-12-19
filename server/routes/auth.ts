import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  clearCookies,
  COOKIE,
  hashPassword,
  hashRefresh,
  issueCookies,
  signToken,
  verifyPassword,
  verifyToken,
  type Role,
} from '../auth';
import { pool } from '../db';
import { env } from '../env';
import { AppError, asyncHandler, loginSchema, parseOrThrow, registerSchema } from '../http';
import { requireAuth } from '../middleware';

export const authRoutes = Router();

const limiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Çok fazla deneme. Biraz bekleyin.' },
});

interface SessionUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: Role;
  active: boolean;
}

function publicUser(user: SessionUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    initials: user.initials,
    role: user.role,
    active: user.active,
  };
}

async function issueSession(res: import('express').Response, user: SessionUser): Promise<void> {
  const claims = { id: user.id, role: user.role };
  const access = signToken(claims, env.JWT_SECRET, '15m');
  const refresh = signToken(claims, env.JWT_SECRET, '30d');
  await pool.query('update users set refresh_hash = $1 where id = $2', [hashRefresh(refresh), user.id]);
  issueCookies(res, access, refresh, env.NODE_ENV === 'production');
}

function initialsFor(name: string): string {
  return name.trim().split(/\s+/).map(part => part[0] ?? '').join('').slice(0, 2).toLocaleUpperCase('az-AZ') || 'CG';
}

authRoutes.post(
  '/register',
  limiter,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(registerSchema, req.body);
    const exists = await pool.query('select id from users where lower(email) = lower($1)', [input.email]);
    if (exists.rowCount) throw new AppError(409, 'Bu e-posta adresi zaten kayıtlı.');

    const count = await pool.query('select count(*)::int as n from users');
    const role: Role = count.rows[0].n === 0 ? 'admin' : 'user';
    const passwordHash = await hashPassword(input.password);

    const { rows } = await pool.query(
      `insert into users (name, email, password_hash, role, initials)
       values ($1, $2, $3, $4, $5)
       returning id, name, email, initials, role, active`,
      [input.name, input.email, passwordHash, role, initialsFor(input.name)],
    );

    await issueSession(res, rows[0]);
    res.status(201).json({ user: publicUser(rows[0]) });
  }),
);

authRoutes.post(
  '/login',
  limiter,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(loginSchema, req.body);
    const { rows } = await pool.query(
      'select id, name, email, initials, role, active, password_hash from users where lower(email) = lower($1)',
      [input.email],
    );
    const user = rows[0];
    if (!user || !(await verifyPassword(input.password, user.password_hash))) {
      throw new AppError(401, 'E-posta veya şifre hatalı.');
    }
    if (!user.active) throw new AppError(403, 'Hesap dayandırılıb.');

    await issueSession(res, user);
    res.json({ user: publicUser(user) });
  }),
);

authRoutes.post('/logout', asyncHandler(async (req, res) => {
  if (req.authUser) {
    await pool.query('update users set refresh_hash = null where id = $1', [req.authUser.id]);
  }
  clearCookies(res, env.NODE_ENV === 'production');
  res.json({ ok: true });
}));

authRoutes.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.authUser });
});

authRoutes.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[COOKIE.refresh];
    const claims = verifyToken(token, env.JWT_SECRET);
    if (!claims) throw new AppError(401, 'Oturum süresi doldu.');

    const { rows } = await pool.query(
      'select id, name, email, initials, role, active, refresh_hash from users where id = $1',
      [claims.id],
    );
    const user = rows[0];
    if (!user || !user.active || user.refresh_hash !== hashRefresh(token)) {
      throw new AppError(401, 'Oturum geçersiz.');
    }

    await issueSession(res, user);
    res.json({ user: publicUser(user) });
  }),
);
