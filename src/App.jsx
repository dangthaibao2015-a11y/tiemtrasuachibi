import React, { useCallback, useEffect, useRef, useState } from 'react';
import AdminModal from './components/AdminModal';
import AquariumModal from './components/AquariumModal';
import AuthModal from './components/AuthModal';
import AvatarModal from './components/AvatarModal';
import ChatModal from './components/ChatModal';
import ChibiAvatar from './components/ChibiAvatar';
import ChibiCustomer from './components/ChibiCustomer';
import DaySummaryModal from './components/DaySummaryModal';
import FishingView from './components/FishingView';
import GarageModal from './components/GarageModal';
import GoldMiningModal from './components/GoldMiningModal';
import FishDevourModal from './components/FishDevourModal';
import GardenView from './components/GardenView';
import NeighborsModal from './components/NeighborsModal';
import GamblingModal from './components/GamblingModal';
import LeaderboardModal from './components/LeaderboardModal';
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
  GOOD_4STAR_QUOTES,
  ICE_LEVELS,
  PRAISE_QUOTES,
  RANDOM_EOD_EVENTS,
  RANDOM_SHOP_NAMES,
  SAVE_KEY,
  SCOLD_QUOTES,
  TIMEOUT_QUOTES,
  TOPPINGS,
  calculateElegance,
  createInitialAvatar,
  createInitialFishingState,
  createInitialGardenState,
  getCurrentWeather,
  createInitialGameState,
  evaluatePriceRatio,
  formatTimeMMSS,
  formatVND,
} from './data/gameConfig';
import {
  checkNeonHealth,
  getSavedSessionUser,
  setSavedSessionUser,
  syncNeighbors,
  syncSaveToNeon,
  fetchSaveFromNeon,
} from './utils/neonClient';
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

const ICE_URGENT_PRICE = 30000;
const ICE_URGENT_QTY = 15;

function normalizeGameState(rawState, baseState) {
  const base = baseState || createInitialGameState();
  const s = rawState && typeof rawState === 'object' ? rawState : {};
  return {
    ...base,
    ...s,
    syncedAt: Number(s.syncedAt || 0),
    goldPhan: Number(s.goldPhan || 0),
    iceStock: s.iceStock ?? base.iceStock,
    stock: { ...base.stock, ...(s.stock || {}) },
    unlockedToppings: { ...base.unlockedToppings, ...(s.unlockedToppings || {}) },
    unlockedFlavors: { ...base.unlockedFlavors, ...(s.unlockedFlavors || {}) },
    tankLevels: { ...base.tankLevels, ...(s.tankLevels || {}) },
    flavorPrices: { ...base.flavorPrices, ...(s.flavorPrices || {}) },
    toppingPrices: { ...base.toppingPrices, ...(s.toppingPrices || {}) },
    upgrades: { ...base.upgrades, ...(s.upgrades || {}) },
    fishing: { ...createInitialFishingState(), ...(s.fishing || {}) },
    garden: { ...createInitialGardenState(), ...(s.garden || {}) },
    garage: { ...(s.garage || {}) },
    aquarium: Array.isArray(s.aquarium) ? s.aquarium : [],
    likes: Number(s.likes || 0),
    avatar: { ...createInitialAvatar('male'), ...(s.avatar || {}) },
  };
}

function loadSavedState() {
  const base = createInitialGameState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    return normalizeGameState(JSON.parse(raw), base);
  } catch {
    return base;
  }
}

