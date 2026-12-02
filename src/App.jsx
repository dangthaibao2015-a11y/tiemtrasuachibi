import React, { useCallback, useEffect, useRef, useState } from 'react';
import ChibiCustomer from './components/ChibiCustomer';
import DaySummaryModal from './components/DaySummaryModal';
import GamblingModal from './components/GamblingModal';
import MilkTeaCup from './components/MilkTeaCup';
import MilkTeaDispenser from './components/MilkTeaDispenser';
import ShopModal from './components/ShopModal';
import {
  CUSTOMER_ARCHETYPES,
  DRINK_CATEGORIES,
  EXPENSIVE_QUOTES,
  FLAVORS,
  GAME_CONSTANTS,
  ICE_LEVELS,
  PRAISE_QUOTES,
  RANDOM_EOD_EVENTS,
  SAVE_KEY,
  SCOLD_QUOTES,
  SUGAR_LEVELS,
  TOPPINGS,
  TOPPING_GROUPS,
  createInitialGameState,
  formatVND,
  getPriceEvaluation,
} from './data/gameConfig';
import { sound } from './utils/sound';

const EMPTY_SUMMARY = {
  cupsSold: 0,
  cupsRejected: 0,
  revenue: 0,
  tips: 0,
  appFee: 0,
  ingredientCost: 0,
  scamLoss: 0,
  penalties: 0,
  gamblingNet: 0,
};

function loadSavedState() {
  const base = createInitialGameState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      stock: { ...base.stock, ...(parsed.stock || {}) },
      unlockedToppings: { ...base.unlockedToppings, ...(parsed.unlockedToppings || {}) },
      unlockedFlavors: { ...base.unlockedFlavors, ...(parsed.unlockedFlavors || {}) },
      tankLevels: { ...base.tankLevels, ...(parsed.tankLevels || {}) },
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
    };
  } catch {
    return base;
  }
}

