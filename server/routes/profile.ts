import { Router } from 'express';
import { logAudit } from '../audit';
import { hashPassword, hashToken, newToken, verifyPassword } from '../auth';
import { pool } from '../db';
import { env } from '../env';
import {
  AppError,
  asyncHandler,
  avatarSchema,
  emailChangeSchema,
  parseOrThrow,
  passwordChangeSchema,
  profileSchema,
} from '../http';
import { mailEnabled, sendMail } from '../mail';
import { requireAuth } from '../middleware';
import { verifyMfaCode } from '../mfa';
import { uploadAvatar } from '../storage';

export const profileRoutes = Router();
profileRoutes.use(requireAuth);

profileRoutes.get(
  '/',
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query(
      `select u.id, u.name, u.email, u.initials, u.role, u.active, u.email_verified,
              u.mfa_enabled, u.avatar_url, u.created_at, t.name as team_name
       from users u left join teams t on t.id = u.team_id where u.id = $1`,
      [req.authUser!.id],
    );
    if (!rows.length) throw new AppError(404, 'Profil tapılmadı.');
    res.json({ profile: rows[0] });
  }),
);

profileRoutes.patch(
  '/',
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(profileSchema, req.body);
    const { rows } = await pool.query(
      'update users set name = $1, initials = $2 where id = $3 returning name, initials, avatar_url',
      [input.name, input.initials.toLocaleUpperCase('az-AZ'), req.authUser!.id],
    );
    await logAudit(req.authUser!.id, 'profile_updated', 'users', req.authUser!.id);
    res.json({ profile: rows[0] });
  }),
);

profileRoutes.patch(
  '/email',
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(emailChangeSchema, req.body);
    const { rows } = await pool.query(
      'select password_hash, mfa_enabled, mfa_secret from users where id = $1',
      [req.authUser!.id],
    );
    const user = rows[0];
    const confirmed = user.mfa_enabled
      ? Boolean(user.mfa_secret && verifyMfaCode(user.mfa_secret, input.confirmation))
      : await verifyPassword(input.confirmation, user.password_hash);
    if (!confirmed) throw new AppError(400, 'Təsdiq kodu və ya şifrə yanlış.');

    const exists = await pool.query('select id from users where lower(email) = lower($1) and id <> $2', [input.email, req.authUser!.id]);
    if (exists.rowCount) throw new AppError(409, 'Bu e-posta artıq istifadə olunur.');

    const verified = !mailEnabled();
    await pool.query('update users set email = $1, email_verified = $2 where id = $3', [input.email, verified, req.authUser!.id]);

    if (!verified) {
      const token = newToken();
      await pool.query(
        `insert into email_tokens (user_id, kind, token_hash, expires_at)
         values ($1, 'verify', $2, now() + make_interval(hours => 72))`,
        [req.authUser!.id, hashToken(token)],
      );
      await sendMail(input.email, 'VulnCENTER — e-poçt təsdiqi', `${env.APP_URL || 'http://localhost:3000'}/verify?token=${token}`);
    }

    await logAudit(req.authUser!.id, 'email_changed', 'users', req.authUser!.id);
    res.json({ email: input.email, emailVerified: verified });
  }),
);

profileRoutes.patch(
  '/password',
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(passwordChangeSchema, req.body);
    const { rows } = await pool.query('select password_hash from users where id = $1', [req.authUser!.id]);
    if (!(await verifyPassword(input.currentPassword, rows[0]?.password_hash ?? ''))) {
      throw new AppError(400, 'Mevcut şifrə yanlış.');
    }
    const passwordHash = await hashPassword(input.newPassword);
    await pool.query('update users set password_hash = $1, refresh_hash = null where id = $2', [passwordHash, req.authUser!.id]);
    await logAudit(req.authUser!.id, 'password_changed', 'users', req.authUser!.id);
    res.json({ ok: true });
  }),
);

profileRoutes.post(
  '/avatar',
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(avatarSchema, req.body);
    const [header, base64] = input.dataUrl.split(',');
    const mime = header.slice(5, header.indexOf(';'));
    const extension = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const bytes = Buffer.from(base64, 'base64');
    if (bytes.length > 2 * 1024 * 1024) throw new AppError(400, 'Şəkil 2 MB-dan böyük ola bilməz.');

    const avatarUrl = await uploadAvatar(req.authUser!.id, bytes, mime, extension);
    await pool.query('update users set avatar_url = $1 where id = $2', [avatarUrl, req.authUser!.id]);
    await logAudit(req.authUser!.id, 'avatar_updated', 'users', req.authUser!.id);
    res.json({ avatarUrl });
  }),
);
