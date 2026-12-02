import crypto from 'crypto';
import { ensureSchema, getSql, parseJsonBody } from './_db.js';

function hashPassword(password) {
  const realSalt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, realSalt, 64).toString('hex');
  return `${realSalt}:${derived}`;
}

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(200).json({ ok: false, users: [], rooms: [], logs: [] });
  }

  try {
    await ensureSchema(sql);
    await sql`
      CREATE TABLE IF NOT EXISTS admin_logs (
        id SERIAL PRIMARY KEY,
        action_text TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS card_rooms (
        room_code VARCHAR(16) PRIMARY KEY,
        room_name VARCHAR(80) NOT NULL,
        game_mode VARCHAR(20) NOT NULL DEFAULT 'baicao',
        bet_amount BIGINT NOT NULL DEFAULT 50000,
        status VARCHAR(24) NOT NULL DEFAULT 'waiting',
        players_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    let notice = '';

    if (req.method === 'POST') {
      const body = parseJsonBody(req);
      const action = String(body.action || 'adjust_money');
      const targetUser = String(body.username || '').trim().toLowerCase().replace(/^@/, '');

      if (action === 'clear_rooms') {
        await sql`DELETE FROM card_rooms`;
        await sql`DELETE FROM casino_table_players`;
        notice = 'Đã dọn sạch toàn bộ phòng bài 4P & sới đang treo!';
        await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
      } else if (action === 'delete_room') {
        const roomCode = String(body.roomCode || '').trim().toUpperCase();
        await sql`DELETE FROM card_rooms WHERE room_code = ${roomCode}`;
        notice = `Đã giải tán phòng ${roomCode}`;
        await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
      } else {
        if (!targetUser) {
          return res.status(400).json({ error: 'Thiếu tên tài khoản cần thao tác' });
        }
        const existing = await sql`SELECT username, day, money, game_state FROM shop_users WHERE username = ${targetUser}`;
        if (existing.length === 0) {
          return res.status(404).json({ error: `Không tìm thấy tài khoản @${targetUser}` });
        }
        const cur = existing[0];
        const curState = cur.game_state && typeof cur.game_state === 'object' ? cur.game_state : {};

        if (action === 'reset_password') {
          const defaultPass = '12345';
          const newHash = hashPassword(defaultPass);
          await sql`
            UPDATE shop_users
            SET password_hash = ${newHash}, updated_at = NOW()
            WHERE username = ${targetUser}
          `;
          notice = `Đã reset mật khẩu @${targetUser} về 12345`;
          await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
        } else if (action === 'delete_user') {
          await sql`DELETE FROM shop_users WHERE username = ${targetUser}`;
          notice = `Đã xóa tài khoản @${targetUser}`;
          await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
        } else if (action === 'set_day') {
          const nextDay = Math.max(1, Math.min(999, Math.round(Number(body.day || 1))));
          const nextState = { ...curState, day: nextDay };
          await sql`
            UPDATE shop_users
            SET day = ${nextDay}, game_state = ${JSON.stringify(nextState)}::jsonb, updated_at = NOW()
            WHERE username = ${targetUser}
          `;
          notice = `Đã chỉnh @${targetUser} sang Ngày ${nextDay}`;
          await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
        } else {
          // adjust_money or set_money
          const curMoney = Number(cur.money || 0);
          const hasSet = body.setMoney !== undefined && body.setMoney !== null && body.setMoney !== '';
          const deltaMoney = Math.round(Number(body.deltaMoney || 0));
          const nextMoney = hasSet ? Math.round(Number(body.setMoney)) : curMoney + deltaMoney;
          const nextState = { ...curState, money: nextMoney };

          await sql`
            UPDATE shop_users
            SET money = ${nextMoney},
                game_state = ${JSON.stringify(nextState)}::jsonb,
                updated_at = NOW()
            WHERE username = ${targetUser}
          `;
          notice = hasSet
            ? `Đặt quỹ @${targetUser} = ${nextMoney.toLocaleString('vi-VN')}đ`
            : `${deltaMoney >= 0 ? 'Bơm' : 'Trừ'} ${Math.abs(deltaMoney).toLocaleString('vi-VN')}đ cho @${targetUser}`;
          await sql`INSERT INTO admin_logs (action_text) VALUES (${notice})`;
        }
      }
    }

    const rows = await sql`
      SELECT username, is_admin, shop_name, day, money, rating_sum, rating_count, updated_at
      FROM shop_users
      ORDER BY updated_at DESC
      LIMIT 50
    `;
    const roomRows = await sql`
      SELECT room_code, room_name, game_mode, bet_amount, status, players_json
      FROM card_rooms
      ORDER BY updated_at DESC
      LIMIT 20
    `;
    const logRows = await sql`
      SELECT id, action_text, created_at
      FROM admin_logs
      ORDER BY id DESC
      LIMIT 15
    `;

    return res.status(200).json({
      ok: true,
      notice,
      users: rows.map((r) => ({
        username: r.username,
        shopName: r.shop_name,
        day: Number(r.day || 1),
        money: Number(r.money || 0),
        avgRating: r.rating_count > 0 ? Number(r.rating_sum) / Number(r.rating_count) : 5.0,
      })),
      rooms: roomRows.map((r) => ({
        roomCode: r.room_code,
        roomName: r.room_name,
        gameMode: r.game_mode,
        betAmount: Number(r.bet_amount || 50000),
        status: r.status,
        players: Array.isArray(r.players_json) ? r.players_json : [],
      })),
      logs: logRows.map((l) => ({
        id: l.id,
        text: l.action_text,
        time: l.created_at,
      })),
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Lỗi quản lý hệ thống' });
  }
}
