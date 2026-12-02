import React, { useCallback, useEffect, useRef, useState } from 'react';
import ChibiCustomer from './components/ChibiCustomer';
import DaySummaryModal from './components/DaySummaryModal';
import GamblingModal from './components/GamblingModal';
import MilkTeaCup from './components/MilkTeaCup';
import ShopModal from './components/ShopModal';
import {
  CUSTOMER_ARCHETYPES,
  EXPENSIVE_QUOTES,
  FLAVORS,
  GAME_CONSTANTS,
  ICE_LEVELS,
  RANDOM_EOD_EVENTS,
  SAVE_KEY,
  TOPPINGS,
  createInitialGameState,
  formatVND,
  getPriceEvaluation,
} from './data/gameConfig';
import { sound } from './utils/sound';

const EMPTY_SUMMARY = {
  cupsSold: 0,
  revenue: 0,
  tips: 0,
  ingredientCost: 0,
  scamLoss: 0,
  penalties: 0,
  gamblingNet: 0,
};

function loadSavedState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw);
    return { ...createInitialGameState(), ...parsed };
  } catch {
    return createInitialGameState();
  }
}

export default function App() {
  const [game, setGame] = useState(loadSavedState);
  const [phase, setPhase] = useState('prep'); // 'prep' | 'playing' | 'summary' | 'victory' | 'bankrupt'
  const [showShop, setShowShop] = useState(false);
  const [showGambling, setShowGambling] = useState(false);
  const [muted, setMuted] = useState(false);

  // State trong ca bán
  const [timeLeft, setTimeLeft] = useState(GAME_CONSTANTS.SHIFT_DURATION_SEC);
  const [customer, setCustomer] = useState(null);
  const [customerMood, setCustomerMood] = useState('happy');
  const [statusBanner, setStatusBanner] = useState('Sẵn sàng mở quán! Hãy kiểm tra kho topping và set giá bán.');
  const [daySummary, setDaySummary] = useState(EMPTY_SUMMARY);
  const [eodEvent, setEodEvent] = useState(null);

  // State ly đang pha
  const [cupFlavor, setCupFlavor] = useState('classic');
  const [pourLevel, setPourLevel] = useState(0);
  const [isPouring, setIsPouring] = useState(false);
  const [cupIce, setCupIce] = useState(0);
  const [cupToppings, setCupToppings] = useState([]);

  // State thanh toán chuyển khoản giả
  const [checkingBank, setCheckingBank] = useState(false);
  const [bankVerified, setBankVerified] = useState(false); // true khi đã check xong

  // State QTE Trật tự đô thị
  const [urbanAlert, setUrbanAlert] = useState(0); // đếm ngược 3 -> 0
  const urbanTriggeredRef = useRef(false);

  const pourRafRef = useRef(null);
  const pourLastTsRef = useRef(null);
  const pourTickCounterRef = useRef(0);

  // Lưu tiến trình tự động
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    } catch {
      // ignore storage quota errors
    }
  }, [game]);

  const resetCup = useCallback(() => {
    setPourLevel(0);
    setCupIce(0);
    setCupToppings([]);
    setIsPouring(false);
    setCheckingBank(false);
    setBankVerified(false);
  }, []);

  // Sinh khách mới dựa trên giá bán, bảng hiệu và xu hướng
  const spawnCustomer = useCallback(() => {
    const priceInfo = getPriceEvaluation(game.price);
    const walkAwayRate =
      priceInfo.walkAwayChance + (game.hasSign ? 0 : 0.18) + (game.trendingBuff < 0 ? 0.15 : 0);

    // Chọn archetype phù hợp giá
    let pool = CUSTOMER_ARCHETYPES;
    if (game.price < 30000) {
      pool = [CUSTOMER_ARCHETYPES[0], CUSTOMER_ARCHETYPES[0], CUSTOMER_ARCHETYPES[2], CUSTOMER_ARCHETYPES[1], CUSTOMER_ARCHETYPES[4]];
    } else if (game.price >= 50000) {
      pool = [CUSTOMER_ARCHETYPES[3], CUSTOMER_ARCHETYPES[1], CUSTOMER_ARCHETYPES[4]];
    }
    const archetype = pool[Math.floor(Math.random() * pool.length)];

    // Nếu giá quá cao so với khả năng khách -> hiện khách chê mắc rồi bỏ đi
    if (game.price >= 50000 && !archetype.isReviewer && Math.random() < walkAwayRate) {
      const complain = EXPENSIVE_QUOTES[Math.floor(Math.random() * EXPENSIVE_QUOTES.length)];
      setCustomer({
        archetype,
        walkedAway: true,
        quote: complain,
        patienceLeft: 3,
        maxPatience: 3,
      });
      setCustomerMood('expensive');
      setStatusBanner(`${archetype.name} chê giá ${formatVND(game.price)} mắc quá nên quay xe bỏ đi!`);
      return;
    }

    // Chọn hương vị đã mở khóa
    const availableFlavors = Object.keys(game.unlockedFlavors).filter((k) => game.unlockedFlavors[k]);
    const wantFlavor = availableFlavors[Math.floor(Math.random() * availableFlavors.length)];

    // Chọn 1–2 topping đã mở khóa
    const availableToppings = TOPPINGS.filter((t) => game.unlockedToppings[t.id]);
    const wantToppings = [];
    const count = Math.min(availableToppings.length, Math.random() < 0.45 ? 2 : 1);
    const shuffledTops = [...availableToppings].sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      wantToppings.push(shuffledTops[i].id);
    }

    const wantIce = ICE_LEVELS[Math.floor(Math.random() * ICE_LEVELS.length)].level;

    // Tỷ lệ thanh toán chuyển khoản & bill giả
    const isTransfer = archetype.highTransferRisk ? Math.random() < 0.75 : Math.random() < 0.25;
    const isFakeTransfer = isTransfer && (archetype.highTransferRisk ? Math.random() < 0.65 : Math.random() < 0.35);

    setCupFlavor(wantFlavor);
    resetCup();
    setCustomerMood('happy');
    setCustomer({
      archetype,
      walkedAway: false,
      quote: archetype.quotes[Math.floor(Math.random() * archetype.quotes.length)],
      wantFlavor,
      wantIce,
      wantToppings,
      isTransfer,
      isFakeTransfer,
      patienceLeft: archetype.patience,
      maxPatience: archetype.patience,
    });
  }, [game.hasSign, game.price, game.trendingBuff, game.unlockedFlavors, game.unlockedToppings, resetCup]);

  // Bắt đầu ca bán
  const startShift = () => {
    sound.init();
    setPhase('playing');
    setTimeLeft(GAME_CONSTANTS.SHIFT_DURATION_SEC);
    setDaySummary(EMPTY_SUMMARY);
    setEodEvent(null);
    setCustomer(null);
    setUrbanAlert(0);
    urbanTriggeredRef.current = false;
    resetCup();
    setStatusBanner(`Ngày ${game.day} mở bán! Giá menu: ${formatVND(game.price)}/ly.`);
  };

  // Kết thúc ca bán -> Kích hoạt biến cố cuối ngày
  const finishShift = useCallback(() => {
    setIsPouring(false);
    setCustomer(null);
    setUrbanAlert(0);

    // 65% tỷ lệ gặp biến cố bất ngờ cuối ngày
    let pickedEvent = null;
    if (Math.random() < 0.65) {
      pickedEvent = RANDOM_EOD_EVENTS[Math.floor(Math.random() * RANDOM_EOD_EVENTS.length)];
      setEodEvent(pickedEvent);
      setGame((prev) => ({
        ...prev,
        money: prev.money + pickedEvent.moneyDelta,
        hasSign: pickedEvent.loseSign ? false : prev.hasSign,
      }));
      setDaySummary((prev) => ({
        ...prev,
        scamLoss: prev.scamLoss + (pickedEvent.type === 'scam' ? Math.abs(pickedEvent.moneyDelta) : 0),
        penalties: prev.penalties + (pickedEvent.type === 'penalty' ? Math.abs(pickedEvent.moneyDelta) : 0),
      }));
      if (pickedEvent.moneyDelta < 0) sound.playFail();
      else sound.playWin();
    } else {
      setEodEvent(null);
    }

    setPhase('summary');
  }, []);

  // Đồng hồ đếm ngược ca bán + độ kiên nhẫn khách + QTE đô thị
  useEffect(() => {
    if (phase !== 'playing') return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finishShift();
          return 0;
        }
        return prev - 1;
      });

      // Ngẫu nhiên kích hoạt QTE Trật tự đô thị (1 lần/ca)
      if (!urbanTriggeredRef.current && game.hasSign && Math.random() < 0.045) {
        urbanTriggeredRef.current = true;
        setUrbanAlert(3);
        sound.playSiren();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [finishShift, game.hasSign, phase]);

  // Đếm ngược QTE Trật tự đô thị
  useEffect(() => {
    if (phase !== 'playing' || urbanAlert <= 0) return;

    const t = setTimeout(() => {
      if (urbanAlert === 1) {
        // Quá giờ -> bị thu bảng hiệu + phạt tiền
        setUrbanAlert(0);
        sound.playFail();
        setGame((prev) => ({
          ...prev,
          hasSign: false,
          money: prev.money - GAME_CONSTANTS.URBAN_FINE,
        }));
        setDaySummary((prev) => ({
          ...prev,
          penalties: prev.penalties + GAME_CONSTANTS.URBAN_FINE,
        }));
        setStatusBanner(
          `TOANG! Chậm tay nên bị Trật tự đô thị thu bảng hiệu và phạt ${formatVND(GAME_CONSTANTS.URBAN_FINE)}!`
        );
      } else {
        setUrbanAlert((a) => a - 1);
      }
    }, 1000);

    return () => clearTimeout(t);
  }, [phase, urbanAlert]);

  // Spawn khách tự động khi quầy trống
  useEffect(() => {
    if (phase !== 'playing' || customer) return;
    const priceInfo = getPriceEvaluation(game.price);
    let delay = priceInfo.spawnMs;
    if (!game.hasSign) delay *= 1.35;
    if (game.trendingBuff > 0) delay *= 0.68;
    if (game.trendingBuff < 0) delay *= 1.3;

    const t = setTimeout(() => {
      spawnCustomer();
    }, Math.max(900, delay * 0.45));

    return () => clearTimeout(t);
  }, [customer, game.hasSign, game.price, game.trendingBuff, phase, spawnCustomer]);

  // Đếm ngược độ kiên nhẫn của khách hiện tại
  useEffect(() => {
    if (phase !== 'playing' || !customer) return;

    const t = setInterval(() => {
      setCustomer((prev) => {
        if (!prev) return null;
        const nextP = prev.patienceLeft - 1;
        if (nextP <= 0) {
          if (!prev.walkedAway) {
            sound.playFail();
            setStatusBanner(`${prev.archetype.name} chờ lâu quá nên cáu gắt bỏ đi mất rồi!`);
          }
          return null;
        }
        if (!prev.walkedAway && nextP <= prev.maxPatience * 0.35) {
          setCustomerMood('angry');
        } else if (!prev.walkedAway && nextP <= prev.maxPatience * 0.65) {
          setCustomerMood('waiting');
        }
        return { ...prev, patienceLeft: nextP };
      });
    }, 1000);

    return () => clearInterval(t);
  }, [customer, phase]);

  // Vòng lặp nhấn ĐÈ rót trà sữa mượt bằng requestAnimationFrame
  useEffect(() => {
    if (!isPouring || phase !== 'playing') {
      if (pourRafRef.current) cancelAnimationFrame(pourRafRef.current);
      pourLastTsRef.current = null;
      return;
    }

    const speedPerSec = game.upgrades.smooth_tap ? 34 : 52;
    const step = (ts) => {
      if (!pourLastTsRef.current) pourLastTsRef.current = ts;
      const dt = (ts - pourLastTsRef.current) / 1000;
      pourLastTsRef.current = ts;

      setPourLevel((prev) => {
        const next = Math.min(100, prev + speedPerSec * dt);
        pourTickCounterRef.current += 1;
        if (pourTickCounterRef.current % 6 === 0) {
          sound.playPourTick(next);
        }
        return next;
      });
      pourRafRef.current = requestAnimationFrame(step);
    };

    pourRafRef.current = requestAnimationFrame(step);
    return () => {
      if (pourRafRef.current) cancelAnimationFrame(pourRafRef.current);
    };
  }, [game.upgrades.smooth_tap, isPouring, phase]);

  // Thao tác thêm đá
  const handleAddIce = () => {
    sound.playIce();
    setCupIce((prev) => (prev >= 3 ? 0 : prev + 1));
  };

  // Thao tác thả topping (trừ kho)
  const handleAddTopping = (topping) => {
    if (cupToppings.includes(topping.id)) return;
    const currentStock = game.stock[topping.id] || 0;
    if (currentStock <= 0) {
      sound.playFail();
      setStatusBanner(`Hết ${topping.name}! Bấm "Nhập gấp" ngay bên dưới hoặc giao thiếu món.`);
      return;
    }
    sound.playTopping();
    setCupToppings((prev) => [...prev, topping.id]);
    setGame((prev) => ({
      ...prev,
      stock: { ...prev.stock, [topping.id]: Math.max(0, (prev.stock[topping.id] || 0) - 1) },
    }));
  };

  // Nhập gấp hỏa tốc trong ca (giá x1.5)
  const handleUrgentRestock = (topping) => {
    if (game.money < topping.urgentPrice) {
      sound.playFail();
      setStatusBanner(`Không đủ ${formatVND(topping.urgentPrice)} để ship hỏa tốc ${topping.name}!`);
      return;
    }
    sound.playTingTing();
    setGame((prev) => ({
      ...prev,
      money: prev.money - topping.urgentPrice,
      stock: { ...prev.stock, [topping.id]: (prev.stock[topping.id] || 0) + topping.packQty },
    }));
    setDaySummary((prev) => ({
      ...prev,
      ingredientCost: prev.ingredientCost + topping.urgentPrice,
    }));
    setStatusBanner(`Đã nhập hỏa tốc +${topping.packQty} phần ${topping.name} (-${formatVND(topping.urgentPrice)})!`);
  };

  // Kiểm tra app ngân hàng chống bill giả
  const handleCheckBank = () => {
    if (!customer || checkingBank || bankVerified) return;
    setCheckingBank(true);
    setStatusBanner('Đang mở app ngân hàng kiểm tra tiền về...');
    setTimeout(() => {
      setCheckingBank(false);
      setBankVerified(true);
      if (customer.isFakeTransfer) {
        sound.playFail();
        setCustomerMood('shocked');
        setStatusBanner('PHÁT HIỆN BILL CHUYỂN KHOẢN GIẢ! Bấm "Đuổi khách lừa đảo" ngay!');
      } else {
        sound.playTingTing();
        setStatusBanner('Tiền đã ting-ting về tài khoản thật! Giao ly cho khách thôi!');
      }
    }, 1500);
  };

  // Đuổi khách dùng bill giả
  const handleKickScammer = () => {
    sound.playWin();
    setStatusBanner('Đã tống cổ kẻ dùng bill chuyển khoản giả, bảo toàn được ly trà sữa!');
    setCustomer(null);
    resetCup();
  };

  // Giao ly & chấm điểm
  const handleServeCup = () => {
    if (!customer || customer.walkedAway) return;

    // Nếu khách chuyển khoản giả mà chưa check (và chưa có loa) -> mất trắng ly
    if (customer.isTransfer && customer.isFakeTransfer && !bankVerified && !game.upgrades.transfer_speaker) {
      sound.playFail();
      setGame((prev) => ({ ...prev, money: prev.money - GAME_CONSTANTS.BASE_CUP_COST }));
      setDaySummary((prev) => ({
        ...prev,
        ingredientCost: prev.ingredientCost + GAME_CONSTANTS.BASE_CUP_COST,
        scamLoss: prev.scamLoss + game.price,
      }));
      setStatusBanner(
        `BỊ LỪA RỒI! ${customer.archetype.name} đưa bill giả rồi chuồn mất! Mất trắng ${formatVND(game.price)}!`
      );
      setCustomer(null);
      resetCup();
      return;
    }

    // Chấm độ chuẩn pha chế
    const minZone = game.upgrades.smooth_tap ? GAME_CONSTANTS.TARGET_POUR_MIN - 3 : GAME_CONSTANTS.TARGET_POUR_MIN;
    const maxZone = game.upgrades.smooth_tap ? GAME_CONSTANTS.TARGET_POUR_MAX + 3 : GAME_CONSTANTS.TARGET_POUR_MAX;

    const flavorOk = cupFlavor === customer.wantFlavor;
    const pourOk = pourLevel >= minZone && pourLevel <= maxZone;
    const iceOk = cupIce === customer.wantIce;
    const toppingsOk =
      customer.wantToppings.every((t) => cupToppings.includes(t)) &&
      cupToppings.length === customer.wantToppings.length;

    let score = 0;
    if (flavorOk) score += 25;
    if (pourOk) score += 35;
    if (iceOk) score += 15;
    if (toppingsOk) score += 25;

    const flavorBonus = FLAVORS[cupFlavor]?.bonusTip || 0;
    let tip = 0;
    if (score === 100) {
      tip = 10000 + flavorBonus;
    } else if (score >= 75) {
      tip = 4000 + Math.floor(flavorBonus / 2);
    }

    // Khách TikToker chấm gắt
    let trendMsg = '';
    if (customer.archetype.isReviewer) {
      if (score === 100) {
        setGame((prev) => ({ ...prev, trendingBuff: 1 }));
        trendMsg = ' 🔥 Vy Review khen nức nở -> Quán LÊN XU HƯỚNG ngày mai!';
        tip += 15000;
      } else {
        setGame((prev) => ({ ...prev, trendingBuff: -1 }));
        trendMsg = ' 📉 Pha chưa chuẩn nên bị TikToker đăng clip chê!';
      }
    }

    const earned = game.price + tip;
    const netCup = earned - GAME_CONSTANTS.BASE_CUP_COST;

    if (score >= 75) sound.playTingTing();
    else sound.playFail();

    setGame((prev) => ({
      ...prev,
      money: prev.money + netCup,
    }));

    setDaySummary((prev) => ({
      ...prev,
      cupsSold: prev.cupsSold + 1,
      revenue: prev.revenue + game.price,
      tips: prev.tips + tip,
      ingredientCost: prev.ingredientCost + GAME_CONSTANTS.BASE_CUP_COST,
    }));

    setStatusBanner(
      `Giao ly đạt ${score}/100 điểm! Thu ${formatVND(game.price)}${tip > 0 ? ` + Tip ${formatVND(tip)}` : ''}.${trendMsg}`
    );

    setCustomer(null);
    resetCup();
  };

  // Mua topping trong Shop
  const handleBuyTopping = (t) => {
    if (game.money < t.packPrice) return;
    setGame((prev) => ({
      ...prev,
      money: prev.money - t.packPrice,
      stock: { ...prev.stock, [t.id]: (prev.stock[t.id] || 0) + t.packQty },
      unlockedToppings: { ...prev.unlockedToppings, [t.id]: true },
    }));
    if (phase === 'summary') {
      setDaySummary((prev) => ({ ...prev, ingredientCost: prev.ingredientCost + t.packPrice }));
    }
  };

  // Mua nâng cấp trong Shop
  const handleBuyUpgrade = (u) => {
    if (game.money < u.price) return;
    setGame((prev) => {
      const next = { ...prev, money: prev.money - u.price };
      if (u.type === 'sign') next.hasSign = true;
      if (u.type === 'permanent') next.upgrades = { ...prev.upgrades, [u.id]: true };
      if (u.type === 'flavor') next.unlockedFlavors = { ...prev.unlockedFlavors, [u.flavorId]: true };
      return next;
    });
  };

  // Kết quả đỏ đen
  const handleGamblingResult = (delta) => {
    setGame((prev) => ({ ...prev, money: prev.money + delta }));
    setDaySummary((prev) => ({ ...prev, gamblingNet: prev.gamblingNet + delta }));
  };

  // Sang ngày mới
  const handleNextDay = () => {
    if (game.money <= 0) {
      setPhase('bankrupt');
      return;
    }
    if (game.day >= GAME_CONSTANTS.MAX_DAYS) {
      setPhase(game.money >= GAME_CONSTANTS.GOAL_MONEY ? 'victory' : 'bankrupt');
      return;
    }
    setGame((prev) => ({
      ...prev,
      day: prev.day + 1,
      trendingBuff: prev.trendingBuff, // áp dụng cho ngày mới rồi reset sau
    }));
    setPhase('prep');
    setStatusBanner(`Chào ngày ${game.day + 1}! Hãy chỉnh giá bán và nhập thêm topping nếu cần.`);
  };

  const handleResetAll = () => {
    localStorage.removeItem(SAVE_KEY);
    setGame(createInitialGameState());
    setPhase('prep');
    setDaySummary(EMPTY_SUMMARY);
    setEodEvent(null);
    setCustomer(null);
    resetCup();
  };

  const priceEval = getPriceEvaluation(game.price);
  const autoDetectedFake = Boolean(
    customer && customer.isTransfer && customer.isFakeTransfer && game.upgrades.transfer_speaker
  );

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '14px 12px 32px' }}>
      {/* HEADER QUÁN TRÀ SỮA */}
      <header
        style={{
          background: 'linear-gradient(90deg, #fb923c, #f97316)',
          borderRadius: 16,
          padding: '12px 16px',
          color: '#fff',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          boxShadow: '0 8px 20px rgba(234, 88, 12, 0.25)',
          marginBottom: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.9 }}>
            MỤC TIÊU 7 NGÀY: {formatVND(GAME_CONSTANTS.GOAL_MONEY)} THUÊ MẶT BẰNG
          </div>
          <h1 style={{ margin: '2px 0 0', fontSize: 20 }}>🧋 Tiệm Trà Sữa Chibi Vỉa Hè</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={statPill}>📅 Ngày {game.day}/{GAME_CONSTANTS.MAX_DAYS}</div>
          <div style={{ ...statPill, background: '#fef08a', color: '#713f12' }}>
            💰 {formatVND(game.money)}
          </div>
          <button
            onClick={() => {
              sound.muted = !muted;
              setMuted(!muted);
            }}
            style={{
              ...statPill,
              border: 'none',
              cursor: 'pointer',
              background: 'rgba(255,255,255,0.22)',
              color: '#fff',
            }}
          >
            {muted ? '🔇 Tắt tiếng' : '🔊 Âm thanh'}
          </button>
        </div>
      </header>

      {/* CẢNH BÁO QTE TRẬT TỰ ĐÔ THỊ */}
      {urbanAlert > 0 && phase === 'playing' && (
        <div
          className="siren-box"
          style={{
            background: '#fef2f2',
            border: '3px solid #ef4444',
            borderRadius: 14,
            padding: '12px 16px',
            marginBottom: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 900, fontSize: 16, color: '#b91c1c' }}>
              🚨 TRẬT TỰ ĐÔ THỊ ĐANG TỚI! ({urbanAlert}s)
            </div>
            <div style={{ fontSize: 13, color: '#7f1d1d' }}>
              Cất bảng hiệu gấp kẻo bị tịch thu & phạt {formatVND(GAME_CONSTANTS.URBAN_FINE)}!
            </div>
          </div>
          <button
            onClick={() => {
              setUrbanAlert(0);
              sound.playWin();
              setStatusBanner('Phản xạ đỉnh cao! Bạn đã cất bảng hiệu kịp trước khi đô thị tới!');
            }}
            style={{
              padding: '12px 16px',
              borderRadius: 10,
              border: 'none',
              background: '#dc2626',
              color: '#fff',
              fontWeight: 800,
              fontSize: 14,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Cất bảng hiệu gấp!
          </button>
        </div>
      )}

      {/* MÀN HÌNH CHUẨN BỊ ĐẦU NGÀY (SET GIÁ + CHỢ TOPPING) */}
      {phase === 'prep' && (
        <section
          className="pop-in"
          style={{
            background: '#ffffff',
            border: '2px solid #fed7aa',
            borderRadius: 18,
            padding: 20,
            boxShadow: '0 10px 28px rgba(154, 52, 18, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
            <ChibiCustomer isBoss mood={game.hasSign ? 'happy' : 'shocked'} size={105} />
            <div style={{ flex: 1, minWidth: 220 }}>
              <h2 style={{ margin: '0 0 6px', fontSize: 20 }}>Chuẩn bị mở quán Ngày {game.day}</h2>
              <div style={{ fontSize: 13.5, color: '#78350f', lineHeight: 1.5 }}>
                {!game.hasSign && (
                  <div style={{ color: '#dc2626', fontWeight: 700, marginBottom: 4 }}>
                    ⚠️ Bạn đang mất bảng hiệu (lượng khách giảm 30%). Hãy vào Shop làm lại bảng hiệu!
                  </div>
                )}
                {game.trendingBuff > 0 && (
                  <div style={{ color: '#15803d', fontWeight: 700, marginBottom: 4 }}>
                    🔥 Hiệu ứng Lên Xu Hướng: Hôm nay khách kéo tới cực đông!
                  </div>
                )}
                {game.trendingBuff < 0 && (
                  <div style={{ color: '#b91c1c', fontWeight: 700, marginBottom: 4 }}>
                    📉 Dính bài chê của TikToker: Hôm nay khách hơi vắng!
                  </div>
                )}
                Chỉnh giá bán hợp lý và nhập đủ topping trước khi bấm Mở Bán.
              </div>
            </div>
          </div>

          {/* Bảng Set Giá */}
          <div
            style={{
              background: '#fff7ed',
              border: '2px solid #fdba74',
              borderRadius: 14,
              padding: 16,
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong style={{ fontSize: 15 }}>🏷️ Set giá bán mỗi ly:</strong>
              <span style={{ fontSize: 22, fontWeight: 900, color: priceEval.color }}>
                {formatVND(game.price)}
              </span>
            </div>
            <input
              type="range"
              min={GAME_CONSTANTS.MIN_PRICE}
              max={GAME_CONSTANTS.MAX_PRICE}
              step={1000}
              value={game.price}
              onChange={(e) => setGame((prev) => ({ ...prev, price: Number(e.target.value) }))}
              style={{ width: '100%', accentColor: '#ea580c', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#9a3412', marginTop: 4 }}>
              <span>15.000đ (Rẻ)</span>
              <span>30.000đ</span>
              <span>50.000đ (Mắc)</span>
              <span>80.000đ</span>
            </div>
            <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: priceEval.color }}>
              {priceEval.label}
            </div>
          </div>

          {/* Tồn kho nhanh */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, marginBottom: 18 }}>
            {TOPPINGS.map((t) => (
              <div
                key={t.id}
                style={{
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: 10,
                  padding: '8px 10px',
                  fontSize: 12.5,
                }}
              >
                <div style={{ fontWeight: 700 }}>{t.icon} {t.short}</div>
                <div style={{ color: (game.stock[t.id] || 0) <= 2 ? '#dc2626' : '#15803d', fontWeight: 700 }}>
                  {game.unlockedToppings[t.id] ? `Còn ${game.stock[t.id] || 0} phần` : 'Chưa mở khóa'}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 10 }}>
            <button
              onClick={() => setShowShop(true)}
              style={{
                padding: '13px',
                borderRadius: 12,
                border: '2px solid #fb923c',
                background: '#ffedd5',
                color: '#9a3412',
                fontWeight: 800,
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              🛒 Chợ Topping & Nâng cấp
            </button>
            <button
              onClick={startShift}
              style={{
                padding: '13px',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(90deg, #16a34a, #15803d)',
                color: '#fff',
                fontWeight: 800,
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              🚀 Mở Quán Bán Hàng!
            </button>
          </div>
        </section>
      )}

      {/* MÀN HÌNH ĐANG BÁN HÀNG */}
      {phase === 'playing' && (
        <main>
          {/* Thanh trạng thái ca bán */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#ffffff',
              border: '1px solid #fed7aa',
              borderRadius: 12,
              padding: '8px 14px',
              marginBottom: 12,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            <span>⏱️ Còn lại: <strong style={{ color: timeLeft <= 12 ? '#dc2626' : '#ea580c' }}>{timeLeft}s</strong></span>
            <span>🏷️ Giá bán: {formatVND(game.price)}</span>
            <span>🧋 Đã bán: {daySummary.cupsSold} ly</span>
          </div>

          {/* Khu vực khách hàng Chibi */}
          <div
            style={{
              background: 'linear-gradient(180deg, #fffbeb 0%, #ffedd5 100%)',
              border: '2px solid #fdba74',
              borderRadius: 16,
              padding: 14,
              marginBottom: 14,
              minHeight: 152,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              flexWrap: 'wrap',
            }}
          >
            {customer ? (
              <>
                <div style={{ textAlign: 'center' }}>
                  <ChibiCustomer archetype={customer.archetype} mood={customerMood} size={112} />
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#7c2d12' }}>{customer.archetype.name}</div>
                </div>

                <div style={{ flex: 1, minWidth: 230 }}>
                  {/* Bong bóng thoại */}
                  <div
                    style={{
                      background: '#ffffff',
                      border: '2px solid #fb923c',
                      borderRadius: 12,
                      padding: '10px 12px',
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ fontSize: 13.5, fontStyle: 'italic', color: '#431407', marginBottom: 6 }}>
                      “{customer.quote}”
                    </div>

                    {!customer.walkedAway && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 12, fontWeight: 700 }}>
                        <span style={orderChip}>🧋 {FLAVORS[customer.wantFlavor].short}</span>
                        <span style={orderChip}>🎯 Mực trà ~70%</span>
                        <span style={orderChip}>
                          🧊 {ICE_LEVELS.find((i) => i.level === customer.wantIce)?.label}
                        </span>
                        {customer.wantToppings.map((tid) => {
                          const t = TOPPINGS.find((x) => x.id === tid);
                          return (
                            <span key={tid} style={{ ...orderChip, background: '#fef08a', color: '#854d0e' }}>
                              {t.icon} {t.short}
                            </span>
                          );
                        })}
                        {customer.isTransfer && (
                          <span style={{ ...orderChip, background: '#dbeafe', color: '#1e40af' }}>
                            📱 Thanh toán Chuyển Khoản
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Thanh kiên nhẫn */}
                  {!customer.walkedAway && (
                    <div style={{ height: 8, background: '#fed7aa', borderRadius: 99, overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${(customer.patienceLeft / customer.maxPatience) * 100}%`,
                          background: customer.patienceLeft <= 7 ? '#ef4444' : '#22c55e',
                          transition: 'width 0.4s linear',
                        }}
                      />
                    </div>
                  )}

                  {/* Khu vực kiểm tra chuyển khoản giả */}
                  {!customer.walkedAway && customer.isTransfer && (
                    <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      {autoDetectedFake ? (
                        <>
                          <span style={{ fontSize: 12, fontWeight: 800, color: '#dc2626' }}>
                            🔊 Loa Ting-Ting cảnh báo: BILL GIẢ!
                          </span>
                          <button onClick={handleKickScammer} style={kickBtn}>
                            Đuổi khách lừa đảo!
                          </button>
                        </>
                      ) : bankVerified && customer.isFakeTransfer ? (
                        <button onClick={handleKickScammer} style={kickBtn}>
                          🚫 Đuổi kẻ dùng bill giả!
                        </button>
                      ) : !bankVerified && !game.upgrades.transfer_speaker ? (
                        <button
                          disabled={checkingBank}
                          onClick={handleCheckBank}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 8,
                            border: 'none',
                            background: '#2563eb',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: 12,
                            cursor: 'pointer',
                          }}
                        >
                          {checkingBank ? 'Đang check app...' : '🔍 Check app ngân hàng (1.5s)'}
                        </button>
                      ) : (
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#15803d' }}>
                          ✓ Đã xác nhận chuyển khoản thật!
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div style={{ width: '100%', textAlign: 'center', color: '#9a3412', fontWeight: 600 }}>
                Đang chờ khách hàng ghé quầy...
              </div>
            )}
          </div>

          {/* QUẦY PHA CHẾ TƯƠNG TÁC */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 14,
              background: '#ffffff',
              border: '2px solid #fed7aa',
              borderRadius: 16,
              padding: 14,
              marginBottom: 12,
            }}
          >
            {/* Cột trái: Ly trà sữa trực quan */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <MilkTeaCup
                flavorId={cupFlavor}
                fillPercent={pourLevel}
                iceLevel={cupIce}
                toppings={cupToppings}
                isPouring={isPouring}
                smoothTap={game.upgrades.smooth_tap}
              />
              <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                <button
                  onClick={resetCup}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    color: '#475569',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🗑️ Đổ làm lại
                </button>
                <button
                  disabled={!customer || customer.walkedAway}
                  onClick={handleServeCup}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#16a34a',
                    color: '#fff',
                    fontSize: 13.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ✅ Giao Ly Cho Khách
                </button>
              </div>
            </div>

            {/* Cột phải: Bình trà sữa (Nhấn Đè), Đá, Topping */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Chọn vị trà sữa */}
              <div>
                <div style={labelSmall}>1. Chọn bình trà sữa:</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {Object.values(FLAVORS).map((f) => {
                    const unlocked = game.unlockedFlavors[f.id];
                    return (
                      <button
                        key={f.id}
                        disabled={!unlocked}
                        onClick={() => setCupFlavor(f.id)}
                        style={{
                          flex: 1,
                          minWidth: 85,
                          padding: '6px 8px',
                          borderRadius: 8,
                          border: cupFlavor === f.id ? '2px solid #ea580c' : '1px solid #fed7aa',
                          background: unlocked ? (cupFlavor === f.id ? '#ffedd5' : '#fff') : '#f1f5f9',
                          fontWeight: 700,
                          fontSize: 11.5,
                          cursor: unlocked ? 'pointer' : 'not-allowed',
                        }}
                      >
                        {unlocked ? f.short : `🔒 ${f.short}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nút NHẤN ĐÈ rót trà sữa */}
              <div>
                <div style={labelSmall}>2. Nhấn ĐÈ vòi bình để rót tới vạch 70%:</div>
                <button
                  className="hold-btn"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setIsPouring(true);
                  }}
                  onPointerUp={() => setIsPouring(false)}
                  onPointerLeave={() => setIsPouring(false)}
                  onPointerCancel={() => setIsPouring(false)}
                  style={{
                    width: '100%',
                    padding: '14px',
                    borderRadius: 12,
                    border: '2px solid #c2410c',
                    background: isPouring
                      ? 'linear-gradient(90deg, #ea580c, #dc2626)'
                      : 'linear-gradient(90deg, #fb923c, #f97316)',
                    color: '#fff',
                    fontWeight: 900,
                    fontSize: 15,
                    cursor: 'pointer',
                  }}
                >
                  {isPouring ? '💧 ĐANG RÓT TRÀ SỮA... (Thả tay để dừng)' : '🧋 NHẤN & GIỮ ĐỂ RÓT TRÀ SỮA'}
                </button>
              </div>

              {/* Nút Bỏ Đá */}
              <div>
                <div style={labelSmall}>3. Bỏ đá (Hiện tại: {cupIce === 0 ? 'Chưa có đá' : ICE_LEVELS[cupIce - 1].label}):</div>
                <button
                  onClick={handleAddIce}
                  style={{
                    width: '100%',
                    padding: '9px',
                    borderRadius: 10,
                    border: '2px solid #38bdf8',
                    background: '#e0f2fe',
                    color: '#0369a1',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  🧊 Bấm thêm đá ({cupIce}/3)
                </button>
              </div>

              {/* Khay Topping */}
              <div>
                <div style={labelSmall}>4. Nhấn thả Topping vào ly (trừ tồn kho):</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {TOPPINGS.filter((t) => game.unlockedToppings[t.id]).map((t) => {
                    const qty = game.stock[t.id] || 0;
                    const added = cupToppings.includes(t.id);
                    return (
                      <div key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <button
                          disabled={added}
                          onClick={() => handleAddTopping(t)}
                          style={{
                            padding: '8px 6px',
                            borderRadius: 8,
                            border: added ? '2px solid #16a34a' : '1px solid #fdba74',
                            background: added ? '#dcfce7' : qty === 0 ? '#fee2e2' : '#fff7ed',
                            color: '#431407',
                            fontWeight: 700,
                            fontSize: 12,
                            cursor: added ? 'default' : 'pointer',
                          }}
                        >
                          {t.icon} {t.short} ({qty})
                        </button>
                        {qty === 0 && (
                          <button
                            onClick={() => handleUrgentRestock(t)}
                            style={{
                              padding: '3px 6px',
                              borderRadius: 6,
                              border: 'none',
                              background: '#dc2626',
                              color: '#fff',
                              fontSize: 10.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ⚡ Nhập gấp {formatVND(t.urgentPrice)}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Thanh thông báo diễn biến */}
          <div
            style={{
              background: '#fffbeb',
              borderLeft: '4px solid #f97316',
              borderRadius: 8,
              padding: '10px 12px',
              fontSize: 13,
              fontWeight: 600,
              color: '#7c2d12',
            }}
          >
            📢 {statusBanner}
          </div>
        </main>
      )}

      {/* MÀN HÌNH CHIẾN THẮNG HOẶC PHÁ SẢN */}
      {(phase === 'victory' || phase === 'bankrupt') && (
        <section
          className="pop-in"
          style={{
            background: '#ffffff',
            border: `3px solid ${phase === 'victory' ? '#16a34a' : '#dc2626'}`,
            borderRadius: 18,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <ChibiCustomer isBoss mood={phase === 'victory' ? 'happy' : 'shocked'} size={135} />
          <h2 style={{ fontSize: 24, margin: '8px 0', color: phase === 'victory' ? '#15803d' : '#b91c1c' }}>
            {phase === 'victory'
              ? '🎉 CHÚC MỪNG LÊN ĐỜI MẶT BẰNG!'
              : '💸 PHÁ SẢN — DỌN XE TRÀ SỮA VỀ QUÊ!'}
          </h2>
          <p style={{ fontSize: 14.5, color: '#431407', lineHeight: 1.6, maxWidth: 500, margin: '0 auto 18px' }}>
            {phase === 'victory'
              ? `Sau 7 ngày vượt qua nắng mưa, đô thị và đủ chiêu lừa đảo, bạn đã gom đủ ${formatVND(game.money)} để thuê mặt bằng máy lạnh khang trang!`
              : `Quỹ cuối cùng còn ${formatVND(game.money)} (chưa đạt mục tiêu ${formatVND(GAME_CONSTANTS.GOAL_MONEY)}). Rút kinh nghiệm set giá, né bill giả và bớt sa đà sới bài nha!`}
          </p>
          <button
            onClick={handleResetAll}
            style={{
              padding: '12px 24px',
              borderRadius: 12,
              border: 'none',
              background: '#ea580c',
              color: '#fff',
              fontWeight: 800,
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            🔄 Chơi Lại Ván Mới
          </button>
        </section>
      )}

      {/* MODALS */}
      {phase === 'summary' && (
        <DaySummaryModal
          day={game.day}
          money={game.money}
          summary={daySummary}
          eodEvent={eodEvent}
          onOpenShop={() => setShowShop(true)}
          onOpenGambling={() => setShowGambling(true)}
          onNextDay={handleNextDay}
        />
      )}

      {showShop && (
        <ShopModal
          state={game}
          onBuyTopping={handleBuyTopping}
          onBuyUpgrade={handleBuyUpgrade}
          onClose={() => setShowShop(false)}
        />
      )}

      {showGambling && (
        <GamblingModal
          money={game.money}
          onApplyResult={handleGamblingResult}
          onClose={() => setShowGambling(false)}
        />
      )}
    </div>
  );
}

const statPill = {
  background: 'rgba(255,255,255,0.2)',
  padding: '6px 11px',
  borderRadius: 99,
  fontSize: 13,
  fontWeight: 800,
};

const orderChip = {
  background: '#ffedd5',
  color: '#9a3412',
  padding: '3px 8px',
  borderRadius: 8,
};

const labelSmall = {
  fontSize: 12,
  fontWeight: 800,
  color: '#9a3412',
  marginBottom: 4,
};

const kickBtn = {
  padding: '6px 12px',
  borderRadius: 8,
  border: 'none',
  background: '#dc2626',
  color: '#fff',
  fontWeight: 800,
  fontSize: 12,
  cursor: 'pointer',
};
