import { ensureSchema, getSql, parseJsonBody } from './_db.js';

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(200).json({ ok: false, neighbors: [], logs: [] });
  }

  try {
    await ensureSchema(sql);
    await sql`
      CREATE TABLE IF NOT EXISTS neighbor_logs (
        id SERIAL PRIMARY KEY,
        from_user VARCHAR(40) NOT NULL,
        to_user VARCHAR(40) NOT NULL,
        action_type VARCHAR(30) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    let notice = '';
    let selfDeltaMoney = 0;
    let selfDeltaIce = 0;
    let stolenItem = null;

    if (req.method === 'POST') {
      const body = parseJsonBody(req);
      const action = String(body.action || '');
      if (action === 'heartbeat') {
        const u = String(body.fromUser || body.username || '').trim().toLowerCase();
        const act = String(body.activity || 'Đang mở quán').slice(0, 60);
        if (u) {
          await sql`
            UPDATE shop_users
            SET game_state = jsonb_set(COALESCE(game_state, '{}'::jsonb), '{activity}', ${JSON.stringify(act)}::jsonb, true),
                last_seen_at = NOW()
            WHERE username = ${u}
          `;
        }
        return res.status(200).json({ ok: true });
      }
      const fromUser = String(body.fromUser || '').trim().toLowerCase();
      const toUser = String(body.toUser || '').trim().toLowerCase();

      if (!fromUser || !toUser || fromUser === toUser) {
        return res.status(400).json({ error: 'Thiếu thông tin người ghé thăm hoặc hàng xóm!' });
      }

      const [fromRows, toRows] = await Promise.all([
        sql`SELECT username, shop_name, money, game_state FROM shop_users WHERE username = ${fromUser}`,
        sql`SELECT username, shop_name, money, rating_sum, rating_count, game_state FROM shop_users WHERE username = ${toUser}`,
      ]);

      if (fromRows.length === 0 || toRows.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy tài khoản hàng xóm!' });
      }

      const visitor = fromRows[0];
      const host = toRows[0];
      const hostState = host.game_state && typeof host.game_state === 'object' ? { ...host.game_state } : {};
      let hostMoney = Number(host.money || 0);
      let hostRatingSum = Number(host.rating_sum || 24);
      let hostRatingCount = Number(host.rating_count || 5);

      if (action === 'like_shop') {
        hostState.likes = Number(hostState.likes || 0) + 1;
        notice = `❤️ Đã thả tim cho quán ${host.shop_name}!`;
        await sql`UPDATE shop_users SET game_state = ${JSON.stringify(hostState)}::jsonb, updated_at = NOW() WHERE username = ${toUser}`;
        await sql`INSERT INTO neighbor_logs (from_user, to_user, action_type, message) VALUES (${fromUser}, ${toUser}, 'like', ${`@${fromUser} vừa thả tim ❤️ cho quán ${host.shop_name}!`})`;
      } else if (action === 'buy_drink') {
        const drinkName = String(body.drinkName || 'Trà Sữa');
        const price = Math.max(10000, Math.round(Number(body.price || 32000)));
        const reviewText = String(body.reviewText || '').trim().slice(0, 120);
        const stars = Math.min(5, Math.max(1, Number(body.stars || 5)));

        selfDeltaMoney = -price;
        hostMoney += price;
        hostState.money = hostMoney;

        if (reviewText) {
          hostRatingSum += stars;
          hostRatingCount += 1;
          const rev = {
            id: `nb_${Date.now()}`,
            customer: `Hàng xóm @${fromUser}`,
            stars,
            text: reviewText,
            reply: null,
            effectNote: null,
          };
          hostState.recentReviews = [rev, ...(hostState.recentReviews || [])].slice(0, 20);
          hostState.ratingSum = hostRatingSum;
          hostState.ratingCount = hostRatingCount;
        }

        await sql`
          UPDATE shop_users
          SET money = ${hostMoney}, rating_sum = ${hostRatingSum}, rating_count = ${hostRatingCount},
              game_state = ${JSON.stringify(hostState)}::jsonb, updated_at = NOW()
          WHERE username = ${toUser}
        `;
        notice = `🧋 Đã mua 1 ly ${drinkName} ủng hộ ${host.shop_name} (-${price.toLocaleString('vi-VN')}đ)!`;
        await sql`INSERT INTO neighbor_logs (from_user, to_user, action_type, message) VALUES (${fromUser}, ${toUser}, 'buy_drink', ${`@${fromUser} ghé mua 1 ly ${drinkName} (+${price.toLocaleString('vi-VN')}đ)${reviewText ? ` & đánh giá ${stars}⭐` : ''}!`})`;
      } else if (action === 'buy_stall') {
        const stallUid = String(body.stallUid || '');
        const garden = hostState.garden || {};
        const stall = Array.isArray(garden.stall) ? garden.stall : [];
        const targetItem = stall.find((x) => x.uid === stallUid);
        if (!targetItem) {
          return res.status(404).json({ error: 'Món này trên sạp đã có người mua mất rồi!' });
        }
        const price = Math.max(5000, Math.round(Number(targetItem.price || 25000)));
        selfDeltaMoney = -price;
        hostMoney += price;
        hostState.money = hostMoney;
        hostState.garden = { ...garden, stall: stall.filter((x) => x.uid !== stallUid) };
        stolenItem = { seedId: targetItem.seedId, name: targetItem.name, icon: targetItem.icon };

        await sql`UPDATE shop_users SET money = ${hostMoney}, game_state = ${JSON.stringify(hostState)}::jsonb, updated_at = NOW() WHERE username = ${toUser}`;
        notice = `🛍️ Đã mua ${targetItem.icon} ${targetItem.name} trên sạp của @${toUser} (-${price.toLocaleString('vi-VN')}đ)!`;
        await sql`INSERT INTO neighbor_logs (from_user, to_user, action_type, message) VALUES (${fromUser}, ${toUser}, 'buy_stall', ${`@${fromUser} đã mua ${targetItem.icon} ${targetItem.name} trên Sạp trước cửa (+${price.toLocaleString('vi-VN')}đ)!`})`;
      } else if (action === 'gift_money') {
        const amt = Math.min(200000, Math.max(10000, Math.round(Number(body.amount || 50000))));
        selfDeltaMoney = -amt;
        hostMoney += amt;
        hostState.money = hostMoney;
        await sql`UPDATE shop_users SET money = ${hostMoney}, game_state = ${JSON.stringify(hostState)}::jsonb, updated_at = NOW() WHERE username = ${toUser}`;
        notice = `🧧 Đã lì xì ${amt.toLocaleString('vi-VN')}đ cho quán ${host.shop_name}!`;
        await sql`INSERT INTO neighbor_logs (from_user, to_user, action_type, message) VALUES (${fromUser}, ${toUser}, 'gift_money', ${`@${fromUser} đã lì xì 🧧 +${amt.toLocaleString('vi-VN')}đ cho bạn!`})`;
      } else if (action === 'gift_ice') {
        const qty = 5;
        selfDeltaIce = -qty;
        hostState.iceStock = Number(hostState.iceStock || 0) + qty;
        await sql`UPDATE shop_users SET game_state = ${JSON.stringify(hostState)}::jsonb, updated_at = NOW() WHERE username = ${toUser}`;
        notice = `🧊 Đã tiếp tế +${qty} đá viên cho @${toUser}!`;
        await sql`INSERT INTO neighbor_logs (from_user, to_user, action_type, message) VALUES (${fromUser}, ${toUser}, 'gift_ice', ${`@${fromUser} đã tặng tiếp tế +${qty} đá viên 🧊 cho quán bạn!`})`;
      } else if (action === 'water_plant') {
        const potId = Number(body.potId);
        const garden = hostState.garden || {};
        const pots = Array.isArray(garden.pots) ? garden.pots : [];
        let wateredOk = false;
        const nextPots = pots.map((p) => {
          if (p.id === potId && p.seedId && !p.watered) {
            wateredOk = true;
            const rem = Math.max(0, Number(p.readyAt || 0) - Date.now());
            return { ...p, watered: true, readyAt: Date.now() + Math.round(rem * 0.85) };
          }
          return p;
        });
        if (!wateredOk) {
          return res.status(400).json({ error: 'Chậu này đã được tưới hoặc chưa trồng cây!' });
        }
        hostState.garden = { ...garden, pots: nextPots };
        selfDeltaMoney = 8000; // Thưởng nhẹ 8k cho người tốt bụng
        await sql`UPDATE shop_users SET game_state = ${JSON.stringify(hostState)}::jsonb, updated_at = NOW() WHERE username = ${toUser}`;
        notice = `💧 Đã tưới cây hộ @${toUser} (được thưởng +8.000đ thân thiện)!`;
        await sql`INSERT INTO neighbor_logs (from_user, to_user, action_type, message) VALUES (${fromUser}, ${toUser}, 'water', ${`@${fromUser} vừa qua tưới nước hộ Chậu #${potId + 1} 💧!`})`;
      } else if (action === 'steal_crop') {
        const potId = Number(body.potId);
        const garden = hostState.garden || {};
        const pots = Array.isArray(garden.pots) ? garden.pots : [];
        const pot = pots.find((p) => p.id === potId);
        if (!pot || !pot.seedId || Number(pot.readyAt || 0) > Date.now()) {
          return res.status(400).json({ error: 'Chậu này chưa chín để chôm!' });
        }
        if (Number(pot.stolenCount || 0) >= 1) {
          return res.status(400).json({ error: 'Chậu này đã bị chôm rồi, chừa cho chủ quán thu hoạch với!' });
        }

        // Kiểm tra chó giữ vườn
        if (garden.hasDog && Number(garden.dogFood || 0) > 0 && Math.random() < 0.65) {
          const fine = 25000;
          selfDeltaMoney = -fine;
          hostMoney += fine;
          hostState.money = hostMoney;
          hostState.garden = { ...garden, dogFood: Math.max(0, Number(garden.dogFood || 0) - 1) };
          await sql`UPDATE shop_users SET money = ${hostMoney}, game_state = ${JSON.stringify(hostState)}::jsonb, updated_at = NOW() WHERE username = ${toUser}`;
          notice = `🐕 BỊ BOSS CORGI BẮT TẠI TRẬN! Bạn chạy té khói và rơi lại ${fine.toLocaleString('vi-VN')}đ cho @${toUser}!`;
          await sql`INSERT INTO neighbor_logs (from_user, to_user, action_type, message) VALUES (${fromUser}, ${toUser}, 'caught', ${`🐕 Boss Corgi đã tóm gọn @${fromUser} lẻn vào chôm vườn và thu phạt +${fine.toLocaleString('vi-VN')}đ!`})`;
        } else {
          const nextPots = pots.map((p) => (p.id === potId ? { ...p, stolenCount: Number(p.stolenCount || 0) + 1 } : p));
          hostState.garden = { ...garden, pots: nextPots };
          stolenItem = { seedId: pot.seedId };
          await sql`UPDATE shop_users SET game_state = ${JSON.stringify(hostState)}::jsonb, updated_at = NOW() WHERE username = ${toUser}`;
          notice = `🥷 Chôm thành công 1 phần nông sản chín từ Chậu #${potId + 1} của @${toUser}!`;
          await sql`INSERT INTO neighbor_logs (from_user, to_user, action_type, message) VALUES (${fromUser}, ${toUser}, 'steal', ${`🥷 @${fromUser} vừa lẻn qua vườn chôm 1 phần nông sản ở Chậu #${potId + 1}!`})`;
        }
      }
    }

    const qUser = String((req.query && req.query.username) || '').trim().toLowerCase();
    const rows = await sql`
      SELECT username, shop_name, day, money, rating_sum, rating_count, game_state, updated_at, last_seen_at
      FROM shop_users
      ORDER BY GREATEST(updated_at, COALESCE(last_seen_at, updated_at)) DESC
      LIMIT 30
    `;
    const logRows = qUser
      ? await sql`
          SELECT id, from_user, to_user, action_type, message, created_at
          FROM neighbor_logs
          WHERE to_user = ${qUser} OR from_user = ${qUser}
          ORDER BY id DESC
          LIMIT 20
        `
      : await sql`
          SELECT id, from_user, to_user, action_type, message, created_at
          FROM neighbor_logs
          ORDER BY id DESC
          LIMIT 20
        `;

    return res.status(200).json({
      ok: true,
      notice,
      selfDeltaMoney,
      selfDeltaIce,
      stolenItem,
      neighbors: rows.map((r) => {
        const st = r.game_state && typeof r.game_state === 'object' ? r.game_state : {};
        const lastMs = Math.max(
          r.updated_at ? new Date(r.updated_at).getTime() : 0,
          r.last_seen_at ? new Date(r.last_seen_at).getTime() : 0
        );
        const diffSec = Math.max(0, Math.floor((Date.now() - lastMs) / 1000));
        const isOnline = diffSec <= 120;
        return {
          username: r.username,
          shopName: r.shop_name,
          day: Number(r.day || 1),
          money: Number(r.money || 0),
          avgRating: r.rating_count > 0 ? Number(r.rating_sum) / Number(r.rating_count) : 5.0,
          likes: Number(st.likes || 0),
          avatar: st.avatar || null,
          fishing: st.fishing || null,
          aquarium: Array.isArray(st.aquarium) ? st.aquarium : [],
          garden: st.garden || null,
          flavorPrices: st.flavorPrices || {},
          unlockedFlavors: st.unlockedFlavors || { classic: true },
          isOnline,
          lastSeenSec: diffSec,
          activity: String(st.activity || 'Đang mở quán'),
        };
      }).sort((a, b) => Number(b.isOnline) - Number(a.isOnline) || a.lastSeenSec - b.lastSeenSec),
      logs: logRows.map((l) => ({
        id: l.id,
        fromUser: l.from_user,
        toUser: l.to_user,
        actionType: l.action_type,
        message: l.message,
        time: l.created_at,
      })),
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Lỗi kết nối hàng xóm' });
  }
}
