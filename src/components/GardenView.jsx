import React, { useEffect, useState } from 'react';
import {
  GARDEN_CONSTANTS,
  GARDEN_SEEDS,
  TOPPINGS,
  createInitialGardenState,
  formatVND,
} from '../data/gameConfig';
import { sound } from '../utils/sound';

export default function GardenView({ money, weather, gardenState, onUpdateGame, onClose }) {
  const garden = { ...createInitialGardenState(), ...(gardenState || {}) };
  const [subTab, setSubTab] = useState('pots'); // 'pots' | 'shop' | 'kitchen' | 'stall'
  const [selectedSeedId, setSelectedSeedId] = useState('cabbage');
  const [nowMs, setNowMs] = useState(Date.now());
  const [msg, setMsg] = useState('Trồng rau bày sạp trước cửa hoặc trồng nguyên liệu tự nấu topping miễn phí!');

  useEffect(() => {
    const iv = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  // Trời mưa tự động tưới tất cả chậu đang trồng
  useEffect(() => {
    if (!weather?.autoWater) return;
    const hasUnwatered = (garden.pots || []).some((p) => p.seedId && !p.watered);
    if (!hasUnwatered) return;
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        garden: {
          ...g,
          pots: g.pots.map((p) => (p.seedId && !p.watered ? { ...p, watered: true } : p)),
        },
      };
    });
  }, [garden.pots, onUpdateGame, weather?.autoWater]);

  // Khách đi ngang (NPC) thỉnh thoảng ghé mua đồ trên Sạp trước cửa
  useEffect(() => {
    if ((garden.stall || []).length === 0) return;
    const t = setTimeout(() => {
      if (Math.random() < 0.45) {
        const picked = garden.stall[0];
        if (!picked) return;
        sound.playTingTing();
        onUpdateGame((prev) => {
          const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
          return {
            ...prev,
            money: prev.money + picked.price,
            garden: {
              ...g,
              stall: (g.stall || []).filter((x) => x.uid !== picked.uid),
            },
          };
        });
        setMsg(`🛍️ Khách đi ngang vừa ghé Sạp trước cửa mua ${picked.icon} ${picked.name} (+${formatVND(picked.price)})!`);
      }
    }, 9000);
    return () => clearTimeout(t);
  }, [garden.stall, onUpdateGame]);

  const handlePlant = (potId) => {
    const seed = GARDEN_SEEDS.find((s) => s.id === selectedSeedId);
    if (!seed) return;
    const qty = garden.seeds?.[seed.id] || 0;
    if (qty <= 0) {
      sound.playFail();
      setMsg(`Hết hạt giống ${seed.name}! Qua tab "🛒 Hạt & Phân" mua thêm nhé.`);
      setSubTab('shop');
      return;
    }
    sound.playTopping();
    const now = Date.now();
    const growMs = seed.growSec * 1000;
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        garden: {
          ...g,
          seeds: { ...g.seeds, [seed.id]: Math.max(0, (g.seeds?.[seed.id] || 0) - 1) },
          pots: g.pots.map((p) =>
            p.id === potId
              ? { ...p, seedId: seed.id, plantedAt: now, readyAt: now + growMs, watered: Boolean(weather?.autoWater), stolenCount: 0 }
              : p
          ),
        },
      };
    });
    setMsg(`🌱 Đã gieo ${seed.icon} ${seed.name} vào Chậu #${potId + 1} (chín sau ${seed.growSec}s)!`);
  };

  const handleWater = (potId) => {
    sound.playIce();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        garden: {
          ...g,
          pots: g.pots.map((p) => {
            if (p.id !== potId || !p.seedId || p.watered) return p;
            const rem = Math.max(0, p.readyAt - Date.now());
            return { ...p, watered: true, readyAt: Date.now() + Math.round(rem * 0.85) };
          }),
        },
      };
    });
    setMsg(`💧 Đã tưới nước Chậu #${potId + 1} (giảm 15% thời gian chờ)!`);
  };

  const handleFertilize = (potId) => {
    if ((garden.fertilizer || 0) <= 0) {
      sound.playFail();
      setMsg('Hết phân bón! Mua thêm ở tab "🛒 Hạt & Phân" nhé.');
      setSubTab('shop');
      return;
    }
    sound.playWin();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        garden: {
          ...g,
          fertilizer: Math.max(0, (g.fertilizer || 0) - 1),
          pots: g.pots.map((p) => {
            if (p.id !== potId || !p.seedId) return p;
            const rem = Math.max(0, p.readyAt - Date.now());
            return { ...p, readyAt: Date.now() + Math.round(rem * 0.45) };
          }),
        },
      };
    });
    setMsg(`✨ Đã bón phân cho Chậu #${potId + 1} — cây lớn vọt giảm hơn nửa thời gian!`);
  };

  const handleHarvest = (pot) => {
    const seed = GARDEN_SEEDS.find((s) => s.id === pot.seedId);
    if (!seed) return;
    const gain = Math.max(1, seed.harvestQty - (pot.stolenCount || 0));
    sound.playWin();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        garden: {
          ...g,
          harvested: { ...g.harvested, [seed.id]: (g.harvested?.[seed.id] || 0) + gain },
          pots: g.pots.map((p) =>
            p.id === pot.id ? { ...p, seedId: null, plantedAt: 0, readyAt: 0, watered: false, stolenCount: 0 } : p
          ),
        },
      };
    });
    setMsg(`🧺 Thu hoạch được +${gain} ${seed.icon} ${seed.name}! Bạn có thể bày Sạp trước cửa hoặc nấu Topping.`);
  };

  const handleBuySeed = (seed) => {
    if (money < seed.seedPrice) {
      sound.playFail();
      setMsg(`Không đủ ${formatVND(seed.seedPrice)} để mua hạt ${seed.name}!`);
      return;
    }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        money: prev.money - seed.seedPrice,
        garden: { ...g, seeds: { ...g.seeds, [seed.id]: (g.seeds?.[seed.id] || 0) + 2 } },
      };
    });
    setSelectedSeedId(seed.id);
    setMsg(`Đã mua +2 hạt ${seed.icon} ${seed.name} (-${formatVND(seed.seedPrice)})!`);
  };

  const handleBuyFertilizer = () => {
    if (money < GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE) {
      sound.playFail();
      setMsg(`Không đủ ${formatVND(GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE)} để mua phân bón!`);
      return;
    }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        money: prev.money - GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE,
        garden: { ...g, fertilizer: (g.fertilizer || 0) + GARDEN_CONSTANTS.FERTILIZER_PACK_QTY },
      };
    });
    setMsg(`Đã mua +${GARDEN_CONSTANTS.FERTILIZER_PACK_QTY} bao phân bón!`);
  };

  const handleBuyDog = () => {
    if (garden.hasDog) return;
    if (money < GARDEN_CONSTANTS.DOG_PRICE) {
      sound.playFail();
      setMsg(`Cần ${formatVND(GARDEN_CONSTANTS.DOG_PRICE)} để rước Boss Corgi giữ vườn!`);
      return;
    }
    sound.playWin();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        money: prev.money - GARDEN_CONSTANTS.DOG_PRICE,
        garden: { ...g, hasDog: true, dogFood: (g.dogFood || 0) + 3 },
      };
    });
    setMsg('🐕 Đã rước Boss Corgi giữ vườn (kèm 3 phần thức ăn)! Hàng xóm qua chôm coi chừng bị sủa!');
  };

  const handleBuyDogFood = () => {
    if (money < GARDEN_CONSTANTS.DOG_FOOD_PRICE) {
      sound.playFail();
      setMsg(`Không đủ ${formatVND(GARDEN_CONSTANTS.DOG_FOOD_PRICE)} mua thức ăn cho Boss!`);
      return;
    }
    sound.playTingTing();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        money: prev.money - GARDEN_CONSTANTS.DOG_FOOD_PRICE,
        garden: { ...g, dogFood: (g.dogFood || 0) + GARDEN_CONSTANTS.DOG_FOOD_QTY },
      };
    });
    setMsg(`🦴 Đã mua +${GARDEN_CONSTANTS.DOG_FOOD_QTY} phần thức ăn cho Boss Corgi!`);
  };

  // Nấu nguyên liệu trồng được thành Topping miễn phí cho quán trà sữa
  const handleCookTopping = (seed) => {
    const have = garden.harvested?.[seed.id] || 0;
    if (have <= 0 || !seed.cookToppingId) return;
    const tObj = TOPPINGS.find((x) => x.id === seed.cookToppingId);
    const yieldQty = seed.cookYield || 4;
    sound.playWin();
    onUpdateGame((prev) => {
      const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
      return {
        ...prev,
        unlockedToppings: { ...prev.unlockedToppings, [seed.cookToppingId]: true },
        stock: { ...prev.stock, [seed.cookToppingId]: (prev.stock?.[seed.cookToppingId] || 0) + yieldQty },
        garden: {
          ...g,
          harvested: { ...g.harvested, [seed.id]: Math.max(0, (g.harvested?.[seed.id] || 0) - 1) },
        },
      };
    });
    setMsg(`🍳 Đã nấu 1 ${seed.icon} ${seed.name} thành +${yieldQty} ${tObj?.icon || ''} ${tObj?.name || 'Topping'} bỏ thẳng vào kho quán (0đ)!`);
  };

  // Bày nông sản lên Sạp trước cửa (ai mua thì mua, không mua thì thôi)
  const handlePutOnStall = (seed) => {
    const have = garden.harvested?.[seed.id] || 0;
    if (have <= 0) return;
    if ((garden.stall || []).length >= GARDEN_CONSTANTS.MAX_STALL_SLOTS) {
      sound.playFail();
      setMsg(`Sạp trước cửa đã đầy (${GARDEN_CONSTANTS.MAX_STALL_SLOTS} ô)!`);
      return;
    }
    sound.playTopping();
    const item = {
      uid: `stall_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      seedId: seed.id,
      name: seed.name,
      icon: seed.icon,
      price: seed.stallPrice,
    };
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
    setMsg(`🏪 Đã bày ${seed.icon} ${seed.name} (${formatVND(seed.stallPrice)}) ra Sạp trước cửa!`);
  };

  const handleRemoveFromStall = (uid) => {
    const target = (garden.stall || []).find((x) => x.uid === uid);
    if (!target) return;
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
  };

  const harvestedCount = Object.values(garden.harvested || {}).reduce((s, v) => s + Number(v || 0), 0);

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#166534' }}>🪴 Vườn Rau & Sạp Trước Cửa</h2>
            <div style={{ fontSize: 11.5, color: '#15803d', marginTop: 2 }}>
              {weather?.label} · Phân bón: <strong>x{garden.fertilizer || 0}</strong> · {garden.hasDog ? `🐕 Boss Corgi (🦴 x${garden.dogFood || 0})` : 'Chưa có chó giữ vườn'}
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginBottom: 10 }}>
          <button onClick={() => setSubTab('pots')} style={{ ...tabBtn, background: subTab === 'pots' ? '#16a34a' : '#dcfce7', color: subTab === 'pots' ? '#fff' : '#166534' }}>
            🌱 Vườn (6)
          </button>
          <button onClick={() => setSubTab('shop')} style={{ ...tabBtn, background: subTab === 'shop' ? '#16a34a' : '#dcfce7', color: subTab === 'shop' ? '#fff' : '#166534' }}>
            🛒 Hạt & Phân
          </button>
          <button onClick={() => setSubTab('kitchen')} style={{ ...tabBtn, background: subTab === 'kitchen' ? '#16a34a' : '#dcfce7', color: subTab === 'kitchen' ? '#fff' : '#166534' }}>
            🍳 Kho ({harvestedCount})
          </button>
          <button onClick={() => setSubTab('stall')} style={{ ...tabBtn, background: subTab === 'stall' ? '#16a34a' : '#dcfce7', color: subTab === 'stall' ? '#fff' : '#166534' }}>
            🏪 Sạp ({(garden.stall || []).length}/6)
          </button>
        </div>

        {subTab === 'pots' && (
          <div>
            <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 6, marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#166534', alignSelf: 'center', flexShrink: 0 }}>Hạt đang chọn:</span>
              {GARDEN_SEEDS.map((s) => {
                const qty = garden.seeds?.[s.id] || 0;
                return (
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
                    {s.icon} x{qty}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
              {(garden.pots || []).map((pot) => {
                const seed = GARDEN_SEEDS.find((s) => s.id === pot.seedId);
                const remSec = seed ? Math.max(0, Math.ceil((pot.readyAt - nowMs) / 1000)) : 0;
                const isReady = Boolean(seed && remSec <= 0);

                return (
                  <div
                    key={pot.id}
                    style={{
                      background: isReady ? '#fef9c3' : '#ffffff',
                      border: isReady ? '2px solid #eab308' : '1.5px solid #86efac',
                      borderRadius: 12,
                      padding: 8,
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      minHeight: 118,
                    }}
                  >
                    <div style={{ fontSize: 10, fontWeight: 800, color: '#15803d' }}>Chậu #{pot.id + 1}</div>
                    {!seed ? (
                      <>
                        <div style={{ fontSize: 26 }}>🪴</div>
                        <button
                          type="button"
                          onClick={() => handlePlant(pot.id)}
                          style={{ padding: '5px', borderRadius: 7, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                        >
                          🌱 Gieo hạt
                        </button>
                      </>
                    ) : isReady ? (
                      <>
                        <div style={{ fontSize: 28 }}>{seed.icon}</div>
                        <div style={{ fontSize: 10.5, fontWeight: 900, color: '#854d0e' }}>Chín rồi!</div>
                        <button
                          type="button"
                          onClick={() => handleHarvest(pot)}
                          style={{ padding: '5px', borderRadius: 7, border: 'none', background: '#eab308', color: '#422006', fontWeight: 900, fontSize: 11, cursor: 'pointer' }}
                        >
                          🧺 Thu hoạch
                        </button>
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: 24 }}>🌿</div>
                        <div style={{ fontSize: 10.5, fontWeight: 800, color: '#166534' }}>
                          {seed.name} · {remSec}s
                        </div>
                        <div style={{ display: 'flex', gap: 3, marginTop: 4 }}>
                          {!pot.watered && (
                            <button
                              type="button"
                              onClick={() => handleWater(pot.id)}
                              style={{ flex: 1, padding: '4px 2px', borderRadius: 6, border: 'none', background: '#0284c7', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}
                            >
                              💧 Tưới
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleFertilize(pot.id)}
                            style={{ flex: 1, padding: '4px 2px', borderRadius: 6, border: 'none', background: '#9333ea', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}
                          >
                            ✨ Phân
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {subTab === 'shop' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 300, overflowY: 'auto' }}>
            <div style={rowStyle}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 12.5 }}>✨ Phân bón siêu tốc (+{GARDEN_CONSTANTS.FERTILIZER_PACK_QTY} bao)</div>
                <div style={{ fontSize: 11, color: '#475569' }}>Giảm hơn 50% thời gian chín của cây.</div>
              </div>
              <button onClick={handleBuyFertilizer} style={buyBtn}>{formatVND(GARDEN_CONSTANTS.FERTILIZER_PACK_PRICE)}</button>
            </div>

            <div style={rowStyle}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 12.5 }}>🐕 Boss Corgi Giữ Vườn {garden.hasDog ? `(Đang nuôi · 🦴 x${garden.dogFood || 0})` : ''}</div>
                <div style={{ fontSize: 11, color: '#475569' }}>Sủa bắt trộm & phạt tiền hàng xóm lẻn qua chôm cây!</div>
              </div>
              {!garden.hasDog ? (
                <button onClick={handleBuyDog} style={{ ...buyBtn, background: '#ea580c' }}>Mua {formatVND(GARDEN_CONSTANTS.DOG_PRICE)}</button>
              ) : (
                <button onClick={handleBuyDogFood} style={{ ...buyBtn, background: '#d97706' }}>+5 🦴 ({formatVND(GARDEN_CONSTANTS.DOG_FOOD_PRICE)})</button>
              )}
            </div>

            {GARDEN_SEEDS.map((s) => (
              <div key={s.id} style={rowStyle}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 12.5 }}>
                    {s.icon} {s.name} <span style={{ fontSize: 10.5, color: s.cookToppingId ? '#9333ea' : '#15803d' }}>({s.cookToppingId ? 'Nấu Topping' : 'Bán Sạp'})</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#475569' }}>{s.desc} · {s.growSec}s</div>
                </div>
                <button onClick={() => handleBuySeed(s)} style={buyBtn}>+2 hạt ({formatVND(s.seedPrice)})</button>
              </div>
            ))}
          </div>
        )}

        {subTab === 'kitchen' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 290, overflowY: 'auto' }}>
            {harvestedCount === 0 ? (
              <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#64748b' }}>Chưa có nông sản thu hoạch nào!</div>
            ) : (
              GARDEN_SEEDS.filter((s) => (garden.harvested?.[s.id] || 0) > 0).map((s) => {
                const qty = garden.harvested[s.id];
                return (
                  <div key={s.id} style={rowStyle}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12.5 }}>{s.icon} {s.name} (x{qty})</div>
                      <div style={{ fontSize: 11, color: '#475569' }}>Giá bày sạp: {formatVND(s.stallPrice)}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {s.cookToppingId && (
                        <button onClick={() => handleCookTopping(s)} style={{ ...buyBtn, background: '#9333ea' }}>
                          🍳 Nấu Topping
                        </button>
                      )}
                      <button onClick={() => handlePutOnStall(s)} style={{ ...buyBtn, background: '#ea580c' }}>
                        🏪 Bày Sạp
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {subTab === 'stall' && (
          <div>
            <div style={{ fontSize: 11.5, color: '#166534', marginBottom: 8 }}>
              Đồ bày ở Sạp trước cửa sẽ để yên đó — khách đi ngang hoặc hàng xóm ghé thăm thấy thích thì mua!
            </div>
            {(garden.stall || []).length === 0 ? (
              <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#64748b' }}>Sạp trước cửa đang trống!</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {(garden.stall || []).map((item) => (
                  <div key={item.uid} style={{ background: '#fff', border: '1.5px solid #86efac', borderRadius: 10, padding: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12 }}>{item.icon} {item.name}</div>
                      <div style={{ fontSize: 11, color: '#15803d', fontWeight: 800 }}>{formatVND(item.price)}</div>
                    </div>
                    <button onClick={() => handleRemoveFromStall(item.uid)} style={{ padding: '4px 7px', borderRadius: 6, border: 'none', background: '#cbd5e1', color: '#334155', fontSize: 10.5, fontWeight: 800, cursor: 'pointer' }}>
                      Thu về
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: 10, padding: '7px 10px', borderRadius: 8, background: '#dcfce7', border: '1px solid #86efac', fontSize: 11.5, fontWeight: 700, color: '#166534' }}>
          📢 {msg}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', background: '#f0fdf4', border: '3px solid #22c55e', borderRadius: 16, padding: 14, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #86efac', background: '#dcfce7', color: '#166534', fontWeight: 700, cursor: 'pointer' };
const tabBtn = { padding: '7px 3px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 11, cursor: 'pointer' };
const rowStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #bbf7d0', borderRadius: 10, padding: '8px 10px' };
const buyBtn = { padding: '6px 9px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' };
