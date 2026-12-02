import crypto from 'crypto';
import { ensureSchema, getSql, parseJsonBody } from './_db.js';

function hashPassword(password, salt = null) {
  const realSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, realSalt, 64).toString('hex');
  return `${realSalt}:${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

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
    const action = String(body.action || 'login');
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      return res.status(400).json({ error: 'Tài khoản 3-24 ký tự (chữ thường, số, gạch dưới)' });
    }

    if (action === 'change_password') {
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 4) {
        return res.status(400).json({ error: 'Mật khẩu mới tối thiểu 4 ký tự' });
      }
      const rows = await sql`SELECT username, password_hash FROM shop_users WHERE username = ${username}`;
      if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
        return res.status(401).json({ error: 'Mật khẩu hiện tại không đúng!' });
      }
      const nextHash = hashPassword(newPassword);
      await sql`UPDATE shop_users SET password_hash = ${nextHash}, updated_at = NOW() WHERE username = ${username}`;
      return res.status(200).json({ ok: true, message: 'Đổi mật khẩu thành công!' });
    }

    if (password.length < 4) {
      return res.status(400).json({ error: 'Mật khẩu tối thiểu 4 ký tự' });
    }

    if (action === 'register') {
      const existing = await sql`SELECT id FROM shop_users WHERE username = ${username}`;
      if (existing.length > 0) {
        return res.status(409).json({ error: 'Tên tài khoản này đã tồn tại!' });
      }
      const pwHash = hashPassword(password);
      const initialState = body.initialState || {};
      const shopName = String(initialState.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
      const day = Number(initialState.day || 1);
      const money = Number(initialState.money ?? 500000);
      const ratingSum = Number(initialState.ratingSum ?? 24);
      const ratingCount = Number(initialState.ratingCount ?? 5);

      const rows = await sql`
        INSERT INTO shop_users (username, password_hash, shop_name, day, money, rating_sum, rating_count, game_state, updated_at)
        VALUES (${username}, ${pwHash}, ${shopName}, ${day}, ${money}, ${ratingSum}, ${ratingCount}, ${JSON.stringify(initialState)}::jsonb, NOW())
        RETURNING username, is_admin, shop_name, day, money, rating_sum, rating_count, game_state
      `;
      const user = rows[0];
      return res.status(200).json({
        ok: true,
        user: {
          username: user.username,
          isAdmin: Boolean(user.is_admin),
          gameState: { ...(user.game_state || {}), shopName: user.shop_name, day: user.day, money: Number(user.money), ratingSum: user.rating_sum, ratingCount: user.rating_count },
        },
      });
    }

    // login
    const rows = await sql`
      SELECT username, password_hash, is_admin, shop_name, day, money, rating_sum, rating_count, game_state
      FROM shop_users
      WHERE username = ${username}
    `;
    if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
      return res.status(401).json({ error: 'Sai tên tài khoản hoặc mật khẩu!' });
    }
    const user = rows[0];
    return res.status(200).json({
      ok: true,
      user: {
        username: user.username,
        isAdmin: Boolean(user.is_admin),
        gameState: {
          ...(user.game_state || {}),
          shopName: user.shop_name,
          day: user.day,
          money: Number(user.money),
          ratingSum: user.rating_sum,
          ratingCount: user.rating_count,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Lỗi xác thực tài khoản' });
  }
}
