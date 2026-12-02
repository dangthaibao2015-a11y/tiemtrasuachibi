import React, { useState } from 'react';
import { GAME_CONSTANTS, formatVND } from '../data/gameConfig';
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
  if (isBaTay) return { score: 10, label: 'BA TÂY (Thắng lớn!)' };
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

export default function GamblingModal({ money, onApplyResult, onClose }) {
  const [gameType, setGameType] = useState('taixiu'); // 'taixiu' | 'baucua' | 'baicao' | 'xidach'
  const [bet, setBet] = useState(50000);
  const [resultMsg, setResultMsg] = useState('Chọn trò chơi và mức cược để thử vận may cuối ngày!');

  // Tài Xỉu state
  const [txPick, setTxPick] = useState('tai'); // 'tai' | 'xiu'
  const [txDice, setTxDice] = useState([3, 4, 5]);

  // Bầu Cua state
  const [pickedMascot, setPickedMascot] = useState('bau');
  const [dice, setDice] = useState([BAU_CUA_ITEMS[0], BAU_CUA_ITEMS[1], BAU_CUA_ITEMS[2]]);

  // Bài Cào state
  const [bcPlayer, setBcPlayer] = useState([]);
  const [bcDealer, setBcDealer] = useState([]);

  // Xì Dách state
  const [xdDeck, setXdDeck] = useState([]);
  const [xdPlayer, setXdPlayer] = useState([]);
  const [xdDealer, setXdDealer] = useState([]);
  const [xdPhase, setXdPhase] = useState('idle');

  // Luôn chừa lại tối thiểu 100.000đ vốn để mở quán tiếp
  const reserve = GAME_CONSTANTS.MIN_RESERVE_MONEY || 100000;
  const maxBettable = Math.max(0, money - reserve);
  const effectiveBet = bet === 'ALL_IN' ? maxBettable : Math.min(bet, maxBettable);
  const canBet = maxBettable > 0 && effectiveBet > 0;

  const playTaiXiu = () => {
    if (!canBet) {
      setResultMsg(`Cần giữ lại ít nhất ${formatVND(reserve)} vốn để mai mở quán tiếp!`);
      return;
    }
    sound.playDice();
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const d3 = Math.floor(Math.random() * 6) + 1;
    setTxDice([d1, d2, d3]);

    const total = d1 + d2 + d3;
    const isBao = d1 === d2 && d2 === d3;

    if (isBao) {
      sound.playFail();
      onApplyResult(-effectiveBet);
      setResultMsg(`BÃO ${d1}-${d2}-${d3} (Tổng ${total})! Nhà cái hốt trọn -> Mất -${formatVND(effectiveBet)}`);
      return;
    }

    const resultSide = total >= 11 ? 'tai' : 'xiu';
    const sideLabel = resultSide === 'tai' ? 'TÀI' : 'XỈU';
    if (txPick === resultSide) {
      sound.playWin();
      onApplyResult(effectiveBet);
      setResultMsg(`NỔ ${sideLabel} (${total} điểm)! Bạn thắng +${formatVND(effectiveBet)}`);
    } else {
      sound.playFail();
      onApplyResult(-effectiveBet);
      setResultMsg(`RA ${sideLabel} (${total} điểm)! Bạn thua -${formatVND(effectiveBet)}`);
    }
  };

  const playBauCua = () => {
    if (!canBet) {
      setResultMsg(`Cần giữ lại ít nhất ${formatVND(reserve)} vốn để mai mở quán tiếp!`);
      return;
    }
    sound.playDice();
    const rolled = [
      BAU_CUA_ITEMS[Math.floor(Math.random() * 6)],
      BAU_CUA_ITEMS[Math.floor(Math.random() * 6)],
      BAU_CUA_ITEMS[Math.floor(Math.random() * 6)],
    ];
    setDice(rolled);

    const matches = rolled.filter((d) => d.id === pickedMascot).length;
    const pickedObj = BAU_CUA_ITEMS.find((x) => x.id === pickedMascot);
    if (matches > 0) {
      sound.playWin();
      const winAmt = effectiveBet * matches;
      onApplyResult(winAmt);
      setResultMsg(`TRÚNG ${matches} CON ${pickedObj.name.toUpperCase()} ${pickedObj.icon}! Ăn +${formatVND(winAmt)}`);
    } else {
      sound.playFail();
      onApplyResult(-effectiveBet);
      setResultMsg(`TRẬT RỒI! Không có ${pickedObj.name} nào -> Mất -${formatVND(effectiveBet)}`);
    }
  };

  const playBaiCao = () => {
    if (!canBet) {
      setResultMsg(`Cần giữ lại ít nhất ${formatVND(reserve)} vốn để mai mở quán tiếp!`);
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
      setResultMsg(`THẮNG! Bạn (${pEval.label}) ăn Nhà cái (${dEval.label}) -> +${formatVND(winAmount)}`);
    } else if (pEval.score < dEval.score) {
      sound.playFail();
      onApplyResult(-effectiveBet);
      setResultMsg(`THUA! Bạn (${pEval.label}) thua Nhà cái (${dEval.label}) -> -${formatVND(effectiveBet)}`);
    } else {
      setResultMsg(`HÒA! Cả hai cùng ${pEval.label}.`);
    }
  };

  const startXiDach = () => {
    if (!canBet) {
      setResultMsg(`Cần giữ lại ít nhất ${formatVND(reserve)} vốn để mai mở quán tiếp!`);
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
        setResultMsg(`Nhà cái có ${dEval.label}! Thua ngay -${formatVND(effectiveBet)}`);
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
      setResultMsg(`QUẮC RỒI (${pEval.total} điểm)! Mất -${formatVND(effectiveBet)}`);
    } else if (nextPlayer.length === 5) {
      standXiDach(nextPlayer, nextDeck);
    } else {
      setResultMsg(`Vừa rút ${nextCard.rank}${nextCard.suit} -> Hiện có ${pEval.label}.`);
    }
  };

  const standXiDach = (overridePlayer = null, overrideDeck = null) => {
    const pCards = overridePlayer || xdPlayer;
    let deck = overrideDeck || xdDeck;
    const pEval = evalXiDach(pCards);

    if (pEval.total < 16 && pEval.rankTier === 2) {
      setResultMsg('Chưa đủ tuổi (>= 16 điểm mới được dằn bài nha)!');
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

    let outcome = 0;
    if (dEval.rankTier === 0) outcome = 1;
    else if (pEval.rankTier !== dEval.rankTier) outcome = pEval.rankTier > dEval.rankTier ? 1 : -1;
    else if (pEval.rankTier === 3) outcome = pEval.total < dEval.total ? 1 : pEval.total > dEval.total ? -1 : 0;
    else outcome = pEval.total > dEval.total ? 1 : pEval.total < dEval.total ? -1 : 0;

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#fef08a' }}>🎲 Sới Đỏ Đen Cuối Ngày</h2>
            <div style={{ fontSize: 12.5, color: '#bbf7d0' }}>
              Quỹ: <strong>{formatVND(money)}</strong> · Được cược tối đa: <strong style={{ color: '#fde047' }}>{formatVND(maxBettable)}</strong>
            </div>
          </div>
          <button disabled={xdPhase === 'playing'} onClick={onClose} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #86efac', background: '#14532d', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
            Rời sới ✕
          </button>
        </div>

        <div style={{ fontSize: 11, color: '#a7f3d0', marginBottom: 8 }}>
          🛡️ Hệ thống luôn giữ lại ít nhất <strong>{formatVND(reserve)}</strong> tiền vốn để bạn mở quán tiếp!
        </div>

        {/* 4 Trò: Tài Xỉu / Bầu Cua / Bài Cào / Xì Dách */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 10 }}>
          {[
            { id: 'taixiu', label: '🎲 Tài Xỉu' },
            { id: 'baucua', label: '🦀 Bầu Cua' },
            { id: 'baicao', label: '🃏 Bài Cào' },
            { id: 'xidach', label: '♠️ Xì Dách' },
          ].map((g) => (
            <button
              key={g.id}
              disabled={xdPhase === 'playing'}
              onClick={() => {
                setGameType(g.id);
                if (g.id === 'xidach') setXdPhase('idle');
              }}
              style={{
                padding: '8px 2px',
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

        {/* Chọn mức cược */}
        <div style={{ display: 'flex', gap: 5, marginBottom: 10, flexWrap: 'wrap' }}>
          {[50000, 100000, 200000, 'ALL_IN'].map((amt) => (
            <button key={amt} disabled={xdPhase === 'playing'} onClick={() => setBet(amt)} style={{ flex: 1, minWidth: 68, padding: '7px 4px', borderRadius: 8, border: bet === amt ? '2px solid #fde047' : '1px solid #166534', background: bet === amt ? '#ca8a04' : '#052e16', color: '#fff', fontWeight: 700, fontSize: 11.5, cursor: 'pointer' }}>
              {amt === 'ALL_IN' ? 'ALL-IN 🔥' : formatVND(amt)}
            </button>
          ))}
        </div>

        {gameType === 'taixiu' && (
          <div style={tableFelt}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 8 }}>
              {txDice.map((val, i) => (
                <div key={i} style={{ width: 54, height: 54, borderRadius: 12, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38, color: val === 1 || val === 4 ? '#dc2626' : '#0f172a', boxShadow: '0 4px 10px rgba(0,0,0,0.3)' }}>
                  {DICE_FACES[val - 1]}
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center', fontSize: 12.5, fontWeight: 800, color: '#fef08a', marginBottom: 10 }}>
              Tổng: {txDice[0] + txDice[1] + txDice[2]} điểm ({txDice[0] === txDice[1] && txDice[1] === txDice[2] ? 'BÃO!' : txDice[0] + txDice[1] + txDice[2] >= 11 ? 'TÀI' : 'XỈU'})
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
              <button
                onClick={() => setTxPick('xiu')}
                style={{
                  padding: '12px 6px',
                  borderRadius: 11,
                  border: txPick === 'xiu' ? '2.5px solid #fde047' : '1px solid #10b981',
                  background: txPick === 'xiu' ? '#2563eb' : '#064e3b',
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: 15,
                  cursor: 'pointer',
                }}
              >
                XỈU (4 – 10)
              </button>
              <button
                onClick={() => setTxPick('tai')}
                style={{
                  padding: '12px 6px',
                  borderRadius: 11,
                  border: txPick === 'tai' ? '2.5px solid #fde047' : '1px solid #10b981',
                  background: txPick === 'tai' ? '#dc2626' : '#064e3b',
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: 15,
                  cursor: 'pointer',
                }}
              >
                TÀI (11 – 17)
              </button>
            </div>

            <button disabled={!canBet} onClick={playTaiXiu} style={{ width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 14, cursor: canBet ? 'pointer' : 'not-allowed' }}>
              🎲 Lắc Tài Xỉu ({formatVND(effectiveBet)})
            </button>
          </div>
        )}

        {gameType === 'baucua' && (
          <div style={tableFelt}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 10 }}>
              {dice.map((d, i) => (
                <div key={i} style={{ width: 54, height: 54, borderRadius: 12, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.3)' }}>
                  <span style={{ fontSize: 26, lineHeight: 1 }}>{d.icon}</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#0f172a' }}>{d.name}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 10 }}>
              {BAU_CUA_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setPickedMascot(item.id)}
                  style={{ padding: '7px 4px', borderRadius: 10, border: pickedMascot === item.id ? '2.5px solid #fde047' : '1px solid #10b981', background: pickedMascot === item.id ? '#ca8a04' : '#064e3b', color: '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                >
                  <span style={{ fontSize: 22 }}>{item.icon}</span>
                  <span style={{ fontSize: 11, fontWeight: 800 }}>{item.name}</span>
                </button>
              ))}
            </div>
            <button disabled={!canBet} onClick={playBauCua} style={{ width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 14, cursor: canBet ? 'pointer' : 'not-allowed' }}>
              🎲 Xóc Bầu Cua ({formatVND(effectiveBet)})
            </button>
          </div>
        )}

        {gameType === 'baicao' && (
          <div style={tableFelt}>
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 12, color: '#bbf7d0', marginBottom: 4 }}>Nhà cái {bcDealer.length > 0 ? `(${evalBaiCao(bcDealer).label})` : ''}</div>
              <div style={{ display: 'flex', gap: 8, minHeight: 68 }}>
                {bcDealer.length > 0 ? bcDealer.map((c, i) => <CardView key={i} card={c} />) : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#fef08a', marginBottom: 4 }}>Bài của bạn {bcPlayer.length > 0 ? `(${evalBaiCao(bcPlayer).label})` : ''}</div>
              <div style={{ display: 'flex', gap: 8, minHeight: 68 }}>
                {bcPlayer.length > 0 ? bcPlayer.map((c, i) => <CardView key={i} card={c} />) : [0, 1, 2].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>
            <button disabled={!canBet} onClick={playBaiCao} style={{ width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 14, cursor: canBet ? 'pointer' : 'not-allowed' }}>
              Chia 3 lá Bài Cào ({formatVND(effectiveBet)})
            </button>
          </div>
        )}

        {gameType === 'xidach' && (
          <div style={tableFelt}>
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 12, color: '#bbf7d0', marginBottom: 4 }}>Nhà cái {xdPhase === 'done' && xdDealer.length > 0 ? `(${evalXiDach(xdDealer).label})` : ''}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 68 }}>
                {xdDealer.length > 0 ? xdDealer.map((c, i) => <CardView key={i} card={c} hidden={xdPhase === 'playing' && i > 0} />) : [0, 1].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#fef08a', marginBottom: 4 }}>Bài của bạn {xdPlayer.length > 0 ? `(${evalXiDach(xdPlayer).label})` : ''}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 68 }}>
                {xdPlayer.length > 0 ? xdPlayer.map((c, i) => <CardView key={i} card={c} />) : [0, 1].map((i) => <CardView key={i} hidden />)}
              </div>
            </div>
            {xdPhase !== 'playing' ? (
              <button disabled={!canBet} onClick={startXiDach} style={{ width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: 14, cursor: canBet ? 'pointer' : 'not-allowed' }}>
                Vào ván Xì Dách ({formatVND(effectiveBet)})
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={hitXiDach} style={{ flex: 1, padding: 11, borderRadius: 10, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>Rút thêm lá</button>
                <button onClick={() => standXiDach()} style={{ flex: 1, padding: 11, borderRadius: 10, border: 'none', background: '#eab308', color: '#422006', fontWeight: 800, cursor: 'pointer' }}>Dằn bài</button>
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: 10, padding: '9px 11px', borderRadius: 8, background: '#052e16', border: '1px solid #166534', color: '#fef08a', fontSize: 12.5 }}>
          {resultMsg}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 460, maxHeight: '92vh', overflowY: 'auto', background: '#064e3b', border: '3px solid #facc15', borderRadius: 16, padding: 15, color: '#fff', boxShadow: '0 20px 50px rgba(0,0,0,0.45)' };
const tableFelt = { background: '#065f46', border: '2px solid #10b981', borderRadius: 12, padding: 11 };
const cardStyle = { width: 48, height: 66, borderRadius: 8, background: '#fff', border: '2px solid #cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '4px 6px', boxShadow: '0 3px 6px rgba(0,0,0,0.25)' };
