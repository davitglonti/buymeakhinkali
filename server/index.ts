import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getDbMode, query } from './db';
import { toDativeName } from '../src/utils/georgianGrammar';
import { cleanupExpiredTokens, runMigrationsAndSeed } from './migrate';
import { authRoutes } from './routes/auth';
import { creatorRoutes } from './routes/creators';
import { checkoutRoutes } from './routes/checkout';
import { meRoutes } from './routes/me';
import { adminRoutes } from './routes/admin';
import { overlayRoutes } from './routes/overlay';
import { greetingRoutes } from './routes/greetings';
import { liveRoutes } from './routes/live';
import { startLiveStatusPoller } from './liveStatus';
import type { AppEnv } from './types';

const app = new Hono<AppEnv>();
const isProd = process.env.NODE_ENV === 'production';

const BASE_CSP_DIRECTIVES = [
  "default-src 'self'",
  isProd ? "script-src 'self'" : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:",
  isProd
    ? "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com"
    : "connect-src 'self' ws: wss: http://localhost:* https://fonts.googleapis.com https://fonts.gstatic.com",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
];

// Security headers (skip X-Frame-Options / frame-ancestors on /overlay/* so OBS Studio can embed freely)
app.use('*', async (c, next) => {
  await next();
  const reqPath = c.req.path;
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (reqPath.startsWith('/uploads/')) {
    c.header('Content-Security-Policy', "default-src 'none'; sandbox");
    c.header('Content-Disposition', 'inline');
    c.header('Cache-Control', 'public, max-age=86400');
  } else {
    const directives = [...BASE_CSP_DIRECTIVES];
    if (!reqPath.startsWith('/overlay/')) {
      c.header('X-Frame-Options', 'SAMEORIGIN');
      directives.push("frame-ancestors 'self'");
    }
    c.header('Content-Security-Policy', directives.join('; '));
  }

  // Send HSTS only over HTTPS so plain HTTP IP environments are never locked out
  const isHttps =
    c.req.header('x-forwarded-proto') === 'https' ||
    Boolean(process.env.PUBLIC_APP_URL?.startsWith('https://')) ||
    process.env.FORCE_HSTS === 'true';
  if (isHttps) {
    c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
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
app.route('/api/live', liveRoutes);
app.route('/api', greetingRoutes);

// Serve uploaded avatars
app.use(
  '/uploads/*',
  serveStatic({
    root: './',
  })
);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Serve built frontend in production when dist/ exists (cache index.html in memory)
const distDir = path.resolve(process.cwd(), 'dist');
if (isProd && fs.existsSync(distDir)) {
  const indexHtmlPath = path.join(distDir, 'index.html');
  const cachedIndexHtml = fs.existsSync(indexHtmlPath)
    ? fs.readFileSync(indexHtmlPath, 'utf8')
    : '';
  app.use('/*', serveStatic({ root: './dist' }));

  app.get('/thank-you/:code', async (c) => {
    const baseHtml = cachedIndexHtml || fs.readFileSync(indexHtmlPath, 'utf8');
    const code = (c.req.param('code') || '').trim();
    if (!code || !/^[A-Za-z0-9_-]{6,32}$/.test(code)) {
      return c.html(baseHtml);
    }
    try {
      const res = await query<{
        supporter_name: string;
        khinkali_count: number;
        amount_gel: number;
        tier_label: string;
        creator_name: string;
      }>(
        `SELECT s.supporter_name,
                s.khinkali_count,
                s.amount_gel,
                s.tier_label,
                cr.name AS creator_name
         FROM supports s
         JOIN creators cr ON cr.id = s.creator_id
         WHERE s.receipt_code = $1 AND s.payment_status = 'paid'
         LIMIT 1`,
        [code]
      );
      const row = res.rows[0];
      if (!row) return c.html(baseHtml);

      const itemLabel = row.tier_label?.trim() || `${row.khinkali_count} ხინკალი`;
      const ogTitle = escapeHtml(
        `${row.supporter_name} → ${toDativeName(row.creator_name)}: ${itemLabel}`
      );
      const ogDesc = escapeHtml(
        `მადლობის ბარათი BuyMeAKhinkali-ზე · ${itemLabel} (${row.amount_gel} ₾)`
      );

      const html = baseHtml
        .replace(/<title>[^<]*<\/title>/, () => `<title>${ogTitle} · BuyMeAKhinkali</title>`)
        .replace(
          /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
          () => `<meta property="og:title" content="${ogTitle}" />`
        )
        .replace(
          /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
          () => `<meta property="og:description" content="${ogDesc}" />`
        )
        .replace(
          /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
          () => `<meta name="twitter:title" content="${ogTitle}" />`
        )
        .replace(
          /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
          () => `<meta name="twitter:description" content="${ogDesc}" />`
        );
      return c.html(html);
    } catch {
      return c.html(baseHtml);
    }
  });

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

  // Start automatic Twitch & YouTube live status checker
  startLiveStatusPoller();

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
