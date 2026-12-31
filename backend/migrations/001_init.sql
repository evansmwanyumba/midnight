CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  target_timestamp TIMESTAMPTZ NOT NULL,
  timezone TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'cinematic',
  celebration_settings JSONB NOT NULL DEFAULT '{"fireworks":true,"sound":true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_slug TEXT NOT NULL REFERENCES events(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  quote_id TEXT NOT NULL,
  quote_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_slug, quote_id),
  UNIQUE(event_slug, id)
);

CREATE TABLE IF NOT EXISTS allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_slug TEXT NOT NULL REFERENCES events(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  visitor_id UUID NOT NULL,
  quote_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_slug, visitor_id),
  UNIQUE(event_slug, quote_id),
  FOREIGN KEY (event_slug, quote_id) REFERENCES quotes(event_slug, id)
);

CREATE TABLE IF NOT EXISTS visits (
  id BIGSERIAL PRIMARY KEY,
  visitor_id UUID,
  ip_address TEXT,
  user_agent TEXT,
  path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_logs (
  id BIGSERIAL PRIMARY KEY,
  level TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
