import { Router } from 'express';
import type { Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { logAudit } from '../audit';
import {
  clearCookies,
  COOKIE,
  hashPassword,
  hashRefresh,
  hashToken,
  issueCookies,
  newToken,
  signToken,
  verifyPassword,
  verifyToken,
  type Role,
} from '../auth';
import { pool } from '../db';
import { env } from '../env';
import {
  AppError,
  asyncHandler,
  loginSchema,
  mfaSchema,
  mfaVerifySchema,
  parseOrThrow,
  registerSchema,
  resetPasswordSchema,
} from '../http';
import { mailEnabled, sendMail } from '../mail';
import { requireAuth } from '../middleware';
import { generateMfaSecret, mfaQrDataUrl, verifyMfaCode } from '../mfa';

export const authRoutes = Router();

const limiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Çox fazla cəhd. Bir az gözləyin.' },
});

interface SessionUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: Role;
  active: boolean;
  email_verified: boolean;
  mfa_enabled: boolean;
  mfa_secret?: string | null;
}

function publicUser(user: SessionUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    initials: user.initials,
    role: user.role,
    active: user.active,
    emailVerified: user.email_verified,
    mfaEnabled: user.mfa_enabled,
  };
}

async function issueSession(res: Response, user: SessionUser): Promise<void> {
  const claims = { id: user.id, role: user.role };
  const access = signToken(claims, env.JWT_SECRET, '15m');
  const refresh = signToken(claims, env.JWT_SECRET, '30d');
  await pool.query('update users set refresh_hash = $1 where id = $2', [hashRefresh(refresh), user.id]);
  issueCookies(res, access, refresh, env.NODE_ENV === 'production');
}

function initialsFor(name: string): string {
  return name.trim().split(/\s+/).map(part => part[0] ?? '').join('').slice(0, 2).toLocaleUpperCase('az-AZ') || 'VC';
}

async function createToken(userId: string, kind: 'verify' | 'reset' | 'mfa', minutes: number): Promise<string> {
  const token = newToken();
  await pool.query(
    `insert into email_tokens (user_id, kind, token_hash, expires_at)
     values ($1, $2, $3, now() + make_interval(mins => $4))`,
    [userId, kind, hashToken(token), minutes],
  );
  return token;
}

async function consumeToken(token: string, kind: 'verify' | 'reset' | 'mfa') {
  const { rows } = await pool.query(
    `select * from email_tokens
     where token_hash = $1 and kind = $2 and used_at is null and expires_at > now()`,
    [hashToken(token), kind],
  );
  if (!rows.length) throw new AppError(400, 'Token etibarsız və ya müddəti keçib.');
  await pool.query('update email_tokens set used_at = now() where id = $1', [rows[0].id]);
  return rows[0];
}

const appUrl = () => env.APP_URL || 'http://localhost:3000';

authRoutes.post(
  '/register',
  limiter,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(registerSchema, req.body);
    const exists = await pool.query('select id from users where lower(email) = lower($1)', [input.email]);
    if (exists.rowCount) throw new AppError(409, 'Bu e-posta adresi artıq qeydiyyatlıdır.');

    // Admin hesabı kurulum sırasında SQL ilə yaradılır; açıq qeydiyyat heç vaxt admin vermir.
    const role: Role = 'user';
    const passwordHash = await hashPassword(input.password);
    const verified = !mailEnabled();

    const { rows } = await pool.query(
      `insert into users (name, email, password_hash, role, initials, email_verified)
       values ($1, $2, $3, $4, $5, $6)
       returning id, name, email, initials, role, active, email_verified, mfa_enabled`,
      [input.name, input.email, passwordHash, role, initialsFor(input.name), verified],
    );

    if (!verified) {
      const token = await createToken(rows[0].id, 'verify', 60 * 72);
      await sendMail(input.email, 'VulnCENTER — e-poçt təsdiqi', `${appUrl()}/verify?token=${token}`);
    }

    await logAudit(rows[0].id, 'register', 'users', rows[0].id, { role });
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
      `select id, name, email, initials, role, active, email_verified, mfa_enabled, mfa_secret, password_hash
       from users where lower(email) = lower($1)`,
      [input.email],
    );
    const user = rows[0];
    if (!user || !(await verifyPassword(input.password, user.password_hash))) {
      throw new AppError(401, 'E-posta və ya şifrə yanlış.');
    }
    if (!user.active) throw new AppError(403, 'Hesap dayandırılıb.');
    if (!user.email_verified) throw new AppError(403, 'E-poçt adresinizi təsdiqləyin.');

    if (user.mfa_enabled) {
      const token = await createToken(user.id, 'mfa', 5);
      await logAudit(user.id, 'mfa_challenge', 'users', user.id);
      res.json({ mfaRequired: true, token });
      return;
    }

    await logAudit(user.id, 'login', 'users', user.id);
    await issueSession(res, user);
    res.json({ user: publicUser(user) });
  }),
);

