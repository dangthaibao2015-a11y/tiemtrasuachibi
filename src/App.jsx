import React, { useCallback, useEffect, useRef, useState } from 'react';
import ChibiCustomer from './components/ChibiCustomer';
import DaySummaryModal from './components/DaySummaryModal';
import GamblingModal from './components/GamblingModal';
import MilkTeaCup from './components/MilkTeaCup';
import MilkTeaDispenser from './components/MilkTeaDispenser';
import PriceMenuModal from './components/PriceMenuModal';
import ReviewsModal from './components/ReviewsModal';
import ShopModal from './components/ShopModal';
import {
  CUSTOMER_ARCHETYPES,
  DRINK_CATEGORIES,
  EXPENSIVE_QUOTES,
  FLAVORS,
  GAME_CONSTANTS,
  ICE_LEVELS,
  GOOD_4STAR_QUOTES,
  PRAISE_QUOTES,
  RANDOM_EOD_EVENTS,
  RANDOM_SHOP_NAMES,
  SAVE_KEY,
  SCOLD_QUOTES,
  TIMEOUT_QUOTES,
  TOPPINGS,
  createInitialGameState,
  formatTimeMMSS,
  formatVND,
  evaluatePriceRatio,
} from './data/gameConfig';
import { sound } from './utils/sound';

