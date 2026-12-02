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
  RANDOM_SHOP_NAMES,
  SAVE_KEY,
  SCOLD_QUOTES,
  TOPPINGS,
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
  const [phase, setPhase] = useState(() => (loadSavedState().shopName ? 'prep' : 'naming'));
  const [nameInput, setNameInput] = useState(() => loadSavedState().shopName || '');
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

  const [drinkCat, setDrinkCat] = useState('milktea');

  // State ly đang pha (Gọn 4 bước: Rót bình -> Đá -> Topping -> Giao)
  const [cupFlavor, setCupFlavor] = useState('classic');
  const [pourLevel, setPourLevel] = useState(0);
  const [isPouring, setIsPouring] = useState(false);
  const [cupIce, setCupIce] = useState(0);
  const [cupToppings, setCupToppings] = useState([]);

  const [checkingBank, setCheckingBank] = useState(false);
  const [bankVerified, setBankVerified] = useState(false);

  const [urbanAlert, setUrbanAlert] = useState(0);
  const urbanTriggeredRef = useRef(false);

  const pourRafRef = useRef(null);
  const pourLastTsRef = useRef(null);
  const pourTickCounterRef = useRef(0);
  const usedTankForCurrentCupRef = useRef(false);

  const avgRating = game.ratingCount > 0 ? game.ratingSum / game.ratingCount : 5.0;
  const displayShopName = game.shopName || 'Tiệm Trà Sữa Chibi';

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    } catch {
      // ignore
    }
  }, [game]);

  const resetCup = useCallback(() => {
    setPourLevel(0);
    setCupIce(0);
    setCupToppings([]);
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
    const lowRatingPenalty = avgRating < 3.2 ? 0.22 : 0;
    const walkAwayRate =
      priceInfo.walkAwayChance + (game.hasSign ? 0 : 0.16) + (game.trendingBuff < 0 ? 0.12 : 0) + lowRatingPenalty;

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

    const wantIce = ICE_LEVELS[Math.floor(Math.random() * ICE_LEVELS.length)].level;

    // Giảm tỷ lệ khách lừa bill giả cho đỡ ức chế
    const isTransfer = !archetype.isAppOrder && (archetype.highTransferRisk ? Math.random() < 0.45 : Math.random() < 0.15);
    const isFakeTransfer = isTransfer && (archetype.highTransferRisk ? Math.random() < 0.4 : Math.random() < 0.22);

    resetCup();
    setCustomerMood('happy');
    setCustomer({
      archetype,
      walkedAway: false,
      quote: archetype.quotes[Math.floor(Math.random() * archetype.quotes.length)],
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
    setStatusBanner(`${displayShopName} mở bán Ngày ${game.day}! Đè vòi rót 70% -> Đá -> Topping -> Giao!`);
  };

  const finishShift = useCallback(() => {
    setIsPouring(false);
    setCustomer(null);
    setUrbanAlert(0);

    // Giảm xác suất biến cố cuối ngày xuống 22% (ít bị trừ tiền bất ngờ hơn)
    let pickedEvent = null;
    if (Math.random() < 0.22) {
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
      // Giảm tần suất QTE đô thị (chỉ 1.5%/giây, tối đa 1 lần/ca)
      if (!urbanTriggeredRef.current && game.hasSign && Math.random() < 0.015) {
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
    if (!game.hasSign) delay *= 1.3;
    if (game.trendingBuff > 0) delay *= 0.7;
    if (game.trendingBuff < 0 || avgRating < 3.2) delay *= 1.3;

    const t = setTimeout(() => spawnCustomer(), Math.max(850, delay * 0.45));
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
            addReview(prev.archetype.name, 1, 'Chờ lâu quá chưa có nước, bỏ về luôn!');
            setStatusBanner(`${prev.archetype.name} chờ lâu quá nên đánh giá 1⭐ rồi bỏ đi!`);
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
    }, 1400);
  };

  const handleKickScammer = () => {
    sound.playWin();
    setStatusBanner('Đã tống cổ kẻ dùng bill giả, bảo toàn ly nước!');
    setCustomer(null);
    resetCup();
  };

  const handleServeCup = () => {
    if (!customer || customer.walkedAway) return;

    const baseCost = GAME_CONSTANTS.BASE_CUP_COST;
    const cupPrice = game.price;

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

    const minZone = game.upgrades.smooth_tap ? GAME_CONSTANTS.TARGET_POUR_MIN - 3 : GAME_CONSTANTS.TARGET_POUR_MIN;
    const maxZone = game.upgrades.smooth_tap ? GAME_CONSTANTS.TARGET_POUR_MAX + 3 : GAME_CONSTANTS.TARGET_POUR_MAX;

    const errors = [];
    if (cupFlavor !== customer.wantFlavor) errors.push(`sai vị (${FLAVORS[customer.wantFlavor].short})`);
    if (cupIce !== customer.wantIce) errors.push('sai mức đá');

    const toppingsMatch =
      customer.wantToppings.every((t) => cupToppings.includes(t)) &&
      cupToppings.length === customer.wantToppings.length;
    if (!toppingsMatch) errors.push('sai/thiếu topping');

    const pourOk = pourLevel >= minZone && pourLevel <= maxZone;
    if (pourLevel < 45 || pourLevel > 90) {
      errors.push('rót nước quá lệch vạch 70%');
    }

    // LÀM SAI -> KHÁCH CHỬI, KHÔNG TRẢ TIỀN (0đ) & ĐÁNH GIÁ 1⭐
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
      setStatusBanner(`💢 ${customer.archetype.name} CHỬI & KHÔNG TRẢ TIỀN (0đ): "${scold}" [${reasonText}] -> 1⭐!`);
      setCustomer(null);
      resetCup();
      return;
    }

    const stars = pourOk ? 5 : 4;
    const flavorBonus = FLAVORS[cupFlavor]?.bonusTip || 0;
    let tip = stars === 5 ? 8000 + flavorBonus : 2000;
    let trendMsg = '';

    if (customer.archetype.isReviewer && stars === 5) {
      setGame((prev) => ({ ...prev, trendingBuff: 1 }));
      tip += 15000;
      trendMsg = ` 🔥 Vy Review khen ${displayShopName} 5⭐ -> LÊN XU HƯỚNG!`;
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

  const handleSaveShopName = () => {
    const cleaned = nameInput.trim() || 'Tiệm Trà Sữa Chibi';
    setGame((prev) => ({ ...prev, shopName: cleaned }));
    setNameInput(cleaned);
    setPhase('prep');
  };

  const handleRandomName = () => {
    const picked = RANDOM_SHOP_NAMES[Math.floor(Math.random() * RANDOM_SHOP_NAMES.length)];
    setNameInput(picked);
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
    setNameInput('');
    setPhase('naming');
    setDaySummary(EMPTY_SUMMARY);
    setDayReviews([]);
    setEodEvent(null);
    setCustomer(null);
    resetCup();
  };

  const autoDetectedFake = Boolean(customer && customer.isTransfer && customer.isFakeTransfer && game.upgrades.transfer_speaker);

  return (
    <div style={{ maxWidth: 880, margin: '0 auto', padding: '10px 10px 30px' }}>
      {/* HEADER */}
      <header
        style={{
          background: 'linear-gradient(90deg, #fb923c, #f97316)',
          borderRadius: 15,
          padding: '10px 14px',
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
          <div style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.92 }}>TIỆM TRÀ SỮA CHIBI · VÔ HẠN NGÀY</div>
          <h1 style={{ margin: '1px 0 0', fontSize: 19 }}>🧋 {displayShopName}</h1>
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

      {/* MÀN HÌNH ĐẶT TÊN QUÁN */}
      {phase === 'naming' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '3px solid #fb923c', borderRadius: 18, padding: 24, textAlign: 'center', maxWidth: 480, margin: '24px auto' }}>
          <ChibiCustomer isBoss mood="happy" size={120} />
          <h2 style={{ margin: '8px 0 6px', fontSize: 22, color: '#7c2d12' }}>Đặt Tên Quán Trà Sữa Của Bạn</h2>
          <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#9a3412' }}>
            Tên quán sẽ hiện trên bảng hiệu và sổ đánh giá của khách hàng!
          </p>
          <input
            type="text"
            maxLength={32}
            placeholder="Ví dụ: Trà Sữa Cô Ba..."
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSaveShopName(); }}
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: 10,
              border: '2px solid #fdba74',
              fontSize: 15,
              fontWeight: 700,
              color: '#431407',
              marginBottom: 10,
              outline: 'none',
            }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleRandomName} style={{ flex: 1, padding: '11px', borderRadius: 10, border: '2px solid #fb923c', background: '#ffedd5', color: '#9a3412', fontWeight: 800, cursor: 'pointer' }}>
              🎲 Gợi ý tên
            </button>
            <button onClick={handleSaveShopName} style={{ flex: 1.4, padding: '11px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>
              Khai Trương Quán →
            </button>
          </div>
        </section>
      )}

      {/* CẢNH BÁO QTE ĐÔ THỊ */}
      {urbanAlert > 0 && phase === 'playing' && (
        <div className="siren-box" style={{ background: '#fef2f2', border: '3px solid #ef4444', borderRadius: 14, padding: '10px 14px', marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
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

      {/* MÀN HÌNH CHUẨN BỊ ĐẦU NGÀY */}
      {phase === 'prep' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '2px solid #fed7aa', borderRadius: 18, padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 14 }}>
            <ChibiCustomer isBoss mood={game.hasSign ? 'happy' : 'shocked'} size={96} />
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: 19 }}>{displayShopName} — Ngày {game.day}</h2>
                <button
                  onClick={() => { setNameInput(displayShopName); setPhase('naming'); }}
                  style={{ padding: '3px 8px', borderRadius: 7, border: '1px solid #fdba74', background: '#fff7ed', color: '#9a3412', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                >
                  ✏️ Đổi tên
                </button>
              </div>
              <div style={{ fontSize: 13, color: '#78350f', lineHeight: 1.5, marginTop: 4 }}>
                {!game.hasSign && <div style={{ color: '#dc2626', fontWeight: 700 }}>⚠️ Đang mất bảng hiệu! Hãy vào Shop làm lại.</div>}
                {avgRating < 3.2 && <div style={{ color: '#b91c1c', fontWeight: 700 }}>⚠️ Đánh giá đang thấp ({avgRating.toFixed(1)}⭐), khách sẽ hơi vắng!</div>}
                Làm sai order khách sẽ chửi, đánh giá 1⭐ và không trả tiền!
              </div>
            </div>
          </div>

          {/* Set giá (Ẩn gợi ý) */}
          <div style={{ background: '#fff7ed', border: '2px solid #fdba74', borderRadius: 14, padding: 14, marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ fontSize: 14.5 }}>🏷️ Set giá bán mỗi ly:</strong>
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

          {game.recentReviews && game.recentReviews.length > 0 && (
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '8px 12px', marginBottom: 14, fontSize: 12 }}>
              <div style={{ fontWeight: 800, color: '#92400e', marginBottom: 3 }}>💬 Đánh giá gần đây:</div>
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

      {/* MÀN HÌNH ĐANG BÁN HÀNG (GỌN - NHANH - FULL TOPPING) */}
      {phase === 'playing' && (
        <main>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', border: '1px solid #fed7aa', borderRadius: 12, padding: '6px 12px', marginBottom: 10, fontSize: 12.5, fontWeight: 700 }}>
            <span>⏱️ Còn: <strong style={{ color: timeLeft <= 12 ? '#dc2626' : '#ea580c' }}>{timeLeft}s</strong></span>
            <span>🏷️ Giá: {formatVND(game.price)}</span>
            <span>✅ {daySummary.cupsSold} đúng · 💢 {daySummary.cupsRejected} sai</span>
          </div>

          {/* KHU VỰC KHÁCH + TEM BILL GỌN */}
          <div style={{ background: 'linear-gradient(180deg, #fffbeb 0%, #ffedd5 100%)', border: '2px solid #fdba74', borderRadius: 14, padding: 10, marginBottom: 10, minHeight: 126, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {customer ? (
              <>
                <div style={{ textAlign: 'center' }}>
                  <ChibiCustomer archetype={customer.archetype} mood={customerMood} size={88} />
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#7c2d12' }}>{customer.archetype.name}</div>
                </div>

                <div style={{ flex: 1, minWidth: 210 }}>
                  <div style={{ fontSize: 12.5, fontStyle: 'italic', marginBottom: 5, color: '#431407' }}>“{customer.quote}”</div>

                  {!customer.walkedAway && (
                    <div className="receipt-ticket">
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, marginBottom: 3 }}>
                        <span style={{ color: '#c2410c', fontSize: 13 }}>{FLAVORS[customer.wantFlavor].name}</span>
                        <span>{customer.isAppOrder ? '📱 APP (-20%)' : '🧾 ORDER'}</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 11.5, fontWeight: 800 }}>
                        <span>🧊 {ICE_LEVELS.find((i) => i.level === customer.wantIce)?.label}</span>
                        <span>•</span>
                        <span>
                          {customer.wantToppings.map((tid) => {
                            const t = TOPPINGS.find((x) => x.id === tid);
                            return `${t.icon}${t.short}`;
                          }).join(' + ')}
                        </span>
                      </div>
                    </div>
                  )}

                  {!customer.walkedAway && (
                    <div style={{ height: 6, background: '#fed7aa', borderRadius: 99, overflow: 'hidden', marginTop: 6 }}>
                      <div style={{ height: '100%', width: `${(customer.patienceLeft / customer.maxPatience) * 100}%`, background: customer.patienceLeft <= 8 ? '#ef4444' : '#22c55e', transition: 'width 0.4s linear' }} />
                    </div>
                  )}

                  {!customer.walkedAway && customer.isTransfer && (
                    <div style={{ marginTop: 6, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      {autoDetectedFake ? (
                        <>
                          <span style={{ fontSize: 11.5, fontWeight: 800, color: '#dc2626' }}>🔊 Loa báo: BILL GIẢ!</span>
                          <button onClick={handleKickScammer} style={kickBtn}>Đuổi khách lừa đảo!</button>
                        </>
                      ) : bankVerified && customer.isFakeTransfer ? (
                        <button onClick={handleKickScammer} style={kickBtn}>🚫 Đuổi kẻ dùng bill giả!</button>
                      ) : !bankVerified && !game.upgrades.transfer_speaker ? (
                        <button disabled={checkingBank} onClick={handleCheckBank} style={{ padding: '4px 10px', borderRadius: 7, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: 11.5, cursor: 'pointer' }}>
                          {checkingBank ? 'Đang check...' : '🔍 Check app ngân hàng'}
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

          {/* QUẦY PHA CHẾ: LY NHỎ GỌN + BÌNH NƯỚC + FULL KHAY INOX */}
          <div style={{ background: '#ffffff', border: '2px solid #fed7aa', borderRadius: 16, padding: 12, marginBottom: 10 }}>
            {/* Hàng trên: Ly nhỏ gọn bên trái + Bình nước có vòi bên phải */}
            <div style={{ display: 'grid', gridTemplateColumns: '190px 1fr', gap: 12, alignItems: 'center', marginBottom: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}>
                <MilkTeaCup
                  flavorId={cupFlavor}
                  fillPercent={pourLevel}
                  iceLevel={cupIce}
                  toppings={cupToppings}
                  isPouring={isPouring}
                  smoothTap={game.upgrades.smooth_tap}
                />
                <div style={{ display: 'flex', gap: 6, width: '100%' }}>
                  <button onClick={resetCup} style={{ flex: 0.8, padding: '7px 4px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#475569', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>
                    🗑️ Đổ
                  </button>
                  <button disabled={!customer || customer.walkedAway} onClick={handleServeCup} style={{ flex: 1.6, padding: '8px 6px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontSize: 12.5, fontWeight: 800, cursor: 'pointer' }}>
                    ✅ Giao Ly
                  </button>
                </div>
              </div>

              {/* Dãy bình nước có vòi (3 nhóm) */}
              <div>
                <div style={{ display: 'flex', gap: 5, marginBottom: 6 }}>
                  {DRINK_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setDrinkCat(c.id)}
                      style={{ flex: 1, padding: '5px 4px', borderRadius: 8, border: 'none', fontSize: 11, fontWeight: 800, cursor: 'pointer', background: drinkCat === c.id ? '#ea580c' : '#ffedd5', color: drinkCat === c.id ? '#fff' : '#7c2d12' }}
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
            </div>

            {/* Hàng dưới: SHOW FULL TẤT CẢ TOPPING ĐÃ MỞ TRÊN KHAY INOX (Không cần đổi tab) */}
            <div className="inox-counter">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))', gap: 6 }}>
                {/* Khay Đá */}
                <button onClick={handleAddIce} className="inox-tray">
                  <span style={{ position: 'absolute', top: 3, right: 5, fontSize: 10, fontWeight: 800, color: '#0369a1' }}>{cupIce}/3</span>
                  <div style={{ fontSize: 26, lineHeight: 1.1 }}>🧊</div>
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: '#0f172a', marginTop: 3 }}>
                    {cupIce === 0 ? 'Đá viên' : ICE_LEVELS[cupIce - 1].label}
                  </div>
                </button>

                {/* Show FULL toàn bộ topping đã mở khóa */}
                {TOPPINGS.filter((t) => game.unlockedToppings[t.id]).map((t) => {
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
                        <div style={{ fontSize: 26, lineHeight: 1.1 }}>{t.icon}</div>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#0f172a', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                          {t.short}
                        </div>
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

          <div style={{ background: '#fffbeb', borderLeft: '4px solid #f97316', borderRadius: 8, padding: '9px 12px', fontSize: 12.5, fontWeight: 600, color: '#7c2d12' }}>
            📢 {statusBanner}
          </div>
        </main>
      )}

      {/* PHÁ SẢN */}
      {phase === 'bankrupt' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '3px solid #dc2626', borderRadius: 18, padding: 24, textAlign: 'center' }}>
          <ChibiCustomer isBoss mood="shocked" size={125} />
          <h2 style={{ fontSize: 23, margin: '8px 0', color: '#b91c1c' }}>💸 {displayShopName} PHÁ SẢN Ở NGÀY {game.day}!</h2>
          <p style={{ fontSize: 14, color: '#431407', lineHeight: 1.6, maxWidth: 480, margin: '0 auto 16px' }}>
            Quỹ của bạn đã cạn ({formatVND(game.money)}). Rút kinh nghiệm pha chuẩn và bớt sa đà sới bài nha!
          </p>
          <button onClick={handleResetAll} style={{ padding: '12px 24px', borderRadius: 12, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>
            🔄 Mở Quán Lại Từ Đầu
          </button>
        </section>
      )}

      {phase === 'summary' && (
        <DaySummaryModal
          shopName={displayShopName}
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
const kickBtn = { padding: '4px 10px', borderRadius: 7, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' };
