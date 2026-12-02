import { ensureSchema, getSql, parseJsonBody } from './_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const sql = getSql();
  if (!sql) {
    return res.status(503).json({ error: 'Neon DATABASE_URL chưa được kết nối' });
  }

  try {
    await ensureSchema(sql);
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

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Lỗi lưu dữ liệu lên Neon' });
  }
}
