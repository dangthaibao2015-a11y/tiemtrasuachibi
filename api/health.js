import { ensureSchema, getDbUrl, getSql } from './_db.js';

export default async function handler(req, res) {
  if (!getDbUrl()) {
    return res.status(200).json({ ok: false, configured: false, message: 'Chưa cấu hình DATABASE_URL trên Neon/Vercel' });
  }
  try {
    const sql = getSql();
    await ensureSchema(sql);
    await sql`SELECT 1`;
    return res.status(200).json({ ok: true, configured: true });
  } catch (err) {
    return res.status(500).json({ ok: false, configured: true, error: err.message || 'Lỗi kết nối Neon' });
  }
}
