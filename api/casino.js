import { ensureSchema, getSql, parseJsonBody } from './_db.js';

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(200).json({ ok: false, players: [] });
  }

  try {
    await ensureSchema(sql);

    if (req.method === 'POST') {
      const body = parseJsonBody(req);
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

    // Dọn các phiên quá 3 phút không hoạt động và lấy danh sách người chơi hiện tại
    await sql`DELETE FROM casino_table_players WHERE updated_at < NOW() - INTERVAL '3 minutes'`;
    const rows = await sql`
      SELECT username, shop_name, game_mode, bet_amount, status_text, last_outcome
      FROM casino_table_players
      ORDER BY updated_at DESC
      LIMIT 16
    `;

    return res.status(200).json({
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
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Lỗi đồng bộ sới bạc' });
  }
}
