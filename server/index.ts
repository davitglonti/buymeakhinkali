import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getDbMode } from './db';
import { cleanupExpiredTokens, runMigrationsAndSeed } from './migrate';
import { authRoutes } from './routes/auth';
import { creatorRoutes } from './routes/creators';
import { checkoutRoutes } from './routes/checkout';
import { meRoutes } from './routes/me';
import { adminRoutes } from './routes/admin';
import { overlayRoutes } from './routes/overlay';
import { greetingRoutes } from './routes/greetings';
import type { AppEnv } from './types';

const app = new Hono<AppEnv>();
const isProd = process.env.NODE_ENV === 'production';

// Basic security headers (skip X-Frame-Options on /overlay/* so OBS / previews can embed freely)
app.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!c.req.path.startsWith('/overlay/')) {
    c.header('X-Frame-Options', 'SAMEORIGIN');
  }
});

const allowedOrigins = new Set(
  [
    ...(!isProd ? ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3001'] : []),
    ...(process.env.PUBLIC_APP_URL ? [process.env.PUBLIC_APP_URL.replace(/\/$/, '')] : []),
    ...(process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim().replace(/\/$/, ''))
      : []),
  ].filter(Boolean)
);

app.use(
  '/api/*',
  cors({
    origin: (origin) => {
      if (!origin) return isProd ? '' : 'http://localhost:5173';
      return allowedOrigins.has(origin) ? origin : '';
    },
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

// Serve built frontend in production when dist/ exists (cache index.html in memory)
const distDir = path.resolve(process.cwd(), 'dist');
if (isProd && fs.existsSync(distDir)) {
  const indexHtmlPath = path.join(distDir, 'index.html');
  const cachedIndexHtml = fs.existsSync(indexHtmlPath)
    ? fs.readFileSync(indexHtmlPath, 'utf8')
    : '';
  app.use('/*', serveStatic({ root: './dist' }));
  app.get('*', (c) => {
    const html = cachedIndexHtml || fs.readFileSync(indexHtmlPath, 'utf8');
    return c.html(html);
  });
}

const port = Number(process.env.PORT || 3001);

async function bootstrap() {
  await runMigrationsAndSeed();

  // Periodically prune expired sessions and password reset tokens (every 6 hours)
  const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
  setInterval(() => {
    cleanupExpiredTokens().catch((err) => {
      console.error('[db] Token cleanup failed:', err);
    });
  }, SIX_HOURS_MS).unref();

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
