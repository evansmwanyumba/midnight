import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { pool } from './db.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      callback(null, true);
      return;
    }

    const configuredOrigins = process.env.FRONTEND_ORIGIN
      ?.split(',')
      .map((configuredOrigin) => configuredOrigin.trim())
      .filter(Boolean) || [];
    const isConfigured = configuredOrigins.includes(origin);
    const isTailscaleFunnel = /^https:\/\/([a-z0-9-]+\.)*[a-z0-9-]+\.ts\.net$/.test(origin);
    const isVercel = /^https:\/\/([a-z0-9-]+\.)*[a-z0-9-]+\.vercel\.app$/.test(origin);

    callback(null, isConfigured || isTailscaleFunnel || isVercel);
  },
  credentials: true,
}));
app.use(express.json({ limit: '32kb' }));
app.use(morgan('combined'));

const publicLimiter = rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true });
app.use('/api', publicLimiter);

type AdminSession = { username: string; mustChangePassword: boolean };
const adminSessions = new Map<string, AdminSession>();

function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string) {
  const [algorithm, salt, expectedHex] = storedHash.split(':');
  if (algorithm !== 'scrypt' || !salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

async function ensureDefaultAdmin() {
  await pool.query(
    `INSERT INTO admin_accounts (username, password_hash, must_change_password)
     VALUES ('Admin', $1, TRUE)
     ON CONFLICT (username) DO NOTHING`,
    [hashPassword('pass123')]
  );
}

const claimSchema = z.object({
  eventSlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  visitorId: z.uuid(),
});

const eventSchema = z.object({
  title: z.string().min(1).max(120),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  target: z.string().datetime({ offset: true }),
  timezone: z.string().min(1).max(80),
  theme: z.string().max(40).default('cinematic'),
  celebration: z.object({
    fireworks: z.boolean(),
    sound: z.boolean(),
  }).default({ fireworks: true, sound: true }),
});

function clientIp(req: Request) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim();
  return req.ip || 'unknown';
}

app.use((req, res, next) => {
  const visitorId = typeof req.body?.visitorId === 'string'
    ? req.body.visitorId
    : req.headers['x-midnight-visitor'];
  pool.query(
    'INSERT INTO visits (visitor_id, ip_address, user_agent, path) VALUES ($1::uuid, $2, $3, $4)',
    [typeof visitorId === 'string' && z.uuid().safeParse(visitorId).success ? visitorId : null,
      clientIp(req), req.headers['user-agent'] || null, req.path]
  ).catch((error) => console.error('Visit log failed:', error.message));
  next();
});

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, status: 'healthy', database: 'connected' });
  } catch {
    res.status(503).json({ success: false, status: 'degraded', database: 'unavailable' });
  }
});

app.get('/api/time', (_req, res) => {
  const now = new Date();
  res.json({
    success: true,
    serverTimestamp: now.getTime(),
    iso: now.toISOString(),
    timezone: process.env.TZ || 'UTC',
  });
});

app.get('/api/events', async (_req, res) => {
  const result = await pool.query(
    'SELECT title, slug, target_timestamp, timezone, theme, celebration_settings FROM events ORDER BY target_timestamp'
  );
  res.json({
    success: true,
    events: result.rows.map((row) => ({
      title: row.title,
      slug: row.slug,
      target: row.target_timestamp,
      timezone: row.timezone,
      theme: row.theme,
      celebration: row.celebration_settings,
    })),
  });
});

app.get('/api/events/:slug', async (req, res, next) => {
  try {
    const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).parse(req.params.slug);
    const result = await pool.query(
      'SELECT title, slug, target_timestamp, timezone, theme, celebration_settings FROM events WHERE slug = $1',
      [slug]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ success: false, error: { code: 'EVENT_NOT_FOUND', message: 'Event not found.' } });
      return;
    }
    const row = result.rows[0];
    res.json({ success: true, event: {
      title: row.title, slug: row.slug, target: row.target_timestamp,
      timezone: row.timezone, theme: row.theme, celebration: row.celebration_settings,
    } });
  } catch (error) {
    next(error);
  }
});

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token || !adminSessions.has(token)) {
    res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Admin authorization required.' } });
    return;
  }
  const session = adminSessions.get(token)!;
  if (session.mustChangePassword && req.path !== '/api/admin/password') {
    res.status(403).json({ success: false, error: { code: 'PASSWORD_CHANGE_REQUIRED', message: 'The default password must be changed.' } });
    return;
  }
  next();
}

