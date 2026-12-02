import React, { useState } from 'react';
import { FLAVORS, TOPPINGS, TOPPING_GROUPS, UPGRADES, formatVND } from '../data/gameConfig';
import { sound } from '../utils/sound';

export default function ShopModal({ state, isAdmin = false, onOpenAdmin, onBuyIce, onBuyTopping, onBuyFlavor, onBuyUpgrade, onClose }) {
  const [tab, setTab] = useState('toppings');
  const [groupFilter, setGroupFilter] = useState('all');

  const filteredToppings = groupFilter === 'all' ? TOPPINGS : TOPPINGS.filter((t) => t.group === groupFilter);
  const icePackPrice = 20000;
  const icePackQty = 15;

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>Chợ Nguyên Liệu & Mở Món</h2>
            <div style={{ fontSize: 12.5, color: '#9a3412', marginTop: 2 }}>
              Ngày {state.day} · Quỹ: <strong style={{ color: '#15803d', fontSize: 15 }}>{formatVND(state.money)}</strong> · Đá: <strong>{state.iceStock ?? 0}</strong>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                style={{ ...closeBtn, background: '#fed7aa', borderColor: '#ea580c', color: '#7c2d12' }}
              >
                🛠️ Quản lý
              </button>
            )}
            <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <button onClick={() => setTab('toppings')} style={{ ...tabBtn, background: tab === 'toppings' ? '#ea580c' : '#ffedd5', color: tab === 'toppings' ? '#fff' : '#7c2d12' }}>
            🧋 Topping & Đá
          </button>
          <button onClick={() => setTab('drinks')} style={{ ...tabBtn, background: tab === 'drinks' ? '#ea580c' : '#ffedd5', color: tab === 'drinks' ? '#fff' : '#7c2d12' }}>
            🍵 Món Nước
          </button>
          <button onClick={() => setTab('upgrades')} style={{ ...tabBtn, background: tab === 'upgrades' ? '#ea580c' : '#ffedd5', color: tab === 'upgrades' ? '#fff' : '#7c2d12' }}>
            ⚡ Nâng Cấp
          </button>
        </div>

        {tab === 'toppings' && (
          <>
            {/* Khối nhập đá viên */}
            <div
              style={{
                background: '#f0f9ff',
                border: '2px solid #7dd3fc',
                borderRadius: 12,
                padding: '9px 12px',
                marginBottom: 10,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: 13, color: '#0369a1' }}>🧊 Đá viên sạch (+{icePackQty} lần múc)</div>
                <div style={{ fontSize: 11.5, color: '#0c4a6e' }}>
                  Kho đá hiện có: <strong style={{ color: (state.iceStock ?? 0) <= 3 ? '#dc2626' : '#0369a1' }}>{state.iceStock ?? 0}</strong>
                </div>
              </div>
              <button
                disabled={state.money < icePackPrice}
                onClick={() => { sound.playIce(); onBuyIce(icePackPrice, icePackQty); }}
                style={{ padding: '7px 11px', borderRadius: 8, border: 'none', background: state.money >= icePackPrice ? '#0284c7' : '#cbd5e1', color: '#fff', fontWeight: 800, fontSize: 12, cursor: state.money >= icePackPrice ? 'pointer' : 'not-allowed', whiteSpace: 'nowrap' }}
              >
                Nhập {formatVND(icePackPrice)}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 10 }}>
              <button onClick={() => setGroupFilter('all')} style={{ padding: '4px 8px', borderRadius: 7, border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer', background: groupFilter === 'all' ? '#9a3412' : '#fed7aa', color: groupFilter === 'all' ? '#fff' : '#7c2d12' }}>
                Tất cả
              </button>
              {TOPPING_GROUPS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGroupFilter(g.id)}
                  style={{ padding: '4px 8px', borderRadius: 7, border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer', background: groupFilter === g.id ? '#9a3412' : '#fed7aa', color: groupFilter === g.id ? '#fff' : '#7c2d12' }}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {filteredToppings.map((t) => {
                const qty = state.stock[t.id] || 0;
                const isDayLocked = state.day < t.unlockDay;
                const canAfford = state.money >= t.packPrice && !isDayLocked;

                return (
                  <div
                    key={t.id}
                    style={{
                      background: isDayLocked ? '#f1f5f9' : '#ffffff',
                      border: isDayLocked ? '2px dashed #cbd5e1' : '2px solid #fed7aa',
                      borderRadius: 12,
                      padding: '10px 8px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      gap: 3,
                    }}
                  >
                    <div style={{ fontSize: 30, lineHeight: 1.1 }}>{isDayLocked ? '🔒' : t.icon}</div>
                    <div style={{ fontWeight: 800, fontSize: 12.5 }}>{t.name}</div>
                    {isDayLocked ? (
                      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700 }}>Mở từ Ngày {t.unlockDay}</div>
                    ) : (
                      <div style={{ fontSize: 11, color: '#78350f' }}>
                        Kho: <strong style={{ color: qty <= 2 ? '#dc2626' : '#15803d' }}>{qty}</strong> · +{t.packQty}/gói
                      </div>
                    )}
                    <button
                      disabled={!canAfford}
                      onClick={() => { sound.playTingTing(); onBuyTopping(t); }}
                      style={{ marginTop: 4, width: '100%', padding: '7px', borderRadius: 8, border: 'none', background: isDayLocked ? '#94a3b8' : canAfford ? '#16a34a' : '#cbd5e1', color: '#fff', fontWeight: 700, fontSize: 12, cursor: canAfford ? 'pointer' : 'not-allowed' }}
                    >
                      {isDayLocked ? `Chờ Ngày ${t.unlockDay}` : `Nhập ${formatVND(t.packPrice)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'drinks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {Object.values(FLAVORS).map((f) => {
              const owned = Boolean(state.unlockedFlavors[f.id]);
              const isDayLocked = state.day < f.unlockDay;
              const canAfford = !owned && !isDayLocked && state.money >= f.unlockPrice;
              return (
                <div key={f.id} style={itemCard}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 26, height: 26, borderRadius: 99, background: f.color, border: '2px solid #431407' }} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13.5 }}>{f.name}</div>
                      <div style={{ fontSize: 11.5, color: '#78350f' }}>
                        {isDayLocked ? `Mở bán từ Ngày ${f.unlockDay}` : `Tip thêm: +${formatVND(f.bonusTip)}`}
                      </div>
                    </div>
                  </div>
                  <button
                    disabled={!canAfford}
                    onClick={() => { sound.playWin(); onBuyFlavor(f); }}
                    style={{ padding: '8px 11px', borderRadius: 8, border: 'none', background: owned || isDayLocked ? '#94a3b8' : canAfford ? '#2563eb' : '#cbd5e1', color: '#fff', fontWeight: 700, fontSize: 12, cursor: canAfford ? 'pointer' : 'not-allowed', whiteSpace: 'nowrap' }}
                  >
                    {owned ? 'Đã mở' : isDayLocked ? `Ngày ${f.unlockDay}` : `Mở ${formatVND(f.unlockPrice)}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'upgrades' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {UPGRADES.map((u) => {
              const owned = u.type === 'sign' ? state.hasSign : Boolean(state.upgrades[u.id]);
              const canAfford = state.money >= u.price && !owned;
              return (
                <div key={u.id} style={itemCard}>
                  <div style={{ paddingRight: 10 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{u.name}</div>
                    <div style={{ fontSize: 11.5, color: '#78350f', marginTop: 2 }}>{u.desc}</div>
                  </div>
                  <button
                    disabled={!canAfford}
                    onClick={() => { sound.playWin(); onBuyUpgrade(u); }}
                    style={{ padding: '8px 11px', borderRadius: 8, border: 'none', background: owned ? '#94a3b8' : canAfford ? '#2563eb' : '#cbd5e1', color: '#fff', fontWeight: 700, fontSize: 12, cursor: canAfford ? 'pointer' : 'not-allowed', whiteSpace: 'nowrap' }}
                  >
                    {owned ? 'Đã có' : `Mua ${formatVND(u.price)}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 50 };
const modalStyle = { width: '100%', maxWidth: 520, maxHeight: '88vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 15, boxShadow: '0 20px 45px rgba(0,0,0,0.28)' };
const closeBtn = { padding: '6px 12px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
const tabBtn = { flex: 1, padding: '9px 6px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 13, cursor: 'pointer' };
const itemCard = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', border: '1px solid #fed7aa', borderRadius: 12, padding: '10px 12px' };
