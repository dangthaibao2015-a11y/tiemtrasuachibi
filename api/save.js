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
      const gs = r.game_state && typeof r.game_state === 'object' ? { ...r.game_state } : {};
      const dbMoney = Number(r.money ?? 0);
      const dbDay = Number(r.day ?? 1);
      const dbShopName = String(r.shop_name || gs.shopName || 'Tiệm Trà Sữa Chibi');
      const dbRatingSum = Number(r.rating_sum ?? gs.ratingSum ?? 24);
      const dbRatingCount = Number(r.rating_count ?? gs.ratingCount ?? 5);

      const dbUpdatedMs = r.updated_at ? new Date(r.updated_at).getTime() : 0;
      const clientTs = Number(gs.syncedAt || 0);
      // Use clientTs if valid, else dbUpdatedMs
      const updatedMs = clientTs > 0 ? clientTs : dbUpdatedMs;

      const normalizedState = {
        ...gs,
        shopName: dbShopName,
        day: dbDay,
        money: dbMoney,
        ratingSum: dbRatingSum,
        ratingCount: dbRatingCount,
        syncedAt: updatedMs,
      };

      return res.status(200).json({
        ok: true,
        username: r.username,
        gameState: normalizedState,
        updatedAt: updatedMs,
        serverTime: Date.now(),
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
    const nowServer = Date.now();
    const syncedAt = Math.max(nowServer, Number(state.syncedAt || 0));
    const stateToSave = {
      ...state,
      shopName,
      day,
      money,
      ratingSum,
      ratingCount,
      syncedAt,
    };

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

    return res.status(200).json({ ok: true, updatedAt: syncedAt, serverTime: nowServer });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Lỗi lưu/đồng bộ dữ liệu lên Neon' });
  }
}
