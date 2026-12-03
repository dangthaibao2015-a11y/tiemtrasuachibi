import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_CONSTANTS, formatVND } from '../data/gameConfig';
import { syncCardRooms, syncCasinoRoom } from '../utils/neonClient';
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
  { username: 'co_ba_via_he', shopName: 'Trà Sữa Cô Ba', gameMode: 'baucua', betAmount: 50000, statusText: 'Đang nặn tô Bầu Cua', lastOutcome: 'Trúng Cua +50k' },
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

// Đĩa tròn chứa 3 xúc xắc / bầu cua nằm lộn xộn tự nhiên (không xếp tam giác)
function RoundPlate({ itemsKey, children }) {
  const items = React.Children.toArray(children);
  const spots = React.useMemo(() => {
    const presets = [
      [
        { top: 24, left: 26, rot: -18 },
        { top: 38, left: 96, rot: 22 },
        { top: 96, left: 54, rot: -11 },
      ],
      [
        { top: 30, left: 74, rot: 16 },
        { top: 82, left: 24, rot: -24 },
        { top: 94, left: 94, rot: 14 },
      ],
      [
        { top: 22, left: 52, rot: -14 },
        { top: 76, left: 32, rot: 19 },
        { top: 72, left: 96, rot: -21 },
      ],
    ];
    const pick = presets[Math.floor(Math.random() * presets.length)];
    return pick.map((p) => ({
      top: p.top + Math.round((Math.random() - 0.5) * 8),
      left: p.left + Math.round((Math.random() - 0.5) * 8),
      rot: p.rot + Math.round((Math.random() - 0.5) * 14),
    }));
  }, [itemsKey]);

  return (
    <div style={plateCircleStyle}>
      {items.slice(0, 3).map((item, idx) => {
        const sp = spots[idx] || { top: 50, left: 50, rot: 0 };
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              top: sp.top,
              left: sp.left,
              transform: `rotate(${sp.rot}deg)`,
            }}
          >
            {item}
          </div>
        );
      })}
    </div>
  );
}

// Tô úp đè lên đĩa: kéo tô sang ngang/chéo bằng chuột hoặc ngón tay để nặn mở từng góc
function BowlRevealArea({
  revealed,
  onRevealComplete,
  bowlLabel = 'Kéo tô qua để nặn!',
  children,
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => {
    setOffset({ x: 0, y: 0 });
    dragStartRef.current = null;
    doneRef.current = false;
  }, [revealed]);

  const handlePointerDown = (e) => {
    if (revealed || doneRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = e.touches?.[0] || e;
    dragStartRef.current = { x: pt.clientX - offset.x, y: pt.clientY - offset.y };
  };

  const handlePointerMove = (e) => {
    if (revealed || doneRef.current || !dragStartRef.current) return;
    const pt = e.touches?.[0] || e;
    const nx = pt.clientX - dragStartRef.current.x;
    const ny = pt.clientY - dragStartRef.current.y;
    setOffset({ x: nx, y: ny });

    const dist = Math.hypot(nx, ny);
    if (dist > 12) {
      sound.playScratch();
    }
    // Kéo tô lệch ra hơn 105px là mở hẳn tô
    if (dist >= 105 && !doneRef.current) {
      doneRef.current = true;
      setTimeout(() => {
        onRevealComplete();
      }, 90);
    }
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const distNow = Math.hypot(offset.x, offset.y);
  const pct = Math.min(100, Math.round((distNow / 105) * 100));

  return (
    <div
      style={{
        position: 'relative',
        background: '#052e16',
        borderRadius: 14,
        padding: '10px 8px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        minHeight: 172,
      }}
    >
      {/* Đĩa kết quả nằm bên dưới */}
      {children}

      {/* Cái tô úp đè lên trên đĩa — kéo qua để nặn */}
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
            cursor: 'grab',
            zIndex: 4,
            padding: 10,
            textAlign: 'center',
          }}
        >
          {/* Núm cầm trên đáy tô */}
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #fffbeb, #d97706)',
              border: '2.5px solid #78350f',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 20,
              boxShadow: '0 3px 8px rgba(0,0,0,0.35)',
              marginBottom: 4,
            }}
          >
            🥣
          </div>
          <div style={{ fontSize: 11, fontWeight: 900, color: '#451a03', lineHeight: 1.2 }}>
            {bowlLabel}
          </div>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#78350f', marginTop: 2 }}>
            Kéo mở: {pct}%
          </div>

        </div>
      )}
    </div>
  );
}