export default function App() {
  const [game, setGame] = useState(loadSavedState);
  const [phase, setPhase] = useState('prep');
  const [showShop, setShowShop] = useState(false);
  const [showGambling, setShowGambling] = useState(false);
  const [muted, setMuted] = useState(false);

  const [timeLeft, setTimeLeft] = useState(GAME_CONSTANTS.SHIFT_DURATION_SEC);
  const [customer, setCustomer] = useState(null);
  const [customerMood, setCustomerMood] = useState('happy');
  const [statusBanner, setStatusBanner] = useState('Sẵn sàng mở quán! Kiểm tra kho topping và set giá bán nhé.');
  const [daySummary, setDaySummary] = useState(EMPTY_SUMMARY);
  const [dayReviews, setDayReviews] = useState([]);
  const [eodEvent, setEodEvent] = useState(null);

  // Tab chọn dãy bình & tab khay inox
  const [drinkCat, setDrinkCat] = useState('milktea');
  const [topGroup, setTopGroup] = useState('pearl');

  // State ly đang pha (Chuẩn barista)
  const [cupSize, setCupSize] = useState('M');
  const [cupSugar, setCupSugar] = useState(50);
  const [cupFlavor, setCupFlavor] = useState('classic');
  const [pourLevel, setPourLevel] = useState(0);
  const [isPouring, setIsPouring] = useState(false);
  const [cupIce, setCupIce] = useState(0);
  const [cupToppings, setCupToppings] = useState([]);
  const [torched, setTorched] = useState(false);
  const [lidType, setLidType] = useState('none'); // 'none' | 'seal' | 'dome'

  // Thanh toán chuyển khoản giả
  const [checkingBank, setCheckingBank] = useState(false);
  const [bankVerified, setBankVerified] = useState(false);

  // QTE Đô thị
  const [urbanAlert, setUrbanAlert] = useState(0);
  const urbanTriggeredRef = useRef(false);

  const pourRafRef = useRef(null);
  const pourLastTsRef = useRef(null);
  const pourTickCounterRef = useRef(0);
  const usedTankForCurrentCupRef = useRef(false);

  const avgRating = game.ratingCount > 0 ? game.ratingSum / game.ratingCount : 5.0;

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    } catch {
      // ignore
    }
  }, [game]);

  const resetCup = useCallback(() => {
    setCupSize('M');
    setCupSugar(0);
    setPourLevel(0);
    setCupIce(0);
    setCupToppings([]);
    setTorched(false);
    setLidType('none');
    setIsPouring(false);
    setCheckingBank(false);
    setBankVerified(false);
    usedTankForCurrentCupRef.current = false;
  }, []);

  const addReview = useCallback((customerName, stars, text) => {
    setDayReviews((prev) => [{ customer: customerName, stars, text }, ...prev]);
    setGame((prev) => ({
      ...prev,
      ratingSum: prev.ratingSum + stars,
      ratingCount: prev.ratingCount + 1,
      recentReviews: [{ customer: customerName, stars, text }, ...(prev.recentReviews || [])].slice(0, 10),
    }));
  }, []);

  const spawnCustomer = useCallback(() => {
    const priceInfo = getPriceEvaluation(game.price);
    const lowRatingPenalty = avgRating < 3.2 ? 0.25 : 0;
    const walkAwayRate =
      priceInfo.walkAwayChance + (game.hasSign ? 0 : 0.18) + (game.trendingBuff < 0 ? 0.15 : 0) + lowRatingPenalty;

    let pool = CUSTOMER_ARCHETYPES;
    if (game.price < 30000) {
      pool = [CUSTOMER_ARCHETYPES[0], CUSTOMER_ARCHETYPES[0], CUSTOMER_ARCHETYPES[2], CUSTOMER_ARCHETYPES[1], CUSTOMER_ARCHETYPES[4]];
    } else if (game.price >= 50000) {
      pool = [CUSTOMER_ARCHETYPES[3], CUSTOMER_ARCHETYPES[1], CUSTOMER_ARCHETYPES[2], CUSTOMER_ARCHETYPES[4]];
    }
    const archetype = pool[Math.floor(Math.random() * pool.length)];

    if (game.price >= 50000 && !archetype.isReviewer && !archetype.isAppOrder && Math.random() < walkAwayRate) {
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

    const availableFlavors = Object.values(FLAVORS).filter((f) => game.unlockedFlavors[f.id]);
    const wantFlavorObj = availableFlavors[Math.floor(Math.random() * availableFlavors.length)] || FLAVORS.classic;

    // Lọc topping phù hợp với nhóm nước (combo thông minh)
    const eligibleToppings = TOPPINGS.filter(
      (t) => game.unlockedToppings[t.id] && wantFlavorObj.allowedGroups.includes(t.group)
    );
    const fallbackToppings = TOPPINGS.filter((t) => game.unlockedToppings[t.id]);
    const poolTops = eligibleToppings.length > 0 ? eligibleToppings : fallbackToppings;

    const wantToppings = [];
    const count = Math.min(poolTops.length, Math.random() < 0.45 ? 2 : 1);
    const shuffledTops = [...poolTops].sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      wantToppings.push(shuffledTops[i].id);
    }

    const wantSize = Math.random() < 0.4 ? 'L' : 'M';
    const wantSugar = SUGAR_LEVELS[Math.floor(Math.random() * SUGAR_LEVELS.length)].level;
    const wantIce = ICE_LEVELS[Math.floor(Math.random() * ICE_LEVELS.length)].level;

    const isTransfer = !archetype.isAppOrder && (archetype.highTransferRisk ? Math.random() < 0.75 : Math.random() < 0.25);
    const isFakeTransfer = isTransfer && (archetype.highTransferRisk ? Math.random() < 0.65 : Math.random() < 0.35);

    resetCup();
    setCustomerMood('happy');
    setCustomer({
      archetype,
      walkedAway: false,
      quote: archetype.quotes[Math.floor(Math.random() * archetype.quotes.length)],
      wantSize,
      wantSugar,
      wantFlavor: wantFlavorObj.id,
      wantIce,
      wantToppings,
      isAppOrder: Boolean(archetype.isAppOrder),
      isTransfer,
      isFakeTransfer,
      patienceLeft: archetype.patience,
      maxPatience: archetype.patience,
    });
  }, [avgRating, game.hasSign, game.price, game.trendingBuff, game.unlockedFlavors, game.unlockedToppings, resetCup]);

  const startShift = () => {
    sound.init();
    setPhase('playing');
    setTimeLeft(GAME_CONSTANTS.SHIFT_DURATION_SEC);
    setDaySummary(EMPTY_SUMMARY);
    setDayReviews([]);
    setEodEvent(null);
    setCustomer(null);
    setUrbanAlert(0);
    urbanTriggeredRef.current = false;
    resetCup();
    setStatusBanner(`Ngày ${game.day} mở bán! Nhớ làm đúng tem bill: sai là khách chửi & không trả tiền đâu nha!`);
  };

  const finishShift = useCallback(() => {
    setIsPouring(false);
    setCustomer(null);
    setUrbanAlert(0);

    let pickedEvent = null;
    if (Math.random() < 0.6) {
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
      if (!urbanTriggeredRef.current && game.hasSign && Math.random() < 0.04) {
        urbanTriggeredRef.current = true;
        setUrbanAlert(3);
        sound.playSiren();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [finishShift, game.hasSign, phase]);

  useEffect(() => {
    if (phase !== 'playing' || urbanAlert <= 0) return;
    const t = setTimeout(() => {
      if (urbanAlert === 1) {
        setUrbanAlert(0);
        sound.playFail();
        setGame((prev) => ({ ...prev, hasSign: false, money: prev.money - GAME_CONSTANTS.URBAN_FINE }));
        setDaySummary((prev) => ({ ...prev, penalties: prev.penalties + GAME_CONSTANTS.URBAN_FINE }));
        setStatusBanner(`TOANG! Chậm tay nên bị Trật tự đô thị thu bảng hiệu và phạt ${formatVND(GAME_CONSTANTS.URBAN_FINE)}!`);
      } else {
        setUrbanAlert((a) => a - 1);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [phase, urbanAlert]);

  useEffect(() => {
    if (phase !== 'playing' || customer) return;
    const priceInfo = getPriceEvaluation(game.price);
    let delay = priceInfo.spawnMs;
    if (!game.hasSign) delay *= 1.35;
    if (game.trendingBuff > 0) delay *= 0.7;
    if (game.trendingBuff < 0 || avgRating < 3.2) delay *= 1.35;

    const t = setTimeout(() => spawnCustomer(), Math.max(900, delay * 0.45));
    return () => clearTimeout(t);
  }, [avgRating, customer, game.hasSign, game.price, game.trendingBuff, phase, spawnCustomer]);

  useEffect(() => {
    if (phase !== 'playing' || !customer) return;
    const t = setInterval(() => {
      setCustomer((prev) => {
        if (!prev) return null;
        const nextP = prev.patienceLeft - 1;
        if (nextP <= 0) {
          if (!prev.walkedAway) {
            sound.playFail();
            addReview(prev.archetype.name, 1, 'Chờ lâu muốn xỉu mà chưa có nước, bỏ về luôn!');
            setStatusBanner(`${prev.archetype.name} chờ lâu quá nên chửi 1 sao rồi bỏ đi!`);
          }
          return null;
        }
        if (!prev.walkedAway && nextP <= prev.maxPatience * 0.35) setCustomerMood('angry');
        else if (!prev.walkedAway && nextP <= prev.maxPatience * 0.65) setCustomerMood('waiting');
        return { ...prev, patienceLeft: nextP };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [addReview, customer, phase]);

  useEffect(() => {
    if (!isPouring || phase !== 'playing') {
      if (pourRafRef.current) cancelAnimationFrame(pourRafRef.current);
      pourLastTsRef.current = null;
      return;
    }
    const speedPerSec = game.upgrades.smooth_tap ? 34 : 50;
    const step = (ts) => {
      if (!pourLastTsRef.current) pourLastTsRef.current = ts;
      const dt = (ts - pourLastTsRef.current) / 1000;
      pourLastTsRef.current = ts;
      setPourLevel((prev) => {
        const next = Math.min(100, prev + speedPerSec * dt);
        pourTickCounterRef.current += 1;
        if (pourTickCounterRef.current % 6 === 0) sound.playPourTick(next);
        return next;
      });
      pourRafRef.current = requestAnimationFrame(step);
    };
    pourRafRef.current = requestAnimationFrame(step);
    return () => { if (pourRafRef.current) cancelAnimationFrame(pourRafRef.current); };
  }, [game.upgrades.smooth_tap, isPouring, phase]);

  const handleStartPour = (flavorId) => {
    if ((game.tankLevels[flavorId] || 0) <= 0) return;
    setCupFlavor(flavorId);
    setIsPouring(true);
    if (!usedTankForCurrentCupRef.current) {
      usedTankForCurrentCupRef.current = true;
      setGame((prev) => ({
        ...prev,
        tankLevels: { ...prev.tankLevels, [flavorId]: Math.max(0, (prev.tankLevels[flavorId] || 0) - 1) },
      }));
    }
  };

  const handleRefillTank = (flavorId) => {
    if (game.money < GAME_CONSTANTS.REFILL_TANK_COST) {
      sound.playFail();
      setStatusBanner(`Không đủ ${formatVND(GAME_CONSTANTS.REFILL_TANK_COST)} để ủ mẻ mới!`);
      return;
    }
    sound.playTingTing();
    setGame((prev) => ({
      ...prev,
      money: prev.money - GAME_CONSTANTS.REFILL_TANK_COST,
      tankLevels: { ...prev.tankLevels, [flavorId]: GAME_CONSTANTS.TANK_MAX_USES },
    }));
    setDaySummary((prev) => ({ ...prev, ingredientCost: prev.ingredientCost + GAME_CONSTANTS.REFILL_TANK_COST }));
    setStatusBanner(`Đã ủ mẻ mới đầy bình ${FLAVORS[flavorId].short} (-${formatVND(GAME_CONSTANTS.REFILL_TANK_COST)})!`);
  };

  const handlePumpSugar = () => {
    sound.playPump();
    setCupSugar((prev) => (prev === 0 ? 50 : prev === 50 ? 100 : 0));
  };

  const handleAddIce = () => {
    sound.playIce();
    setCupIce((prev) => (prev >= 3 ? 0 : prev + 1));
  };

  const handleAddTopping = (topping) => {
    if (cupToppings.includes(topping.id)) return;
    const currentStock = game.stock[topping.id] || 0;
    if (currentStock <= 0) {
      sound.playFail();
      setStatusBanner(`Hết ${topping.name}! Bấm "Gấp" ngay bên dưới để nhập hỏa tốc.`);
      return;
    }
    sound.playTopping();
    setCupToppings((prev) => [...prev, topping.id]);
    setGame((prev) => ({
      ...prev,
      stock: { ...prev.stock, [topping.id]: Math.max(0, (prev.stock[topping.id] || 0) - 1) },
    }));
  };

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
    setDaySummary((prev) => ({ ...prev, ingredientCost: prev.ingredientCost + topping.urgentPrice }));
    setStatusBanner(`Đã nhập hỏa tốc +${topping.packQty} ${topping.short} (-${formatVND(topping.urgentPrice)})!`);
  };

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
        setStatusBanner('Tiền đã ting-ting về tài khoản thật! Giao ly thôi!');
      }
    }, 1500);
  };

  const handleKickScammer = () => {
    sound.playWin();
    setStatusBanner('Đã tống cổ kẻ dùng bill giả, bảo toàn ly nước!');
    setCustomer(null);
    resetCup();
  };

  // GIAO LY: LÀM SAI -> KHÁCH CHỬI THẲNG MẶT, KHÔNG TRẢ TIỀN (0đ) & ĐÁNH GIÁ 1-2 SAO!
  const handleServeCup = () => {
    if (!customer || customer.walkedAway) return;

    const baseCost = cupSize === 'L' ? GAME_CONSTANTS.BASE_CUP_COST_L : GAME_CONSTANTS.BASE_CUP_COST_M;
    const cupPrice = customer.wantSize === 'L' ? game.price + GAME_CONSTANTS.SIZE_L_EXTRA : game.price;

    // Kiểm tra bill giả chưa check
    if (customer.isTransfer && customer.isFakeTransfer && !bankVerified && !game.upgrades.transfer_speaker) {
      sound.playFail();
      setGame((prev) => ({ ...prev, money: prev.money - baseCost }));
      setDaySummary((prev) => ({
        ...prev,
        ingredientCost: prev.ingredientCost + baseCost,
        scamLoss: prev.scamLoss + cupPrice,
      }));
      setStatusBanner(`BỊ LỪA RỒI! ${customer.archetype.name} đưa bill giả rồi chuồn mất! Mất trắng ${formatVND(cupPrice)}!`);
      setCustomer(null);
      resetCup();
      return;
    }

    // Kiểm tra chi tiết từng tiêu chí pha chế
    const minZone = game.upgrades.smooth_tap ? GAME_CONSTANTS.TARGET_POUR_MIN - 3 : GAME_CONSTANTS.TARGET_POUR_MIN;
    const maxZone = game.upgrades.smooth_tap ? GAME_CONSTANTS.TARGET_POUR_MAX + 3 : GAME_CONSTANTS.TARGET_POUR_MAX;

    const errors = [];
    if (cupSize !== customer.wantSize) errors.push(`sai Size (đặt ${customer.wantSize})`);
    if (cupFlavor !== customer.wantFlavor) errors.push(`sai vị (${FLAVORS[customer.wantFlavor].short})`);
    if (cupSugar !== customer.wantSugar) errors.push(`sai đường (${customer.wantSugar}%)`);
    if (cupIce !== customer.wantIce) errors.push(`sai đá`);

    const toppingsMatch =
      customer.wantToppings.every((t) => cupToppings.includes(t)) &&
      cupToppings.length === customer.wantToppings.length;
    if (!toppingsMatch) errors.push('sai/thiếu topping');

    if (customer.wantToppings.includes('brulee') && !torched) {
      errors.push('quên khò lửa kem trứng');
    }

    const needsDome = customer.wantToppings.some((tid) => TOPPINGS.find((x) => x.id === tid)?.needsDomeLid);
    if (lidType === 'none') {
      errors.push('chưa đóng nắp');
    } else if (needsDome && lidType !== 'dome') {
      errors.push('dập màng làm bẹp kem (phải đậy Nắp cầu)');
    } else if (!needsDome && lidType !== 'seal') {
      errors.push('ly thường phải Dập màng kín');
    }

    const pourOk = pourLevel >= minZone && pourLevel <= maxZone;
    if (pourLevel < 45 || pourLevel > 90) {
      errors.push('rót nước quá lệch vạch 70%');
    }

    // NẾU CÓ LỖI SAI -> KHÁCH CHỬI & KHÔNG TRẢ TIỀN (0đ) + ĐÁNH GIÁ 1 SAO
    if (errors.length > 0) {
      sound.playFail();
      const scold = SCOLD_QUOTES[Math.floor(Math.random() * SCOLD_QUOTES.length)];
      const reasonText = `Sai: ${errors.join(', ')}.`;
      addReview(customer.archetype.name, 1, `${scold} (${reasonText})`);

      setGame((prev) => ({
        ...prev,
        money: prev.money - baseCost,
        trendingBuff: customer.archetype.isReviewer ? -1 : prev.trendingBuff,
      }));
      setDaySummary((prev) => ({
        ...prev,
        cupsRejected: prev.cupsRejected + 1,
        ingredientCost: prev.ingredientCost + baseCost,
      }));

      setCustomerMood('angry');
      setStatusBanner(`💢 ${customer.archetype.name} CHỬI & KHÔNG TRẢ TIỀN (0đ): "${scold}" [${reasonText}] -> Đánh giá 1⭐!`);
      setCustomer(null);
      resetCup();
      return;
    }

    // LÀM ĐÚNG ORDER -> NHẬN TIỀN + ĐÁNH GIÁ 4-5 SAO
    const stars = pourOk ? 5 : 4;
    const flavorBonus = FLAVORS[cupFlavor]?.bonusTip || 0;
    let tip = stars === 5 ? 8000 + flavorBonus : 2000;
    let trendMsg = '';

    if (customer.archetype.isReviewer && stars === 5) {
      setGame((prev) => ({ ...prev, trendingBuff: 1 }));
      tip += 15000;
      trendMsg = ' 🔥 Vy Review chấm 5⭐ -> LÊN XU HƯỚNG!';
    }

    const appFee = customer.isAppOrder ? Math.round(cupPrice * GAME_CONSTANTS.APP_COMMISSION_RATE) : 0;
    const netEarned = cupPrice + tip - appFee - baseCost;

    sound.playTingTing();
    const praise = stars === 5 ? PRAISE_QUOTES[Math.floor(Math.random() * PRAISE_QUOTES.length)] : 'Ngon, chỉ hơi lệch mực nước xíu, cho 4 sao!';
    addReview(customer.archetype.name, stars, praise);

    setGame((prev) => ({ ...prev, money: prev.money + netEarned }));
    setDaySummary((prev) => ({
      ...prev,
      cupsSold: prev.cupsSold + 1,
      revenue: prev.revenue + cupPrice,
      tips: prev.tips + tip,
      appFee: prev.appFee + appFee,
      ingredientCost: prev.ingredientCost + baseCost,
    }));

    setStatusBanner(
      `✅ Giao chuẩn ${stars}⭐! Thu ${formatVND(cupPrice)}${tip > 0 ? ` + Tip ${formatVND(tip)}` : ''}${appFee > 0 ? ` (-${formatVND(appFee)} phí App)` : ''}.${trendMsg}`
    );
    setCustomer(null);
    resetCup();
  };

  const handleBuyTopping = (t) => {
    if (game.day < t.unlockDay || game.money < t.packPrice) return;
    setGame((prev) => ({
      ...prev,
      money: prev.money - t.packPrice,
      stock: { ...prev.stock, [t.id]: (prev.stock[t.id] || 0) + t.packQty },
      unlockedToppings: { ...prev.unlockedToppings, [t.id]: true },
    }));
    if (phase === 'summary') setDaySummary((prev) => ({ ...prev, ingredientCost: prev.ingredientCost + t.packPrice }));
  };

  const handleBuyFlavor = (f) => {
    if (game.day < f.unlockDay || game.money < f.unlockPrice || game.unlockedFlavors[f.id]) return;
    setGame((prev) => ({
      ...prev,
      money: prev.money - f.unlockPrice,
      unlockedFlavors: { ...prev.unlockedFlavors, [f.id]: true },
      tankLevels: { ...prev.tankLevels, [f.id]: GAME_CONSTANTS.TANK_MAX_USES },
    }));
  };

  const handleBuyUpgrade = (u) => {
    if (game.money < u.price) return;
    setGame((prev) => {
      const next = { ...prev, money: prev.money - u.price };
      if (u.type === 'sign') next.hasSign = true;
      if (u.type === 'permanent') next.upgrades = { ...prev.upgrades, [u.id]: true };
      return next;
    });
  };

  const handleGamblingResult = (delta) => {
    setGame((prev) => ({ ...prev, money: prev.money + delta }));
    setDaySummary((prev) => ({ ...prev, gamblingNet: prev.gamblingNet + delta }));
  };

  const handleNextDay = () => {
    if (game.money <= 0) {
      setPhase('bankrupt');
      return;
    }
    const nextDay = game.day + 1;
    setGame((prev) => ({
      ...prev,
      day: nextDay,
      milestoneReached: prev.milestoneReached || prev.money >= GAME_CONSTANTS.MILESTONE_MONEY,
    }));
    setPhase('prep');
    setStatusBanner(`Chào Ngày ${nextDay}! Kiểm tra Chợ xem có món nước / topping mới mở bán không nhé!`);
  };

  const handleResetAll = () => {
    localStorage.removeItem(SAVE_KEY);
    setGame(createInitialGameState());
    setPhase('prep');
    setDaySummary(EMPTY_SUMMARY);
    setDayReviews([]);
    setEodEvent(null);
    setCustomer(null);
    resetCup();
  };

  const autoDetectedFake = Boolean(customer && customer.isTransfer && customer.isFakeTransfer && game.upgrades.transfer_speaker);

  return (
    <div style={{ maxWidth: 880, margin: '0 auto', padding: '12px 10px 32px' }}>
      {/* HEADER */}
      <header
        style={{
          background: 'linear-gradient(90deg, #fb923c, #f97316)',
          borderRadius: 16,
          padding: '11px 15px',
          color: '#fff',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          boxShadow: '0 8px 20px rgba(234, 88, 12, 0.25)',
          marginBottom: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.92 }}>QUÁN TRÀ SỮA CHIBI · VÔ HẠN NGÀY</div>
          <h1 style={{ margin: '1px 0 0', fontSize: 19 }}>🧋 Tiệm Trà Sữa Barista Vỉa Hè</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <div style={statPill}>📅 Ngày {game.day}</div>
          <div style={{ ...statPill, background: '#fef08a', color: '#713f12' }}>⭐ {avgRating.toFixed(1)} ({game.ratingCount})</div>
          <div style={{ ...statPill, background: '#dcfce7', color: '#14532d' }}>💰 {formatVND(game.money)}</div>
          <button
            onClick={() => { sound.muted = !muted; setMuted(!muted); }}
            style={{ ...statPill, border: 'none', cursor: 'pointer', background: 'rgba(255,255,255,0.22)', color: '#fff' }}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      {/* CẢNH BÁO QTE ĐÔ THỊ */}
      {urbanAlert > 0 && phase === 'playing' && (
        <div className="siren-box" style={{ background: '#fef2f2', border: '3px solid #ef4444', borderRadius: 14, padding: '10px 14px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 15, color: '#b91c1c' }}>🚨 TRẬT TỰ ĐÔ THỊ ĐANG TỚI! ({urbanAlert}s)</div>
            <div style={{ fontSize: 12.5, color: '#7f1d1d' }}>Cất bảng hiệu gấp kẻo bị thu & phạt {formatVND(GAME_CONSTANTS.URBAN_FINE)}!</div>
          </div>
          <button
            onClick={() => { setUrbanAlert(0); sound.playWin(); setStatusBanner('Phản xạ đỉnh cao! Đã cất bảng hiệu kịp!'); }}
            style={{ padding: '10px 14px', borderRadius: 10, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
          >
            Cất gấp!
          </button>
        </div>
      )}

      {/* MÀN HÌNH CHUẨN BỊ */}
      {phase === 'prep' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '2px solid #fed7aa', borderRadius: 18, padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 14 }}>
            <ChibiCustomer isBoss mood={game.hasSign ? 'happy' : 'shocked'} size={100} />
            <div style={{ flex: 1, minWidth: 220 }}>
              <h2 style={{ margin: '0 0 4px', fontSize: 19 }}>Chuẩn bị mở quán Ngày {game.day}</h2>
              <div style={{ fontSize: 13, color: '#78350f', lineHeight: 1.5 }}>
                {!game.hasSign && <div style={{ color: '#dc2626', fontWeight: 700 }}>⚠️ Đang mất bảng hiệu! Hãy vào Shop làm lại.</div>}
                {avgRating < 3.2 && <div style={{ color: '#b91c1c', fontWeight: 700 }}>⚠️ Điểm đánh giá đang thấp ({avgRating.toFixed(1)}⭐), khách sẽ hơi vắng!</div>}
                Nhớ đọc kỹ <strong>Tem Bill</strong>: làm sai khách chửi, đánh giá 1⭐ và không trả tiền!
              </div>
            </div>
          </div>

          {/* Set giá (Ẩn gợi ý) */}
          <div style={{ background: '#fff7ed', border: '2px solid #fdba74', borderRadius: 14, padding: 14, marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ fontSize: 14.5 }}>🏷️ Set giá bán (Size M / Size L +{formatVND(GAME_CONSTANTS.SIZE_L_EXTRA)}):</strong>
              <span style={{ fontSize: 21, fontWeight: 900, color: '#c2410c' }}>{formatVND(game.price)}</span>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#9a3412', marginTop: 3 }}>
              <span>15.000đ</span>
              <span>45.000đ</span>
              <span>80.000đ</span>
            </div>
          </div>

          {/* Đánh giá gần đây */}
          {game.recentReviews && game.recentReviews.length > 0 && (
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '8px 12px', marginBottom: 14, fontSize: 12 }}>
              <div style={{ fontWeight: 800, color: '#92400e', marginBottom: 3 }}>💬 Đánh giá gần đây của quán:</div>
              {game.recentReviews.slice(0, 2).map((r, idx) => (
                <div key={idx} style={{ marginBottom: 2 }}>
                  {'⭐'.repeat(r.stars)} <strong>{r.customer}:</strong> “{r.text}”
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 10 }}>
            <button onClick={() => setShowShop(true)} style={{ padding: 13, borderRadius: 12, border: '2px solid #fb923c', background: '#ffedd5', color: '#9a3412', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>
              🛒 Chợ Topping & Mở Món
            </button>
            <button onClick={startShift} style={{ padding: 13, borderRadius: 12, border: 'none', background: 'linear-gradient(90deg, #16a34a, #15803d)', color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>
              🚀 Mở Quán Bán Hàng!
            </button>
          </div>
        </section>
      )}

      {/* MÀN HÌNH PHA CHẾ */}
      {phase === 'playing' && (
        <main>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', border: '1px solid #fed7aa', borderRadius: 12, padding: '7px 12px', marginBottom: 10, fontSize: 12.5, fontWeight: 700 }}>
            <span>⏱️ Còn: <strong style={{ color: timeLeft <= 12 ? '#dc2626' : '#ea580c' }}>{timeLeft}s</strong></span>
            <span>🏷️ Size M: {formatVND(game.price)}</span>
            <span>✅ {daySummary.cupsSold} đúng · 💢 {daySummary.cupsRejected} bị chửi</span>
          </div>

          {/* KHU VỰC KHÁCH + TEM BILL DÁN LY */}
          <div style={{ background: 'linear-gradient(180deg, #fffbeb 0%, #ffedd5 100%)', border: '2px solid #fdba74', borderRadius: 16, padding: 12, marginBottom: 12, minHeight: 146, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {customer ? (
              <>
                <div style={{ textAlign: 'center' }}>
                  <ChibiCustomer archetype={customer.archetype} mood={customerMood} size={102} />
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7c2d12' }}>{customer.archetype.name}</div>
                </div>

                <div style={{ flex: 1, minWidth: 210 }}>
                  <div style={{ fontSize: 13, fontStyle: 'italic', marginBottom: 6, color: '#431407' }}>“{customer.quote}”</div>

                  {!customer.walkedAway && (
                    <div className="receipt-ticket">
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #94a3b8', paddingBottom: 3, marginBottom: 4, fontSize: 11, fontWeight: 800 }}>
                        <span>{customer.isAppOrder ? '📱 ĐƠN APP (-20%)' : '🧾 TEM ORDER'}</span>
                        <span>SIZE {customer.wantSize}</span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 900, color: '#c2410c' }}>
                        {FLAVORS[customer.wantFlavor].name}
                      </div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, marginTop: 2 }}>
                        • {customer.wantSugar}% Đường · {ICE_LEVELS.find((i) => i.level === customer.wantIce)?.label}
                      </div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, marginTop: 2 }}>
                        • Topping:{' '}
                        {customer.wantToppings.map((tid) => {
                          const t = TOPPINGS.find((x) => x.id === tid);
                          return `${t.icon}${t.short}`;
                        }).join(', ')}
                      </div>
                      {customer.wantToppings.some((tid) => TOPPINGS.find((x) => x.id === tid)?.needsDomeLid) && (
                        <div style={{ fontSize: 10.5, color: '#0369a1', fontWeight: 800, marginTop: 2 }}>
                          * Có lớp kem/oreo → Đậy NẮP CẦU!
                        </div>
                      )}
                    </div>
                  )}

                  {!customer.walkedAway && (
                    <div style={{ height: 7, background: '#fed7aa', borderRadius: 99, overflow: 'hidden', marginTop: 7 }}>
                      <div style={{ height: '100%', width: `${(customer.patienceLeft / customer.maxPatience) * 100}%`, background: customer.patienceLeft <= 8 ? '#ef4444' : '#22c55e', transition: 'width 0.4s linear' }} />
                    </div>
                  )}

                  {!customer.walkedAway && customer.isTransfer && (
                    <div style={{ marginTop: 7, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      {autoDetectedFake ? (
                        <>
                          <span style={{ fontSize: 12, fontWeight: 800, color: '#dc2626' }}>🔊 Loa báo: BILL GIẢ!</span>
                          <button onClick={handleKickScammer} style={kickBtn}>Đuổi khách lừa đảo!</button>
                        </>
                      ) : bankVerified && customer.isFakeTransfer ? (
                        <button onClick={handleKickScammer} style={kickBtn}>🚫 Đuổi kẻ dùng bill giả!</button>
                      ) : !bankVerified && !game.upgrades.transfer_speaker ? (
                        <button disabled={checkingBank} onClick={handleCheckBank} style={{ padding: '5px 10px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: 11.5, cursor: 'pointer' }}>
                          {checkingBank ? 'Đang check...' : '🔍 Check app ngân hàng (1.5s)'}
                        </button>
                      ) : (
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: '#15803d' }}>✓ Chuyển khoản thật!</span>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div style={{ width: '100%', textAlign: 'center', color: '#9a3412', fontWeight: 600 }}>Đang chờ khách hàng ghé quầy...</div>
            )}
          </div>

          {/* QUẦY PHA CHẾ BARISTA */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(275px, 1fr))', gap: 12, background: '#ffffff', border: '2px solid #fed7aa', borderRadius: 16, padding: 12, marginBottom: 10 }}>
            {/* CỘT TRÁI: LY + SIZE + ĐƯỜNG + ĐÓNG NẮP + GIAO */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <MilkTeaCup
                size={cupSize}
                flavorId={cupFlavor}
                fillPercent={pourLevel}
                iceLevel={cupIce}
                toppings={cupToppings}
                torched={torched}
                lidType={lidType}
                isPouring={isPouring}
                smoothTap={game.upgrades.smooth_tap}
              />

              {/* Size + Bơm Đường */}
              <div style={{ display: 'flex', gap: 6, width: '100%' }}>
                <button onClick={() => setCupSize('M')} style={{ ...miniBtn, background: cupSize === 'M' ? '#ea580c' : '#ffedd5', color: cupSize === 'M' ? '#fff' : '#7c2d12' }}>Size M</button>
                <button onClick={() => setCupSize('L')} style={{ ...miniBtn, background: cupSize === 'L' ? '#ea580c' : '#ffedd5', color: cupSize === 'L' ? '#fff' : '#7c2d12' }}>Size L</button>
                <button onClick={handlePumpSugar} style={{ ...miniBtn, flex: 1.5, background: '#fef3c7', color: '#92400e', border: '1.5px solid #f59e0b' }}>
                  🍯 Đường: {cupSugar}%
                </button>
              </div>

              {/* Khò lửa (chỉ hiện khi có Kem trứng nướng) */}
              {cupToppings.includes('brulee') && (
                <button
                  disabled={torched}
                  onClick={() => { sound.playTorch(); setTorched(true); }}
                  style={{ width: '100%', padding: '7px', borderRadius: 8, border: 'none', background: torched ? '#94a3b8' : '#f97316', color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}
                >
                  {torched ? '✓ Đã khò cháy mặt kem trứng' : '🔥 Bấm Khò Lửa Kem Trứng'}
                </button>
              )}

              {/* Đóng nắp: Máy dập màng vs Nắp cầu */}
              <div style={{ display: 'flex', gap: 6, width: '100%' }}>
                <button
                  onClick={() => { sound.playSeal(); setLidType('seal'); }}
                  style={{ ...miniBtn, background: lidType === 'seal' ? '#16a34a' : '#f1f5f9', color: lidType === 'seal' ? '#fff' : '#334155', border: '1.5px solid #94a3b8' }}
                >
                  🎞️ Dập màng
                </button>
                <button
                  onClick={() => { sound.playSeal(); setLidType('dome'); }}
                  style={{ ...miniBtn, background: lidType === 'dome' ? '#0284c7' : '#f1f5f9', color: lidType === 'dome' ? '#fff' : '#334155', border: '1.5px solid #94a3b8' }}
                >
                  🥣 Nắp cầu
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6, width: '100%' }}>
                <button onClick={resetCup} style={{ ...miniBtn, background: '#f8fafc', color: '#475569', border: '1px solid #cbd5e1' }}>🗑️ Làm lại</button>
                <button disabled={!customer || customer.walkedAway} onClick={handleServeCup} style={{ ...miniBtn, flex: 1.8, background: '#16a34a', color: '#fff', fontSize: 13.5 }}>
                  ✅ Giao Ly Cho Khách
                </button>
              </div>
            </div>

            {/* CỘT PHẢI: 3 NHÓM BÌNH NƯỚC + 6 TAB KHAY INOX */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* 1. Dãy bình nước có vòi (3 nhóm) */}
              <div>
                <div style={{ display: 'flex', gap: 5, marginBottom: 6 }}>
                  {DRINK_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setDrinkCat(c.id)}
                      style={{
                        flex: 1,
                        padding: '5px 4px',
                        borderRadius: 8,
                        border: 'none',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                        background: drinkCat === c.id ? '#ea580c' : '#ffedd5',
                        color: drinkCat === c.id ? '#fff' : '#7c2d12',
                      }}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
                  {Object.values(FLAVORS)
                    .filter((f) => f.category === drinkCat)
                    .map((f) => (
                      <MilkTeaDispenser
                        key={f.id}
                        flavor={f}
                        unlocked={Boolean(game.unlockedFlavors[f.id])}
                        tankLeft={game.tankLevels[f.id] ?? GAME_CONSTANTS.TANK_MAX_USES}
                        activePouring={isPouring && cupFlavor === f.id}
                        onStartPour={handleStartPour}
                        onStopPour={() => setIsPouring(false)}
                        onRefillTank={handleRefillTank}
                      />
                    ))}
                </div>
              </div>

              {/* 2. Khay Inox Đá & 6 Nhóm Topping */}
              <div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
                  {TOPPING_GROUPS.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => setTopGroup(g.id)}
                      style={{
                        padding: '4px 7px',
                        borderRadius: 7,
                        border: 'none',
                        fontSize: 10.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        background: topGroup === g.id ? '#475569' : '#e2e8f0',
                        color: topGroup === g.id ? '#fff' : '#334155',
                      }}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                <div className="inox-counter">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                    {/* Khay đá luôn cố định ở ô đầu */}
                    <button onClick={handleAddIce} className="inox-tray">
                      <span style={{ position: 'absolute', top: 3, right: 5, fontSize: 10, fontWeight: 800, color: '#0369a1' }}>{cupIce}/3</span>
                      <div style={{ fontSize: 28, lineHeight: 1.1 }}>🧊</div>
                      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#0f172a', marginTop: 3 }}>
                        {cupIce === 0 ? 'Đá viên' : ICE_LEVELS[cupIce - 1].label}
                      </div>
                    </button>

                    {/* Topping theo tab đang chọn */}
                    {TOPPINGS.filter((t) => t.group === topGroup && game.unlockedToppings[t.id]).map((t) => {
                      const qty = game.stock[t.id] || 0;
                      const added = cupToppings.includes(t.id);
                      return (
                        <div key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <button
                            disabled={added}
                            onClick={() => handleAddTopping(t)}
                            className={`inox-tray ${added ? 'inox-tray-active' : qty === 0 ? 'inox-tray-empty' : ''}`}
                            style={{ width: '100%' }}
                          >
                            <span style={{ position: 'absolute', top: 3, right: 5, fontSize: 10, fontWeight: 800, color: qty === 0 ? '#dc2626' : '#334155' }}>x{qty}</span>
                            <div style={{ fontSize: 28, lineHeight: 1.1 }}>{t.icon}</div>
                            <div style={{ fontSize: 10.5, fontWeight: 800, color: '#0f172a', marginTop: 3 }}>{t.short}</div>
                          </button>
                          {qty === 0 && (
                            <button onClick={() => handleUrgentRestock(t)} style={{ padding: '2px 3px', borderRadius: 5, border: 'none', background: '#dc2626', color: '#fff', fontSize: 9, fontWeight: 700, cursor: 'pointer' }}>
                              ⚡ Gấp {formatVND(t.urgentPrice)}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ background: '#fffbeb', borderLeft: '4px solid #f97316', borderRadius: 8, padding: '9px 12px', fontSize: 12.5, fontWeight: 600, color: '#7c2d12' }}>
            📢 {statusBanner}
          </div>
        </main>
      )}

      {/* PHÁ SẢN */}
      {phase === 'bankrupt' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '3px solid #dc2626', borderRadius: 18, padding: 24, textAlign: 'center' }}>
          <ChibiCustomer isBoss mood="shocked" size={130} />
          <h2 style={{ fontSize: 23, margin: '8px 0', color: '#b91c1c' }}>💸 PHÁ SẢN Ở NGÀY {game.day}!</h2>
          <p style={{ fontSize: 14, color: '#431407', lineHeight: 1.6, maxWidth: 480, margin: '0 auto 16px' }}>
            Quỹ của bạn đã cạn ({formatVND(game.money)}). Rút kinh nghiệm làm đúng tem bill kẻo khách chửi không trả tiền nha!
          </p>
          <button onClick={handleResetAll} style={{ padding: '12px 24px', borderRadius: 12, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>
            🔄 Mở Quán Lại Từ Đầu
          </button>
        </section>
      )}

      {phase === 'summary' && (
        <DaySummaryModal
          day={game.day}
          money={game.money}
          avgRating={avgRating}
          dayReviews={dayReviews}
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
          onBuyFlavor={handleBuyFlavor}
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

const statPill = { background: 'rgba(255,255,255,0.2)', padding: '5px 10px', borderRadius: 99, fontSize: 12.5, fontWeight: 800 };
const miniBtn = { flex: 1, padding: '8px 6px', borderRadius: 8, border: 'none', fontWeight: 800, fontSize: 12, cursor: 'pointer' };
const kickBtn = { padding: '5px 11px', borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' };
