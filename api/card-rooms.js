import { ensureSchema, getSql, parseJsonBody } from './_db.js';

const SUITS = ['♠', '♣', '♦', '♥'];
const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];

const BOT_PROFILES = [
  { username: 'bot_lan_via_he', shopName: '🤖 Bot Chị Lan' },
  { username: 'bot_hung_shipper', shopName: '🤖 Bot Anh Hùng' },
  { username: 'bot_vy_review', shopName: '🤖 Bot Vy Review' },
];

function buildBotPlayers(existingPlayers, targetCount = 4) {
  const result = [...existingPlayers];
  const existingNames = new Set(result.map((p) => p.username));
  for (const bp of BOT_PROFILES) {
    if (result.length >= targetCount) break;
    if (!existingNames.has(bp.username)) {
      result.push({
        username: bp.username,
        shopName: bp.shopName,
        isBot: true,
        ready: true,
        scoreText: 'Đang chờ',
        cards: [],
      });
      existingNames.add(bp.username);
    }
  }
  return result;
}

function drawDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit, isRed: suit === '♦' || suit === '♥' });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function getCardPower(c) {
  return RANKS.indexOf(String(c.rank)) * 4 + SUITS.indexOf(String(c.suit));
}

function sortTL(cards) {
  return [...cards].sort((a, b) => getCardPower(a) - getCardPower(b));
}

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(200).json({ ok: false, rooms: [] });
  }

  try {
    await ensureSchema(sql);
    await sql`
      CREATE TABLE IF NOT EXISTS card_rooms (
        room_code VARCHAR(16) PRIMARY KEY,
        room_name VARCHAR(80) NOT NULL,
        game_mode VARCHAR(20) NOT NULL DEFAULT 'baicao',
        bet_amount BIGINT NOT NULL DEFAULT 50000,
        status VARCHAR(24) NOT NULL DEFAULT 'waiting',
        players_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE card_rooms ADD COLUMN IF NOT EXISTS meta_json JSONB NOT NULL DEFAULT '{}'::jsonb`;
    await sql`DELETE FROM card_rooms WHERE updated_at < NOW() - INTERVAL '15 minutes'`;

    if (req.method === 'POST') {
      const body = parseJsonBody(req);
      const action = String(body.action || 'list');
      const roomCode = String(body.roomCode || '').trim().toUpperCase();
      const username = String(body.username || '').trim().toLowerCase();
      const shopName = String(body.shopName || 'Tiệm Trà Sữa Chibi').slice(0, 80);
      const betAmount = Math.max(10000, Math.round(Number(body.betAmount || 50000)));
      const gameMode = ['baicao', 'xidach', 'tienlen'].includes(body.gameMode) ? body.gameMode : 'baicao';
      const bankerMode = body.bankerMode === 'player' ? 'player' : 'auto';

      if (action === 'create') {
        const newCode = 'P' + Math.floor(1000 + Math.random() * 9000);
        const rName = String(body.roomName || `Bàn ${shopName}`).slice(0, 80);
        const players = [{ username, shopName, ready: true, scoreText: 'Đang chờ', cards: [] }];
        const meta = {
          bankerMode: gameMode === 'tienlen' ? 'auto' : bankerMode,
          bankerUser: gameMode !== 'tienlen' && bankerMode === 'player' ? username : null,
          bankerRequest: null,
          tl: null,
        };
        await sql`
          INSERT INTO card_rooms (room_code, room_name, game_mode, bet_amount, status, players_json, meta_json, updated_at)
          VALUES (${newCode}, ${rName}, ${gameMode}, ${betAmount}, 'waiting', ${JSON.stringify(players)}::jsonb, ${JSON.stringify(meta)}::jsonb, NOW())
        `;
      } else if (action === 'join' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy phòng này!' });
        let players = Array.isArray(rows[0].players_json) ? rows[0].players_json : [];
        if (!players.some((p) => p.username === username)) {
          if (players.length >= 4) return res.status(409).json({ error: 'Phòng đã đủ tối đa 4 người!' });
          players.push({ username, shopName, ready: true, scoreText: 'Đang chờ', cards: [] });
          await sql`UPDATE card_rooms SET players_json = ${JSON.stringify(players)}::jsonb, updated_at = NOW() WHERE room_code = ${roomCode}`;
        }
      } else if (action === 'leave' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length > 0) {
          let players = Array.isArray(rows[0].players_json) ? rows[0].players_json : [];
          let meta = rows[0].meta_json && typeof rows[0].meta_json === 'object' ? { ...rows[0].meta_json } : {};
          players = players.filter((p) => p.username !== username);
          if (players.length === 0) {
            await sql`DELETE FROM card_rooms WHERE room_code = ${roomCode}`;
          } else {
            if (meta.bankerUser === username) {
              meta.bankerUser = players[0].username;
              meta.bankerRequest = null;
            }
            await sql`UPDATE card_rooms SET players_json = ${JSON.stringify(players)}::jsonb, meta_json = ${JSON.stringify(meta)}::jsonb, updated_at = NOW() WHERE room_code = ${roomCode}`;
          }
        }
      } else if (action === 'request_banker' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length > 0) {
          const meta = rows[0].meta_json && typeof rows[0].meta_json === 'object' ? { ...rows[0].meta_json } : {};
          if (meta.bankerMode === 'player' && meta.bankerUser !== username) {
            meta.bankerRequest = { username, shopName };
            await sql`UPDATE card_rooms SET meta_json = ${JSON.stringify(meta)}::jsonb, updated_at = NOW() WHERE room_code = ${roomCode}`;
          }
        }
      } else if (action === 'respond_banker' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length > 0) {
          const meta = rows[0].meta_json && typeof rows[0].meta_json === 'object' ? { ...rows[0].meta_json } : {};
          if (meta.bankerUser === username && meta.bankerRequest) {
            if (body.accept) {
              meta.bankerUser = meta.bankerRequest.username;
            }
            meta.bankerRequest = null;
            await sql`UPDATE card_rooms SET meta_json = ${JSON.stringify(meta)}::jsonb, updated_at = NOW() WHERE room_code = ${roomCode}`;
          }
        }
      } else if (action === 'deal' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length > 0) {
          const cur = rows[0];
          const players = Array.isArray(cur.players_json) ? cur.players_json : [];
          const meta = cur.meta_json && typeof cur.meta_json === 'object' ? { ...cur.meta_json } : {};
          const deck = drawDeck();

          if (cur.game_mode === 'tienlen') {
            if (players.length < 2) {
              return res.status(400).json({ error: 'Tiến Lên cần ít nhất 2 người trong phòng!' });
            }
            let ptr = 0;
            let firstUser = players[0].username;
            let lowestPower = 999;
            const dealtPlayers = players.map((p) => {
              const hand = sortTL(deck.slice(ptr, ptr + 13));
              ptr += 13;
              // Tìm người giữ 3♠ (hoặc lá nhỏ nhất) đi trước
              const minP = getCardPower(hand[0]);
              if (minP < lowestPower) {
                lowestPower = minP;
                firstUser = p.username;
              }
              return { ...p, cards: hand, scoreText: `${hand.length} lá` };
            });

            meta.tl = {
              turnUser: firstUser,
              tableCards: [],
              lastPlayUser: null,
              passedUsers: [],
              winner: null,
              lastActionText: `Ván mới bắt đầu! Lượt @${firstUser} đánh trước.`,
            };

            await sql`
              UPDATE card_rooms
              SET status = 'playing', players_json = ${JSON.stringify(dealtPlayers)}::jsonb, meta_json = ${JSON.stringify(meta)}::jsonb, updated_at = NOW()
              WHERE room_code = ${roomCode}
            `;
          } else {
            const perHand = cur.game_mode === 'xidach' ? 2 : 3;
            let ptr = 0;
            const dealtPlayers = players.map((p) => {
              const hand = deck.slice(ptr, ptr + perHand);
              ptr += perHand;
              return { ...p, cards: hand, scoreText: 'Chưa nặn' };
            });
            await sql`
              UPDATE card_rooms
              SET status = 'playing', players_json = ${JSON.stringify(dealtPlayers)}::jsonb, updated_at = NOW()
              WHERE room_code = ${roomCode}
            `;
          }
        }
      } else if (action === 'tl_play' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length > 0) {
          const cur = rows[0];
          let players = Array.isArray(cur.players_json) ? cur.players_json : [];
          const meta = cur.meta_json && typeof cur.meta_json === 'object' ? { ...cur.meta_json } : {};
          const tl = meta.tl;
          if (!tl || tl.winner || tl.turnUser !== username) {
            return res.status(400).json({ error: 'Chưa tới lượt bạn đánh!' });
          }

          const playedIds = Array.isArray(body.cardIds) ? body.cardIds : [];
          const meIdx = players.findIndex((p) => p.username === username);
          if (meIdx === -1) return res.status(404).json({ error: 'Bạn không ở trong phòng!' });

          const myHand = players[meIdx].cards || [];
          const playedCards = myHand.filter((c) => playedIds.includes(`${c.rank}${c.suit}`));
          if (playedCards.length !== playedIds.length || playedCards.length === 0) {
            return res.status(400).json({ error: 'Lá bài không hợp lệ!' });
          }

          const remainHand = myHand.filter((c) => !playedIds.includes(`${c.rank}${c.suit}`));
          players[meIdx] = { ...players[meIdx], cards: remainHand, scoreText: `${remainHand.length} lá` };

          const comboLabel = String(body.comboLabel || `${playedCards.length} lá`);
          const isChop = Boolean(body.isChop);

          if (remainHand.length === 0) {
            tl.tableCards = playedCards;
            tl.lastPlayUser = username;
            tl.winner = username;
            tl.lastActionText = `🏆 @${username} đánh ${comboLabel} và TỚI NHẤT!`;
          } else {
            tl.tableCards = playedCards;
            tl.lastPlayUser = username;
            tl.lastActionText = isChop
              ? `🔥 @${username} CHẶT ${comboLabel}!`
              : `🃏 @${username} đánh ${comboLabel}`;

            // Chuyển lượt sang người kế tiếp chưa bỏ lượt
            const passed = tl.passedUsers || [];
            let nextIdx = (meIdx + 1) % players.length;
            for (let step = 0; step < players.length; step++) {
              const cand = players[nextIdx].username;
              if (!passed.includes(cand) && (players[nextIdx].cards || []).length > 0) {
                tl.turnUser = cand;
                break;
              }
              nextIdx = (nextIdx + 1) % players.length;
            }
          }

          meta.tl = tl;
          await sql`
            UPDATE card_rooms
            SET players_json = ${JSON.stringify(players)}::jsonb, meta_json = ${JSON.stringify(meta)}::jsonb, updated_at = NOW()
            WHERE room_code = ${roomCode}
          `;
        }
      } else if (action === 'tl_pass' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length > 0) {
          const cur = rows[0];
          const players = Array.isArray(cur.players_json) ? cur.players_json : [];
          const meta = cur.meta_json && typeof cur.meta_json === 'object' ? { ...cur.meta_json } : {};
          const tl = meta.tl;
          if (!tl || tl.winner || tl.turnUser !== username) {
            return res.status(400).json({ error: 'Chưa tới lượt bạn!' });
          }
          if (!tl.tableCards || tl.tableCards.length === 0) {
            return res.status(400).json({ error: 'Bạn đang mở vòng mới, không thể bỏ lượt!' });
          }

          const passed = Array.from(new Set([...(tl.passedUsers || []), username]));
          tl.passedUsers = passed;

          const activePlayers = players.filter((p) => !passed.includes(p.username) && (p.cards || []).length > 0);
          if (activePlayers.length <= 1) {
            // Hết vòng -> người đánh cuối cùng mở vòng mới
            const starter = tl.lastPlayUser || (activePlayers[0] ? activePlayers[0].username : players[0].username);
            tl.tableCards = [];
            tl.passedUsers = [];
            tl.turnUser = starter;
            tl.lastActionText = `🔄 Cả bàn bỏ lượt! @${starter} mở vòng mới.`;
          } else {
            const meIdx = players.findIndex((p) => p.username === username);
            let nextIdx = (meIdx + 1) % players.length;
            for (let step = 0; step < players.length; step++) {
              const cand = players[nextIdx].username;
              if (!passed.includes(cand) && (players[nextIdx].cards || []).length > 0) {
                tl.turnUser = cand;
                break;
              }
              nextIdx = (nextIdx + 1) % players.length;
            }
            tl.lastActionText = `⏭️ @${username} bỏ lượt. Tới lượt @${tl.turnUser}.`;
          }

          meta.tl = tl;
          await sql`UPDATE card_rooms SET meta_json = ${JSON.stringify(meta)}::jsonb, updated_at = NOW() WHERE room_code = ${roomCode}`;
        }
      } else if (action === 'fill_bots' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length > 0) {
          const cur = rows[0];
          const players = Array.isArray(cur.players_json) ? cur.players_json : [];
          const full4 = buildBotPlayers(players, 4);
          await sql`
            UPDATE card_rooms
            SET players_json = ${JSON.stringify(full4)}::jsonb, updated_at = NOW()
            WHERE room_code = ${roomCode}
          `;
        }
      } else if (action === 'tl_bot_step' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length > 0) {
          const cur = rows[0];
          let players = Array.isArray(cur.players_json) ? cur.players_json : [];
          const meta = cur.meta_json && typeof cur.meta_json === 'object' ? { ...cur.meta_json } : {};
          const tl = meta.tl;
          if (tl && !tl.winner) {
            const turnPl = players.find((p) => p.username === tl.turnUser);
            if (turnPl && turnPl.isBot) {
              const bIdx = players.findIndex((p) => p.username === turnPl.username);
              const hand = sortTL(turnPl.cards || []);
              const tableCards = tl.tableCards || [];
              let picked = [];
              let comboLabel = '';
              let isChop = false;

              // Bot chọn nước đi hợp lệ đơn giản & an toàn
              if (tableCards.length === 0) {
                if (hand.length > 0) {
                  picked = [hand[0]];
                  comboLabel = `Rác ${hand[0].rank}${hand[0].suit}`;
                }
              } else if (tableCards.length === 1) {
                const tPow = getCardPower(tableCards[0]);
                const beatOne = hand.find((c) => getCardPower(c) > tPow);
                if (beatOne) {
                  picked = [beatOne];
                  comboLabel = `Rác ${beatOne.rank}${beatOne.suit}`;
                }
              } else if (tableCards.length === 2 && tableCards[0].rank === tableCards[1].rank) {
                const tPow = getCardPower(tableCards[1]);
                for (let i = 0; i < hand.length - 1; i++) {
                  if (hand[i].rank === hand[i + 1].rank && getCardPower(hand[i + 1]) > tPow) {
                    picked = [hand[i], hand[i + 1]];
                    comboLabel = `Đôi ${hand[i].rank}`;
                    break;
                  }
                }
              }

              if (picked.length > 0) {
                const pIds = new Set(picked.map((x) => `${x.rank}${x.suit}`));
                const remain = hand.filter((c) => !pIds.has(`${c.rank}${c.suit}`));
                players[bIdx] = { ...turnPl, cards: remain, scoreText: `${remain.length} lá` };
                if (remain.length === 0) {
                  tl.tableCards = picked;
                  tl.lastPlayUser = turnPl.username;
                  tl.winner = turnPl.username;
                  tl.lastActionText = `🏆 ${turnPl.shopName} đánh ${comboLabel} và TỚI NHẤT!`;
                } else {
                  tl.tableCards = picked;
                  tl.lastPlayUser = turnPl.username;
                  tl.lastActionText = `🤖 ${turnPl.shopName} đánh ${comboLabel}`;
                  const passed = tl.passedUsers || [];
                  let nextIdx = (bIdx + 1) % players.length;
                  for (let step = 0; step < players.length; step++) {
                    const cand = players[nextIdx].username;
                    if (!passed.includes(cand) && (players[nextIdx].cards || []).length > 0) {
                      tl.turnUser = cand;
                      break;
                    }
                    nextIdx = (nextIdx + 1) % players.length;
                  }
                }
              } else {
                // Bot bỏ lượt
                const passed = Array.from(new Set([...(tl.passedUsers || []), turnPl.username]));
                tl.passedUsers = passed;
                const activePlayers = players.filter((p) => !passed.includes(p.username) && (p.cards || []).length > 0);
                if (activePlayers.length <= 1) {
                  const starter = tl.lastPlayUser || (activePlayers[0] ? activePlayers[0].username : players[0].username);
                  tl.tableCards = [];
                  tl.passedUsers = [];
                  tl.turnUser = starter;
                  tl.lastActionText = `🔄 Hết vòng! @${starter} mở vòng mới.`;
                } else {
                  let nextIdx = (bIdx + 1) % players.length;
                  for (let step = 0; step < players.length; step++) {
                    const cand = players[nextIdx].username;
                    if (!passed.includes(cand) && (players[nextIdx].cards || []).length > 0) {
                      tl.turnUser = cand;
                      break;
                    }
                    nextIdx = (nextIdx + 1) % players.length;
                  }
                  tl.lastActionText = `⏭️ ${turnPl.shopName} bỏ lượt → Lượt @${tl.turnUser}.`;
                }
              }

              meta.tl = tl;
              await sql`
                UPDATE card_rooms
                SET players_json = ${JSON.stringify(players)}::jsonb, meta_json = ${JSON.stringify(meta)}::jsonb, updated_at = NOW()
                WHERE room_code = ${roomCode}
              `;
            }
          }
        }
      } else if (action === 'peel_done' && roomCode) {
        const rows = await sql`SELECT * FROM card_rooms WHERE room_code = ${roomCode}`;
        if (rows.length > 0) {
          let players = Array.isArray(rows[0].players_json) ? rows[0].players_json : [];
          players = players.map((p) =>
            p.username === username ? { ...p, scoreText: String(body.scoreText || 'Đã nặn xong') } : p
          );
          await sql`UPDATE card_rooms SET players_json = ${JSON.stringify(players)}::jsonb, updated_at = NOW() WHERE room_code = ${roomCode}`;
        }
      }
    }

    const listRows = await sql`
      SELECT room_code, room_name, game_mode, bet_amount, status, players_json, meta_json
      FROM card_rooms
      ORDER BY updated_at DESC
      LIMIT 20
    `;

    return res.status(200).json({
      ok: true,
      rooms: listRows.map((r) => ({
        roomCode: r.room_code,
        roomName: r.room_name,
        gameMode: r.game_mode,
        betAmount: Number(r.bet_amount || 50000),
        status: r.status,
        players: Array.isArray(r.players_json) ? r.players_json : [],
        meta: r.meta_json && typeof r.meta_json === 'object' ? r.meta_json : {},
      })),
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Lỗi phòng đánh bài' });
  }
}
