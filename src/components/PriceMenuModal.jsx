import React, { useState } from 'react';
import { FLAVORS, GAME_CONSTANTS, TOPPINGS, formatVND } from '../data/gameConfig';

export default function PriceMenuModal({ state, onChangeFlavorPrice, onChangeToppingPrice, onClose }) {
  const [tab, setTab] = useState('drinks'); // 'drinks' | 'toppings'

  const unlockedDrinks = Object.values(FLAVORS).filter((f) => state.unlockedFlavors[f.id]);
  const unlockedToppings = TOPPINGS.filter((t) => state.unlockedToppings[t.id]);

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>🏷️ Bảng Giá Menu Quán</h2>
            <div style={{ fontSize: 12, color: '#9a3412', marginTop: 2 }}>
              Tự chỉnh giá bán riêng cho từng món nước và từng loại topping.
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Xong ✓</button>
        </div>

        {/* 2 Tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <button
            onClick={() => setTab('drinks')}
            style={{
              ...tabBtn,
              background: tab === 'drinks' ? '#ea580c' : '#ffedd5',
              color: tab === 'drinks' ? '#fff' : '#7c2d12',
            }}
          >
            🍵 Món Nước ({unlockedDrinks.length})
          </button>
          <button
            onClick={() => setTab('toppings')}
            style={{
              ...tabBtn,
              background: tab === 'toppings' ? '#ea580c' : '#ffedd5',
              color: tab === 'toppings' ? '#fff' : '#7c2d12',
            }}
          >
            🍡 Topping ({unlockedToppings.length})
          </button>
        </div>

        {tab === 'drinks' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {unlockedDrinks.map((f) => {
              const current = state.flavorPrices?.[f.id] ?? f.defaultPrice ?? 32000;
              return (
                <div key={f.id} style={rowCard}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 18, height: 18, borderRadius: 99, background: f.color, border: '2px solid #431407', display: 'inline-block' }} />
                      <strong style={{ fontSize: 13.5 }}>{f.name}</strong>
                    </div>
                    <span style={{ fontSize: 15, fontWeight: 900, color: '#c2410c' }}>{formatVND(current)}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      onClick={() => onChangeFlavorPrice(f.id, Math.max(GAME_CONSTANTS.MIN_PRICE, current - 1000))}
                      style={stepBtn}
                    >
                      -1k
                    </button>
                    <input
                      type="range"
                      min={GAME_CONSTANTS.MIN_PRICE}
                      max={GAME_CONSTANTS.MAX_PRICE}
                      step={1000}
                      value={current}
                      onChange={(e) => onChangeFlavorPrice(f.id, Number(e.target.value))}
                      style={{ flex: 1, accentColor: '#ea580c', cursor: 'pointer' }}
                    />
                    <button
                      onClick={() => onChangeFlavorPrice(f.id, Math.min(GAME_CONSTANTS.MAX_PRICE, current + 1000))}
                      style={stepBtn}
                    >
                      +1k
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {unlockedToppings.map((t) => {
              const current = state.toppingPrices?.[t.id] ?? 7000;
              return (
                <div key={t.id} style={rowCard}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ fontSize: 20 }}>{t.icon}</span>
                      <strong style={{ fontSize: 13.5 }}>{t.name}</strong>
                    </div>
                    <span style={{ fontSize: 15, fontWeight: 900, color: '#c2410c' }}>{formatVND(current)}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      onClick={() => onChangeToppingPrice(t.id, Math.max(GAME_CONSTANTS.MIN_TOPPING_PRICE, current - 1000))}
                      style={stepBtn}
                    >
                      -1k
                    </button>
                    <input
                      type="range"
                      min={GAME_CONSTANTS.MIN_TOPPING_PRICE}
                      max={GAME_CONSTANTS.MAX_TOPPING_PRICE}
                      step={1000}
                      value={current}
                      onChange={(e) => onChangeToppingPrice(t.id, Number(e.target.value))}
                      style={{ flex: 1, accentColor: '#ea580c', cursor: 'pointer' }}
                    />
                    <button
                      onClick={() => onChangeToppingPrice(t.id, Math.min(GAME_CONSTANTS.MAX_TOPPING_PRICE, current + 1000))}
                      style={stepBtn}
                    >
                      +1k
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15, 23, 42, 0.62)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 12,
  zIndex: 55,
};

const modalStyle = {
  width: '100%',
  maxWidth: 480,
  maxHeight: '88vh',
  overflowY: 'auto',
  background: '#fff7ed',
  border: '3px solid #fb923c',
  borderRadius: 16,
  padding: 15,
  boxShadow: '0 20px 45px rgba(0,0,0,0.3)',
};

const closeBtn = {
  padding: '6px 12px',
  borderRadius: 8,
  border: 'none',
  background: '#16a34a',
  color: '#fff',
  fontWeight: 800,
  fontSize: 13,
  cursor: 'pointer',
};

const tabBtn = {
  flex: 1,
  padding: '9px 6px',
  borderRadius: 10,
  border: 'none',
  fontWeight: 800,
  fontSize: 13,
  cursor: 'pointer',
};

const rowCard = {
  background: '#ffffff',
  border: '1.5px solid #fed7aa',
  borderRadius: 11,
  padding: '9px 11px',
};

const stepBtn = {
  padding: '4px 8px',
  borderRadius: 7,
  border: '1px solid #fdba74',
  background: '#fff7ed',
  color: '#9a3412',
  fontWeight: 800,
  fontSize: 11.5,
  cursor: 'pointer',
};
