import { ensureSchema, getSql, parseJsonBody } from './_db.js';

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(200).json({ ok: false, messages: [] });
  }

  try {
    await ensureSchema(sql);
    await sql`
      CREATE TABLE IF NOT EXISTS xom_chat (
        id SERIAL PRIMARY KEY,
        channel VARCHAR(48) NOT NULL DEFAULT 'global',
        username VARCHAR(40) NOT NULL,
        shop_name VARCHAR(80) NOT NULL DEFAULT 'Tiệm Trà Sữa',
        text TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    const channel = String((req.query && req.query.channel) || 'global').trim().toLowerCase().slice(0, 48);

    if (req.method === 'POST') {
      const body = parseJsonBody(req);
      const ch = String(body.channel || channel || 'global').trim().toLowerCase().slice(0, 48);
      const username = String(body.username || '').trim().toLowerCase().slice(0, 40);
      const shopName = String(body.shopName || 'Tiệm Trà Sữa').slice(0, 80);
      const text = String(body.text || '').trim().slice(0, 180);
      if (username && text) {
        await sql`
          INSERT INTO xom_chat (channel, username, shop_name, text)
          VALUES (${ch}, ${username}, ${shopName}, ${text})
        `;
      }
      const rows = await sql`
        SELECT id, channel, username, shop_name, text, created_at
        FROM xom_chat
        WHERE channel = ${ch}
        ORDER BY id DESC
        LIMIT 30
      `;
      return res.status(200).json({
        ok: true,
        messages: rows.reverse().map((r) => ({
          id: r.id,
          channel: r.channel,
          username: r.username,
          shopName: r.shop_name,
          text: r.text,
          time: r.created_at,
        })),
      });
    }

    const rows = await sql`
      SELECT id, channel, username, shop_name, text, created_at
      FROM xom_chat
      WHERE channel = ${channel}
      ORDER BY id DESC
      LIMIT 30
    `;
    return res.status(200).json({
      ok: true,
      messages: rows.reverse().map((r) => ({
        id: r.id,
        channel: r.channel,
        username: r.username,
        shopName: r.shop_name,
        text: r.text,
        time: r.created_at,
      })),
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Lỗi chat' });
  }
}
