import { neon } from '@neondatabase/serverless';

export function getDbUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.NEON_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ''
  );
}

export function getSql() {
  const url = getDbUrl();
  if (!url) return null;
  return neon(url);
}

export async function ensureSchema(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS shop_users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(40) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
      shop_name VARCHAR(80) NOT NULL DEFAULT 'Tiệm Trà Sữa Chibi',
      day INTEGER NOT NULL DEFAULT 1,
      money BIGINT NOT NULL DEFAULT 500000,
      rating_sum INTEGER NOT NULL DEFAULT 24,
      rating_count INTEGER NOT NULL DEFAULT 5,
      game_state JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE shop_users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE`;
  // last_seen_at: chỉ dùng cho trạng thái online (heartbeat). KHÔNG đụng updated_at để không làm đổi version bản lưu.
  await sql`ALTER TABLE shop_users ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ`;
  await sql`
    CREATE TABLE IF NOT EXISTS casino_table_players (
      username VARCHAR(40) PRIMARY KEY,
      shop_name VARCHAR(80) NOT NULL DEFAULT 'Tiệm Trà Sữa Chibi',
      game_mode VARCHAR(20) NOT NULL DEFAULT 'taixiu',
      bet_amount BIGINT NOT NULL DEFAULT 50000,
      status_text VARCHAR(120) NOT NULL DEFAULT 'Đang ngồi sới',
      last_outcome VARCHAR(120) NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

export function parseJsonBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}
