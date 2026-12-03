import { ensureSchema, getSql } from './_db.js';

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(200).json({ ok: false, entries: [] });
  }

  try {
    await ensureSchema(sql);
    const rows = await sql`
      SELECT username, shop_name, day, money, rating_sum, rating_count, game_state, updated_at
      FROM shop_users
      ORDER BY money DESC, day DESC
      LIMIT 25
    `;

    const entries = rows.map((r) => ({
      username: r.username,
      shopName: r.shop_name,
      day: Number(r.day || 1),
      money: Number(r.money || 0),
      avgRating: r.rating_count > 0 ? Number(r.rating_sum) / Number(r.rating_count) : 5.0,
      ratingCount: Number(r.rating_count || 0),
      avatar: r.game_state?.avatar || null,
      fishing: r.game_state?.fishing || null,
    }));

    return res.status(200).json({ ok: true, entries });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Lỗi tải bảng xếp hạng' });
  }
}
