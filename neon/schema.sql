-- Schema cho Tiệm Trà Sữa Chibi v6 trên Neon PostgreSQL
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
);

CREATE TABLE IF NOT EXISTS casino_table_players (
  username VARCHAR(40) PRIMARY KEY,
  shop_name VARCHAR(80) NOT NULL DEFAULT 'Tiệm Trà Sữa Chibi',
  game_mode VARCHAR(20) NOT NULL DEFAULT 'taixiu',
  bet_amount BIGINT NOT NULL DEFAULT 50000,
  status_text VARCHAR(120) NOT NULL DEFAULT 'Đang ngồi sới',
  last_outcome VARCHAR(120) NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shop_users_money ON shop_users (money DESC, day DESC);
CREATE INDEX IF NOT EXISTS idx_casino_players_updated ON casino_table_players (updated_at DESC);
CREATE TABLE IF NOT EXISTS card_rooms (
  room_code VARCHAR(16) PRIMARY KEY,
  room_name VARCHAR(80) NOT NULL,
  game_mode VARCHAR(20) NOT NULL DEFAULT 'baicao',
  bet_amount BIGINT NOT NULL DEFAULT 50000,
  status VARCHAR(24) NOT NULL DEFAULT 'waiting',
  players_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS neighbor_logs (
  id SERIAL PRIMARY KEY,
  from_user VARCHAR(40) NOT NULL,
  to_user VARCHAR(40) NOT NULL,
  action_type VARCHAR(30) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
