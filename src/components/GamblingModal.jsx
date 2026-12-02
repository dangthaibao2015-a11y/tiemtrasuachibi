import React, { useState } from 'react';
import { formatVND } from '../data/gameConfig';
import { sound } from '../utils/sound';

const SUITS = ['♠', '♣', '♦', '♥'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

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

// --- LOGIC BÀI CÀO (3 LÁ) ---
function evalBaiCao(cards) {
  const isBaTay = cards.every((c) => ['J', 'Q', 'K'].includes(c.rank));
  if (isBaTay) return { score: 10, label: 'BA TÂY (Thắng lớn!)' };
  const total = cards.reduce((acc, c) => {
    if (c.rank === 'A') return acc + 1;
    if (['10', 'J', 'Q', 'K'].includes(c.rank)) return acc + 10;
    return acc + Number(c.rank);
  }, 0);
  const nut = total % 10;
  return { score: nut, label: `${nut} nút` };
}

// --- LOGIC XÌ DÁCH VIỆT NAM ---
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
    if (c.rank === 'A') {
      aces += 1;
    } else if (['10', 'J', 'Q', 'K'].includes(c.rank)) {
      total += 10;
    } else {
      total += Number(c.rank);
    }
  }

  // Tính giá trị A linh hoạt (11, 10 hoặc 1) tối ưu nhất <= 21
  if (aces > 0) {
    let best = total + aces; // Tất cả A = 1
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

function CardView({ card, hidden = false }) {
  if (hidden) {
    return (
      <div style={{ ...cardStyle, background: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)', color: '#93c5fd' }}>
        ★
      </div>
    );
  }
  return (
    <div style={{ ...cardStyle, color: card.isRed ? '#dc2626' : '#0f172a' }}>
      <div style={{ fontSize: 13, fontWeight: 800, alignSelf: 'flex-start' }}>{card.rank}</div>
      <div style={{ fontSize: 20, lineHeight: 1 }}>{card.suit}</div>
    </div>
  );
}

export default function GamblingModal({ money, onApplyResult, onClose }) {
  const [gameType, setGameType] = useState('baicao'); // 'baicao' | 'xidach'
  const [bet, setBet] = useState(50000);
  const [resultMsg, setResultMsg] = useState('Chọn mức cược rồi thử vận may cuối ngày (thua ráng chịu nha!).');

  // State Bài Cào
  const [bcPlayer, setBcPlayer] = useState([]);
  const [bcDealer, setBcDealer] = useState([]);

  // State Xì Dách
  const [xdDeck, setXdDeck] = useState([]);
  const [xdPlayer, setXdPlayer] = useState([]);
  const [xdDealer, setXdDealer] = useState([]);
  const [xdPhase, setXdPhase] = useState('idle'); // 'idle' | 'playing' | 'done'

  const effectiveBet = bet === 'ALL_IN' ? money : Math.min(bet, money);

  const playBaiCao = () => {
    if (money <= 0 || effectiveBet <= 0) {
      setResultMsg('Hết tiền rồi chủ quán ơi, không đặt cược được nữa!');
      return;
    }
    sound.playCard();
    const deck = createShuffledDeck();
    const pCards = deck.slice(0, 3);
    const dCards = deck.slice(3, 6);
    setBcPlayer(pCards);
    setBcDealer(dCards);

    const pEval = evalBaiCao(pCards);
    const dEval = evalBaiCao(dCards);

    if (pEval.score > dEval.score) {
      sound.playWin();
      const winAmount = pEval.score === 10 ? effectiveBet * 2 : effectiveBet;
      onApplyResult(winAmount);
      setResultMsg(`THẮNG LỚN! Bạn (${pEval.label}) ăn Nhà cái (${dEval.label}) -> +${formatVND(winAmount)}`);
    } else if (pEval.score < dEval.score) {
      sound.playFail();
      onApplyResult(-effectiveBet);
      setResultMsg(`THUA RỒI! Bạn (${pEval.label}) thua Nhà cái (${dEval.label}) -> -${formatVND(effectiveBet)}`);
    } else {
      setResultMsg(`HÒA KÈO! Cả hai cùng ${pEval.label} -> Bảo toàn tiền cược.`);
    }
  };

  const startXiDach = () => {
    if (money <= 0 || effectiveBet <= 0) {
      setResultMsg('Hết sạch tiền rồi, không vô sới được nữa!');
      return;
    }
    sound.playCard();
    const deck = createShuffledDeck();
    const pCards = [deck[0], deck[2]];
    const dCards = [deck[1], deck[3]];
    const rest = deck.slice(4);

    setXdDeck(rest);
    setXdPlayer(pCards);
    setXdDealer(dCards);

    const pEval = evalXiDach(pCards);
    const dEval = evalXiDach(dCards);

    // Xét thắng ngay Xì Bàng / Xì Dách
    if (pEval.rankTier >= 4 || dEval.rankTier >= 4) {
      setXdPhase('done');
      if (pEval.rankTier > dEval.rankTier) {
        sound.playWin();
        const winAmt = pEval.rankTier === 5 ? effectiveBet * 2 : effectiveBet;
        onApplyResult(winAmt);
        setResultMsg(`NỔ HŨ ${pEval.label}! Thắng ngay +${formatVND(winAmt)}`);
      } else if (pEval.rankTier < dEval.rankTier) {
        sound.playFail();
        onApplyResult(-effectiveBet);
        setResultMsg(`Nhà cái có ${dEval.label}! Bạn thua ngay -${formatVND(effectiveBet)}`);
      } else {
        setResultMsg(`Cả hai cùng ${pEval.label} -> Hòa!`);
      }
      return;
    }

    setXdPhase('playing');
    setResultMsg(`Đang có ${pEval.label}. Đủ 16 điểm mới được Dằn, hoặc bấm Rút thêm!`);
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
      setXdPhase('done');
      sound.playFail();
      onApplyResult(-effectiveBet);
      setResultMsg(`QUẮC RỒI (${pEval.total} điểm)! Mất trắng -${formatVND(effectiveBet)}`);
    } else if (nextPlayer.length === 5) {
      // Tự động dằn khi đạt Ngũ Linh
      standXiDach(nextPlayer, nextDeck);
    } else {
      setResultMsg(`Bạn vừa rút ${nextCard.rank}${nextCard.suit} -> Hiện có ${pEval.label}.`);
    }
  };

  const standXiDach = (overridePlayer = null, overrideDeck = null) => {
    const pCards = overridePlayer || xdPlayer;
    let deck = overrideDeck || xdDeck;
    const pEval = evalXiDach(pCards);

    if (pEval.total < 16 && pEval.rankTier === 2) {
      setResultMsg('Chưa đủ tuổi (phải >= 16 điểm mới được dằn bài nha)!');
      return;
    }

    let dCards = [...xdDealer];
    let dEval = evalXiDach(dCards);
    while (dEval.rankTier === 2 && dEval.total < 16 && dCards.length < 5) {
      dCards.push(deck[0]);
      deck = deck.slice(1);
      dEval = evalXiDach(dCards);
    }

    setXdDealer(dCards);
    setXdDeck(deck);
    setXdPhase('done');

    // So điểm
    let outcome = 0; // 1 win, -1 lose, 0 draw
    if (dEval.rankTier === 0) {
      outcome = 1;
    } else if (pEval.rankTier !== dEval.rankTier) {
      outcome = pEval.rankTier > dEval.rankTier ? 1 : -1;
    } else if (pEval.rankTier === 3) {
      // Cả hai cùng Ngũ Linh -> nhỏ hơn thắng (luật VN phổ biến) hoặc hòa
      outcome = pEval.total < dEval.total ? 1 : pEval.total > dEval.total ? -1 : 0;
    } else {
      outcome = pEval.total > dEval.total ? 1 : pEval.total < dEval.total ? -1 : 0;
    }

    if (outcome === 1) {
      sound.playWin();
      onApplyResult(effectiveBet);
      setResultMsg(`THẮNG! Bạn (${pEval.label}) vs Nhà cái (${dEval.label}) -> +${formatVND(effectiveBet)}`);
    } else if (outcome === -1) {
      sound.playFail();
      onApplyResult(-effectiveBet);
      setResultMsg(`THUA! Bạn (${pEval.label}) vs Nhà cái (${dEval.label}) -> -${formatVND(effectiveBet)}`);
    } else {
      setResultMsg(`HÒA! Bạn (${pEval.label}) vs Nhà cái (${dEval.label}).`);
    }
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 19, color: '#fef08a' }}>🃏 Sới Bài Cuối Ngày</h2>
            <div style={{ fontSize: 13, color: '#bbf7d0' }}>
              Quỹ hiện tại: <strong>{formatVND(money)}</strong>
            </div>
          </div>
          <button
            disabled={xdPhase === 'playing'}
            onClick={onClose}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid #86efac',
              background: '#14532d',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Rời sới ✕
          </button>
        </div>

        {/* Chọn trò chơi */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <button
            disabled={xdPhase === 'playing'}
            onClick={() => {
              setGameType('baicao');
              setResultMsg('Bài Cào 3 lá: Cao nút ăn ngay, Ba Tây (J/Q/K) ăn gấp đôi!');
            }}
            style={{
              flex: 1,
              padding: '9px',
              borderRadius: 9,
              border: 'none',
              fontWeight: 700,
              cursor: 'pointer',
              background: gameType === 'baicao' ? '#facc15' : '#14532d',
              color: gameType === 'baicao' ? '#422006' : '#dcfce7',
            }}
          >
            Bài Cào (3 Lá)
          </button>
          <button
            disabled={xdPhase === 'playing'}
            onClick={() => {
              setGameType('xidach');
              setXdPhase('idle');
              setResultMsg('Xì Dách VN: Đủ >= 16 điểm mới được Dằn. Xì Bàng / Xì Dách / Ngũ Linh ăn lớn!');
            }}
            style={{
              flex: 1,
              padding: '9px',
              borderRadius: 9,
              border: 'none',
              fontWeight: 700,
              cursor: 'pointer',
              background: gameType === 'xidach' ? '#facc15' : '#14532d',
              color: gameType === 'xidach' ? '#422006' : '#dcfce7',
            }}
          >
            Xì Dách (Blackjack VN)
          </button>
        </div>

        {/* Chọn mức cược */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
          {[50000, 100000, 200000, 'ALL_IN'].map((amt) => (
            <button
              key={amt}
              disabled={xdPhase === 'playing'}
              onClick={() => setBet(amt)}
              style={{
                flex: 1,
                minWidth: 76,
                padding: '7px 8px',
                borderRadius: 8,
                border: bet === amt ? '2px solid #fde047' : '1px solid #166534',
                background: bet === amt ? '#ca8a04' : '#052e16',
                color: '#fff',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {amt === 'ALL_IN' ? 'ALL-IN 🔥' : formatVND(amt)}
            </button>
          ))}
        </div>

        {/* Khu vực bàn bài */}
        {gameType === 'baicao' ? (
          <div style={tableFelt}>
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 12, color: '#bbf7d0', marginBottom: 4 }}>
                Nhà cái {bcDealer.length > 0 ? `(${evalBaiCao(bcDealer).label})` : ''}
              </div>
              <div style={{ display: 'flex', gap: 8, minHeight: 68 }}>
                {bcDealer.length > 0
                  ? bcDealer.map((c, i) => <CardView key={i} card={c} />)
                  : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#fef08a', marginBottom: 4 }}>
                Bài của bạn {bcPlayer.length > 0 ? `(${evalBaiCao(bcPlayer).label})` : ''}
              </div>
              <div style={{ display: 'flex', gap: 8, minHeight: 68 }}>
                {bcPlayer.length > 0
                  ? bcPlayer.map((c, i) => <CardView key={i} card={c} />)
                  : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>

            <button
              disabled={money <= 0}
              onClick={playBaiCao}
              style={{
                width: '100%',
                padding: '11px',
                borderRadius: 10,
                border: 'none',
                background: '#ef4444',
                color: '#fff',
                fontWeight: 800,
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              Chia 3 lá Bài Cào ({formatVND(effectiveBet)})
            </button>
          </div>
        ) : (
          <div style={tableFelt}>
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 12, color: '#bbf7d0', marginBottom: 4 }}>
                Nhà cái {xdPhase === 'done' && xdDealer.length > 0 ? `(${evalXiDach(xdDealer).label})` : ''}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 68 }}>
                {xdDealer.length > 0
                  ? xdDealer.map((c, i) => <CardView key={i} card={c} hidden={xdPhase === 'playing' && i > 0} />)
                  : [0, 1].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#fef08a', marginBottom: 4 }}>
                Bài của bạn {xdPlayer.length > 0 ? `(${evalXiDach(xdPlayer).label})` : ''}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 68 }}>
                {xdPlayer.length > 0
                  ? xdPlayer.map((c, i) => <CardView key={i} card={c} />)
                  : [0, 1].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>

            {xdPhase !== 'playing' ? (
              <button
                disabled={money <= 0}
                onClick={startXiDach}
                style={{
                  width: '100%',
                  padding: '11px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#ef4444',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                Vào ván Xì Dách ({formatVND(effectiveBet)})
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={hitXiDach}
                  style={{
                    flex: 1,
                    padding: '11px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#2563eb',
                    color: '#fff',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Rút thêm lá
                </button>
                <button
                  onClick={() => standXiDach()}
                  style={{
                    flex: 1,
                    padding: '11px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#eab308',
                    color: '#422006',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Dằn bài (So điểm)
                </button>
              </div>
            )}
          </div>
        )}

        <div
          style={{
            marginTop: 12,
            padding: '10px 12px',
            borderRadius: 8,
            background: '#052e16',
            border: '1px solid #166534',
            color: '#fef08a',
            fontSize: 13,
            lineHeight: 1.45,
          }}
        >
          {resultMsg}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15, 23, 42, 0.72)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 14,
  zIndex: 60,
};

const modalStyle = {
  width: '100%',
  maxWidth: 480,
  background: '#064e3b',
  border: '3px solid #facc15',
  borderRadius: 16,
  padding: 18,
  color: '#fff',
  boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
};

const tableFelt = {
  background: '#065f46',
  border: '2px solid #10b981',
  borderRadius: 12,
  padding: 12,
};

const cardStyle = {
  width: 50,
  height: 68,
  borderRadius: 8,
  background: '#fff',
  border: '2px solid #cbd5e1',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '4px 6px',
  boxShadow: '0 3px 6px rgba(0,0,0,0.25)',
};
