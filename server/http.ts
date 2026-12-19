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
    throw new AppError(400, first ? `Girdi geçersiz: ${first.message}` : 'Girdi geçersiz.');
  }
  return result.data;
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Ad en az 2 karakter olmalı.').max(80),
  email: z.string().trim().email('Geçerli bir e-posta girin.').max(120),
  password: z.string().min(8, 'Şifre en az 8 karakter olmalı.').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Geçerli bir e-posta girin.'),
  password: z.string().min(1),
});

export const reportSchema = z.object({
  title: z.string().trim().min(3, 'Başlık en az 3 karakter olmalı.').max(90),
  category: z.string().trim().min(1).max(60),
  severity: z.enum(['Kritik', 'Yüksək', 'Orta', 'Aşağı']),
  description: z.string().trim().min(5, 'Təsvir en az 5 karakter olmalı.').max(1200),
});

export const statusSchema = z.object({
  status: z.enum(['Açıq', 'Araşdırılır', 'Həll edildi']),
});

export const checkSchema = z.object({
  checked: z.boolean(),
});
