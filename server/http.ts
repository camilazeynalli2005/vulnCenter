import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

export class AppError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'AppError';
  }
}

type Handler = (req: Request, res: Response, next: NextFunction) => unknown;

export function asyncHandler(handler: Handler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function parseOrThrow<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new AppError(400, first ? `Girdi etibarsız: ${first.message}` : 'Girdi etibarsız.');
  }
  return result.data;
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Ad ən az 2 simvol olmalı.').max(80),
  email: z.string().trim().email('Etibarlı e-posta daxil edin.').max(120),
  password: z.string()
    .min(12, 'Şifrə ən az 12 simvol olmalı.')
    .max(128)
    .regex(/[a-zçğıöşü]/, 'Şifrədə kiçik hərf olmalı.')
    .regex(/[A-ZÇĞİÖŞÜ]/, 'Şifrədə böyük hərf olmalı.')
    .regex(/\d/, 'Şifrədə rəqəm olmalı.')
    .regex(/[^\w\s]/, 'Şifrədə xüsusi simvol olmalı.'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: registerSchema.shape.password,
});

export const mfaSchema = z.object({
  code: z.string().regex(/^\d{6}$/, '6 rəqəmli kod daxil edin.'),
});

export const mfaVerifySchema = z.object({
  token: z.string().min(10),
  code: z.string().regex(/^\d{6}$/, '6 rəqəmli kod daxil edin.'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Etibarlı e-posta daxil edin.'),
  password: z.string().min(1),
});

export const reportSchema = z.object({
  title: z.string().trim().min(3, 'Başlıq ən az 3 simvol olmalı.').max(90),
  category: z.string().trim().min(1).max(60),
  severity: z.enum(['Kritik', 'Yüksək', 'Orta', 'Aşağı']),
  description: z.string().trim().min(5, 'Təsvir ən az 5 simvol olmalı.').max(1200),
  asset: z.string().trim().max(120).optional().default(''),
  cve: z.string().trim().max(40).optional().default(''),
  cvss: z.coerce.number().min(0).max(10).optional().nullable(),
  dueDate: z.string().trim().max(10).optional().default(''),
  assigneeId: z.string().uuid().optional().nullable(),
  teamId: z.string().uuid().optional().nullable(),
  groupId: z.string().uuid().optional().nullable(),
});

export const detailsSchema = z.object({
  asset: z.string().trim().max(120).optional().default(''),
  cve: z.string().trim().max(40).optional().default(''),
  cvss: z.coerce.number().min(0).max(10).optional().nullable(),
  dueDate: z.string().trim().max(10).optional().default(''),
  assigneeId: z.string().uuid().optional().nullable(),
  teamId: z.string().uuid().optional().nullable(),
  evidence: z.string().trim().max(4000).optional().default(''),
  retestStatus: z.string().trim().max(40).optional().default('Yoxlanılmayıb'),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, 'Şərh boş ola bilməz.').max(2000),
});

export const retestSchema = z.object({
  passed: z.boolean(),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Ad ən az 2 simvol olmalı.').max(80),
  initials: z.string().trim().regex(/^[\p{L}]{1,2}$/u, 'Baş hərflər 1–2 simvol olmalı.'),
});

export const emailChangeSchema = z.object({
  email: z.string().trim().email('Etibarlı e-posta daxil edin.').max(120),
  confirmation: z.string().min(1, 'Təsdiq tələb olunur.'),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: registerSchema.shape.password,
});

export const avatarSchema = z.object({
  dataUrl: z.string().regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, 'Yalnız PNG, JPEG və ya WebP yükləyin.'),
});

export const statusSchema = z.object({
  status: z.enum(['Açıq', 'Araşdırılır', 'Həll edildi']),
});

export const checkSchema = z.object({
  checked: z.boolean(),
});
