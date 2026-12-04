import React, { useEffect, useState } from 'react';
import {
  GARDEN_CONSTANTS,
  GARDEN_SEEDS,
  KITCHEN_RECIPES,
  LIVESTOCK_ANIMALS,
  createInitialGardenState,
  createInitialLivestockState,
  formatVND,
} from '../data/gameConfig';
import { sound } from '../utils/sound';

// Vẽ cây 3 giai đoạn trực quan trên ô đất: 1. Mầm -> 2. Lớn chưa có trái -> 3. Có trái chín
function PlantVisual({ seed, progressPct }) {
  if (!seed) {
    return <div style={{ fontSize: 11, color: '#fde68a', fontWeight: 700 }}>+ Trồng cây</div>;
  }
  if (progressPct < 35) {
    return (
      <svg viewBox="0 0 60 54" width="52" height="46">
        <ellipse cx="30" cy="46" rx="16" ry="5" fill="#78350f" opacity="0.45" />
        <line x1="30" y1="45" x2="30" y2="30" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
        <ellipse cx="23" cy="30" rx="7" ry="4" fill="#4ade80" stroke="#166534" strokeWidth="1.5" transform="rotate(-20 23 30)" />
        <ellipse cx="37" cy="30" rx="7" ry="4" fill="#4ade80" stroke="#166534" strokeWidth="1.5" transform="rotate(20 37 30)" />
      </svg>
    );
  }
  if (progressPct < 100) {
    return (
      <svg viewBox="0 0 60 54" width="52" height="46">
        <ellipse cx="30" cy="48" rx="18" ry="5" fill="#78350f" opacity="0.45" />
        <rect x="27" y="28" width="6" height="20" rx="2" fill="#92400e" />
        <circle cx="30" cy="22" r="14" fill="#22c55e" stroke="#166534" strokeWidth="2" />
        <circle cx="19" cy="26" r="10" fill="#16a34a" stroke="#166534" strokeWidth="1.8" />
        <circle cx="41" cy="26" r="10" fill="#16a34a" stroke="#166534" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <div className="chibi-float" style={{ position: 'relative', width: 52, height: 46, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg viewBox="0 0 60 54" width="52" height="46" style={{ position: 'absolute', inset: 0 }}>
        <ellipse cx="30" cy="48" rx="18" ry="5" fill="#78350f" opacity="0.45" />
        <rect x="27" y="28" width="6" height="20" rx="2" fill="#92400e" />
        <circle cx="30" cy="22" r="15" fill="#22c55e" stroke="#15803d" strokeWidth="2" />
        <circle cx="18" cy="26" r="10" fill="#16a34a" stroke="#15803d" strokeWidth="1.8" />
        <circle cx="42" cy="26" r="10" fill="#16a34a" stroke="#15803d" strokeWidth="1.8" />
      </svg>
      <span style={{ position: 'relative', fontSize: 22, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.3))' }}>{seed.icon}</span>
    </div>
  );
}

export default function GardenView({ money, weather, gardenState, onUpdateGame, onClose }) {
  const garden = { ...createInitialGardenState(), ...(gardenState || {}) };
  const livestock = { ...createInitialLivestockState(), ...(garden.livestock || {}) };
  const kitchenSlots = Array.isArray(garden.kitchenSlots) && garden.kitchenSlots.length === 3
    ? garden.kitchenSlots
    : createInitialGardenState().kitchenSlots;

  const [subTab, setSubTab] = useState('farm'); // 'farm' | 'livestock' | 'kitchen' | 'meals' | 'shop' | 'stall'
  const [tool, setTool] = useState('plant'); // 'plant' | 'harvest' | 'water' | 'fertilizer'
  const [selectedSeedId, setSelectedSeedId] = useState('cabbage');
  const [isSwiping, setIsSwiping] = useState(false);
  const [activeStoveId, setActiveStoveId] = useState(null);
  const [seedBuyQty, setSeedBuyQty] = useState(1);
  const [nowMs, setNowMs] = useState(Date.now());
  const [toast, setToast] = useState({ type: 'info', text: 'Chọn hạt giống bên dưới rồi bấm vào ô đất trống để trồng, hoặc kéo lướt để gặt!' });

  const showToast = (text, type = 'success') => {
    setToast({ type, text });
  };

  // Trộm vặt có thể lẻn vào vườn lấy bớt 1 phần rau/cây chín nếu chưa có Boss Corgi (hoặc hết thức ăn cho chó)
  useEffect(() => {
    const iv = setInterval(() => {
      onUpdateGame((prev) => {
        const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
        const hasGuardDog = Boolean(g.hasDog && Number(g.dogFood || 0) > 0);
        if (hasGuardDog) return prev;

        const now = Date.now();
        const ripeIndices = (g.pots || [])
          .map((p, idx) => ({ p, idx }))
          .filter(({ p }) => p.seedId && Number(p.readyAt || 0) > 0 && Number(p.readyAt || 0) <= now && Number(p.stolenCount || 0) < 1);

        if (ripeIndices.length === 0) return prev;
        // Xác suất nhẹ mỗi nhịp kiểm tra để tạo cảm giác hồi hộp, không mất trắng vườn
        if (Math.random() > 0.14) return prev;

        const chosen = ripeIndices[Math.floor(Math.random() * ripeIndices.length)];
        const seedObj = GARDEN_SEEDS.find((s) => s.id === chosen.p.seedId);
        const nextPots = (g.pots || []).map((p, idx) =>
          idx === chosen.idx ? { ...p, stolenCount: Number(p.stolenCount || 0) + 1 } : p
        );

        sound.playFail();
        setToast({
          type: 'error',
          text: `🥷 Coi chừng! Kẻ trộm vừa lẻn vào lấy mất 1 phần ${seedObj?.icon || '🥬'} ${seedObj?.name || 'rau chín'} ở Ô #${chosen.idx + 1}! (Nuôi Boss Corgi để canh vườn nhé)`,
        });

        return {
          ...prev,
          garden: { ...g, pots: nextPots },
        };
      });
    }, 9000);
    return () => clearInterval(iv);
  }, [onUpdateGame]);

  useEffect(() => {
    const iv = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  // Trời mưa tự tưới
  useEffect(() => {
    if (!weather?.autoWater) return;
    const hasUnwatered = (garden.pots || []).some((p) => p.seedId && !p.watered);
    if (!hasUnwatered) return;
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return { ...prev, garden: { ...g, pots: g.pots.map((p) => (p.seedId && !p.watered ? { ...p, watered: true } : p)) } };
    });
  }, [garden.pots, onUpdateGame, weather?.autoWater]);

  const applyToolToPot = (pot) => {
    const seed = GARDEN_SEEDS.find((s) => s.id === pot.seedId);
    const isReady = Boolean(seed && pot.readyAt <= Date.now());

    // 1. Nếu cây đã chín -> gặt ngay (kể cả đang chọn gieo hạt hay liềm)
    if (isReady && (tool === 'harvest' || tool === 'plant')) {
      const gain = Math.max(0, seed.harvestQty - (pot.stolenCount || 0));
      onUpdateGame((prev) => {
        const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
        return {
          ...prev,
          garden: {
            ...g,
            harvested: gain > 0 ? { ...g.harvested, [seed.id]: (g.harvested?.[seed.id] || 0) + gain } : g.harvested,
            pots: g.pots.map((p) => (p.id === pot.id ? { ...p, seedId: null, plantedAt: 0, readyAt: 0, watered: false, stolenCount: 0 } : p)),
          },
        };
      });
      if (gain > 0) {
        sound.playWin();
        showToast(
          pot.stolenCount > 0
            ? `🌾 Gặt được +${gain} ${seed.icon} ${seed.name} (bị trộm mất ${pot.stolenCount} phần trước đó)!`
            : `🌾 Gặt được +${gain} ${seed.icon} ${seed.name} vào Kho!`,
          'success'
        );
      } else {
        sound.playFail();
        showToast(`😢 Luống ${seed.icon} ${seed.name} ở Ô #${pot.id + 1} đã bị trộm cuỗm sạch mất rồi!`, 'error');
      }
      return;
    }

    if (false && isReady) {
      onUpdateGame((prev) => {
        const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
        return {
          ...prev,
          garden: {
            ...g,
            harvested: { ...g.harvested, [seed.id]: (g.harvested?.[seed.id] || 0) + gain },
            pots: g.pots.map((p) => (p.id === pot.id ? { ...p, seedId: null, plantedAt: 0, readyAt: 0, watered: false, stolenCount: 0 } : p)),
          },
        };
      });
      showToast(`🌾 Gặt được +${gain} ${seed.icon} ${seed.name} vào Kho!`, 'success');
      return;
    }

    // 2. Nếu ô đất trống -> trồng hạt đang chọn (cho phép bấm trực tiếp ô trống để trồng luôn)
    if (!seed && (tool === 'plant' || tool === 'harvest')) {
      const pick = GARDEN_SEEDS.find((s) => s.id === selectedSeedId);
      if (!pick) return;
      if ((garden.seeds?.[pick.id] || 0) <= 0) {
        sound.playFail();
        showToast(`❌ Hết hạt giống ${pick.icon} ${pick.name}! Qua tab "🛒 Shop" để mua thêm nhé.`, 'error');
        return;
      }
      sound.playTopping();
      const now = Date.now();
      onUpdateGame((prev) => {
        const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
        if ((g.seeds?.[pick.id] || 0) <= 0) return prev;
        return {
          ...prev,
          garden: {
            ...g,
            seeds: { ...g.seeds, [pick.id]: Math.max(0, (g.seeds?.[pick.id] || 0) - 1) },
            pots: g.pots.map((p) =>
              p.id === pot.id ? { ...p, seedId: pick.id, plantedAt: now, readyAt: now + pick.growSec * 1000, watered: Boolean(weather?.autoWater), stolenCount: 0 } : p
            ),
          },
        };
      });
      showToast(`🌱 Đã gieo ${pick.icon} ${pick.name} vào Ô #${pot.id + 1} (chín sau ${pick.growSec}s)!`, 'success');
      return;
    }

    // 3. Tưới nước
    if (tool === 'water' && seed && !isReady && !pot.watered) {
      sound.playIce();
      onUpdateGame((prev) => {
        const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
        return {
          ...prev,
          garden: {
            ...g,
            pots: g.pots.map((p) => {
              if (p.id !== pot.id || !p.seedId || p.watered) return p;
              const rem = Math.max(0, p.readyAt - Date.now());
              return { ...p, watered: true, readyAt: Date.now() + Math.round(rem * 0.85) };
            }),
          },
        };
      });
      showToast(`💧 Đã tưới nước Ô #${pot.id + 1} (giảm 15% thời gian chín)!`, 'success');
      return;
    }

    // 4. Bón phân
    if (tool === 'fertilizer' && seed && !isReady) {
      if ((garden.fertilizer || 0) <= 0) {
        sound.playFail();
        showToast('❌ Hết phân bón! Qua tab "🛒 Shop" mua thêm nhé.', 'error');
        return;
      }
      sound.playWin();
      onUpdateGame((prev) => {
        const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
        if ((g.fertilizer || 0) <= 0) return prev;
        return {
          ...prev,
          garden: {
            ...g,
            fertilizer: Math.max(0, (g.fertilizer || 0) - 1),
            pots: g.pots.map((p) => {
              if (p.id !== pot.id || !p.seedId) return p;
              const rem = Math.max(0, p.readyAt - Date.now());
              return { ...p, readyAt: Date.now() + Math.round(rem * 0.45) };
            }),
          },
        };
      });
      showToast(`✨ Đã bón phân Ô #${pot.id + 1} (giảm hơn nửa thời gian)!`, 'success');
    }
  };

  const handleTouchMoveGrid = (e) => {
    if (!isSwiping) return;
    const touch = e.touches?.[0];
    if (!touch) return;
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const potAttr = el?.closest?.('[data-pot-id]')?.getAttribute('data-pot-id');
    if (potAttr !== null && potAttr !== undefined) {
      const pot = (garden.pots || []).find((p) => p.id === Number(potAttr));
      if (pot) applyToolToPot(pot);
    }
  };

  const canMakeRecipe = (recipe, prevGame) => {
    const g = { ...createInitialGardenState(), ...(prevGame.garden || {}) };
    const lv = { ...createInitialLivestockState(), ...(g.livestock || {}) };
    const bucket = prevGame.fishing?.bucket || [];

    if (Array.isArray(recipe.fishSpeciesIds) && recipe.fishSpeciesIds.length > 0) {
      const hasFish = bucket.some((f) => recipe.fishSpeciesIds.includes(f.speciesId));
      if (!hasFish) return false;
    }
    if (Array.isArray(recipe.productIds) && recipe.productIds.length > 0) {
      const hasProd = recipe.productIds.some((pid) => Number(lv.products?.[pid] || 0) > 0);
      if (!hasProd) return false;
    }
    if (recipe.ingredients) {
      const hasIng = Object.entries(recipe.ingredients).every(([sid, need]) => Number(g.harvested?.[sid] || 0) >= need);
      if (!hasIng) return false;
    }
    return true;
  };

  const handleStartCook = (recipe) => {
    if (activeStoveId === null) {
      showToast('Hãy bấm "➕ Chọn món" ở một ô bếp trống trước!', 'error');
      return;
    }
    let ok = false;
    onUpdateGame((prev) => {
      if (!canMakeRecipe(recipe, prev)) return prev;
      ok = true;
      sound.playTopping();
      const now = Date.now();
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      const lv = { ...createInitialLivestockState(), ...(g.livestock || {}) };
      const nextHarv = { ...(g.harvested || {}) };
      const nextProds = { ...(lv.products || {}) };
      let nextBucket = [...(prev.fishing?.bucket || [])];

      if (recipe.ingredients) {
        Object.entries(recipe.ingredients).forEach(([sid, need]) => {
          nextHarv[sid] = Math.max(0, Number(nextHarv[sid] || 0) - need);
        });
      }
      if (Array.isArray(recipe.fishSpeciesIds) && recipe.fishSpeciesIds.length > 0) {
        const fIdx = nextBucket.findIndex((f) => recipe.fishSpeciesIds.includes(f.speciesId));
        if (fIdx !== -1) nextBucket.splice(fIdx, 1);
      }
      if (Array.isArray(recipe.productIds) && recipe.productIds.length > 0) {
        const foundPid = recipe.productIds.find((pid) => Number(nextProds[pid] || 0) > 0);
        if (foundPid) nextProds[foundPid] = Math.max(0, Number(nextProds[foundPid] || 0) - 1);
      }

      const slots = (g.kitchenSlots || createInitialGardenState().kitchenSlots).map((sl) =>
        sl.id === activeStoveId ? { ...sl, recipeId: recipe.id, startedAt: now, doneAt: now + recipe.cookSec * 1000 } : sl
      );
      return {
        ...prev,
        fishing: { ...(prev.fishing || {}), bucket: nextBucket },
        garden: {
          ...g,
          harvested: nextHarv,
          livestock: { ...lv, products: nextProds },
          kitchenSlots: slots,
        },
      };
    });
    if (!ok) {
      sound.playFail();
      showToast(`❌ Thiếu nguyên liệu để chế biến ${recipe.name}!`, 'error');
      return;
    }
    setActiveStoveId(null);
    showToast(`🔥 Đang làm ${recipe.icon} ${recipe.name} trên Bếp #${activeStoveId + 1} (${recipe.cookSec}s)!`, 'success');
  };

  const handleCollectCooked = (slot) => {
    const recipe = KITCHEN_RECIPES.find((r) => r.id === slot.recipeId);
    if (!recipe) return;
    sound.playWin();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      const lv = { ...createInitialLivestockState(), ...(g.livestock || {}) };
      const nextSlots = (g.kitchenSlots || createInitialGardenState().kitchenSlots).map((sl) =>
        sl.id === slot.id ? { ...sl, recipeId: null, startedAt: 0, doneAt: 0 } : sl
      );
      if (recipe.mealKey) {
        const curMeal = lv.meals?.[recipe.mealKey] || { name: recipe.name, icon: recipe.icon, staminaGain: 18, qty: 0 };
        return {
          ...prev,
          garden: {
            ...g,
            kitchenSlots: nextSlots,
            livestock: {
              ...lv,
              meals: {
                ...(lv.meals || {}),
                [recipe.mealKey]: { ...curMeal, qty: Number(curMeal.qty || 0) + 1 },
              },
            },
          },
        };
      }
      if (recipe.outputType === 'topping') {
        return {
          ...prev,
          unlockedToppings: { ...prev.unlockedToppings, [recipe.toppingId]: true },
          stock: { ...prev.stock, [recipe.toppingId]: (prev.stock?.[recipe.toppingId] || 0) + recipe.outputQty },
          garden: { ...g, kitchenSlots: nextSlots },
        };
      }
      return {
        ...prev,
        garden: { ...g, dogFood: (g.dogFood || 0) + (recipe.outputQty || 1), kitchenSlots: nextSlots },
      };
    });
    showToast(`✅ Đã lấy ${recipe.icon} ${recipe.name} ra khỏi bếp!`, 'success');
  };

  const handleUnlockStove = (slotId) => {
    if (money < 150000) {
      sound.playFail();
      showToast('❌ Không đủ 150.000đ để mở khóa Bếp #3!', 'error');
      return;
    }
    sound.playWin();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      const nextSlots = (g.kitchenSlots || createInitialGardenState().kitchenSlots).map((sl) =>
        sl.id === slotId ? { ...sl, unlocked: true } : sl
      );
      return { ...prev, money: prev.money - 150000, garden: { ...g, kitchenSlots: nextSlots } };
    });
    showToast('✅ Đã mở khóa Bếp nấu #3 (-150.000đ)!', 'success');
  };

  const handlePutOnStall = (seed) => {
    if ((garden.harvested?.[seed.id] || 0) <= 0) return;
    if ((garden.stall || []).length >= GARDEN_CONSTANTS.MAX_STALL_SLOTS) {
      sound.playFail();
      showToast(`❌ Sạp trước cửa đã đầy (${GARDEN_CONSTANTS.MAX_STALL_SLOTS}/${GARDEN_CONSTANTS.MAX_STALL_SLOTS} ô)!`, 'error');
      return;
    }
    sound.playTopping();
    const item = { uid: `stall_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, seedId: seed.id, name: seed.name, icon: seed.icon, price: seed.stallPrice };
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        garden: {
          ...g,
          harvested: { ...g.harvested, [seed.id]: Math.max(0, (g.harvested?.[seed.id] || 0) - 1) },
          stall: [...(g.stall || []), item],
        },
      };
    });
    showToast(`🏪 Đã bày ${seed.icon} ${seed.name} (${formatVND(seed.stallPrice)}) ra Sạp trước cửa!`, 'success');
  };

  const handleRemoveFromStall = (uid) => {
    const target = (garden.stall || []).find((x) => x.uid === uid);
    if (!target) return;
    sound.playTopping();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        garden: {
          ...g,
          harvested: { ...g.harvested, [target.seedId]: (g.harvested?.[target.seedId] || 0) + 1 },
          stall: (g.stall || []).filter((x) => x.uid !== uid),
        },
      };
    });
    showToast(`📦 Đã thu ${target.icon} ${target.name} về lại Kho!`, 'info');
  };

  const sortedSeeds = [...GARDEN_SEEDS].sort((a, b) => {
    const qa = Number(garden.seeds?.[a.id] || 0);
    const qb = Number(garden.seeds?.[b.id] || 0);
    if (qb !== qa) return qb - qa;
    return a.seedPrice - b.seedPrice;
  });

  const harvestedCount = Object.values(garden.harvested || {}).reduce((s, v) => s + Number(v || 0), 0);
  const totalSeedsCount = Object.values(garden.seeds || {}).reduce((s, v) => s + Number(v || 0), 0);

  return (
    <div style={overlayStyle} onPointerUp={() => setIsSwiping(false)} onTouchEnd={() => setIsSwiping(false)}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, color: '#166534' }}>🪴 Nông Trại & Nhà Bếp</h2>
            <div style={{ fontSize: 11, color: '#15803d' }}>
              Quỹ: <strong>{formatVND(money)}</strong> · {weather?.short} · Phân: <strong>x{garden.fertilizer || 0}</strong> {garden.hasDog ? `· 🐕 (🦴 x${garden.dogFood || 0})` : ''}
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        {/* THANH THÔNG BÁO NỔI NGAY ĐẦU KHUNG (MUA ĐỒ / TRỒNG / GẶT) */}
        <div
          style={{
            marginBottom: 8,
            padding: '7px 10px',
            borderRadius: 9,
            background: toast.type === 'error' ? '#fee2e2' : toast.type === 'success' ? '#dcfce7' : '#fef9c3',
            border: `1.5px solid ${toast.type === 'error' ? '#ef4444' : toast.type === 'success' ? '#22c55e' : '#eab308'}`,
            color: toast.type === 'error' ? '#b91c1c' : toast.type === 'success' ? '#166534' : '#854d0e',
            fontSize: 11.5,
            fontWeight: 800,
          }}
        >
          {toast.text}
        </div>

        {/* 6 TAB: Vườn | Chuồng | Bếp | Món Ăn | Shop | Sạp */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4, marginBottom: 9 }}>
          <button onClick={() => setSubTab('farm')} style={{ ...tabBtn, background: subTab === 'farm' ? '#16a34a' : '#dcfce7', color: subTab === 'farm' ? '#fff' : '#166534' }}>🌱 Vườn</button>
          <button onClick={() => setSubTab('livestock')} style={{ ...tabBtn, background: subTab === 'livestock' ? '#d97706' : '#fef3c7', color: subTab === 'livestock' ? '#fff' : '#78350f' }}>🐾 Chuồng</button>
          <button onClick={() => setSubTab('kitchen')} style={{ ...tabBtn, background: subTab === 'kitchen' ? '#ea580c' : '#ffedd5', color: subTab === 'kitchen' ? '#fff' : '#9a3412' }}>🍳 Bếp</button>
          <button onClick={() => setSubTab('meals')} style={{ ...tabBtn, background: subTab === 'meals' ? '#0284c7' : '#e0f2fe', color: subTab === 'meals' ? '#fff' : '#0369a1' }}>🍣 Món</button>
          <button onClick={() => setSubTab('shop')} style={{ ...tabBtn, background: subTab === 'shop' ? '#16a34a' : '#dcfce7', color: subTab === 'shop' ? '#fff' : '#166534' }}>🛒 Shop</button>
          <button onClick={() => setSubTab('stall')} style={{ ...tabBtn, background: subTab === 'stall' ? '#15803d' : '#dcfce7', color: subTab === 'stall' ? '#fff' : '#14532d' }}>🏪 Sạp ({(garden.stall || []).length})</button>
        </div>

        {/* TAB 1: VƯỜN NÔNG TRẠI (LUÔN HIỆN KHAY CHỌN HẠT GIỐNG + 3 GIAI ĐOẠN + KÉO GẶT) */}
        {subTab === 'farm' && (
          <div>
            <div
              className="scratch-pad"
              onTouchMove={handleTouchMoveGrid}
              style={{
                background: 'linear-gradient(180deg, #bbf7d0 0%, #86efac 100%)',
                border: '3px solid #92400e',
                borderRadius: 14,
                padding: 10,
                marginBottom: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 6, fontSize: 11, fontWeight: 800, color: '#14532d' }}>
                <span>🌾 Ô trồng ({(garden.pots || []).length}/12) · Bấm ô trống gieo, kéo lướt gặt!</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {garden.hasDog && <span>🐕 Gâu!</span>}
                  {(garden.pots || []).length < 12 && (
                    <button
                      type="button"
                      onClick={() => {
                        const plotCost = 120000;
                        if (money < plotCost) {
                          sound.playFail();
                          showToast(`❌ Cần ${formatVND(plotCost)} để mua thêm 1 ổ trồng!`, 'error');
                          return;
                        }
                        sound.playWin();
                        onUpdateGame((prev) => {
                          const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
                          const curPots = Array.isArray(g.pots) ? g.pots : [];
                          if (curPots.length >= 12) return prev;
                          return {
                            ...prev,
                            money: prev.money - plotCost,
                            garden: {
                              ...g,
                              pots: [...curPots, { id: curPots.length, seedId: null, plantedAt: 0, readyAt: 0, watered: false, stolenCount: 0 }],
                            },
                          };
                        });
                        showToast('🪴 Đã mua thêm +1 ổ trồng mới (-120.000đ)!', 'success');
                      }}
                      style={{
                        padding: '3px 7px',
                        borderRadius: 7,
                        border: 'none',
                        background: '#15803d',
                        color: '#fff',
                        fontSize: 10,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      + Ổ trồng (120k)
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {(garden.pots || []).map((pot) => {
                  const seed = GARDEN_SEEDS.find((s) => s.id === pot.seedId);
                  const totalMs = seed ? Math.max(1000, pot.readyAt - pot.plantedAt) : 1000;
                  const elapsedMs = seed ? Math.max(0, nowMs - pot.plantedAt) : 0;
                  const pct = seed ? Math.min(100, Math.round((elapsedMs / totalMs) * 100)) : 0;
                  const remSec = seed ? Math.max(0, Math.ceil((pot.readyAt - nowMs) / 1000)) : 0;
                  const isReady = Boolean(seed && remSec <= 0);

                  return (
                    <div
                      key={pot.id}
                      data-pot-id={pot.id}
                      onPointerDown={() => {
                        setIsSwiping(true);
                        applyToolToPot(pot);
                      }}
                      onPointerEnter={() => {
                        if (isSwiping) applyToolToPot(pot);
                      }}
                      style={{
                        background: pot.watered ? '#78350f' : '#b45309',
                        border: isReady ? '2.5px solid #fde047' : '2px solid #451a03',
                        borderRadius: 12,
                        padding: '6px 4px',
                        minHeight: 112,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: 'inset 0 4px 8px rgba(0,0,0,0.28)',
                      }}
                    >
                      <PlantVisual seed={seed} progressPct={isReady ? 100 : pct} />
                      {seed && !isReady && pot.watered && <span style={{ fontSize: 9, color: '#bae6fd', fontWeight: 800 }}>💧 Đã tưới</span>}
                      <div style={{ fontSize: 9.5, fontWeight: 900, color: isReady ? '#fef08a' : '#fef3c7', marginTop: 2 }}>
                        {!seed ? `Ô #${pot.id + 1}` : isReady ? '✨ Chín! Gặt' : `${seed.name} ${remSec}s`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Khay chọn hạt giống LUÔN HIỂN THỊ rõ ràng */}
            <div style={{ background: '#ffffff', border: '1.5px solid #86efac', borderRadius: 10, padding: 7, marginBottom: 7 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#166534', marginBottom: 5 }}>
                🌱 Chọn hạt giống muốn trồng (Tổng hạt: {totalSeedsCount}):
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {sortedSeeds.map((s) => {
                  const qty = garden.seeds?.[s.id] || 0;
                  const active = selectedSeedId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedSeedId(s.id);
                        setTool('plant');
                        showToast(`Đã chọn hạt ${s.icon} ${s.name} (còn x${qty}) — bấm vào ô đất trống để gieo!`, 'info');
                      }}
                      style={{
                        padding: '5px 8px',
                        borderRadius: 8,
                        border: active ? '2px solid #16a34a' : '1px solid #cbd5e1',
                        background: active ? '#dcfce7' : qty > 0 ? '#f8fafc' : '#f1f5f9',
                        color: qty > 0 ? '#14532d' : '#94a3b8',
                        fontSize: 10.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <span>{s.icon}</span>
                      <span>{s.name}</span>
                      <span style={{ color: qty > 0 ? '#15803d' : '#dc2626' }}>x{qty}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Thanh công cụ nông trại */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
              {[
                { id: 'plant', label: '🌱 Gieo hạt' },
                { id: 'harvest', label: '🌾 Liềm gặt' },
                { id: 'water', label: '💧 Tưới' },
                { id: 'fertilizer', label: `✨ Phân (${garden.fertilizer || 0})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTool(t.id)}
                  style={{
                    padding: '7px 3px',
                    borderRadius: 9,
                    border: tool === t.id ? '2px solid #ea580c' : '1px solid #86efac',
                    background: tool === t.id ? '#ffedd5' : '#fff',
                    color: '#431407',
                    fontWeight: 800,
                    fontSize: 10.5,
                    cursor: 'pointer',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: XEM KHO NÔNG SẢN & VẬT TƯ */}
        {subTab === 'storage' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
            <div style={{ background: '#fff', border: '1.5px solid #bae6fd', borderRadius: 10, padding: 8 }}>
              <div style={{ fontWeight: 900, fontSize: 12.5, color: '#0369a1', marginBottom: 6 }}>
                🧺 Nông sản đã thu hoạch ({harvestedCount}):
              </div>
              {harvestedCount === 0 ? (
                <div style={{ fontSize: 11.5, color: '#64748b', textAlign: 'center', padding: 10 }}>
                  Kho nông sản đang trống! Hãy ra Vườn trồng & thu hoạch nhé.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {GARDEN_SEEDS.filter((s) => (garden.harvested?.[s.id] || 0) > 0).map((s) => (
                    <div key={s.id} style={rowStyle}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 12 }}>{s.icon} {s.name} — <strong style={{ color: '#15803d' }}>x{garden.harvested[s.id]}</strong></div>
                        <div style={{ fontSize: 10.5, color: '#475569' }}>Giá bày Sạp: {formatVND(s.stallPrice)}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button onClick={() => setSubTab('kitchen')} style={{ ...buyBtn, background: '#ea580c' }}>🏠 Nấu</button>
                        <button onClick={() => handlePutOnStall(s)} style={{ ...buyBtn, background: '#16a34a' }}>🏪 Bày Sạp</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ background: '#fff', border: '1.5px solid #bbf7d0', borderRadius: 10, padding: 8 }}>
              <div style={{ fontWeight: 900, fontSize: 12.5, color: '#166534', marginBottom: 6 }}>
                🎒 Hạt giống & Vật tư đang có:
              </div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 6 }}>
                <span style={pillBadge}>✨ Phân bón: x{garden.fertilizer || 0}</span>
                <span style={pillBadge}>🐕 Boss Corgi: {garden.hasDog ? 'Đã có' : 'Chưa có'}</span>
                <span style={pillBadge}>🦴 Thức ăn chó: x{garden.dogFood || 0}</span>
              </div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {sortedSeeds.map((s) => (
                  <span key={s.id} style={{ ...pillBadge, background: (garden.seeds?.[s.id] || 0) > 0 ? '#dcfce7' : '#f1f5f9' }}>
                    {s.icon} {s.name}: <strong>x{garden.seeds?.[s.id] || 0}</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: NHÀ BẾP ẤM CÚNG */}
        {subTab === 'kitchen' && (
          <div>
            <div style={{ background: 'linear-gradient(180deg, #fef3c7 0%, #fed7aa 100%)', border: '2.5px solid #c2410c', borderRadius: 14, padding: 10, marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '4px solid #9a3412', paddingBottom: 5, marginBottom: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 900, color: '#7c2d12' }}>🏠 Góc Bếp Nhà Làm</span>
                <span style={{ fontSize: 14 }}>🧂 🍯 🫖 🥣</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7 }}>
                {kitchenSlots.map((slot) => {
                  const rec = KITCHEN_RECIPES.find((r) => r.id === slot.recipeId);
                  const rem = rec ? Math.max(0, Math.ceil((slot.doneAt - nowMs) / 1000)) : 0;
                  const isDone = Boolean(rec && rem <= 0);
                  return (
                    <div key={slot.id} style={{ background: !slot.unlocked ? '#e2e8f0' : isDone ? '#fef9c3' : '#fff7ed', border: activeStoveId === slot.id ? '2.5px solid #ea580c' : isDone ? '2.5px solid #eab308' : '2px solid #fdba74', borderRadius: 12, padding: 8, textAlign: 'center', minHeight: 102, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: '#9a3412' }}>Bếp #{slot.id + 1}</div>
                      {!slot.unlocked ? (
                        <>
                          <div style={{ fontSize: 22 }}>🔒</div>
                          <button onClick={() => handleUnlockStove(slot.id)} style={{ padding: '4px', borderRadius: 6, border: 'none', background: '#ea580c', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>Mở (150k)</button>
                        </>
                      ) : !rec ? (
                        <>
                          <div style={{ fontSize: 24 }}>🍳</div>
                          <button onClick={() => setActiveStoveId(slot.id)} style={{ padding: '4px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>➕ Chọn món</button>
                        </>
                      ) : isDone ? (
                        <>
                          <div className="chibi-float" style={{ fontSize: 26 }}>{rec.icon}</div>
                          <button onClick={() => handleCollectCooked(slot)} style={{ padding: '4px', borderRadius: 6, border: 'none', background: '#eab308', color: '#422006', fontSize: 10.5, fontWeight: 900, cursor: 'pointer' }}>✅ Lấy món</button>
                        </>
                      ) : (
                        <>
                          <div style={{ fontSize: 24 }}>🍲</div>
                          <div style={{ fontSize: 10, fontWeight: 900, color: '#c2410c' }}>🔥 {rem}s</div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7c2d12', marginBottom: 5 }}>
              📖 Sổ Công Thức {activeStoveId !== null ? `(Đang chọn Bếp #${activeStoveId + 1})` : '(Bấm "➕ Chọn món" trên bếp trống)'}:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 165, overflowY: 'auto' }}>
              {KITCHEN_RECIPES.map((r) => {
                const hasIng = canMakeRecipe(r, { garden, fishing: gardenState?._bucketRef ? { bucket: gardenState._bucketRef } : { bucket: [] } });
                return (
                  <div key={r.id} style={rowStyle}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12 }}>{r.icon} {r.name} ({r.cookSec}s)</div>
                      <div style={{ fontSize: 10.5, color: '#475569' }}>{r.desc}</div>
                    </div>
                    <button disabled={activeStoveId === null || !hasIng} onClick={() => handleStartCook(r)} style={{ ...buyBtn, background: hasIng && activeStoveId !== null ? '#ea580c' : '#94a3b8' }}>🔥 Nấu</button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB CHĂN NUÔI VẬT NUÔI (ĂN ĐÚNG MÓN THÍCH) */}
        {subTab === 'livestock' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
              {(livestock.pens || []).map((pen) => {
                const anim = LIVESTOCK_ANIMALS.find((a) => a.id === pen.animalId);
                const rem = anim && !pen.productReady ? Math.max(0, Math.ceil((pen.readyAt - nowMs) / 1000)) : 0;
                const ready = Boolean(anim && (pen.productReady || rem <= 0));
                const canFeedFav = anim && !ready && Number(garden.seeds?.[anim.favoriteFoodId] || 0) > 0;
                return (
                  <div key={pen.id} style={{ background: '#fffbeb', border: '2px solid #f59e0b', borderRadius: 12, padding: 8, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 112 }}>
                    <div style={{ fontSize: 10, fontWeight: 900, color: '#92400e' }}>Chuồng #{pen.id + 1}</div>
                    {!anim ? (
                      <>
                        <div style={{ fontSize: 24 }}>🐾</div>
                        <div style={{ fontSize: 10, color: '#78350f' }}>Trống — Mua thú ở Shop</div>
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: 30 }}>{anim.icon}</div>
                        <div style={{ fontSize: 10.5, fontWeight: 800, color: '#451a03' }}>{anim.name}</div>
                        <div style={{ fontSize: 9.5, color: '#92400e' }}>Thích: {anim.favoriteFoodLabel}</div>
                        {ready ? (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playWin();
                              onUpdateGame((prev) => {
                                const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
                                const lv = { ...createInitialLivestockState(), ...(g.livestock || {}) };
                                return {
                                  ...prev,
                                  garden: {
                                    ...g,
                                    livestock: {
                                      ...lv,
                                      products: { ...(lv.products || {}), [anim.productId]: Number(lv.products?.[anim.productId] || 0) + 1 },
                                      pens: lv.pens.map((p) => (p.id === pen.id ? { ...p, productReady: false, fedAt: 0, readyAt: 0 } : p)),
                                    },
                                  },
                                };
                              });
                              showToast(`🥚 Thu được +1 ${anim.productIcon} ${anim.productName} từ Chuồng #${pen.id + 1}!`, 'success');
                            }}
                            style={{ marginTop: 4, padding: '4px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontSize: 10, fontWeight: 900, cursor: 'pointer' }}
                          >
                            Thu {anim.productIcon}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canFeedFav}
                            onClick={() => {
                              sound.playTopping();
                              const now = Date.now();
                              onUpdateGame((prev) => {
                                const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
                                const lv = { ...createInitialLivestockState(), ...(g.livestock || {}) };
                                if (Number(g.seeds?.[anim.favoriteFoodId] || 0) <= 0) return prev;
                                return {
                                  ...prev,
                                  garden: {
                                    ...g,
                                    seeds: { ...g.seeds, [anim.favoriteFoodId]: Math.max(0, Number(g.seeds[anim.favoriteFoodId] || 0) - 1) },
                                    livestock: {
                                      ...lv,
                                      pens: lv.pens.map((p) => (p.id === pen.id ? { ...p, fedAt: now, readyAt: now + anim.growSec * 1000, productReady: false } : p)),
                                    },
                                  },
                                };
                              });
                              showToast(`😋 Đã cho ${anim.name} ăn đúng món thích (${anim.favoriteFoodLabel})!`, 'success');
                            }}
                            style={{ marginTop: 4, padding: '4px', borderRadius: 6, border: 'none', background: canFeedFav ? '#d97706' : '#cbd5e1', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}
                          >
                            {canFeedFav ? `Cho ăn (${rem > 0 ? `${rem}s` : 'Đói'})` : `Cần ${anim.favoriteFoodLabel}`}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={rowStyle}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#78350f' }}>
                🧺 Sản phẩm chăn nuôi: {LIVESTOCK_ANIMALS.map((a) => `${a.productIcon} ${a.productName}: x${livestock.products?.[a.productId] || 0}`).join(' · ')}
              </div>
            </div>
          </div>
        )}

        {/* TAB MÓN ĂN CHẾ BIẾN (ĂN HỒI THỂ LỰC HOẶC TẶNG HÀNG XÓM) */}
        {subTab === 'meals' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 420, overflowY: 'auto' }}>
            {Object.entries(livestock.meals || {}).map(([mKey, mObj]) => (
              <div key={mKey} style={rowStyle}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 12 }}>{mObj.icon} {mObj.name} — <strong style={{ color: '#15803d' }}>x{mObj.qty || 0}</strong></div>
                  <div style={{ fontSize: 10.5, color: '#475569' }}>Dùng ăn hồi +{mObj.staminaGain || 18}% thể lực hoặc đem tặng hàng xóm.</div>
                </div>
                <button
                  type="button"
                  disabled={Number(mObj.qty || 0) <= 0}
                  onClick={() => {
                    sound.playWin();
                    onUpdateGame((prev) => {
                      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
                      const lv = { ...createInitialLivestockState(), ...(g.livestock || {}) };
                      const curM = lv.meals?.[mKey];
                      if (!curM || Number(curM.qty || 0) <= 0) return prev;
                      return {
                        ...prev,
                        garden: {
                          ...g,
                          livestock: {
                            ...lv,
                            meals: { ...lv.meals, [mKey]: { ...curM, qty: curM.qty - 1 } },
                          },
                        },
                      };
                    });
                    showToast(`😋 Đã ăn ${mObj.icon} ${mObj.name} (+${mObj.staminaGain || 18}% thể lực)!`, 'success');
                  }}
                  style={buyBtn}
                >
                  Ăn (+{mObj.staminaGain || 18}%)
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: SHOP HẠT GIỐNG, PHÂN BÓN & CHÓ (CÓ THÔNG BÁO RÕ RÀNG KHI MUA) */}
        {subTab === 'shop' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 420, overflowY: 'auto' }}>
            <div style={rowStyle}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 12 }}>🪴 Mua Thêm Ổ Trồng <span style={{ color: '#15803d' }}>({(garden.pots || []).length}/12 ổ)</span></div>
                <div style={{ fontSize: 10.5, color: '#475569' }}>Mở rộng thêm ô đất để trồng được nhiều cây hơn.</div>
              </div>
              <button
                disabled={(garden.pots || []).length >= 12}
                onClick={() => {
                  const plotCost = 120000;
                  if (money < plotCost) {
                    sound.playFail();
                    showToast(`❌ Cần ${formatVND(plotCost)} để mua thêm 1 ổ trồng!`, 'error');
                    return;
                  }
                  sound.playWin();
                  onUpdateGame((prev) => {
                    const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
                    const curPots = Array.isArray(g.pots) ? g.pots : [];
                    if (curPots.length >= 12) return prev;
                    return {
                      ...prev,
                      money: prev.money - plotCost,
                      garden: {
                        ...g,
                        pots: [...curPots, { id: curPots.length, seedId: null, plantedAt: 0, readyAt: 0, watered: false, stolenCount: 0 }],
                      },
                    };
                  });
                  showToast('🪴 Đã mua thêm +1 ổ trồng mới (-120.000đ)!', 'success');
                }}
                style={{ ...buyBtn, background: (garden.pots || []).length >= 12 ? '#94a3b8' : '#0284c7' }}
              >
                {(garden.pots || []).length >= 12 ? 'Tối đa 12 ổ' : `+1 ổ (120.000đ)`}
              </button>
            </div>
            <div style={rowStyle}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 12 }}>✨ Phân bón siêu tốc (+{GARDEN_CONSTANTS.FERTILIZER_PACK_QTY} bao) <span style={{ color: '#15803d' }}>(Đang có: x{garden.fertilizer || 0})</span></div>
                <div style={{ fontSize: 10.5, color: '#475569' }}>Giảm hơn 50% thời gian chín của cây.</div>
              </div>
              <button
                onClick={() => {
                  if (money < GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE) {
                    sound.playFail();
                    showToast(`❌ Không đủ ${formatVND(GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE)} để mua phân bón!`, 'error');
                    return;
                  }
                  sound.playTingTing();
                  onUpdateGame((prev) => ({
                    ...prev,
                    money: prev.money - GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE,
                    garden: { ...createInitialGardenState(), ...(prev.garden || {}), fertilizer: (prev.garden?.fertilizer || 0) + GARDEN_CONSTANTS.FERTILIZER_PACK_QTY },
                  }));
                  showToast(`✅ Đã mua +${GARDEN_CONSTANTS.FERTILIZER_PACK_QTY} bao phân bón (-${formatVND(GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE)})!`, 'success');
                }}
                style={buyBtn}
              >
                {formatVND(GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE)}
              </button>
            </div>

            <div style={rowStyle}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 12 }}>🐕 Boss Corgi Giữ Vườn {garden.hasDog ? `(🦴 x${garden.dogFood || 0})` : ''}</div>
                <div style={{ fontSize: 10.5, color: '#475569' }}>Sủa bắt trộm & thu phạt hàng xóm qua chôm cây!</div>
              </div>
              {!garden.hasDog ? (
                <button
                  onClick={() => {
                    if (money < GARDEN_CONSTANTS.DOG_PRICE) {
                      sound.playFail();
                      showToast(`❌ Cần ${formatVND(GARDEN_CONSTANTS.DOG_PRICE)} để rước Boss Corgi!`, 'error');
                      return;
                    }
                    sound.playWin();
                    onUpdateGame((prev) => ({
                      ...prev,
                      money: prev.money - GARDEN_CONSTANTS.DOG_PRICE,
                      garden: { ...createInitialGardenState(), ...(prev.garden || {}), hasDog: true, dogFood: 3 },
                    }));
                    showToast(`✅ Đã rước Boss Corgi giữ vườn kèm 3 🦴 (-${formatVND(GARDEN_CONSTANTS.DOG_PRICE)})!`, 'success');
                  }}
                  style={{ ...buyBtn, background: '#ea580c' }}
                >
                  {formatVND(GARDEN_CONSTANTS.DOG_PRICE)}
                </button>
              ) : (
                <button
                  onClick={() => {
                    if (money < GARDEN_CONSTANTS.DOG_FOOD_PRICE) {
                      sound.playFail();
                      showToast(`❌ Không đủ ${formatVND(GARDEN_CONSTANTS.DOG_FOOD_PRICE)} mua thức ăn chó!`, 'error');
                      return;
                    }
                    sound.playTingTing();
                    onUpdateGame((prev) => ({
                      ...prev,
                      money: prev.money - GARDEN_CONSTANTS.DOG_FOOD_PRICE,
                      garden: { ...createInitialGardenState(), ...(prev.garden || {}), dogFood: (prev.garden?.dogFood || 0) + GARDEN_CONSTANTS.DOG_FOOD_QTY },
                    }));
                    showToast(`✅ Đã mua +${GARDEN_CONSTANTS.DOG_FOOD_QTY} 🦴 thức ăn cho Boss Corgi (-${formatVND(GARDEN_CONSTANTS.DOG_FOOD_PRICE)})!`, 'success');
                  }}
                  style={{ ...buyBtn, background: '#d97706' }}
                >
                  +5 🦴 ({formatVND(GARDEN_CONSTANTS.DOG_FOOD_PRICE)})
                </button>
              )}
            </div>

            {LIVESTOCK_ANIMALS.map((anim) => (
              <div key={anim.id} style={rowStyle}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 12 }}>
                    {anim.icon} {anim.name} <span style={{ color: '#d97706' }}>(Thích: {anim.favoriteFoodLabel})</span>
                  </div>
                  <div style={{ fontSize: 10.5, color: '#475569' }}>{anim.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (money < anim.buyPrice) {
                      sound.playFail();
                      showToast(`❌ Cần ${formatVND(anim.buyPrice)} để mua ${anim.name}!`, 'error');
                      return;
                    }
                    let placed = false;
                    onUpdateGame((prev) => {
                      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
                      const lv = { ...createInitialLivestockState(), ...(g.livestock || {}) };
                      const emptyIdx = (lv.pens || []).findIndex((p) => !p.animalId);
                      if (emptyIdx === -1) return prev;
                      placed = true;
                      const nextPens = lv.pens.map((p, idx) =>
                        idx === emptyIdx ? { ...p, animalId: anim.id, fedAt: 0, readyAt: 0, productReady: false } : p
                      );
                      return {
                        ...prev,
                        money: prev.money - anim.buyPrice,
                        garden: { ...g, livestock: { ...lv, pens: nextPens } },
                      };
                    });
                    if (!placed) {
                      sound.playFail();
                      showToast('❌ Tất cả chuồng nuôi đã có thú rồi!', 'error');
                      return;
                    }
                    sound.playWin();
                    setSubTab('livestock');
                    showToast(`🐾 Đã đón ${anim.name} vào chuồng (-${formatVND(anim.buyPrice)})!`, 'success');
                  }}
                  style={{ ...buyBtn, background: '#d97706' }}
                >
                  Nuôi ({formatVND(anim.buyPrice)})
                </button>
              </div>
            ))}

            {GARDEN_SEEDS.map((s) => {
              const totalCost = s.seedPrice * seedBuyQty;
              return (
                <div key={s.id} style={rowStyle}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 12 }}>
                      {s.icon} {s.name} ({s.growSec}s) <span style={{ color: '#15803d' }}>(Có: x{garden.seeds?.[s.id] || 0})</span>
                    </div>
                    <div style={{ fontSize: 10.5, color: '#475569' }}>{s.desc} · {formatVND(s.seedPrice)}/hạt</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => setSeedBuyQty((q) => Math.max(1, q - 1))}
                      style={{ width: 24, height: 26, borderRadius: 6, border: '1px solid #86efac', background: '#dcfce7', color: '#166534', fontWeight: 900, fontSize: 13, cursor: 'pointer', lineHeight: 1 }}
                      title="Giảm số lượng"
                    >
                      −
                    </button>
                    <span style={{ minWidth: 22, textAlign: 'center', fontWeight: 900, fontSize: 12, color: '#14532d' }}>
                      {seedBuyQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSeedBuyQty((q) => Math.min(20, q + 1))}
                      style={{ width: 24, height: 26, borderRadius: 6, border: '1px solid #86efac', background: '#dcfce7', color: '#166534', fontWeight: 900, fontSize: 13, cursor: 'pointer', lineHeight: 1 }}
                      title="Tăng số lượng"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (money < totalCost) {
                          sound.playFail();
                          showToast(`❌ Không đủ ${formatVND(totalCost)} để mua ${seedBuyQty} hạt ${s.name}!`, 'error');
                          return;
                        }
                        sound.playTingTing();
                        onUpdateGame((prev) => {
                          const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
                          return { ...prev, money: prev.money - totalCost, garden: { ...g, seeds: { ...g.seeds, [s.id]: (g.seeds?.[s.id] || 0) + seedBuyQty } } };
                        });
                        setSelectedSeedId(s.id);
                        setTool('plant');
                        showToast(`✅ Đã mua +${seedBuyQty} hạt ${s.icon} ${s.name} (-${formatVND(totalCost)})!`, 'success');
                      }}
                      style={buyBtn}
                    >
                      Mua ({formatVND(totalCost)})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 5: SẠP TRƯỚC CỬA (KHÁCH ĐI NGANG TỰ MUA + NÚT THU VỀ) */}
        {subTab === 'stall' && (
          <div>
            <div style={{ fontSize: 11.5, color: '#166534', marginBottom: 6 }}>
              🛍️ Khách đi ngang (NPC) sẽ tự động ghé mua đồ trên Sạp mỗi 15–25 giây (kể cả khi bạn đóng bảng Vườn ra bán trà sữa), hoặc hàng xóm qua thăm mua trực tiếp!
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 8 }}>
              {GARDEN_SEEDS.filter((s) => (garden.harvested?.[s.id] || 0) > 0).map((s) => (
                <button key={s.id} onClick={() => handlePutOnStall(s)} style={{ padding: '4px 8px', borderRadius: 8, border: '1px solid #86efac', background: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}>
                  + Bày {s.icon} {s.name} (x{garden.harvested[s.id]})
                </button>
              ))}
            </div>
            {(garden.stall || []).length === 0 ? (
              <div style={{ textAlign: 'center', padding: 14, fontSize: 12, color: '#64748b' }}>Sạp trước cửa đang trống!</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {(garden.stall || []).map((item) => (
                  <div key={item.uid} style={{ background: '#fff', border: '1.5px solid #86efac', borderRadius: 10, padding: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12 }}>{item.icon} {item.name}</div>
                      <div style={{ fontSize: 11, color: '#15803d', fontWeight: 800 }}>{formatVND(item.price)}</div>
                    </div>
                    <button onClick={() => handleRemoveFromStall(item.uid)} style={{ padding: '4px 7px', borderRadius: 6, border: 'none', background: '#cbd5e1', color: '#334155', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>
                      Thu về
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 860, maxHeight: '92vh', overflowY: 'auto', background: '#f0fdf4', border: '3px solid #22c55e', borderRadius: 18, padding: 20, boxShadow: '0 24px 55px rgba(0,0,0,0.35)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #86efac', background: '#dcfce7', color: '#166534', fontWeight: 700, cursor: 'pointer' };
const tabBtn = { padding: '7px 2px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' };
const rowStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #bbf7d0', borderRadius: 10, padding: '7px 9px' };
const buyBtn = { padding: '5px 9px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' };
const pillBadge = { background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: 8, padding: '3px 7px', fontSize: 11, color: '#0f172a' };
