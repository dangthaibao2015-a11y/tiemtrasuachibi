import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FISHING_BAITS,
  FISHING_RODS,
  FISHING_SNACKS,
  FISHING_STAMINA,
  FISHING_UMBRELLAS,
  FISH_SPECIES,
  GARDEN_CONSTANTS,
  createInitialFishingState,
  formatVND,
} from '../data/gameConfig';
import { syncFishingRoom } from '../utils/neonClient';
import { sound } from '../utils/sound';
import ChibiAvatar from './ChibiAvatar';
import FishSprite from './FishSprite';

const SHADOW_SIZE = {
  small: 38,
  medium: 52,
  large: 68,
  boss: 86,
};

function pickFish(rod, bait, weather, zone = 'freshwater') {
  const zonePool = FISH_SPECIES.filter((f) => f.habitat === zone);
  const basePool = zonePool.length > 0 ? zonePool : FISH_SPECIES;
  const rareRate = Math.min(0.9, 0.25 + (rod?.rareBonus || 0) + (bait?.rareBonus || 0) + (weather?.fishRareBonus || 0));
  const bossRate = Math.min(0.55, 0.04 + (rod?.bossBonus || 0) + (bait?.bossBonus || 0) + (weather?.fishBossBonus || 0));
  const roll = Math.random();

  let pool = basePool.filter((f) => f.rarity === 'Thường');
  if (roll < bossRate) pool = basePool.filter((f) => f.rarity === 'Boss');
  else if (roll < bossRate + rareRate * 0.45) pool = basePool.filter((f) => f.rarity === 'Cực hiếm');
  else if (roll < bossRate + rareRate) pool = basePool.filter((f) => f.rarity === 'Hiếm');
  if (pool.length === 0) pool = basePool;

  const species = pool[Math.floor(Math.random() * pool.length)] || FISH_SPECIES[0];
  const weight = Number((species.minWeight + Math.random() * (species.maxWeight - species.minWeight)).toFixed(2));
  const weightRatio = (weight - species.minWeight) / Math.max(0.01, species.maxWeight - species.minWeight);
  const isCrown = weightRatio >= 0.85 || Math.random() < 0.08 + (rod?.bossBonus || 0) * 0.5;
  const sellPrice = Math.round((species.basePrice * (0.85 + weightRatio * 0.45) * (isCrown ? 1.5 : 1)) / 1000) * 1000;

  const isBigFish = Number(species.difficulty || 1) >= 3 || species.shadow === 'large' || species.shadow === 'boss';
  const requiredBites = isBigFish
    ? 3 + Math.floor(Math.random() * 5) // 3..7 nhịp cho cá bự / Boss
    : Number(species.difficulty || 1) === 2
    ? 2 + Math.floor(Math.random() * 3) // 2..4 nhịp cho cá vừa
    : 1 + Math.floor(Math.random() * 2); // 1..2 nhịp cho cá nhỏ

  return {
    uid: `fish_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    speciesId: species.id,
    name: species.name,
    icon: species.icon,
    shadow: species.shadow,
    rarity: species.rarity,
    color: species.color,
    difficulty: species.difficulty,
    requiredBites,
    weight,
    isCrown,
    sellPrice,
  };
}

export default function FishingView({ username = '', shopName = 'Tiệm Trà Sữa Chibi', day, money, weather, avatar, aquarium = [], fishingState, onUpdateGame, onFinishDayOff }) {
  const fishing = { ...createInitialFishingState(), ...(fishingState || {}) };
  const activeZone = fishing.zone === 'saltwater' ? 'saltwater' : 'freshwater';
  const isSalt = activeZone === 'saltwater';
  const rodObj = FISHING_RODS.find((r) => r.id === fishing.equippedRod) || FISHING_RODS[0];
  const rodData = fishing.ownedRods?.[rodObj.id] || { durability: rodObj.maxDurability, maxDurability: rodObj.maxDurability };
  const baitObj = FISHING_BAITS.find((b) => b.id === fishing.equippedBait) || FISHING_BAITS[0];
  const baitCount = fishing.baits?.[baitObj.id] || 0;
  const umbrellaObj = FISHING_UMBRELLAS.find((u) => u.id === fishing.equippedUmbrella) || FISHING_UMBRELLAS[0];

  const [subTab, setSubTab] = useState('shop'); // 'shop' | 'snacks' | 'bucket' | 'book'
  const [stage, setStage] = useState('idle'); // 'idle' | 'casting' | 'waiting' | 'bite' | 'reeling' | 'caught' | 'escaped'
  const [nibblePulse, setNibblePulse] = useState(0);
  const [activeFish, setActiveFish] = useState(null);
  const [reelProgress, setReelProgress] = useState(0);
  const [reelTimeLeft, setReelTimeLeft] = useState(0);
  const [hookedBites, setHookedBites] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Ngồi ghế chill câu cá thôi! Bấm nút tròn bên phải để quăng cần nhé.');

  // Thể lực 100% -> 20% bắt buộc về nhà + ăn vặt tối đa 3 món/buổi
  const [stamina, setStamina] = useState(FISHING_STAMINA.MAX);
  const [snacksEaten, setSnacksEaten] = useState(0);
  const [eatBubble, setEatBubble] = useState('');

  const [isDesktop, setIsDesktop] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 820 : false));

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 820);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [tick, setTick] = useState(0);
  const [bobberPos, setBobberPos] = useState({ x: 162, y: 132 });
  const timersRef = useRef([]);

  const isExhausted = stamina <= FISHING_STAMINA.MIN_FORCE_HOME;

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    const iv = setInterval(() => setTick((t) => (t + 1) % 3600), 60);
    return () => {
      clearInterval(iv);
      clearAllTimers();
    };
  }, []);

  // Chỉ tụt thể lực khi đang câu ('casting' | 'waiting' | 'bite' | 'reeling'); ngồi nghỉ ('idle' | 'caught' | 'escaped') thì không tụt!
  const isActivelyFishing = stage === 'casting' || stage === 'waiting' || stage === 'bite' || stage === 'reeling' || stage === 'landing';

  useEffect(() => {
    if (isExhausted || !isActivelyFishing) return;
    const wId = weather?.id || 'cool';
    const baseDrain = FISHING_STAMINA.BASE_DRAIN_PER_SEC[wId] || 0.27;
    const reduction = wId === 'cool' ? 0 : umbrellaObj.drainReduction || 0;
    const drainPerSec = Number((baseDrain * (1 - reduction)).toFixed(3));

    const iv = setInterval(() => {
      setStamina((prev) => {
        const next = Math.max(FISHING_STAMINA.MIN_FORCE_HOME, Number((prev - drainPerSec).toFixed(2)));
        if (next <= FISHING_STAMINA.MIN_FORCE_HOME && prev > FISHING_STAMINA.MIN_FORCE_HOME) {
          clearAllTimers();
          sound.playFail();
          setStage('idle');
          setStatusMsg('😵 Kiệt sức rồi (còn 20%)! Về quán nghỉ ngơi sang ngày mới thôi!');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [isActivelyFishing, isExhausted, umbrellaObj.drainReduction, weather?.id]);

  // Thanh kéo cá đếm ngược khi đang giằng co
  useEffect(() => {
    if (stage !== 'reeling' || !activeFish) return;
    const decayPerTick = activeFish.difficulty === 4 ? 3.5 : activeFish.difficulty === 3 ? 2.7 : activeFish.difficulty === 2 ? 1.9 : 1.1;
    const iv = setInterval(() => {
      setReelProgress((prev) => Math.max(0, prev - decayPerTick));
      setReelTimeLeft((prev) => {
        if (prev <= 0.1) {
          clearInterval(iv);
          sound.playFail();
          setStage('escaped');
          setStatusMsg(`💨 ${activeFish.name} vùng vẫy mạnh quá nên đứt dây chạy mất rồi!`);
          return 0;
        }
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(iv);
  }, [activeFish, stage]);

  const hookedBitesRef = useRef(0);
  const [isFakeNibble, setIsFakeNibble] = useState(false);

  const handleCloseCaughtModal = () => {
    clearAllTimers();
    setIsFakeNibble(false);
    setStage('idle');
    setActiveFish(null);
    setHookedBites(0);
    hookedBitesRef.current = 0;
    setStatusMsg('Đã đóng bảng cá! Bấm nút QUĂNG bên phải để quăng cần mới nhé.');
  };

  const triggerLineSnap = (fish, reasonText) => {
    clearAllTimers();
    setIsFakeNibble(false);
    sound.playFail();
    setStage('escaped');
    setStatusMsg(`💥 Đứt dây rồi! ${reasonText || `${fish.name} vùng vẫy mạnh quá làm đứt cước!`}`);
  };

  const finalizeCaughtFish = (fish) => {
    clearAllTimers();
    setIsFakeNibble(false);
    sound.playWin();
    setStage('caught');
    if (fish.difficulty >= 3) {
      setStamina((s) => Math.max(FISHING_STAMINA.MIN_FORCE_HOME, Number((s - 1.5).toFixed(1))));
    }
    setStatusMsg(`🎉 Câu lên ${fish.name} (${fish.weight}kg${fish.isCrown ? ' 👑' : ''}) — ${formatVND(fish.sellPrice)}!`);
    onUpdateGame((prevGame) => {
      const f = { ...createInitialFishingState(), ...(prevGame.fishing || {}) };
      const prevRec = f.encyclopedia?.[fish.speciesId] || { count: 0, maxWeight: 0, crown: false };
      return {
        ...prevGame,
        fishing: {
          ...f,
          bucket: [fish, ...(f.bucket || [])],
          encyclopedia: {
            ...(f.encyclopedia || {}),
            [fish.speciesId]: {
              count: prevRec.count + 1,
              maxWeight: Math.max(prevRec.maxWeight, fish.weight),
              crown: prevRec.crown || fish.isCrown,
            },
          },
        },
      };
    });
  };

  // Lên lịch nhịp ăn thật [!] sau một số lần nhấp/rỉa giả ngẫu nhiên (0..3 lần) để tạo cảm giác hồi hộp
  const scheduleNextBiteCycle = (fish, currentHookedCount) => {
    clearAllTimers();
    setIsFakeNibble(false);
    setStage('waiting');
    setStatusMsg(
      currentHookedCount > 0
        ? `🌊 Cá vẫn đang ngậm mồi... Cẩn thận nhịp rỉa giả, chờ [!] ăn thật hãy giật!`
        : `🌊 Phao đã rơi xuống hồ! Chờ bóng cá ăn thật hiện [!] hãy giật...`
    );

    // Số lần nhấp/rỉa giả ngẫu nhiên (0 đến 3 lần, không cố định 1-2)
    const fakeCount = Math.floor(Math.random() * 4);
    let elapsed = 0;
    for (let i = 1; i <= fakeCount; i++) {
      elapsed += Math.round((550 + Math.random() * 850) * baitObj.speedFactor);
      const tStartFake = setTimeout(() => {
        sound.playPourTick(45);
        setIsFakeNibble(true);
        setNibblePulse((n) => n + 1);
        setStatusMsg(`〰️ Phao rung nhẹ! Cá chỉ mới rỉa/nhấp giả thôi... Đừng giật hụt!`);
      }, elapsed);
      timersRef.current.push(tStartFake);

      elapsed += Math.round((320 + Math.random() * 320) * baitObj.speedFactor);
      const tEndFake = setTimeout(() => {
        setIsFakeNibble(false);
      }, elapsed);
      timersRef.current.push(tEndFake);
    }

    elapsed += Math.round((650 + Math.random() * 750) * baitObj.speedFactor);
    const biteTimer = setTimeout(() => {
      setIsFakeNibble(false);
      sound.playTingTing();
      setStage('bite');
      setStatusMsg(`❗ CÁ CẮN THẬT RỒI! Bấm nút GIẬT ngay!`);

      const missTimer = setTimeout(() => {
        sound.playFail();
        setStage('escaped');
        setStatusMsg(`💨 Chậm nhịp mất rồi! ${fish.name} nhả mồi bơi mất.`);
      }, Math.max(1350, rodObj.biteWindowMs - currentHookedCount * 90));
      timersRef.current.push(missTimer);
    }, elapsed);
    timersRef.current.push(biteTimer);
  };

  const [nibbleDriftOffset, setNibbleDriftOffset] = useState({ dx: 0, dy: 0 });
  const [thrashSnapAtSec, setThrashSnapAtSec] = useState(null);

  const handleCastLine = () => {
    if (stage === 'caught') {
      setStatusMsg('📌 Đang mở thẻ cá — bấm nút "Đóng" trên thẻ cá để quăng cần mới nhé!');
      return;
    }
    if (isExhausted) {
      sound.playFail();
      setStatusMsg('😵 Bạn đã kiệt sức (20%), hãy bấm Về quán để nghỉ ngơi!');
      return;
    }
    if (rodData.durability <= 0) {
      sound.playFail();
      setStatusMsg(`Cần ${rodObj.name} đã hỏng! Vào tab Cần & Dù để sửa nhé.`);
      setSubTab('shop');
      return;
    }
    if (baitCount <= 0) {
      sound.playFail();
      setStatusMsg(`❌ Hết ${baitObj.icon} ${baitObj.name} (còn 0)! Hãy mua thêm mồi ở tab Cần & Dù bên dưới để quăng tiếp.`);
      setSubTab('shop');
      return;
    }

    clearAllTimers();
    setIsFakeNibble(false);
    setNibbleDriftOffset({ dx: 0, dy: 0 });
    setThrashSnapAtSec(null);
    sound.playIce();
    hookedBitesRef.current = 0;
    setHookedBites(0);

    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      const curRod = f.ownedRods?.[rodObj.id] || { durability: rodObj.maxDurability, maxDurability: rodObj.maxDurability };
      return {
        ...prev,
        fishing: {
          ...f,
          baits: { ...f.baits, [baitObj.id]: Math.max(0, (f.baits?.[baitObj.id] || 0) - 1) },
          ownedRods: { ...f.ownedRods, [rodObj.id]: { ...curRod, durability: Math.max(0, curRod.durability - 1) } },
        },
      };
    });

    const fish = pickFish(rodObj, baitObj, weather, activeZone);
    const targetX = 135 + Math.round(Math.random() * 95);
    const targetY = 98 + Math.round(Math.random() * 48);
    setBobberPos({ x: targetX, y: targetY });
    setActiveFish(fish);
    setNibblePulse(0);
    setStage('casting');
    setStatusMsg('🎣 Vung cần quăng phao ra hồ...');

    const landTimer = setTimeout(() => {
      scheduleNextBiteCycle(fish, 0);
    }, 360);
    timersRef.current.push(landTimer);
  };

  // Khi cá nhấp/rỉa giả: cá di chuyển ra xa phao một chút rồi quay lại rỉa/nhấp tiếp tạo cảm giác hồi hộp
  const scheduleNextBiteCycle = (fish, currentHookedCount) => {
    clearAllTimers();
    setIsFakeNibble(false);
    setNibbleDriftOffset({ dx: 0, dy: 0 });
    setStage('waiting');
    setStatusMsg(
      currentHookedCount > 0
        ? '🌊 Cá ngậm mồi rồi lượn ra xa một xíu... Coi chừng nhấp giả, chờ [!] ăn thật hãy giật!'
        : '🌊 Phao đã nổi trên mặt nước! Cá đang dò mồi, chờ [!] ăn thật hãy giật...'
    );

    const fakeCount = Math.floor(Math.random() * 4); // 0..3 lần nhấp giả ngẫu nhiên
    let elapsed = 0;

    for (let i = 1; i <= fakeCount; i++) {
      // Cá nhấp nhẹ rồi hơi trôi/di chuyển ra xa một chút
      elapsed += Math.round((480 + Math.random() * 680) * baitObj.speedFactor);
      const driftX = -(18 + Math.round(Math.random() * 20));
      const driftY = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.round(Math.random() * 8));

      const tStartFake = setTimeout(() => {
        sound.playPourTick(45);
        setIsFakeNibble(true);
        setNibblePulse((n) => n + 1);
        setNibbleDriftOffset({ dx: driftX, dy: driftY });
        setStatusMsg('〰️ Cá nhấp nhẹ rồi di chuyển ra xa một xíu... Đừng giật hụt!');
      }, elapsed);
      timersRef.current.push(tStartFake);

      // Cá lượn ngược lại gần phao chuẩn bị nhấp tiếp
      elapsed += Math.round((420 + Math.random() * 420) * baitObj.speedFactor);
      const tReturnFake = setTimeout(() => {
        setIsFakeNibble(false);
        setNibbleDriftOffset({ dx: -6, dy: 0 });
        setStatusMsg('〰️ Cá lại bơi áp sát phao... Chờ nhịp ăn thật [!] nhé!');
      }, elapsed);
      timersRef.current.push(tReturnFake);
    }

    elapsed += Math.round((620 + Math.random() * 720) * baitObj.speedFactor);
    const biteTimer = setTimeout(() => {
      setIsFakeNibble(false);
      setNibbleDriftOffset({ dx: 0, dy: 0 });
      sound.playTingTing();
      setStage('bite');
      setStatusMsg('❗ CÁ CẮN MỒI RỒI! Bấm nút GIẬT ngay!');

      const missTimer = setTimeout(() => {
        sound.playFail();
        setStage('escaped');
        setStatusMsg(`💨 Chậm nhịp mất rồi! ${fish.name} nhả mồi bơi đi.`);
      }, Math.max(1350, rodObj.biteWindowMs - currentHookedCount * 80));
      timersRef.current.push(missTimer);
    }, elapsed);
    timersRef.current.push(biteTimer);
  };

  const handleLeftButtonPress = () => {
    if (stage === 'caught') {
      setStatusMsg('📌 Hãy bấm nút "Đóng" trên bảng thông tin cá trước khi quăng cần mới!');
      return;
    }
    if (isExhausted) return;
    if (stage === 'idle' || stage === 'escaped') {
      handleCastLine();
    } else if (stage === 'waiting') {
      clearAllTimers();
      setIsFakeNibble(false);
      setNibbleDriftOffset({ dx: 0, dy: 0 });
      sound.playFail();
      setStage('escaped');
      setStatusMsg('😅 Giật trúng lúc cá chỉ nhấp giả / đang lượn ra rồi! Cá giật mình chạy mất.');
    } else if (stage === 'bite' && activeFish) {
      clearAllTimers();
      setIsFakeNibble(false);
      setNibbleDriftOffset({ dx: 0, dy: 0 });

      const nextCount = hookedBitesRef.current + 1;
      hookedBitesRef.current = nextCount;
      setHookedBites(nextCount);
      sound.playTopping();

      if (nextCount < (activeFish.requiredBites || 1)) {
        setStatusMsg('⚡ Đã nhấp trúng! Cá khựng lại rồi sắp di chuyển nhấp tiếp — giữ bình tĩnh!');
        const tNext = setTimeout(() => {
          scheduleNextBiteCycle(activeFish, nextCount);
        }, 380 + Math.floor(Math.random() * 260));
        timersRef.current.push(tNext);
      } else {
        // Bắt đầu kéo lên (2.0s): cá vẫy/quẩy đuôi mạnh và có thể ĐỨT DÂY ngay trong lúc đang kéo & cá đang vẫy!
        sound.playWin();
        setReelProgress(100);
        setReelTimeLeft(2.0);
        setStage('landing');
        setStatusMsg(`🔥 Đang kéo lên! ${activeFish.name} đang vẫy đuôi mạnh — coi chừng đứt dây!`);

        const rodResist = rodObj.id === 'golden' ? 0.05 : rodObj.id === 'carbon' ? 0.1 : 0.16;
        const thrashSnapChance = Math.min(
          0.42,
          Math.max(0.08, (activeFish.difficulty - 1) * 0.085 + 0.08 - rodResist * 0.5)
        );
        const willSnapWhileThrashing = Math.random() < thrashSnapChance;
        const snapDelayMs = willSnapWhileThrashing ? 550 + Math.floor(Math.random() * 1150) : null;

        if (willSnapWhileThrashing && snapDelayMs !== null) {
          const tSnap = setTimeout(() => {
            triggerLineSnap(activeFish, `Đang kéo lên lúc ${activeFish.name} vẫy đuôi dữ dội thì đứt dây cước!`);
          }, snapDelayMs);
          timersRef.current.push(tSnap);
        } else {
          const tLandDone = setTimeout(() => {
            finalizeCaughtFish(activeFish);
          }, 2000);
          timersRef.current.push(tLandDone);
        }
      }
    }
  };

  const handleBuyOrEquipRod = (r) => {
    const owned = Boolean(fishing.ownedRods?.[r.id]);
    if (owned) {
      sound.playTopping();
      onUpdateGame((prev) => ({ ...prev, fishing: { ...createInitialFishingState(), ...(prev.fishing || {}), equippedRod: r.id } }));
      setStatusMsg(`Đã cầm ${r.icon} ${r.name}!`);
      return;
    }
    if (money < r.price) { sound.playFail(); setStatusMsg(`Không đủ ${formatVND(r.price)}!`); return; }
    sound.playWin();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return { ...prev, money: prev.money - r.price, fishing: { ...f, equippedRod: r.id, ownedRods: { ...f.ownedRods, [r.id]: { durability: r.maxDurability, maxDurability: r.maxDurability } } } };
    });
  };

  const handleRepairRod = (r) => {
    if (money < r.repairCost) { sound.playFail(); setStatusMsg(`Không đủ ${formatVND(r.repairCost)}!`); return; }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return { ...prev, money: prev.money - r.repairCost, fishing: { ...f, ownedRods: { ...f.ownedRods, [r.id]: { durability: r.maxDurability, maxDurability: r.maxDurability } } } };
    });
  };

  const handleBuyOrEquipUmbrella = (u) => {
    const owned = u.id === 'none' || Boolean(fishing.ownedUmbrellas?.[u.id]);
    if (owned) {
      sound.playTopping();
      onUpdateGame((prev) => ({ ...prev, fishing: { ...createInitialFishingState(), ...(prev.fishing || {}), equippedUmbrella: u.id } }));
      setStatusMsg(`Đã chọn ${u.icon} ${u.name}!`);
      return;
    }
    if (money < u.price) { sound.playFail(); setStatusMsg(`Không đủ ${formatVND(u.price)} để mua ${u.name}!`); return; }
    sound.playWin();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        money: prev.money - u.price,
        fishing: {
          ...f,
          equippedUmbrella: u.id,
          ownedUmbrellas: { ...(f.ownedUmbrellas || { none: true }), [u.id]: true },
        },
      };
    });
    setStatusMsg(`⛱️ Đã mua & cắm ${u.name} sau ghế câu (-${formatVND(u.price)})!`);
  };

  const handleBuyBait = (b) => {
    if (money < b.packPrice) { sound.playFail(); setStatusMsg(`Không đủ ${formatVND(b.packPrice)}!`); return; }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return { ...prev, money: prev.money - b.packPrice, fishing: { ...f, equippedBait: b.id, baits: { ...f.baits, [b.id]: (f.baits?.[b.id] || 0) + b.packQty } } };
    });
  };

  const handleBuySnack = (sn) => {
    if (money < sn.price) { sound.playFail(); setStatusMsg(`Không đủ ${formatVND(sn.price)} mua ${sn.name}!`); return; }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        money: prev.money - sn.price,
        fishing: { ...f, snacks: { ...(f.snacks || {}), [sn.id]: (f.snacks?.[sn.id] || 0) + 1 } },
      };
    });
    setStatusMsg(`Đã mua 1 ${sn.icon} ${sn.name} bỏ vào balo!`);
  };

  const handleEatSnack = (sn) => {
    if (isExhausted) { sound.playFail(); setStatusMsg('Đã kiệt sức quá mức, về quán nghỉ thôi!'); return; }
    if (snacksEaten >= FISHING_STAMINA.MAX_SNACKS_PER_SESSION) {
      sound.playFail();
      setStatusMsg(`No bụng rồi! Mỗi buổi câu chỉ ăn uống tối đa ${FISHING_STAMINA.MAX_SNACKS_PER_SESSION} món.`);
      return;
    }
    const qty = fishing.snacks?.[sn.id] || 0;
    if (qty <= 0) return;

    const wId = weather?.id || 'cool';
    let gain = sn.restore;
    if (wId === 'sunny' && sn.sunnyRestore !== undefined) gain = sn.sunnyRestore;
    if (wId === 'rainy' && sn.rainyRestore !== undefined) gain = sn.rainyRestore;

    sound.playWin();
    setSnacksEaten((n) => n + 1);
    setStamina((s) => Math.min(FISHING_STAMINA.MAX, Number((s + gain).toFixed(1))));
    setEatBubble(`${sn.icon} ${sn.soundText} (+${gain}%)`);
    setTimeout(() => setEatBubble(''), 2600);

    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        fishing: { ...f, snacks: { ...(f.snacks || {}), [sn.id]: Math.max(0, (f.snacks?.[sn.id] || 0) - 1) } },
      };
    });
    setStatusMsg(`😋 Đã thưởng thức ${sn.icon} ${sn.name}, hồi +${gain}% thể lực (${snacksEaten + 1}/${FISHING_STAMINA.MAX_SNACKS_PER_SESSION})!`);
  };

  const handleSellFish = (fishUid) => {
    const target = (fishing.bucket || []).find((x) => x.uid === fishUid);
    if (!target) return;
    sound.playTingTing();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return { ...prev, money: prev.money + target.sellPrice, fishing: { ...f, bucket: (f.bucket || []).filter((x) => x.uid !== fishUid) } };
    });
  };

  const handlePutInAquarium = (fishUid) => {
    const target = (fishing.bucket || []).find((x) => x.uid === fishUid);
    if (!target) return;
    if ((aquarium || []).length >= GARDEN_CONSTANTS.MAX_AQUARIUM_FISH) {
      sound.playFail();
      setStatusMsg(`Bể cá đã đầy (${GARDEN_CONSTANTS.MAX_AQUARIUM_FISH} con)!`);
      return;
    }
    sound.playWin();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        aquarium: [target, ...(prev.aquarium || [])].slice(0, GARDEN_CONSTANTS.MAX_AQUARIUM_FISH),
        fishing: { ...f, bucket: (f.bucket || []).filter((x) => x.uid !== fishUid) },
      };
    });
    setStatusMsg(`🐠 Đã thả ${target.name} vào Bể Cá trưng bày trong quán!`);
  };

  const handleSellAllFish = () => {
    const list = fishing.bucket || [];
    if (list.length === 0) return;
    const total = list.reduce((sum, x) => sum + x.sellPrice, 0);
    sound.playWin();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return { ...prev, money: prev.money + total, fishing: { ...f, bucket: [] } };
    });
    setStatusMsg(`💰 Đã bán ${list.length} con cá thu về +${formatVND(total)}!`);
  };

  const bucketTotal = (fishing.bucket || []).reduce((s, x) => s + x.sellPrice, 0);
  const isBusy = stage === 'casting' || stage === 'waiting' || stage === 'bite' || stage === 'reeling' || stage === 'landing';
  const isRainy = weather?.id === 'rainy';
  const isSunny = weather?.id === 'sunny';

  // Coordinates for bobber, rod & swimming fish (cá quẩy mạnh khi stage === 'landing')
  const isLanding = stage === 'landing';
  const struggleX = isLanding ? Math.sin(tick * 1.6) * 24 : stage === 'reeling' ? Math.sin(tick * 0.9) * 18 : 0;
  const struggleY = isLanding ? Math.cos(tick * 1.9) * 11 : stage === 'reeling' ? Math.cos(tick * 1.1) * 7 : stage === 'bite' ? 10 : nibblePulse > 0 ? Math.sin(tick * 0.7) * 3 : Math.sin(tick * 0.15) * 2;
  const curBobX = bobberPos.x + struggleX;
  const curBobY = bobberPos.y + struggleY;

  // Cần câu vươn từ tay phải của Chibi (ngồi nhìn từ sau lưng) chéo thẳng ra giữa hồ
  const rodBaseX = 278;
  const rodBaseY = 204;
  const rodMidX = isLanding || stage === 'reeling' ? 252 : 264;
  const rodMidY = isLanding || stage === 'reeling' ? 146 : 154;
  const rodTipX = isLanding ? 224 + Math.sin(tick * 1.4) * 6 : stage === 'reeling' ? 228 : stage === 'casting' ? 210 : 244;
  const rodTipY = isLanding || stage === 'reeling' ? 130 + Math.sin(tick * 1.5) * 9 : 108;
  const rodColor = rodObj.id === 'golden' ? '#facc15' : rodObj.id === 'carbon' ? '#1e293b' : '#b45309';

  const ambient1X = 45 + ((tick * 0.65) % 245);
  const ambient2X = 270 - ((tick * 0.45) % 235);

  const targetFishX =
    stage === 'waiting'
      ? curBobX - 16 + nibbleDriftOffset.dx + Math.sin(tick * 0.22) * 4
      : curBobX;
  const targetFishY = curBobY + 6 + (stage === 'waiting' ? nibbleDriftOffset.dy : 0);
  const targetSize = activeFish ? SHADOW_SIZE[activeFish.shadow] || 44 : 44;

  const totalSnacksOwned = Object.values(fishing.snacks || {}).reduce((s, v) => s + Number(v || 0), 0);

  const FISHING_ROUND_SEC = 22;
  const [roomInfo, setRoomInfo] = useState(() => {
    const nowSec = Math.floor(Date.now() / 1000);
    return {
      roundId: Math.floor(nowSec / FISHING_ROUND_SEC),
      secLeft: FISHING_ROUND_SEC - (nowSec % FISHING_ROUND_SEC),
    };
  });
  const [roomPlayers, setRoomPlayers] = useState([]);
  const [activeShore, setActiveShore] = useState(1);

  useEffect(() => {
    const iv = setInterval(() => {
      const nowSec = Math.floor(Date.now() / 1000);
      setRoomInfo({
        roundId: Math.floor(nowSec / FISHING_ROUND_SEC),
        secLeft: FISHING_ROUND_SEC - (nowSec % FISHING_ROUND_SEC),
      });
    }, 500);
    return () => clearInterval(iv);
  }, []);

  const cleanPlayerUser = String(username || '').trim().toLowerCase().replace(/^@/, '') || 'khach_cau_ca';

  const currentStageLabel =
    stage === 'casting'
      ? 'Đang quăng cần'
      : stage === 'waiting'
      ? (isFakeNibble ? 'Phao đang rỉa giả' : 'Đang rình cá')
      : stage === 'bite'
      ? 'Cá đang cắn [!]'
      : stage === 'landing'
      ? `Đang kéo ${activeFish?.name || 'cá'} quẩy đuôi`
      : stage === 'caught'
      ? `Vừa câu lên ${activeFish?.name || 'cá'}`
      : stage === 'escaped'
      ? 'Vừa sẩy/đứt dây'
      : 'Đang ngồi ghế';

  useEffect(() => {
    if (!cleanPlayerUser) return;
    let mounted = true;
    const syncNow = async () => {
      const data = await syncFishingRoom(activeZone, {
        action: 'heartbeat',
        username: cleanPlayerUser,
        shopName: shopName || 'Tiệm Trà Sữa Chibi',
        roundId: roomInfo.roundId,
        statusText: currentStageLabel,
        avatar,
      });
      if (!mounted || !data?.ok) return;
      const list = Array.isArray(data.players) ? data.players : [];
      setRoomPlayers(list);
      const me = list.find((p) => p.username === cleanPlayerUser);
      if (me?.shore) setActiveShore(Number(me.shore));
    };
    syncNow();
    const iv = setInterval(syncNow, 3000);
    return () => {
      mounted = false;
      clearInterval(iv);
    };
  }, [activeZone, avatar, cleanPlayerUser, currentStageLabel, roomInfo.roundId, shopName]);

  const handleFlexFish = async (fishObj) => {
    if (!fishObj) return;
    sound.playWin();
    setStatusMsg(`📣 Đã khoe ${fishObj.name} (${fishObj.weight}kg${fishObj.isCrown ? ' 👑' : ''}) với mọi người trong hồ!`);
    const data = await syncFishingRoom(activeZone, {
      action: 'flex_fish',
      username: cleanPlayerUser,
      shopName: shopName || 'Tiệm Trà Sữa Chibi',
      roundId: roomInfo.roundId,
      statusText: `Khoe ${fishObj.name} ${fishObj.weight}kg!`,
      avatar,
      flexFish: {
        speciesId: fishObj.speciesId,
        name: fishObj.name,
        icon: fishObj.icon,
        weight: fishObj.weight,
        isCrown: fishObj.isCrown,
        sellPrice: fishObj.sellPrice,
      },
    });
    if (data?.ok && Array.isArray(data.players)) {
      setRoomPlayers(data.players);
    }
  };

  // Xếp 3 chỗ ngồi ngang trên bờ: 0 = Trái, 1 = Giữa (người đầu tiên ngồi ở giữa), 2 = Phải
  const shorePlayers = roomPlayers.filter((p) => Number(p.shore || 1) === Number(activeShore || 1));
  const seatAssignments = useMemo(() => {
    const map = { 0: null, 1: null, 2: null };
    const sorted = [...shorePlayers].sort((a, b) => Number(a.seatIndex ?? 1) - Number(b.seatIndex ?? 1));
    if (sorted.length > 0) {
      const first = sorted[0];
      if (Number(first.seatIndex) === 1 || sorted.length === 1) {
        map[1] = first;
        for (const p of sorted.slice(1)) {
          const s = Number(p.seatIndex);
          if (s === 0 && !map[0]) map[0] = p;
          else if (s === 2 && !map[2]) map[2] = p;
          else if (!map[0]) map[0] = p;
          else if (!map[2]) map[2] = p;
        }
      } else {
        for (const p of sorted) {
          const s = Number(p.seatIndex);
          if (map[s] === null) map[s] = p;
          else if (!map[1]) map[1] = p;
          else if (!map[0]) map[0] = p;
          else if (!map[2]) map[2] = p;
        }
      }
    }
    if (!map[1]) {
      map[1] = {
        username: cleanPlayerUser,
        shopName: shopName || 'Tiệm Trà Sữa Chibi',
        seatIndex: 1,
        statusText: currentStageLabel,
        avatar,
        flexFish: null,
      };
    }
    return map;
  }, [avatar, cleanPlayerUser, currentStageLabel, shopName, shorePlayers]);

  return (
    <section className="pop-in" style={{ background: '#ffffff', border: '2.5px solid #38bdf8', borderRadius: 18, padding: isDesktop ? 18 : 11 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, color: '#0369a1' }}>🎣 Hồ Câu Cá · {weather?.label}</h2>
          <div style={{ fontSize: 11, color: '#0c4a6e' }}>
            {rodObj.icon} {rodObj.name} ({rodData.durability}/{rodData.maxDurability}) · {baitObj.icon} x{baitCount} · {umbrellaObj.icon} · <strong>Phiên #{roomInfo.roundId} ({roomInfo.secLeft}s)</strong> · 👥 {roomPlayers.length}/12
          </div>
        </div>
        <button
          disabled={isBusy}
          onClick={() => { clearAllTimers(); onFinishDayOff(); }}
          style={{ padding: '6px 10px', borderRadius: 9, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 11.5, cursor: isBusy ? 'not-allowed' : 'pointer' }}
        >
          🏠 Về quán (Ngày {day + 1})
        </button>
      </div>

      {/* CHUYỂN KHU VỰC CÂU KIỂU PLAY TOGETHER: NƯỚC NGỌT vs NƯỚC MẶN */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => {
            sound.playTopping();
            onUpdateGame((prev) => ({ ...prev, fishing: { ...createInitialFishingState(), ...(prev.fishing || {}), zone: 'freshwater' } }));
            setStatusMsg('🌿 Đã sang khu Nước Ngọt (Cá Diếc, Cá Trê, Cá Rồng, Cá Sấu Đầm Lầy...)!');
          }}
          style={{
            padding: '7px 8px',
            borderRadius: 10,
            border: !isSalt ? '2.5px solid #16a34a' : '1px solid #cbd5e1',
            background: !isSalt ? '#dcfce7' : '#f8fafc',
            color: !isSalt ? '#14532d' : '#475569',
            fontWeight: 900,
            fontSize: 11.5,
            cursor: 'pointer',
          }}
        >
          🌿 Hồ Nước Ngọt (Cá Sấu)
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => {
            sound.playTopping();
            onUpdateGame((prev) => ({ ...prev, fishing: { ...createInitialFishingState(), ...(prev.fishing || {}), zone: 'saltwater' } }));
            setStatusMsg('🌊 Đã ra Vùng Nước Mặn (Cá Hề, Mực Ống, Cá Đuối, Cá Mập, Cá Voi...)!');
          }}
          style={{
            padding: '7px 8px',
            borderRadius: 10,
            border: isSalt ? '2.5px solid #0284c7' : '1px solid #cbd5e1',
            background: isSalt ? '#e0f2fe' : '#f8fafc',
            color: isSalt ? '#0369a1' : '#475569',
            fontWeight: 900,
            fontSize: 11.5,
            cursor: 'pointer',
          }}
        >
          🌊 Vùng Nước Mặn (Biển)
        </button>
      </div>

      {/* SÂN KHẤU HỒ CÂU ĐỘNG 2D — CHIBI NGỒI GHẾ XẾP TRÊN BỜ ĐẤT + DÙ CHE + HÌNH CÁ CỤ THỂ */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: isDesktop ? 340 : 245,
          borderRadius: 14,
          overflow: 'hidden',
          border: '2.5px solid #0369a1',
          marginBottom: 8,
          background: isRainy ? '#334155' : '#7dd3fc',
        }}
      >
        <svg viewBox="0 0 380 245" width="100%" height="100%" preserveAspectRatio="none" style={{ display: 'block' }}>
          <defs>
            <linearGradient id="skyGradV23" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isRainy ? '#334155' : isSunny ? '#38bdf8' : '#7dd3fc'} />
              <stop offset="100%" stopColor={isRainy ? '#64748b' : isSunny ? '#fef08a' : '#e0f2fe'} />
            </linearGradient>
            <linearGradient id="lakeGradV23" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isRainy ? '#1e3a8a' : isSalt ? '#0284c7' : '#14b8a6'} />
              <stop offset="55%" stopColor={isRainy ? '#0f172a' : isSalt ? '#0369a1' : '#0f766e'} />
              <stop offset="100%" stopColor="#082f49" />
            </linearGradient>
          </defs>

          {/* Bầu trời + Mặt trời (nếu nắng/mát) */}
          <rect x="0" y="0" width="380" height="72" fill="url(#skyGradV23)" />
          {!isRainy && (
            <circle cx="52" cy="26" r={isSunny ? 18 : 13} fill="#fde047" opacity={isSunny ? 0.95 : 0.8} />
          )}

          {/* Mây trôi */}
          <g transform={`translate(${(tick * 0.22) % 420 - 40}, 14)`} opacity={isRainy ? 0.65 : 0.88}>
            <ellipse cx="32" cy="14" rx="24" ry="10" fill={isRainy ? '#94a3b8' : '#fff'} />
            <ellipse cx="48" cy="12" rx="16" ry="9" fill={isRainy ? '#94a3b8' : '#fff'} />
          </g>
          <g transform={`translate(${((tick * 0.16 + 200) % 420) - 40}, 26)`} opacity={isRainy ? 0.6 : 0.78}>
            <ellipse cx="22" cy="10" rx="18" ry="8" fill={isRainy ? '#94a3b8' : '#fff'} />
            <ellipse cx="36" cy="9" rx="14" ry="7" fill={isRainy ? '#94a3b8' : '#fff'} />
          </g>

          {/* Đồi cỏ & Cây ven bờ xa */}
          <path d="M0 72 Q90 50 185 68 T380 62 L380 82 L0 82 Z" fill="#22c55e" />
          <path d="M0 76 Q110 64 220 74 T380 70 L380 84 L0 84 Z" fill="#16a34a" />
          {/* Bụi lau sậy góc trái */}
          <g stroke="#15803d" strokeWidth="2.5" strokeLinecap="round">
            <line x1="16" y1="84" x2="10" y2="58" />
            <line x1="22" y1="84" x2="24" y2="54" />
            <line x1="28" y1="84" x2="34" y2="60" />
          </g>

          {/* Mặt hồ nước sâu */}
          <rect x="0" y="78" width="380" height="167" fill="url(#lakeGradV23)" />

          {/* Ánh nắng lấp lánh & Gợn sóng */}
          {[96, 134, 174, 212].map((wy, idx) => (
            <path
              key={idx}
              d={`M${((tick * (0.45 + idx * 0.15)) % 44) - 22} ${wy} Q60 ${wy - 3} 120 ${wy} T240 ${wy} T360 ${wy}`}
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2"
            />
          ))}
          {/* Bong bóng nước nổi lên từ đáy hồ */}
          {[80, 165, 225].map((bx, idx) => (
            <circle
              key={idx}
              cx={bx + Math.sin(tick * 0.1 + idx) * 4}
              cy={235 - ((tick * 1.2 + idx * 55) % 140)}
              r="2.4"
              fill="rgba(224,242,254,0.45)"
            />
          ))}

          {/* Bờ đất phủ cỏ xanh trải ngang ở tiền cảnh (góc nhìn thứ 3 từ sau lưng ra hồ) */}
          <path d="M0 202 Q115 190 230 194 T380 198 L380 245 L0 245 Z" fill="#854d0e" stroke="#451a03" strokeWidth="2.4" />
          <path d="M0 198 Q115 186 230 190 T380 194 L380 218 Q230 212 115 215 T0 220 Z" fill="#4ade80" />
          {/* Vài bụi cỏ & Xô đựng cá đặt cạnh ghế xếp */}
          <ellipse cx="195" cy="216" rx="9" ry="4.5" fill="#94a3b8" stroke="#475569" strokeWidth="1.4" />
          <g transform="translate(298, 200)">
            <polygon points="3,4 21,4 18,22 6,22" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />
            <ellipse cx="12" cy="4" rx="9" ry="2.8" fill="#bae6fd" stroke="#0369a1" strokeWidth="1.5" />
            {(fishing.bucket || []).length > 0 && <text x="12" y="4" textAnchor="middle" fontSize="9.5">🐟</text>}
          </g>

          {/* DÙ CHE NẮNG / MƯA cắm bên phải ghế xếp (hơi chếch phải để không che tầm nhìn ra phao) */}
          {umbrellaObj.id !== 'none' && (
            <g opacity="0.93">
              <line x1="334" y1="212" x2="322" y2="122" stroke="#475569" strokeWidth="3.8" strokeLinecap="round" />
              {umbrellaObj.id === 'basic' ? (
                <g>
                  <path d="M272 136 Q322 94 374 132 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.2" />
                  <path d="M294 134 Q322 100 342 132 Z" fill="#ffffff" />
                </g>
              ) : (
                <g>
                  <path d="M262 134 Q322 86 380 130 Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="2.4" />
                  <path d="M288 132 Q322 92 350 130 Z" fill="#fef08a" opacity="0.88" />
                  <circle cx="322" cy="103" r="4" fill="#facc15" />
                </g>
              )}
            </g>
          )}

          {/* CẦN CÂU CHI TIẾT (tay cầm + máy quay cước + khoen dây) */}
          <g>
            {/* Thân cần uốn cong */}
            <path d={`M${rodBaseX} ${rodBaseY} Q${rodMidX} ${rodMidY} ${rodTipX} ${rodTipY}`} fill="none" stroke={rodColor} strokeWidth="4.2" strokeLinecap="round" />
            {/* Tay cầm mút/gỗ */}
            <line x1={rodBaseX + 5} y1={rodBaseY + 5} x2={rodBaseX - 6} y2={rodBaseY - 7} stroke="#78350f" strokeWidth="6.5" strokeLinecap="round" />
            {/* Máy quay cước (Reel) */}
            <circle cx={rodBaseX - 8} cy={rodBaseY - 4} r="5.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.8" />
            <line
              x1={rodBaseX - 8}
              y1={rodBaseY - 4}
              x2={rodBaseX - 8 + Math.cos(stage === 'reeling' ? tick * 1.4 : 0.5) * 6}
              y2={rodBaseY - 4 + Math.sin(stage === 'reeling' ? tick * 1.4 : 0.5) * 6}
              stroke="#0f172a"
              strokeWidth="2"
            />
            {/* Các khoen dẫn dây dọc cần */}
            <circle cx={rodMidX} cy={rodMidY} r="2.2" fill="#e2e8f0" stroke="#334155" strokeWidth="1" />
            <circle cx={(rodMidX + rodTipX) / 2} cy={(rodMidY + rodTipY) / 2} r="1.8" fill="#e2e8f0" stroke="#334155" strokeWidth="1" />
          </g>

          {/* Dây câu & Phao 2 màu đỏ-trắng nổi trên hồ */}
          {(stage === 'casting' || stage === 'waiting' || stage === 'bite' || stage === 'reeling' || stage === 'landing') && (
            <g>
              <path
                d={`M${rodTipX} ${rodTipY} Q${(rodTipX + curBobX) / 2} ${stage === 'reeling' ? (rodTipY + curBobY) / 2 : (rodTipY + curBobY) / 2 + 18} ${curBobX} ${curBobY}`}
                fill="none"
                stroke="#f8fafc"
                strokeWidth="1.6"
              />
              {/* Vòng nước lan quanh phao & bọt nước quẩy đuôi khi kéo lên */}
              <ellipse
                cx={curBobX}
                cy={curBobY + 4}
                rx={isLanding ? 26 + (tick % 14) : stage === 'bite' || stage === 'reeling' ? 18 + (tick % 10) : 10 + (tick % 6)}
                ry={isLanding ? 11 + (tick % 6) : stage === 'bite' || stage === 'reeling' ? 7 + (tick % 4) : 4}
                fill="none"
                stroke={isLanding ? '#fef08a' : 'rgba(255,255,255,0.78)'}
                strokeWidth={isLanding ? 2.4 : 1.8}
              />
              {isLanding && (
                <g>
                  <circle cx={curBobX - 18 + Math.sin(tick) * 6} cy={curBobY - 8 - (tick % 12)} r="3.5" fill="#e0f2fe" />
                  <circle cx={curBobX + 18 + Math.cos(tick) * 6} cy={curBobY - 10 - ((tick + 4) % 12)} r="3.5" fill="#fef08a" />
                  <circle cx={curBobX} cy={curBobY - 14 - ((tick + 7) % 14)} r="4" fill="#ffffff" />
                </g>
              )}
              {/* Phao đỏ-trắng */}
              <circle cx={curBobX} cy={curBobY} r="5.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
              <path d={`M${curBobX - 5.5} ${curBobY} A5.5 5.5 0 0 1 ${curBobX + 5.5} ${curBobY} Z`} fill="#ef4444" />
              <line x1={curBobX} y1={curBobY - 5.5} x2={curBobX} y2={curBobY - 11} stroke="#fef08a" strokeWidth="2" />
              {isFakeNibble && stage === 'waiting' && (
                <text x={curBobX} y={curBobY - 15} textAnchor="middle" fontSize="14" fontWeight="900" fill="#bae6fd">
                  〰️
                </text>
              )}
              {stage === 'bite' && (
                <text x={curBobX} y={curBobY - 16} textAnchor="middle" fontSize="24" fontWeight="900" fill="#fef08a" stroke="#b91c1c" strokeWidth="1">
                  ❗
                </text>
              )}
            </g>
          )}

          {/* Hạt mưa rơi toàn cảnh nếu trời mưa */}
          {isRainy &&
            [35, 95, 155, 215, 275, 335].map((rx, idx) => (
              <line
                key={idx}
                x1={rx}
                y1={(tick * 4.2 + idx * 38) % 235}
                x2={rx - 7}
                y2={((tick * 4.2 + idx * 38) % 235) + 15}
                stroke="rgba(224,242,254,0.58)"
                strokeWidth="1.5"
              />
            ))}
        </svg>

        {/* Bóng cá bơi tự do dưới nước (dùng FishSprite shadow thật) */}
        <div style={{ position: 'absolute', left: `${(ambient1X / 380) * 100}%`, top: '42%', opacity: 0.42, pointerEvents: 'none', transform: 'translate(-50%, -50%)' }}>
          <FishSprite speciesId="carp" size={38} shadow />
        </div>
        <div style={{ position: 'absolute', left: `${(ambient2X / 380) * 100}%`, top: '70%', opacity: 0.38, pointerEvents: 'none', transform: 'translate(-50%, -50%)' }}>
          <FishSprite speciesId="puffer" size={36} shadow flip />
        </div>

        {/* Bóng cá mục tiêu mang đúng dáng loài đang tiến lại ăn mồi */}
        {(stage === 'waiting' || stage === 'bite' || stage === 'reeling' || stage === 'landing') && activeFish && (
          <div
            style={{
              position: 'absolute',
              left: `${(targetFishX / 380) * 100}%`,
              top: `${(targetFishY / 245) * 100}%`,
              transform: `translate(-50%, -50%) rotate(${isLanding ? Math.sin(tick * 1.8) * 18 : 0}deg) scale(${isLanding ? 1.18 : 1})`,
              pointerEvents: 'none',
              transition: 'left 0.1s linear, top 0.1s linear',
            }}
          >
            <FishSprite speciesId={activeFish.speciesId} size={targetSize} shadow />
          </div>
        )}

        {/* 3 CHỖ NGỒI NGANG TRÊN BỜ: TRÁI (0) - GIỮA (1) - PHẢI (2), TỐI ĐA 3 NGƯỜI/BỜ, MAP 12 NGƯỜI */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            right: isDesktop ? 118 : 96,
            bottom: 4,
            transform: 'translateX(-50%)',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            alignItems: 'end',
            gap: 4,
            pointerEvents: 'none',
            zIndex: 4,
          }}
        >
          {[0, 1, 2].map((seatIdx) => {
            const occupant = seatAssignments[seatIdx];
            const isMe = occupant && occupant.username === cleanPlayerUser;
            const seatLabel = seatIdx === 0 ? 'Trái' : seatIdx === 1 ? 'Giữa' : 'Phải';
            if (!occupant) {
              return (
                <div key={seatIdx} style={{ textAlign: 'center', opacity: 0.55 }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#ecfdf5', background: 'rgba(15,23,42,0.45)', borderRadius: 99, padding: '1px 6px', display: 'inline-block' }}>
                    Ghế {seatLabel}
                  </div>
                </div>
              );
            }
            return (
              <div key={seatIdx} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {occupant.flexFish && (
                  <div
                    className="pop-in"
                    style={{
                      position: 'absolute',
                      top: -42,
                      whiteSpace: 'nowrap',
                      background: '#fef9c3',
                      border: '2px solid #eab308',
                      borderRadius: 10,
                      padding: '2px 6px',
                      fontSize: 9.5,
                      fontWeight: 900,
                      color: '#713f12',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.28)',
                      zIndex: 6,
                    }}
                  >
                    {occupant.flexFish.icon} {occupant.flexFish.name} {occupant.flexFish.weight}kg{occupant.flexFish.isCrown ? '👑' : ''}
                  </div>
                )}
                {isMe && eatBubble && (
                  <div
                    className="pop-in"
                    style={{
                      position: 'absolute',
                      top: -22,
                      whiteSpace: 'nowrap',
                      background: '#fff',
                      border: '2px solid #f97316',
                      borderRadius: 10,
                      padding: '2px 6px',
                      fontSize: 9.5,
                      fontWeight: 900,
                      color: '#9a3412',
                      boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                      zIndex: 6,
                    }}
                  >
                    {eatBubble}
                  </div>
                )}
                <ChibiAvatar
                  avatar={occupant.avatar || avatar}
                  size={isDesktop ? 96 : 68}
                  pose="back_sitting"
                  reeling={isMe && (isLanding || stage === 'reeling')}
                  sweating={isMe && stamina < 40}
                />
                <div
                  style={{
                    marginTop: -4,
                    fontSize: 9,
                    fontWeight: 900,
                    color: isMe ? '#fef08a' : '#ffffff',
                    background: isMe ? 'rgba(154,52,18,0.85)' : 'rgba(15,23,42,0.72)',
                    borderRadius: 99,
                    padding: '1px 6px',
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isMe ? 'Bạn' : `@${occupant.username}`} · {seatLabel}
                </div>
              </div>
            );
          })}
        </div>

        {/* THANH THỂ LỰC (100% -> 20% về nhà) góc trên trái */}
        <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(15,23,42,0.72)', borderRadius: 10, padding: '4px 8px', minWidth: 126, border: '1px solid rgba(255,255,255,0.28)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 900, color: stamina <= 35 ? '#fca5a5' : '#fef08a', marginBottom: 2 }}>
            <span>⚡ Thể lực</span>
            <span>{Math.round(stamina)}%</span>
          </div>
          <div style={{ height: 7, background: '#334155', borderRadius: 99, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${stamina}%`,
                background: stamina <= 35 ? '#ef4444' : stamina <= 60 ? '#facc15' : '#22c55e',
                transition: 'width 0.3s linear',
              }}
            />
          </div>
        </div>

        {/* Trạng thái kéo lên 2.0s khi cá quẩy đuôi mạnh */}
        {isLanding && activeFish && (
          <div style={{ position: 'absolute', top: 8, right: 10, background: 'rgba(15,23,42,0.82)', border: '1.5px solid #fde047', borderRadius: 10, padding: '5px 9px', textAlign: 'right' }}>
            <div style={{ fontSize: 10.5, fontWeight: 900, color: '#fde047' }}>
              💦 Đang kéo lên! {activeFish.name} quẩy đuôi mạnh...
            </div>
            <div style={{ fontSize: 9.5, fontWeight: 800, color: '#bbf7d0' }}>
              Cá đang quẩy đuôi mạnh · ~2s
            </div>
          </div>
        )}

        {/* Overlay Kiệt Sức khi tụt về 20% */}
        {isExhausted && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.75)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, zIndex: 10, padding: 14, textAlign: 'center' }}>
            <div style={{ fontSize: 32 }}>😵</div>
            <div style={{ fontWeight: 900, fontSize: 14.5, color: '#fef08a' }}>Kiệt sức rồi (còn 20% thể lực)!</div>
            <div style={{ fontSize: 11.5, color: '#e2e8f0' }}>Mua Dù che nắng & đồ ăn vặt để câu được lâu hơn nhé!</div>
            <button
              onClick={() => { clearAllTimers(); onFinishDayOff(); }}
              style={{ padding: '9px 18px', borderRadius: 10, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 900, fontSize: 13, cursor: 'pointer' }}
            >
              🏠 Về Quán Nghỉ Ngơi (Sang Ngày {day + 1})
            </button>
          </div>
        )}

        {/* NÚT KÉO TO BÊN PHẢI (THUẬN TAY KHI DÙNG ĐIỆN THOẠI) */}
        <button
          type="button"
          disabled={isExhausted}
          onClick={handleLeftButtonPress}
          style={{
            position: 'absolute',
            right: 12,
            bottom: 12,
            width: isDesktop ? 98 : 78,
            height: isDesktop ? 98 : 78,
            borderRadius: '50%',
            border: '3.5px solid #fff',
            background:
              stage === 'bite'
                ? 'radial-gradient(circle, #ef4444, #b91c1c)'
                : stage === 'reeling'
                ? 'radial-gradient(circle, #facc15, #ca8a04)'
                : stage === 'waiting'
                ? 'radial-gradient(circle, #64748b, #334155)'
                : 'radial-gradient(circle, #22c55e, #15803d)',
            color: stage === 'reeling' ? '#422006' : '#fff',
            fontWeight: 900,
            fontSize: 12,
            cursor: isExhausted ? 'not-allowed' : 'pointer',
            boxShadow: '0 8px 20px rgba(0,0,0,0.4)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1.15,
            zIndex: 5,
          }}
        >
          <span style={{ fontSize: 20 }}>
            {stage === 'bite' ? '⚡' : isLanding ? '💦' : stage === 'waiting' ? '⏳' : '🎣'}
          </span>
          <span>
            {stage === 'bite'
              ? 'GIẬT!'
              : isLanding
              ? 'ĐANG KÉO'
              : stage === 'waiting'
              ? 'ĐỢI [!]'
              : 'QUĂNG'}
          </span>
        </button>
      </div>

      {/* POPUP BẢNG THÔNG TIN CÁ NẰM GỌN TRONG KHUNG HỒ */}
      {stage === 'caught' && activeFish && (
        <div
          className="pop-in"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.48)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9,
            padding: 8,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 245,
              background: 'rgba(255, 255, 255, 0.97)',
              border: `2.5px solid ${activeFish.color}`,
              borderRadius: 13,
              padding: '8px 10px',
              textAlign: 'center',
              boxShadow: '0 10px 24px rgba(0,0,0,0.35)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, marginBottom: 4 }}>
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 900,
                  color: '#fff',
                  background: activeFish.color,
                  borderRadius: 99,
                  padding: '2px 7px',
                }}
              >
                {activeFish.rarity.toUpperCase()} · {activeFish.habitat === 'saltwater' ? 'MẶN' : 'NGỌT'}
              </span>
              <button
                type="button"
                onClick={handleCloseCaughtModal}
                style={{
                  padding: '2px 7px',
                  borderRadius: 6,
                  border: 'none',
                  background: '#ef4444',
                  color: '#fff',
                  fontSize: 10.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                Đóng ✕
              </button>
            </div>

            <FishSprite speciesId={activeFish.speciesId} size={54} />

            <div style={{ fontWeight: 900, fontSize: 13, color: '#0f172a', marginTop: 1 }}>
              {activeFish.name} {activeFish.isCrown ? '👑' : ''}
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#334155', marginTop: 2 }}>
              ⚖️ <strong>{activeFish.weight}kg</strong> · 💰 <strong style={{ color: '#15803d' }}>{formatVND(activeFish.sellPrice)}</strong>
            </div>
            <button
              type="button"
              onClick={() => handleFlexFish(activeFish)}
              style={{
                marginTop: 6,
                width: '100%',
                padding: '5px 8px',
                borderRadius: 8,
                border: 'none',
                background: '#eab308',
                color: '#422006',
                fontWeight: 900,
                fontSize: 10.5,
                cursor: 'pointer',
              }}
            >
              📣 Khoe cá
            </button>
          </div>
        </div>
      )}

      {baitCount <= 0 && (
        <div
          style={{
            background: '#fee2e2',
            border: '2px solid #ef4444',
            borderRadius: 10,
            padding: '7px 10px',
            marginBottom: 7,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            fontSize: 11.5,
            fontWeight: 900,
            color: '#b91c1c',
          }}
        >
          <span>⚠️ Hết {baitObj.icon} {baitObj.name} rồi! Không quăng cần được.</span>
          <button
            type="button"
            onClick={() => handleBuyBait(baitObj)}
            style={{
              padding: '4px 9px',
              borderRadius: 7,
              border: 'none',
              background: '#dc2626',
              color: '#fff',
              fontSize: 10.5,
              fontWeight: 900,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            + Mua {baitObj.packQty} ({formatVND(baitObj.packPrice)})
          </button>
        </div>
      )}

      <div style={{ background: baitCount <= 0 ? '#fef2f2' : '#f0f9ff', borderLeft: `4px solid ${baitCount <= 0 ? '#ef4444' : '#0284c7'}`, borderRadius: 8, padding: '6px 9px', fontSize: 11.5, fontWeight: 700, color: baitCount <= 0 ? '#991b1b' : '#0c4a6e', marginBottom: 8 }}>
        📢 {statusMsg}
      </div>

      {/* 4 Tab: Cần & Dù | Ăn Vặt | Giỏ Cá | Sổ Tay */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginBottom: 8 }}>
        <button onClick={() => setSubTab('shop')} style={{ ...tabBtn, background: subTab === 'shop' ? '#0284c7' : '#e0f2fe', color: subTab === 'shop' ? '#fff' : '#0369a1' }}>🎣 Cần & Dù</button>
        <button onClick={() => setSubTab('snacks')} style={{ ...tabBtn, background: subTab === 'snacks' ? '#ea580c' : '#ffedd5', color: subTab === 'snacks' ? '#fff' : '#9a3412' }}>🍗 Ăn ({totalSnacksOwned})</button>
        <button onClick={() => setSubTab('bucket')} style={{ ...tabBtn, background: subTab === 'bucket' ? '#0284c7' : '#e0f2fe', color: subTab === 'bucket' ? '#fff' : '#0369a1' }}>🧺 Giỏ ({(fishing.bucket || []).length})</button>
        <button onClick={() => setSubTab('book')} style={{ ...tabBtn, background: subTab === 'book' ? '#0284c7' : '#e0f2fe', color: subTab === 'book' ? '#fff' : '#0369a1' }}>📖 Sổ ({Object.keys(fishing.encyclopedia || {}).length}/{FISH_SPECIES.length})</button>
      </div>

      {subTab === 'shop' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: isDesktop ? 380 : 270, overflowY: 'auto' }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#0369a1' }}>⛱️ Dù Che Nắng / Mưa (giảm kiệt sức):</div>
          {FISHING_UMBRELLAS.map((u) => {
            const owned = u.id === 'none' || Boolean(fishing.ownedUmbrellas?.[u.id]);
            const isEq = fishing.equippedUmbrella === u.id;
            return (
              <div key={u.id} style={itemRow}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 12 }}>{u.icon} {u.name} {u.elegance > 0 && <span style={{ color: '#9333ea' }}>(+{u.elegance}đ ✨)</span>}</div>
                  <div style={{ fontSize: 10.5, color: '#475569' }}>{u.desc}</div>
                </div>
                <button disabled={isBusy || isEq} onClick={() => handleBuyOrEquipUmbrella(u)} style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: isEq ? '#94a3b8' : owned ? '#0284c7' : '#16a34a', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  {isEq ? 'Đang cắm' : owned ? 'Cắm dù' : formatVND(u.price)}
                </button>
              </div>
            );
          })}

          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#0369a1', marginTop: 2 }}>🎣 Cần Câu & Mồi:</div>
          {FISHING_RODS.map((r) => {
            const ownedData = fishing.ownedRods?.[r.id];
            const isEq = fishing.equippedRod === r.id;
            const needsRepair = ownedData && ownedData.durability < r.maxDurability;
            return (
              <div key={r.id} style={itemRow}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 12 }}>{r.icon} {r.name} {isEq && <span style={{ color: '#16a34a' }}>(Đang cầm)</span>}</div>
                  <div style={{ fontSize: 10.5, color: '#475569' }}>{r.desc} {ownedData ? `· Bền: ${ownedData.durability}/${r.maxDurability}` : ''}</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {needsRepair && <button disabled={isBusy} onClick={() => handleRepairRod(r)} style={{ padding: '4px 7px', borderRadius: 6, border: 'none', background: '#d97706', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>Sửa {formatVND(r.repairCost)}</button>}
                  <button disabled={isBusy || isEq} onClick={() => handleBuyOrEquipRod(r)} style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: isEq ? '#94a3b8' : ownedData ? '#0284c7' : '#16a34a', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>
                    {isEq ? 'Đang dùng' : ownedData ? 'Cầm' : formatVND(r.price)}
                  </button>
                </div>
              </div>
            );
          })}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
            {FISHING_BAITS.map((b) => {
              const qty = fishing.baits?.[b.id] || 0;
              const isEq = fishing.equippedBait === b.id;
              return (
                <div key={b.id} style={{ background: isEq ? '#e0f2fe' : '#f8fafc', border: isEq ? '2px solid #0284c7' : '1px solid #cbd5e1', borderRadius: 9, padding: 6, textAlign: 'center' }}>
                  <div style={{ fontSize: 20 }}>{b.icon}</div>
                  <div style={{ fontWeight: 800, fontSize: 11 }}>{b.name} (x{qty})</div>
                  <button disabled={isBusy} onClick={() => handleBuyBait(b)} style={{ marginTop: 4, width: '100%', padding: '4px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 10, cursor: 'pointer' }}>+{b.packQty} ({formatVND(b.packPrice)})</button>
                  {!isEq && qty > 0 && <button disabled={isBusy} onClick={() => onUpdateGame((prev) => ({ ...prev, fishing: { ...createInitialFishingState(), ...(prev.fishing || {}), equippedBait: b.id } }))} style={{ marginTop: 3, width: '100%', padding: '3px', borderRadius: 6, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 10, cursor: 'pointer' }}>Lắp mồi</button>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB ĂN VẶT & NƯỚC UỐNG HOT TREND */}
      {subTab === 'snacks' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 270, overflowY: 'auto' }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#9a3412' }}>
            🎒 Balo Ăn Vặt (Đã ăn hôm nay: <strong>{snacksEaten}/{FISHING_STAMINA.MAX_SNACKS_PER_SESSION}</strong> món):
          </div>
          {FISHING_SNACKS.map((sn) => {
            const have = fishing.snacks?.[sn.id] || 0;
            return (
              <div key={sn.id} style={itemRow}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 12 }}>
                    {sn.icon} {sn.name} {have > 0 && <span style={{ color: '#16a34a' }}>(Có x{have})</span>}
                  </div>
                  <div style={{ fontSize: 10.5, color: '#475569' }}>{sn.desc}</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {have > 0 && (
                    <button
                      disabled={isExhausted || snacksEaten >= FISHING_STAMINA.MAX_SNACKS_PER_SESSION}
                      onClick={() => handleEatSnack(sn)}
                      style={{ padding: '5px 8px', borderRadius: 6, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}
                    >
                      Ăn
                    </button>
                  )}
                  <button
                    onClick={() => handleBuySnack(sn)}
                    style={{ padding: '5px 8px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer', whiteSpace: 'nowrap' }}
                  >
                    Mua {formatVND(sn.price)}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'bucket' && (
        <div>
          {(fishing.bucket || []).length > 0 && (
            <button onClick={handleSellAllFish} style={{ width: '100%', padding: '8px', borderRadius: 9, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 900, fontSize: 12.5, cursor: 'pointer', marginBottom: 7 }}>
              💰 Bán Tất Cả ({(fishing.bucket || []).length} con · +{formatVND(bucketTotal)})
            </button>
          )}
          {(fishing.bucket || []).length === 0 ? (
            <div style={{ textAlign: 'center', padding: 12, fontSize: 12, color: '#64748b' }}>Giỏ cá đang trống!</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: isDesktop ? 320 : 220, overflowY: 'auto' }}>
              {(fishing.bucket || []).map((f) => (
                <div key={f.uid} style={itemRow}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <FishSprite speciesId={f.speciesId} size={40} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12 }}>{f.name} {f.isCrown ? '👑' : ''} ({f.weight}kg)</div>
                      <div style={{ fontSize: 10.5, color: '#15803d', fontWeight: 800 }}>{formatVND(f.sellPrice)}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={() => handleFlexFish(f)} style={{ padding: '4px 7px', borderRadius: 6, border: 'none', background: '#eab308', color: '#422006', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>📣 Khoe</button>
                    <button onClick={() => handlePutInAquarium(f.uid)} style={{ padding: '4px 7px', borderRadius: 6, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>🐠 Thả bể</button>
                    <button onClick={() => handleSellFish(f.uid)} style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>Bán</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'book' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, maxHeight: isDesktop ? 320 : 220, overflowY: 'auto' }}>
          {FISH_SPECIES.map((sp) => {
            const rec = fishing.encyclopedia?.[sp.id];
            return (
              <div key={sp.id} style={{ background: rec ? '#fff' : '#f1f5f9', border: rec ? `1.5px solid ${sp.color}` : '1px dashed #cbd5e1', borderRadius: 9, padding: 6, opacity: rec ? 1 : 0.65, display: 'flex', alignItems: 'center', gap: 6 }}>
                <FishSprite speciesId={sp.id} size={36} shadow={!rec} />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 11 }}>{rec ? sp.name : '???'} {rec?.crown ? '👑' : ''}</div>
                  <div style={{ fontSize: 9.5, color: sp.color, fontWeight: 700 }}>{sp.habitat === 'saltwater' ? '🌊 Mặn' : '🌿 Ngọt'} · {sp.rarity} {rec ? `· ${rec.maxWeight}kg` : ''}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

const tabBtn = { padding: '7px 3px', borderRadius: 8, border: 'none', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' };
const itemRow = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 9, padding: '7px 9px' };
