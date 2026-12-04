import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GAME_CONSTANTS, formatVND } from '../data/gameConfig';
import { syncCardRooms, syncCasinoRoom } from '../utils/neonClient';
import { sound } from '../utils/sound';
import { canBeatTienLen, cardId, sortTienLenCards } from '../utils/tienLenRules';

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
  { username: 'co_ba_via_he', shopName: 'Trà Sữa Cô Ba', gameMode: 'baucua', betAmount: 50000, statusText: 'Đang nặn tô Bầu Cua', lastOutcome: 'Trúng Cua +50k' },
];

// Đồng bộ phiên toàn sới: 5s đặt -> 3s lắc -> 5s khui (hết 5s không tự khui thì tự mở) = 13s / phiên
const ROUND_BET_SEC = 10;
const ROUND_SHAKE_SEC = 3;
const ROUND_REVEAL_SEC = 5;
const ROUND_TOTAL_SEC = ROUND_BET_SEC + ROUND_SHAKE_SEC + ROUND_REVEAL_SEC;

function seededRand(seed) {
  let x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function getGlobalRoundInfo(nowMs = Date.now()) {
  const totalSec = Math.floor(nowMs / 1000);
  const roundId = Math.floor(totalSec / ROUND_TOTAL_SEC);
  const secInRound = totalSec % ROUND_TOTAL_SEC;

  let phase = 'betting';
  let phaseLeft = ROUND_BET_SEC - secInRound;
  if (secInRound >= ROUND_BET_SEC && secInRound < ROUND_BET_SEC + ROUND_SHAKE_SEC) {
    phase = 'shaking';
    phaseLeft = ROUND_BET_SEC + ROUND_SHAKE_SEC - secInRound;
  } else if (secInRound >= ROUND_BET_SEC + ROUND_SHAKE_SEC) {
    phase = 'reveal';
    phaseLeft = ROUND_TOTAL_SEC - secInRound;
  }

  // Kết quả đồng bộ 100% cho tất cả người chơi theo roundId
  const txDice = [
    Math.floor(seededRand(roundId * 13 + 1) * 6) + 1,
    Math.floor(seededRand(roundId * 13 + 2) * 6) + 1,
    Math.floor(seededRand(roundId * 13 + 3) * 6) + 1,
  ];
  const bcDice = [
    BAU_CUA_ITEMS[Math.floor(seededRand(roundId * 29 + 1) * 6)],
    BAU_CUA_ITEMS[Math.floor(seededRand(roundId * 29 + 2) * 6)],
    BAU_CUA_ITEMS[Math.floor(seededRand(roundId * 29 + 3) * 6)],
  ];

  return { roundId, secInRound, phase, phaseLeft, txDice, bcDice };
}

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

function RoundPlate({ itemsKey, children }) {
  const items = React.Children.toArray(children);
  const spots = useMemo(() => {
    const presets = [
      [{ top: 24, left: 26, rot: -18 }, { top: 38, left: 96, rot: 22 }, { top: 96, left: 54, rot: -11 }],
      [{ top: 30, left: 74, rot: 16 }, { top: 82, left: 24, rot: -24 }, { top: 94, left: 94, rot: 14 }],
      [{ top: 22, left: 52, rot: -14 }, { top: 76, left: 32, rot: 19 }, { top: 72, left: 96, rot: -21 }],
    ];
    const hash = String(itemsKey || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return presets[hash % presets.length];
  }, [itemsKey]);

  return (
    <div style={plateCircleStyle}>
      {items.slice(0, 3).map((item, idx) => {
        const sp = spots[idx] || { top: 50, left: 50, rot: 0 };
        return (
          <div key={idx} style={{ position: 'absolute', top: sp.top, left: sp.left, transform: `rotate(${sp.rot}deg)` }}>
            {item}
          </div>
        );
      })}
    </div>
  );
}

function BowlRevealArea({ revealed, locked = false, onRevealComplete, bowlLabel = 'Kéo nắp qua để nặn!', children }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => {
    setOffset({ x: 0, y: 0 });
    dragStartRef.current = null;
    doneRef.current = false;
  }, [revealed, locked]);

  const handlePointerDown = (e) => {
    if (revealed || locked || doneRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = e.touches?.[0] || e;
    dragStartRef.current = { x: pt.clientX - offset.x, y: pt.clientY - offset.y };
  };

  const handlePointerMove = (e) => {
    if (revealed || locked || doneRef.current || !dragStartRef.current) return;
    const pt = e.touches?.[0] || e;
    const nx = pt.clientX - dragStartRef.current.x;
    const ny = pt.clientY - dragStartRef.current.y;
    setOffset({ x: nx, y: ny });

    const dist = Math.hypot(nx, ny);
    if (dist > 12) sound.playScratch();
    if (dist >= 100 && !doneRef.current) {
      doneRef.current = true;
      setTimeout(() => onRevealComplete(), 80);
    }
  };

  const handlePointerUp = () => { dragStartRef.current = null; };
  const pct = Math.min(100, Math.round((Math.hypot(offset.x, offset.y) / 100) * 100));

  return (
    <div style={{ position: 'relative', background: '#052e16', borderRadius: 14, padding: '10px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', minHeight: 172 }}>
      {children}
      {!revealed && (
        <div
          className="scratch-pad"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            position: 'absolute',
            width: 174,
            height: 174,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 30%, #fef3c7 0%, #f59e0b 52%, #92400e 100%)',
            border: '4px solid #78350f',
            boxShadow: '0 12px 26px rgba(0, 0, 0, 0.55), inset 0 4px 10px rgba(255, 255, 255, 0.65)',
            transform: `translate(${offset.x}px, ${offset.y}px)`,
            transition: dragStartRef.current ? 'none' : 'transform 0.16s ease-out',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: locked ? 'default' : 'grab',
            zIndex: 4,
            padding: 14,
            textAlign: 'center',
          }}
        >
          <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #fffbeb, #d97706)', border: '2.5px solid #78350f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, marginBottom: 4 }}>🥣</div>
          <div style={{ fontSize: 11, fontWeight: 900, color: '#451a03', lineHeight: 1.2 }}>{bowlLabel}</div>
          {!locked && <div style={{ fontSize: 10, fontWeight: 800, color: '#78350f', marginTop: 2 }}>Kéo mở: {pct}%</div>}
        </div>
      )}
    </div>
  );
}

