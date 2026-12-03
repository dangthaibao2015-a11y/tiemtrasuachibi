import { ensureSchema, getSql, parseJsonBody } from './_db.js';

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
      const rows = await sql`
        SELECT username, shop_name, day, money, rating_sum, rating_count, game_state, updated_at
        FROM shop_users
        WHERE username = ${username}
        LIMIT 1
      `;
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy tài khoản' });
      }
      const r = rows[0];
      const gs = r.game_state && typeof r.game_state === 'object' ? r.game_state : {};
      const updatedMs = Number(gs.syncedAt || 0) || (r.updated_at ? new Date(r.updated_at).getTime() : 0);
      return res.status(200).json({
        ok: true,
        username: r.username,
        gameState: gs,
        updatedAt: updatedMs,
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const body = parseJsonBody(req);
    const username = String(body.username || '').trim().toLowerCase();
    const state = body.gameState;
    if (!username || !state || typeof state !== 'object') {
      return res.status(400).json({ error: 'Thiếu username hoặc gameState' });
    }

    const shopName = String(state.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
    const day = Math.max(1, Number(state.day || 1));
    const money = Math.round(Number(state.money ?? 0));
    const ratingSum = Math.max(0, Number(state.ratingSum ?? 0));
    const ratingCount = Math.max(1, Number(state.ratingCount ?? 1));
    const syncedAt = Number(state.syncedAt || Date.now());
    const stateToSave = { ...state, syncedAt };

    await sql`
      UPDATE shop_users
      SET shop_name = ${shopName},
          day = ${day},
          money = ${money},
          rating_sum = ${ratingSum},
          rating_count = ${ratingCount},
          game_state = ${JSON.stringify(stateToSave)}::jsonb,
          updated_at = NOW()
      WHERE username = ${username}
    `;

    return res.status(200).json({ ok: true, updatedAt: syncedAt });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Lỗi lưu/đồng bộ dữ liệu lên Neon' });
  }
}
