import { createClient } from '@supabase/supabase-js';
import type { Request, Response } from 'express';
import { env } from './env';

const clients = new Set<Response>();

export function sseHandler(req: Request, res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.write(': connected\n\n');
  clients.add(res);

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 25_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
}

function publishChange(entity: string): void {
  const payload = `data: ${JSON.stringify({ entity, at: Date.now() })}\n\n`;
  for (const client of clients) client.write(payload);
}

export function initRealtime(): void {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('[realtime] Servis rolü anahtarı boş — canlı güncelleme kapalı.');
    return;
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const channel = supabase.channel('cyberguard-changes');
  for (const table of ['reports', 'checks', 'priorities']) {
    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      () => publishChange(table),
    );
  }
  channel.subscribe(status => console.log('[realtime] kanal durumu:', status));
}
