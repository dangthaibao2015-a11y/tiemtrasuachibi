import React, { useState } from 'react';
import { TOPPINGS, UPGRADES, formatVND } from '../data/gameConfig';
import { sound } from '../utils/sound';

export default function ShopModal({ state, onBuyTopping, onBuyUpgrade, onClose }) {
  const [tab, setTab] = useState('toppings');

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 19, color: '#7c2d12' }}>Chợ Nguyên Liệu & Nâng Cấp</h2>
            <div style={{ fontSize: 13, color: '#9a3412', marginTop: 2 }}>
              Tiền quỹ hiện có: <strong style={{ color: '#15803d', fontSize: 15 }}>{formatVND(state.money)}</strong>
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>
            Đóng ✕
          </button>
        </div>

        {/* 2 Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            onClick={() => setTab('toppings')}
            style={{
              ...tabBtn,
              background: tab === 'toppings' ? '#ea580c' : '#ffedd5',
              color: tab === 'toppings' ? '#fff' : '#7c2d12',
            }}
          >
            🧋 Mua Topping (Kho)
          </button>
          <button
            onClick={() => setTab('upgrades')}
            style={{
              ...tabBtn,
              background: tab === 'upgrades' ? '#ea580c' : '#ffedd5',
              color: tab === 'upgrades' ? '#fff' : '#7c2d12',
            }}
          >
            ⚡ Nâng Cấp Quán
          </button>
        </div>

        {tab === 'toppings' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {TOPPINGS.map((t) => {
              const qty = state.stock[t.id] || 0;
              const unlocked = state.unlockedToppings[t.id];
              const canAfford = state.money >= t.packPrice;

              return (
                <div key={t.id} style={itemCard}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {t.icon} {t.name}{' '}
                      {!unlocked && (
                        <span style={{ fontSize: 11, background: '#fef08a', color: '#854d0e', padding: '2px 6px', borderRadius: 6 }}>
                          Mua để mở khóa
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: '#78350f', marginTop: 3 }}>
                      Tồn kho: <strong style={{ color: qty <= 2 ? '#dc2626' : '#15803d' }}>{qty} phần</strong> · Gói nhập: +{t.packQty} phần
                    </div>
                  </div>
                  <button
                    disabled={!canAfford}
                    onClick={() => {
                      sound.playTingTing();
                      onBuyTopping(t);
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: 'none',
                      background: canAfford ? '#16a34a' : '#cbd5e1',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: canAfford ? 'pointer' : 'not-allowed',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Nhập {formatVND(t.packPrice)}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {UPGRADES.map((u) => {
              let owned = false;
              let disabledReason = '';

              if (u.type === 'sign') {
                owned = state.hasSign;
                disabledReason = 'Đang có bảng hiệu';
              } else if (u.type === 'permanent') {
                owned = Boolean(state.upgrades[u.id]);
                disabledReason = 'Đã sở hữu';
              } else if (u.type === 'flavor') {
                owned = Boolean(state.unlockedFlavors[u.flavorId]);
                disabledReason = 'Đã mở khóa';
              }

              const canAfford = state.money >= u.price && !owned;

              return (
                <div key={u.id} style={itemCard}>
                  <div style={{ paddingRight: 10 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{u.name}</div>
                    <div style={{ fontSize: 12, color: '#78350f', marginTop: 3, lineHeight: 1.4 }}>{u.desc}</div>
                  </div>
                  <button
                    disabled={!canAfford}
                    onClick={() => {
                      sound.playWin();
                      onBuyUpgrade(u);
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: 'none',
                      background: owned ? '#94a3b8' : canAfford ? '#2563eb' : '#cbd5e1',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: 12.5,
                      cursor: canAfford ? 'pointer' : 'not-allowed',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {owned ? disabledReason : `Mua ${formatVND(u.price)}`}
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

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15, 23, 42, 0.6)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 14,
  zIndex: 50,
};

const modalStyle = {
  width: '100%',
  maxWidth: 520,
  maxHeight: '88vh',
  overflowY: 'auto',
  background: '#fff7ed',
  border: '3px solid #fb923c',
  borderRadius: 16,
  padding: 18,
  boxShadow: '0 20px 45px rgba(0,0,0,0.28)',
};

const closeBtn = {
  padding: '6px 12px',
  borderRadius: 8,
  border: '1px solid #fdba74',
  background: '#ffedd5',
  color: '#9a3412',
  fontWeight: 700,
  cursor: 'pointer',
};

const tabBtn = {
  flex: 1,
  padding: '10px',
  borderRadius: 10,
  border: 'none',
  fontWeight: 700,
  fontSize: 13.5,
  cursor: 'pointer',
};

const itemCard = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  background: '#ffffff',
  border: '1px solid #fed7aa',
  borderRadius: 12,
  padding: '10px 12px',
};