export default function App() {
  const [game, setGame] = useState(loadSavedState);
  const [phase, setPhase] = useState(() => (loadSavedState().shopName ? 'prep' : 'naming'));
  const [nameInput, setNameInput] = useState(() => loadSavedState().shopName || '');

  const [username, setUsername] = useState(getSavedSessionUser);
  const [isAdmin, setIsAdmin] = useState(() => localStorage.getItem('chibi_milktea_admin_v6') === '1');
  const [neonReady, setNeonReady] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const [showShop, setShowShop] = useState(false);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [showGambling, setShowGambling] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const [showGarage, setShowGarage] = useState(false);
  const [showGoldMine, setShowGoldMine] = useState(false);
  const [showFishGame, setShowFishGame] = useState(false);
  const [showGarden, setShowGarden] = useState(false);
  const [showAquarium, setShowAquarium] = useState(false);
  const [showNeighbors, setShowNeighbors] = useState(false);
  const [showAvatar, setShowAvatar] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [weather, setWeather] = useState(() => getCurrentWeather());
  const [muted, setMuted] = useState(false);

  const [timeLeft, setTimeLeft] = useState(GAME_CONSTANTS.SHIFT_DURATION_SEC);
  const [queue, setQueue] = useState([]);
  const [walkAwayGuest, setWalkAwayGuest] = useState(null);
  const [statusBanner, setStatusBanner] = useState('Sẵn sàng mở quán! Kiểm tra kho đá, topping và bảng giá nhé.');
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
  const chargedIceForCurrentCupRef = useRef(false);

  const activeCustomer = queue[0] || null;
  const activeDrink = activeCustomer ? activeCustomer.drinks.find((d) => !d.done) || null : null;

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
  const eleganceScore = calculateElegance(game.avatar, game.fishing);

  useEffect(() => {
    const iv = setInterval(() => setWeather(getCurrentWeather()), 60000);
    return () => clearInterval(iv);
  }, []);

  // Gửi tín hiệu online (heartbeat) mỗi 30s để hàng xóm biết mình đang online & làm gì
  useEffect(() => {
    if (!username || !neonReady) return;
    const activity = showGambling
      ? 'Đang ở sới Đỏ Đen'
      : showGarden
      ? 'Đang làm vườn & nấu bếp'
      : phase === 'fishing'
      ? 'Đang đi câu cá'
      : phase === 'playing'
      ? 'Đang bán trà sữa'
      : 'Đang chuẩn bị mở quán';
    const beat = () => {
      syncNeighbors(username, { action: 'heartbeat', fromUser: username, activity }).catch(() => {});
    };
    beat();
    const iv = setInterval(beat, 30000);
    return () => clearInterval(iv);
  }, [neonReady, phase, showGambling, showGarden, username]);

  // Khách đi ngang (NPC) tự động ghé mua đồ trên Sạp trước cửa mỗi 15-25s (chạy cả khi đóng bảng Vườn)
  useEffect(() => {
    const stallList = game.garden?.stall || [];
    if (!username || stallList.length === 0) return;
    const delayMs = 15000 + Math.floor(Math.random() * 10000);
    const t = setTimeout(() => {
      const picked = stallList[Math.floor(Math.random() * stallList.length)];
      if (!picked) return;
      sound.playTingTing();
      setGame((prev) => {
        const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
        if (!(g.stall || []).some((x) => x.uid === picked.uid)) return prev;
        return {
          ...prev,
          money: prev.money + Number(picked.price || 0),
          garden: {
            ...g,
            stall: (g.stall || []).filter((x) => x.uid !== picked.uid),
          },
        };
      });
      setStatusBanner(`🛍️ Khách đi ngang vừa mua ${picked.icon} ${picked.name} trên Sạp trước cửa (+${formatVND(picked.price)})!`);
    }, delayMs);
    return () => clearTimeout(t);
  }, [game.garden?.stall, username]);

  useEffect(() => {
    checkNeonHealth().then((h) => setNeonReady(Boolean(h && h.ok)));
  }, []);

  // ===== ĐỒNG BỘ PC <-> MOBILE (Neon là nguồn chuẩn) =====
  // Nguyên tắc:
  // 1) Chưa tải xong bản server thì TUYỆT ĐỐI không ghi lên server (tránh máy cũ đè máy mới).
  // 2) Version = updated_at do SERVER đặt, không dùng đồng hồ của thiết bị.
  // 3) Ghi kèm baseUpdatedAt; server từ chối (409) nếu đã có bản mới hơn -> client nạp bản server về.
  const gameRef = useRef(game);
  gameRef.current = game;
  const hydratedRef = useRef(false);          // đã tải bản server lần đầu cho tài khoản hiện tại chưa
  const serverUpdatedAtRef = useRef(0);       // mốc version server mà máy này đang giữ
  const lastSyncedJsonRef = useRef('');       // nội dung game đã khớp với server
  const pushingRef = useRef(false);
  const pushTimerRef = useRef(null);
  const [syncTick, setSyncTick] = useState(0);

  // So sánh nội dung game: sắp key ổn định (Postgres jsonb đổi thứ tự key) và bỏ qua
  // các field không phải tiến trình chơi (syncedAt, activity do heartbeat ghi).
  const canon = (v) => {
    if (Array.isArray(v)) return v.map(canon);
    if (v && typeof v === 'object') {
      const o = {};
      Object.keys(v).sort().forEach((k) => { o[k] = canon(v[k]); });
      return o;
    }
    return v;
  };
  const comparable = (g) => {
    const { syncedAt, activity, ...rest } = g || {};
    return JSON.stringify(canon(rest));
  };

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const resetSyncRefs = useCallback(() => {
    hydratedRef.current = false;
    serverUpdatedAtRef.current = 0;
    lastSyncedJsonRef.current = '';
    if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
  }, []);

  const applyRemoteGame = useCallback((remoteState, remoteTs, isInitial = false) => {
    const merged = normalizeGameState(remoteState, createInitialGameState());
    serverUpdatedAtRef.current = remoteTs;
    lastSyncedJsonRef.current = comparable(merged);
    setGame(merged);
    if (merged.shopName) {
      if (isInitial) {
        // Chỉ lần nạp đầu mới được chuyển màn "đặt tên" -> "chuẩn bị"
        setNameInput(merged.shopName);
        setPhase((p) => (p === 'naming' ? 'prep' : p));
      } else if (phaseRef.current !== 'naming') {
        // Đang ở màn đổi tên thì KHÔNG đụng vào chữ người chơi đang gõ
        setNameInput(merged.shopName);
      }
    }
  }, []);

  // Server báo có bản mới hơn: nếu NỘI DUNG không đổi (chỉ đổi version do heartbeat / đổi MK...)
  // thì giữ nguyên state đang chơi, chỉ cập nhật mốc version rồi lưu tiếp. Nội dung khác mới nạp.
  const handleRemote = useCallback((remoteState, remoteTs) => {
    const merged = normalizeGameState(remoteState, createInitialGameState());
    if (comparable(merged) === lastSyncedJsonRef.current) {
      serverUpdatedAtRef.current = remoteTs;
      if (comparable(gameRef.current) !== lastSyncedJsonRef.current) setSyncTick((t) => t + 1);
      return;
    }
    applyRemoteGame(remoteState, remoteTs, false);
  }, [applyRemoteGame]);

  const pushToNeon = useCallback(async () => {
    if (!username || !neonReady || !hydratedRef.current || pushingRef.current) return;
    const snapshot = gameRef.current;
    const snapJson = comparable(snapshot);
    if (snapJson === lastSyncedJsonRef.current) return;

    pushingRef.current = true;
    try {
      const result = await syncSaveToNeon(username, { ...snapshot, syncedAt: Date.now() }, serverUpdatedAtRef.current);
      if (result.status === 'ok') {
        serverUpdatedAtRef.current = result.updatedAt;
        lastSyncedJsonRef.current = snapJson;
      } else if (result.status === 'conflict') {
        // Server đã đổi sau mốc ta giữ -> không đè. Nội dung khác thì nạp bản server, chỉ đổi version thì lưu lại tiếp.
        handleRemote(result.latest.gameState, Number(result.latest.updatedAt || 0));
      }
    } finally {
      pushingRef.current = false;
      // Trong lúc đang gửi mà state lại đổi -> gửi tiếp
      if (hydratedRef.current && comparable(gameRef.current) !== lastSyncedJsonRef.current) {
        setSyncTick((t) => t + 1);
      }
    }
  }, [username, neonReady, handleRemote]);

  // Luôn lưu local; chỉ đẩy lên server khi người chơi thật sự đổi state SAU khi đã hydrate
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    } catch {
      // ignore
    }
    if (!username || !neonReady || !hydratedRef.current) return;
    if (comparable(game) === lastSyncedJsonRef.current) return;
    if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
    pushTimerRef.current = setTimeout(pushToNeon, 350);
    return () => {
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
    };
  }, [game, neonReady, username, pushToNeon, syncTick]);

  // Kéo bản mới nhất từ Neon: lần đầu (hydrate) + định kỳ + khi quay lại tab / app
  useEffect(() => {
    if (!username || !neonReady) return;
    let cancelled = false;

    const pullLatestFromNeon = async () => {
      if (pushingRef.current) return;
      const remote = await fetchSaveFromNeon(username);
      if (cancelled || !remote || pushingRef.current) return;

      if (!hydratedRef.current) {
        // Lần đầu sau khi mở / đăng nhập: server luôn thắng
        hydratedRef.current = true;
        applyRemoteGame(remote.gameState, remote.updatedAt, true);
        return;
      }
      if (remote.updatedAt > serverUpdatedAtRef.current) {
        handleRemote(remote.gameState, remote.updatedAt);
      }
    };

    pullLatestFromNeon();
    const iv = setInterval(pullLatestFromNeon, 2500);
    const onFocus = () => pullLatestFromNeon();
    const onVis = () => {
      if (document.visibilityState === 'visible') pullLatestFromNeon();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelled = true;
      clearInterval(iv);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [neonReady, username, applyRemoteGame, handleRemote]);

  const resetCup = useCallback(() => {
    setPourLevel(0);
    setCupIce(0);
    setCupToppings([]);
    setIsPouring(false);
    usedTankForCurrentCupRef.current = false;
    chargedIceForCurrentCupRef.current = false;
  }, []);

  const resetOrderSession = useCallback(() => {
    resetCup();
    setCheckingBank(false);
    setBankVerified(false);
  }, [resetCup]);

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
        r.id === reviewId ? { ...r, stars: r.stars + starDelta, reply: replyText, effectNote } : r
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
    setQueue((prevQueue) => {
      if (prevQueue.length >= GAME_CONSTANTS.MAX_QUEUE_SIZE) return prevQueue;

      const availableFlavors = Object.values(FLAVORS).filter((f) => game.unlockedFlavors[f.id]);
      const weightedFlavors = [];
      availableFlavors.forEach((f) => {
        const p = game.flavorPrices?.[f.id] ?? f.defaultPrice ?? 32000;
        const m = f.marketPrice || f.defaultPrice || 32000;
        const r = p / m;
        const weight = r <= 1.15 ? 4 : r <= 1.35 ? 2 : 1;
        for (let w = 0; w < weight; w++) weightedFlavors.push(f);
      });

      const pickFlavor = () =>
        weightedFlavors[Math.floor(Math.random() * weightedFlavors.length)] || availableFlavors[0] || FLAVORS.classic;

      const rollCount = Math.random();
      let cupCount = 1;
      if (game.day === 1) {
        cupCount = rollCount < 0.68 ? 1 : rollCount < 0.92 ? 2 : 3;
      } else {
        cupCount = rollCount < 0.48 ? 1 : rollCount < 0.82 ? 2 : 3;
      }

      const drinks = [];
      let totalOrderPrice = 0;
      let fairOrderPrice = 0;

      for (let c = 0; c < cupCount; c++) {
        const flv = pickFlavor();
        const dPrice = game.flavorPrices?.[flv.id] ?? flv.defaultPrice ?? 32000;
        const mDrinkPrice = flv.marketPrice || flv.defaultPrice || 32000;

        const eligibleToppings = TOPPINGS.filter(
          (t) => game.unlockedToppings[t.id] && flv.allowedGroups.includes(t.group)
        );
        const fallbackToppings = TOPPINGS.filter((t) => game.unlockedToppings[t.id]);
        const poolTops = eligibleToppings.length > 0 ? eligibleToppings : fallbackToppings;

        const wantToppings = [];
        const tCount = Math.min(poolTops.length, Math.random() < 0.45 ? 2 : 1);
        const shuffledTops = [...poolTops].sort(() => Math.random() - 0.5);
        for (let i = 0; i < tCount; i++) {
          wantToppings.push(shuffledTops[i].id);
        }

        const tSum = wantToppings.reduce((s, tid) => s + (game.toppingPrices?.[tid] ?? 7000), 0);
        const mTSum = wantToppings.reduce((s, tid) => {
          const tObj = TOPPINGS.find((x) => x.id === tid);
          return s + (tObj?.marketPrice ?? 7000);
        }, 0);

        totalOrderPrice += dPrice + tSum;
        fairOrderPrice += mDrinkPrice + mTSum;

        drinks.push({
          id: `cup_${c}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          wantFlavor: flv.id,
          wantIce: ICE_LEVELS[Math.floor(Math.random() * ICE_LEVELS.length)].level,
          wantToppings,
          done: false,
          pourOk: false,
        });
      }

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

      const effectiveWalkAway = archetype.isReviewer
        ? priceRatio > 1.45
          ? Math.min(0.88, walkAwayRate * 0.85)
          : 0.08
        : walkAwayRate;

      if (priceRatio > 1.15 && Math.random() < effectiveWalkAway) {
        const complain = EXPENSIVE_QUOTES[Math.floor(Math.random() * EXPENSIVE_QUOTES.length)];
        const firstDrinkName = FLAVORS[drinks[0].wantFlavor]?.short || 'nước';
        setStatusBanner(
          `${archetype.name} thấy đơn ${cupCount} ly (${firstDrinkName}...) tổng ${formatVND(totalOrderPrice)} mắc quá nên quay xe bỏ đi!`
        );
        if (prevQueue.length === 0) {
          setWalkAwayGuest({ archetype, quote: complain });
        }
        return prevQueue;
      }

      setWalkAwayGuest(null);

      const firstCupBase =
        GAME_CONSTANTS.CUSTOMER_PATIENCE_MIN +
        Math.floor(Math.random() * (GAME_CONSTANTS.CUSTOMER_PATIENCE_MAX - GAME_CONSTANTS.CUSTOMER_PATIENCE_MIN + 1));
      const extraCupsBonus = (cupCount - 1) * GAME_CONSTANTS.EXTRA_CUP_PATIENCE_SEC;

      let assignedPatience = firstCupBase + extraCupsBonus;
      if (prevQueue.length > 0) {
        const personAhead = prevQueue[prevQueue.length - 1];
        assignedPatience = personAhead.patienceLeft + GAME_CONSTANTS.QUEUE_STEP_PATIENCE_SEC + extraCupsBonus;
      }

      const isTransfer =
        !archetype.isAppOrder && (archetype.highTransferRisk ? Math.random() < 0.45 : Math.random() < 0.15);
      const isFakeTransfer = isTransfer && (archetype.highTransferRisk ? Math.random() < 0.4 : Math.random() < 0.22);

      const newCustomer = {
        uid: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        archetype,
        quote: archetype.quotes[Math.floor(Math.random() * archetype.quotes.length)],
        drinks,
        isAppOrder: Boolean(archetype.isAppOrder),
        isTransfer,
        isFakeTransfer,
        patienceLeft: assignedPatience,
        maxPatience: assignedPatience,
      };

      if (prevQueue.length === 0) {
        resetOrderSession();
      }
      return [...prevQueue, newCustomer];
    });
  }, [avgRating, game.day, game.flavorPrices, game.hasSign, game.toppingPrices, game.trendingBuff, game.unlockedFlavors, game.unlockedToppings, resetOrderSession]);

  useEffect(() => {
    if (!walkAwayGuest) return;
    const t = setTimeout(() => setWalkAwayGuest(null), 2600);
    return () => clearTimeout(t);
  }, [walkAwayGuest]);

  const startShift = () => {
    sound.init();
    setPhase('playing');
    setTimeLeft(GAME_CONSTANTS.SHIFT_DURATION_SEC);
    setDaySummary(EMPTY_SUMMARY);
    setDayReviews([]);
    setEodEvent(null);
    setQueue([]);
    setWalkAwayGuest(null);
    setUrbanAlert(0);
    urbanTriggeredRef.current = false;
    resetOrderSession();
    setStatusBanner(`Mở bán Ngày ${game.day}! Nhớ kiểm tra kho đá & topping nhé.`);
  };

  const finishShift = useCallback(() => {
    setIsPouring(false);
    setQueue([]);
    setWalkAwayGuest(null);
    setUrbanAlert(0);

    let pickedEvent = null;
    if (Math.random() < 0.09) {
      const eligibleEvents = RANDOM_EOD_EVENTS.filter((ev) => !ev.loseSign || (game.day % 3 === 0));
      const poolEv = eligibleEvents.length > 0 ? eligibleEvents : RANDOM_EOD_EVENTS.filter((ev) => !ev.loseSign);
      pickedEvent = poolEv[Math.floor(Math.random() * poolEv.length)];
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
      if (!urbanTriggeredRef.current && game.hasSign && Math.random() < 0.0035) {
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

  const isRushMinute3 = phase === 'playing' && timeLeft <= 180 && timeLeft >= 120;

  useEffect(() => {
    if (phase !== 'playing' || queue.length >= GAME_CONSTANTS.MAX_QUEUE_SIZE) return;
    const priceInfo = evaluatePriceRatio(avgMenuRatio);
    let delay = Math.round(priceInfo.spawnMs * (weather?.spawnFactor || 1));
    if (!game.hasSign) delay *= 1.3;
    if (game.trendingBuff > 0) delay *= 0.72;
    if (game.trendingBuff < 0 || avgRating < 3.2) delay *= 1.3;

    if (isRushMinute3) {
      delay = Math.max(900, Math.round(delay * 0.55));
    }

    const actualDelay =
      queue.length === 0
        ? priceInfo.tier === 'skyhigh'
          ? Math.round(delay * 0.75)
          : Math.max(900, Math.round(delay * 0.4))
        : priceInfo.tier === 'skyhigh'
        ? Math.round(delay * 1.2)
        : Math.max(3800, Math.round(delay * 1.45));

    const t = setTimeout(() => spawnCustomer(), actualDelay);
    return () => clearTimeout(t);
  }, [avgMenuRatio, avgRating, game.hasSign, game.trendingBuff, isRushMinute3, phase, queue.length, spawnCustomer, weather?.spawnFactor]);

  useEffect(() => {
    if (phase !== 'playing' || queue.length === 0) return;
    const t = setInterval(() => {
      setQueue((prevQueue) => {
        if (prevQueue.length === 0) return prevQueue;
        let frontLeft = false;
        const nextQueue = [];

        prevQueue.forEach((cust, idx) => {
          const nextP = cust.patienceLeft - 1;
          if (nextP <= 0) {
            sound.playFail();
            const timeoutMsg = TIMEOUT_QUOTES[Math.floor(Math.random() * TIMEOUT_QUOTES.length)];
            addReview(cust.archetype.name, 1, timeoutMsg);
            setStatusBanner(
              idx === 0
                ? `${cust.archetype.name} chờ lâu quá nên đánh giá 1⭐ rồi bỏ đi!`
                : `Khách xếp hàng (${cust.archetype.name}) đợi lâu quá bỏ về và đánh 1⭐!`
            );
            if (idx === 0) frontLeft = true;
          } else {
            nextQueue.push({ ...cust, patienceLeft: nextP });
          }
        });

        if (frontLeft) {
          resetOrderSession();
        }
        return nextQueue;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [addReview, phase, queue.length, resetOrderSession]);

  const autoPourTargetRef = useRef(null);

  useEffect(() => {
    if (!isPouring || phase !== 'playing') {
      if (pourRafRef.current) cancelAnimationFrame(pourRafRef.current);
      pourLastTsRef.current = null;
      return;
    }
    const targetCap = autoPourTargetRef.current !== null ? autoPourTargetRef.current : 100;
    const speedPerSec = autoPourTargetRef.current !== null ? 95 : game.upgrades.smooth_tap ? 35 : 52;
    const step = (ts) => {
      if (!pourLastTsRef.current) pourLastTsRef.current = ts;
      const dt = (ts - pourLastTsRef.current) / 1000;
      pourLastTsRef.current = ts;
      let reachedAutoTarget = false;
      setPourLevel((prev) => {
        const next = Math.min(targetCap, prev + speedPerSec * dt);
        pourTickCounterRef.current += 1;
        if (pourTickCounterRef.current % 6 === 0) sound.playPourTick(next);
        if (autoPourTargetRef.current !== null && next >= targetCap) {
          reachedAutoTarget = true;
          sound.playTingTing();
        }
        return next;
      });
      if (reachedAutoTarget) {
        autoPourTargetRef.current = null;
        setIsPouring(false);
        return;
      }
      pourRafRef.current = requestAnimationFrame(step);
    };
    pourRafRef.current = requestAnimationFrame(step);
    return () => { if (pourRafRef.current) cancelAnimationFrame(pourRafRef.current); };
  }, [game.upgrades.smooth_tap, isPouring, phase]);

  const handleStartPour = (flavorId, isAuto = false) => {
    if ((game.tankLevels[flavorId] || 0) <= 0) return;
    setCupFlavor(flavorId);
    autoPourTargetRef.current = isAuto && game.upgrades.auto_pour_70 ? GAME_CONSTANTS.TARGET_POUR_IDEAL : null;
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

  // Múc đá: trừ 1 phần đá trong kho khi bắt đầu múc đá cho ly này
  const handleAddIce = () => {
    if (cupIce === 0 && !chargedIceForCurrentCupRef.current) {
      const currentIce = game.iceStock ?? 0;
      if (currentIce <= 0) {
        sound.playFail();
        setStatusBanner('Hết đá viên! Bấm "Nhập đá" ngay bên dưới để mua đá.');
        return;
      }
      chargedIceForCurrentCupRef.current = true;
      setGame((prev) => ({
        ...prev,
        iceStock: Math.max(0, (prev.iceStock ?? 0) - 1),
      }));
    }
    sound.playIce();
    setCupIce((prev) => (prev >= 3 ? 1 : prev + 1));
  };

  const handleBuyIce = (cost, qty) => {
    if (game.money < cost) return;
    setGame((prev) => ({
      ...prev,
      money: prev.money - cost,
      iceStock: (prev.iceStock ?? 0) + qty,
    }));
    setDaySummary((prev) => ({ ...prev, ingredientCost: prev.ingredientCost + cost }));
    setStatusBanner(`Đã nhập +${qty} phần đá viên (-${formatVND(cost)})!`);
  };

  const handleUrgentIceRestock = () => {
    if (game.money < ICE_URGENT_PRICE) {
      sound.playFail();
      setStatusBanner(`Không đủ ${formatVND(ICE_URGENT_PRICE)} để nhập gấp đá viên!`);
      return;
    }
    sound.playIce();
    setGame((prev) => ({
      ...prev,
      money: prev.money - ICE_URGENT_PRICE,
      iceStock: (prev.iceStock ?? 0) + ICE_URGENT_QTY,
    }));
    setDaySummary((prev) => ({ ...prev, ingredientCost: prev.ingredientCost + ICE_URGENT_PRICE }));
    setStatusBanner(`Đã nhập gấp +${ICE_URGENT_QTY} đá viên (-${formatVND(ICE_URGENT_PRICE)})!`);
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
    if (!activeCustomer || checkingBank || bankVerified) return;
    setCheckingBank(true);
    setStatusBanner('Đang mở app ngân hàng kiểm tra tiền về...');
    setTimeout(() => {
      setCheckingBank(false);
      setBankVerified(true);
      if (activeCustomer.isFakeTransfer) {
        sound.playFail();
        setStatusBanner('PHÁT HIỆN BILL CHUYỂN KHOẢN GIẢ! Bấm "Đuổi khách lừa đảo" ngay!');
      } else {
        sound.playTingTing();
        setStatusBanner('Tiền đã ting-ting về tài khoản thật! Giao ly thôi!');
      }
    }, 1200);
  };

  const handleKickScammer = () => {
    sound.playWin();
    setStatusBanner('Đã tống cổ kẻ dùng bill giả, bảo toàn ly nước!');
    setQueue((prev) => prev.slice(1));
    resetOrderSession();
  };

  const handleServeCup = () => {
    if (!activeCustomer) return;

    const undoneDrinks = activeCustomer.drinks.filter((d) => !d.done);
    if (undoneDrinks.length === 0) return;

    const minZone = game.upgrades.smooth_tap ? GAME_CONSTANTS.TARGET_POUR_MIN - 3 : GAME_CONSTANTS.TARGET_POUR_MIN;
    const maxZone = game.upgrades.smooth_tap ? GAME_CONSTANTS.TARGET_POUR_MAX + 3 : GAME_CONSTANTS.TARGET_POUR_MAX;

    const checkDrinkErrors = (targetDrink) => {
      const errs = [];
      if (cupFlavor !== targetDrink.wantFlavor) errs.push(`sai vị (${FLAVORS[targetDrink.wantFlavor].short})`);
      if (cupIce !== targetDrink.wantIce) errs.push('sai mức đá');
      const toppingsMatch =
        targetDrink.wantToppings.every((t) => cupToppings.includes(t)) &&
        cupToppings.length === targetDrink.wantToppings.length;
      if (!toppingsMatch) errs.push('sai/thiếu topping');
      if (pourLevel < 45 || pourLevel > 90) errs.push('rót nước quá lệch vạch 70%');
      return errs;
    };

    const matchedDrink = undoneDrinks.find((d) => checkDrinkErrors(d).length === 0) || null;
    const completedSoFar = activeCustomer.drinks.filter((d) => d.done).length;

    if (!matchedDrink) {
      const primaryTarget = undoneDrinks[0];
      const errors = checkDrinkErrors(primaryTarget);
      const wastedCupsCost = (completedSoFar + 1) * GAME_CONSTANTS.BASE_CUP_COST;

      sound.playFail();
      const scold = SCOLD_QUOTES[Math.floor(Math.random() * SCOLD_QUOTES.length)];
      const reasonText = `Sai ly ${completedSoFar + 1}: ${errors.join(', ')}.`;
      addReview(activeCustomer.archetype.name, 1, `${scold} (${reasonText})`);

      setGame((prev) => ({
        ...prev,
        money: prev.money - wastedCupsCost,
        trendingBuff: activeCustomer.archetype.isReviewer ? -1 : prev.trendingBuff,
      }));
      setDaySummary((prev) => ({
        ...prev,
        cupsRejected: prev.cupsRejected + 1,
        ingredientCost: prev.ingredientCost + wastedCupsCost,
      }));

      setStatusBanner(`💢 ${activeCustomer.archetype.name} CHỬI & KHÔNG TRẢ TIỀN (0đ): "${scold}" [${reasonText}] -> 1⭐!`);
      setQueue((prev) => prev.slice(1));
      resetOrderSession();
      return;
    }

    const pourOk = pourLevel >= minZone && pourLevel <= maxZone;

    if (undoneDrinks.length > 1) {
      sound.playTingTing();
      setQueue((prev) => {
        if (prev.length === 0) return prev;
        const first = prev[0];
        const updatedDrinks = first.drinks.map((d) =>
          d.id === matchedDrink.id ? { ...d, done: true, pourOk } : d
        );
        return [{ ...first, drinks: updatedDrinks }, ...prev.slice(1)];
      });
      resetCup();
      setStatusBanner(
        `👍 Xong ly ${completedSoFar + 1}/${activeCustomer.drinks.length} cho ${activeCustomer.archetype.name}! Làm tiếp ${undoneDrinks.length - 1} ly còn lại nhé!`
      );
      return;
    }

    const allDrinks = activeCustomer.drinks.map((d) =>
      d.id === matchedDrink.id ? { ...d, done: true, pourOk } : d
    );
    const totalDrinkPrice = allDrinks.reduce(
      (sum, d) => sum + (game.flavorPrices?.[d.wantFlavor] ?? FLAVORS[d.wantFlavor]?.defaultPrice ?? 32000),
      0
    );
    const totalToppingPrice = allDrinks.reduce(
      (sum, d) =>
        sum + d.wantToppings.reduce((tSum, tid) => tSum + (game.toppingPrices?.[tid] ?? 7000), 0),
      0
    );
    const totalBill = totalDrinkPrice + totalToppingPrice;
    const totalBaseCost = allDrinks.length * GAME_CONSTANTS.BASE_CUP_COST;

    if (
      activeCustomer.isTransfer &&
      activeCustomer.isFakeTransfer &&
      !bankVerified &&
      !game.upgrades.transfer_speaker
    ) {
      sound.playFail();
      setGame((prev) => ({ ...prev, money: prev.money - totalBaseCost }));
      setDaySummary((prev) => ({
        ...prev,
        ingredientCost: prev.ingredientCost + totalBaseCost,
        scamLoss: prev.scamLoss + totalBill,
      }));
      setStatusBanner(
        `BỊ LỪA RỒI! ${activeCustomer.archetype.name} đưa bill giả lấy luôn ${allDrinks.length} ly rồi chuồn mất! Mất trắng ${formatVND(totalBill)}!`
      );
      setQueue((prev) => prev.slice(1));
      resetOrderSession();
      return;
    }

    const allPourOk = allDrinks.every((d) => d.pourOk);
    const stars = allPourOk ? 5 : 4;
    const flavorBonusSum = allDrinks.reduce((sum, d) => sum + (FLAVORS[d.wantFlavor]?.bonusTip || 0), 0);
    const eleganceBonusTip = Math.floor(eleganceScore / 10) * 500 * allDrinks.length;
    let tip = (stars === 5 ? 7000 : 2000) * allDrinks.length + flavorBonusSum + eleganceBonusTip;
    let trendMsg = '';

    if (activeCustomer.archetype.isReviewer && stars === 5) {
      setGame((prev) => ({ ...prev, trendingBuff: 1 }));
      tip += 15000;
      trendMsg = ` 🔥 Vy Review khen ${displayShopName} 5⭐ -> LÊN XU HƯỚNG!`;
    }

    const appFee = activeCustomer.isAppOrder ? Math.round(totalBill * GAME_CONSTANTS.APP_COMMISSION_RATE) : 0;
    const netEarned = totalBill + tip - appFee - totalBaseCost;

    sound.playTingTing();
    const praise =
      stars === 5
        ? PRAISE_QUOTES[Math.floor(Math.random() * PRAISE_QUOTES.length)]
        : GOOD_4STAR_QUOTES[Math.floor(Math.random() * GOOD_4STAR_QUOTES.length)];
    addReview(activeCustomer.archetype.name, stars, praise);

    setGame((prev) => ({ ...prev, money: prev.money + netEarned }));
    setDaySummary((prev) => ({
      ...prev,
      cupsSold: prev.cupsSold + allDrinks.length,
      revenue: prev.revenue + totalDrinkPrice,
      toppingRevenue: prev.toppingRevenue + totalToppingPrice,
      tips: prev.tips + tip,
      appFee: prev.appFee + appFee,
      ingredientCost: prev.ingredientCost + totalBaseCost,
    }));

    setStatusBanner(
      `✅ Giao đủ ${allDrinks.length} ly (${stars}⭐)! Thu ${formatVND(totalBill)}${tip > 0 ? ` + Tip ${formatVND(tip)}` : ''}${appFee > 0 ? ` (-${formatVND(appFee)} phí App)` : ''}.${trendMsg}`
    );
    setQueue((prev) => prev.slice(1));
    resetOrderSession();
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
    setDaySummary((prev) => ({ ...prev, ingredientCost: prev.ingredientCost + t.packPrice }));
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
  const isTrulyBankrupt = game.money <= 0 && (!hasAnyDrinkLeft || !hasAnyToppingLeft || (game.iceStock ?? 0) <= 0);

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
    setStatusBanner(`Chào Ngày ${nextDay}! Kiểm tra Chợ xem có món nước / topping / đá mới cần nhập không nhé!`);
  };

  const handleResetAll = () => {
    localStorage.removeItem(SAVE_KEY);
    setGame(createInitialGameState());
    setNameInput('');
    setPhase('naming');
    setDaySummary(EMPTY_SUMMARY);
    setDayReviews([]);
    setEodEvent(null);
    setQueue([]);
    setWalkAwayGuest(null);
    resetOrderSession();
  };

  const handleAuthSuccess = (userObj) => {
    const adminFlag = Boolean(userObj.isAdmin);
    resetSyncRefs();
    setUsername(userObj.username);
    setIsAdmin(adminFlag);
    setSavedSessionUser(userObj.username);
    try {
      if (adminFlag) localStorage.setItem('chibi_milktea_admin_v6', '1');
      else localStorage.removeItem('chibi_milktea_admin_v6');
    } catch {
      // ignore
    }
    if (userObj.gameState && Object.keys(userObj.gameState).length > 0) {
      const base = createInitialGameState();
      const merged = {
        ...base,
        ...userObj.gameState,
        iceStock: userObj.gameState.iceStock ?? base.iceStock,
        stock: { ...base.stock, ...(userObj.gameState.stock || {}) },
        unlockedToppings: { ...base.unlockedToppings, ...(userObj.gameState.unlockedToppings || {}) },
        unlockedFlavors: { ...base.unlockedFlavors, ...(userObj.gameState.unlockedFlavors || {}) },
        tankLevels: { ...base.tankLevels, ...(userObj.gameState.tankLevels || {}) },
        flavorPrices: { ...base.flavorPrices, ...(userObj.gameState.flavorPrices || {}) },
        toppingPrices: { ...base.toppingPrices, ...(userObj.gameState.toppingPrices || {}) },
        upgrades: { ...base.upgrades, ...(userObj.gameState.upgrades || {}) },
        fishing: { ...createInitialFishingState(), ...(userObj.gameState.fishing || {}) },
        garden: { ...createInitialGardenState(), ...(userObj.gameState.garden || {}) },
        aquarium: Array.isArray(userObj.gameState.aquarium) ? userObj.gameState.aquarium : [],
        likes: Number(userObj.gameState.likes || 0),
        avatar: { ...createInitialAvatar('male'), ...(userObj.gameState.avatar || {}) },
      };
      setGame(merged);
      setNameInput(merged.shopName || '');
      setPhase(merged.shopName ? 'prep' : 'naming');
    }
    setStatusBanner(`Chào mừng @${userObj.username} quay lại quán trà sữa!`);
  };

  const handleLogout = () => {
    resetSyncRefs();
    setUsername('');
    setIsAdmin(false);
    setSavedSessionUser('');
    try { localStorage.removeItem('chibi_milktea_admin_v6'); } catch {}
    setShowAuth(true);
  };

  const autoDetectedFake = Boolean(
    activeCustomer && activeCustomer.isTransfer && activeCustomer.isFakeTransfer && game.upgrades.transfer_speaker
  );

  const activeMood = activeCustomer
    ? activeCustomer.isTransfer && activeCustomer.isFakeTransfer && (bankVerified || autoDetectedFake)
      ? 'shocked'
      : activeCustomer.patienceLeft <= activeCustomer.maxPatience * 0.35
      ? 'angry'
      : activeCustomer.patienceLeft <= activeCustomer.maxPatience * 0.65
      ? 'waiting'
      : 'happy'
    : 'happy';

  return (
    <div className="app-shell">
      {/* HEADER GỌN CHO ĐIỆN THOẠI + TÀI KHOẢN / BẢNG XẾP HẠNG */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 15.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            🧋 {displayShopName}
          </h1>
        </div>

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
            onClick={() => setShowGambling(true)}
            style={{ ...statPill, border: 'none', cursor: 'pointer', background: '#fde047', color: '#422006' }}
            title="Sới Đỏ Đen"
          >
            🎲 Đỏ Đen
          </button>
          <button
            onClick={() => setShowLeaderboard(true)}
            style={{ ...statPill, border: 'none', cursor: 'pointer', background: '#fde68a', color: '#78350f' }}
            title="Bảng xếp hạng"
          >
            🏆 Top
          </button>
          {(isAdmin || !neonReady) && (
            <button
              onClick={() => setShowAdmin(true)}
              style={{ ...statPill, border: 'none', cursor: 'pointer', background: '#fed7aa', color: '#7c2d12' }}
              title="Trang quản lý Admin"
            >
              🛠️ Admin
            </button>
          )}
          <button
            onClick={() => setShowAuth(true)}
            style={{ ...statPill, border: 'none', cursor: 'pointer', background: '#fff', color: '#9a3412' }}
            title="Tài khoản"
          >
            {username ? `@${username}` : '🔐 Login'}
          </button>
          {username && (
            <button
              onClick={handleLogout}
              style={{ ...statPill, border: 'none', cursor: 'pointer', background: 'rgba(127, 29, 29, 0.72)', color: '#fff' }}
              title="Đăng xuất"
            >
              Thoát
            </button>
          )}
          <button
            onClick={() => { sound.muted = !muted; setMuted(!muted); }}
            style={{ ...statPill, border: 'none', cursor: 'pointer', background: 'rgba(255,255,255,0.22)', color: '#fff' }}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      {username && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5, flexWrap: 'wrap', background: '#fff7ed', border: '1.5px solid #fdba74', borderRadius: 12, padding: '6px 9px', marginBottom: 8 }}>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: '#9a3412' }} title={weather.desc}>
            {weather.label}
          </span>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            <button onClick={() => setShowGarage(true)} style={{ ...subNavBtn, background: '#0284c7', color: '#fff' }}>🏎️ Gara</button>
            <button onClick={() => setShowGoldMine(true)} style={{ ...subNavBtn, background: '#fef08a', color: '#854d0e' }}>⛏️ Đào Vàng</button>
            <button onClick={() => setShowFishGame(true)} style={{ ...subNavBtn, background: '#0369a1', color: '#fff' }}>🐟 Ăn Cá</button>
            <button onClick={() => setShowGarden(true)} style={{ ...subNavBtn, background: '#dcfce7', color: '#166534' }}>
              🪴 Vườn & Sạp
            </button>
            <button onClick={() => setShowAquarium(true)} style={{ ...subNavBtn, background: '#e0f2fe', color: '#0369a1' }}>
              🐠 Bể Cá ({(game.aquarium || []).length})
            </button>
            <button onClick={() => setShowNeighbors(true)} style={{ ...subNavBtn, background: '#ffedd5', color: '#9a3412' }}>
              🏘️ Hàng Xóm
            </button>
            <button onClick={() => setShowChat(true)} style={{ ...subNavBtn, background: '#fef08a', color: '#713f12' }}>
              💬 Chat
            </button>
            <button onClick={() => setShowAvatar(true)} style={{ ...subNavBtn, background: '#fce7f3', color: '#9d174d' }}>
              👗 Đồ (✨{eleganceScore})
            </button>
          </div>
        </div>
      )}

      {/* BẮT BUỘC ĐĂNG NHẬP TRƯỚC KHI VÀO GAME */}
      {!username && (
        <section className="pop-in" style={{ background: '#ffffff', border: '3px solid #fb923c', borderRadius: 16, padding: 20, textAlign: 'center', maxWidth: 440, margin: '24px auto' }}>
          <ChibiCustomer isBoss mood="happy" size={96} />
          <h2 style={{ margin: '8px 0 6px', fontSize: 19, color: '#7c2d12' }}>Cần Đăng Nhập Tài Khoản</h2>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: '#9a3412' }}>
            Vui lòng đăng nhập hoặc tạo tài khoản để mở quán, lưu DB và vào sới.
          </p>
          <button
            onClick={() => setShowAuth(true)}
            style={{ width: '100%', padding: '11px', borderRadius: 10, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
          >
            🔐 Đăng Nhập / Đăng Ký Ngay
          </button>
        </section>
      )}

      {/* MÀN HÌNH ĐẶT TÊN QUÁN */}
      {username && phase === 'naming' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '3px solid #fb923c', borderRadius: 16, padding: 20, textAlign: 'center', maxWidth: 460, margin: '18px auto' }}>
          <ChibiCustomer isBoss mood="happy" size={110} />
          <h2 style={{ margin: '8px 0 6px', fontSize: 20, color: '#7c2d12' }}>Đặt Tên Quán Trà Sữa</h2>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: '#9a3412' }}>
            Tên quán sẽ hiện trên bảng hiệu, sổ đánh giá và bảng xếp hạng!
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
      {username && phase === 'prep' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '2px solid #fed7aa', borderRadius: 16, padding: 15 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div onClick={() => setShowAvatar(true)} style={{ cursor: 'pointer' }} title='Bấm đổi đồ/tóc'><ChibiAvatar avatar={game.avatar} size={84} /></div>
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
                Kho đá hiện có: <strong>{game.iceStock ?? 0}</strong> · Hàng chờ tối đa <strong>5 khách</strong> · Đơn <strong>1–3 ly</strong>.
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, marginBottom: 7 }}>
            <button onClick={() => setShowShop(true)} style={{ padding: 11, borderRadius: 11, border: '2px solid #fb923c', background: '#ffedd5', color: '#9a3412', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}>
              🛒 Chợ Đá & Món
            </button>
            <button onClick={() => setShowGambling(true)} style={{ padding: 11, borderRadius: 11, border: '2px solid #eab308', background: '#fef9c3', color: '#422006', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}>
              🎲 Đỏ Đen
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 7 }}>
            <button
              onClick={() => {
                sound.init();
                setPhase('fishing');
              }}
              style={{ padding: 11, borderRadius: 11, border: '2px solid #38bdf8', background: '#e0f2fe', color: '#0369a1', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}
            >
              🎣 Nghỉ 1 hôm đi câu cá
            </button>
            <button onClick={startShift} style={{ padding: 11, borderRadius: 11, border: 'none', background: 'linear-gradient(90deg, #16a34a, #15803d)', color: '#fff', fontWeight: 800, fontSize: 13.5, cursor: 'pointer' }}>
              🚀 Mở Quán Bán Hàng!
            </button>
          </div>
        </section>
      )}

      {/* NGHỈ 1 HÔM ĐI CÂU CÁ */}
      {username && phase === 'fishing' && (
        <FishingView
          username={username}
          shopName={displayShopName}
          day={game.day}
          money={game.money}
          weather={weather}
          avatar={game.avatar}
          aquarium={game.aquarium || []}
          fishingState={game.fishing}
          onUpdateGame={setGame}
          onFinishDayOff={() => {
            const nextDay = game.day + 1;
            setGame((prev) => ({
              ...prev,
              day: nextDay,
              milestoneReached: prev.milestoneReached || prev.money >= GAME_CONSTANTS.MILESTONE_MONEY,
            }));
            setPhase('prep');
            setStatusBanner(`Đi câu cá thư giãn xong rồi! Chào mừng sang Ngày ${nextDay}!`);
          }}
        />
      )}

      {/* MÀN HÌNH BÁN HÀNG */}
      {username && phase === 'playing' && (
        <main>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', background: '#ffffff', border: '1px solid #fed7aa', borderRadius: 10, padding: '5px 9px', marginBottom: 7, fontSize: 12, fontWeight: 700 }}>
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

          {/* THANH HÀNG CHỜ (MAX 5 KHÁCH) */}
          <div className="queue-bar">
            <span style={{ fontSize: 10.5, fontWeight: 900, color: '#9a3412', flexShrink: 0 }}>
              👥 Hàng chờ ({queue.length}/{GAME_CONSTANTS.MAX_QUEUE_SIZE}):
            </span>
            {queue.length === 0 ? (
              <span style={{ fontSize: 11, color: '#9a3412', fontStyle: 'italic' }}>Trống</span>
            ) : (
              queue.map((c, idx) => {
                const isUrgent = c.patienceLeft <= 10;
                return (
                  <div
                    key={c.uid}
                    className={`queue-slot ${idx === 0 ? 'queue-slot-active' : ''} ${isUrgent ? 'queue-slot-urgent' : ''}`}
                  >
                    <span>#{idx + 1}</span>
                    <span style={{ maxWidth: 64, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.archetype.name.split(' ')[0]} {c.archetype.name.split(' ')[1] || ''}
                    </span>
                    {c.drinks.length > 1 && (
                      <span style={{ background: '#ea580c', color: '#fff', borderRadius: 5, padding: '0 4px', fontSize: 9.5 }}>
                        {c.drinks.length}ly
                      </span>
                    )}
                    <span style={{ color: isUrgent ? '#dc2626' : '#15803d' }}>{c.patienceLeft}s</span>
                  </div>
                );
              })
            )}
          </div>

          {/* KHU VỰC KHÁCH + TEM BILL 1–3 LY */}
          <div className="customer-card">
            {activeCustomer ? (
              <>
                <div style={{ textAlign: 'center', flexShrink: 0 }}>
                  <ChibiCustomer archetype={activeCustomer.archetype} mood={activeMood} size={72} />
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#7c2d12', maxWidth: 78, lineHeight: 1.15 }}>
                    {activeCustomer.archetype.name}
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11.5, fontStyle: 'italic', marginBottom: 4, color: '#431407' }}>
                    “{activeCustomer.quote}”
                  </div>

                  <div className="receipt-ticket">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, fontWeight: 800, borderBottom: '1px dashed #cbd5e1', paddingBottom: 2 }}>
                      <span style={{ color: '#c2410c' }}>
                        {activeCustomer.isAppOrder ? '📱 ĐƠN APP' : '🧾 ORDER'} · {activeCustomer.drinks.length} LY
                      </span>
                      <span style={{ color: activeCustomer.patienceLeft <= 10 ? '#dc2626' : '#0f172a' }}>
                        ⏱️ {activeCustomer.patienceLeft}s
                      </span>
                    </div>

                    <div className="receipt-cup-list">
                      {activeCustomer.drinks.map((d, dIdx) => {
                        const isTarget = activeDrink && activeDrink.id === d.id;
                        const iceLabel = ICE_LEVELS.find((i) => i.level === d.wantIce)?.label;
                        const topText = d.wantToppings
                          .map((tid) => {
                            const t = TOPPINGS.find((x) => x.id === tid);
                            return `${t.icon}${t.short}`;
                          })
                          .join('+');

                        return (
                          <div
                            key={d.id}
                            className={`receipt-cup-item ${
                              d.done ? 'receipt-cup-done' : isTarget ? 'receipt-cup-active' : 'receipt-cup-pending'
                            }`}
                          >
                            {d.done ? '✅' : isTarget ? '👉' : '⏳'} Ly {dIdx + 1}:{' '}
                            <strong>{FLAVORS[d.wantFlavor].short}</strong> · {iceLabel} · {topText}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ height: 5, background: '#fed7aa', borderRadius: 99, overflow: 'hidden', marginTop: 5 }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(100, (activeCustomer.patienceLeft / activeCustomer.maxPatience) * 100)}%`,
                        background: activeCustomer.patienceLeft <= 10 ? '#ef4444' : '#22c55e',
                        transition: 'width 0.4s linear',
                      }}
                    />
                  </div>

                  {activeCustomer.isTransfer && (
                    <div style={{ marginTop: 5, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      {autoDetectedFake ? (
                        <>
                          <span style={{ fontSize: 11, fontWeight: 800, color: '#dc2626' }}>🔊 BILL GIẢ!</span>
                          <button onClick={handleKickScammer} style={kickBtn}>Đuổi ngay!</button>
                        </>
                      ) : bankVerified && activeCustomer.isFakeTransfer ? (
                        <button onClick={handleKickScammer} style={kickBtn}>🚫 Đuổi bill giả!</button>
                      ) : !bankVerified && !game.upgrades.transfer_speaker ? (
                        <button
                          disabled={checkingBank}
                          onClick={handleCheckBank}
                          style={{ padding: '4px 9px', borderRadius: 7, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: 11, cursor: 'pointer' }}
                        >
                          {checkingBank ? 'Đang check...' : '🔍 Check app CK'}
                        </button>
                      ) : (
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d' }}>✓ CK thật!</span>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : walkAwayGuest ? (
              <>
                <ChibiCustomer archetype={walkAwayGuest.archetype} mood="expensive" size={70} />
                <div style={{ flex: 1, fontSize: 12, fontStyle: 'italic', color: '#b91c1c', fontWeight: 700 }}>
                  “{walkAwayGuest.quote}”
                </div>
              </>
            ) : (
              <div style={{ width: '100%', textAlign: 'center', color: '#9a3412', fontWeight: 600, fontSize: 13, padding: '14px 0' }}>
                Đang chờ khách hàng ghé quầy...
              </div>
            )}
          </div>

          {/* QUẦY PHA CHẾ */}
          <div style={{ background: '#ffffff', border: '2px solid #fed7aa', borderRadius: 14, padding: 9, marginBottom: 8 }}>
            <div className="prep-station-top">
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
                  <button disabled={!activeCustomer} onClick={handleServeCup} style={{ flex: 2, padding: '7px 4px', borderRadius: 7, border: 'none', background: '#16a34a', color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>
                    {activeCustomer && activeCustomer.drinks.length > 1
                      ? `✅ Giao Ly ${activeCustomer.drinks.filter((d) => d.done).length + 1}/${activeCustomer.drinks.length}`
                      : '✅ Giao Ly'}
                  </button>
                </div>
              </div>

              <div style={{ minWidth: 0 }}>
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
                  {game.upgrades.auto_pour_70 ? '⚡ Máy rót tự động đang bật: Bấm 1 lần tự cân đúng 70%!' : '👇 Nhấn ĐÈ vào bình nước bên dưới để rót (tới vạch 70%)'}
                </div>

                <div style={{ display: 'flex', gap: 4, marginBottom: 5 }}>
                  {DRINK_CATEGORIES.map((c) => {
                    const hasHintInTab = Boolean(
                      activeDrink && pourLevel === 0 && FLAVORS[activeDrink.wantFlavor]?.category === c.id
                    );
                    return (
                      <button
                        key={c.id}
                        onClick={() => setDrinkCat(c.id)}
                        style={{
                          flex: 1,
                          padding: '4px 3px',
                          borderRadius: 7,
                          border: hasHintInTab && drinkCat !== c.id ? '1.5px solid #ea580c' : 'none',
                          fontSize: 10.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                          background: drinkCat === c.id ? '#ea580c' : '#ffedd5',
                          color: drinkCat === c.id ? '#fff' : '#7c2d12',
                          whiteSpace: 'normal',
                          minWidth: 0,
                          lineHeight: 1.15,
                        }}
                      >
                        {c.label}{hasHintInTab && drinkCat !== c.id ? ' •' : ''}
                      </button>
                    );
                  })}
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
                        autoPour={Boolean(game.upgrades.auto_pour_70)}
                        highlightHint={Boolean(activeDrink && pourLevel === 0 && activeDrink.wantFlavor === f.id)}
                        onStartPour={handleStartPour}
                        onStopPour={() => setIsPouring(false)}
                        onRefillTank={handleRefillTank}
                      />
                    ))}
                </div>
              </div>
            </div>

            {/* KHAY INOX ĐÁ & TOPPING */}
            <div className="inox-counter">
              <div className="inox-grid">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <button
                    onClick={handleAddIce}
                    className={`inox-tray ${(game.iceStock ?? 0) === 0 ? 'inox-tray-empty' : ''}`}
                    style={{ width: '100%' }}
                  >
                    <span style={{ position: 'absolute', top: 2, left: 4, fontSize: 9, fontWeight: 800, color: '#0369a1' }}>{cupIce}/3</span>
                    <span style={{ position: 'absolute', top: 2, right: 4, fontSize: 9.5, fontWeight: 800, color: (game.iceStock ?? 0) === 0 ? '#dc2626' : '#0369a1' }}>
                      {game.iceStock ?? 0}
                    </span>
                    <div style={{ fontSize: 24, lineHeight: 1.1 }}>🧊</div>
                    <div style={{ fontSize: 10, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                      {cupIce === 0 ? 'Đá viên' : ICE_LEVELS[cupIce - 1].label}
                    </div>
                  </button>
                  {(game.iceStock ?? 0) === 0 && (
                    <button
                      onClick={handleUrgentIceRestock}
                      style={{ padding: '2px', borderRadius: 5, border: 'none', background: '#0284c7', color: '#fff', fontSize: 8.5, fontWeight: 700, cursor: 'pointer' }}
                    >
                      🧊 Mua đá
                    </button>
                  )}
                </div>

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
      {username && phase === 'bankrupt' && (
        <section className="pop-in" style={{ background: '#ffffff', border: '3px solid #dc2626', borderRadius: 16, padding: 20, textAlign: 'center' }}>
          <ChibiCustomer isBoss mood="shocked" size={115} />
          <h2 style={{ fontSize: 21, margin: '8px 0', color: '#b91c1c' }}>💸 {displayShopName} PHÁ SẢN Ở NGÀY {game.day}!</h2>
          <p style={{ fontSize: 13.5, color: '#431407', lineHeight: 1.55, maxWidth: 460, margin: '0 auto 14px' }}>
            Quỹ của bạn đã cạn ({formatVND(game.money)}) và hết sạch nguyên liệu bán tiếp!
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
          isAdmin={isAdmin}
          onOpenAdmin={() => { setShowShop(false); setShowAdmin(true); }}
          state={game}
          onBuyIce={handleBuyIce}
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

      {showGarage && (
        <GarageModal
          money={game.money}
          avatar={game.avatar}
          fishingState={game.fishing}
          garageState={game.garage}
          onUpdateGame={setGame}
          onClose={() => setShowGarage(false)}
        />
      )}

      {showGoldMine && (
        <GoldMiningModal
          money={game.money}
          goldPhan={game.goldPhan || 0}
          onUpdateGame={setGame}
          onClose={() => setShowGoldMine(false)}
        />
      )}

      {showFishGame && (
        <FishDevourModal
          money={game.money}
          onUpdateGame={setGame}
          onClose={() => setShowFishGame(false)}
        />
      )}

      {showGarden && (
        <GardenView
          money={game.money}
          weather={weather}
          gardenState={game.garden}
          onUpdateGame={setGame}
          onClose={() => setShowGarden(false)}
        />
      )}

      {showAquarium && (
        <AquariumModal
          shopName={displayShopName}
          aquarium={game.aquarium || []}
          likes={game.likes || 0}
          onTakeOutFromAquarium={(fishUid) => {
            setGame((prev) => {
              const target = (prev.aquarium || []).find((x) => x.uid === fishUid);
              if (!target) return prev;
              const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
              return {
                ...prev,
                aquarium: (prev.aquarium || []).filter((x) => x.uid !== fishUid),
                fishing: {
                  ...f,
                  bucket: [target, ...(f.bucket || [])],
                },
              };
            });
            setStatusBanner('🧺 Đã bắt cá từ bể cá đưa lại vào Giỏ Cá!');
          }}
          onSellFromAquarium={(fishUid) => {
            setGame((prev) => {
              const target = (prev.aquarium || []).find((x) => x.uid === fishUid);
              if (!target) return prev;
              return {
                ...prev,
                money: prev.money + (target.sellPrice || 0),
                aquarium: (prev.aquarium || []).filter((x) => x.uid !== fishUid),
              };
            });
          }}
          onClose={() => setShowAquarium(false)}
        />
      )}

      {showNeighbors && (
        <NeighborsModal
          currentUsername={username}
          currentShopName={displayShopName}
          myAvatar={game.avatar}
          money={game.money}
          iceStock={game.iceStock ?? 0}
          onApplySelfPatch={setGame}
          onClose={() => setShowNeighbors(false)}
        />
      )}

      {showAvatar && (
        <AvatarModal
          avatar={game.avatar}
          money={game.money}
          fishingState={game.fishing}
          onBuyItem={(cost, nextAvatar) =>
            setGame((prev) => ({
              ...prev,
              money: Math.max(0, prev.money - cost),
              avatar: nextAvatar,
            }))
          }
          onSave={(newAv) => setGame((prev) => ({ ...prev, avatar: newAv }))}
          onClose={() => setShowAvatar(false)}
        />
      )}

      {showChat && (
        <ChatModal
          username={username}
          shopName={displayShopName}
          onClose={() => setShowChat(false)}
        />
      )}

      {showGambling && (
        <GamblingModal
          username={username}
          shopName={displayShopName}
          money={game.money}
          neonReady={neonReady}
          onApplyResult={handleGamblingResult}
          onClose={() => setShowGambling(false)}
        />
      )}

      {showAdmin && (
        <AdminModal
          currentUsername={username}
          currentMoney={game.money}
          onAdjustSelfMoney={(delta) => setGame((prev) => ({ ...prev, money: prev.money + delta }))}
          onSetSelfState={(patch) => setGame((prev) => ({ ...prev, ...patch }))}
          onUnlockAllTest={() => {
            setGame((prev) => {
              const nextFlavors = { ...prev.unlockedFlavors };
              const nextTanks = { ...prev.tankLevels };
              Object.keys(FLAVORS).forEach((fid) => {
                nextFlavors[fid] = true;
                nextTanks[fid] = GAME_CONSTANTS.TANK_MAX_USES;
              });
              const nextTops = { ...prev.unlockedToppings };
              const nextStock = { ...prev.stock };
              TOPPINGS.forEach((t) => {
                nextTops[t.id] = true;
                nextStock[t.id] = (nextStock[t.id] || 0) + 25;
              });
              return {
                ...prev,
                hasSign: true,
                iceStock: (prev.iceStock ?? 0) + 30,
                unlockedFlavors: nextFlavors,
                tankLevels: nextTanks,
                unlockedToppings: nextTops,
                stock: nextStock,
                upgrades: { transfer_speaker: true, smooth_tap: true, auto_pour_70: true },
              };
            });
          }}
          onTriggerUrbanQte={() => {
            setPhase('playing');
            setUrbanAlert(3);
            sound.playSiren();
          }}
          onTriggerEodEvent={() => {
            finishShift();
          }}
          onClose={() => setShowAdmin(false)}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          currentUsername={username}
          currentShop={{ shopName: displayShopName, day: game.day, money: game.money, avgRating, elegance: eleganceScore }}
          neonReady={neonReady}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {(!username || showAuth) && (
        <AuthModal
          currentUser={username}
          forceLogin={!username}
          neonReady={neonReady}
          currentGameState={game}
          onAuthSuccess={handleAuthSuccess}
          onClose={() => setShowAuth(false)}
        />
      )}
    </div>
  );
}

const statPill = { background: 'rgba(255,255,255,0.2)', padding: '4px 8px', borderRadius: 99, fontSize: 11.5, fontWeight: 800 };
const subNavBtn = { padding: '5px 9px', borderRadius: 8, border: 'none', fontSize: 11.5, fontWeight: 800, cursor: 'pointer' };
const kickBtn = { padding: '4px 9px', borderRadius: 7, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' };
