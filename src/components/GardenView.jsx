import React, { useEffect, useState } from 'react';
import {
  GARDEN_CONSTANTS,
  GARDEN_SEEDS,
  KITCHEN_RECIPES,
  TOPPINGS,
  createInitialGardenState,
  formatVND,
} from '../data/gameConfig';
import { sound } from '../utils/sound';

// Vẽ cây 3 giai đoạn trực quan trên ô đất: 1. Mầm -> 2. Lớn chưa có trái -> 3. Có trái chín
function PlantVisual({ seed, progressPct }) {
  if (!seed) {
    return <div style={{ fontSize: 11, color: '#a16207', fontWeight: 700 }}>Đất trống</div>;
  }
  if (progressPct < 35) {
    // Giai đoạn 1: Mầm non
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
    // Giai đoạn 2: Cây lớn xum xuê nhưng chưa có trái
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
  // Giai đoạn 3: Cây có trái chín rực rỡ (rung rinh)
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
  const kitchenSlots = Array.isArray(garden.kitchenSlots) && garden.kitchenSlots.length === 3
    ? garden.kitchenSlots
    : createInitialGardenState().kitchenSlots;

  const [subTab, setSubTab] = useState('farm'); // 'farm' | 'kitchen' | 'shop' | 'stall'
  const [tool, setTool] = useState('harvest'); // 'harvest' | 'plant' | 'water' | 'fertilizer'
  const [selectedSeedId, setSelectedSeedId] = useState('cabbage');
  const [isSwiping, setIsSwiping] = useState(false);
  const [activeStoveId, setActiveStoveId] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [msg, setMsg] = useState('Chọn công cụ bên dưới rồi bấm hoặc KÉO LƯỚT qua các ô đất để gặt như lúa!');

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

    // Nếu đang ở chế độ Gặt hoặc bấm thẳng vào cây đã chín
    if (isReady && (tool === 'harvest' || tool === 'plant')) {
      const gain = Math.max(1, seed.harvestQty - (pot.stolenCount || 0));
      sound.playWin();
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
      setMsg(`🌾 Xoẹt! Gặt được +${gain} ${seed.icon} ${seed.name}!`);
      return;
    }

    if (tool === 'plant' && !seed) {
      const pick = GARDEN_SEEDS.find((s) => s.id === selectedSeedId);
      if (!pick) return;
      if ((garden.seeds?.[pick.id] || 0) <= 0) {
        sound.playFail();
        setMsg(`Hết hạt ${pick.name}! Qua tab Cửa hàng mua thêm nhé.`);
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
      setMsg(`🌱 Đã gieo ${pick.icon} ${pick.name} vào ô #${pot.id + 1}!`);
      return;
    }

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
      setMsg(`💧 Đã tưới ô #${pot.id + 1}!`);
      return;
    }

    if (tool === 'fertilizer' && seed && !isReady) {
      if ((garden.fertilizer || 0) <= 0) { sound.playFail(); setMsg('Hết phân bón rồi!'); return; }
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
      setMsg(`✨ Đã bón phân ô #${pot.id + 1}!`);
    }
  };

  // Kéo ngón tay / chuột lướt qua các ô đất để gặt/tưới/gieo hàng loạt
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

  // Nhà Bếp: bắt đầu nấu 1 công thức trên ô bếp đang chọn
  const handleStartCook = (recipe) => {
    if (activeStoveId === null) return;
    const canCook = Object.entries(recipe.ingredients).every(([sid, need]) => (garden.harvested?.[sid] || 0) >= need);
    if (!canCook) {
      sound.playFail();
      setMsg(`Thiếu nguyên liệu từ vườn để nấu ${recipe.name}!`);
      return;
    }
    sound.playTopping();
    const now = Date.now();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      const nextHarv = { ...(g.harvested || {}) };
      Object.entries(recipe.ingredients).forEach(([sid, need]) => {
        nextHarv[sid] = Math.max(0, (nextHarv[sid] || 0) - need);
      });
      const slots = (g.kitchenSlots || createInitialGardenState().kitchenSlots).map((sl) =>
        sl.id === activeStoveId ? { ...sl, recipeId: recipe.id, startedAt: now, doneAt: now + recipe.cookSec * 1000 } : sl
      );
      return { ...prev, garden: { ...g, harvested: nextHarv, kitchenSlots: slots } };
    });
    setActiveStoveId(null);
    setMsg(`🔥 Đang nấu ${recipe.icon} ${recipe.name} trên Bếp #${activeStoveId + 1} (${recipe.cookSec}s)!`);
  };

  const handleCollectCooked = (slot) => {
    const recipe = KITCHEN_RECIPES.find((r) => r.id === slot.recipeId);
    if (!recipe) return;
    sound.playWin();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      const nextSlots = (g.kitchenSlots || createInitialGardenState().kitchenSlots).map((sl) =>
        sl.id === slot.id ? { ...sl, recipeId: null, startedAt: 0, doneAt: 0 } : sl
      );
      if (recipe.outputType === 'topping') {
        return {
          ...prev,
          unlockedToppings: { ...prev.unlockedToppings, [recipe.toppingId]: true },
          stock: { ...prev.stock, [recipe.toppingId]: (prev.stock?.[recipe.toppingId] || 0) + recipe.outputQty },
          garden: { ...g, kitchenSlots: nextSlots },
        };
      }
      if (recipe.outputType === 'dog_food') {
        return {
          ...prev,
          garden: { ...g, dogFood: (g.dogFood || 0) + recipe.outputQty, kitchenSlots: nextSlots },
        };
      }
      // stall_item -> đưa thẳng lên Sạp trước cửa hoặc kho
      const stallItem = { uid: `cook_${Date.now()}`, seedId: 'cabbage', name: recipe.name, icon: recipe.icon, price: recipe.stallPrice };
      return {
        ...prev,
        garden: { ...g, stall: [...(g.stall || []), stallItem].slice(0, GARDEN_CONSTANTS.MAX_STALL_SLOTS), kitchenSlots: nextSlots },
      };
    });
    setMsg(`✅ Đã lấy ${recipe.icon} ${recipe.name} ra khỏi bếp!`);
  };

  const handleUnlockStove = (slotId) => {
    if (money < 150000) { sound.playFail(); setMsg('Cần 150.000đ để mở thêm Bếp #3!'); return; }
    sound.playWin();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      const nextSlots = (g.kitchenSlots || createInitialGardenState().kitchenSlots).map((sl) =>
        sl.id === slotId ? { ...sl, unlocked: true } : sl
      );
      return { ...prev, money: prev.money - 150000, garden: { ...g, kitchenSlots: nextSlots } };
    });
    setMsg('🔥 Đã mở khóa Bếp nấu #3!');
  };

  const handlePutOnStall = (seed) => {
    if ((garden.harvested?.[seed.id] || 0) <= 0) return;
    if ((garden.stall || []).length >= GARDEN_CONSTANTS.MAX_STALL_SLOTS) { sound.playFail(); setMsg('Sạp trước cửa đã đầy!'); return; }
    sound.playTopping();
    const item = { uid: `stall_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, seedId: seed.id, name: seed.name, icon: seed.icon, price: seed.stallPrice };
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return { ...prev, garden: { ...g, harvested: { ...g.harvested, [seed.id]: Math.max(0, (g.harvested?.[seed.id] || 0) - 1) }, stall: [...(g.stall || []), item] } };
    });
  };

  const harvestedCount = Object.values(garden.harvested || {}).reduce((s, v) => s + Number(v || 0), 0);

  return (
    <div style={overlayStyle} onPointerUp={() => setIsSwiping(false)} onTouchEnd={() => setIsSwiping(false)}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, color: '#166534' }}>🪴 Nông Trại & Nhà Bếp</h2>
            <div style={{ fontSize: 11, color: '#15803d' }}>
              {weather?.label} · Phân: <strong>x{garden.fertilizer || 0}</strong> · {garden.hasDog ? `🐕 Boss Corgi (🦴 x${garden.dogFood || 0})` : 'Chưa có chó'}
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginBottom: 9 }}>
          <button onClick={() => setSubTab('farm')} style={{ ...tabBtn, background: subTab === 'farm' ? '#16a34a' : '#dcfce7', color: subTab === 'farm' ? '#fff' : '#166534' }}>🌱 Vườn</button>
          <button onClick={() => setSubTab('kitchen')} style={{ ...tabBtn, background: subTab === 'kitchen' ? '#ea580c' : '#ffedd5', color: subTab === 'kitchen' ? '#fff' : '#9a3412' }}>🏠 Nhà Bếp</button>
          <button onClick={() => setSubTab('shop')} style={{ ...tabBtn, background: subTab === 'shop' ? '#16a34a' : '#dcfce7', color: subTab === 'shop' ? '#fff' : '#166534' }}>🛒 Hạt & Chó</button>
          <button onClick={() => setSubTab('stall')} style={{ ...tabBtn, background: subTab === 'stall' ? '#16a34a' : '#dcfce7', color: subTab === 'stall' ? '#fff' : '#166534' }}>🏪 Sạp ({(garden.stall || []).length}/6)</button>
        </div>

        {/* TAB 1: VƯỜN NÔNG TRẠI (3 GIAI ĐOẠN + KÉO GẶT NHƯ LÚA) */}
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 11, fontWeight: 800, color: '#14532d' }}>
                <span>🌾 Giữ & kéo lướt qua các ô để gặt/tưới nhanh!</span>
                {garden.hasDog && <span>🐕 Gâu!</span>}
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
                        minHeight: 88,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: 'inset 0 4px 8px rgba(0,0,0,0.28)',
                      }}
                    >
                      <PlantVisual seed={seed} progressPct={isReady ? 100 : pct} />
                      <div style={{ fontSize: 9.5, fontWeight: 900, color: isReady ? '#fef08a' : '#fef3c7', marginTop: 2 }}>
                        {!seed ? `Ô #${pot.id + 1}` : isReady ? '✨ Chín! Gặt' : `${seed.name} ${remSec}s`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Thanh công cụ nông trại */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 6 }}>
              {[
                { id: 'harvest', label: '🌾 Liềm gặt' },
                { id: 'plant', label: '🌱 Gieo hạt' },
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

            {tool === 'plant' && (
              <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 4 }}>
                {GARDEN_SEEDS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSeedId(s.id)}
                    style={{
                      padding: '4px 7px',
                      borderRadius: 8,
                      border: selectedSeedId === s.id ? '2px solid #16a34a' : '1px solid #bbf7d0',
                      background: selectedSeedId === s.id ? '#dcfce7' : '#fff',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    {s.icon} x{garden.seeds?.[s.id] || 0}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: NHÀ BẾP ẤM CÚNG (3 Ô BẾP + SỔ CÔNG THỨC) */}
        {subTab === 'kitchen' && (
          <div>
            {/* Khung căn bếp pastel */}
            <div
              style={{
                background: 'linear-gradient(180deg, #fef3c7 0%, #fed7aa 100%)',
                border: '2.5px solid #c2410c',
                borderRadius: 14,
                padding: 10,
                marginBottom: 8,
              }}
            >
              {/* Kệ gia vị trên tường */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '4px solid #9a3412', paddingBottom: 5, marginBottom: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 900, color: '#7c2d12' }}>🏠 Góc Bếp Nhà Làm</span>
                <span style={{ fontSize: 14 }}>🧂 🍯 🫖 🥣</span>
              </div>

              {/* Mặt bàn bếp gồm 3 ô bếp nấu */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                {kitchenSlots.map((slot) => {
                  const rec = KITCHEN_RECIPES.find((r) => r.id === slot.recipeId);
                  const rem = rec ? Math.max(0, Math.ceil((slot.doneAt - nowMs) / 1000)) : 0;
                  const isDone = Boolean(rec && rem <= 0);

                  return (
                    <div
                      key={slot.id}
                      style={{
                        background: !slot.unlocked ? '#e2e8f0' : isDone ? '#fef9c3' : '#fff7ed',
                        border: activeStoveId === slot.id ? '2.5px solid #ea580c' : isDone ? '2.5px solid #eab308' : '2px solid #fdba74',
                        borderRadius: 12,
                        padding: 8,
                        textAlign: 'center',
                        minHeight: 106,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ fontSize: 10, fontWeight: 800, color: '#9a3412' }}>Bếp #{slot.id + 1}</div>
                      {!slot.unlocked ? (
                        <>
                          <div style={{ fontSize: 22 }}>🔒</div>
                          <button onClick={() => handleUnlockStove(slot.id)} style={{ padding: '4px', borderRadius: 6, border: 'none', background: '#ea580c', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>
                            Mở (150k)
                          </button>
                        </>
                      ) : !rec ? (
                        <>
                          <div style={{ fontSize: 24 }}>🍳</div>
                          <button onClick={() => setActiveStoveId(slot.id)} style={{ padding: '4px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>
                            ➕ Chọn món
                          </button>
                        </>
                      ) : isDone ? (
                        <>
                          <div className="chibi-float" style={{ fontSize: 26 }}>{rec.icon}</div>
                          <button onClick={() => handleCollectCooked(slot)} style={{ padding: '4px', borderRadius: 6, border: 'none', background: '#eab308', color: '#422006', fontSize: 10.5, fontWeight: 900, cursor: 'pointer' }}>
                            ✅ Lấy món
                          </button>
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

            {/* Sổ công thức nấu ăn */}
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7c2d12', marginBottom: 5 }}>
              📖 Sổ Công Thức {activeStoveId !== null ? `(Đang chọn Bếp #${activeStoveId + 1})` : '(Bấm "➕ Chọn món" trên bếp trống)'}:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 165, overflowY: 'auto' }}>
              {KITCHEN_RECIPES.map((r) => {
                const hasIng = Object.entries(r.ingredients).every(([sid, need]) => (garden.harvested?.[sid] || 0) >= need);
                return (
                  <div key={r.id} style={rowStyle}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12 }}>{r.icon} {r.name} ({r.cookSec}s)</div>
                      <div style={{ fontSize: 10.5, color: '#475569' }}>{r.desc}</div>
                    </div>
                    <button
                      disabled={activeStoveId === null || !hasIng}
                      onClick={() => handleStartCook(r)}
                      style={{ ...buyBtn, background: hasIng && activeStoveId !== null ? '#ea580c' : '#94a3b8' }}
                    >
                      🔥 Nấu
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: MUA HẠT GIỐNG, PHÂN BÓN & CHÓ */}
        {subTab === 'shop' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 290, overflowY: 'auto' }}>
            <div style={rowStyle}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 12 }}>✨ Phân bón siêu tốc (+{GARDEN_CONSTANTS.FERTILIZER_PACK_QTY} bao)</div>
                <div style={{ fontSize: 10.5, color: '#475569' }}>Giảm hơn 50% thời gian chín của cây.</div>
              </div>
              <button
                onClick={() => {
                  if (money < GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE) { sound.playFail(); return; }
                  sound.playTingTing();
                  onUpdateGame((prev) => ({ ...prev, money: prev.money - GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE, garden: { ...createInitialGardenState(), ...(prev.garden || {}), fertilizer: (prev.garden?.fertilizer || 0) + GARDEN_CONSTANTS.FERTILIZER_PACK_QTY } }));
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
                    if (money < GARDEN_CONSTANTS.DOG_PRICE) { sound.playFail(); return; }
                    sound.playWin();
                    onUpdateGame((prev) => ({ ...prev, money: prev.money - GARDEN_CONSTANTS.DOG_PRICE, garden: { ...createInitialGardenState(), ...(prev.garden || {}), hasDog: true, dogFood: 3 } }));
                  }}
                  style={{ ...buyBtn, background: '#ea580c' }}
                >
                  {formatVND(GARDEN_CONSTANTS.DOG_PRICE)}
                </button>
              ) : (
                <button
                  onClick={() => {
                    if (money < GARDEN_CONSTANTS.DOG_FOOD_PRICE) { sound.playFail(); return; }
                    sound.playTingTing();
                    onUpdateGame((prev) => ({ ...prev, money: prev.money - GARDEN_CONSTANTS.DOG_FOOD_PRICE, garden: { ...createInitialGardenState(), ...(prev.garden || {}), dogFood: (prev.garden?.dogFood || 0) + GARDEN_CONSTANTS.DOG_FOOD_QTY } }));
                  }}
                  style={{ ...buyBtn, background: '#d97706' }}
                >
                  +5 🦴 ({formatVND(GARDEN_CONSTANTS.DOG_FOOD_PRICE)})
                </button>
              )}
            </div>

            {GARDEN_SEEDS.map((s) => (
              <div key={s.id} style={rowStyle}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 12 }}>{s.icon} {s.name} ({s.growSec}s)</div>
                  <div style={{ fontSize: 10.5, color: '#475569' }}>{s.desc}</div>
                </div>
                <button
                  onClick={() => {
                    if (money < s.seedPrice) { sound.playFail(); return; }
                    sound.playTingTing();
                    onUpdateGame((prev) => {
                      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
                      return { ...prev, money: prev.money - s.seedPrice, garden: { ...g, seeds: { ...g.seeds, [s.id]: (g.seeds?.[s.id] || 0) + 2 } } };
                    });
                    setSelectedSeedId(s.id);
                    setTool('plant');
                  }}
                  style={buyBtn}
                >
                  +2 hạt ({formatVND(s.seedPrice)})
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: SẠP TRƯỚC CỬA */}
        {subTab === 'stall' && (
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#166534', marginBottom: 5 }}>
              Kho nông sản ({harvestedCount}) — bấm bày ra Sạp trước cửa:
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 8 }}>
              {GARDEN_SEEDS.filter((s) => (garden.harvested?.[s.id] || 0) > 0).map((s) => (
                <button key={s.id} onClick={() => handlePutOnStall(s)} style={{ padding: '4px 8px', borderRadius: 8, border: '1px solid #86efac', background: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}>
                  + Bày {s.icon} {s.name} (x{garden.harvested[s.id]})
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {(garden.stall || []).map((item) => (
                <div key={item.uid} style={{ background: '#fff', border: '1.5px solid #86efac', borderRadius: 10, padding: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 12 }}>{item.icon} {item.name}</div>
                    <div style={{ fontSize: 11, color: '#15803d', fontWeight: 800 }}>{formatVND(item.price)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: 8, padding: '7px 10px', borderRadius: 8, background: '#dcfce7', border: '1px solid #86efac', fontSize: 11.5, fontWeight: 700, color: '#166534' }}>
          📢 {msg}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', background: '#f0fdf4', border: '3px solid #22c55e', borderRadius: 16, padding: 13, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #86efac', background: '#dcfce7', color: '#166534', fontWeight: 700, cursor: 'pointer' };
const tabBtn = { padding: '7px 3px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 11, cursor: 'pointer' };
const rowStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #bbf7d0', borderRadius: 10, padding: '7px 9px' };
const buyBtn = { padding: '5px 9px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' };
