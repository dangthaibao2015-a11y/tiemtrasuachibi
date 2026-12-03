import React, { useEffect, useRef, useState } from 'react';
import {
  FISHING_BAITS,
  FISHING_RODS,
  FISH_SPECIES,
  GARDEN_CONSTANTS,
  createInitialFishingState,
  formatVND,
} from '../data/gameConfig';
import { sound } from '../utils/sound';

const SHADOW_META = {
  small: { label: 'Bóng nhỏ', size: 32 },
  medium: { label: 'Bóng vừa', size: 46 },
  large: { label: 'Bóng to!', size: 62 },
  boss: { label: 'BÓNG KHỔNG LỒ!!', size: 78 },
};

function pickFish(rod, bait, weather) {
  const rareRate = Math.min(0.9, 0.25 + (rod?.rareBonus || 0) + (bait?.rareBonus || 0) + (weather?.fishRareBonus || 0));
  const bossRate = Math.min(0.55, 0.04 + (rod?.bossBonus || 0) + (bait?.bossBonus || 0) + (weather?.fishBossBonus || 0));
  const roll = Math.random();

  let pool = FISH_SPECIES.filter((f) => f.rarity === 'Thường');
  if (roll < bossRate) {
    pool = FISH_SPECIES.filter((f) => f.rarity === 'Boss');
  } else if (roll < bossRate + rareRate * 0.45) {
    pool = FISH_SPECIES.filter((f) => f.rarity === 'Cực hiếm');
  } else if (roll < bossRate + rareRate) {
    pool = FISH_SPECIES.filter((f) => f.rarity === 'Hiếm');
  }

  const species = pool[Math.floor(Math.random() * pool.length)] || FISH_SPECIES[0];
  const weight = Number(
    (species.minWeight + Math.random() * (species.maxWeight - species.minWeight)).toFixed(2)
  );
  const weightRatio = (weight - species.minWeight) / Math.max(0.01, species.maxWeight - species.minWeight);
  const isCrown = weightRatio >= 0.85 || Math.random() < 0.08 + (rod?.bossBonus || 0) * 0.5;
  const sellPrice = Math.round(species.basePrice * (0.85 + weightRatio * 0.45) * (isCrown ? 1.5 : 1) / 1000) * 1000;

  return {
    uid: `fish_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    speciesId: species.id,
    name: species.name,
    icon: species.icon,
    shadow: species.shadow,
    rarity: species.rarity,
    color: species.color,
    difficulty: species.difficulty,
    weight,
    isCrown,
    sellPrice,
  };
}

export default function FishingView({ day, money, weather, aquarium = [], fishingState, onUpdateGame, onFinishDayOff }) {
  const fishing = { ...createInitialFishingState(), ...(fishingState || {}) };
  const rodObj = FISHING_RODS.find((r) => r.id === fishing.equippedRod) || FISHING_RODS[0];
  const rodData = fishing.ownedRods?.[rodObj.id] || { durability: rodObj.maxDurability, maxDurability: rodObj.maxDurability };
  const baitObj = FISHING_BAITS.find((b) => b.id === fishing.equippedBait) || FISHING_BAITS[0];
  const baitCount = fishing.baits?.[baitObj.id] || 0;

  const [subTab, setSubTab] = useState('shop'); // 'shop' | 'bucket' | 'book'
  const [stage, setStage] = useState('idle'); // 'idle' | 'waiting' | 'bite' | 'reeling' | 'caught' | 'escaped'
  const [nibbleCount, setNibbleCount] = useState(0);
  const [activeFish, setActiveFish] = useState(null);
  const [reelProgress, setReelProgress] = useState(0);
  const [reelTimeLeft, setReelTimeLeft] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Hôm nay nghỉ bán trà sữa! Chọn cần, lắp mồi rồi thả cần câu cá nhé.');

  const timersRef = useRef([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  // Thanh kéo cá đếm ngược khi đang ở stage === 'reeling'
  useEffect(() => {
    if (stage !== 'reeling' || !activeFish) return;
    const decayPerTick = activeFish.difficulty === 4 ? 3.6 : activeFish.difficulty === 3 ? 2.8 : activeFish.difficulty === 2 ? 2.0 : 1.2;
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

  const handleCastLine = () => {
    if (stage !== 'idle' && stage !== 'caught' && stage !== 'escaped') return;
    if (rodData.durability <= 0) {
      sound.playFail();
      setStatusMsg(`Cần ${rodObj.name} đã hỏng (0/${rodData.maxDurability})! Vào Cửa hàng để sửa cần nhé.`);
      setSubTab('shop');
      return;
    }
    if (baitCount <= 0) {
      sound.playFail();
      setStatusMsg(`Hết ${baitObj.name}! Mua thêm mồi ở Cửa hàng bên dưới nhé.`);
      setSubTab('shop');
      return;
    }

    clearAllTimers();
    sound.playIce();

    // Trừ 1 mồi & 1 độ bền cần ngay khi thả cần
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      const curRod = f.ownedRods?.[rodObj.id] || { durability: rodObj.maxDurability, maxDurability: rodObj.maxDurability };
      return {
        ...prev,
        fishing: {
          ...f,
          baits: { ...f.baits, [baitObj.id]: Math.max(0, (f.baits?.[baitObj.id] || 0) - 1) },
          ownedRods: {
            ...f.ownedRods,
            [rodObj.id]: { ...curRod, durability: Math.max(0, curRod.durability - 1) },
          },
        },
      };
    });

    const fish = pickFish(rodObj, baitObj, weather);
    setActiveFish(fish);
    setNibbleCount(0);
    setStage('waiting');
    setStatusMsg(`🌊 Đã thả ${rodObj.name} + ${baitObj.name}... Đang chờ cá tới (${SHADOW_META[fish.shadow].label})!`);

    // 1-3 nhịp nhấp giả trước khi cắn thật (giống Play Together)
    const fakeNibbles = 1 + Math.floor(Math.random() * 3);
    let elapsed = 0;
    for (let i = 1; i <= fakeNibbles; i++) {
      elapsed += Math.round((900 + Math.random() * 900) * baitObj.speedFactor);
      const tId = setTimeout(() => {
        sound.playPourTick(40);
        setNibbleCount(i);
        setStatusMsg(`〰️ Phao nhấp nhô nhịp ${i}... Đừng bấm vội, chờ dấu [!] nha!`);
      }, elapsed);
      timersRef.current.push(tId);
    }

    // Cắn thật!
    elapsed += Math.round((850 + Math.random() * 800) * baitObj.speedFactor);
    const biteTimer = setTimeout(() => {
      sound.playTingTing();
      setStage('bite');
      setStatusMsg('❗ CÁ CẮN CÂU RỒI! Bấm "⚡ GIẬT CẦN!" ngay!');

      const missTimer = setTimeout(() => {
        sound.playFail();
        setStage('escaped');
        setStatusMsg('💨 Chậm tay rồi! Cá nhả mồi bơi đi mất tiêu!');
      }, rodObj.biteWindowMs);
      timersRef.current.push(missTimer);
    }, elapsed);
    timersRef.current.push(biteTimer);
  };

  const handleEarlyPull = () => {
    clearAllTimers();
    sound.playFail();
    setStage('escaped');
    setStatusMsg('😅 Giật sớm quá khi cá mới rỉa mồi! Cá sợ chạy mất rồi.');
  };

  const handleHookBite = () => {
    if (stage !== 'bite' || !activeFish) return;
    clearAllTimers();
    sound.playWin();
    setReelProgress(25);
    setReelTimeLeft(activeFish.difficulty >= 3 ? 6.5 : 5.0);
    setStage('reeling');
    setStatusMsg(`🔥 Đã dính ${SHADOW_META[activeFish.shadow].label}! Bấm liên tục "🎣 KÉO DÂY!" để đưa cá lên bờ!`);
  };

  const handleReelTap = () => {
    if (stage !== 'reeling' || !activeFish) return;
    sound.playTopping();
    const gain = Math.max(6, rodObj.reelPower - (activeFish.difficulty - 1) * 2.5);
    setReelProgress((prev) => {
      const next = Math.min(100, prev + gain);
      if (next >= 100) {
        sound.playWin();
        setStage('caught');
        setStatusMsg(
          `🎉 Câu được ${activeFish.icon} ${activeFish.name} (${activeFish.weight}kg${activeFish.isCrown ? ' · 👑 Vương miện' : ''}) — trị giá ${formatVND(activeFish.sellPrice)}!`
        );
        onUpdateGame((prevGame) => {
          const f = { ...createInitialFishingState(), ...(prevGame.fishing || {}) };
          const prevRec = f.encyclopedia?.[activeFish.speciesId] || { count: 0, maxWeight: 0, crown: false };
          return {
            ...prevGame,
            fishing: {
              ...f,
              bucket: [activeFish, ...(f.bucket || [])],
              encyclopedia: {
                ...(f.encyclopedia || {}),
                [activeFish.speciesId]: {
                  count: prevRec.count + 1,
                  maxWeight: Math.max(prevRec.maxWeight, activeFish.weight),
                  crown: prevRec.crown || activeFish.isCrown,
                },
              },
            },
          };
        });
      }
      return next;
    });
  };

  const handleBuyOrEquipRod = (r) => {
    const owned = Boolean(fishing.ownedRods?.[r.id]);
    if (owned) {
      sound.playTopping();
      onUpdateGame((prev) => ({
        ...prev,
        fishing: { ...createInitialFishingState(), ...(prev.fishing || {}), equippedRod: r.id },
      }));
      setStatusMsg(`Đã trang bị ${r.icon} ${r.name}!`);
      return;
    }
    if (money < r.price) {
      sound.playFail();
      setStatusMsg(`Không đủ ${formatVND(r.price)} để mua ${r.name}!`);
      return;
    }
    sound.playWin();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        money: prev.money - r.price,
        fishing: {
          ...f,
          equippedRod: r.id,
          ownedRods: { ...f.ownedRods, [r.id]: { durability: r.maxDurability, maxDurability: r.maxDurability } },
        },
      };
    });
    setStatusMsg(`Đã mua & trang bị ${r.icon} ${r.name} (-${formatVND(r.price)})!`);
  };

  const handleRepairRod = (r) => {
    if (money < r.repairCost) {
      sound.playFail();
      setStatusMsg(`Không đủ ${formatVND(r.repairCost)} để sửa ${r.name}!`);
      return;
    }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        money: prev.money - r.repairCost,
        fishing: {
          ...f,
          ownedRods: { ...f.ownedRods, [r.id]: { durability: r.maxDurability, maxDurability: r.maxDurability } },
        },
      };
    });
    setStatusMsg(`Đã sửa đầy độ bền cho ${r.icon} ${r.name} (-${formatVND(r.repairCost)})!`);
  };

  const handleBuyBait = (b) => {
    if (money < b.packPrice) {
      sound.playFail();
      setStatusMsg(`Không đủ ${formatVND(b.packPrice)} để mua ${b.name}!`);
      return;
    }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        money: prev.money - b.packPrice,
        fishing: {
          ...f,
          equippedBait: b.id,
          baits: { ...f.baits, [b.id]: (f.baits?.[b.id] || 0) + b.packQty },
        },
      };
    });
    setStatusMsg(`Đã mua +${b.packQty} ${b.icon} ${b.name} (-${formatVND(b.packPrice)})!`);
  };

  const handleSellFish = (fishUid) => {
    const target = (fishing.bucket || []).find((x) => x.uid === fishUid);
    if (!target) return;
    sound.playTingTing();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        money: prev.money + target.sellPrice,
        fishing: { ...f, bucket: (f.bucket || []).filter((x) => x.uid !== fishUid) },
      };
    });
    setStatusMsg(`Đã bán ${target.icon} ${target.name} thu về +${formatVND(target.sellPrice)}!`);
  };

  const handlePutInAquarium = (fishUid) => {
    const target = (fishing.bucket || []).find((x) => x.uid === fishUid);
    if (!target) return;
    if ((aquarium || []).length >= GARDEN_CONSTANTS.MAX_AQUARIUM_FISH) {
      sound.playFail();
      setStatusMsg(`Bể cá đã đầy (${GARDEN_CONSTANTS.MAX_AQUARIUM_FISH}/${GARDEN_CONSTANTS.MAX_AQUARIUM_FISH} con)! Mở Bể Cá để bán bớt nếu muốn thả thêm.`);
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
    setStatusMsg(`🐠 Đã thả ${target.icon} ${target.name} vào Bể Cá trưng bày trong quán!`);
  };

  const handleSellAllFish = () => {
    const list = fishing.bucket || [];
    if (list.length === 0) return;
    const total = list.reduce((sum, x) => sum + x.sellPrice, 0);
    sound.playWin();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        money: prev.money + total,
        fishing: { ...f, bucket: [] },
      };
    });
    setStatusMsg(`💰 Đã bán sạch ${list.length} con cá, thu về +${formatVND(total)} vào quỹ quán trà sữa!`);
  };

  const bucketTotal = (fishing.bucket || []).reduce((s, x) => s + x.sellPrice, 0);
  const isBusy = stage === 'waiting' || stage === 'bite' || stage === 'reeling';

  return (
    <section className="pop-in" style={{ background: '#ffffff', border: '2px solid #38bdf8', borderRadius: 16, padding: 12 }}>
      {/* Header khu câu cá */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17, color: '#0369a1' }}>🎣 Hồ Câu Cá · {weather?.short || '🌤️'} {weather?.id === 'rainy' ? '(Buff Cá Hiếm!)' : ''}</h2>
          <div style={{ fontSize: 11.5, color: '#0c4a6e', marginTop: 2 }}>
            Cần: <strong>{rodObj.icon} {rodObj.name}</strong> ({rodData.durability}/{rodData.maxDurability}) · Mồi: <strong>{baitObj.icon} {baitObj.name}</strong> (x{baitCount})
          </div>
        </div>
        <button
          disabled={isBusy}
          onClick={() => {
            clearAllTimers();
            onFinishDayOff();
          }}
          style={{
            padding: '7px 11px',
            borderRadius: 9,
            border: 'none',
            background: '#ea580c',
            color: '#fff',
            fontWeight: 800,
            fontSize: 12,
            cursor: isBusy ? 'not-allowed' : 'pointer',
          }}
        >
          🏠 Về quán (Qua Ngày {day + 1})
        </button>
      </div>

      {/* Mặt hồ câu cá */}
      <div
        style={{
          position: 'relative',
          minHeight: 195,
          borderRadius: 14,
          background: 'linear-gradient(180deg, #bae6fd 0%, #38bdf8 45%, #0284c7 100%)',
          border: '2.5px solid #0369a1',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
          overflow: 'hidden',
        }}
      >
        <div style={{ fontSize: 11.5, fontWeight: 800, color: '#0c4a6e', background: 'rgba(255,255,255,0.75)', padding: '3px 10px', borderRadius: 99 }}>
          {stage === 'idle' && '☀️ Mặt hồ yên ả — bấm Thả cần để câu!'}
          {stage === 'waiting' && `〰️ Đang chờ cá cắn... (Nhấp giả: ${nibbleCount})`}
          {stage === 'bite' && '🚨 CÁ CẮN MẠNH! GIẬT CẦN NGAY!'}
          {stage === 'reeling' && `🔥 Đang kéo cá! Còn ${reelTimeLeft}s`}
          {stage === 'caught' && '🎉 LÊN CÁ THÀNH CÔNG!'}
          {stage === 'escaped' && '💨 Cá chạy mất rồi!'}
        </div>

        {/* Hình ảnh phao + bóng cá */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, my: 8 }}>
          {stage === 'waiting' && activeFish && (
            <>
              <div style={{ fontSize: 30, transform: nibbleCount > 0 ? 'translateY(4px)' : 'none', transition: 'transform 0.15s' }}>🔴</div>
              <div
                style={{
                  width: SHADOW_META[activeFish.shadow].size,
                  height: Math.round(SHADOW_META[activeFish.shadow].size * 0.42),
                  borderRadius: 99,
                  background: 'rgba(12, 74, 110, 0.55)',
                  filter: 'blur(1px)',
                }}
                title={SHADOW_META[activeFish.shadow].label}
              />
              <div style={{ fontSize: 10.5, fontWeight: 800, color: '#e0f2fe' }}>{SHADOW_META[activeFish.shadow].label}</div>
            </>
          )}

          {stage === 'bite' && (
            <div className="pop-in" style={{ fontSize: 46, fontWeight: 900, color: '#fef08a', textShadow: '0 3px 10px rgba(0,0,0,0.45)' }}>
              ❗🐟❗
            </div>
          )}

          {stage === 'reeling' && activeFish && (
            <div style={{ width: 220, textAlign: 'center' }}>
              <div style={{ fontSize: 28, marginBottom: 4 }}>🎣 〰️ 🐟</div>
              <div style={{ height: 14, background: '#0c4a6e', borderRadius: 99, overflow: 'hidden', border: '2px solid #fef08a' }}>
                <div style={{ height: '100%', width: `${reelProgress}%`, background: 'linear-gradient(90deg, #facc15, #22c55e)', transition: 'width 0.08s linear' }} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#fff', marginTop: 3 }}>
                Kéo lên bờ: {Math.round(reelProgress)}%
              </div>
            </div>
          )}

          {stage === 'caught' && activeFish && (
            <div className="pop-in" style={{ background: 'rgba(255,255,255,0.92)', border: `2.5px solid ${activeFish.color}`, borderRadius: 12, padding: '8px 14px', textAlign: 'center' }}>
              <div style={{ fontSize: 34, lineHeight: 1.1 }}>{activeFish.icon}</div>
              <div style={{ fontWeight: 900, fontSize: 14, color: '#0f172a' }}>
                {activeFish.name} {activeFish.isCrown ? '👑' : ''}
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: activeFish.color }}>
                {activeFish.rarity} · {activeFish.weight}kg · {formatVND(activeFish.sellPrice)}
              </div>
            </div>
          )}

          {(stage === 'idle' || stage === 'escaped') && (
            <div style={{ fontSize: 38 }}>🌊🎣🌊</div>
          )}
        </div>

        {/* Nút điều khiển chính */}
        <div style={{ width: '100%', maxWidth: 260 }}>
          {(stage === 'idle' || stage === 'caught' || stage === 'escaped') && (
            <button
              type="button"
              onClick={handleCastLine}
              style={{ width: '100%', padding: '10px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 900, fontSize: 14, cursor: 'pointer', boxShadow: '0 4px 12px rgba(22,163,74,0.35)' }}
            >
              🎣 Thả Cần Câu Cá
            </button>
          )}
          {stage === 'waiting' && (
            <button
              type="button"
              onClick={handleEarlyPull}
              style={{ width: '100%', padding: '10px', borderRadius: 10, border: 'none', background: '#64748b', color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}
            >
              ⏳ Đợi dấu [!] hãy giật...
            </button>
          )}
          {stage === 'bite' && (
            <button
              type="button"
              onClick={handleHookBite}
              style={{ width: '100%', padding: '12px', borderRadius: 10, border: '2px solid #fef08a', background: '#ef4444', color: '#fff', fontWeight: 900, fontSize: 15, cursor: 'pointer' }}
            >
              ⚡ GIẬT CẦN NGAY!
            </button>
          )}
          {stage === 'reeling' && (
            <button
              type="button"
              onClick={handleReelTap}
              style={{ width: '100%', padding: '12px', borderRadius: 10, border: '2px solid #fef08a', background: '#eab308', color: '#422006', fontWeight: 900, fontSize: 15, cursor: 'pointer' }}
            >
              🎣 BẤM LIÊN TỤC ĐỂ KÉO!
            </button>
          )}
        </div>
      </div>

      {/* Thông báo trạng thái */}
      <div style={{ background: '#f0f9ff', borderLeft: '4px solid #0284c7', borderRadius: 8, padding: '7px 10px', fontSize: 12, fontWeight: 700, color: '#0c4a6e', marginBottom: 10 }}>
        📢 {statusMsg}
      </div>

      {/* 3 Tab quản lý: Cửa hàng Cần/Mồi | Giỏ Cá | Sổ Tay Cá */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5, marginBottom: 10 }}>
        <button
          type="button"
          onClick={() => setSubTab('shop')}
          style={{ ...tabBtn, background: subTab === 'shop' ? '#0284c7' : '#e0f2fe', color: subTab === 'shop' ? '#fff' : '#0369a1' }}
        >
          🛒 Cần & Mồi
        </button>
        <button
          type="button"
          onClick={() => setSubTab('bucket')}
          style={{ ...tabBtn, background: subTab === 'bucket' ? '#0284c7' : '#e0f2fe', color: subTab === 'bucket' ? '#fff' : '#0369a1' }}
        >
          🧺 Giỏ Cá ({(fishing.bucket || []).length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('book')}
          style={{ ...tabBtn, background: subTab === 'book' ? '#0284c7' : '#e0f2fe', color: subTab === 'book' ? '#fff' : '#0369a1' }}
        >
          📖 Sổ Tay ({Object.keys(fishing.encyclopedia || {}).length}/{FISH_SPECIES.length})
        </button>
      </div>

      {subTab === 'shop' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#0369a1' }}>🎣 Cần Câu (dùng tiền bán trà sữa):</div>
          {FISHING_RODS.map((r) => {
            const ownedData = fishing.ownedRods?.[r.id];
            const isEquipped = fishing.equippedRod === r.id;
            const needsRepair = ownedData && ownedData.durability < r.maxDurability;
            return (
              <div key={r.id} style={itemRow}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 12.5, color: '#0f172a' }}>
                    {r.icon} {r.name} {isEquipped ? <span style={{ color: '#16a34a' }}>(Đang cầm)</span> : ''}
                  </div>
                  <div style={{ fontSize: 11, color: '#475569' }}>
                    {r.desc} {ownedData ? `· Bền: ${ownedData.durability}/${r.maxDurability}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                  {needsRepair && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRepairRod(r)}
                      style={{ padding: '5px 8px', borderRadius: 7, border: 'none', background: '#d97706', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                    >
                      Sửa {formatVND(r.repairCost)}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy || isEquipped}
                    onClick={() => handleBuyOrEquipRod(r)}
                    style={{
                      padding: '5px 9px',
                      borderRadius: 7,
                      border: 'none',
                      background: isEquipped ? '#94a3b8' : ownedData ? '#0284c7' : '#16a34a',
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: 11,
                      cursor: isEquipped ? 'default' : 'pointer',
                    }}
                  >
                    {isEquipped ? 'Đang dùng' : ownedData ? 'Cầm' : `Mua ${formatVND(r.price)}`}
                  </button>
                </div>
              </div>
            );
          })}

          <div style={{ fontSize: 12, fontWeight: 800, color: '#0369a1', marginTop: 4 }}>🪱 Mồi Câu:</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {FISHING_BAITS.map((b) => {
              const qty = fishing.baits?.[b.id] || 0;
              const isEq = fishing.equippedBait === b.id;
              return (
                <div key={b.id} style={{ background: isEq ? '#e0f2fe' : '#f8fafc', border: isEq ? '2px solid #0284c7' : '1px solid #cbd5e1', borderRadius: 10, padding: 7, textAlign: 'center' }}>
                  <div style={{ fontSize: 22 }}>{b.icon}</div>
                  <div style={{ fontWeight: 800, fontSize: 11.5 }}>{b.name}</div>
                  <div style={{ fontSize: 10.5, color: '#475569', marginBottom: 5 }}>Có: <strong>x{qty}</strong></div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleBuyBait(b)}
                      style={{ padding: '4px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}
                    >
                      +{b.packQty} ({formatVND(b.packPrice)})
                    </button>
                    {!isEq && qty > 0 && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onUpdateGame((prev) => ({ ...prev, fishing: { ...createInitialFishingState(), ...(prev.fishing || {}), equippedBait: b.id } }))}
                        style={{ padding: '4px', borderRadius: 6, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}
                      >
                        Lắp mồi
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'bucket' && (
        <div>
          {(fishing.bucket || []).length > 0 && (
            <button
              type="button"
              onClick={handleSellAllFish}
              style={{ width: '100%', padding: '9px', borderRadius: 9, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 900, fontSize: 13, cursor: 'pointer', marginBottom: 8 }}
            >
              💰 Bán Tất Cả ({(fishing.bucket || []).length} con · +{formatVND(bucketTotal)})
            </button>
          )}
          {(fishing.bucket || []).length === 0 ? (
            <div style={{ textAlign: 'center', padding: 14, fontSize: 12, color: '#64748b' }}>Giỏ cá đang trống — thả cần câu ngay thôi!</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
              {(fishing.bucket || []).map((f) => (
                <div key={f.uid} style={itemRow}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 12.5 }}>
                      {f.icon} {f.name} {f.isCrown ? '👑' : ''} <span style={{ color: f.color, fontSize: 11 }}>({f.rarity})</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#475569' }}>
                      Nặng {f.weight}kg · Giá: <strong style={{ color: '#15803d' }}>{formatVND(f.sellPrice)}</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      onClick={() => handlePutInAquarium(f.uid)}
                      style={{ padding: '5px 8px', borderRadius: 7, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                    >
                      🐠 Thả bể
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSellFish(f.uid)}
                      style={{ padding: '5px 9px', borderRadius: 7, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                    >
                      Bán
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'book' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, maxHeight: 240, overflowY: 'auto' }}>
          {FISH_SPECIES.map((sp) => {
            const rec = fishing.encyclopedia?.[sp.id];
            return (
              <div
                key={sp.id}
                style={{
                  background: rec ? '#ffffff' : '#f1f5f9',
                  border: rec ? `1.5px solid ${sp.color}` : '1px dashed #cbd5e1',
                  borderRadius: 10,
                  padding: 8,
                  opacity: rec ? 1 : 0.65,
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 12 }}>
                  {rec ? sp.icon : '❓'} {rec ? sp.name : 'Chưa khám phá'} {rec?.crown ? '👑' : ''}
                </div>
                <div style={{ fontSize: 10.5, color: sp.color, fontWeight: 700 }}>{sp.rarity}</div>
                {rec && (
                  <div style={{ fontSize: 10.5, color: '#475569' }}>
                    Đã câu: {rec.count} · Kỷ lục: {rec.maxWeight}kg
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

const tabBtn = { padding: '8px 4px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' };
const itemRow = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10, padding: '8px 10px' };
