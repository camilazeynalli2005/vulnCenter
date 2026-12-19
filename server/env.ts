import 'dotenv/config';
import { z } from 'zod';

const optional = z.string().optional().default('');

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL təyin edilməyib'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET ən az 32 simvol olmalı'),
  SUPABASE_URL: z.string().url().default('https://gdqyeoavueuskzsiwwei.supabase.co'),
  SUPABASE_SERVICE_ROLE_KEY: optional,
  APP_URL: optional,
  SMTP_HOST: optional,
  SMTP_PORT: z.coerce.number().int().positive().optional().default(587),
  SMTP_USER: optional,
  SMTP_PASS: optional,
  SMTP_FROM: optional,
  SLACK_WEBHOOK_URL: optional,
  JIRA_BASE_URL: optional,
  JIRA_EMAIL: optional,
  JIRA_API_TOKEN: optional,
  JIRA_PROJECT_KEY: optional,
});

export const env = schema.parse(process.env);
