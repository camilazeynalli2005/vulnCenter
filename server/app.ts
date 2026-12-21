import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { pool } from './db';
import { groupRoutes } from './routes/groups';
import { AppError } from './http';
import { requireAdmin, requireAuth } from './middleware';
import { sseHandler } from './realtime';
import { authRoutes } from './routes/auth';
import { bootstrapRoutes } from './routes/bootstrap';
import { checkRoutes } from './routes/checks';
import { profileRoutes } from './routes/profile';
import { reportRoutes } from './routes/reports';
import { reportingRoutes } from './routes/reporting';
import { statsRoutes } from './routes/stats';
import { teamRoutes } from './routes/teams';
import { userRoutes } from './routes/users';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
// Avatar data URL'ları base64 olduğu üçün 2 MB şəkil ~2,7 MB yer tutur.
app.use(express.json({ limit: '4mb' }));

// Çerezləri sadə şəkildə oxuyur (əlavə paketə ehtiyac yoxdur).
app.use((req, _res, next) => {
  const cookies: Record<string, string> = {};
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    if (key) cookies[key] = decodeURIComponent(part.slice(separator + 1).trim());
  }
  req.cookies = cookies;
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'vulncenter' });
});

// Render health check-i üçün: proses sağlam, amma veritabanı sıradan çıxarsa 503.
app.get('/api/ready', async (_req, res) => {
  try {
    await pool.query('select 1');
    res.json({ ready: true });
  } catch {
    res.status(503).json({ ready: false });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/bootstrap', bootstrapRoutes);
app.use('/api/reports', requireAuth, reportRoutes);
app.use('/api/checks', requireAuth, checkRoutes);
app.use('/api/users', requireAuth, requireAdmin, userRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/stats', requireAuth, statsRoutes);
app.use('/api/reporting', reportingRoutes);
app.get('/api/stream', requireAuth, sseHandler);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Tapılmadı.' }));

const clientDir = path.resolve(process.cwd(), 'dist');
if (existsSync(clientDir)) {
  app.use(express.static(clientDir));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDir, 'index.html')));
}

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof AppError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (error && typeof error === 'object' && 'type' in error && error.type === 'entity.too.large') {
    res.status(413).json({ error: 'Şəkil çox böyükdür. Maksimum 2 MB.' });
    return;
  }
  console.error('[api] gözlənilməz xəta:', error);
  res.status(500).json({ error: 'Server xətası.' });
});

export default app;