function CardSqueezeOverlay({ card, onPeelComplete, onClose }) {
  const [peelPct, setPeelPct] = useState(0);
  const startPosRef = useRef(null);
  const completedRef = useRef(false);

  const handlePointerDown = (e) => {
    if (completedRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = e.touches?.[0] || e;
    startPosRef.current = { x: pt.clientX, y: pt.clientY };
  };

  const handlePointerMove = (e) => {
    if (completedRef.current || !startPosRef.current) return;
    const pt = e.touches?.[0] || e;
    const dist = Math.hypot(pt.clientX - startPosRef.current.x, pt.clientY - startPosRef.current.y);
    const nextPct = Math.min(100, Math.round((dist / 90) * 50));
    if (nextPct !== peelPct) { sound.playScratch(); setPeelPct(nextPct); }
    if (nextPct >= 50 && !completedRef.current) {
      completedRef.current = true;
      setPeelPct(100);
      setTimeout(() => onPeelComplete(), 120);
    }
  };

  const blueShiftX = Math.round((peelPct / 50) * 62);
  const blueShiftY = Math.round((peelPct / 50) * 28);
  const blueTiltDeg = Math.min(45, (peelPct / 50) * 45);

  return (
    <div style={squeezeBackdrop}>
      <div className="pop-in" style={squeezeCardBox}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 8 }}>
          <span style={{ fontSize: 12.5, fontWeight: 900, color: '#fef08a' }}>🖐️ Nặn Lá Bài (kéo lớp xanh 50%)</span>
          <button type="button" onClick={onClose} style={{ padding: '3px 8px', borderRadius: 6, border: 'none', background: '#334155', color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>✕</button>
        </div>
        <div
          className="scratch-pad"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => { startPosRef.current = null; }}
          onPointerCancel={() => { startPosRef.current = null; }}
          style={{ position: 'relative', width: 120, height: 168, borderRadius: 14, overflow: 'hidden', boxShadow: '0 14px 28px rgba(0,0,0,0.45)', cursor: 'grab', background: '#ffffff', border: '2.5px solid #cbd5e1' }}
        >
          <div style={{ position: 'absolute', inset: 0, color: card.isRed ? '#dc2626' : '#0f172a', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '8px 10px', pointerEvents: 'none' }}>
            <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1 }}>{card.rank}</div>
            <div style={{ fontSize: 44, lineHeight: 1, textAlign: 'center' }}>{card.suit}</div>
            <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1, alignSelf: 'flex-end', transform: 'rotate(180deg)' }}>{card.rank}</div>
          </div>
          <div style={{ position: 'absolute', inset: -18, background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 55%, #1e3a8a 100%)', borderLeft: '3px solid #93c5fd', color: '#dbeafe', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transformOrigin: 'bottom left', transform: `translate(${blueShiftX}px, ${blueShiftY}px) rotate(${blueTiltDeg}deg)`, transition: startPosRef.current ? 'none' : 'transform 0.16s ease-out', pointerEvents: 'none' }}>
            <div style={{ fontSize: 28 }}>★</div>
            <div style={{ fontSize: 10.5, fontWeight: 800, marginTop: 4 }}>Kéo lớp xanh</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardView({ card, hidden = false, selected = false, onClick = null, badge = '', small = false }) {
  const baseStyle = small ? smallCardStyle : cardStyle;
  if (hidden) {
    return (
      <button type="button" onClick={onClick || undefined} style={{ ...baseStyle, background: 'linear-gradient(135deg, #2563eb, #1e3a8a)', border: onClick ? '2.5px solid #fde047' : '2px solid #93c5fd', color: '#93c5fd', cursor: onClick ? 'pointer' : 'default', position: 'relative' }}>
        <div style={{ fontSize: small ? 13 : 18 }}>★</div>
        {badge && <div style={{ fontSize: 8, fontWeight: 900, color: '#fde047', background: 'rgba(0,0,0,0.35)', borderRadius: 4, padding: '1px 3px' }}>{badge}</div>}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick || undefined}
      style={{
        ...baseStyle,
        color: card.isRed ? '#dc2626' : '#0f172a',
        border: selected ? '2.5px solid #facc15' : '1.8px solid #cbd5e1',
        transform: selected ? 'translateY(-10px)' : 'none',
        boxShadow: selected ? '0 8px 14px rgba(250,204,21,0.45)' : baseStyle.boxShadow,
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <div style={{ fontSize: small ? 11 : 13, fontWeight: 900, alignSelf: 'flex-start', lineHeight: 1 }}>{card.rank}</div>
      <div style={{ fontSize: small ? 16 : 20, lineHeight: 1 }}>{card.suit}</div>
    </button>
  );
}

export default function GamblingModal({ username, shopName, money, neonReady, onApplyResult, onClose }) {
  const [gameType, setGameType] = useState('taixiu');
  const [bet, setBet] = useState(50000);
  const [resultMsg, setResultMsg] = useState('Tài Xỉu & Bầu Cua tự động lắc 3s đồng bộ cả sới — chỉ việc đặt cược & kéo nắp nặn!');
  const [roomPlayers, setRoomPlayers] = useState(NPC_ROOMMATES);

  // Đồng hồ phiên toàn sới (cập nhật mỗi 500ms)
  const [globalInfo, setGlobalInfo] = useState(() => getGlobalRoundInfo());
  const [userOpenedRoundId, setUserOpenedRoundId] = useState(null);
  const settledRoundRef = useRef({ taixiu: null, baucua: null });

  // Tài Xỉu
  const [txChipMode, setTxChipMode] = useState(10000);
  const [txCustomChip, setTxCustomChip] = useState(25000);
  const [txSide, setTxSide] = useState('tai');
  const [txBets, setTxBets] = useState({});
  const [txPickFace, setTxPickFace] = useState(3);
  const [txPickCount, setTxPickCount] = useState(3);

  // Bầu Cua
  const [bcBets, setBcBets] = useState({});
  const [bcChipMode, setBcChipMode] = useState(10000);
  const [bcCustomChip, setBcCustomChip] = useState(25000);

  // Bài Cào / Xì Dách solo
  const [squeezingCard, setSqueezingCard] = useState(null);
  const [revealedBcIndices, setRevealedBcIndices] = useState([]);
  const [revealedXdIndices, setRevealedXdIndices] = useState([]);
  const [bcPlayer, setBcPlayer] = useState([]);
  const [bcDealer, setBcDealer] = useState([]);
  const pendingSoloRef = useRef(null);
  const [xdDeck, setXdDeck] = useState([]);
  const [xdPlayer, setXdPlayer] = useState([]);
  const [xdDealer, setXdDealer] = useState([]);
  const [xdPhase, setXdPhase] = useState('idle');

  const reserve = GAME_CONSTANTS.MIN_RESERVE_MONEY || 100000;
  const maxBettable = Math.max(0, money - reserve);

  const selectedBcEntries = Object.entries(bcBets).filter(([, amt]) => Number(amt) > 0);
  const bcTotalBet = selectedBcEntries.reduce((sum, [, amt]) => sum + Number(amt), 0);
  const txTotalBet = Object.values(txBets).reduce((s, v) => s + Number(v || 0), 0);
  const activeTotalBet =
    gameType === 'taixiu'
      ? txTotalBet
      : gameType === 'baucua'
      ? bcTotalBet
      : bet === 'ALL_IN'
      ? maxBettable
      : Math.min(Number(bet || 0), maxBettable);
  const canBet = maxBettable > 0 && activeTotalBet > 0 && activeTotalBet <= maxBettable;

  // Cập nhật đồng hồ phiên chung
  useEffect(() => {
    const iv = setInterval(() => {
      setGlobalInfo(getGlobalRoundInfo());
    }, 500);
    return () => clearInterval(iv);
  }, []);

  // Chốt tiền Tài Xỉu / Bầu Cua cho phiên hiện tại (khi người chơi kéo nắp hoặc hết 10s mở bát)
  const settleSyncedRound = useCallback(
    (mode, info) => {
      if (settledRoundRef.current[mode] === info.roundId) return;
      settledRoundRef.current[mode] = info.roundId;

      if (mode === 'taixiu') {
        const totalBet = Object.values(txBets).reduce((s, v) => s + Number(v || 0), 0);
        if (totalBet <= 0) return;
        const [d1, d2, d3] = info.txDice;
        const total = d1 + d2 + d3;
        const isTriple = d1 === d2 && d2 === d3;
        const sideStake = Number(txBets[txSide] || 0);
        const numStake = Number(txBets.num || 0);
        let delta = 0;
        const notes = [];
        if (sideStake > 0) {
          const won = !isTriple && ((txSide === 'tai' && total >= 11) || (txSide === 'xiu' && total <= 10));
          delta += won ? sideStake : -sideStake;
          notes.push(`${txSide === 'tai' ? 'Tài' : 'Xỉu'} ${won ? '+' : '-'}${formatVND(sideStake)}`);
        }
        if (numStake > 0) {
          const matches = [d1, d2, d3].filter((v) => v === Number(txPickFace)).length;
          if (matches === Number(txPickCount)) {
            const mult = txPickCount === 3 ? 12 : txPickCount === 2 ? 5 : 2;
            delta += numStake * mult;
            notes.push(`Trúng ${txPickCount} con ${txPickFace} +${formatVND(numStake * mult)}`);
          } else {
            delta -= numStake;
            notes.push(`Trật bộ số -${formatVND(numStake)}`);
          }
        }
        if (delta > 0) sound.playWin();
        else if (delta < 0) sound.playFail();
        onApplyResult(delta);
        setResultMsg(`Phiên #${info.roundId}: ${d1}-${d2}-${d3} (${total} điểm) → ${notes.join(' | ')} (Ròng: ${delta >= 0 ? '+' : ''}${formatVND(delta)})`);
        setTxBets({});
      } else if (mode === 'baucua') {
        const entries = Object.entries(bcBets).filter(([, a]) => Number(a) > 0);
        if (entries.length === 0) return;
        const rolled = info.bcDice;
        let delta = 0;
        const notes = [];
        entries.forEach(([mid, stakeRaw]) => {
          const stake = Number(stakeRaw);
          const itemObj = BAU_CUA_ITEMS.find((x) => x.id === mid);
          const matches = rolled.filter((d) => d.id === mid).length;
          if (matches > 0) {
            delta += stake * matches;
            notes.push(`${itemObj.name} x${matches} +${formatVND(stake * matches)}`);
          } else {
            delta -= stake;
            notes.push(`${itemObj.name} trật -${formatVND(stake)}`);
          }
        });
        if (delta > 0) sound.playWin();
        else if (delta < 0) sound.playFail();
        onApplyResult(delta);
        setResultMsg(`Phiên #${info.roundId}: ${rolled.map((x) => x.icon).join(' ')} → ${notes.join(' | ')} (Ròng: ${delta >= 0 ? '+' : ''}${formatVND(delta)})`);
        setBcBets({});
      }
    },
    [bcBets, onApplyResult, txBets, txPickCount, txPickFace, txSide]
  );

  // Hết 5s khui mà chưa tự khui (còn <= 1s) -> tự động mở bát & chốt tiền trước khi sang phiên mới
  useEffect(() => {
    if (globalInfo.phase === 'reveal' && globalInfo.phaseLeft <= 1) {
      if (gameType === 'taixiu') settleSyncedRound('taixiu', globalInfo);
      if (gameType === 'baucua') settleSyncedRound('baucua', globalInfo);
    }
  }, [gameType, globalInfo, settleSyncedRound]);

  // Lịch sử cầu 10 phiên gần nhất
  const roadmap = useMemo(() => {
    const list = [];
    for (let i = 10; i >= 1; i--) {
      const rId = globalInfo.roundId - i;
      const d1 = Math.floor(seededRand(rId * 13 + 1) * 6) + 1;
      const d2 = Math.floor(seededRand(rId * 13 + 2) * 6) + 1;
      const d3 = Math.floor(seededRand(rId * 13 + 3) * 6) + 1;
      const sum = d1 + d2 + d3;
      const bc = [
        BAU_CUA_ITEMS[Math.floor(seededRand(rId * 29 + 1) * 6)],
        BAU_CUA_ITEMS[Math.floor(seededRand(rId * 29 + 2) * 6)],
        BAU_CUA_ITEMS[Math.floor(seededRand(rId * 29 + 3) * 6)],
      ];
      list.push({ rId, sum, isTai: sum >= 11, bc });
    }
    return list;
  }, [globalInfo.roundId]);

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
      if (updated && updated.length > 0) setRoomPlayers(updated);
    },
    [activeTotalBet, gameType, shopName, username]
  );

  useEffect(() => {
    pushRoomStatus(`Đang ngồi sới (${gameType.toUpperCase()})`);
    const iv = setInterval(async () => {
      const rows = await syncCasinoRoom();
      if (rows && rows.length > 0) setRoomPlayers(rows);
    }, 5000);
    return () => clearInterval(iv);
  }, [gameType, pushRoomStatus]);

  // Phòng 4P (Bài Cào / Xì Dách / Tiến Lên Miền Nam)
  const [rooms, setRooms] = useState([]);
  const [joinedRoomCode, setJoinedRoomCode] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [roomModePick, setRoomModePick] = useState('tienlen');
  const [bankerModePick, setBankerModePick] = useState('auto'); // 'auto' | 'player'
  const [roomError, setRoomError] = useState('');
  const [myRoomHandRevealed, setMyRoomHandRevealed] = useState([]);
  const [selectedTlIds, setSelectedTlIds] = useState([]);
  const settledTlWinRef = useRef('');

  const myCleanUser = (username || `khach_${(shopName || 'quan').slice(0, 8)}`).toLowerCase().replace(/[^a-z0-9_]/g, '_');

  const refreshRooms = useCallback(async () => {
    try {
      const list = await syncCardRooms();
      setRooms(list);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (gameType !== 'room4') return;
    refreshRooms();
    const timer = setInterval(refreshRooms, 2500);
    return () => clearInterval(timer);
  }, [gameType, refreshRooms]);

  const currentRoom = rooms.find((r) => r.roomCode === joinedRoomCode) || null;
  const myRoomPlayer = currentRoom ? currentRoom.players.find((p) => p.username === myCleanUser) || null : null;

  // Cộng/trừ tiền tự động khi ván Tiến Lên có người Tới Nhất
  useEffect(() => {
    const tl = currentRoom?.meta?.tl;
    if (!currentRoom || currentRoom.gameMode !== 'tienlen' || !tl || !tl.winner) return;
    const key = `${currentRoom.roomCode}_${tl.winner}_${tl.lastActionText}`;
    if (settledTlWinRef.current === key) return;
    settledTlWinRef.current = key;
    if (tl.winner === myCleanUser) {
      const winAmt = currentRoom.betAmount * Math.max(1, currentRoom.players.length - 1);
      sound.playWin();
      onApplyResult(winAmt);
      setResultMsg(`🏆 Bạn TỚI NHẤT Tiến Lên! Thắng +${formatVND(winAmt)}!`);
    } else {
      sound.playFail();
      onApplyResult(-currentRoom.betAmount);
      setResultMsg(`😢 @${tl.winner} tới nhất! Bạn thua -${formatVND(currentRoom.betAmount)}.`);
    }
  }, [currentRoom, myCleanUser, onApplyResult]);

  const handleCreateRoom = async () => {
    setRoomError('');
    if (!canBet) { setRoomError(`Cần giữ ít nhất ${formatVND(reserve)} vốn & tiền cược > 0!`); return; }
    try {
      const list = await syncCardRooms({
        action: 'create',
        username: myCleanUser,
        shopName: shopName || 'Tiệm Trà Sữa Chibi',
        gameMode: roomModePick,
        bankerMode: bankerModePick,
        betAmount: activeTotalBet,
      });
      setRooms(list);
      if (list.length > 0) setJoinedRoomCode(list[0].roomCode);
      setSelectedTlIds([]);
      sound.playWin();
    } catch (err) { setRoomError(err.message); }
  };

  const handleJoinRoom = async (codeToJoin) => {
    const cleanCode = String(codeToJoin || roomCodeInput || '').trim().toUpperCase();
    setRoomError('');
    if (!cleanCode) return;
    try {
      const list = await syncCardRooms({ action: 'join', roomCode: cleanCode, username: myCleanUser, shopName: shopName || 'Tiệm Trà Sữa Chibi' });
      setRooms(list);
      setJoinedRoomCode(cleanCode);
      setMyRoomHandRevealed([]);
      setSelectedTlIds([]);
      sound.playTingTing();
    } catch (err) { sound.playFail(); setRoomError(err.message); }
  };

  const handleLeaveRoom = async () => {
    if (!joinedRoomCode) return;
    try {
      const list = await syncCardRooms({ action: 'leave', roomCode: joinedRoomCode, username: myCleanUser });
      setRooms(list);
    } catch {}
    setJoinedRoomCode('');
    setMyRoomHandRevealed([]);
    setSelectedTlIds([]);
  };

  const handleDealRoom = async () => {
    if (!joinedRoomCode) return;
    setRoomError('');
    setMyRoomHandRevealed([]);
    setSelectedTlIds([]);
    sound.playCard();
    try {
      const list = await syncCardRooms({ action: 'deal', roomCode: joinedRoomCode });
      setRooms(list);
    } catch (err) { sound.playFail(); setRoomError(err.message); }
  };

  const handleRequestBanker = async () => {
    try {
      const list = await syncCardRooms({ action: 'request_banker', roomCode: joinedRoomCode, username: myCleanUser, shopName: shopName || 'Tiệm Trà Sữa' });
      setRooms(list);
      setResultMsg('🙋 Đã gửi yêu cầu xin làm Nhà Cái! Chờ Nhà Cái hiện tại duyệt.');
    } catch {}
  };

  const handleRespondBanker = async (accept) => {
    try {
      const list = await syncCardRooms({ action: 'respond_banker', roomCode: joinedRoomCode, username: myCleanUser, accept });
      setRooms(list);
      setResultMsg(accept ? '✅ Đã nhường quyền Nhà Cái!' : '❌ Đã từ chối yêu cầu xin làm Cái.');
    } catch {}
  };

  const handleFillBots = async () => {
    if (!joinedRoomCode) return;
    setRoomError('');
    sound.playTopping();
    try {
      const list = await syncCardRooms({ action: 'fill_bots', roomCode: joinedRoomCode });
      setRooms(list);
    } catch (err) {
      setRoomError(err.message);
    }
  };

  // Khi tới lượt của Bot trong ván Tiến Lên, tự động chạy lượt của Bot sau ~1.1s
  useEffect(() => {
    const tl = currentRoom?.meta?.tl;
    if (!currentRoom || currentRoom.gameMode !== 'tienlen' || !tl || tl.winner) return;
    const turnPl = currentRoom.players.find((p) => p.username === tl.turnUser);
    if (!turnPl || !turnPl.isBot) return;
    const t = setTimeout(async () => {
      try {
        const list = await syncCardRooms({ action: 'tl_bot_step', roomCode: currentRoom.roomCode });
        setRooms(list);
      } catch {
        // ignore
      }
    }, 1100);
    return () => clearTimeout(t);
  }, [currentRoom]);

  const handleTlPlay = async () => {
    if (!currentRoom || !myRoomPlayer) return;
    const tl = currentRoom.meta?.tl;
    if (!tl || tl.turnUser !== myCleanUser) return;
    const myHand = myRoomPlayer.cards || [];
    const picked = myHand.filter((c) => selectedTlIds.includes(cardId(c)));
    const check = canBeatTienLen(picked, tl.tableCards || []);
    if (!check.ok) {
      sound.playFail();
      setRoomError(check.reason);
      return;
    }
    setRoomError('');
    sound.playCard();
    try {
      const list = await syncCardRooms({
        action: 'tl_play',
        roomCode: joinedRoomCode,
        username: myCleanUser,
        cardIds: selectedTlIds,
        comboLabel: check.combo.label,
        isChop: check.isChop,
      });
      setRooms(list);
      setSelectedTlIds([]);
    } catch (err) { sound.playFail(); setRoomError(err.message); }
  };

  const handleTlPass = async () => {
    setRoomError('');
    try {
      const list = await syncCardRooms({ action: 'tl_pass', roomCode: joinedRoomCode, username: myCleanUser });
      setRooms(list);
      setSelectedTlIds([]);
    } catch (err) { sound.playFail(); setRoomError(err.message); }
  };

  // Bài Cào solo
  const startBaiCaoSolo = () => {
    if (!canBet) { setResultMsg(`Cần chừa ${formatVND(reserve)} vốn!`); return; }
    sound.playCard();
    const deck = createShuffledDeck();
    const pCards = deck.slice(0, 3);
    const dCards = deck.slice(3, 6);
    setBcPlayer(pCards);
    setBcDealer(dCards);
    setRevealedBcIndices([]);
    const pEval = evalBaiCao(pCards);
    const dEval = evalBaiCao(dCards);
    if (pEval.score > dEval.score) {
      const winAmt = pEval.score === 10 ? activeTotalBet * 2 : activeTotalBet;
      pendingSoloRef.current = { delta: winAmt, msg: `THẮNG! Bạn (${pEval.label}) ăn Nhà cái (${dEval.label}) → +${formatVND(winAmt)}` };
    } else if (pEval.score < dEval.score) {
      pendingSoloRef.current = { delta: -activeTotalBet, msg: `THUA! Bạn (${pEval.label}) thua Nhà cái (${dEval.label}) → -${formatVND(activeTotalBet)}` };
    } else {
      pendingSoloRef.current = { delta: 0, msg: `HÒA! Cả hai cùng ${pEval.label}.` };
    }
    setResultMsg('🃏 Bấm vào từng lá bài của bạn để nặn mở!');
  };

  // Xì Dách solo
  const startXiDachSolo = () => {
    if (!canBet) { setResultMsg(`Cần chừa ${formatVND(reserve)} vốn!`); return; }
    sound.playCard();
    const deck = createShuffledDeck();
    setXdPlayer([deck[0], deck[2]]);
    setXdDealer([deck[1], deck[3]]);
    setXdDeck(deck.slice(4));
    setRevealedXdIndices([]);
    setXdPhase('playing');
    setResultMsg('Đã chia 2 lá! Bấm lá úp để nặn hoặc Rút nặng!');
  };

  const settleXiDachSolo = () => {
    const pEval = evalXiDach(xdPlayer);
    if (pEval.total < 16 && pEval.rankTier === 2) { setResultMsg('Chưa đủ 16 điểm!'); return; }
    let deck = [...xdDeck];
    let dCards = [...xdDealer];
    let dEval = evalXiDach(dCards);
    while (dEval.rankTier === 2 && dEval.total < 16 && dCards.length < 5 && deck.length > 0) {
      dCards.push(deck[0]); deck = deck.slice(1); dEval = evalXiDach(dCards);
    }
    setXdDealer(dCards); setXdDeck(deck); setRevealedXdIndices(xdPlayer.map((_, i) => i)); setXdPhase('done');
    let outcome = 0;
    if (pEval.rankTier === 0 && dEval.rankTier === 0) outcome = 0;
    else if (pEval.rankTier === 0) outcome = -1;
    else if (dEval.rankTier === 0) outcome = 1;
    else if (pEval.rankTier !== dEval.rankTier) outcome = pEval.rankTier > dEval.rankTier ? 1 : -1;
    else outcome = pEval.total > dEval.total ? 1 : pEval.total < dEval.total ? -1 : 0;

    const delta = outcome === 1 ? activeTotalBet : outcome === -1 ? -activeTotalBet : 0;
    if (delta > 0) sound.playWin(); else if (delta < 0) sound.playFail();
    onApplyResult(delta);
    setResultMsg(`${outcome === 1 ? 'THẮNG' : outcome === -1 ? 'THUA' : 'HÒA'}! Bạn (${pEval.label}) vs Cái (${dEval.label}) ${delta !== 0 ? `(${delta > 0 ? '+' : ''}${formatVND(delta)})` : ''}`);
  };

  const handleCardPeelDone = async () => {
    if (!squeezingCard) return;
    const { source, index } = squeezingCard;
    setSqueezingCard(null);
    if (source === 'baicao') {
      setRevealedBcIndices((prev) => {
        const next = prev.includes(index) ? prev : [...prev, index];
        if (next.length === bcPlayer.length && pendingSoloRef.current) {
          const r = pendingSoloRef.current;
          pendingSoloRef.current = null;
          if (r.delta > 0) sound.playWin(); else if (r.delta < 0) sound.playFail();
          onApplyResult(r.delta);
          setResultMsg(r.msg);
        }
        return next;
      });
    } else if (source === 'xidach') {
      setRevealedXdIndices((prev) => (prev.includes(index) ? prev : [...prev, index]));
    } else if (source === 'room4' && myRoomPlayer) {
      const nextRev = myRoomHandRevealed.includes(index) ? myRoomHandRevealed : [...myRoomHandRevealed, index];
      setMyRoomHandRevealed(nextRev);
      if (nextRev.length === (myRoomPlayer.cards || []).length) {
        const ev = evalBaiCao(myRoomPlayer.cards);
        sound.playTingTing();
        try {
          const list = await syncCardRooms({ action: 'peel_done', roomCode: joinedRoomCode, username: myCleanUser, scoreText: ev.label });
          setRooms(list);
        } catch {}
      }
    }
  };

  const isRevealedThisRound = globalInfo.phase === 'reveal' && (userOpenedRoundId === globalInfo.roundId || globalInfo.phaseLeft <= 1);
  const canPlaceSyncedBet = globalInfo.phase === 'betting';

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, color: '#fef08a' }}>🎲 Sới Đỏ Đen · Đồng Bộ Toàn Sới</h2>
            <div style={{ fontSize: 11.5, color: '#bbf7d0' }}>
              Quỹ: <strong>{formatVND(money)}</strong> · Cược: <strong style={{ color: '#fde047' }}>{formatVND(activeTotalBet)}</strong> / tối đa {formatVND(maxBettable)}
            </div>
          </div>
          <button onClick={onClose} style={{ padding: '5px 10px', borderRadius: 8, border: '1px solid #86efac', background: '#14532d', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Rời sới ✕</button>
        </div>

        {/* 5 Tab trò chơi */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4, marginBottom: 8 }}>
          {[
            { id: 'taixiu', label: '🎲 T.Xỉu' },
            { id: 'baucua', label: '🦀 B.Cua' },
            { id: 'baicao', label: '🃏 Cào' },
            { id: 'xidach', label: '♠️ Xì' },
            { id: 'room4', label: '👥 Phòng' },
          ].map((g) => (
            <button
              key={g.id}
              onClick={() => setGameType(g.id)}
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

        {/* TÀI XỈU ĐỒNG BỘ TỰ ĐỘNG (15s đặt -> 3s lắc -> 10s kéo nắp) */}
        {gameType === 'taixiu' && (
          <div style={tableFelt}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 11.5, fontWeight: 900 }}>
              <span style={{ color: '#fef08a' }}>Phiên #{globalInfo.roundId}</span>
              <span style={{ background: globalInfo.phase === 'betting' ? '#16a34a' : globalInfo.phase === 'shaking' ? '#ea580c' : globalInfo.phase === 'reveal' ? '#2563eb' : '#9333ea', padding: '2px 8px', borderRadius: 99 }}>
                {globalInfo.phase === 'betting' && `⏳ Đặt cược: ${globalInfo.phaseLeft}s`}
                {globalInfo.phase === 'shaking' && `🎲 Tự động lắc: ${globalInfo.phaseLeft}s`}
                {globalInfo.phase === 'reveal' && `🥣 Kéo nắp nặn: ${globalInfo.phaseLeft}s`}
                {globalInfo.phase === 'opened' && `🎉 Đã khui kết quả: ${globalInfo.phaseLeft}s`}
              </span>
            </div>

            {/* Cầu 10 phiên gần nhất */}
            <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginBottom: 6, overflowX: 'auto' }}>
              <span style={{ fontSize: 10, color: '#bbf7d0', fontWeight: 800 }}>Cầu:</span>
              {roadmap.map((r) => (
                <span key={r.rId} title={`Phiên #${r.rId}: ${r.sum} điểm`} style={{ width: 18, height: 18, borderRadius: 99, background: r.isTai ? '#dc2626' : '#2563eb', color: '#fff', fontSize: 9.5, fontWeight: 900, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {r.isTai ? 'T' : 'X'}
                </span>
              ))}
            </div>

            <div style={{ marginBottom: 8 }}>
              {globalInfo.phase === 'shaking' ? (
                <div style={{ textAlign: 'center', padding: '26px 8px', background: '#052e16', borderRadius: 12 }}>
                  <div className="shake-10s" style={{ fontSize: 38, display: 'inline-block' }}>🥣🎲</div>
                  <div style={{ fontSize: 13.5, fontWeight: 900, color: '#fde047', marginTop: 4 }}>Đang tự động lắc ({globalInfo.phaseLeft}s)...</div>
                </div>
              ) : (
                <BowlRevealArea
                  revealed={isRevealedThisRound}
                  locked={globalInfo.phase !== 'reveal'}
                  onRevealComplete={() => {
                    setUserOpenedRoundId(globalInfo.roundId);
                    settleSyncedRound('taixiu', globalInfo);
                  }}
                  bowlLabel={globalInfo.phase === 'betting' ? `Chờ đặt cược (${globalInfo.phaseLeft}s)` : 'Kéo nắp qua để nặn!'}
                >
                  <RoundPlate itemsKey={globalInfo.roundId}>
                    {globalInfo.txDice.map((val, i) => (
                      <div key={i} style={{ width: 44, height: 44, borderRadius: 11, background: '#fff', boxShadow: '0 3px 6px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, color: val === 1 || val === 4 ? '#dc2626' : '#0f172a' }}>
                        {DICE_FACES[val - 1]}
                      </div>
                    ))}
                  </RoundPlate>
                </BowlRevealArea>
              )}
            </div>

            {/* Chọn cửa Xỉu / Tài */}
            {(() => {
              const activeChip = txChipMode === 'CUSTOM' ? Math.max(0, Math.round(Number(txCustomChip || 0))) : Number(txChipMode);
              const place = (slotKey) => {
                if (!canPlaceSyncedBet) { sound.playFail(); setResultMsg('Hết giờ đặt cược phiên này! Chờ phiên tiếp theo.'); return; }
                if (activeChip <= 0 || txTotalBet + activeChip > maxBettable) { sound.playFail(); return; }
                sound.playTopping();
                setTxBets((p) => ({ ...p, [slotKey]: (p[slotKey] || 0) + activeChip }));
              };
              return (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 6 }}>
                    {[{ key: 'xiu', label: 'XỈU (4–10)', bg: '#2563eb' }, { key: 'tai', label: 'TÀI (11–17)', bg: '#dc2626' }].map((opt) => {
                      const picked = txSide === opt.key;
                      const stake = picked ? (txBets[opt.key] || 0) : 0;
                      return (
                        <button
                          key={opt.key}
                          disabled={!canPlaceSyncedBet}
                          onClick={() => {
                            if (!picked) {
                              setTxBets((p) => { const n = { ...p }; delete n.tai; delete n.xiu; return n; });
                              setTxSide(opt.key);
                            } else {
                              place(opt.key);
                            }
                          }}
                          style={{ padding: '7px 5px', borderRadius: 9, border: picked ? '2.5px solid #fde047' : '1.5px solid #10b981', background: picked ? opt.bg : '#052e16', color: '#fff', fontWeight: 800, fontSize: 11.5, cursor: 'pointer', opacity: picked ? 1 : 0.72 }}
                        >
                          <div>{opt.label}</div>
                          <div style={{ fontSize: 10, color: '#fde047' }}>{picked ? (stake > 0 ? formatVND(stake) : 'Bấm đặt') : 'Chưa chọn'}</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Khay phỉnh */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
                    {[{ id: 10000, l: '10k' }, { id: 50000, l: '50k' }, { id: 100000, l: '100k' }, { id: 'CUSTOM', l: 'Tùy' }].map((c) => (
                      <button key={String(c.id)} onClick={() => setTxChipMode(c.id)} style={{ padding: '5px', borderRadius: 7, border: txChipMode === c.id ? '2px solid #fde047' : '1px solid #34d399', background: txChipMode === c.id ? '#ea580c' : '#064e3b', color: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}>{c.l}</button>
                    ))}
                  </div>
                  {txChipMode === 'CUSTOM' && (
                    <input type="number" min={1000} step={5000} value={txCustomChip} onChange={(e) => setTxCustomChip(Math.max(0, Number(e.target.value || 0)))} style={{ ...numInputStyle, width: '100%', marginTop: 5 }} />
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* BẦU CUA ĐỒNG BỘ TỰ ĐỘNG */}
        {gameType === 'baucua' && (
          <div style={tableFelt}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 11.5, fontWeight: 900 }}>
              <span style={{ color: '#fef08a' }}>Phiên #{globalInfo.roundId}</span>
              <span style={{ background: globalInfo.phase === 'betting' ? '#16a34a' : globalInfo.phase === 'shaking' ? '#ea580c' : globalInfo.phase === 'reveal' ? '#2563eb' : '#9333ea', padding: '2px 8px', borderRadius: 99 }}>
                {globalInfo.phase === 'betting' && `⏳ Đặt cược: ${globalInfo.phaseLeft}s`}
                {globalInfo.phase === 'shaking' && `🦀 Tự động xóc: ${globalInfo.phaseLeft}s`}
                {globalInfo.phase === 'reveal' && `🥣 Kéo nắp nặn: ${globalInfo.phaseLeft}s`}
                {globalInfo.phase === 'opened' && `🎉 Đã khui kết quả: ${globalInfo.phaseLeft}s`}
              </span>
            </div>

            <div style={{ marginBottom: 8 }}>
              {globalInfo.phase === 'shaking' ? (
                <div style={{ textAlign: 'center', padding: '26px 8px', background: '#052e16', borderRadius: 12 }}>
                  <div className="shake-10s" style={{ fontSize: 38, display: 'inline-block' }}>🥣🦀</div>
                  <div style={{ fontSize: 13.5, fontWeight: 900, color: '#fde047', marginTop: 4 }}>Đang tự động xóc ({globalInfo.phaseLeft}s)...</div>
                </div>
              ) : (
                <BowlRevealArea
                  revealed={isRevealedThisRound}
                  locked={globalInfo.phase !== 'reveal'}
                  onRevealComplete={() => {
                    setUserOpenedRoundId(globalInfo.roundId);
                    settleSyncedRound('baucua', globalInfo);
                  }}
                  bowlLabel={globalInfo.phase === 'betting' ? `Chờ đặt cược (${globalInfo.phaseLeft}s)` : 'Kéo nắp qua để nặn!'}
                >
                  <RoundPlate itemsKey={`bc_${globalInfo.roundId}`}>
                    {globalInfo.bcDice.map((d, i) => (
                      <div key={i} style={{ width: 48, height: 48, borderRadius: 12, background: '#fff', boxShadow: '0 3px 6px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <span style={{ fontSize: 22, lineHeight: 1 }}>{d.icon}</span>
                        <span style={{ fontSize: 9.5, fontWeight: 800, color: '#0f172a' }}>{d.name}</span>
                      </div>
                    ))}
                  </RoundPlate>
                </BowlRevealArea>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5, marginBottom: 6 }}>
              {BAU_CUA_ITEMS.map((item) => {
                const stake = bcBets[item.id] || 0;
                const activeChip = bcChipMode === 'CUSTOM' ? Math.max(0, Math.round(Number(bcCustomChip || 0))) : Number(bcChipMode);
                return (
                  <button
                    key={item.id}
                    disabled={!canPlaceSyncedBet}
                    onClick={() => {
                      if (!canPlaceSyncedBet) return;
                      if (bcBets[item.id] === undefined && Object.keys(bcBets).length >= 3) { sound.playFail(); return; }
                      if (activeChip <= 0 || bcTotalBet + activeChip > maxBettable) { sound.playFail(); return; }
                      sound.playTopping();
                      setBcBets((p) => ({ ...p, [item.id]: (p[item.id] || 0) + activeChip }));
                    }}
                    style={{ borderRadius: 9, border: stake > 0 ? '2px solid #fde047' : '1px solid #10b981', background: stake > 0 ? '#ca8a04' : '#052e16', color: '#fff', padding: '6px 3px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}
                  >
                    <span style={{ fontSize: 20 }}>{item.icon}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 800 }}>{item.name}</span>
                    <span style={{ fontSize: 9.5, color: '#fde047' }}>{stake > 0 ? formatVND(stake) : 'Đặt'}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
              {[{ id: 10000, l: '10k' }, { id: 50000, l: '50k' }, { id: 100000, l: '100k' }, { id: 'CUSTOM', l: 'Tùy' }].map((c) => (
                <button key={String(c.id)} onClick={() => setBcChipMode(c.id)} style={{ padding: '5px', borderRadius: 7, border: bcChipMode === c.id ? '2px solid #fde047' : '1px solid #34d399', background: bcChipMode === c.id ? '#ea580c' : '#064e3b', color: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}>{c.l}</button>
              ))}
            </div>
          </div>
        )}

        {/* BÀI CÀO SOLO */}
        {gameType === 'baicao' && (
          <div style={tableFelt}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 7 }}>
              {[50000, 100000, 200000, 'ALL_IN'].map((amt) => (
                <button key={amt} onClick={() => setBet(amt)} style={{ flex: 1, padding: '5px 2px', borderRadius: 7, border: bet === amt ? '2px solid #fde047' : '1px solid #166534', background: bet === amt ? '#ca8a04' : '#052e16', color: '#fff', fontWeight: 700, fontSize: 10.5, cursor: 'pointer' }}>
                  {amt === 'ALL_IN' ? 'ALL-IN' : formatVND(amt)}
                </button>
              ))}
            </div>
            <div style={{ background: '#052e16', borderRadius: 10, padding: 9, marginBottom: 8 }}>
              <div style={{ fontSize: 11, color: '#bbf7d0', marginBottom: 4 }}>Nhà cái {revealedBcIndices.length === bcPlayer.length && bcDealer.length > 0 ? `(${evalBaiCao(bcDealer).label})` : ''}</div>
              <div style={{ display: 'flex', gap: 7, marginBottom: 8 }}>
                {bcDealer.length > 0 ? bcDealer.map((c, i) => <CardView key={i} card={c} hidden={revealedBcIndices.length < bcPlayer.length} />) : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
              </div>
              <div style={{ fontSize: 11, color: '#fef08a', marginBottom: 4 }}>Bài của bạn (bấm từng lá để nặn):</div>
              <div style={{ display: 'flex', gap: 7 }}>
                {bcPlayer.length > 0 ? bcPlayer.map((c, i) => {
                  const isRev = revealedBcIndices.includes(i);
                  return <CardView key={i} card={c} hidden={!isRev} badge={!isRev ? 'Nặn' : ''} onClick={!isRev ? () => setSqueezingCard({ source: 'baicao', index: i, card: c }) : null} />;
                }) : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>
            <button disabled={!canBet} onClick={startBaiCaoSolo} style={{ width: '100%', padding: 14, borderRadius: 9, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
              🃏 Chia Bài Cào ({formatVND(activeTotalBet)})
            </button>
          </div>
        )}

        {/* XÌ DÁCH SOLO */}
        {gameType === 'xidach' && (
          <div style={tableFelt}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 7 }}>
              {[50000, 100000, 200000, 'ALL_IN'].map((amt) => (
                <button key={amt} onClick={() => setBet(amt)} style={{ flex: 1, padding: '5px 2px', borderRadius: 7, border: bet === amt ? '2px solid #fde047' : '1px solid #166534', background: bet === amt ? '#ca8a04' : '#052e16', color: '#fff', fontWeight: 700, fontSize: 10.5, cursor: 'pointer' }}>
                  {amt === 'ALL_IN' ? 'ALL-IN' : formatVND(amt)}
                </button>
              ))}
            </div>
            <div style={{ background: '#052e16', borderRadius: 10, padding: 9, marginBottom: 8 }}>
              <div style={{ fontSize: 11, color: '#bbf7d0', marginBottom: 4 }}>Nhà cái {xdPhase === 'done' && xdDealer.length > 0 ? `(${evalXiDach(xdDealer).label})` : ''}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                {xdDealer.length > 0 ? xdDealer.map((c, i) => <CardView key={i} card={c} hidden={xdPhase !== 'done' && i > 0} />) : [0, 1].map((i) => <CardView key={i} hidden />)}
              </div>
              <div style={{ fontSize: 11, color: '#fef08a', marginBottom: 4 }}>Bài của bạn:</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {xdPlayer.length > 0 ? xdPlayer.map((c, i) => {
                  const isRev = revealedXdIndices.includes(i);
                  return <CardView key={i} card={c} hidden={!isRev} badge={!isRev ? 'Nặn' : ''} onClick={!isRev ? () => setSqueezingCard({ source: 'xidach', index: i, card: c }) : null} />;
                }) : [0, 1].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>
            {xdPhase !== 'playing' ? (
              <button disabled={!canBet} onClick={startXiDachSolo} style={{ width: '100%', padding: 14, borderRadius: 9, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                ♠️ Chia Bài Xì Dách ({formatVND(activeTotalBet)})
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 7 }}>
                <button disabled={xdPlayer.length >= 5} onClick={() => { sound.playCard(); setXdPlayer((p) => [...p, xdDeck[0]]); setXdDeck((d) => d.slice(1)); }} style={{ flex: 1, padding: 9, borderRadius: 9, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>Rút nặng ({xdPlayer.length}/5)</button>
                <button onClick={settleXiDachSolo} style={{ flex: 1, padding: 9, borderRadius: 9, border: 'none', background: '#eab308', color: '#422006', fontWeight: 800, cursor: 'pointer' }}>Dằn & Chốt</button>
              </div>
            )}
          </div>
        )}

        {/* PHÒNG CHƠI CHUNG: TIẾN LÊN MIỀN NAM + BÀI CÀO / XÌ DÁCH (CHỌN NHÀ CÁI & XIN LÀM CÁI) */}
        {gameType === 'room4' && (
          <div style={tableFelt}>
            {!currentRoom ? (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, marginBottom: 6 }}>
                  {[
                    { id: 'tienlen', label: '🐉 Tiến Lên MN' },
                    { id: 'baicao', label: '🃏 Bài Cào' },
                    { id: 'xidach', label: '♠️ Xì Dách' },
                  ].map((m) => (
                    <button key={m.id} onClick={() => setRoomModePick(m.id)} style={{ padding: '6px 2px', borderRadius: 8, border: roomModePick === m.id ? '2px solid #fde047' : '1px solid #10b981', background: roomModePick === m.id ? '#b45309' : '#052e16', color: '#fff', fontSize: 10.5, fontWeight: 800, cursor: 'pointer' }}>
                      {m.label}
                    </button>
                  ))}
                </div>

                {roomModePick !== 'tienlen' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 6 }}>
                    <button onClick={() => setBankerModePick('auto')} style={{ padding: '5px', borderRadius: 7, border: bankerModePick === 'auto' ? '2px solid #fde047' : '1px solid #34d399', background: bankerModePick === 'auto' ? '#0284c7' : '#052e16', color: '#fff', fontSize: 10.5, fontWeight: 800, cursor: 'pointer' }}>
                      🤖 Cái Tự Động (4 Con)
                    </button>
                    <button onClick={() => setBankerModePick('player')} style={{ padding: '5px', borderRadius: 7, border: bankerModePick === 'player' ? '2px solid #fde047' : '1px solid #34d399', background: bankerModePick === 'player' ? '#0284c7' : '#052e16', color: '#fff', fontSize: 10.5, fontWeight: 800, cursor: 'pointer' }}>
                      👑 Người Chơi Làm Cái
                    </button>
                  </div>
                )}

                <button onClick={handleCreateRoom} style={{ width: '100%', padding: '9px', borderRadius: 9, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer', marginBottom: 7 }}>
                  ➕ Tạo Phòng {roomModePick === 'tienlen' ? 'Tiến Lên MN' : roomModePick === 'baicao' ? 'Bài Cào' : 'Xì Dách'} (Cược {formatVND(activeTotalBet)})
                </button>

                <div style={{ display: 'flex', gap: 5, marginBottom: 7 }}>
                  <input type="text" placeholder="Nhập mã phòng..." value={roomCodeInput} onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())} style={{ ...numInputStyle, flex: 1, width: 'auto' }} />
                  <button onClick={() => handleJoinRoom()} style={{ padding: '6px 11px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}>Vào mã</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 150, overflowY: 'auto' }}>
                  {rooms.length === 0 ? (
                    <div style={{ fontSize: 11.5, color: '#a7f3d0', fontStyle: 'italic' }}>Chưa có phòng nào — bấm Tạo Phòng nhé!</div>
                  ) : rooms.map((r) => (
                    <div key={r.roomCode} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#052e16', padding: '6px 8px', borderRadius: 8, fontSize: 11 }}>
                      <div>
                        <strong style={{ color: '#fde047' }}>[{r.roomCode}]</strong> {r.gameMode === 'tienlen' ? '🐉TLMN' : r.gameMode === 'xidach' ? '♠️Xì' : '🃏Cào'} · {r.players.length}/4 · {formatVND(r.betAmount)}
                      </div>
                      <button disabled={r.players.length >= 4} onClick={() => handleJoinRoom(r.roomCode)} style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: '#facc15', color: '#422006', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>
                        {r.players.length >= 4 ? 'Đầy' : 'Vào'}
                      </button>
                    </div>
                  ))}
                </div>
                {roomError && <div style={{ color: '#fca5a5', fontSize: 11.5, fontWeight: 700, marginTop: 5 }}>{roomError}</div>}
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 4 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 900, color: '#fef08a' }}>
                    Phòng {currentRoom.roomCode} · {currentRoom.gameMode === 'tienlen' ? '🐉 Tiến Lên MN' : currentRoom.gameMode === 'xidach' ? '♠️ Xì Dách' : '🃏 Bài Cào'} ({currentRoom.players.length}/4)
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {currentRoom.meta?.bankerMode === 'player' && currentRoom.meta?.bankerUser !== myCleanUser && (
                      <button onClick={handleRequestBanker} style={{ padding: '3px 7px', borderRadius: 6, border: 'none', background: '#eab308', color: '#422006', fontSize: 10, fontWeight: 900, cursor: 'pointer' }}>🙋 Xin làm Cái</button>
                    )}
                    <button onClick={handleLeaveRoom} style={{ padding: '3px 7px', borderRadius: 6, border: 'none', background: '#dc2626', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>Rời</button>
                  </div>
                </div>

                {/* Thông báo Nhà Cái & Yêu cầu Xin làm cái */}
                {currentRoom.meta?.bankerMode === 'player' && (
                  <div style={{ background: '#052e16', border: '1px solid #facc15', borderRadius: 8, padding: '5px 8px', fontSize: 11, marginBottom: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 5 }}>
                    <span>👑 Nhà Cái: <strong style={{ color: '#fde047' }}>@{currentRoom.meta.bankerUser}</strong></span>
                    {currentRoom.meta.bankerRequest && currentRoom.meta.bankerUser === myCleanUser && (
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        <span style={{ color: '#fef08a' }}>@{currentRoom.meta.bankerRequest.username} xin làm Cái:</span>
                        <button onClick={() => handleRespondBanker(true)} style={{ padding: '2px 7px', borderRadius: 5, border: 'none', background: '#16a34a', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>✅ Đồng ý</button>
                        <button onClick={() => handleRespondBanker(false)} style={{ padding: '2px 7px', borderRadius: 5, border: 'none', background: '#dc2626', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>❌ Từ chối</button>
                      </div>
                    )}
                  </div>
                )}

                {/* GIAO DIỆN TIẾN LÊN MIỀN NAM */}
                {currentRoom.gameMode === 'tienlen' ? (
                  <div>
                    {/* Danh sách người chơi & số lá còn lại */}
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 6 }}>
                      {currentRoom.players.map((pl) => {
                        const isTurn = currentRoom.meta?.tl?.turnUser === pl.username;
                        const isPassed = (currentRoom.meta?.tl?.passedUsers || []).includes(pl.username);
                        return (
                          <div key={pl.username} style={{ background: isTurn ? '#ca8a04' : '#052e16', border: isTurn ? '2px solid #fde047' : '1px solid #10b981', borderRadius: 8, padding: '3px 7px', fontSize: 10.5, opacity: isPassed ? 0.55 : 1 }}>
                            <strong>@{pl.username}</strong> ({(pl.cards || []).length} lá) {isTurn ? '👈' : isPassed ? '⏭️' : ''}
                          </div>
                        );
                      })}
                    </div>

                    {/* Bàn bài ở giữa */}
                    <div style={{ background: '#052e16', borderRadius: 10, padding: 8, minHeight: 74, textAlign: 'center', marginBottom: 6 }}>
                      <div style={{ fontSize: 10.5, color: '#fef08a', fontWeight: 800, marginBottom: 5 }}>
                        {currentRoom.meta?.tl?.lastActionText || 'Bấm Chia Bài để bắt đầu Tiến Lên Miền Nam!'}
                      </div>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center', flexWrap: 'wrap' }}>
                        {(currentRoom.meta?.tl?.tableCards || []).map((c, idx) => (
                          <CardView key={idx} card={c} small />
                        ))}
                      </div>
                    </div>

                    {/* Bài trên tay bạn (chọn nhiều lá để đánh) */}
                    {myRoomPlayer && (myRoomPlayer.cards || []).length > 0 && (
                      <div style={{ marginBottom: 7 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, justifyContent: 'center', paddingTop: 10 }}>
                          {sortTienLenCards(myRoomPlayer.cards).map((c) => {
                            const cid = cardId(c);
                            const sel = selectedTlIds.includes(cid);
                            return (
                              <CardView
                                key={cid}
                                card={c}
                                small
                                selected={sel}
                                onClick={() => setSelectedTlIds((p) => (p.includes(cid) ? p.filter((x) => x !== cid) : [...p, cid]))}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {roomError && <div style={{ color: '#fca5a5', fontSize: 11, fontWeight: 700, marginBottom: 5 }}>{roomError}</div>}

                    <div style={{ display: 'flex', gap: 5 }}>
                      {(!currentRoom.meta?.tl || currentRoom.meta?.tl?.winner) ? (
                        <>
                          {currentRoom.players.length < 4 && (
                            <button type="button" onClick={handleFillBots} style={{ padding: '9px 8px', borderRadius: 9, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}>
                              🤖 Đủ 4P máy
                            </button>
                          )}
                          <button onClick={handleDealRoom} style={{ flex: 1, padding: '9px', borderRadius: 9, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
                            🐉 Chia 13 Lá ({currentRoom.players.length}/4)
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            disabled={currentRoom.meta?.tl?.turnUser !== myCleanUser || selectedTlIds.length === 0}
                            onClick={handleTlPlay}
                            style={{ flex: 1.5, padding: '9px', borderRadius: 9, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 900, fontSize: 12, cursor: 'pointer' }}
                          >
                            🃏 Đánh ({selectedTlIds.length} lá)
                          </button>
                          <button
                            disabled={currentRoom.meta?.tl?.turnUser !== myCleanUser || (currentRoom.meta?.tl?.tableCards || []).length === 0}
                            onClick={handleTlPass}
                            style={{ flex: 1, padding: '9px', borderRadius: 9, border: 'none', background: '#64748b', color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}
                          >
                            ⏭️ Bỏ lượt
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  /* GIAO DIỆN BÀI CÀO / XÌ DÁCH PHÒNG 4P */
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
                      {currentRoom.players.map((pl, idx) => {
                        const isSelf = pl.username === myCleanUser;
                        const isBanker = currentRoom.meta?.bankerUser === pl.username;
                        const hand = pl.cards || [];
                        return (
                          <div key={`${pl.username}_${idx}`} style={{ background: '#052e16', border: isBanker ? '2px solid #facc15' : '1px solid #10b981', borderRadius: 9, padding: 6 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 800, marginBottom: 4 }}>
                              <span style={{ color: isBanker ? '#fde047' : '#ecfdf5' }}>
                                {isBanker ? '👑 ' : ''}{pl.shopName} {isSelf ? '(Bạn)' : ''}
                              </span>
                              <span style={{ color: '#a7f3d0' }}>{pl.scoreText || ''}</span>
                            </div>
                            <div style={{ display: 'flex', gap: 4, minHeight: 50, alignItems: 'center' }}>
                              {hand.length === 0 ? <span style={{ fontSize: 10, color: '#6ee7b7' }}>Chờ chia...</span> : isSelf ? hand.map((c, cIdx) => {
                                const isRev = myRoomHandRevealed.includes(cIdx);
                                return <CardView key={cIdx} card={c} small hidden={!isRev} badge={!isRev ? 'Nặn' : ''} onClick={!isRev ? () => setSqueezingCard({ source: 'room4', index: cIdx, card: c }) : null} />;
                              }) : hand.map((c, cIdx) => <CardView key={cIdx} card={c} small hidden />)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {currentRoom.players.length < 4 && (
                        <button type="button" onClick={handleFillBots} style={{ padding: '9px 8px', borderRadius: 9, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}>
                          🤖 Đủ 4P máy
                        </button>
                      )}
                      <button onClick={handleDealRoom} style={{ flex: 1, padding: '9px', borderRadius: 9, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
                        🃏 Chia Bài ({currentRoom.players.length}/4)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: 8, padding: '7px 10px', borderRadius: 8, background: '#052e16', border: '1px solid #166534', color: '#fef08a', fontSize: 11.5 }}>
          {resultMsg}
        </div>
      </div>

      {squeezingCard && (
        <CardSqueezeOverlay card={squeezingCard.card} onPeelComplete={handleCardPeelDone} onClose={() => setSqueezingCard(null)} />
      )}
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 980, maxHeight: '92vh', overflowY: 'auto', background: '#064e3b', border: '3px solid #facc15', borderRadius: 18, padding: 20, color: '#fff', boxShadow: '0 20px 50px rgba(0,0,0,0.45)' };
const tableFelt = { background: '#065f46', border: '2px solid #10b981', borderRadius: 12, padding: 14 };
const plateCircleStyle = { position: 'relative', width: 164, height: 164, borderRadius: '50%', background: 'radial-gradient(circle, #f8fafc 0%, #cbd5e1 85%, #94a3b8 100%)', border: '4px solid #475569', boxShadow: 'inset 0 4px 10px rgba(15,23,42,0.22)' };
const cardStyle = { width: 46, height: 64, borderRadius: 8, background: '#fff', border: '2px solid #cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '4px 6px', boxShadow: '0 3px 6px rgba(0,0,0,0.25)' };
const smallCardStyle = { width: 34, height: 48, borderRadius: 6, background: '#fff', border: '1.8px solid #cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '3px 4px', boxShadow: '0 2px 4px rgba(0,0,0,0.25)' };
const numInputStyle = { width: 104, padding: '5px 8px', borderRadius: 7, border: '1.5px solid #34d399', background: '#064e3b', color: '#fef08a', fontWeight: 800, fontSize: 12, outline: 'none' };
const squeezeBackdrop = { position: 'fixed', inset: 0, background: 'rgba(2, 6, 23, 0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 75 };
const squeezeCardBox = { width: '100%', maxWidth: 400, background: '#064e3b', border: '2.5px solid #facc15', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', alignItems: 'center', boxShadow: '0 24px 60px rgba(0,0,0,0.6)' };
