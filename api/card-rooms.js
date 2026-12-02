import { ensureSchema, getSql, parseJsonBody } from './_db.js';

const SUITS = ['♠', '♣', '♦', '♥'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function drawDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit, isRed: suit === '♦' || suit === '♥' });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(200).json({ ok: false, rooms: [] });
  }

  try {
    await ensureSchema(sql);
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
      const body = parseJsonBody(req);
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
          return res.status(404).json({ error: 'Không tìm thấy phòng này!' });
        }
        let players = Array.isArray(rows[0].players_json) ? rows[0].players_json : [];
        if (!players.some((p) => p.username === username)) {
          if (players.length >= 4) {
            return res.status(409).json({ error: 'Phòng đã đủ tối đa 4 người!' });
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
          const deck = drawDeck();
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

    return res.status(200).json({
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
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Lỗi phòng đánh bài' });
  }
}