authRoutes.post('/logout', asyncHandler(async (req, res) => {
  // Access token bitmiş olsa belə refresh çerezi serverdə etibarsızlaşdırılmalıdır.
  const refresh = req.cookies?.[COOKIE.refresh];
  const claims = verifyToken(refresh, env.JWT_SECRET);
  const userId = claims?.id ?? req.authUser?.id;
  if (userId) {
    await pool.query('update users set refresh_hash = null where id = $1', [userId]);
    await logAudit(userId, 'logout', 'users', userId);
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
      throw new AppError(401, 'Oturum etibarsızdır.');
    }

    await issueSession(res, user);
    res.json({ user: publicUser(user) });
  }),
);

authRoutes.get(
  '/verify',
  asyncHandler(async (req, res) => {
    const token = String(req.query.token ?? '');
    const record = await consumeToken(token, 'verify');
    await pool.query('update users set email_verified = true where id = $1', [record.user_id]);
    await logAudit(record.user_id, 'email_verified', 'users', record.user_id);
    res.json({ ok: true });
  }),
);

authRoutes.post(
  '/resend-verification',
  limiter,
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email ?? '').trim();
    const { rows } = await pool.query('select id, email, email_verified from users where lower(email) = lower($1)', [email]);
    const user = rows[0];
    if (user && !user.email_verified) {
      const token = await createToken(user.id, 'verify', 60 * 72);
      await sendMail(user.email, 'VulnCENTER — e-poçt təsdiqi', `${appUrl()}/verify?token=${token}`);
    }
    res.json({ ok: true });
  }),
);

authRoutes.post(
  '/forgot',
  limiter,
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email ?? '').trim();
    const { rows } = await pool.query('select id, email from users where lower(email) = lower($1)', [email]);
    if (rows[0]) {
      const token = await createToken(rows[0].id, 'reset', 60);
      await sendMail(rows[0].email, 'VulnCENTER — şifrə sıfırlama', `${appUrl()}/reset?token=${token}`);
    }
    res.json({ ok: true });
  }),
);

authRoutes.post(
  '/reset',
  limiter,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(resetPasswordSchema, req.body);
    const record = await consumeToken(input.token, 'reset');
    const passwordHash = await hashPassword(input.password);
    await pool.query('update users set password_hash = $1, refresh_hash = null where id = $2', [passwordHash, record.user_id]);
    await logAudit(record.user_id, 'password_reset', 'users', record.user_id);
    res.json({ ok: true });
  }),
);

authRoutes.post(
  '/mfa/setup',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const { rows } = await pool.query('select email from users where id = $1', [user.id]);
    const { secret, uri } = generateMfaSecret(rows[0]?.email ?? user.name);
    await pool.query('update users set mfa_secret = $1, mfa_enabled = false where id = $2', [secret, user.id]);
    res.json({ secret, uri, qr: await mfaQrDataUrl(uri) });
  }),
);

authRoutes.post(
  '/mfa/enable',
  requireAuth,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(mfaSchema, req.body);
    const { rows } = await pool.query('select mfa_secret from users where id = $1', [req.authUser!.id]);
    if (!rows[0]?.mfa_secret || !verifyMfaCode(rows[0].mfa_secret, input.code)) {
      throw new AppError(400, 'Doğrulama kodu yanlış.');
    }
    await pool.query('update users set mfa_enabled = true where id = $1', [req.authUser!.id]);
    await logAudit(req.authUser!.id, 'mfa_enabled', 'users', req.authUser!.id);
    res.json({ ok: true });
  }),
);

authRoutes.post(
  '/mfa/disable',
  requireAuth,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(mfaSchema, req.body);
    const { rows } = await pool.query('select mfa_secret from users where id = $1', [req.authUser!.id]);
    if (!rows[0]?.mfa_secret || !verifyMfaCode(rows[0].mfa_secret, input.code)) {
      throw new AppError(400, 'Doğrulama kodu yanlış.');
    }
    await pool.query('update users set mfa_enabled = false, mfa_secret = null where id = $1', [req.authUser!.id]);
    await logAudit(req.authUser!.id, 'mfa_disabled', 'users', req.authUser!.id);
    res.json({ ok: true });
  }),
);

authRoutes.post(
  '/mfa/verify',
  limiter,
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(mfaVerifySchema, req.body);
    const record = await consumeToken(input.token, 'mfa');
    const { rows } = await pool.query(
      `select id, name, email, initials, role, active, email_verified, mfa_enabled, mfa_secret
       from users where id = $1`,
      [record.user_id],
    );
    const user = rows[0];
    if (!user || !user.mfa_enabled || !user.mfa_secret || !verifyMfaCode(user.mfa_secret, input.code)) {
      throw new AppError(400, 'Doğrulama kodu yanlış.');
    }
    await logAudit(user.id, 'login_mfa', 'users', user.id);
    await issueSession(res, user);
    res.json({ user: publicUser(user) });
  }),
);
