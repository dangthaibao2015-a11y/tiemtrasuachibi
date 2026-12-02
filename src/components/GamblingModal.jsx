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
  { username: 'boba_chibi_247', shopName: 'Boba Chibi 24/7', gameMode: 'taixiu', betAmount: 50000, statusText: 'Đang canh cầu Tài Xỉu', lastOutcome: 'Ăn Đôi +150k' },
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

// Khung "nặn" / chà mở bằng chuột hoặc cảm ứng tay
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
      {/* Nội dung thật bên dưới */}
      <div style={{ opacity: revealed ? 1 : Math.min(0.95, 0.2 + (progress / 100) * 0.75), transition: 'opacity 0.1s ease' }}>
        {children}
      </div>

      {/* Lớp phủ "nặn / chà tay" kéo mở dần */}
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
  // stage: 'betting' | 'shaking' | 'scratching' | 'done'
  const [stage, setStage] = useState('betting');
  const [shakeLeft, setShakeLeft] = useState(0);
  const [scratchPct, setScratchPct] = useState(0);
  const lastPointerXRef = useRef(null);
  const pendingRoundRef = useRef(null);

  // Tài Xỉu: 'tai' | 'xiu' | 'double' | 'triple'
  const [txBetType, setTxBetType] = useState('tai');
  const [txPickNumber, setTxPickNumber] = useState(6);
  const [txDice, setTxDice] = useState([3, 4, 5]);

  // Bầu Cua
  const [pickedMascot, setPickedMascot] = useState('bau');
  const [dice, setDice] = useState([BAU_CUA_ITEMS[0], BAU_CUA_ITEMS[1], BAU_CUA_ITEMS[2]]);

  // Bài Cào
  const [bcPlayer, setBcPlayer] = useState([]);
  const [bcDealer, setBcDealer] = useState([]);

  // Xì Dách
  const [xdDeck, setXdDeck] = useState([]);
  const [xdPlayer, setXdPlayer] = useState([]);
  const [xdDealer, setXdDealer] = useState([]);
  const [xdPhase, setXdPhase] = useState('idle'); // 'idle' | 'playing' | 'scratching' | 'done'

  const reserve = GAME_CONSTANTS.MIN_RESERVE_MONEY || 100000;
  const maxBettable = Math.max(0, money - reserve);
  const effectiveBet = bet === 'ALL_IN' ? maxBettable : Math.min(bet, maxBettable);
  const canBet = maxBettable > 0 && effectiveBet > 0;

  const pushRoomStatus = useCallback(
    async (statusText, outcomeText = '') => {
      const myUser = (username || `khach_${(shopName || 'quan').slice(0, 8)}`).toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const updated = await syncCasinoRoom({
        username: myUser,
        shopName: shopName || 'Tiệm Trà Sữa Chibi',
        gameMode: gameType,
        betAmount: effectiveBet,
        statusText,
        lastOutcome: outcomeText,
      });
      if (updated && updated.length > 0) {
        setRoomPlayers(updated);
      }
    },
    [effectiveBet, gameType, shopName, username]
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

  // Bắt đầu lắc 10s cho Tài Xỉu / Bầu Cua / Bài Cào
  const startShake10s = () => {
    if (!canBet) {
      setResultMsg(`Cần giữ lại ít nhất ${formatVND(reserve)} vốn để mở quán tiếp!`);
      return;
    }
    sound.playDice();
    setShakeLeft(GAME_CONSTANTS.SHAKE_DURATION_SEC);
    setStage('shaking');
    setScratchPct(0);
    setResultMsg('🎲 Đang lắc 10 giây... Chuẩn bị nặn mở!');
    pushRoomStatus(`Đang lắc (${formatVND(effectiveBet)})...`);

    if (gameType === 'taixiu') {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const d3 = Math.floor(Math.random() * 6) + 1;
      setTxDice([d1, d2, d3]);

      const total = d1 + d2 + d3;
      const counts = [0, 0, 0, 0, 0, 0];
      [d1, d2, d3].forEach((v) => { counts[v - 1] += 1; });
      const hasDouble = counts.some((c) => c >= 2);
      const isTriple = counts.some((c) => c === 3);

      let delta = 0;
      let message = '';
      let shortOutcome = '';

      if (txBetType === 'tai') {
        if (!isTriple && total >= 11) {
          delta = effectiveBet;
          message = `NỔ TÀI (${d1}-${d2}-${d3}, tổng ${total})! Thắng +${formatVND(delta)}`;
          shortOutcome = `Tài ${total} (+${formatVND(delta)})`;
        } else {
          delta = -effectiveBet;
          message = `KHÔNG VỀ TÀI (${d1}-${d2}-${d3}, tổng ${total})! Thua -${formatVND(effectiveBet)}`;
          shortOutcome = `Thua Tài (${total})`;
        }
      } else if (txBetType === 'xiu') {
        if (!isTriple && total <= 10) {
          delta = effectiveBet;
          message = `NỔ XỈU (${d1}-${d2}-${d3}, tổng ${total})! Thắng +${formatVND(delta)}`;
          shortOutcome = `Xỉu ${total} (+${formatVND(delta)})`;
        } else {
          delta = -effectiveBet;
          message = `KHÔNG VỀ XỈU (${d1}-${d2}-${d3}, tổng ${total})! Thua -${formatVND(effectiveBet)}`;
          shortOutcome = `Thua Xỉu (${total})`;
        }
      } else if (txBetType === 'double') {
        // Đánh Đôi: trúng khi có cặp đôi (ưu tiên đúng mặt chọn ăn x4, hoặc đôi bất kỳ ăn x2)
        const exactDouble = counts[txPickNumber - 1] >= 2;
        if (exactDouble) {
          delta = effectiveBet * 4;
          message = `TRÚNG ĐÔI ${txPickNumber} (${d1}-${d2}-${d3})! Ăn đậm +${formatVND(delta)}`;
          shortOutcome = `Đôi ${txPickNumber} (+${formatVND(delta)})`;
        } else if (hasDouble) {
          delta = effectiveBet * 2;
          message = `VỀ ĐÔI (${d1}-${d2}-${d3})! Ăn +${formatVND(delta)}`;
          shortOutcome = `Đôi (+${formatVND(delta)})`;
        } else {
          delta = -effectiveBet;
          message = `TRẬT ĐÔI (${d1}-${d2}-${d3})! Mất -${formatVND(effectiveBet)}`;
          shortOutcome = `Trật Đôi`;
        }
      } else if (txBetType === 'triple') {
        // Bộ Ba / Ba Đồ: trúng khi cả 3 viên trùng mặt chọn ăn x10, hoặc ba đồ bất kỳ ăn x6
        const exactTriple = d1 === txPickNumber && d2 === txPickNumber && d3 === txPickNumber;
        if (exactTriple) {
          delta = effectiveBet * 10;
          message = `NỔ BỘ BA ${txPickNumber} ĐỒNG NHẤT (${d1}-${d2}-${d3})! Ăn +${formatVND(delta)}`;
          shortOutcome = `Ba ${txPickNumber} (+${formatVND(delta)})`;
        } else if (isTriple) {
          delta = effectiveBet * 6;
          message = `VỀ BA ĐỒ (${d1}-${d2}-${d3})! Ăn +${formatVND(delta)}`;
          shortOutcome = `Ba đồ (+${formatVND(delta)})`;
        } else {
          delta = -effectiveBet;
          message = `TRẬT BỘ BA (${d1}-${d2}-${d3})! Mất -${formatVND(effectiveBet)}`;
          shortOutcome = `Trật Ba`;
        }
      }

      pendingRoundRef.current = { delta, message, shortOutcome };
    } else if (gameType === 'baucua') {
      const rolled = [
        BAU_CUA_ITEMS[Math.floor(Math.random() * 6)],
        BAU_CUA_ITEMS[Math.floor(Math.random() * 6)],
        BAU_CUA_ITEMS[Math.floor(Math.random() * 6)],
      ];
      setDice(rolled);
      const matches = rolled.filter((d) => d.id === pickedMascot).length;
      const pickedObj = BAU_CUA_ITEMS.find((x) => x.id === pickedMascot);
      if (matches > 0) {
        const winAmt = effectiveBet * matches;
        pendingRoundRef.current = {
          delta: winAmt,
          message: `TRÚNG ${matches} CON ${pickedObj.name.toUpperCase()} ${pickedObj.icon}! Ăn +${formatVND(winAmt)}`,
          shortOutcome: `${pickedObj.name} x${matches} (+${formatVND(winAmt)})`,
        };
      } else {
        pendingRoundRef.current = {
          delta: -effectiveBet,
          message: `TRẬT RỒI! Không có ${pickedObj.name} nào -> Mất -${formatVND(effectiveBet)}`,
          shortOutcome: `Trật ${pickedObj.name}`,
        };
      }
    } else if (gameType === 'baicao') {
      const deck = createShuffledDeck();
      const pCards = deck.slice(0, 3);
      const dCards = deck.slice(3, 6);
      setBcPlayer(pCards);
      setBcDealer(dCards);
      const pEval = evalBaiCao(pCards);
      const dEval = evalBaiCao(dCards);

      if (pEval.score > dEval.score) {
        const winAmt = pEval.score === 10 ? effectiveBet * 2 : effectiveBet;
        pendingRoundRef.current = {
          delta: winAmt,
          message: `THẮNG! Bạn (${pEval.label}) ăn Nhà cái (${dEval.label}) -> +${formatVND(winAmt)}`,
          shortOutcome: `Bài Cào +${formatVND(winAmt)}`,
        };
      } else if (pEval.score < dEval.score) {
        pendingRoundRef.current = {
          delta: -effectiveBet,
          message: `THUA! Bạn (${pEval.label}) thua Nhà cái (${dEval.label}) -> -${formatVND(effectiveBet)}`,
          shortOutcome: `Thua Cào -${formatVND(effectiveBet)}`,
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

  // Xì Dách: chia bài, rút nặng, rồi nặn mở bài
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
    setResultMsg('Đã chia 2 lá! Có thể Rút thêm ("rút nặng") hoặc bấm Dằn để NẶN bài!');
    pushRoomStatus(`Đang cân bài Xì Dách (${formatVND(effectiveBet)})`);
  };

  const hitXiDach = () => {
    if (xdPhase !== 'playing' || xdPlayer.length >= 5) return;
    sound.playCard();
    const nextCard = xdDeck[0];
    const nextDeck = xdDeck.slice(1);
    const nextPlayer = [...xdPlayer, nextCard];
    setXdDeck(nextDeck);
    setXdPlayer(nextPlayer);
    const pEval = evalXiDach(nextPlayer);
    if (pEval.rankTier === 0) {
      setResultMsg(`Đã rút lá thứ ${nextPlayer.length} (quá 21 điểm) — bấm Dằn để NẶN bài xem kết cục!`);
    } else if (nextPlayer.length === 5) {
      setResultMsg('Đủ 5 lá Ngũ Linh! Bấm Dằn để NẶN bài mở kết quả!');
    } else {
      setResultMsg(`Đã rút thêm lá thứ ${nextPlayer.length}. Rút tiếp hoặc bấm Dằn để NẶN!`);
    }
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
      delta = effectiveBet;
      message = `THẮNG! Bạn (${pEval.label}) vs Nhà cái (${dEval.label}) -> +${formatVND(effectiveBet)}`;
      shortOutcome = `Xì Dách +${formatVND(effectiveBet)}`;
    } else if (outcome === -1) {
      delta = -effectiveBet;
      message = `THUA! Bạn (${pEval.label}) vs Nhà cái (${dEval.label}) -> -${formatVND(effectiveBet)}`;
      shortOutcome = `Thua Xì Dách -${formatVND(effectiveBet)}`;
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
              Quỹ: <strong>{formatVND(money)}</strong> · Cược tối đa (chừa 100k vốn): <strong style={{ color: '#fde047' }}>{formatVND(maxBettable)}</strong>
            </div>
          </div>
          <button disabled={isBusy} onClick={onClose} style={{ padding: '6px 11px', borderRadius: 8, border: '1px solid #86efac', background: '#14532d', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
            Rời sới ✕
          </button>
        </div>

        {/* Danh sách người chơi cùng sới */}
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

        {/* Mức cược */}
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

        {/* TÀI XỈU (Tài / Xỉu / Đánh Đôi / Bộ Ba + Lắc 10s + Tự nặn) */}
        {gameType === 'taixiu' && (
          <div style={tableFelt}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginBottom: 8 }}>
              {[
                { id: 'xiu', label: 'Xỉu (x1)' },
                { id: 'tai', label: 'Tài (x1)' },
                { id: 'double', label: 'Đôi (x2-4)' },
                { id: 'triple', label: 'Ba Đồ (x6-10)' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  disabled={stage === 'shaking'}
                  onClick={() => setTxBetType(opt.id)}
                  style={{
                    padding: '6px 3px',
                    borderRadius: 8,
                    border: txBetType === opt.id ? '2px solid #fde047' : '1px solid #10b981',
                    background: txBetType === opt.id ? '#b45309' : '#064e3b',
                    color: '#fff',
                    fontSize: 10.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {(txBetType === 'double' || txBetType === 'triple') && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, marginBottom: 8 }}>
                <span style={{ fontSize: 11, color: '#fef08a', fontWeight: 700 }}>Chọn mặt:</span>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    disabled={stage === 'shaking'}
                    onClick={() => setTxPickNumber(n)}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      border: txPickNumber === n ? '2px solid #fde047' : '1px solid #34d399',
                      background: txPickNumber === n ? '#ea580c' : '#052e16',
                      color: '#fff',
                      fontWeight: 900,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            )}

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
              <div style={{ background: '#052e16', borderRadius: 12, padding: 10, marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                  {txDice.map((val, i) => (
                    <div key={i} style={{ width: 52, height: 52, borderRadius: 12, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, color: val === 1 || val === 4 ? '#dc2626' : '#0f172a' }}>
                      {DICE_FACES[val - 1]}
                    </div>
                  ))}
                </div>
                <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 800, color: '#fef08a', marginTop: 5 }}>
                  Tổng: {txDice[0] + txDice[1] + txDice[2]} điểm
                </div>
              </div>
            )}

            <button
              disabled={!canBet || isBusy}
              onClick={startShake10s}
              style={{ marginTop: 8, width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet && !isBusy ? 'pointer' : 'not-allowed' }}
            >
              {stage === 'shaking' ? `Đang lắc (${shakeLeft}s)...` : `🎲 Lắc 10s & Tự Nặn (${formatVND(effectiveBet)})`}
            </button>
          </div>
        )}

        {/* BẦU CUA (Lắc 10s + Tự nặn chén) */}
        {gameType === 'baucua' && (
          <div style={tableFelt}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5, marginBottom: 8 }}>
              {BAU_CUA_ITEMS.map((item) => (
                <button
                  key={item.id}
                  disabled={stage === 'shaking'}
                  onClick={() => setPickedMascot(item.id)}
                  style={{
                    padding: '6px 3px',
                    borderRadius: 9,
                    border: pickedMascot === item.id ? '2px solid #fde047' : '1px solid #10b981',
                    background: pickedMascot === item.id ? '#ca8a04' : '#064e3b',
                    color: '#fff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                  }}
                >
                  <span style={{ fontSize: 18 }}>{item.icon}</span>
                  <span style={{ fontSize: 11, fontWeight: 800 }}>{item.name}</span>
                </button>
              ))}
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
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, background: '#052e16', borderRadius: 12, padding: 10 }}>
                {dice.map((d, i) => (
                  <div key={i} style={{ width: 54, height: 54, borderRadius: 12, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 25, lineHeight: 1 }}>{d.icon}</span>
                    <span style={{ fontSize: 10, fontWeight: 800, color: '#0f172a' }}>{d.name}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              disabled={!canBet || isBusy}
              onClick={startShake10s}
              style={{ marginTop: 8, width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet && !isBusy ? 'pointer' : 'not-allowed' }}
            >
              {stage === 'shaking' ? `Đang xóc (${shakeLeft}s)...` : `🦀 Xóc 10s & Tự Nặn (${formatVND(effectiveBet)})`}
            </button>
          </div>
        )}

        {/* BÀI CÀO (Lắc/trộn 10s + Tự nặn 3 lá bài) */}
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
              {stage === 'shaking' ? `Đang chia (${shakeLeft}s)...` : `🃏 Chia 10s & Tự Nặn Bài (${formatVND(effectiveBet)})`}
            </button>
          </div>
        )}

        {/* XÌ DÁCH (Rút nặng + Tự nặn bài) */}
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
                  ♠️ Chia Bài Xì Dách ({formatVND(effectiveBet)})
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
