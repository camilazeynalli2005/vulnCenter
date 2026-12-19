import app from './app';
import { checkDb } from './db';
import { env } from './env';
import { initRealtime } from './realtime';

async function main(): Promise<void> {
  try {
    await checkDb();
    console.log('[db] bağlantı tamam');
  } catch (error) {
    console.error('[db] bağlantı xətası:', error);
  }

  initRealtime();

  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[api] http://localhost:${env.PORT}  (${env.NODE_ENV})`);
  });
}

void main();
