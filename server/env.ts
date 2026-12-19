import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL tanımlı değil'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET en az 32 karakter olmalı'),
  SUPABASE_URL: z.string().url().default('https://gdqyeoavueuskzsiwwei.supabase.co'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),
});

export const env = schema.parse(process.env);