const EMPTY_SUMMARY = {
  cupsSold: 0,
  cupsRejected: 0,
  revenue: 0,
  toppingRevenue: 0,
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
      flavorPrices: { ...base.flavorPrices, ...(parsed.flavorPrices || {}) },
      toppingPrices: { ...base.toppingPrices, ...(parsed.toppingPrices || {}) },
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
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [showGambling, setShowGambling] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const [muted, setMuted] = useState(false);

  const [timeLeft, setTimeLeft] = useState(GAME_CONSTANTS.SHIFT_DURATION_SEC);
  const [customer, setCustomer] = useState(null);
  const [customerMood, setCustomerMood] = useState('happy');
  const [statusBanner, setStatusBanner] = useState('Sẵn sàng mở quán! Kiểm tra kho topping và set giá bán nhé.');
  const [daySummary, setDaySummary] = useState(EMPTY_SUMMARY);
  const [dayReviews, setDayReviews] = useState([]);
  const [eodEvent, setEodEvent] = useState(null);

  const [drinkCat, setDrinkCat] = useState('milktea');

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
  const unlockedFlavorList = Object.values(FLAVORS).filter((f) => game.unlockedFlavors[f.id]);
  const avgMenuPrice =
    unlockedFlavorList.length > 0
      ? Math.round(
          unlockedFlavorList.reduce((acc, f) => acc + (game.flavorPrices?.[f.id] ?? f.defaultPrice ?? 32000), 0) /
            unlockedFlavorList.length
        )
      : 32000;
  const avgMenuRatio =
    unlockedFlavorList.length > 0
      ? unlockedFlavorList.reduce((acc, f) => {
          const p = game.flavorPrices?.[f.id] ?? f.defaultPrice ?? 32000;
          const m = f.marketPrice || f.defaultPrice || 32000;
          return acc + p / m;
        }, 0) / unlockedFlavorList.length
      : 1.0;
  const displayShopName = game.shopName || 'Tiệm Trà Sữa Chibi';
  const unrepliedCount = (game.recentReviews || []).filter((r) => !r.reply).length;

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
    const newRev = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      customer: customerName,
      stars,
      text,
      reply: null,
      effectNote: null,
    };
    setDayReviews((prev) => [newRev, ...prev]);
    setGame((prev) => ({
      ...prev,
      ratingSum: prev.ratingSum + stars,
      ratingCount: prev.ratingCount + 1,
      recentReviews: [newRev, ...(prev.recentReviews || [])].slice(0, 20),
    }));
  }, []);

  const handleReplyReview = (reviewId, replyText, mode) => {
    setGame((prev) => {
      const target = (prev.recentReviews || []).find((r) => r.id === reviewId);
      if (!target || target.reply) return prev;

      let starDelta = 0;
      let moneyDelta = 0;
      let trendDelta = prev.trendingBuff;
      let effectNote = 'Đã phản hồi khách hàng.';

      if (mode === 'refund') {
        moneyDelta = -25000;
        const newStars = Math.max(target.stars, 4);
        starDelta = newStars - target.stars;
        effectNote = `Khách vui vẻ sửa thành ${newStars}⭐ (-25.000đ hoàn tiền)`;
      } else if (mode === 'apologize') {
        if (Math.random() < 0.65) {
          const newStars = Math.min(5, target.stars + 2);
          starDelta = newStars - target.stars;
          effectNote = `Khách nguôi giận, nâng lên ${newStars}⭐!`;
        } else {
          effectNote = 'Khách đã đọc lời xin lỗi của quán.';
        }
      } else if (mode === 'clapback') {
        if (Math.random() < 0.35) {
          trendDelta = 1;
          effectNote = '🔥 Drama khẩu chiến viral, ngày mai khách tò mò kéo tới đông!';
        } else {
          trendDelta = -1;
          effectNote = '📉 Khách bóc phốt thêm, ngày mai quán hơi vắng!';
        }
      } else if (mode === 'thank' || mode === 'custom') {
        effectNote = 'Khách rất thích thái độ thân thiện của chủ quán!';
      }

      const updatedReviews = (prev.recentReviews || []).map((r) =>
        r.id === reviewId
          ? { ...r, stars: r.stars + starDelta, reply: replyText, effectNote }
          : r
      );

      return {
        ...prev,
        money: prev.money + moneyDelta,
        ratingSum: prev.ratingSum + starDelta,
        trendingBuff: trendDelta,
        recentReviews: updatedReviews,
      };
    });
  };

  const spawnCustomer = useCallback(() => {
    const availableFlavors = Object.values(FLAVORS).filter((f) => game.unlockedFlavors[f.id]);
    // Khách ưu tiên chọn các món có giá hợp lý hơn món bị hét giá quá cao
    const weightedFlavors = [];
    availableFlavors.forEach((f) => {
      const p = game.flavorPrices?.[f.id] ?? f.defaultPrice ?? 32000;
      const m = f.marketPrice || f.defaultPrice || 32000;
      const r = p / m;
      const weight = r <= 1.15 ? 4 : r <= 1.35 ? 2 : 1;
      for (let w = 0; w < weight; w++) weightedFlavors.push(f);
    });
    const wantFlavorObj =
      weightedFlavors[Math.floor(Math.random() * weightedFlavors.length)] || availableFlavors[0] || FLAVORS.classic;

    const drinkPrice = game.flavorPrices?.[wantFlavorObj.id] ?? wantFlavorObj.defaultPrice ?? 32000;
    const marketDrinkPrice = wantFlavorObj.marketPrice || wantFlavorObj.defaultPrice || 32000;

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

    const toppingSum = wantToppings.reduce((s, tid) => s + (game.toppingPrices?.[tid] ?? 7000), 0);
    const marketToppingSum = wantToppings.reduce((s, tid) => {
      const tObj = TOPPINGS.find((x) => x.id === tid);
      return s + (tObj?.marketPrice ?? 7000);
    }, 0);

    const totalOrderPrice = drinkPrice + toppingSum;
    const fairOrderPrice = marketDrinkPrice + marketToppingSum;
    const priceRatio = totalOrderPrice / fairOrderPrice;

    const priceInfo = evaluatePriceRatio(priceRatio);
    const lowRatingPenalty = avgRating < 3.2 ? 0.22 : 0;
    const walkAwayRate = Math.min(
      0.99,
      priceInfo.walkAwayChance + (game.hasSign ? 0 : 0.16) + (game.trendingBuff < 0 ? 0.12 : 0) + lowRatingPenalty
    );

    let pool = CUSTOMER_ARCHETYPES;
    if (priceRatio <= 0.95) {
      pool = [CUSTOMER_ARCHETYPES[0], CUSTOMER_ARCHETYPES[0], CUSTOMER_ARCHETYPES[2], CUSTOMER_ARCHETYPES[1], CUSTOMER_ARCHETYPES[4]];
    } else if (priceRatio > 1.35) {
      pool = [CUSTOMER_ARCHETYPES[0], CUSTOMER_ARCHETYPES[1], CUSTOMER_ARCHETYPES[1], CUSTOMER_ARCHETYPES[4], CUSTOMER_ARCHETYPES[3]];
    }
    const archetype = pool[Math.floor(Math.random() * pool.length)];

    // TikToker chịu chi hơn khách thường một chút (+15% biên độ), nhưng hét giá quá cao vẫn bỏ đi
    const effectiveWalkAway = archetype.isReviewer
      ? priceRatio > 1.45
        ? Math.min(0.88, walkAwayRate * 0.85)
        : 0.08
      : walkAwayRate;

    if (priceRatio > 1.15 && Math.random() < effectiveWalkAway) {
      const complain = EXPENSIVE_QUOTES[Math.floor(Math.random() * EXPENSIVE_QUOTES.length)];
      setCustomer({
        archetype,
        walkedAway: true,
        quote: complain,
        patienceLeft: 3,
        maxPatience: 3,
      });
      setCustomerMood('expensive');
      setStatusBanner(`${archetype.name} thấy ${wantFlavorObj.short} tổng ${formatVND(totalOrderPrice)} mắc quá nên quay xe bỏ đi!`);
      return;
    }

    const wantIce = ICE_LEVELS[Math.floor(Math.random() * ICE_LEVELS.length)].level;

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
      patienceLeft: GAME_CONSTANTS.CUSTOMER_PATIENCE_SEC,
      maxPatience: GAME_CONSTANTS.CUSTOMER_PATIENCE_SEC,
    });
  }, [avgRating, game.flavorPrices, game.hasSign, game.toppingPrices, game.trendingBuff, game.unlockedFlavors, game.unlockedToppings, resetCup]);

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
    setStatusBanner(`Mở bán Ngày ${game.day}! Nhấn ĐÈ vào bình nước đúng vị để rót tới 70% -> Đá -> Topping -> Giao!`);
  };

  const finishShift = useCallback(() => {
    setIsPouring(false);
    setCustomer(null);
    setUrbanAlert(0);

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
      if (!urbanTriggeredRef.current && game.hasSign && Math.random() < 0.008) {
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
    const priceInfo = evaluatePriceRatio(avgMenuRatio);
    let delay = priceInfo.spawnMs;
    if (!game.hasSign) delay *= 1.3;
    if (game.trendingBuff > 0) delay *= 0.7;
    if (game.trendingBuff < 0 || avgRating < 3.2) delay *= 1.3;

    const actualDelay = priceInfo.tier === 'skyhigh' ? delay : Math.max(850, delay * 0.55);
    const t = setTimeout(() => spawnCustomer(), actualDelay);
    return () => clearTimeout(t);
  }, [avgMenuRatio, avgRating, customer, game.hasSign, game.trendingBuff, phase, spawnCustomer]);

  useEffect(() => {
    if (phase !== 'playing' || !customer) return;
    const t = setInterval(() => {
      setCustomer((prev) => {
        if (!prev) return null;
        const nextP = prev.patienceLeft - 1;
        if (nextP <= 0) {
          if (!prev.walkedAway) {
            sound.playFail();
            const timeoutMsg = TIMEOUT_QUOTES[Math.floor(Math.random() * TIMEOUT_QUOTES.length)];
            addReview(prev.archetype.name, 1, timeoutMsg);
            setStatusBanner(`${prev.archetype.name} chờ lâu quá nên đánh giá 1⭐ rồi bỏ đi!`);
          }
          return null;
        }
        if (!prev.walkedAway && nextP <= prev.maxPatience * 0.3) setCustomerMood('angry');
        else if (!prev.walkedAway && nextP <= prev.maxPatience * 0.6) setCustomerMood('waiting');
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
    const cupPrice = game.flavorPrices?.[customer.wantFlavor] ?? FLAVORS[customer.wantFlavor]?.defaultPrice ?? 32000;
    const toppingTotal = customer.wantToppings.reduce((sum, tid) => sum + (game.toppingPrices?.[tid] ?? 7000), 0);
    const totalBill = cupPrice + toppingTotal;

    if (customer.isTransfer && customer.isFakeTransfer && !bankVerified && !game.upgrades.transfer_speaker) {
      sound.playFail();
      setGame((prev) => ({ ...prev, money: prev.money - baseCost }));
      setDaySummary((prev) => ({
        ...prev,
        ingredientCost: prev.ingredientCost + baseCost,
        scamLoss: prev.scamLoss + totalBill,
      }));
      setStatusBanner(`BỊ LỪA RỒI! ${customer.archetype.name} đưa bill giả rồi chuồn mất! Mất trắng ${formatVND(totalBill)}!`);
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

    const appFee = customer.isAppOrder ? Math.round(totalBill * GAME_CONSTANTS.APP_COMMISSION_RATE) : 0;
    const netEarned = totalBill + tip - appFee - baseCost;

    sound.playTingTing();
    const praise = stars === 5 ? PRAISE_QUOTES[Math.floor(Math.random() * PRAISE_QUOTES.length)] : GOOD_4STAR_QUOTES[Math.floor(Math.random() * GOOD_4STAR_QUOTES.length)];
    addReview(customer.archetype.name, stars, praise);

    setGame((prev) => ({ ...prev, money: prev.money + netEarned }));
    setDaySummary((prev) => ({
      ...prev,
      cupsSold: prev.cupsSold + 1,
      revenue: prev.revenue + cupPrice,
      toppingRevenue: prev.toppingRevenue + toppingTotal,
      tips: prev.tips + tip,
      appFee: prev.appFee + appFee,
      ingredientCost: prev.ingredientCost + baseCost,
    }));

    setStatusBanner(
      `✅ Giao chuẩn ${stars}⭐! Thu ${formatVND(totalBill)} (Ly ${formatVND(cupPrice)} + Topping ${formatVND(toppingTotal)})${tip > 0 ? ` + Tip ${formatVND(tip)}` : ''}${appFee > 0 ? ` (-${formatVND(appFee)} phí App)` : ''}.${trendMsg}`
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

  const hasAnyDrinkLeft = Object.keys(game.unlockedFlavors).some(
    (fid) => game.unlockedFlavors[fid] && (game.tankLevels?.[fid] || 0) > 0
  );
  const hasAnyToppingLeft = TOPPINGS.some(
    (t) => game.unlockedToppings[t.id] && (game.stock?.[t.id] || 0) > 0
  );
  const isTrulyBankrupt = game.money <= 0 && (!hasAnyDrinkLeft || !hasAnyToppingLeft);

  const handleNextDay = () => {
    if (isTrulyBankrupt) {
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
    <div className="app-shell">
      {/* HEADER GỌN CHO ĐIỆN THOẠI */}
      <header
        style={{
          background: 'linear-gradient(90deg, #fb923c, #f97316)',
          borderRadius: 14,
          padding: '8px 12px',
          color: '#fff',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 6,
          boxShadow: '0 6px 16px rgba(234, 88, 12, 0.22)',
          marginBottom: 8,
        }}
      >
        <h1 style={{ margin: 0, fontSize: 16 }}>🧋 {displayShopName}</h1>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <div style={statPill}>N.{game.day}</div>
          <button
            onClick={() => setShowReviews(true)}
            style={{ ...statPill, border: 'none', cursor: 'pointer', background: '#fef08a', color: '#713f12' }}
            title="Xem & trả lời đánh giá"
          >
            ⭐ {avgRating.toFixed(1)}{unrepliedCount > 0 ? ` (${unrepliedCount})` : ''}
          </button>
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
        <section className="pop-in" style={{ background: '#ffffff', border: '3px solid #fb923c', borderRadius: 16, padding: 20, textAlign: 'center', maxWidth: 460, margin: '18px auto' }}>
          <ChibiCustomer isBoss mood="happy" size={110} />
          <h2 style={{ margin: '8px 0 6px', fontSize: 20, color: '#7c2d12' }}>Đặt Tên Quán Trà Sữa</h2>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: '#9a3412' }}>
            Tên quán sẽ hiện trên bảng hiệu và sổ đánh giá của khách hàng!
          </p>
          <input
            type="text"
            maxLength={32}
            placeholder="Ví dụ: Trà Sữa Cô Ba..."
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSaveShopName(); }}
            style={{ width: '100%', padding: '11px 13px', borderRadius: 10, border: '2px solid #fdba74', fontSize: 15, fontWeight: 700, color: '#431407', marginBottom: 10, outline: 'none' }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleRandomName} style={{ flex: 1, padding: '10px', borderRadius: 10, border: '2px solid #fb923c', background: '#ffedd5', color: '#9a3412', fontWeight: 800, cursor: 'pointer' }}>
              🎲 Gợi ý
            </button>
            <button onClick={handleSaveShopName} style={{ flex: 1.5, padding: '10px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 14.5, cursor: 'pointer' }}>
              Khai Trương →
            </button>
          </div>
        </section>
      )}

      {/* CẢNH BÁO QTE ĐÔ THỊ */}
      {urbanAlert > 0 && phase === 'playing' && (
        <div className="siren-box" style={{ background: '#fef2f2', border: '3px solid #ef4444', borderRadius: 12, padding: '8px 12px', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 14, color: '#b91c1c' }}>🚨 ĐÔ THỊ ĐANG TỚI! ({urbanAlert}s)</div>
            <div style={{ fontSize: 11.5, color: '#7f1d1d' }}>Cất bảng hiệu gấp kẻo bị phạt {formatVND(GAME_CONSTANTS.URBAN_FINE)}!</div>
          </div>
          <button
            onClick={() => { setUrbanAlert(0); sound.playWin(); setStatusBanner('Phản xạ đỉnh cao! Đã cất bảng hiệu kịp!'); }}
            style={{ padding: '9px 12px', borderRadius: 9, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            Cất gấp!
          </button>
        </div>
      )}

      {/* MÀN HÌNH CHUẨN BỊ ĐẦU NGÀY */}
      {phase === 'prep' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '2px solid #fed7aa', borderRadius: 16, padding: 15 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <ChibiCustomer isBoss mood={game.hasSign ? 'happy' : 'shocked'} size={84} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: 17 }}>{displayShopName} — Ngày {game.day}</h2>
                <button
                  onClick={() => { setNameInput(displayShopName); setPhase('naming'); }}
                  style={{ padding: '2px 7px', borderRadius: 6, border: '1px solid #fdba74', background: '#fff7ed', color: '#9a3412', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                >
                  ✏️ Đổi tên
                </button>
              </div>
              <div style={{ fontSize: 12.5, color: '#78350f', lineHeight: 1.45, marginTop: 3 }}>
                {!game.hasSign && <div style={{ color: '#dc2626', fontWeight: 700 }}>⚠️ Đang mất bảng hiệu! Vào Shop làm lại nhé.</div>}
                1 ngày = <strong>5 phút</strong> · 1 ly = <strong>45 giây</strong> · Làm sai khách chửi & 0đ.
              </div>
            </div>
          </div>

          <div style={{ background: '#fff7ed', border: '2px solid #fdba74', borderRadius: 12, padding: 12, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14, color: '#7c2d12' }}>🏷️ Bảng Giá Menu (từng món)</div>
              <div style={{ fontSize: 12, color: '#9a3412', marginTop: 2 }}>
                Giá nước TB: <strong>{formatVND(avgMenuPrice)}</strong> · {unlockedFlavorList.length} món nước
              </div>
            </div>
            <button
              onClick={() => setShowPriceModal(true)}
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                border: 'none',
                background: '#ea580c',
                color: '#fff',
                fontWeight: 800,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              ✏️ Chỉnh Bảng Giá
            </button>
          </div>

          {game.recentReviews && game.recentReviews.length > 0 && (
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '8px 10px', marginBottom: 12, fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontWeight: 800, color: '#92400e' }}>💬 Đánh giá gần đây:</span>
                <button
                  onClick={() => setShowReviews(true)}
                  style={{ padding: '3px 8px', borderRadius: 7, border: 'none', background: '#7c3aed', color: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
                >
                  Trả lời ({unrepliedCount})
                </button>
              </div>
              {game.recentReviews.slice(0, 2).map((r, idx) => (
                <div key={idx} style={{ marginBottom: 2 }}>
                  {'⭐'.repeat(r.stars)} <strong>{r.customer}:</strong> “{r.text}”
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 8 }}>
            <button onClick={() => setShowShop(true)} style={{ padding: 12, borderRadius: 11, border: '2px solid #fb923c', background: '#ffedd5', color: '#9a3412', fontWeight: 800, fontSize: 13.5, cursor: 'pointer' }}>
              🛒 Chợ & Mở Món
            </button>
            <button onClick={startShift} style={{ padding: 12, borderRadius: 11, border: 'none', background: 'linear-gradient(90deg, #16a34a, #15803d)', color: '#fff', fontWeight: 800, fontSize: 14.5, cursor: 'pointer' }}>
              🚀 Mở Quán Bán Hàng!
            </button>
          </div>
        </section>
      )}

      {/* MÀN HÌNH BÁN HÀNG (TỐI ƯU MOBILE) */}
      {phase === 'playing' && (
        <main>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', background: '#ffffff', border: '1px solid #fed7aa', borderRadius: 10, padding: '5px 9px', marginBottom: 8, fontSize: 12, fontWeight: 700 }}>
            <span>⏱️ <strong style={{ color: timeLeft <= 20 ? '#dc2626' : '#ea580c' }}>{formatTimeMMSS(timeLeft)}</strong></span>
            <span>
              ✅ <strong style={{ color: '#16a34a' }}>{daySummary.cupsSold} ly</strong> · 💢 {daySummary.cupsRejected}
            </span>
            <button
              onClick={finishShift}
              style={{
                padding: '4px 9px',
                borderRadius: 7,
                border: 'none',
                background: '#dc2626',
                color: '#fff',
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              🚪 Đóng cửa ngay
            </button>
          </div>

          {/* KHU VỰC KHÁCH + ORDER GỌN */}
          <div className="customer-card">
            {customer ? (
              <>
                <div style={{ textAlign: 'center', flexShrink: 0 }}>
                  <ChibiCustomer archetype={customer.archetype} mood={customerMood} size={74} />
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#7c2d12', maxWidth: 78, lineHeight: 1.15 }}>
                    {customer.archetype.name}
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11.5, fontStyle: 'italic', marginBottom: 4, color: '#431407' }}>“{customer.quote}”</div>

                  {!customer.walkedAway && (
                    <div className="receipt-ticket">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, fontWeight: 800, marginBottom: 2 }}>
                        <span style={{ color: '#c2410c', fontSize: 12.5 }}>{FLAVORS[customer.wantFlavor].name}</span>
                        <span style={{ color: customer.patienceLeft <= 10 ? '#dc2626' : '#0f172a' }}>
                          {customer.patienceLeft}s
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: 11, fontWeight: 800 }}>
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
                    <div style={{ height: 5, background: '#fed7aa', borderRadius: 99, overflow: 'hidden', marginTop: 5 }}>
                      <div style={{ height: '100%', width: `${(customer.patienceLeft / customer.maxPatience) * 100}%`, background: customer.patienceLeft <= 10 ? '#ef4444' : '#22c55e', transition: 'width 0.4s linear' }} />
                    </div>
                  )}

                  {!customer.walkedAway && customer.isTransfer && (
                    <div style={{ marginTop: 5, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      {autoDetectedFake ? (
                        <>
                          <span style={{ fontSize: 11, fontWeight: 800, color: '#dc2626' }}>🔊 BILL GIẢ!</span>
                          <button onClick={handleKickScammer} style={kickBtn}>Đuổi ngay!</button>
                        </>
                      ) : bankVerified && customer.isFakeTransfer ? (
                        <button onClick={handleKickScammer} style={kickBtn}>🚫 Đuổi bill giả!</button>
                      ) : !bankVerified && !game.upgrades.transfer_speaker ? (
                        <button disabled={checkingBank} onClick={handleCheckBank} style={{ padding: '4px 9px', borderRadius: 7, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: 11, cursor: 'pointer' }}>
                          {checkingBank ? 'Đang check...' : '🔍 Check app CK'}
                        </button>
                      ) : (
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d' }}>✓ CK thật!</span>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div style={{ width: '100%', textAlign: 'center', color: '#9a3412', fontWeight: 600, fontSize: 13, padding: '14px 0' }}>
                Đang chờ khách hàng ghé quầy...
              </div>
            )}
          </div>

          {/* QUẦY PHA CHẾ GỌN CHO ĐIỆN THOẠI */}
          <div style={{ background: '#ffffff', border: '2px solid #fed7aa', borderRadius: 14, padding: 9, marginBottom: 8 }}>
            <div className="prep-station-top">
              {/* CỘT TRÁI: LY NHỎ GỌN + NÚT ĐỔ/GIAO */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                <MilkTeaCup
                  flavorId={cupFlavor}
                  fillPercent={pourLevel}
                  iceLevel={cupIce}
                  toppings={cupToppings}
                  isPouring={isPouring}
                  smoothTap={game.upgrades.smooth_tap}
                />
                <div style={{ display: 'flex', gap: 4, width: '100%' }}>
                  <button onClick={resetCup} style={{ flex: 0.75, padding: '7px 3px', borderRadius: 7, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#475569', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                    🗑️
                  </button>
                  <button disabled={!customer || customer.walkedAway} onClick={handleServeCup} style={{ flex: 2, padding: '7px 4px', borderRadius: 7, border: 'none', background: '#16a34a', color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>
                    ✅ Giao Ly
                  </button>
                </div>
              </div>

              {/* CỘT PHẢI: HƯỚNG DẪN RÓT + DÃY BÌNH CÓ VÒI */}
              <div style={{ minWidth: 0 }}>
                {/* HƯỚNG DẪN RÕ RÀNG NHẤN VÀO ĐÂU ĐỂ ĐỔ TRÀ SỮA */}
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: '#c2410c',
                    background: '#fff7ed',
                    border: '1px dashed #fb923c',
                    borderRadius: 7,
                    padding: '4px 7px',
                    marginBottom: 6,
                    textAlign: 'center',
                  }}
                >
                  👇 Nhấn ĐÈ vào bình nước bên dưới để rót (tới vạch 70%)
                </div>

                <div style={{ display: 'flex', gap: 4, marginBottom: 5 }}>
                  {DRINK_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setDrinkCat(c.id)}
                      style={{ flex: 1, padding: '4px 3px', borderRadius: 7, border: 'none', fontSize: 10.5, fontWeight: 800, cursor: 'pointer', background: drinkCat === c.id ? '#ea580c' : '#ffedd5', color: drinkCat === c.id ? '#fff' : '#7c2d12', whiteSpace: 'nowrap' }}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="dispenser-row">
                  {Object.values(FLAVORS)
                    .filter((f) => f.category === drinkCat)
                    .map((f) => (
                      <MilkTeaDispenser
                        key={f.id}
                        flavor={f}
                        unlocked={Boolean(game.unlockedFlavors[f.id])}
                        tankLeft={game.tankLevels[f.id] ?? GAME_CONSTANTS.TANK_MAX_USES}
                        activePouring={isPouring && cupFlavor === f.id}
                        highlightHint={Boolean(customer && !customer.walkedAway && pourLevel === 0 && customer.wantFlavor === f.id)}
                        onStartPour={handleStartPour}
                        onStopPour={() => setIsPouring(false)}
                        onRefillTank={handleRefillTank}
                      />
                    ))}
                </div>
              </div>
            </div>

            {/* FULL KHAY INOX ĐÁ & TOPPING */}
            <div className="inox-counter">
              <div className="inox-grid">
                <button onClick={handleAddIce} className="inox-tray">
                  <span style={{ position: 'absolute', top: 2, right: 4, fontSize: 9.5, fontWeight: 800, color: '#0369a1' }}>{cupIce}/3</span>
                  <div style={{ fontSize: 24, lineHeight: 1.1 }}>🧊</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                    {cupIce === 0 ? 'Đá viên' : ICE_LEVELS[cupIce - 1].label}
                  </div>
                </button>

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
                        <span style={{ position: 'absolute', top: 2, right: 4, fontSize: 9.5, fontWeight: 800, color: qty === 0 ? '#dc2626' : '#334155' }}>x{qty}</span>
                        <div style={{ fontSize: 24, lineHeight: 1.1 }}>{t.icon}</div>
                        <div style={{ fontSize: 9.5, fontWeight: 800, color: '#0f172a', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                          {t.short}
                        </div>
                      </button>
                      {qty === 0 && (
                        <button onClick={() => handleUrgentRestock(t)} style={{ padding: '2px', borderRadius: 5, border: 'none', background: '#dc2626', color: '#fff', fontSize: 8.5, fontWeight: 700, cursor: 'pointer' }}>
                          ⚡ Gấp
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ background: '#fffbeb', borderLeft: '4px solid #f97316', borderRadius: 8, padding: '7px 10px', fontSize: 12, fontWeight: 600, color: '#7c2d12' }}>
            📢 {statusBanner}
          </div>
        </main>
      )}

      {/* PHÁ SẢN */}
      {phase === 'bankrupt' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '3px solid #dc2626', borderRadius: 16, padding: 20, textAlign: 'center' }}>
          <ChibiCustomer isBoss mood="shocked" size={115} />
          <h2 style={{ fontSize: 21, margin: '8px 0', color: '#b91c1c' }}>💸 {displayShopName} PHÁ SẢN Ở NGÀY {game.day}!</h2>
          <p style={{ fontSize: 13.5, color: '#431407', lineHeight: 1.55, maxWidth: 460, margin: '0 auto 14px' }}>
            Quỹ của bạn đã cạn ({formatVND(game.money)}). Rút kinh nghiệm pha chuẩn và bớt sa đà sới bài nha!
          </p>
          <button onClick={handleResetAll} style={{ padding: '11px 22px', borderRadius: 11, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 14.5, cursor: 'pointer' }}>
            🔄 Mở Quán Lại Từ Đầu
          </button>
        </section>
      )}

      {phase === 'summary' && (
        <DaySummaryModal
          shopName={displayShopName}
          day={game.day}
          money={game.money}
          isBankrupt={isTrulyBankrupt}
          avgRating={avgRating}
          dayReviews={dayReviews}
          summary={daySummary}
          eodEvent={eodEvent}
          unrepliedCount={unrepliedCount}
          onOpenReviews={() => setShowReviews(true)}
          onOpenShop={() => setShowShop(true)}
          onOpenGambling={() => setShowGambling(true)}
          onNextDay={handleNextDay}
        />
      )}

      {showPriceModal && (
        <PriceMenuModal
          state={game}
          onChangeFlavorPrice={(flavorId, val) =>
            setGame((prev) => ({
              ...prev,
              flavorPrices: { ...(prev.flavorPrices || {}), [flavorId]: val },
            }))
          }
          onChangeToppingPrice={(toppingId, val) =>
            setGame((prev) => ({
              ...prev,
              toppingPrices: { ...(prev.toppingPrices || {}), [toppingId]: val },
            }))
          }
          onClose={() => setShowPriceModal(false)}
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

      {showReviews && (
        <ReviewsModal
          shopName={displayShopName}
          money={game.money}
          avgRating={avgRating}
          ratingCount={game.ratingCount}
          reviews={game.recentReviews || []}
          onReplyReview={handleReplyReview}
          onClose={() => setShowReviews(false)}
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

const statPill = { background: 'rgba(255,255,255,0.2)', padding: '4px 8px', borderRadius: 99, fontSize: 11.5, fontWeight: 800 };
const kickBtn = { padding: '4px 9px', borderRadius: 7, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' };
