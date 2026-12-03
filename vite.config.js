import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import { neon } from '@neondatabase/serverless';

function hashPassword(password, salt = null) {
  const realSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, realSalt, 64).toString('hex');
  return `${realSalt}:${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

async function ensureLocalSchema(sql) {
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

function readRawBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk.toString('utf8');
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function localNeonMiddleware(env) {
  const dbUrl =
    env.DATABASE_URL ||
    env.NEON_DATABASE_URL ||
    env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.NEON_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    '';

  return async function (req, res, next) {
    const urlPath = (req.url || '').split('?')[0];
    if (!urlPath.startsWith('/api/')) return next();

    if (!dbUrl) {
      return sendJson(res, 200, { ok: false, configured: false, error: 'Chưa có DATABASE_URL' });
    }

    const sql = neon(dbUrl);

    try {
      await ensureLocalSchema(sql);

      if (urlPath === '/api/health') {
        await sql`SELECT 1`;
        return sendJson(res, 200, { ok: true, configured: true });
      }

      if (urlPath === '/api/auth') {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
        const body = await readRawBody(req);
        const action = String(body.action || 'login');
        const username = String(body.username || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!/^[a-z0-9_]{3,24}$/.test(username)) {
          return sendJson(res, 400, { error: 'Tài khoản 3-24 ký tự (chữ thường, số, gạch dưới)' });
        }
        if (action === 'change_password') {
          const newPassword = String(body.newPassword || '');
          if (newPassword.length < 4) {
            return sendJson(res, 400, { error: 'Mật khẩu mới tối thiểu 4 ký tự' });
          }
          const rows = await sql`SELECT username, password_hash FROM shop_users WHERE username = ${username}`;
          if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
            return sendJson(res, 401, { error: 'Mật khẩu hiện tại không đúng!' });
          }
          const nextHash = hashPassword(newPassword);
          await sql`UPDATE shop_users SET password_hash = ${nextHash}, updated_at = NOW() WHERE username = ${username}`;
          return sendJson(res, 200, { ok: true, message: 'Đổi mật khẩu thành công!' });
        }
        if (password.length < 4) {
          return sendJson(res, 400, { error: 'Mật khẩu tối thiểu 4 ký tự' });
        }

        if (action === 'register') {
          const existing = await sql`SELECT id FROM shop_users WHERE username = ${username}`;
          if (existing.length > 0) {
            return sendJson(res, 409, { error: 'Tên tài khoản này đã tồn tại!' });
          }
          const pwHash = hashPassword(password);
          const initialState = body.initialState || {};
          const shopName = String(initialState.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
          const day = Number(initialState.day || 1);
          const money = Number(initialState.money ?? 500000);
          const ratingSum = Number(initialState.ratingSum ?? 24);
          const ratingCount = Number(initialState.ratingCount ?? 5);

          const rows = await sql`
            INSERT INTO shop_users (username, password_hash, shop_name, day, money, rating_sum, rating_count, game_state, updated_at)
            VALUES (${username}, ${pwHash}, ${shopName}, ${day}, ${money}, ${ratingSum}, ${ratingCount}, ${JSON.stringify(initialState)}::jsonb, NOW())
            RETURNING username, is_admin, shop_name, day, money, rating_sum, rating_count, game_state
          `;
          const user = rows[0];
          return sendJson(res, 200, {
            ok: true,
            user: {
              username: user.username,
              isAdmin: Boolean(user.is_admin),
              gameState: {
                ...(user.game_state || {}),
                shopName: user.shop_name,
                day: user.day,
                money: Number(user.money),
                ratingSum: user.rating_sum,
                ratingCount: user.rating_count,
              },
            },
          });
        }

        const rows = await sql`
          SELECT username, password_hash, is_admin, shop_name, day, money, rating_sum, rating_count, game_state
          FROM shop_users
          WHERE username = ${username}
        `;
        if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
          return sendJson(res, 401, { error: 'Sai tên tài khoản hoặc mật khẩu!' });
        }
        const user = rows[0];
        return sendJson(res, 200, {
          ok: true,
          user: {
            username: user.username,
            isAdmin: Boolean(user.is_admin),
            gameState: {
              ...(user.game_state || {}),
              shopName: user.shop_name,
              day: user.day,
              money: Number(user.money),
              ratingSum: user.rating_sum,
              ratingCount: user.rating_count,
            },
          },
        });
      }

      if (urlPath === '/api/save') {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
        const body = await readRawBody(req);
        const username = String(body.username || '').trim().toLowerCase();
        const state = body.gameState;
        if (!username || !state || typeof state !== 'object') {
          return sendJson(res, 400, { error: 'Thiếu username hoặc gameState' });
        }
        const shopName = String(state.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
        const day = Math.max(1, Number(state.day || 1));
        const money = Math.round(Number(state.money ?? 0));
        const ratingSum = Math.max(0, Number(state.ratingSum ?? 0));
        const ratingCount = Math.max(1, Number(state.ratingCount ?? 1));

        await sql`
          UPDATE shop_users
          SET shop_name = ${shopName},
              day = ${day},
              money = ${money},
              rating_sum = ${ratingSum},
              rating_count = ${ratingCount},
              game_state = ${JSON.stringify(state)}::jsonb,
              updated_at = NOW()
          WHERE username = ${username}
        `;
        return sendJson(res, 200, { ok: true });
      }

      if (urlPath === '/api/leaderboard') {
        const rows = await sql`
          SELECT username, shop_name, day, money, rating_sum, rating_count
          FROM shop_users
          ORDER BY money DESC, day DESC
          LIMIT 25
        `;
        return sendJson(res, 200, {
          ok: true,
          entries: rows.map((r) => ({
            username: r.username,
            shopName: r.shop_name,
            day: Number(r.day || 1),
            money: Number(r.money || 0),
            avgRating: r.rating_count > 0 ? Number(r.rating_sum) / Number(r.rating_count) : 5.0,
            ratingCount: Number(r.rating_count || 0),
          })),
        });
      }

      if (urlPath === '/api/fishing-room') {
        await sql`
          CREATE TABLE IF NOT EXISTS fishing_room_sessions (
            username VARCHAR(40) PRIMARY KEY,
            shop_name VARCHAR(80) NOT NULL DEFAULT 'Tiệm Trà Sữa Chibi',
            zone VARCHAR(20) NOT NULL DEFAULT 'freshwater',
            shore INTEGER NOT NULL DEFAULT 1,
            seat_index INTEGER NOT NULL DEFAULT 1,
            round_id BIGINT NOT NULL DEFAULT 0,
            status_text VARCHAR(140) NOT NULL DEFAULT 'Đang ngồi câu cá',
            avatar_json JSONB NOT NULL DEFAULT '{}'::jsonb,
            flex_json JSONB,
            flex_until BIGINT NOT NULL DEFAULT 0,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`DELETE FROM fishing_room_sessions WHERE updated_at < NOW() - INTERVAL '2 minutes'`;
        const seatPrio = [1, 0, 2];
        let flexNotice = '';
        if (req.method === 'POST') {
          const body = await readRawBody(req);
          const action = String(body.action || 'heartbeat');
          const u = String(body.username || '').trim().toLowerCase().replace(/^@/, '');
          const z = body.zone === 'saltwater' ? 'saltwater' : 'freshwater';
          const rId = Math.max(0, Number(body.roundId || 0));
          if (action === 'leave' && u) {
            await sql`DELETE FROM fishing_room_sessions WHERE username = ${u}`;
          } else if (u) {
            const zRows = await sql`SELECT username, shore, seat_index FROM fishing_room_sessions WHERE zone = ${z} ORDER BY updated_at ASC`;
            const exists = zRows.some((x) => x.username === u);
            if (!exists && zRows.length >= 12) {
              return sendJson(res, 409, { ok: false, error: 'Khu câu đã đủ 12 người!' });
            }
            let shore = 1, seatIdx = 1;
            const selfR = zRows.find((x) => x.username === u);
            if (selfR) {
              shore = Number(selfR.shore || 1);
              seatIdx = seatPrio.includes(Number(selfR.seat_index)) ? Number(selfR.seat_index) : 1;
            } else {
              for (let sh = 1; sh <= 4; sh++) {
                const taken = new Set(zRows.filter((x) => Number(x.shore || 1) === sh).map((x) => Number(x.seat_index)));
                const freeS = seatPrio.find((s) => !taken.has(s));
                if (freeS !== undefined) { shore = sh; seatIdx = freeS; break; }
              }
            }
            const sName = String(body.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
            const stText = String(body.statusText || 'Đang ngồi ghế câu').slice(0, 140);
            const avJson = body.avatar && typeof body.avatar === 'object' ? body.avatar : {};
            const curRows = await sql`SELECT flex_json, flex_until FROM fishing_room_sessions WHERE username = ${u} LIMIT 1`;
            let flexJson = curRows[0]?.flex_json || null;
            let flexUntil = Number(curRows[0]?.flex_until || 0);
            if (action === 'flex_fish' && body.flexFish && typeof body.flexFish === 'object') {
              flexJson = body.flexFish;
              flexUntil = Date.now() + 6500;
              flexNotice = `📣 @${u} vừa khoe ${body.flexFish.name || 'cá'}!`;
            } else if (Date.now() > flexUntil) {
              flexJson = null;
              flexUntil = 0;
            }
            await sql`
              INSERT INTO fishing_room_sessions (username, shop_name, zone, shore, seat_index, round_id, status_text, avatar_json, flex_json, flex_until, updated_at)
              VALUES (${u}, ${sName}, ${z}, ${shore}, ${seatIdx}, ${rId}, ${stText}, ${JSON.stringify(avJson)}::jsonb, ${flexJson ? JSON.stringify(flexJson) : null}::jsonb, ${flexUntil}, NOW())
              ON CONFLICT (username) DO UPDATE SET
                shop_name = EXCLUDED.shop_name, zone = EXCLUDED.zone, shore = EXCLUDED.shore, seat_index = EXCLUDED.seat_index,
                round_id = EXCLUDED.round_id, status_text = EXCLUDED.status_text, avatar_json = EXCLUDED.avatar_json,
                flex_json = EXCLUDED.flex_json, flex_until = EXCLUDED.flex_until, updated_at = NOW()
            `;
          }
        }
        const qZ = (req.url || '').includes('saltwater') ? 'saltwater' : 'freshwater';
        const rows = await sql`SELECT username, shop_name, zone, shore, seat_index, round_id, status_text, avatar_json, flex_json, flex_until FROM fishing_room_sessions WHERE zone = ${qZ} ORDER BY shore ASC, seat_index ASC, updated_at ASC LIMIT 12`;
        const now = Date.now();
        return sendJson(res, 200, {
          ok: true,
          flexNotice,
          players: rows.map((r) => ({
            username: r.username, shopName: r.shop_name, zone: r.zone,
            shore: Number(r.shore || 1), seatIndex: Number(r.seat_index ?? 1), roundId: Number(r.round_id || 0),
            statusText: r.status_text, avatar: r.avatar_json || null,
            flexFish: r.flex_json && Number(r.flex_until || 0) > now ? r.flex_json : null,
          })),
        });
      }

      if (urlPath === '/api/casino') {
        if (req.method === 'POST') {
          const body = await readRawBody(req);
          const username = String(body.username || '').trim().toLowerCase();
          if (username) {
            const shopName = String(body.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
            const gameMode = String(body.gameMode || 'taixiu').slice(0, 20);
            const betAmount = Math.max(0, Math.round(Number(body.betAmount || 0)));
            const statusText = String(body.statusText || 'Đang ngồi sới').slice(0, 120);
            const lastOutcome = String(body.lastOutcome || '').slice(0, 120);

            await sql`
              INSERT INTO casino_table_players (username, shop_name, game_mode, bet_amount, status_text, last_outcome, updated_at)
              VALUES (${username}, ${shopName}, ${gameMode}, ${betAmount}, ${statusText}, ${lastOutcome}, NOW())
              ON CONFLICT (username) DO UPDATE SET
                shop_name = EXCLUDED.shop_name,
                game_mode = EXCLUDED.game_mode,
                bet_amount = EXCLUDED.bet_amount,
                status_text = EXCLUDED.status_text,
                last_outcome = CASE WHEN EXCLUDED.last_outcome <> '' THEN EXCLUDED.last_outcome ELSE casino_table_players.last_outcome END,
                updated_at = NOW()
            `;
          }
        }
        await sql`DELETE FROM casino_table_players WHERE updated_at < NOW() - INTERVAL '3 minutes'`;
        const rows = await sql`
          SELECT username, shop_name, game_mode, bet_amount, status_text, last_outcome
          FROM casino_table_players
          ORDER BY updated_at DESC
          LIMIT 16
        `;
        return sendJson(res, 200, {
          ok: true,
          players: rows.map((r) => ({
            username: r.username,
            shopName: r.shop_name,
            gameMode: r.game_mode,
            betAmount: Number(r.bet_amount || 0),
            statusText: r.status_text,
            lastOutcome: r.last_outcome,
          })),
        });
      }


      if (urlPath === '/api/card-rooms') {
        await sql`
          CREATE TABLE IF NOT EXISTS card_rooms (
            room_code VARCHAR(16) PRIMARY KEY,
            room_name VARCHAR(80) NOT NULL,
            game_mode VARCHAR(20) NOT NULL DEFAULT 'baicao',
            bet_amount BIGINT NOT NULL DEFAULT 50000,
            status VARCHAR(24) NOT NULL DEFAULT 'waiting',
            players_json JSONB NOT NULL DEFAULT '[]'::jsonb,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`DELETE FROM card_rooms WHERE updated_at < NOW() - INTERVAL '10 minutes'`;

        if (req.method === 'POST') {
          const body = await readRawBody(req);
          const action = String(body.action || 'list');
          const roomCode = String(body.roomCode || '').trim().toUpperCase();
          const username = String(body.username || '').trim().toLowerCase();
          const shopName = String(body.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
          const betAmount = Math.max(10000, Math.round(Number(body.betAmount || 50000)));
          const gameMode = body.gameMode === 'xidach' ? 'xidach' : 'baicao';

          if (action === 'create') {
            const newCode = 'P' + Math.floor(1000 + Math.random() * 9000);
            const rName = String(body.roomName || `Bàn ${shopName}`).slice(0, 80);
            const players = [{ username, shopName, ready: true, scoreText: 'Đang chờ', cards: [] }];
            await sql`
              INSERT INTO card_rooms (room_code, room_name, game_mode, bet_amount, status, players_json, updated_at)
              VALUES (${newCode}, ${rName}, ${gameMode}, ${betAmount}, 'waiting', ${JSON.stringify(players)}::jsonb, NOW())
            `;
          } else if (action === 'join' && roomCode) {
            const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
            if (rows.length === 0) {
              return sendJson(res, 404, { error: 'Không tìm thấy phòng này!' });
            }
            const cur = rows[0];
            let players = Array.isArray(cur.players_json) ? cur.players_json : [];
            const exists = players.some((p) => p.username === username);
            if (!exists) {
              if (players.length >= 4) {
                return sendJson(res, 409, { error: 'Phòng đã đủ tối đa 4 người!' });
              }
              players.push({ username, shopName, ready: true, scoreText: 'Đang chờ', cards: [] });
              await sql`
                UPDATE card_rooms SET players_json = ${JSON.stringify(players)}::jsonb, updated_at = NOW()
                WHERE room_code = ${roomCode}
              `;
            }
          } else if (action === 'leave' && roomCode) {
            const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
            if (rows.length > 0) {
              let players = Array.isArray(rows[0].players_json) ? rows[0].players_json : [];
              players = players.filter((p) => p.username !== username);
              if (players.length === 0) {
                await sql`DELETE FROM card_rooms WHERE room_code = ${roomCode}`;
              } else {
                await sql`
                  UPDATE card_rooms SET players_json = ${JSON.stringify(players)}::jsonb, updated_at = NOW()
                  WHERE room_code = ${roomCode}
                `;
              }
            }
          } else if (action === 'deal' && roomCode) {
            const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
            if (rows.length > 0) {
              const cur = rows[0];
              const players = Array.isArray(cur.players_json) ? cur.players_json : [];
              const suits = ['♠', '♣', '♦', '♥'];
              const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
              const deck = [];
              for (const s of suits) for (const r of ranks) deck.push({ rank: r, suit: s, isRed: s === '♦' || s === '♥' });
              for (let i = deck.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [deck[i], deck[j]] = [deck[j], deck[i]];
              }
              const perHand = cur.game_mode === 'xidach' ? 2 : 3;
              let ptr = 0;
              const dealtPlayers = players.map((p) => {
                const hand = deck.slice(ptr, ptr + perHand);
                ptr += perHand;
                return { ...p, cards: hand, scoreText: 'Chưa nặn' };
              });
              await sql`
                UPDATE card_rooms
                SET status = 'playing', players_json = ${JSON.stringify(dealtPlayers)}::jsonb, updated_at = NOW()
                WHERE room_code = ${roomCode}
              `;
            }
          } else if (action === 'peel_done' && roomCode) {
            const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
            if (rows.length > 0) {
              let players = Array.isArray(rows[0].players_json) ? rows[0].players_json : [];
              players = players.map((p) =>
                p.username === username ? { ...p, scoreText: String(body.scoreText || 'Đã nặn xong') } : p
              );
              await sql`
                UPDATE card_rooms SET players_json = ${JSON.stringify(players)}::jsonb, updated_at = NOW()
                WHERE room_code = ${roomCode}
              `;
            }
          }
        }

        const listRows = await sql`
          SELECT room_code, room_name, game_mode, bet_amount, status, players_json
          FROM card_rooms
          ORDER BY updated_at DESC
          LIMIT 20
        `;
        return sendJson(res, 200, {
          ok: true,
          rooms: listRows.map((r) => ({
            roomCode: r.room_code,
            roomName: r.room_name,
            gameMode: r.game_mode,
            betAmount: Number(r.bet_amount || 50000),
            status: r.status,
            players: Array.isArray(r.players_json) ? r.players_json : [],
          })),
        });
      }


      if (urlPath === '/api/admin-users') {
        await sql`
          CREATE TABLE IF NOT EXISTS admin_logs (
            id SERIAL PRIMARY KEY,
            action_text TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS card_rooms (
            room_code VARCHAR(16) PRIMARY KEY,
            room_name VARCHAR(80) NOT NULL,
            game_mode VARCHAR(20) NOT NULL DEFAULT 'baicao',
            bet_amount BIGINT NOT NULL DEFAULT 50000,
            status VARCHAR(24) NOT NULL DEFAULT 'waiting',
            players_json JSONB NOT NULL DEFAULT '[]'::jsonb,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        let notice = '';

        if (req.method === 'POST') {
          const body = await readRawBody(req);
          const action = String(body.action || 'adjust_money');
          const targetUser = String(body.username || '').trim().toLowerCase().replace(/^@/, '');

          if (action === 'clear_rooms') {
            await sql`DELETE FROM card_rooms`;
            await sql`DELETE FROM casino_table_players`;
            notice = 'Đã dọn sạch toàn bộ phòng bài 4P & sới đang treo!';
            await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
          } else if (action === 'delete_room') {
            const roomCode = String(body.roomCode || '').trim().toUpperCase();
            await sql`DELETE FROM card_rooms WHERE room_code = ${roomCode}`;
            notice = `Đã giải tán phòng ${roomCode}`;
            await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
          } else {
            if (!targetUser) {
              return sendJson(res, 400, { error: 'Thiếu tên tài khoản cần thao tác' });
            }
            const existing = await sql`SELECT username, day, money, game_state FROM shop_users WHERE username = ${targetUser}`;
            if (existing.length === 0) {
              return sendJson(res, 404, { error: `Không tìm thấy tài khoản @${targetUser}` });
            }
            const cur = existing[0];
            const curState = cur.game_state && typeof cur.game_state === 'object' ? cur.game_state : {};

            if (action === 'reset_password') {
              const newHash = hashPassword('12345');
              await sql`UPDATE shop_users SET password_hash = ${newHash}, updated_at = NOW() WHERE username = ${targetUser}`;
              notice = `Đã reset mật khẩu @${targetUser} về 12345`;
              await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
            } else if (action === 'delete_user') {
              await sql`DELETE FROM shop_users WHERE username = ${targetUser}`;
              notice = `Đã xóa tài khoản @${targetUser}`;
              await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
            } else if (action === 'set_day') {
              const nextDay = Math.max(1, Math.min(999, Math.round(Number(body.day || 1))));
              const nextState = { ...curState, day: nextDay };
              await sql`
                UPDATE shop_users
                SET day = ${nextDay}, game_state = ${JSON.stringify(nextState)}::jsonb, updated_at = NOW()
                WHERE username = ${targetUser}
              `;
              notice = `Đã chỉnh @${targetUser} sang Ngày ${nextDay}`;
              await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
            } else {
              const curMoney = Number(cur.money || 0);
              const hasSet = body.setMoney !== undefined && body.setMoney !== null && body.setMoney !== '';
              const deltaMoney = Math.round(Number(body.deltaMoney || 0));
              const nextMoney = hasSet ? Math.round(Number(body.setMoney)) : curMoney + deltaMoney;
              const nextState = { ...curState, money: nextMoney };

              await sql`
                UPDATE shop_users
                SET money = ${nextMoney},
                    game_state = ${JSON.stringify(nextState)}::jsonb,
                    updated_at = NOW()
                WHERE username = ${targetUser}
              `;
              notice = hasSet
                ? `Đặt quỹ @${targetUser} = ${nextMoney.toLocaleString('vi-VN')}đ`
                : `${deltaMoney >= 0 ? 'Bơm' : 'Trừ'} ${Math.abs(deltaMoney).toLocaleString('vi-VN')}đ cho @${targetUser}`;
              await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
            }
          }
        }

        const rows = await sql`
          SELECT username, shop_name, day, money, rating_sum, rating_count, updated_at
          FROM shop_users
          ORDER BY updated_at DESC
          LIMIT 50
        `;
        const roomRows = await sql`
          SELECT room_code, room_name, game_mode, bet_amount, status, players_json
          FROM card_rooms
          ORDER BY updated_at DESC
          LIMIT 20
        `;
        const logRows = await sql`
          SELECT id, action_text, created_at
          FROM admin_logs
          ORDER BY id DESC
          LIMIT 15
        `;

        return sendJson(res, 200, {
          ok: true,
          notice,
          users: rows.map((r) => ({
            username: r.username,
            isAdmin: Boolean(r.is_admin),
            shopName: r.shop_name,
            day: Number(r.day || 1),
            money: Number(r.money || 0),
            avgRating: r.rating_count > 0 ? Number(r.rating_sum) / Number(r.rating_count) : 5.0,
          })),
          rooms: roomRows.map((r) => ({
            roomCode: r.room_code,
            roomName: r.room_name,
            gameMode: r.game_mode,
            betAmount: Number(r.bet_amount || 50000),
            status: r.status,
            players: Array.isArray(r.players_json) ? r.players_json : [],
          })),
          logs: logRows.map((l) => ({
            id: l.id,
            text: l.action_text,
            time: l.created_at,
          })),
        });
      }
      return next();
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message || 'Lỗi kết nối Neon' });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      {
        name: 'local-neon-api',
        configureServer(server) {
          server.middlewares.use(localNeonMiddleware(env));
        },
      },
    ],
  };
});