// Nặn lá bài: LÁ BÀI ĐỨNG YÊN 100%, chỉ có lớp màu xanh che bên trên mới kéo & xéo góc 45 độ
function CardSqueezeOverlay({ card, onPeelComplete, onClose }) {
  const [peelPct, setPeelPct] = useState(0); // 0 -> 100 (kéo đến 50% là mở luôn)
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
    const dx = pt.clientX - startPosRef.current.x;
    const dy = pt.clientY - startPosRef.current.y;
    const dist = Math.hypot(dx, dy);

    // Kéo 90px là đạt 50% (nửa lá bài)
    const nextPct = Math.min(100, Math.round((dist / 90) * 50));
    if (nextPct !== peelPct) {
      sound.playScratch();
      setPeelPct(nextPct);
    }

    // Kéo đến nửa lá bài (50%) là tự mở hẳn lá bài
    if (nextPct >= 50 && !completedRef.current) {
      completedRef.current = true;
      setPeelPct(100);
      setTimeout(() => {
        onPeelComplete();
      }, 130);
    }
  };

  const handlePointerUp = () => {
    startPosRef.current = null;
  };

  // Lớp màu xanh che bài: chỉ riêng lớp màu xanh này dịch chuyển & xoay xéo 45 độ, còn lá bài bên dưới đứng yên
  const blueShiftX = Math.round((peelPct / 50) * 62);
  const blueShiftY = Math.round((peelPct / 50) * 28);
  const blueTiltDeg = Math.min(45, (peelPct / 50) * 45);

  return (
    <div style={squeezeBackdrop}>
      <div className="pop-in" style={squeezeCardBox}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 6 }}>
          <span style={{ fontSize: 12.5, fontWeight: 900, color: '#fef08a' }}>🖐️ Nặn Lá Bài (kéo tới 50% là mở!)</span>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '3px 8px', borderRadius: 6, border: 'none', background: '#334155', color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div style={{ fontSize: 11.5, color: '#bbf7d0', marginBottom: 10, textAlign: 'center' }}>
          Lá bài đứng yên — kéo lớp xanh xéo góc <strong>45°</strong> tới <strong>nửa lá (50%)</strong> là lật!
        </div>

        {/* Khung lá bài đứng yên ở giữa màn hình */}
        <div
          className="scratch-pad"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            position: 'relative',
            width: 120,
            height: 168,
            borderRadius: 14,
            overflow: 'hidden',
            boxShadow: '0 14px 28px rgba(0,0,0,0.45)',
            cursor: 'grab',
            background: '#ffffff',
            border: '2.5px solid #cbd5e1',
          }}
        >
          {/* Mặt bài thật ĐỨNG YÊN 100% */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              color: card.isRed ? '#dc2626' : '#0f172a',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '8px 10px',
              pointerEvents: 'none',
            }}
          >
            <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1 }}>{card.rank}</div>
            <div style={{ fontSize: 44, lineHeight: 1, textAlign: 'center' }}>{card.suit}</div>
            <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1, alignSelf: 'flex-end', transform: 'rotate(180deg)' }}>
              {card.rank}
            </div>
          </div>

          {/* CHỈ CÓ LỚP MÀU XANH MỚI DỊCH CHUYỂN & XÉO 45 ĐỘ */}
          <div
            style={{
              position: 'absolute',
              inset: -18,
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 55%, #1e3a8a 100%)',
              borderLeft: '3px solid #93c5fd',
              boxShadow: '-6px 0 14px rgba(0,0,0,0.35)',
              color: '#dbeafe',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              transformOrigin: 'bottom left',
              transform: `translate(${blueShiftX}px, ${blueShiftY}px) rotate(${blueTiltDeg}deg)`,
              transition: startPosRef.current ? 'none' : 'transform 0.16s ease-out',
              pointerEvents: 'none',
            }}
          >
            <div style={{ fontSize: 28 }}>★</div>
            <div style={{ fontSize: 10.5, fontWeight: 800, marginTop: 4 }}>Kéo lớp xanh</div>
          </div>
        </div>

        {/* Thanh tiến độ tới mốc 50% */}
        <div style={{ width: '100%', marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, color: '#fef08a', marginBottom: 4 }}>
            <span>Độ nặn: {Math.min(100, peelPct * 2)}% / 100% (nửa lá)</span>
            <span>Góc lớp xanh: {Math.round(blueTiltDeg)}°</span>
          </div>
          <div style={{ height: 8, background: '#052e16', borderRadius: 99, overflow: 'hidden', border: '1px solid #34d399' }}>
            <div
              style={{
                height: '100%',
                width: `${Math.min(100, peelPct * 2)}%`,
                background: '#facc15',
                transition: 'width 0.06s linear',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function CardView({ card, hidden = false, onClick = null, badge = '' }) {
  if (hidden) {
    return (
      <button
        type="button"
        onClick={onClick || undefined}
        style={{
          ...cardStyle,
          background: 'linear-gradient(135deg, #2563eb, #1e3a8a)',
          border: onClick ? '2.5px solid #fde047' : '2px solid #93c5fd',
          color: '#93c5fd',
          cursor: onClick ? 'pointer' : 'default',
          position: 'relative',
        }}
      >
        <div style={{ fontSize: 18 }}>★</div>
        {badge && (
          <div style={{ fontSize: 8.5, fontWeight: 900, color: '#fde047', background: 'rgba(0,0,0,0.35)', borderRadius: 4, padding: '1px 3px' }}>
            {badge}
          </div>
        )}
      </button>
    );
  }
  return (
    <div style={{ ...cardStyle, color: card.isRed ? '#dc2626' : '#0f172a' }}>
      <div style={{ fontSize: 13, fontWeight: 800, alignSelf: 'flex-start' }}>{card.rank}</div>
      <div style={{ fontSize: 20, lineHeight: 1 }}>{card.suit}</div>
    </div>
  );
}

export default function GamblingModal({ username, shopName, money, neonReady, onApplyResult, onClose }) {
  const [gameType, setGameType] = useState('taixiu');
  const [bet, setBet] = useState(50000);
  const [resultMsg, setResultMsg] = useState('Chọn mức cược -> Lắc / chia 3s -> Kéo tô hoặc nặn từng lá bài!');
  const [roomPlayers, setRoomPlayers] = useState(NPC_ROOMMATES);

  const [stage, setStage] = useState('betting'); // 'betting' | 'shaking' | 'scratching' | 'done'
  const [shakeLeft, setShakeLeft] = useState(0);
  const pendingRoundRef = useRef(null);

  // Nặn từng lá bài khi bấm vào lá úp
  const [squeezingCard, setSqueezingCard] = useState(null);
  const [revealedBcIndices, setRevealedBcIndices] = useState([]);
  const [revealedXdIndices, setRevealedXdIndices] = useState([]);

  // Tài Xỉu: chọn phỉnh bên dưới (10k, 50k, 100k, tùy chỉnh) -> bấm vào ô nào mới đặt tiền vào ô đó
  const [txChipMode, setTxChipMode] = useState(10000); // 10000 | 50000 | 100000 | 'CUSTOM'
  const [txCustomChip, setTxCustomChip] = useState(25000);
  const [txSide, setTxSide] = useState('tai'); // 'tai' | 'xiu' (chỉ chọn 1 trong 2, không đặt cả 2)
  const [txBets, setTxBets] = useState({}); // { xiu?: amt, tai?: amt, num?: amt }
  const [txPickFace, setTxPickFace] = useState(3);
  const [txPickCount, setTxPickCount] = useState(3);
  const [txDice, setTxDice] = useState([3, 4, 5]);

  // Bầu Cua
  const [bcBets, setBcBets] = useState({});
  const [bcChipMode, setBcChipMode] = useState(10000);
  const [bcCustomChip, setBcCustomChip] = useState(25000);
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

  // Đếm ngược 3 giây khi lắc / chia bài
  useEffect(() => {
    if (stage !== 'shaking') return;
    if (shakeLeft <= 0) {
      if (gameType === 'baicao') {
        setStage('done');
        setRevealedBcIndices([]);
        setResultMsg('🃏 Bấm vào từng lá bài của bạn để nặn mở!');
        pushRoomStatus('Đang nặn từng lá Bài Cào...');
        return;
      }
      setStage('scratching');
      setResultMsg('🥣 Đã lắc xong 3s! Dùng tay hoặc chuột kéo cái tô qua để nặn mở!');
      pushRoomStatus('Đang kéo tô nặn mở...');
      return;
    }
    const t = setTimeout(() => {
      sound.playDice();
      setShakeLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [gameType, pushRoomStatus, shakeLeft, stage]);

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

  const revealBowlNow = useCallback(() => {
    setStage('done');
    finalizeRound(pendingRoundRef.current);
    pendingRoundRef.current = null;
    // Reset cược sau khi xong ván Tài Xỉu / Bầu Cua
    if (gameType === 'taixiu') {
      setTxBets({});
    } else if (gameType === 'baucua') {
      setBcBets({});
    }
  }, [finalizeRound, gameType]);

  const activeBcChip = bcChipMode === 'CUSTOM' ? Math.max(0, Math.round(Number(bcCustomChip || 0))) : Number(bcChipMode);

  const handlePlaceBcChip = (id) => {
    if (stage === 'shaking') return;
    if (activeBcChip <= 0) {
      setResultMsg('Vui lòng chọn mức tiền (10k / 50k / 100k) hoặc nhập số tiền tùy chỉnh > 0 bên dưới trước!');
      return;
    }
    const alreadyPicked = bcBets[id] !== undefined;
    if (!alreadyPicked && Object.keys(bcBets).length >= 3) {
      sound.playFail();
      setResultMsg('Chỉ được đặt tối đa 3 ô Bầu Cua mỗi ván! Bấm nút "Xóa cược" nếu muốn đổi ô.');
      return;
    }
    const nextTotal = bcTotalBet + activeBcChip;
    if (nextTotal > maxBettable) {
      sound.playFail();
      setResultMsg(`Vượt hạn mức cược tối đa ${formatVND(maxBettable)} (luôn chừa 100k vốn)!`);
      return;
    }
    sound.playTopping();
    setBcBets((prev) => ({
      ...prev,
      [id]: (prev[id] || 0) + activeBcChip,
    }));
  };

  const handleRemoveBcBox = (id) => {
    if (stage === 'shaking') return;
    setBcBets((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const handleClearAllBc = () => {
    if (stage === 'shaking') return;
    setBcBets({});
  };

  const startShake3s = () => {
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
    setRevealedBcIndices([]);
    setResultMsg('🎲 Đang lắc 3 giây...');
    pushRoomStatus(`Đang lắc (${formatVND(activeTotalBet)})...`);

    if (gameType === 'taixiu') {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const d3 = Math.floor(Math.random() * 6) + 1;
      setTxDice([d1, d2, d3]);

      const total = d1 + d2 + d3;
      const isTriple = d1 === d2 && d2 === d3;
      const sideStake = Number(txBets[txSide] || 0);
      const numStake = Number(txBets.num || 0);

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
        const faceMatches = [d1, d2, d3].filter((v) => v === Number(txPickFace)).length;
        const targetLabel = `${txPickCount} con ${txPickFace}`;
        if (faceMatches === Number(txPickCount)) {
          const mult = txPickCount === 3 ? 12 : txPickCount === 2 ? 5 : 2;
          const numWin = numStake * mult;
          delta += numWin;
          notes.push(`Trúng ${targetLabel} (x${mult}) +${formatVND(numWin)}`);
        } else {
          delta -= numStake;
          notes.push(`Ra ${faceMatches} con ${txPickFace} (trật ${targetLabel}) -${formatVND(numStake)}`);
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

  // Xì Dách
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
    setRevealedXdIndices([]);
    setXdPhase('playing');
    setResultMsg('Đã chia 2 lá! Bấm vào từng lá để NẶN hoặc bấm Rút nặng!');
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
    setResultMsg(`Đã rút lá thứ ${nextPlayer.length}! Bấm vào lá bài để NẶN hoặc rút tiếp.`);
  };

  const settleXiDachNow = () => {
    const pEval = evalXiDach(xdPlayer);
    if (pEval.total < 16 && pEval.rankTier === 2) {
      setResultMsg('Chưa đủ 16 điểm mới được dằn chốt bài nha!');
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
    setRevealedXdIndices(xdPlayer.map((_, idx) => idx));
    setXdPhase('done');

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

    finalizeRound({ delta, message, shortOutcome });
  };

  const handleCardPeelDone = () => {
    if (!squeezingCard) return;
    const { source, index } = squeezingCard;
    setSqueezingCard(null);

    if (source === 'baicao') {
      setRevealedBcIndices((prev) => {
        if (prev.includes(index)) return prev;
        const next = [...prev, index];
        if (next.length === bcPlayer.length && pendingRoundRef.current) {
          const r = pendingRoundRef.current;
          pendingRoundRef.current = null;
          setTimeout(() => finalizeRound(r), 120);
        }
        return next;
      });
    } else if (source === 'xidach') {
      setRevealedXdIndices((prev) => (prev.includes(index) ? prev : [...prev, index]));
    }
  };

  // Phòng đánh bài chung tối đa 4 người
  const [rooms, setRooms] = useState([]);
  const [joinedRoomCode, setJoinedRoomCode] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [roomModePick, setRoomModePick] = useState('baicao');
  const [roomError, setRoomError] = useState('');
  const [myRoomHandRevealed, setMyRoomHandRevealed] = useState([]);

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
    const timer = setInterval(refreshRooms, 3000);
    return () => clearInterval(timer);
  }, [gameType, refreshRooms]);

  const currentRoom = rooms.find((r) => r.roomCode === joinedRoomCode) || null;
  const myRoomPlayer = currentRoom ? currentRoom.players.find((p) => p.username === myCleanUser) || null : null;

  const handleCreateRoom = async () => {
    setRoomError('');
    if (!canBet) {
      setRoomError(`Cần giữ ít nhất ${formatVND(reserve)} vốn & tiền cược > 0!`);
      return;
    }
    try {
      const list = await syncCardRooms({
        action: 'create',
        username: myCleanUser,
        shopName: shopName || 'Tiệm Trà Sữa Chibi',
        gameMode: roomModePick,
        betAmount: activeTotalBet,
      });
      setRooms(list);
      if (list.length > 0) {
        setJoinedRoomCode(list[0].roomCode);
      }
      sound.playWin();
    } catch (err) {
      setRoomError(err.message);
    }
  };

  const handleJoinRoom = async (codeToJoin) => {
    const cleanCode = String(codeToJoin || roomCodeInput || '').trim().toUpperCase();
    setRoomError('');
    if (!cleanCode) return;
    try {
      const list = await syncCardRooms({
        action: 'join',
        roomCode: cleanCode,
        username: myCleanUser,
        shopName: shopName || 'Tiệm Trà Sữa Chibi',
      });
      setRooms(list);
      setJoinedRoomCode(cleanCode);
      setMyRoomHandRevealed([]);
      sound.playTingTing();
    } catch (err) {
      sound.playFail();
      setRoomError(err.message);
    }
  };

  const handleLeaveRoom = async () => {
    if (!joinedRoomCode) return;
    try {
      const list = await syncCardRooms({
        action: 'leave',
        roomCode: joinedRoomCode,
        username: myCleanUser,
      });
      setRooms(list);
    } catch {
      // ignore
    }
    setJoinedRoomCode('');
    setMyRoomHandRevealed([]);
  };

  const handleDealRoomCards = async () => {
    if (!joinedRoomCode) return;
    setMyRoomHandRevealed([]);
    sound.playCard();
    try {
      const list = await syncCardRooms({
        action: 'deal',
        roomCode: joinedRoomCode,
      });
      setRooms(list);
    } catch (err) {
      setRoomError(err.message);
    }
  };

  const handleRoomCardPeelDone = async () => {
    if (!squeezingCard || squeezingCard.source !== 'room4' || !myRoomPlayer) return;
    const idx = squeezingCard.index;
    setSqueezingCard(null);
    const nextRev = myRoomHandRevealed.includes(idx) ? myRoomHandRevealed : [...myRoomHandRevealed, idx];
    setMyRoomHandRevealed(nextRev);

    if (nextRev.length === (myRoomPlayer.cards || []).length && (myRoomPlayer.cards || []).length > 0) {
      const ev = evalBaiCao(myRoomPlayer.cards);
      sound.playTingTing();
      try {
        const list = await syncCardRooms({
          action: 'peel_done',
          roomCode: joinedRoomCode,
          username: myCleanUser,
          scoreText: ev.label,
        });
        setRooms(list);
      } catch {
        // ignore
      }
    }
  };

  const isBusy = stage === 'shaking' || stage === 'scratching' || xdPhase === 'playing' || Boolean(squeezingCard);

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#fef08a' }}>🎲 Sới Đỏ Đen · Lắc 3s & Nặn Tô / Bài</h2>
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

        {/* 5 Tab trò chơi */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4, marginBottom: 8 }}>
          {[
            { id: 'taixiu', label: '🎲 T.Xỉu' },
            { id: 'baucua', label: '🦀 B.Cua' },
            { id: 'baicao', label: '🃏 Cào' },
            { id: 'xidach', label: '♠️ Xì' },
            { id: 'room4', label: '👥 4P Bài' },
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

        {/* TÀI XỈU: Chọn phỉnh bên dưới (10k, 50k, 100k, tùy chỉnh) -> bấm vào ô nào mới đặt tiền vào ô đó */}
        {gameType === 'taixiu' && (
          <div style={tableFelt}>
            <div style={{ marginBottom: 8 }}>
              {stage === 'shaking' ? (
                <div style={{ textAlign: 'center', padding: '18px 8px', background: '#052e16', borderRadius: 12 }}>
                  <div className="shake-10s" style={{ fontSize: 38, display: 'inline-block' }}>🥣🎲</div>
                  <div style={{ fontSize: 14, fontWeight: 900, color: '#fde047', marginTop: 4 }}>
                    Đang lắc... còn {shakeLeft}s
                  </div>
                </div>
              ) : (
                <BowlRevealArea
                  revealed={stage !== 'scratching'}
                  onRevealComplete={revealBowlNow}
                  bowlLabel="Kéo tô qua để nặn Tài Xỉu!"
                >
                  <RoundPlate itemsKey={txDice.join('-')}>
                    {txDice.map((val, i) => (
                      <div
                        key={i}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 11,
                          background: '#fff',
                          boxShadow: '0 3px 6px rgba(0,0,0,0.3)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 32,
                          color: val === 1 || val === 4 ? '#dc2626' : '#0f172a',
                        }}
                      >
                        {DICE_FACES[val - 1]}
                      </div>
                    ))}
                  </RoundPlate>
                </BowlRevealArea>
              )}
            </div>

            {(() => {
              const activeTxChip =
                txChipMode === 'CUSTOM' ? Math.max(0, Math.round(Number(txCustomChip || 0))) : Number(txChipMode);
              const placeTxChip = (slotKey) => {
                if (stage === 'shaking') return;
                if (activeTxChip <= 0) {
                  setResultMsg('Chọn mức tiền (10k / 50k / 100k) hoặc nhập tiền tùy chỉnh > 0 bên dưới trước!');
                  return;
                }
                if (txTotalBet + activeTxChip > maxBettable) {
                  sound.playFail();
                  setResultMsg(`Vượt hạn mức cược tối đa ${formatVND(maxBettable)} (luôn chừa 100k vốn)!`);
                  return;
                }
                sound.playTopping();
                setTxBets((prev) => ({ ...prev, [slotKey]: (prev[slotKey] || 0) + activeTxChip }));
              };
              const clearTxSlot = (slotKey) => {
                setTxBets((prev) => {
                  const copy = { ...prev };
                  delete copy[slotKey];
                  return copy;
                });
              };

              return (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <span style={{ fontSize: 11, color: '#fef08a', fontWeight: 700 }}>
                      Bấm vào ô nào để đặt phỉnh vào ô đó:
                    </span>
                    {txTotalBet > 0 && (
                      <button
                        type="button"
                        disabled={stage === 'shaking'}
                        onClick={() => setTxBets({})}
                        style={{ padding: '2px 7px', borderRadius: 6, border: '1px solid #fca5a5', background: '#7f1d1d', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}
                      >
                        Xóa cược
                      </button>
                    )}
                  </div>

                  {/* Chỉ được chọn 1 là Tài hoặc 2 là Xỉu — bấm đổi cửa sẽ xóa tiền cửa kia */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 6 }}>
                    {[
                      { key: 'xiu', label: '1. XỈU (4–10)', activeBg: '#2563eb' },
                      { key: 'tai', label: '2. TÀI (11–17)', activeBg: '#dc2626' },
                    ].map((opt) => {
                      const isPickedSide = txSide === opt.key;
                      const stake = isPickedSide ? (txBets[opt.key] || 0) : 0;
                      return (
                        <div key={opt.key} style={{ position: 'relative' }}>
                          <button
                            type="button"
                            disabled={stage === 'shaking'}
                            onClick={() => {
                              if (!isPickedSide) {
                                // Chuyển sang cửa này -> xóa tiền cửa đối lập để tuyệt đối không đặt cả 2
                                setTxBets((prev) => {
                                  const next = { ...prev };
                                  delete next.tai;
                                  delete next.xiu;
                                  return next;
                                });
                                setTxSide(opt.key);
                              } else {
                                placeTxChip(opt.key);
                              }
                            }}
                            style={{
                              width: '100%',
                              padding: '7px 5px',
                              borderRadius: 9,
                              border: isPickedSide ? '2.5px solid #fde047' : '1.5px solid #10b981',
                              background: isPickedSide ? opt.activeBg : '#052e16',
                              color: '#fff',
                              fontWeight: 800,
                              fontSize: 11.5,
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 2,
                              opacity: isPickedSide ? 1 : 0.72,
                            }}
                          >
                            <span>{opt.label}</span>
                            <span style={{ fontSize: 10, color: stake > 0 ? '#fde047' : '#bbf7d0' }}>
                              {isPickedSide ? (stake > 0 ? formatVND(stake) : 'Bấm đặt phỉnh') : 'Chưa chọn'}
                            </span>
                          </button>
                          {isPickedSide && stake > 0 && stage !== 'shaking' && (
                            <button
                              type="button"
                              onClick={() => clearTxSlot(opt.key)}
                              style={{ position: 'absolute', top: 3, right: 3, width: 17, height: 17, borderRadius: 99, border: 'none', background: '#0f172a', color: '#fff', fontSize: 9.5, fontWeight: 900, cursor: 'pointer' }}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Ô cược thêm bộ số (vd: 3 con 3) */}
                  <div style={{ background: '#052e16', borderRadius: 10, padding: 7, marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                      <button
                        type="button"
                        disabled={stage === 'shaking'}
                        onClick={() => placeTxChip('num')}
                        style={{
                          flex: 1,
                          padding: '6px 8px',
                          borderRadius: 8,
                          border: (txBets.num || 0) > 0 ? '2px solid #fde047' : '1px solid #34d399',
                          background: (txBets.num || 0) > 0 ? '#b45309' : '#064e3b',
                          color: '#fff',
                          fontWeight: 800,
                          fontSize: 11,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        ➕ Bấm đặt bộ số ({txPickCount} con {txPickFace}):{' '}
                        <strong style={{ color: '#fde047' }}>
                          {(txBets.num || 0) > 0 ? formatVND(txBets.num) : 'Chưa đặt'}
                        </strong>
                      </button>
                      {(txBets.num || 0) > 0 && stage !== 'shaking' && (
                        <button
                          type="button"
                          onClick={() => clearTxSlot('num')}
                          style={{ padding: '5px 7px', borderRadius: 7, border: 'none', background: '#dc2626', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginBottom: 5 }}>
                      <span style={{ fontSize: 10.5, color: '#bbf7d0', fontWeight: 700 }}>Số con:</span>
                      {[
                        { cnt: 1, tag: '1 con (x2)' },
                        { cnt: 2, tag: 'Đôi 2 con (x5)' },
                        { cnt: 3, tag: '3 con trùng (x12)' },
                      ].map((opt) => (
                        <button
                          key={opt.cnt}
                          type="button"
                          disabled={stage === 'shaking'}
                          onClick={() => setTxPickCount(opt.cnt)}
                          style={{
                            padding: '2px 6px',
                            borderRadius: 6,
                            border: txPickCount === opt.cnt ? '2px solid #fde047' : '1px solid #34d399',
                            background: txPickCount === opt.cnt ? '#ea580c' : '#064e3b',
                            color: '#fff',
                            fontSize: 10,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {opt.tag}
                        </button>
                      ))}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 10.5, color: '#bbf7d0', fontWeight: 700 }}>Mặt:</span>
                      {[1, 2, 3, 4, 5, 6].map((face) => (
                        <button
                          key={face}
                          type="button"
                          disabled={stage === 'shaking'}
                          onClick={() => setTxPickFace(face)}
                          style={{
                            padding: '2px 7px',
                            borderRadius: 6,
                            border: txPickFace === face ? '2px solid #fde047' : '1px solid #34d399',
                            background: txPickFace === face ? '#ea580c' : '#064e3b',
                            color: '#fff',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {face} {DICE_FACES[face - 1]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Khay chọn phỉnh tiền bên dưới giống Bầu Cua */}
                  <div style={{ background: '#052e16', borderRadius: 10, padding: 7, marginBottom: 8 }}>
                    <div style={{ fontSize: 10.5, color: '#bbf7d0', fontWeight: 700, marginBottom: 5 }}>
                      Chọn mức tiền đặt mỗi lần bấm ({formatVND(activeTxChip)}):
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                      {[
                        { id: 10000, label: '10k' },
                        { id: 50000, label: '50k' },
                        { id: 100000, label: '100k' },
                        { id: 'CUSTOM', label: 'Tùy chỉnh' },
                      ].map((chip) => (
                        <button
                          key={String(chip.id)}
                          type="button"
                          disabled={stage === 'shaking'}
                          onClick={() => setTxChipMode(chip.id)}
                          style={{
                            padding: '6px 3px',
                            borderRadius: 8,
                            border: txChipMode === chip.id ? '2px solid #fde047' : '1px solid #34d399',
                            background: txChipMode === chip.id ? '#ea580c' : '#064e3b',
                            color: '#fff',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>

                    {txChipMode === 'CUSTOM' && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
                        <span style={{ fontSize: 11, color: '#fef08a', fontWeight: 700 }}>Nhập tiền phỉnh:</span>
                        <input
                          type="number"
                          min={1000}
                          step={5000}
                          disabled={stage === 'shaking'}
                          value={txCustomChip}
                          onChange={(e) => setTxCustomChip(Math.max(0, Number(e.target.value || 0)))}
                          style={numInputStyle}
                        />
                      </div>
                    )}
                  </div>
                </>
              );
            })()}

            <button
              disabled={!canBet || isBusy}
              onClick={startShake3s}
              style={{ width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet && !isBusy ? 'pointer' : 'not-allowed' }}
            >
              {stage === 'shaking' ? `Đang lắc (${shakeLeft}s)...` : `🎲 Lắc 3s & Nặn Tô (${formatVND(activeTotalBet)})`}
            </button>
          </div>
        )}

        {/* BẦU CUA: 3 con nằm 3 góc hình tam giác trên đĩa + Tô úp đè lên kéo qua để nặn */}
        {gameType === 'baucua' && (
          <div style={tableFelt}>
            <div style={{ marginBottom: 8 }}>
              {stage === 'shaking' ? (
                <div style={{ textAlign: 'center', padding: '18px 8px', background: '#052e16', borderRadius: 12 }}>
                  <div className="shake-10s" style={{ fontSize: 38, display: 'inline-block' }}>🥣🦀</div>
                  <div style={{ fontSize: 14, fontWeight: 900, color: '#fde047', marginTop: 4 }}>
                    Đang xóc Bầu Cua... còn {shakeLeft}s
                  </div>
                </div>
              ) : (
                <BowlRevealArea
                  revealed={stage !== 'scratching'}
                  onRevealComplete={revealBowlNow}
                  bowlLabel="Kéo tô qua để nặn Bầu Cua!"
                >
                  <RoundPlate itemsKey={dice.map((x) => x.id).join('-')} >
                    {dice.map((d, i) => (
                      <div
                        key={i}
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 12,
                          background: '#fff',
                          boxShadow: '0 3px 6px rgba(0,0,0,0.3)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <span style={{ fontSize: 22, lineHeight: 1 }}>{d.icon}</span>
                        <span style={{ fontSize: 9.5, fontWeight: 800, color: '#0f172a' }}>{d.name}</span>
                      </div>
                    ))}
                  </RoundPlate>
                </BowlRevealArea>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
              <span style={{ fontSize: 11, color: '#fef08a', fontWeight: 700 }}>
                Bấm vào con để đặt phỉnh (tối đa {selectedBcEntries.length}/3 ô):
              </span>
              {selectedBcEntries.length > 0 && (
                <button
                  type="button"
                  disabled={stage === 'shaking'}
                  onClick={handleClearAllBc}
                  style={{ padding: '2px 7px', borderRadius: 6, border: '1px solid #fca5a5', background: '#7f1d1d', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}
                >
                  Xóa cược
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 8 }}>
              {BAU_CUA_ITEMS.map((item) => {
                const stake = bcBets[item.id] || 0;
                const hasStake = stake > 0;
                return (
                  <div key={item.id} style={{ position: 'relative' }}>
                    <button
                      type="button"
                      disabled={stage === 'shaking'}
                      onClick={() => handlePlaceBcChip(item.id)}
                      style={{
                        width: '100%',
                        borderRadius: 10,
                        border: hasStake ? '2.5px solid #fde047' : '1.5px solid #10b981',
                        background: hasStake ? '#ca8a04' : '#052e16',
                        color: '#fff',
                        padding: '7px 4px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 2,
                      }}
                    >
                      <span style={{ fontSize: 22, lineHeight: 1 }}>{item.icon}</span>
                      <span style={{ fontSize: 11, fontWeight: 800 }}>{item.name}</span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 900,
                          padding: '1px 6px',
                          borderRadius: 99,
                          background: hasStake ? '#052e16' : 'rgba(255,255,255,0.1)',
                          color: hasStake ? '#fde047' : '#a7f3d0',
                        }}
                      >
                        {hasStake ? formatVND(stake) : 'Chưa đặt'}
                      </span>
                    </button>
                    {hasStake && stage !== 'shaking' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveBcBox(item.id)}
                        title="Hủy ô này"
                        style={{
                          position: 'absolute',
                          top: 3,
                          right: 3,
                          width: 18,
                          height: 18,
                          borderRadius: 99,
                          border: 'none',
                          background: '#dc2626',
                          color: '#fff',
                          fontSize: 10,
                          fontWeight: 900,
                          cursor: 'pointer',
                          lineHeight: 1,
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ background: '#052e16', borderRadius: 10, padding: 7, marginBottom: 8 }}>
              <div style={{ fontSize: 10.5, color: '#bbf7d0', fontWeight: 700, marginBottom: 5 }}>
                Chọn mức tiền đặt mỗi lần bấm ({formatVND(activeBcChip)}):
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                {[
                  { id: 10000, label: '10k' },
                  { id: 50000, label: '50k' },
                  { id: 100000, label: '100k' },
                  { id: 'CUSTOM', label: 'Tùy chỉnh' },
                ].map((chip) => (
                  <button
                    key={String(chip.id)}
                    type="button"
                    disabled={stage === 'shaking'}
                    onClick={() => setBcChipMode(chip.id)}
                    style={{
                      padding: '6px 3px',
                      borderRadius: 8,
                      border: bcChipMode === chip.id ? '2px solid #fde047' : '1px solid #34d399',
                      background: bcChipMode === chip.id ? '#ea580c' : '#064e3b',
                      color: '#fff',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {bcChipMode === 'CUSTOM' && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
                  <span style={{ fontSize: 11, color: '#fef08a', fontWeight: 700 }}>Nhập tiền phỉnh:</span>
                  <input
                    type="number"
                    min={1000}
                    step={5000}
                    disabled={stage === 'shaking'}
                    value={bcCustomChip}
                    onChange={(e) => setBcCustomChip(Math.max(0, Number(e.target.value || 0)))}
                    style={numInputStyle}
                  />
                </div>
              )}
            </div>

            <button
              disabled={!canBet || isBusy}
              onClick={startShake3s}
              style={{ width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet && !isBusy ? 'pointer' : 'not-allowed' }}
            >
              {stage === 'shaking' ? `Đang xóc (${shakeLeft}s)...` : `🦀 Xóc 3s & Nặn Tô (${formatVND(activeTotalBet)})`}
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
            ) : (
              <div style={{ background: '#052e16', borderRadius: 12, padding: 10 }}>
                <div style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 11.5, color: '#bbf7d0', marginBottom: 3 }}>
                    Nhà cái {revealedBcIndices.length === bcPlayer.length && bcDealer.length > 0 ? `(${evalBaiCao(bcDealer).label})` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 8, minHeight: 64 }}>
                    {bcDealer.length > 0
                      ? bcDealer.map((c, i) => (
                          <CardView key={i} card={c} hidden={revealedBcIndices.length < bcPlayer.length} />
                        ))
                      : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#fef08a', marginBottom: 3 }}>
                    Bài của bạn {revealedBcIndices.length > 0 ? `(${revealedBcIndices.length}/${bcPlayer.length} lá đã nặn)` : '(bấm vào lá để nặn)'}
                  </div>
                  <div style={{ display: 'flex', gap: 8, minHeight: 64 }}>
                    {bcPlayer.length > 0
                      ? bcPlayer.map((c, i) => {
                          const isRev = revealedBcIndices.includes(i);
                          return (
                            <CardView
                              key={i}
                              card={c}
                              hidden={!isRev}
                              badge={!isRev ? 'Nặn' : ''}
                              onClick={!isRev ? () => setSqueezingCard({ source: 'baicao', index: i, card: c }) : null}
                            />
                          );
                        })
                      : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
                  </div>
                </div>
              </div>
            )}

            <button
              disabled={!canBet || isBusy}
              onClick={startShake3s}
              style={{ marginTop: 8, width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet && !isBusy ? 'pointer' : 'not-allowed' }}
            >
              {stage === 'shaking' ? `Đang chia (${shakeLeft}s)...` : `🃏 Chia 3s & Tự Nặn Bài (${formatVND(activeTotalBet)})`}
            </button>
          </div>
        )}

        {/* XÌ DÁCH */}
        {gameType === 'xidach' && (
          <div style={tableFelt}>
            <div style={{ background: '#052e16', borderRadius: 12, padding: 10 }}>
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11.5, color: '#bbf7d0', marginBottom: 3 }}>
                  Nhà cái {xdPhase === 'done' && xdDealer.length > 0 ? `(${evalXiDach(xdDealer).label})` : ''}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 64 }}>
                  {xdDealer.length > 0
                    ? xdDealer.map((c, i) => <CardView key={i} card={c} hidden={xdPhase !== 'done' && i > 0} />)
                    : [0, 1].map((i) => <CardView key={i} hidden />)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11.5, color: '#fef08a', marginBottom: 3 }}>
                  Bài của bạn {revealedXdIndices.length > 0 ? `(${evalXiDach(xdPlayer.filter((_, idx) => revealedXdIndices.includes(idx))).label})` : '(bấm lá úp để nặn)'}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 64 }}>
                  {xdPlayer.length > 0
                    ? xdPlayer.map((c, i) => {
                        const isRev = revealedXdIndices.includes(i);
                        return (
                          <CardView
                            key={i}
                            card={c}
                            hidden={!isRev}
                            badge={!isRev ? 'Nặn' : ''}
                            onClick={!isRev ? () => setSqueezingCard({ source: 'xidach', index: i, card: c }) : null}
                          />
                        );
                      })
                    : [0, 1].map((i) => <CardView key={i} hidden />)}
                </div>
              </div>
            </div>

            <div style={{ marginTop: 8 }}>
              {xdPhase === 'idle' || xdPhase === 'done' ? (
                <button
                  disabled={!canBet}
                  onClick={startXiDach}
                  style={{ width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: canBet ? 'pointer' : 'not-allowed' }}
                >
                  ♠️ Chia Bài Xì Dách ({formatVND(activeTotalBet)})
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    disabled={xdPlayer.length >= 5}
                    onClick={hitXiDach}
                    style={{ flex: 1, padding: 10, borderRadius: 10, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Rút nặng ({xdPlayer.length}/5)
                  </button>
                  <button
                    onClick={settleXiDachNow}
                    style={{ flex: 1, padding: 10, borderRadius: 10, border: 'none', background: '#eab308', color: '#422006', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Dằn & Chốt điểm
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PHÒNG ĐÁNH BÀI CHUNG TỐI ĐA 4 NGƯỜI */}
        {gameType === 'room4' && (
          <div style={tableFelt}>
            {!neonReady && (
              <div style={{ fontSize: 11, color: '#fef08a', background: '#052e16', padding: '6px 8px', borderRadius: 8, marginBottom: 8 }}>
                ⚠️ Chế độ phòng 4 người đồng bộ qua Neon PostgreSQL (`DATABASE_URL`).
              </div>
            )}

            {!currentRoom ? (
              <div>
                <div style={{ display: 'flex', gap: 5, marginBottom: 8 }}>
                  <button
                    type="button"
                    onClick={() => setRoomModePick('baicao')}
                    style={{ flex: 1, padding: '6px', borderRadius: 8, border: roomModePick === 'baicao' ? '2px solid #fde047' : '1px solid #10b981', background: roomModePick === 'baicao' ? '#b45309' : '#052e16', color: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
                  >
                    🃏 Bài Cào 3 lá
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoomModePick('xidach')}
                    style={{ flex: 1, padding: '6px', borderRadius: 8, border: roomModePick === 'xidach' ? '2px solid #fde047' : '1px solid #10b981', background: roomModePick === 'xidach' ? '#b45309' : '#052e16', color: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
                  >
                    ♠️ Xì Dách
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCreateRoom}
                  style={{ width: '100%', padding: '9px', borderRadius: 9, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 12.5, cursor: 'pointer', marginBottom: 8 }}
                >
                  ➕ Tạo Phòng Mới (Max 4 người · Cược {formatVND(activeTotalBet)})
                </button>

                <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                  <input
                    type="text"
                    placeholder="Nhập mã phòng (vd: P1234)"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    style={{ ...numInputStyle, flex: 1, width: 'auto' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleJoinRoom()}
                    style={{ padding: '6px 11px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' }}
                  >
                    Vào mã
                  </button>
                </div>

                <div style={{ fontSize: 11, color: '#bbf7d0', fontWeight: 700, marginBottom: 4 }}>
                  Danh sách phòng đang mở ({rooms.length}):
                </div>
                {rooms.length === 0 ? (
                  <div style={{ fontSize: 11.5, color: '#a7f3d0', fontStyle: 'italic' }}>Chưa có phòng nào — bấm Tạo Phòng Mới nhé!</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 140, overflowY: 'auto' }}>
                    {rooms.map((r) => (
                      <div key={r.roomCode} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#052e16', padding: '6px 8px', borderRadius: 8, fontSize: 11 }}>
                        <div>
                          <strong style={{ color: '#fde047' }}>[{r.roomCode}]</strong> {r.roomName} · <span>{r.players.length}/4 người</span> · <span>{formatVND(r.betAmount)}</span>
                        </div>
                        <button
                          type="button"
                          disabled={r.players.length >= 4}
                          onClick={() => handleJoinRoom(r.roomCode)}
                          style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: '#facc15', color: '#422006', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}
                        >
                          {r.players.length >= 4 ? 'Đầy' : 'Vào'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {roomError && <div style={{ color: '#fca5a5', fontSize: 11.5, fontWeight: 700, marginTop: 6 }}>{roomError}</div>}
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#fef08a' }}>
                    Phòng <span style={{ textDecoration: 'underline' }}>{currentRoom.roomCode}</span> ({currentRoom.players.length}/4 người · {formatVND(currentRoom.betAmount)})
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveRoom}
                    style={{ padding: '4px 8px', borderRadius: 7, border: 'none', background: '#dc2626', color: '#fff', fontSize: 10.5, fontWeight: 800, cursor: 'pointer' }}
                  >
                    Rời phòng
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
                  {currentRoom.players.map((pl, idx) => {
                    const isSelf = pl.username === myCleanUser;
                    const hand = pl.cards || [];
                    return (
                      <div key={`${pl.username}_${idx}`} style={{ background: '#052e16', border: isSelf ? '2px solid #facc15' : '1px solid #10b981', borderRadius: 9, padding: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 800, marginBottom: 4 }}>
                          <span style={{ color: isSelf ? '#fde047' : '#ecfdf5' }}>
                            #{idx + 1} {pl.shopName} {isSelf ? '(Bạn)' : ''}
                          </span>
                          <span style={{ color: '#a7f3d0' }}>{pl.scoreText || ''}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 4, minHeight: 54, alignItems: 'center' }}>
                          {hand.length === 0 ? (
                            <span style={{ fontSize: 10, color: '#6ee7b7' }}>Chờ chia bài...</span>
                          ) : isSelf ? (
                            hand.map((c, cIdx) => {
                              const isRev = myRoomHandRevealed.includes(cIdx);
                              return (
                                <CardView
                                  key={cIdx}
                                  card={c}
                                  hidden={!isRev}
                                  badge={!isRev ? 'Nặn' : ''}
                                  onClick={!isRev ? () => setSqueezingCard({ source: 'room4', index: cIdx, card: c }) : null}
                                />
                              );
                            })
                          ) : (
                            hand.map((_, cIdx) => <CardView key={cIdx} card={_} hidden />)
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleDealRoomCards}
                  style={{ width: '100%', padding: '9px', borderRadius: 9, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}
                >
                  🃏 Chia Bài Cho Cả Bàn ({currentRoom.players.length}/4)
                </button>
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: 8, padding: '8px 11px', borderRadius: 8, background: '#052e16', border: '1px solid #166534', color: '#fef08a', fontSize: 12 }}>
          {resultMsg}
        </div>
      </div>

      {squeezingCard && (
        <CardSqueezeOverlay
          card={squeezingCard.card}
          onPeelComplete={squeezingCard.source === 'room4' ? handleRoomCardPeelDone : handleCardPeelDone}
          onClose={() => setSqueezingCard(null)}
        />
      )}
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 480, maxHeight: '92vh', overflowY: 'auto', background: '#064e3b', border: '3px solid #facc15', borderRadius: 16, padding: 14, color: '#fff', boxShadow: '0 20px 50px rgba(0,0,0,0.45)' };
const tableFelt = { background: '#065f46', border: '2px solid #10b981', borderRadius: 12, padding: 10 };
const plateCircleStyle = { position: 'relative', width: 164, height: 164, borderRadius: '50%', background: 'radial-gradient(circle, #f8fafc 0%, #cbd5e1 85%, #94a3b8 100%)', border: '4px solid #475569', boxShadow: 'inset 0 4px 10px rgba(15,23,42,0.22)' };
const cardStyle = { width: 46, height: 64, borderRadius: 8, background: '#fff', border: '2px solid #cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '4px 6px', boxShadow: '0 3px 6px rgba(0,0,0,0.25)' };
const numInputStyle = { width: 104, padding: '5px 8px', borderRadius: 7, border: '1.5px solid #34d399', background: '#064e3b', color: '#fef08a', fontWeight: 800, fontSize: 12.5, outline: 'none' };
const squeezeBackdrop = { position: 'fixed', inset: 0, background: 'rgba(2, 6, 23, 0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 75 };
const squeezeCardBox = { width: '100%', maxWidth: 320, background: '#064e3b', border: '2.5px solid #facc15', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', boxShadow: '0 24px 60px rgba(0,0,0,0.6)' };
