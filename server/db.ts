import { Pool } from 'pg';
import { env } from './env';

// Render / bazı barındırma ortamlarında Supabase zinciri doğrulanamadığı için
// sertifika doğrulamasını kapatıyoruz. Bağlantı yine TLS ile şifrelenir.
export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
});

export async function checkDb(): Promise<void> {
  await pool.query('select 1');
}
