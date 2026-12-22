import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getDbMode } from './db';
import { runMigrationsAndSeed } from './migrate';
import { authRoutes } from './routes/auth';
import { creatorRoutes } from './routes/creators';
import { checkoutRoutes } from './routes/checkout';
import { meRoutes } from './routes/me';
import { adminRoutes } from './routes/admin';
import { overlayRoutes } from './routes/overlay';
import { greetingRoutes } from './routes/greetings';
import type { AppEnv } from './types';

const app = new Hono<AppEnv>();

app.use(
  '/api/*',
  cors({
    origin: (origin) => origin || 'http://localhost:5173',
    credentials: true,
  })
);

// Health check
app.get('/api/health', (c) =>
  c.json({
    ok: true,
    service: 'buymeakhinkali-api',
    database: getDbMode(),
  })
);

// API Routes
app.route('/api/auth', authRoutes);
app.route('/api/creators', creatorRoutes);
app.route('/api', checkoutRoutes);
app.route('/api/me', meRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/overlay', overlayRoutes);
app.route('/api', greetingRoutes);

// Serve uploaded avatars
app.use(
  '/uploads/*',
  serveStatic({
    root: './',
  })
);

// Serve built frontend in production when dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
  app.use('/*', serveStatic({ root: './dist' }));
  app.get('*', (c) => {
    const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    return c.html(html);
  });
}

const port = Number(process.env.PORT || 3001);

async function bootstrap() {
  await runMigrationsAndSeed();
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(
      `[server] BuyMeAKhinkali API running on http://localhost:${info.port} (db: ${getDbMode()})`
    );
  });
}

bootstrap().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
