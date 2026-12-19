import { Pool } from 'pg';
import { env } from './env';

// Render və bəzi hostinge mühitlərində Supabase sertifikat zənciri yoxlanıla bilmədiyi üçün
// sertifikat yoxlaması bağlanır. Bağlantı yenə TLS ilə şifrələnir.
export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
});

export async function checkDb(): Promise<void> {
  await pool.query('select 1');
}
