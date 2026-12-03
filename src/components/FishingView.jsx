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
import ChibiAvatar from './ChibiAvatar';

const SHADOW_META = {
  small: { label: 'Bóng nhỏ', rx: 14, ry: 6 },
  medium: { label: 'Bóng vừa', rx: 20, ry: 8 },
  large: { label: 'Bóng to!', rx: 27, ry: 11 },
  boss: { label: 'BÓNG KHỔNG LỒ!!', rx: 35, ry: 14 },
};

function pickFish(rod, bait, weather) {
  const rareRate = Math.min(0.9, 0.25 + (rod?.rareBonus || 0) + (bait?.rareBonus || 0) + (weather?.fishRareBonus || 0));
  const bossRate = Math.min(0.55, 0.04 + (rod?.bossBonus || 0) + (bait?.bossBonus || 0) + (weather?.fishBossBonus || 0));
  const roll = Math.random();

  let pool = FISH_SPECIES.filter((f) => f.rarity === 'Thường');
  if (roll < bossRate) pool = FISH_SPECIES.filter((f) => f.rarity === 'Boss');
  else if (roll < bossRate + rareRate * 0.45) pool = FISH_SPECIES.filter((f) => f.rarity === 'Cực hiếm');
  else if (roll < bossRate + rareRate) pool = FISH_SPECIES.filter((f) => f.rarity === 'Hiếm');

  const species = pool[Math.floor(Math.random() * pool.length)] || FISH_SPECIES[0];
  const weight = Number((species.minWeight + Math.random() * (species.maxWeight - species.minWeight)).toFixed(2));
  const weightRatio = (weight - species.minWeight) / Math.max(0.01, species.maxWeight - species.minWeight);
  const isCrown = weightRatio >= 0.85 || Math.random() < 0.08 + (rod?.bossBonus || 0) * 0.5;
  const sellPrice = Math.round((species.basePrice * (0.85 + weightRatio * 0.45) * (isCrown ? 1.5 : 1)) / 1000) * 1000;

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

export default function FishingView({ day, money, weather, avatar, aquarium = [], fishingState, onUpdateGame, onFinishDayOff }) {
  const fishing = { ...createInitialFishingState(), ...(fishingState || {}) };
  const rodObj = FISHING_RODS.find((r) => r.id === fishing.equippedRod) || FISHING_RODS[0];
  const rodData = fishing.ownedRods?.[rodObj.id] || { durability: rodObj.maxDurability, maxDurability: rodObj.maxDurability };
  const baitObj = FISHING_BAITS.find((b) => b.id === fishing.equippedBait) || FISHING_BAITS[0];
  const baitCount = fishing.baits?.[baitObj.id] || 0;

  const [subTab, setSubTab] = useState('shop'); // 'shop' | 'bucket' | 'book'
  const [stage, setStage] = useState('idle'); // 'idle' | 'casting' | 'waiting' | 'bite' | 'reeling' | 'caught' | 'escaped'
  const [nibblePulse, setNibblePulse] = useState(0);
  const [activeFish, setActiveFish] = useState(null);
  const [reelProgress, setReelProgress] = useState(0);
  const [reelTimeLeft, setReelTimeLeft] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Bấm nút tròn bên trái để quăng cần câu ra hồ nhé!');

  // Animation tick for swimming shadows & water waves
  const [tick, setTick] = useState(0);
  const [bobberPos, setBobberPos] = useState({ x: 165, y: 128 });
  const timersRef = useRef([]);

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

  // Reeling struggle loop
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

  const handleCastLine = () => {
    if (rodData.durability <= 0) {
      sound.playFail();
      setStatusMsg(`Cần ${rodObj.name} đã hỏng! Vào tab Cần & Mồi để sửa nhé.`);
      setSubTab('shop');
      return;
    }
    if (baitCount <= 0) {
      sound.playFail();
      setStatusMsg(`Hết ${baitObj.name}! Mua thêm mồi bên dưới nhé.`);
      setSubTab('shop');
      return;
    }

    clearAllTimers();
    sound.playIce();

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

    const fish = pickFish(rodObj, baitObj, weather);
    const targetX = 110 + Math.round(Math.random() * 110);
    const targetY = 105 + Math.round(Math.random() * 48);
    setBobberPos({ x: targetX, y: targetY });
    setActiveFish(fish);
    setNibblePulse(0);
    setStage('casting');
    setStatusMsg('🎣 Đang quăng cần ra giữa hồ...');

    const landTimer = setTimeout(() => {
      setStage('waiting');
      setStatusMsg(`🌊 Phao đã rơi xuống nước! Một con ${SHADOW_META[fish.shadow].label} đang bơi lại...`);

      const fakeNibbles = 1 + Math.floor(Math.random() * 3);
      let elapsed = 0;
      for (let i = 1; i <= fakeNibbles; i++) {
        elapsed += Math.round((850 + Math.random() * 850) * baitObj.speedFactor);
        const tId = setTimeout(() => {
          sound.playPourTick(45);
          setNibblePulse((n) => n + 1);
          setStatusMsg(`〰️ Cá đang rỉa mồi (nhịp ${i})... Chờ nó ăn thật hiện [!] hãy giật!`);
        }, elapsed);
        timersRef.current.push(tId);
      }

      elapsed += Math.round((800 + Math.random() * 750) * baitObj.speedFactor);
      const biteTimer = setTimeout(() => {
        sound.playTingTing();
        setStage('bite');
        setStatusMsg('❗ CÁ ĂN THẬT RỒI! Bấm nút GIẬT bên trái ngay!');

        const missTimer = setTimeout(() => {
          sound.playFail();
          setStage('escaped');
          setStatusMsg('💨 Chậm tay quá! Cá ăn xong nhả phao bơi mất rồi!');
        }, rodObj.biteWindowMs);
        timersRef.current.push(missTimer);
      }, elapsed);
      timersRef.current.push(biteTimer);
    }, 380);
    timersRef.current.push(landTimer);
  };

  const handleLeftButtonPress = () => {
    if (stage === 'idle' || stage === 'caught' || stage === 'escaped') {
      handleCastLine();
    } else if (stage === 'waiting') {
      clearAllTimers();
      sound.playFail();
      setStage('escaped');
      setStatusMsg('😅 Giật sớm quá khi cá mới rỉa mồi! Cá sợ chạy mất rồi.');
    } else if (stage === 'bite' && activeFish) {
      clearAllTimers();
      sound.playWin();
      setReelProgress(26);
      setReelTimeLeft(activeFish.difficulty >= 3 ? 6.5 : 5.0);
      setStage('reeling');
      setStatusMsg(`🔥 Dính ${SHADOW_META[activeFish.shadow].label}! Bấm liên tục nút KÉO bên trái!`);
    } else if (stage === 'reeling' && activeFish) {
      sound.playTopping();
      const gain = Math.max(7, rodObj.reelPower - (activeFish.difficulty - 1) * 2.4);
      setReelProgress((prev) => {
        const next = Math.min(100, prev + gain);
        if (next >= 100) {
          sound.playWin();
          setStage('caught');
          setStatusMsg(`🎉 Lên bờ! ${activeFish.icon} ${activeFish.name} (${activeFish.weight}kg${activeFish.isCrown ? ' 👑' : ''}) — ${formatVND(activeFish.sellPrice)}!`);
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
      return {
        ...prev,
        money: prev.money - r.price,
        fishing: { ...f, equippedRod: r.id, ownedRods: { ...f.ownedRods, [r.id]: { durability: r.maxDurability, maxDurability: r.maxDurability } } },
      };
    });
  };

  const handleRepairRod = (r) => {
    if (money < r.repairCost) { sound.playFail(); setStatusMsg(`Không đủ ${formatVND(r.repairCost)}!`); return; }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        money: prev.money - r.repairCost,
        fishing: { ...f, ownedRods: { ...f.ownedRods, [r.id]: { durability: r.maxDurability, maxDurability: r.maxDurability } } },
      };
    });
  };

  const handleBuyBait = (b) => {
    if (money < b.packPrice) { sound.playFail(); setStatusMsg(`Không đủ ${formatVND(b.packPrice)}!`); return; }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const f = { ...createInitialFishingState(), ...(prev.fishing || {}) };
      return {
        ...prev,
        money: prev.money - b.packPrice,
        fishing: { ...f, equippedBait: b.id, baits: { ...f.baits, [b.id]: (f.baits?.[b.id] || 0) + b.packQty } },
      };
    });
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
    setStatusMsg(`🐠 Đã thả ${target.icon} ${target.name} vào Bể Cá quán!`);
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
  const isBusy = stage === 'casting' || stage === 'waiting' || stage === 'bite' || stage === 'reeling';
  const isRainy = weather?.id === 'rainy';

  // Dynamic bobber & active fish coordinates
  const struggleX = stage === 'reeling' ? Math.sin(tick * 0.9) * 18 : 0;
  const struggleY = stage === 'reeling' ? Math.cos(tick * 1.1) * 7 : stage === 'bite' ? 9 : nibblePulse > 0 ? Math.sin(tick * 0.7) * 3 : Math.sin(tick * 0.15) * 2;
  const curBobX = bobberPos.x + struggleX;
  const curBobY = bobberPos.y + struggleY;

  // Rod tip coordinates from bottom-right dock
  const rodBaseX = 328;
  const rodBaseY = 192;
  const rodTipX = stage === 'reeling' ? 270 : stage === 'casting' ? 245 : 282;
  const rodTipY = stage === 'reeling' ? 128 + Math.sin(tick * 0.8) * 5 : 108;

  // Ambient swimming fish shadows
  const ambientFish = [
    { x: 60 + ((tick * 0.7) % 240), y: 96 + Math.sin(tick * 0.08) * 8, rx: 14, ry: 5 },
    { x: 260 - ((tick * 0.5) % 230), y: 158 + Math.cos(tick * 0.06) * 7, rx: 18, ry: 7 },
  ];

  // Active target fish shadow approaching the bobber
  const activeShadow = activeFish ? SHADOW_META[activeFish.shadow] : SHADOW_META.small;
  const targetFishX =
    stage === 'waiting'
      ? curBobX - 24 + Math.min(20, nibblePulse * 8) + Math.sin(tick * 0.2) * 4
      : curBobX;
  const targetFishY = curBobY + 6;

  return (
    <section className="pop-in" style={{ background: '#ffffff', border: '2px solid #38bdf8', borderRadius: 16, padding: 11 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16.5, color: '#0369a1' }}>🎣 Hồ Câu Cá · {weather?.short || '🌤️'}</h2>
          <div style={{ fontSize: 11, color: '#0c4a6e' }}>
            {rodObj.icon} {rodObj.name} ({rodData.durability}/{rodData.maxDurability}) · {baitObj.icon} x{baitCount}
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

      {/* SÂN KHẤU HỒ CÂU ĐỘNG 2D + NÚT KÉO BÊN TRÁI */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 230,
          borderRadius: 14,
          overflow: 'hidden',
          border: '2.5px solid #0369a1',
          marginBottom: 8,
          background: isRainy ? '#334155' : '#7dd3fc',
        }}
      >
        <svg viewBox="0 0 380 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
          <defs>
            <linearGradient id="lakeWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isRainy ? '#1e3a8a' : '#38bdf8'} />
              <stop offset="100%" stopColor={isRainy ? '#0f172a' : '#0369a1'} />
            </linearGradient>
          </defs>

          {/* Trời & Mây trôi */}
          <rect x="0" y="0" width="380" height="68" fill={isRainy ? '#475569' : '#bae6fd'} />
          <g transform={`translate(${(tick * 0.25) % 420 - 40}, 16)`} opacity="0.85">
            <ellipse cx="28" cy="14" rx="22" ry="10" fill="#fff" />
            <ellipse cx="44" cy="12" rx="16" ry="9" fill="#fff" />
          </g>
          <g transform={`translate(${((tick * 0.18 + 190) % 420) - 40}, 28)`} opacity="0.75">
            <ellipse cx="22" cy="10" rx="18" ry="8" fill="#fff" />
            <ellipse cx="36" cy="9" rx="14" ry="7" fill="#fff" />
          </g>

          {/* Bờ cỏ xa */}
          <path d="M0 68 Q95 56 190 66 T380 62 L380 76 L0 76 Z" fill="#4ade80" />

          {/* Mặt hồ nước */}
          <rect x="0" y="72" width="380" height="158" fill="url(#lakeWater)" />

          {/* Gợn sóng lăn tăn */}
          {[92, 130, 172].map((wy, idx) => (
            <path
              key={idx}
              d={`M${((tick * (0.5 + idx * 0.2)) % 40) - 20} ${wy} Q60 ${wy - 3} 120 ${wy} T240 ${wy} T360 ${wy}`}
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2"
            />
          ))}

          {/* Hạt mưa nếu trời mưa */}
          {isRainy &&
            [40, 110, 180, 250, 320].map((rx, idx) => (
              <line
                key={idx}
                x1={rx}
                y1={(tick * 4 + idx * 35) % 220}
                x2={rx - 6}
                y2={((tick * 4 + idx * 35) % 220) + 14}
                stroke="rgba(224,242,254,0.55)"
                strokeWidth="1.5"
              />
            ))}

          {/* Bóng cá bơi tự do dưới hồ */}
          {ambientFish.map((af, idx) => (
            <g key={idx} transform={`translate(${af.x}, ${af.y})`} opacity="0.35">
              <ellipse cx="0" cy="0" rx={af.rx} ry={af.ry} fill="#082f49" />
              <polygon points={`${-af.rx},0 ${-af.rx - 7},-5 ${-af.rx - 7},5`} fill="#082f49" />
            </g>
          ))}

          {/* Bóng cá mục tiêu đang tiến lại ăn mồi */}
          {(stage === 'waiting' || stage === 'bite' || stage === 'reeling') && activeFish && (
            <g transform={`translate(${targetFishX}, ${targetFishY})`}>
              <ellipse cx="0" cy="0" rx={activeShadow.rx} ry={activeShadow.ry} fill="rgba(2, 6, 23, 0.58)" />
              <polygon points={`${-activeShadow.rx},0 ${-activeShadow.rx - 10},-7 ${-activeShadow.rx - 10},7`} fill="rgba(2, 6, 23, 0.58)" />
            </g>
          )}

          {/* Cầu gỗ góc dưới phải */}
          <path d="M276 230 L300 184 L380 184 L380 230 Z" fill="#92400e" stroke="#451a03" strokeWidth="2.5" />
          <line x1="294" y1="196" x2="380" y2="196" stroke="#78350f" strokeWidth="2" />
          <line x1="286" y1="212" x2="380" y2="212" stroke="#78350f" strokeWidth="2" />

          {/* Cần câu từ góc dưới phải (uốn cong khi kéo cá) */}
          <path
            d={`M${rodBaseX} ${rodBaseY} Q${stage === 'reeling' ? 290 : 308} ${stage === 'reeling' ? 132 : 142} ${rodTipX} ${rodTipY}`}
            fill="none"
            stroke={rodObj.id === 'golden' ? '#facc15' : rodObj.id === 'carbon' ? '#1e293b' : '#b45309'}
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Dây câu & Phao nổi trên mặt hồ */}
          {(stage === 'casting' || stage === 'waiting' || stage === 'bite' || stage === 'reeling') && (
            <g>
              <path
                d={`M${rodTipX} ${rodTipY} Q${(rodTipX + curBobX) / 2} ${stage === 'reeling' ? (rodTipY + curBobY) / 2 : (rodTipY + curBobY) / 2 + 18} ${curBobX} ${curBobY}`}
                fill="none"
                stroke="#f8fafc"
                strokeWidth="1.6"
              />
              {/* Vòng sóng nước quanh phao */}
              <ellipse
                cx={curBobX}
                cy={curBobY + 4}
                rx={stage === 'bite' || stage === 'reeling' ? 18 + (tick % 10) : 10 + (tick % 6)}
                ry={stage === 'bite' || stage === 'reeling' ? 7 + (tick % 4) : 4}
                fill="none"
                stroke="rgba(255,255,255,0.75)"
                strokeWidth="1.8"
              />
              {/* Phao câu */}
              <circle cx={curBobX} cy={curBobY} r="5.5" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
              {stage === 'bite' && (
                <text x={curBobX} y={curBobY - 14} textAnchor="middle" fontSize="24" fontWeight="900" fill="#fef08a" stroke="#b91c1c" strokeWidth="1">
                  ❗
                </text>
              )}
            </g>
          )}
        </svg>

        {/* Nhân vật Chibi của bạn đứng góc dưới phải câu cá */}
        <div style={{ position: 'absolute', right: 8, bottom: 8, pointerEvents: 'none' }}>
          <ChibiAvatar avatar={avatar} size={74} flip />
        </div>

        {/* Cá nhảy lên khi câu thành công */}
        {stage === 'caught' && activeFish && (
          <div
            className="pop-in"
            style={{
              position: 'absolute',
              top: 20,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(255,255,255,0.95)',
              border: `2.5px solid ${activeFish.color}`,
              borderRadius: 12,
              padding: '6px 12px',
              textAlign: 'center',
              boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ fontSize: 30, lineHeight: 1 }}>{activeFish.icon}</div>
            <div style={{ fontWeight: 900, fontSize: 12.5, color: '#0f172a' }}>
              {activeFish.name} {activeFish.isCrown ? '👑' : ''}
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: activeFish.color }}>
              {activeFish.weight}kg · {formatVND(activeFish.sellPrice)}
            </div>
          </div>
        )}

        {/* Thanh lực kéo phía trên khi đang giằng co */}
        {stage === 'reeling' && (
          <div style={{ position: 'absolute', top: 8, left: 10, right: 10 }}>
            <div style={{ height: 12, background: 'rgba(15,23,42,0.7)', borderRadius: 99, overflow: 'hidden', border: '1.5px solid #fde047' }}>
              <div style={{ height: '100%', width: `${reelProgress}%`, background: 'linear-gradient(90deg, #facc15, #22c55e)', transition: 'width 0.08s linear' }} />
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 900, color: '#fff', textShadow: '0 1px 3px #000', marginTop: 2 }}>
              Kéo cá: {Math.round(reelProgress)}% · Còn {reelTimeLeft}s
            </div>
          </div>
        )}

        {/* NÚT KÉO TO NẰM BÊN TRÁI (GÓC DƯỚI TRÁI) */}
        <button
          type="button"
          onClick={handleLeftButtonPress}
          style={{
            position: 'absolute',
            left: 12,
            bottom: 12,
            width: 78,
            height: 78,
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
            cursor: 'pointer',
            boxShadow: '0 8px 20px rgba(0,0,0,0.4)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1.15,
            zIndex: 5,
          }}
        >
          <span style={{ fontSize: 22 }}>
            {stage === 'bite' ? '⚡' : stage === 'reeling' ? '🎣' : stage === 'waiting' ? '⏳' : '🎣'}
          </span>
          <span>
            {stage === 'bite' ? 'GIẬT!' : stage === 'reeling' ? 'KÉO!' : stage === 'waiting' ? 'Đợi [!]' : 'QUĂNG'}
          </span>
        </button>
      </div>

      <div style={{ background: '#f0f9ff', borderLeft: '4px solid #0284c7', borderRadius: 8, padding: '6px 9px', fontSize: 11.5, fontWeight: 700, color: '#0c4a6e', marginBottom: 8 }}>
        📢 {statusMsg}
      </div>

      {/* 3 Tab quản lý */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5, marginBottom: 8 }}>
        <button onClick={() => setSubTab('shop')} style={{ ...tabBtn, background: subTab === 'shop' ? '#0284c7' : '#e0f2fe', color: subTab === 'shop' ? '#fff' : '#0369a1' }}>🛒 Cần & Mồi</button>
        <button onClick={() => setSubTab('bucket')} style={{ ...tabBtn, background: subTab === 'bucket' ? '#0284c7' : '#e0f2fe', color: subTab === 'bucket' ? '#fff' : '#0369a1' }}>🧺 Giỏ ({(fishing.bucket || []).length})</button>
        <button onClick={() => setSubTab('book')} style={{ ...tabBtn, background: subTab === 'book' ? '#0284c7' : '#e0f2fe', color: subTab === 'book' ? '#fff' : '#0369a1' }}>📖 Sổ ({Object.keys(fishing.encyclopedia || {}).length}/{FISH_SPECIES.length})</button>
      </div>

      {subTab === 'shop' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 200, overflowY: 'auto' }}>
              {(fishing.bucket || []).map((f) => (
                <div key={f.uid} style={itemRow}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 12 }}>{f.icon} {f.name} {f.isCrown ? '👑' : ''} ({f.weight}kg)</div>
                    <div style={{ fontSize: 10.5, color: '#15803d', fontWeight: 800 }}>{formatVND(f.sellPrice)}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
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
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, maxHeight: 220, overflowY: 'auto' }}>
          {FISH_SPECIES.map((sp) => {
            const rec = fishing.encyclopedia?.[sp.id];
            return (
              <div key={sp.id} style={{ background: rec ? '#fff' : '#f1f5f9', border: rec ? `1.5px solid ${sp.color}` : '1px dashed #cbd5e1', borderRadius: 9, padding: 7, opacity: rec ? 1 : 0.65 }}>
                <div style={{ fontWeight: 800, fontSize: 11.5 }}>{rec ? sp.icon : '❓'} {rec ? sp.name : '???'} {rec?.crown ? '👑' : ''}</div>
                <div style={{ fontSize: 10, color: sp.color, fontWeight: 700 }}>{sp.rarity} {rec ? `· Max ${rec.maxWeight}kg` : ''}</div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

const tabBtn = { padding: '7px 4px', borderRadius: 8, border: 'none', fontWeight: 800, fontSize: 11, cursor: 'pointer' };
const itemRow = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 9, padding: '7px 9px' };