const adminLoginSchema = z.object({
  username: z.string().min(1).max(80),
  password: z.string().min(1).max(128),
});

const adminPasswordSchema = z.object({
  password: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
}).refine((value) => value.password === value.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

app.post('/api/admin/login', async (req, res, next) => {
  try {
    const payload = adminLoginSchema.parse(req.body);
    await ensureDefaultAdmin();
    const result = await pool.query(
      'SELECT username, password_hash, must_change_password FROM admin_accounts WHERE lower(username) = lower($1)',
      [payload.username]
    );
    if (result.rowCount === 0 || !verifyPassword(payload.password, result.rows[0].password_hash)) {
      res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid username or password.' } });
      return;
    }
    const account = result.rows[0];
    const token = randomBytes(32).toString('hex');
    adminSessions.set(token, {
      username: account.username,
      mustChangePassword: account.must_change_password,
    });
    await pool.query(
      `INSERT INTO app_logs (level, message, metadata)
       VALUES ('info', 'Admin login successful', $1::jsonb)`,
      [JSON.stringify({ username: account.username })]
    ).catch(() => undefined);
    res.json({
      success: true,
      token,
      username: account.username,
      mustChangePassword: account.must_change_password,
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/admin/password', requireAdmin, async (req, res, next) => {
  try {
    const payload = adminPasswordSchema.parse(req.body);
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    const session = token ? adminSessions.get(token) : undefined;
    if (!session) {
      res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Admin authorization required.' } });
      return;
    }
    if (payload.password === 'pass123') {
      res.status(400).json({ success: false, error: { code: 'WEAK_PASSWORD', message: 'Choose a password other than the default.' } });
      return;
    }
    await pool.query(
      `UPDATE admin_accounts
       SET password_hash = $1, must_change_password = FALSE, updated_at = NOW()
       WHERE lower(username) = lower($2)`,
      [hashPassword(payload.password), session.username]
    );
    session.mustChangePassword = false;
    await pool.query(
      `INSERT INTO app_logs (level, message, metadata)
       VALUES ('info', 'Admin password changed', $1::jsonb)`,
      [JSON.stringify({ username: session.username })]
    ).catch(() => undefined);
    res.json({ success: true, mustChangePassword: false });
  } catch (error) {
    next(error);
  }
});

app.post('/api/events', requireAdmin, async (req, res, next) => {
  try {
    const event = eventSchema.parse(req.body);
    await pool.query(
      `INSERT INTO events (title, slug, target_timestamp, timezone, theme, celebration_settings)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (slug) DO NOTHING`,
      [event.title, event.slug, event.target, event.timezone, event.theme, event.celebration]
    );
    res.status(201).json({ success: true, event });
  } catch (error) { next(error); }
});

app.patch('/api/events/:slug', requireAdmin, async (req, res, next) => {
  try {
    const slug = z.string().regex(/^[a-z0-9-]+$/).parse(req.params.slug);
    const event = eventSchema.partial().parse(req.body);
    const fields: string[] = [];
    const values: unknown[] = [];
    let index = 1;
    const add = (column: string, value: unknown) => { fields.push(`${column} = $${index++}`); values.push(value); };
    if (event.title !== undefined) add('title', event.title);
    if (event.target !== undefined) add('target_timestamp', event.target);
    if (event.timezone !== undefined) add('timezone', event.timezone);
    if (event.theme !== undefined) add('theme', event.theme);
    if (event.celebration !== undefined) add('celebration_settings', event.celebration);
    if (fields.length === 0) { res.status(400).json({ success: false, error: { code: 'NO_CHANGES', message: 'No valid fields provided.' } }); return; }
    values.push(slug);
    const result = await pool.query(
      `UPDATE events SET ${fields.join(', ')}, updated_at = NOW() WHERE slug = $${index} RETURNING slug`,
      values
    );
    if (result.rowCount === 0) { res.status(404).json({ success: false, error: { code: 'EVENT_NOT_FOUND', message: 'Event not found.' } }); return; }
    res.json({ success: true, event: { slug } });
  } catch (error) { next(error); }
});

app.post('/api/moments/claim', async (req, res, next) => {
  const client = await pool.connect();
  try {
    const payload = claimSchema.parse(req.body);
    await client.query('BEGIN');
    const existing = await client.query(
      `SELECT q.quote_id, q.quote_text FROM allocations a
       JOIN quotes q ON q.id = a.quote_id
       WHERE a.event_slug = $1 AND a.visitor_id = $2`,
      [payload.eventSlug, payload.visitorId]
    );
    if (existing.rowCount) {
      await client.query('COMMIT');
      res.json({ success: true, eventSlug: payload.eventSlug, quote: { id: existing.rows[0].quote_id, text: existing.rows[0].quote_text } });
      return;
    }

    const available = await client.query(
      `SELECT q.id, q.quote_id, q.quote_text
       FROM quotes q
       LEFT JOIN allocations a ON a.quote_id = q.id AND a.event_slug = q.event_slug
       WHERE q.event_slug = $1 AND a.id IS NULL
       FOR UPDATE OF q SKIP LOCKED
       LIMIT 1`,
      [payload.eventSlug]
    );
    if (available.rowCount === 0) {
      await client.query('ROLLBACK');
      await pool.query(
        `INSERT INTO app_logs (level, message, metadata)
         VALUES ('warn', 'Quote pool exhausted', $1::jsonb)`,
        [JSON.stringify({ eventSlug: payload.eventSlug })]
      );
      res.status(409).json({ success: false, error: { code: 'QUOTE_POOL_EXHAUSTED', message: 'The celebration message pool is currently full.' } });
      return;
    }
    const quote = available.rows[0];
    try {
      await client.query(
        'INSERT INTO allocations (event_slug, visitor_id, quote_id) VALUES ($1,$2,$3)',
        [payload.eventSlug, payload.visitorId, quote.id]
      );
    } catch (error: any) {
      if (error.code !== '23505') throw error;
      const duplicate = await client.query(
        `SELECT q.quote_id, q.quote_text FROM allocations a JOIN quotes q ON q.id = a.quote_id
         WHERE a.event_slug = $1 AND a.visitor_id = $2`,
        [payload.eventSlug, payload.visitorId]
      );
      await client.query('COMMIT');
      if (duplicate.rowCount) {
        res.json({ success: true, eventSlug: payload.eventSlug, quote: { id: duplicate.rows[0].quote_id, text: duplicate.rows[0].quote_text } });
        return;
      }
    }
    await client.query('COMMIT');
    res.json({ success: true, eventSlug: payload.eventSlug, quote: { id: quote.quote_id, text: quote.quote_text } });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    next(error);
  } finally {
    client.release();
  }
});

app.get('/api/admin/stats', requireAdmin, async (_req, res) => {
  const [visits, uniqueVisitors, ips, logs, allocations] = await Promise.all([
    pool.query('SELECT COUNT(*)::int AS count FROM visits'),
    pool.query('SELECT COUNT(DISTINCT visitor_id)::int AS count FROM visits WHERE visitor_id IS NOT NULL'),
    pool.query(`SELECT ip_address, COUNT(*)::int AS visits, MAX(created_at) AS last_seen
                FROM visits WHERE ip_address IS NOT NULL GROUP BY ip_address ORDER BY visits DESC LIMIT 100`),
    pool.query('SELECT id, level, message, metadata, created_at FROM app_logs ORDER BY created_at DESC LIMIT 100'),
    pool.query('SELECT COUNT(*)::int AS count FROM allocations'),
  ]);
  res.json({
    success: true,
    stats: {
      totalVisits: visits.rows[0].count,
      uniqueVisitors: uniqueVisitors.rows[0].count,
      allocatedQuotes: allocations.rows[0].count,
      ipAddresses: ips.rows,
      logs: logs.rows,
    },
  });
});

app.get('/api/admin/logs', requireAdmin, async (_req, res) => {
  const result = await pool.query('SELECT id, level, message, metadata, created_at FROM app_logs ORDER BY created_at DESC LIMIT 200');
  res.json({ success: true, logs: result.rows });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof z.ZodError) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid request data.' } });
    return;
  }
  const pgError = error as { code?: string };
  console.error('API error:', pgError.code || error);
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'The request could not be completed.' } });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`MIDNIGHT backend listening on port ${port}`));
