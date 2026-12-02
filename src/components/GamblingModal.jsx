import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_CONSTANTS, formatVND } from '../data/gameConfig';
import { syncCasinoRoom } from '../utils/neonClient';
import { sound } from '../utils/sound';

const SUITS = ['♠', '♣', '♦', '♥'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

const BAU_CUA_ITEMS = [
  { id: 'bau', name: 'Bầu', icon: '🍐' },
  { id: 'cua', name: 'Cua', icon: '🦀' },
  { id: 'tom', name: 'Tôm', icon: '🦐' },
  { id: 'ca', name: 'Cá', icon: '🐟' },
  { id: 'ga', name: 'Gà', icon: '🐓' },
  { id: 'nai', name: 'Nai', icon: '🦌' },
];

const NPC_ROOMMATES = [
  { username: 'boba_chibi_247', shopName: 'Boba Chibi 24/7', gameMode: 'taixiu', betAmount: 50000, statusText: 'Đang canh cầu Tài Xỉu', lastOutcome: 'Ăn Tài +50k' },
  { username: 'co_ba_via_he', shopName: 'Trà Sữa Cô Ba', gameMode: 'baucua', betAmount: 50000, statusText: 'Đang nặn chén Bầu Cua', lastOutcome: 'Trúng Cua +50k' },
];

function createShuffledDeck() {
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

function evalBaiCao(cards) {
  const isBaTay = cards.every((c) => ['J', 'Q', 'K'].includes(c.rank));
  if (isBaTay) return { score: 10, label: 'BA TÂY' };
  const total = cards.reduce((acc, c) => {
    if (c.rank === 'A') return acc + 1;
    if (['10', 'J', 'Q', 'K'].includes(c.rank)) return acc + 10;
    return acc + Number(c.rank);
  }, 0);
  const nut = total % 10;
  return { score: nut, label: `${nut} nút` };
}

function evalXiDach(cards) {
  if (cards.length === 2) {
    const aces = cards.filter((c) => c.rank === 'A').length;
    const tens = cards.filter((c) => ['10', 'J', 'Q', 'K'].includes(c.rank)).length;
    if (aces === 2) return { rankTier: 5, total: 21, label: 'XÌ BÀNG!' };
    if (aces === 1 && tens === 1) return { rankTier: 4, total: 21, label: 'XÌ DÁCH!' };
  }
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') aces += 1;
    else if (['10', 'J', 'Q', 'K'].includes(c.rank)) total += 10;
    else total += Number(c.rank);
  }
  if (aces > 0) {
    let best = total + aces;
    if (cards.length <= 3) {
      const try11 = total + 11 + (aces - 1);
      const try10 = total + 10 + (aces - 1);
      if (try11 <= 21 && try11 > best) best = try11;
      else if (try10 <= 21 && try10 > best) best = try10;
    } else {
      const try11 = total + 11 + (aces - 1);
      if (try11 <= 21 && try11 > best) best = try11;
    }
    total = best;
  }
  if (total > 21) return { rankTier: 0, total, label: `QUẮC (${total})` };
  if (cards.length === 5 && total <= 21) return { rankTier: 3, total, label: `NGŨ LINH (${total})` };
  return { rankTier: 2, total, label: `${total} điểm` };
}

function ScratchRevealBox({
  progress,
  revealed,
  onScratchMove,
  onRevealNow,
  topLabel,
  children,
  minHeight = 96,
}) {
  const draggingRef = useRef(false);

  return (
    <div
      className="scratch-pad"
      onPointerDown={(e) => {
        if (revealed) return;
        e.preventDefault();
        draggingRef.current = true;
        onScratchMove(e);
      }}
      onPointerMove={(e) => {
        if (revealed || !draggingRef.current) return;
        onScratchMove(e);
      }}
      onPointerUp={() => { draggingRef.current = false; }}
      onPointerCancel={() => { draggingRef.current = false; }}
      style={{
        position: 'relative',
        minHeight,
        borderRadius: 12,
        background: '#052e16',
        border: '2px solid #34d399',
        padding: 10,
        overflow: 'hidden',
        cursor: revealed ? 'default' : 'grab',
      }}
    >
      <div style={{ opacity: revealed ? 1 : Math.min(0.95, 0.2 + (progress / 100) * 0.75), transition: 'opacity 0.1s ease' }}>
        {children}
      </div>

      {!revealed && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
            clipPath: `inset(0 0 0 ${Math.min(100, progress)}%)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 8,
            textAlign: 'center',
            transition: 'clip-path 0.06s linear',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 900, color: '#fef08a' }}>
            🖐️ {topLabel || 'Dùng tay hoặc chuột CHÀ / NẶN để mở!'}
          </div>
          <div style={{ fontSize: 11, color: '#ecfdf5', fontWeight: 700, marginTop: 3 }}>
            Đã nặn mở: {Math.round(progress)}%
          </div>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onRevealNow}
            style={{
              marginTop: 6,
              padding: '4px 10px',
              borderRadius: 7,
              border: 'none',
              background: '#facc15',
              color: '#422006',
              fontSize: 10.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Mở phăng luôn
          </button>
        </div>
      )}
    </div>
  );
}

function CardView({ card, hidden = false }) {
  if (hidden) {
    return <div style={{ ...cardStyle, background: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)', color: '#93c5fd' }}>★</div>;
  }
  return (
    <div style={{ ...cardStyle, color: card.isRed ? '#dc2626' : '#0f172a' }}>
      <div style={{ fontSize: 13, fontWeight: 800, alignSelf: 'flex-start' }}>{card.rank}</div>
      <div style={{ fontSize: 20, lineHeight: 1 }}>{card.suit}</div>
    </div>
  );
}

export default function GamblingModal({ username, shopName, money, neonReady, onApplyResult, onClose }) {
  const [gameType, setGameType] = useState('taixiu'); // 'taixiu' | 'baucua' | 'baicao' | 'xidach'
  const [bet, setBet] = useState(50000);
  const [resultMsg, setResultMsg] = useState('Chọn trò chơi, mức cược -> Lắc 10s -> Tự nặn mở bằng tay/chuột!');
  const [roomPlayers, setRoomPlayers] = useState(NPC_ROOMMATES);

  // Giai đoạn lắc 10s & tự nặn
  const [stage, setStage] = useState('betting'); // 'betting' | 'shaking' | 'scratching' | 'done'
  const [shakeLeft, setShakeLeft] = useState(0);
  const [scratchPct, setScratchPct] = useState(0);
  const lastPointerXRef = useRef(null);
  const pendingRoundRef = useRef(null);

  // Tài Xỉu: 1 cửa Tài hoặc Xỉu + số (tổng điểm 4-17 hoặc mặt 1-6) đặt bao nhiêu tùy ý
  const [txSide, setTxSide] = useState('tai'); // 'tai' | 'xiu'
  const [txSideBet, setTxSideBet] = useState(50000);
  const [txNumberEnabled, setTxNumberEnabled] = useState(false);
  const [txPickNumber, setTxPickNumber] = useState(12); // Tổng điểm 4-17
  const [txNumberBet, setTxNumberBet] = useState(20000);
  const [txDice, setTxDice] = useState([3, 4, 5]);

  // Bầu Cua: đặt tối đa 3 ô, mỗi ô tự chọn số tiền đặt riêng
  const [bcBets, setBcBets] = useState({ bau: 30000 }); // { [id]: amount }
  const [dice, setDice] = useState([BAU_CUA_ITEMS[0], BAU_CUA_ITEMS[1], BAU_CUA_ITEMS[2]]);

  // Bài Cào
  const [bcPlayer, setBcPlayer] = useState([]);
  const [bcDealer, setBcDealer] = useState([]);

  // Xì Dách
  const [xdDeck, setXdDeck] = useState([]);
  const [xdPlayer, setXdPlayer] = useState([]);
  const [xdDealer, setXdDealer] = useState([]);
  const [xdPhase, setXdPhase] = useState('idle');

  const reserve = GAME_CONSTANTS.MIN_RESERVE_MONEY || 100000;
  const maxBettable = Math.max(0, money - reserve);

  const selectedBcEntries = Object.entries(bcBets).filter(([, amt]) => Number(amt) > 0);
  const bcTotalBet = selectedBcEntries.reduce((sum, [, amt]) => sum + Number(amt), 0);

  const txTotalBet = Number(txSideBet || 0) + (txNumberEnabled ? Number(txNumberBet || 0) : 0);

  const activeTotalBet =
    gameType === 'taixiu'
      ? txTotalBet
      : gameType === 'baucua'
      ? bcTotalBet
      : bet === 'ALL_IN'
      ? maxBettable
      : Math.min(Number(bet || 0), maxBettable);

  const canBet = maxBettable > 0 && activeTotalBet > 0 && activeTotalBet <= maxBettable;

  const pushRoomStatus = useCallback(
    async (statusText, outcomeText = '') => {
      const myUser = (username || `khach_${(shopName || 'quan').slice(0, 8)}`).toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const updated = await syncCasinoRoom({
        username: myUser,
        shopName: shopName || 'Tiệm Trà Sữa Chibi',
        gameMode: gameType,
        betAmount: activeTotalBet,
        statusText,
        lastOutcome: outcomeText,
      });
      if (updated && updated.length > 0) {
        setRoomPlayers(updated);
      }
    },
    [activeTotalBet, gameType, shopName, username]
  );

  useEffect(() => {
    pushRoomStatus(`Đang ngồi sới (${gameType.toUpperCase()})`);
    const interval = setInterval(async () => {
      const rows = await syncCasinoRoom();
      if (rows && rows.length > 0) {
        setRoomPlayers(rows);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [gameType, pushRoomStatus]);

  // Đếm ngược 10 giây khi đang lắc
  useEffect(() => {
    if (stage !== 'shaking') return;
    if (shakeLeft <= 0) {
      setStage('scratching');
      setScratchPct(0);
      lastPointerXRef.current = null;
      setResultMsg('🖐️ Đã lắc xong 10s! Dùng tay vuốt hoặc kéo chuột trên khung để NẶN mở kết quả!');
      pushRoomStatus('Đang nặn mở kết quả...');
      return;
    }
    const t = setTimeout(() => {
      sound.playDice();
      setShakeLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [pushRoomStatus, shakeLeft, stage]);

  const finalizeRound = useCallback(
    (roundData) => {
      if (!roundData) return;
      if (roundData.delta > 0) {
        sound.playWin();
        onApplyResult(roundData.delta);
      } else if (roundData.delta < 0) {
        sound.playFail();
        onApplyResult(roundData.delta);
      }
      setResultMsg(roundData.message);
      pushRoomStatus('Vừa mở bát xong', roundData.shortOutcome || roundData.message.slice(0, 45));
    },
    [onApplyResult, pushRoomStatus]
  );

  const revealNow = useCallback(() => {
    setScratchPct(100);
    if (gameType === 'xidach' && xdPhase === 'scratching') {
      setXdPhase('done');
      finalizeRound(pendingRoundRef.current);
      pendingRoundRef.current = null;
      return;
    }
    setStage('done');
    finalizeRound(pendingRoundRef.current);
    pendingRoundRef.current = null;
  }, [finalizeRound, gameType, xdPhase]);

  const handleScratchMove = (e) => {
    const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
    if (lastPointerXRef.current == null) {
      lastPointerXRef.current = clientX;
      return;
    }
    const dx = Math.abs(clientX - lastPointerXRef.current);
    lastPointerXRef.current = clientX;
    if (dx > 2) {
      sound.playScratch();
      setScratchPct((prev) => {
        const next = Math.min(100, prev + Math.max(5, dx * 0.55));
        if (next >= 100) {
          setTimeout(() => revealNow(), 60);
        }
        return next;
      });
    }
  };

  // Toggle chọn ô Bầu Cua (tối đa 3 ô)
  const toggleBcBox = (id) => {
    setBcBets((prev) => {
      if (prev[id] !== undefined) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      if (Object.keys(prev).length >= 3) {
        setResultMsg('Chỉ được đặt tối đa 3 ô Bầu Cua mỗi ván nhé!');
        return prev;
      }
      return { ...prev, [id]: Math.min(maxBettable || 20000, 20000) };
    });
  };

  const setBcBoxAmount = (id, rawVal) => {
    const val = Math.max(0, Math.round(Number(rawVal || 0)));
    setBcBets((prev) => ({ ...prev, [id]: val }));
  };

  // Bắt đầu lắc 10s
  const startShake10s = () => {
    if (!canBet) {
      setResultMsg(
        maxBettable <= 0
          ? `Cần giữ lại ít nhất ${formatVND(reserve)} vốn để mở quán tiếp!`
          : `Tổng cược vượt quá hạn mức ${formatVND(maxBettable)}!`
      );
      return;
    }
    sound.playDice();
    setShakeLeft(GAME_CONSTANTS.SHAKE_DURATION_SEC);
    setStage('shaking');
    setScratchPct(0);
    setResultMsg('🎲 Đang lắc 10 giây... Chuẩn bị nặn mở!');
    pushRoomStatus(`Đang lắc (${formatVND(activeTotalBet)})...`);

    if (gameType === 'taixiu') {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const d3 = Math.floor(Math.random() * 6) + 1;
      setTxDice([d1, d2, d3]);

      const total = d1 + d2 + d3;
      const isTriple = d1 === d2 && d2 === d3;
      const sideStake = Number(txSideBet || 0);
      const numStake = txNumberEnabled ? Number(txNumberBet || 0) : 0;

      let delta = 0;
      const notes = [];

      if (sideStake > 0) {
        const wonSide = !isTriple && ((txSide === 'tai' && total >= 11) || (txSide === 'xiu' && total <= 10));
        if (wonSide) {
          delta += sideStake;
          notes.push(`${txSide === 'tai' ? 'Tài' : 'Xỉu'} +${formatVND(sideStake)}`);
        } else {
          delta -= sideStake;
          notes.push(`Trật ${txSide === 'tai' ? 'Tài' : 'Xỉu'} -${formatVND(sideStake)}`);
        }
      }

      if (numStake > 0) {
        if (total === Number(txPickNumber)) {
          const numWin = numStake * 8;
          delta += numWin;
          notes.push(`Trúng tổng ${txPickNumber} +${formatVND(numWin)}`);
        } else {
          delta -= numStake;
          notes.push(`Trật tổng ${txPickNumber} -${formatVND(numStake)}`);
        }
      }

      const netLabel = delta >= 0 ? `+${formatVND(delta)}` : formatVND(delta);
      pendingRoundRef.current = {
        delta,
        message: `Mặt ${d1}-${d2}-${d3} (Tổng ${total}) -> ${notes.join(' | ')} (Ròng: ${netLabel})`,
        shortOutcome: `TX ${total} (${netLabel})`,
      };
    } else if (gameType === 'baucua') {
      const rolled = [
        BAU_CUA_ITEMS[Math.floor(Math.random() * 6)],
        BAU_CUA_ITEMS[Math.floor(Math.random() * 6)],
        BAU_CUA_ITEMS[Math.floor(Math.random() * 6)],
      ];
      setDice(rolled);

      let delta = 0;
      const notes = [];
      selectedBcEntries.forEach(([mascotId, stakeRaw]) => {
        const stake = Number(stakeRaw);
        const itemObj = BAU_CUA_ITEMS.find((x) => x.id === mascotId);
        const matches = rolled.filter((d) => d.id === mascotId).length;
        if (matches > 0) {
          const win = stake * matches;
          delta += win;
          notes.push(`${itemObj.name} x${matches} +${formatVND(win)}`);
        } else {
          delta -= stake;
          notes.push(`${itemObj.name} trật -${formatVND(stake)}`);
        }
      });

      const netLabel = delta >= 0 ? `+${formatVND(delta)}` : formatVND(delta);
      pendingRoundRef.current = {
        delta,
        message: `Kết quả: ${rolled.map((x) => `${x.icon}${x.name}`).join(' - ')} -> ${notes.join(' | ')} (Ròng: ${netLabel})`,
        shortOutcome: `BC (${netLabel})`,
      };
    } else if (gameType === 'baicao') {
      const deck = createShuffledDeck();
      const pCards = deck.slice(0, 3);
      const dCards = deck.slice(3, 6);
      setBcPlayer(pCards);
      setBcDealer(dCards);
      const pEval = evalBaiCao(pCards);
      const dEval = evalBaiCao(dCards);

      if (pEval.score > dEval.score) {
        const winAmt = pEval.score === 10 ? activeTotalBet * 2 : activeTotalBet;
        pendingRoundRef.current = {
          delta: winAmt,
          message: `THẮNG! Bạn (${pEval.label}) ăn Nhà cái (${dEval.label}) -> +${formatVND(winAmt)}`,
          shortOutcome: `Bài Cào +${formatVND(winAmt)}`,
        };
      } else if (pEval.score < dEval.score) {
        pendingRoundRef.current = {
          delta: -activeTotalBet,
          message: `THUA! Bạn (${pEval.label}) thua Nhà cái (${dEval.label}) -> -${formatVND(activeTotalBet)}`,
          shortOutcome: `Thua Cào -${formatVND(activeTotalBet)}`,
        };
      } else {
        pendingRoundRef.current = {
          delta: 0,
          message: `HÒA! Cả hai cùng ${pEval.label}.`,
          shortOutcome: `Hòa Cào`,
        };
      }
    }
  };

  const startXiDach = () => {
    if (!canBet) {
      setResultMsg(`Cần giữ lại ít nhất ${formatVND(reserve)} vốn để mở quán tiếp!`);
      return;
    }
    sound.playCard();
    const deck = createShuffledDeck();
    setXdPlayer([deck[0], deck[2]]);
    setXdDealer([deck[1], deck[3]]);
    setXdDeck(deck.slice(4));
    setXdPhase('playing');
    setScratchPct(0);
    setResultMsg('Đã chia 2 lá! Có thể Rút nặng hoặc bấm Dằn để NẶN bài!');
    pushRoomStatus(`Đang cân bài Xì Dách (${formatVND(activeTotalBet)})`);
  };

  const hitXiDach = () => {
    if (xdPhase !== 'playing' || xdPlayer.length >= 5) return;
    sound.playCard();
    const nextCard = xdDeck[0];
    const nextDeck = xdDeck.slice(1);
    const nextPlayer = [...xdPlayer, nextCard];
    setXdDeck(nextDeck);
    setXdPlayer(nextPlayer);
    setResultMsg(`Đã rút lá thứ ${nextPlayer.length}. Rút tiếp hoặc bấm Dằn để NẶN!`);
  };

  const standXiDachAndScratch = () => {
    const pEval = evalXiDach(xdPlayer);
    if (pEval.total < 16 && pEval.rankTier === 2) {
      setResultMsg('Chưa đủ 16 điểm mới được dằn để nặn bài nha!');
      return;
    }

    let deck = [...xdDeck];
    let dCards = [...xdDealer];
    let dEval = evalXiDach(dCards);
    while (dEval.rankTier === 2 && dEval.total < 16 && dCards.length < 5 && deck.length > 0) {
      dCards.push(deck[0]);
      deck = deck.slice(1);
      dEval = evalXiDach(dCards);
    }
    setXdDealer(dCards);
    setXdDeck(deck);

    let outcome = 0;
    if (pEval.rankTier === 0 && dEval.rankTier === 0) outcome = 0;
    else if (pEval.rankTier === 0) outcome = -1;
    else if (dEval.rankTier === 0) outcome = 1;
    else if (pEval.rankTier !== dEval.rankTier) outcome = pEval.rankTier > dEval.rankTier ? 1 : -1;
    else if (pEval.rankTier === 3) outcome = pEval.total < dEval.total ? 1 : pEval.total > dEval.total ? -1 : 0;
    else outcome = pEval.total > dEval.total ? 1 : pEval.total < dEval.total ? -1 : 0;

    let delta = 0;
    let message = '';
    let shortOutcome = '';
    if (outcome === 1) {
      delta = activeTotalBet;
      message = `THẮNG! Bạn (${pEval.label}) vs Nhà cái (${dEval.label}) -> +${formatVND(activeTotalBet)}`;
      shortOutcome = `Xì Dách +${formatVND(activeTotalBet)}`;
    } else if (outcome === -1) {
      delta = -activeTotalBet;
      message = `THUA! Bạn (${pEval.label}) vs Nhà cái (${dEval.label}) -> -${formatVND(activeTotalBet)}`;
      shortOutcome = `Thua Xì Dách -${formatVND(activeTotalBet)}`;
    } else {
      message = `HÒA! Bạn (${pEval.label}) vs Nhà cái (${dEval.label}).`;
      shortOutcome = `Hòa Xì Dách`;
    }

    pendingRoundRef.current = { delta, message, shortOutcome };
    setScratchPct(0);
    lastPointerXRef.current = null;
    setXdPhase('scratching');
    setResultMsg('🖐️ Chà / vuốt lên lá bài để NẶN mở điểm Xì Dách!');
    pushRoomStatus('Đang nặn bài Xì Dách...');
  };

  const isBusy = stage === 'shaking' || stage === 'scratching' || xdPhase === 'playing' || xdPhase === 'scratching';

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#fef08a' }}>🎲 Sới Đỏ Đen · Lắc 10s & Tự Nặn</h2>
            <div style={{ fontSize: 12, color: '#bbf7d0' }}>
              Quỹ: <strong>{formatVND(money)}</strong> · Tổng cược: <strong style={{ color: '#fde047' }}>{formatVND(activeTotalBet)}</strong> / tối đa {formatVND(maxBettable)}
            </div>
          </div>
          <button disabled={isBusy} onClick={onClose} style={{ padding: '6px 11px', borderRadius: 8, border: '1px solid #86efac', background: '#14532d', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
            Rời sới ✕
          </button>
        </div>

        {/* Người chơi cùng sới */}
        <div style={{ display: 'flex', gap: 5, overflowX: 'auto', paddingBottom: 4, marginBottom: 8 }}>
          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#a7f3d0', flexShrink: 0, alignSelf: 'center' }}>
            👥 Cùng sới ({roomPlayers.length}):
          </span>
          {roomPlayers.map((p, idx) => (
            <div
              key={`${p.username}_${idx}`}
              style={{
                background: '#052e16',
                border: '1px solid #10b981',
                borderRadius: 8,
                padding: '3px 7px',
                fontSize: 10.5,
                flexShrink: 0,
                color: '#ecfdf5',
              }}
            >
              <strong>{p.shopName}</strong> · <span>{p.statusText}</span>
              {p.lastOutcome ? <span style={{ color: '#fde047' }}> ({p.lastOutcome})</span> : null}
            </div>
          ))}
        </div>

        {/* 4 Trò chơi */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 8 }}>
          {[
            { id: 'taixiu', label: '🎲 Tài Xỉu' },
            { id: 'baucua', label: '🦀 Bầu Cua' },
            { id: 'baicao', label: '🃏 Bài Cào' },
            { id: 'xidach', label: '♠️ Xì Dách' },
          ].map((g) => (
            <button
              key={g.id}
              disabled={isBusy}
              onClick={() => {
                setGameType(g.id);
                setStage('betting');
                setXdPhase('idle');
              }}
              style={{
                padding: '7px 2px',
                borderRadius: 9,
                border: 'none',
                fontWeight: 800,
                fontSize: 11,
                cursor: 'pointer',
                background: gameType === g.id ? '#facc15' : '#14532d',
                color: gameType === g.id ? '#422006' : '#dcfce7',
              }}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* Mức cược nhanh cho Bài Cào / Xì Dách */}
        {(gameType === 'baicao' || gameType === 'xidach') && (
          <div style={{ display: 'flex', gap: 5, marginBottom: 8, flexWrap: 'wrap' }}>
            {[50000, 100000, 200000, 'ALL_IN'].map((amt) => (
              <button
                key={amt}
                disabled={isBusy}
                onClick={() => setBet(amt)}
                style={{
                  flex: 1,
                  minWidth: 68,
                  padding: '6px 4px',
                  borderRadius: 8,
                  border: bet === amt ? '2px solid #fde047' : '1px solid #166534',
                  background: bet === amt ? '#ca8a04' : '#052e16',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                {amt === 'ALL_IN' ? 'ALL-IN 🔥' : formatVND(amt)}
              </button>
            ))}
          </div>
        )}

        {/* TÀI XỈU: 1 cửa Tài hoặc Xỉu + thêm 1 số tổng 4-17 tự nhập số tiền */}
        {gameType === 'taixiu' && (
          <div style={tableFelt}>
            {/* Cửa Tài hoặc Xỉu */}
            <div style={{ background: '#052e16', borderRadius: 10, padding: 8, marginBottom: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 6 }}>
                <button
                  type="button"
                  disabled={stage === 'shaking'}
                  onClick={() => setTxSide('xiu')}
                  style={{
                    padding: '7px',
                    borderRadius: 8,
                    border: txSide === 'xiu' ? '2px solid #fde047' : '1px solid #10b981',
                    background: txSide === 'xiu' ? '#2563eb' : '#064e3b',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: 12.5,
                    cursor: 'pointer',
                  }}
                >
                  XỈU (4–10)
                </button>
                <button
                  type="button"
                  disabled={stage === 'shaking'}
                  onClick={() => setTxSide('tai')}
                  style={{
                    padding: '7px',
                    borderRadius: 8,
                    border: txSide === 'tai' ? '2px solid #fde047' : '1px solid #10b981',
                    background: txSide === 'tai' ? '#dc2626' : '#064e3b',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: 12.5,
                    cursor: 'pointer',
                  }}
                >
                  TÀI (11–17)
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 11.5, color: '#bbf7d0', fontWeight: 700 }}>Tiền cửa {txSide === 'tai' ? 'Tài' : 'Xỉu'}:</span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  disabled={stage === 'shaking'}
                  value={txSideBet}
                  onChange={(e) => setTxSideBet(Math.max(0, Number(e.target.value || 0)))}
                  style={numInputStyle}
                />
              </div>
            </div>

            {/* Cược thêm 1 con số tổng điểm (4-17), muốn đặt nhiêu đặt */}
            <div style={{ background: '#052e16', borderRadius: 10, padding: 8, marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: '#fef08a', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    disabled={stage === 'shaking'}
                    checked={txNumberEnabled}
                    onChange={(e) => setTxNumberEnabled(e.target.checked)}
                  />
                  Cược thêm 1 số tổng (ăn x8)
                </label>
                {txNumberEnabled && (
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    disabled={stage === 'shaking'}
                    value={txNumberBet}
                    onChange={(e) => setTxNumberBet(Math.max(0, Number(e.target.value || 0)))}
                    style={numInputStyle}
                  />
                )}
              </div>

              {txNumberEnabled && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((num) => (
                    <button
                      key={num}
                      type="button"
                      disabled={stage === 'shaking'}
                      onClick={() => setTxPickNumber(num)}
                      style={{
                        padding: '3px 7px',
                        borderRadius: 6,
                        border: txPickNumber === num ? '2px solid #fde047' : '1px solid #34d399',
                        background: txPickNumber === num ? '#ea580c' : '#064e3b',
                        color: '#fff',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {stage === 'shaking' ? (
              <div style={{ textAlign: 'center', padding: '14px 8px', background: '#052e16', borderRadius: 12 }}>
                <div className="shake-10s" style={{ fontSize: 36, display: 'inline-block' }}>🥣🎲</div>
                <div style={{ fontSize: 14, fontWeight: 900, color: '#fde047', marginTop: 4 }}>
                  Đang lắc... còn {shakeLeft}s
                </div>
              </div>
            ) : stage === 'scratching' ? (
              <ScratchRevealBox
                progress={scratchPct}
                revealed={false}
                onScratchMove={handleScratchMove}
                onRevealNow={revealNow}
                topLabel="Kéo / chà tay để NẶN mở 3 viên Tài Xỉu!"
              >
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                  {txDice.map((val, i) => (
                    <div key={i} style={{ width: 52, height: 52, borderRadius: 12, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, color: val === 1 || val === 4 ? '#dc2626' : '#0f172a' }}>
                      {DICE_FACES[val - 1]}
                    </div>
                  ))}
                </div>
              </ScratchRevealBox>
            ) : (
              <div style={{ background: '#052e16', borderRadius: 12, padding: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                  {txDice.map((val, i) => (
                    <div key={i} style={{ width: 48, height: 48, borderRadius: 11, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, color: val === 1 || val === 4 ? '#dc2626' : '#0f172a' }}>
                      {DICE_FACES[val - 1]}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              disabled={!canBet || isBusy}
              onClick={startShake10s}
              style={{ marginTop: 8, width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet && !isBusy ? 'pointer' : 'not-allowed' }}
            >
              {stage === 'shaking' ? `Đang lắc (${shakeLeft}s)...` : `🎲 Lắc 10s & Tự Nặn (${formatVND(activeTotalBet)})`}
            </button>
          </div>
        )}

        {/* BẦU CUA: Đặt tối đa 3 ô + tự chọn số tiền từng ô */}
        {gameType === 'baucua' && (
          <div style={tableFelt}>
            <div style={{ fontSize: 11, color: '#fef08a', fontWeight: 700, marginBottom: 6 }}>
              Chọn tối đa 3 ô ({selectedBcEntries.length}/3 ô) và nhập tiền đặt cho từng ô:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5, marginBottom: 8 }}>
              {BAU_CUA_ITEMS.map((item) => {
                const picked = bcBets[item.id] !== undefined;
                return (
                  <div
                    key={item.id}
                    style={{
                      borderRadius: 9,
                      border: picked ? '2px solid #fde047' : '1px solid #10b981',
                      background: picked ? '#064e3b' : '#052e16',
                      padding: 5,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <button
                      type="button"
                      disabled={stage === 'shaking'}
                      onClick={() => toggleBcBox(item.id)}
                      style={{
                        border: 'none',
                        borderRadius: 7,
                        padding: '4px 2px',
                        background: picked ? '#ca8a04' : 'transparent',
                        color: '#fff',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 3,
                      }}
                    >
                      <span style={{ fontSize: 16 }}>{item.icon}</span>
                      <span style={{ fontSize: 11, fontWeight: 800 }}>{item.name}</span>
                    </button>

                    {picked && (
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        disabled={stage === 'shaking'}
                        value={bcBets[item.id]}
                        onChange={(e) => setBcBoxAmount(item.id, e.target.value)}
                        style={{ ...numInputStyle, width: '100%', padding: '3px 5px', fontSize: 11 }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {stage === 'shaking' ? (
              <div style={{ textAlign: 'center', padding: '14px 8px', background: '#052e16', borderRadius: 12 }}>
                <div className="shake-10s" style={{ fontSize: 36, display: 'inline-block' }}>🥣🦀</div>
                <div style={{ fontSize: 14, fontWeight: 900, color: '#fde047', marginTop: 4 }}>
                  Đang xóc Bầu Cua... còn {shakeLeft}s
                </div>
              </div>
            ) : stage === 'scratching' ? (
              <ScratchRevealBox
                progress={scratchPct}
                revealed={false}
                onScratchMove={handleScratchMove}
                onRevealNow={revealNow}
                topLabel="Vuốt / kéo chuột để NẶN chén Bầu Cua!"
              >
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                  {dice.map((d, i) => (
                    <div key={i} style={{ width: 54, height: 54, borderRadius: 12, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 25, lineHeight: 1 }}>{d.icon}</span>
                      <span style={{ fontSize: 10, fontWeight: 800, color: '#0f172a' }}>{d.name}</span>
                    </div>
                  ))}
                </div>
              </ScratchRevealBox>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, background: '#052e16', borderRadius: 12, padding: 8 }}>
                {dice.map((d, i) => (
                  <div key={i} style={{ width: 50, height: 50, borderRadius: 11, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 23, lineHeight: 1 }}>{d.icon}</span>
                    <span style={{ fontSize: 9.5, fontWeight: 800, color: '#0f172a' }}>{d.name}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              disabled={!canBet || isBusy}
              onClick={startShake10s}
              style={{ marginTop: 8, width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet && !isBusy ? 'pointer' : 'not-allowed' }}
            >
              {stage === 'shaking' ? `Đang xóc (${shakeLeft}s)...` : `🦀 Xóc 10s & Tự Nặn (${formatVND(activeTotalBet)})`}
            </button>
          </div>
        )}

        {/* BÀI CÀO */}
        {gameType === 'baicao' && (
          <div style={tableFelt}>
            {stage === 'shaking' ? (
              <div style={{ textAlign: 'center', padding: '18px 8px', background: '#052e16', borderRadius: 12 }}>
                <div className="shake-10s" style={{ fontSize: 36, display: 'inline-block' }}>🃏🃏🃏</div>
                <div style={{ fontSize: 14, fontWeight: 900, color: '#fde047', marginTop: 4 }}>
                  Đang xào & chia bài... còn {shakeLeft}s
                </div>
              </div>
            ) : stage === 'scratching' ? (
              <ScratchRevealBox
                progress={scratchPct}
                revealed={false}
                onScratchMove={handleScratchMove}
                onRevealNow={revealNow}
                topLabel="Chà / vuốt tay để NẶN mở 3 lá bài của bạn!"
                minHeight={132}
              >
                <div style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 11.5, color: '#bbf7d0', marginBottom: 3 }}>Nhà cái ({evalBaiCao(bcDealer).label})</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {bcDealer.map((c, i) => <CardView key={i} card={c} />)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#fef08a', marginBottom: 3 }}>Bài của bạn ({evalBaiCao(bcPlayer).label})</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {bcPlayer.map((c, i) => <CardView key={i} card={c} />)}
                  </div>
                </div>
              </ScratchRevealBox>
            ) : (
              <div style={{ background: '#052e16', borderRadius: 12, padding: 10 }}>
                <div style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 11.5, color: '#bbf7d0', marginBottom: 3 }}>Nhà cái {bcDealer.length > 0 ? `(${evalBaiCao(bcDealer).label})` : ''}</div>
                  <div style={{ display: 'flex', gap: 8, minHeight: 66 }}>
                    {bcDealer.length > 0 ? bcDealer.map((c, i) => <CardView key={i} card={c} />) : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#fef08a', marginBottom: 3 }}>Bài của bạn {bcPlayer.length > 0 ? `(${evalBaiCao(bcPlayer).label})` : ''}</div>
                  <div style={{ display: 'flex', gap: 8, minHeight: 66 }}>
                    {bcPlayer.length > 0 ? bcPlayer.map((c, i) => <CardView key={i} card={c} />) : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
                  </div>
                </div>
              </div>
            )}

            <button
              disabled={!canBet || isBusy}
              onClick={startShake10s}
              style={{ marginTop: 8, width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet && !isBusy ? 'pointer' : 'not-allowed' }}
            >
              {stage === 'shaking' ? `Đang chia (${shakeLeft}s)...` : `🃏 Chia 10s & Tự Nặn Bài (${formatVND(activeTotalBet)})`}
            </button>
          </div>
        )}

        {/* XÌ DÁCH */}
        {gameType === 'xidach' && (
          <div style={tableFelt}>
            {xdPhase === 'scratching' ? (
              <ScratchRevealBox
                progress={scratchPct}
                revealed={false}
                onScratchMove={handleScratchMove}
                onRevealNow={revealNow}
                topLabel="Chà / vuốt tay để NẶN bài Xì Dách!"
                minHeight={132}
              >
                <div style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 11.5, color: '#bbf7d0', marginBottom: 3 }}>Nhà cái ({evalXiDach(xdDealer).label})</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {xdDealer.map((c, i) => <CardView key={i} card={c} />)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#fef08a', marginBottom: 3 }}>Bài của bạn ({evalXiDach(xdPlayer).label})</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {xdPlayer.map((c, i) => <CardView key={i} card={c} />)}
                  </div>
                </div>
              </ScratchRevealBox>
            ) : (
              <div style={{ background: '#052e16', borderRadius: 12, padding: 10 }}>
                <div style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 11.5, color: '#bbf7d0', marginBottom: 3 }}>
                    Nhà cái {xdPhase === 'done' && xdDealer.length > 0 ? `(${evalXiDach(xdDealer).label})` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 66 }}>
                    {xdDealer.length > 0
                      ? xdDealer.map((c, i) => <CardView key={i} card={c} hidden={xdPhase === 'playing' && i > 0} />)
                      : [0, 1].map((i) => <CardView key={i} hidden />)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#fef08a', marginBottom: 3 }}>
                    Bài của bạn {xdPhase === 'done' && xdPlayer.length > 0 ? `(${evalXiDach(xdPlayer).label})` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 66 }}>
                    {xdPlayer.length > 0
                      ? xdPlayer.map((c, i) => <CardView key={i} card={c} hidden={xdPhase === 'playing'} />)
                      : [0, 1].map((i) => <CardView key={i} hidden />)}
                  </div>
                </div>
              </div>
            )}

            <div style={{ marginTop: 8 }}>
              {xdPhase === 'idle' || xdPhase === 'done' ? (
                <button
                  disabled={!canBet}
                  onClick={startXiDach}
                  style={{ width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet ? 'pointer' : 'not-allowed' }}
                >
                  ♠️ Chia Bài Xì Dách ({formatVND(activeTotalBet)})
                </button>
              ) : xdPhase === 'playing' ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    disabled={xdPlayer.length >= 5}
                    onClick={hitXiDach}
                    style={{ flex: 1, padding: 10, borderRadius: 10, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Rút nặng ({xdPlayer.length}/5)
                  </button>
                  <button
                    onClick={standXiDachAndScratch}
                    style={{ flex: 1, padding: 10, borderRadius: 10, border: 'none', background: '#eab308', color: '#422006', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Dằn & Nặn bài
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        )}

        <div style={{ marginTop: 8, padding: '8px 11px', borderRadius: 8, background: '#052e16', border: '1px solid #166534', color: '#fef08a', fontSize: 12 }}>
          {resultMsg}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 480, maxHeight: '92vh', overflowY: 'auto', background: '#064e3b', border: '3px solid #facc15', borderRadius: 16, padding: 14, color: '#fff', boxShadow: '0 20px 50px rgba(0,0,0,0.45)' };
const tableFelt = { background: '#065f46', border: '2px solid #10b981', borderRadius: 12, padding: 10 };
const cardStyle = { width: 46, height: 64, borderRadius: 8, background: '#fff', border: '2px solid #cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '4px 6px', boxShadow: '0 3px 6px rgba(0,0,0,0.25)' };
const numInputStyle = { width: 104, padding: '5px 8px', borderRadius: 7, border: '1.5px solid #34d399', background: '#064e3b', color: '#fef08a', fontWeight: 800, fontSize: 12.5, outline: 'none' };
