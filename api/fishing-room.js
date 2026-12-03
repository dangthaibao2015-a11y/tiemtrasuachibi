import { ensureSchema, getSql, parseJsonBody } from './_db.js';

const MAX_MAP_PLAYERS = 12;
const SEAT_PRIORITY = [1, 0, 2]; // Người đầu tiên ngồi Giữa (1), sau đó Trái (0), rồi Phải (2)

function pickSeatAndShore(existingRows, currentUsername) {
  const others = existingRows.filter((r) => r.username !== currentUsername);
  const selfRow = existingRows.find((r) => r.username === currentUsername);
  if (selfRow) {
    return {
      shore: Number(selfRow.shore || 1),
      seatIndex: SEAT_PRIORITY.includes(Number(selfRow.seat_index)) ? Number(selfRow.seat_index) : 1,
    };
  }

  for (let shore = 1; shore <= 4; shore++) {
    const taken = new Set(
      others.filter((r) => Number(r.shore || 1) === shore).map((r) => Number(r.seat_index))
    );
    for (const s of SEAT_PRIORITY) {
      if (!taken.has(s)) {
        return { shore, seatIndex: s };
      }
    }
  }
  return { shore: 1, seatIndex: 1 };
}

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(200).json({ ok: false, players: [], flexNotice: '' });
  }

  try {
    await ensureSchema(sql);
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

    let flexNotice = '';

    if (req.method === 'POST') {
      const body = parseJsonBody(req);
      const action = String(body.action || 'heartbeat');
      const username = String(body.username || '').trim().toLowerCase().replace(/^@/, '');
      const zone = body.zone === 'saltwater' ? 'saltwater' : 'freshwater';
      const roundId = Math.max(0, Number(body.roundId || 0));

      if (action === 'leave' && username) {
        await sql`DELETE FROM fishing_room_sessions WHERE username = ${username}`;
      } else if (username) {
        const zoneRows = await sql`
          SELECT username, shore, seat_index
          FROM fishing_room_sessions
          WHERE zone = ${zone}
          ORDER BY updated_at ASC
        `;
        const alreadyInZone = zoneRows.some((r) => r.username === username);
        if (!alreadyInZone && zoneRows.length >= MAX_MAP_PLAYERS) {
          return res.status(409).json({ ok: false, error: 'Khu câu này đã đủ tối đa 12 người!' });
        }

        const { shore, seatIndex } = pickSeatAndShore(zoneRows, username);
        const shopName = String(body.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
        const statusText = String(body.statusText || 'Đang ngồi ghế câu').slice(0, 140);
        const avatarJson = body.avatar && typeof body.avatar === 'object' ? body.avatar : {};

        const curRows = await sql`
          SELECT flex_json, flex_until
          FROM fishing_room_sessions
          WHERE username = ${username}
          LIMIT 1
        `;
        let flexJson = curRows[0]?.flex_json || null;
        let flexUntil = Number(curRows[0]?.flex_until || 0);

        if (action === 'flex_fish' && body.flexFish && typeof body.flexFish === 'object') {
          flexJson = body.flexFish;
          flexUntil = Date.now() + 6500;
          flexNotice = `📣 @${username} vừa khoe ${body.flexFish.name || 'cá'} (${body.flexFish.weight || 0}kg${body.flexFish.isCrown ? ' 👑' : ''})!`;
        } else if (Date.now() > flexUntil) {
          flexJson = null;
          flexUntil = 0;
        }

        await sql`
          INSERT INTO fishing_room_sessions (
            username, shop_name, zone, shore, seat_index, round_id, status_text, avatar_json, flex_json, flex_until, updated_at
          )
          VALUES (
            ${username}, ${shopName}, ${zone}, ${shore}, ${seatIndex}, ${roundId}, ${statusText},
            ${JSON.stringify(avatarJson)}::jsonb,
            ${flexJson ? JSON.stringify(flexJson) : null}::jsonb,
            ${flexUntil},
            NOW()
          )
          ON CONFLICT (username) DO UPDATE SET
            shop_name = EXCLUDED.shop_name,
            zone = EXCLUDED.zone,
            shore = EXCLUDED.shore,
            seat_index = EXCLUDED.seat_index,
            round_id = EXCLUDED.round_id,
            status_text = EXCLUDED.status_text,
            avatar_json = EXCLUDED.avatar_json,
            flex_json = EXCLUDED.flex_json,
            flex_until = EXCLUDED.flex_until,
            updated_at = NOW()
        `;
      }
    }

    const qZone = (req.query?.zone === 'saltwater' ? 'saltwater' : 'freshwater');
    const rows = await sql`
      SELECT username, shop_name, zone, shore, seat_index, round_id, status_text, avatar_json, flex_json, flex_until
      FROM fishing_room_sessions
      WHERE zone = ${qZone}
      ORDER BY shore ASC, seat_index ASC, updated_at ASC
      LIMIT 12
    `;

    const now = Date.now();
    return res.status(200).json({
      ok: true,
      flexNotice,
      players: rows.map((r) => ({
        username: r.username,
        shopName: r.shop_name,
        zone: r.zone,
        shore: Number(r.shore || 1),
        seatIndex: Number(r.seat_index ?? 1),
        roundId: Number(r.round_id || 0),
        statusText: r.status_text,
        avatar: r.avatar_json && typeof r.avatar_json === 'object' ? r.avatar_json : null,
        flexFish: r.flex_json && Number(r.flex_until || 0) > now ? r.flex_json : null,
      })),
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Lỗi đồng bộ phiên câu cá' });
  }
}
