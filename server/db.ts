import { Pool } from 'pg';
import { env } from './env';

// Supabase sertifikası geçerli olduğu için doğrulama açık.
export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
  max: 5,
});

export async function checkDb(): Promise<void> {
  await pool.query('select 1');
}
