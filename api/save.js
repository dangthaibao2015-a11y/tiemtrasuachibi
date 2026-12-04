import { ensureSchema, getSql, parseJsonBody } from './_db.js';

// Phiên bản (version) của bản lưu = mốc updated_at của DB (ms), do SERVER đặt.
// Mọi API khác (neighbors, admin...) cũng set updated_at = NOW() nên đều được tính.
// Không còn phụ thuộc đồng hồ của PC / điện thoại.

async function readLatest(sql, username) {
  const rows = await sql`
    SELECT username, shop_name, day, money, rating_sum, rating_count, game_state,
           floor(extract(epoch from updated_at) * 1000)::bigint AS updated_ms
    FROM shop_users
    WHERE username = ${username}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  const r = rows[0];
  const gs = r.game_state && typeof r.game_state === 'object' ? { ...r.game_state } : {};
  const updatedMs = Number(r.updated_ms || 0);
  return {
    username: r.username,
    updatedAt: updatedMs,
    gameState: {
      ...gs,
      shopName: String(r.shop_name || gs.shopName || 'Tiệm Trà Sữa Chibi'),
      day: Number(r.day ?? 1),
      money: Number(r.money ?? 0),
      ratingSum: Number(r.rating_sum ?? gs.ratingSum ?? 24),
      ratingCount: Number(r.rating_count ?? gs.ratingCount ?? 5),
      syncedAt: updatedMs,
    },
  };
}

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(503).json({ error: 'Neon DATABASE_URL chưa được kết nối' });
  }

  try {
    await ensureSchema(sql);

    if (req.method === 'GET') {
      const username = String(req.query?.username || '').trim().toLowerCase();
      if (!username) {
        return res.status(400).json({ error: 'Thiếu username' });
      }
      const latest = await readLatest(sql, username);
      if (!latest) {
        return res.status(404).json({ error: 'Không tìm thấy tài khoản' });
      }
      return res.status(200).json({ ok: true, ...latest, serverTime: Date.now() });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const body = parseJsonBody(req);
    const username = String(body.username || '').trim().toLowerCase();
    const state = body.gameState;
    const baseUpdatedAt = Math.floor(Number(body.baseUpdatedAt || 0));
    if (!username || !state || typeof state !== 'object') {
      return res.status(400).json({ error: 'Thiếu username hoặc gameState' });
    }
    // Client chưa tải bản server về thì KHÔNG được ghi -> chặn đè dữ liệu cũ
    if (!Number.isFinite(baseUpdatedAt) || baseUpdatedAt <= 0) {
      return res.status(400).json({ error: 'Thiếu baseUpdatedAt (client chưa đồng bộ lần đầu)' });
    }

    const shopName = String(state.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
    const day = Math.max(1, Number(state.day || 1));
    const money = Math.round(Number(state.money ?? 0));
    const ratingSum = Math.max(0, Number(state.ratingSum ?? 0));
    const ratingCount = Math.max(1, Number(state.ratingCount ?? 1));
    const stateToSave = { ...state, shopName, day, money, ratingSum, ratingCount };

    // Compare-and-swap: chỉ ghi nếu DB chưa bị ai sửa sau mốc baseUpdatedAt mà client đã thấy.
    const rows = await sql`
      UPDATE shop_users
      SET shop_name = ${shopName},
          day = ${day},
          money = ${money},
          rating_sum = ${ratingSum},
          rating_count = ${ratingCount},
          game_state = ${JSON.stringify(stateToSave)}::jsonb,
          updated_at = NOW()
      WHERE username = ${username}
        AND floor(extract(epoch from updated_at) * 1000)::bigint <= ${baseUpdatedAt}
      RETURNING floor(extract(epoch from updated_at) * 1000)::bigint AS updated_ms
    `;

    if (rows.length === 0) {
      const latest = await readLatest(sql, username);
      if (!latest) return res.status(404).json({ error: 'Không tìm thấy tài khoản' });
      // Bản trên server mới hơn -> không đè, trả bản server để client nạp về
      return res.status(409).json({ ok: false, conflict: true, latest, serverTime: Date.now() });
    }

    return res.status(200).json({ ok: true, updatedAt: Number(rows[0].updated_ms), serverTime: Date.now() });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Lỗi lưu/đồng bộ dữ liệu lên Neon' });
  }
}
