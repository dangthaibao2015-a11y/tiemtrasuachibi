import React, { useState } from 'react';
import {
  AVATAR_OPTIONS,
  BASE_ELEGANCE,
  FASHION_CATALOG,
  calculateElegance,
  createInitialAvatar,
  formatVND,
} from '../data/gameConfig';
import { sound } from '../utils/sound';
import ChibiAvatar from './ChibiAvatar';

const SHOP_CATS = [
  { id: 'fullSets', label: '👑 Full Bộ' },
  { id: 'tops', label: '👕 Áo' },
  { id: 'bottoms', label: '👖 Quần/Váy' },
  { id: 'shoes', label: '👟 Giày' },
  { id: 'hats', label: '🎩 Nón/PK' },
];

export default function AvatarModal({ avatar, money, fishingState, onBuyItem, onSave, onClose }) {
  const [draft, setDraft] = useState(() => {
    const base = createInitialAvatar('male');
    const merged = { ...base, ...(avatar || {}) };
    merged.ownedItems = Array.from(new Set([...base.ownedItems, ...(avatar?.ownedItems || [])]));
    return merged;
  });
  const [mainTab, setMainTab] = useState('shop'); // 'shop' | 'face'
  const [shopCat, setShopCat] = useState('fullSets');
  const [notice, setNotice] = useState('Mua đồ đẹp để tăng Điểm Thanh Lịch (buff tiền tip khi bán trà sữa)!');

  const eleganceNow = calculateElegance(draft, fishingState);

  const isOwned = (item) => item.free || (draft.ownedItems || []).includes(item.id);

  const slotKeyForCat = (cat) => {
    if (cat === 'tops') return 'top';
    if (cat === 'bottoms') return 'bottom';
    if (cat === 'shoes') return 'shoes';
    if (cat === 'hats') return 'hat';
    return 'fullSet';
  };

  const handleEquipOrBuy = (cat, item) => {
    const slotKey = slotKeyForCat(cat);
    if (isOwned(item)) {
      sound.playTopping();
      setDraft((prev) => {
        const next = { ...prev, [slotKey]: item.id };
        // Nếu mặc đồ rời (Áo / Quần) thì tự tháo Full Bộ
        if (cat === 'tops' || cat === 'bottoms') {
          next.fullSet = 'none';
        }
        return next;
      });
      setNotice(`Đã mặc ${item.icon} ${item.name}!`);
      return;
    }

    if (money < item.price) {
      sound.playFail();
      setNotice(`Không đủ ${formatVND(item.price)} để mua ${item.name}!`);
      return;
    }

    sound.playWin();
    const nextOwned = Array.from(new Set([...(draft.ownedItems || []), item.id]));
    const nextDraft = {
      ...draft,
      [slotKey]: item.id,
      ownedItems: nextOwned,
    };
    if (cat === 'tops' || cat === 'bottoms') {
      nextDraft.fullSet = 'none';
    }
    setDraft(nextDraft);
    onBuyItem(item.price, nextDraft);
    setNotice(`🎉 Đã mua & mặc ${item.icon} ${item.name} (-${formatVND(item.price)}, +${item.elegance}đ Thanh lịch)!`);
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, color: '#7c2d12' }}>🛍️ Shop Thời Trang & Tủ Đồ</h2>
            <div style={{ fontSize: 11.5, color: '#9a3412', marginTop: 2 }}>
              Quỹ: <strong style={{ color: '#15803d' }}>{formatVND(money)}</strong> · ✨ Thanh lịch: <strong style={{ color: '#9333ea' }}>{eleganceNow}đ</strong> (Cơ bản {BASE_ELEGANCE}đ)
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        {/* Khung xem trước nhân vật */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', background: 'linear-gradient(180deg, #fff 0%, #fef3c7 100%)', border: '2px solid #fdba74', borderRadius: 14, padding: '8px 10px', marginBottom: 9 }}>
          <ChibiAvatar avatar={draft} size={96} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'flex-start' }}>
            <div style={{ background: '#f3e8ff', border: '1.5px solid #c084fc', color: '#6b21a8', fontWeight: 900, fontSize: 12.5, padding: '4px 10px', borderRadius: 99 }}>
              ✨ Thanh lịch: {eleganceNow} điểm
            </div>
            <div style={{ fontSize: 11, color: '#78350f' }}>
              Buff tip bán nước: <strong>+{formatVND(Math.floor(eleganceNow / 10) * 500)}/ly</strong>
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              {AVATAR_OPTIONS.genders.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    sound.playTopping();
                    setDraft((p) => ({ ...p, gender: g.id, hairStyle: g.id === 'female' ? 'long' : 'short' }));
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: draft.gender === g.id ? '2px solid #ea580c' : '1px solid #fdba74',
                    background: draft.gender === g.id ? '#ffedd5' : '#fff',
                    fontWeight: 800,
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2 Tab chính: Shop & Tủ Đồ | Tóc & Khuôn Mặt */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 8 }}>
          <button onClick={() => setMainTab('shop')} style={{ ...tabBtn, background: mainTab === 'shop' ? '#ea580c' : '#ffedd5', color: mainTab === 'shop' ? '#fff' : '#7c2d12' }}>
            🛍️ Quần Áo & Full Bộ
          </button>
          <button onClick={() => setMainTab('face')} style={{ ...tabBtn, background: mainTab === 'face' ? '#ea580c' : '#ffedd5', color: mainTab === 'face' ? '#fff' : '#7c2d12' }}>
            🎨 Nhuộm Tóc & Khuôn Mặt
          </button>
        </div>

        {mainTab === 'shop' ? (
          <div>
            <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 5, marginBottom: 6 }}>
              {SHOP_CATS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setShopCat(c.id)}
                  style={{
                    padding: '5px 8px',
                    borderRadius: 8,
                    border: shopCat === c.id ? '2px solid #9333ea' : '1px solid #fdba74',
                    background: shopCat === c.id ? '#f3e8ff' : '#fff',
                    color: shopCat === c.id ? '#6b21a8' : '#7c2d12',
                    fontWeight: 800,
                    fontSize: 11,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 215, overflowY: 'auto', marginBottom: 8 }}>
              {(FASHION_CATALOG[shopCat] || []).map((item) => {
                const owned = isOwned(item);
                const slotKey = slotKeyForCat(shopCat);
                const equipped = draft[slotKey] === item.id;
                return (
                  <div key={item.id} style={itemRow}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 12, color: '#0f172a' }}>
                        {item.icon} {item.name}{' '}
                        <span style={{ color: '#9333ea', fontSize: 11 }}>(+{item.elegance}đ ✨)</span>
                      </div>
                      {item.desc && <div style={{ fontSize: 10.5, color: '#64748b' }}>{item.desc}</div>}
                    </div>
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => handleEquipOrBuy(shopCat, item)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 7,
                        border: 'none',
                        background: equipped ? '#94a3b8' : owned ? '#0284c7' : '#16a34a',
                        color: '#fff',
                        fontWeight: 800,
                        fontSize: 11,
                        cursor: equipped ? 'default' : 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {equipped ? 'Đang mặc' : owned ? 'Mặc' : `Mua ${formatVND(item.price)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 230, overflowY: 'auto', marginBottom: 8 }}>
            <Section label="💇 Kiểu tóc">
              {AVATAR_OPTIONS.hairStyles.map((h) => (
                <Chip key={h.id} active={draft.hairStyle === h.id} onClick={() => setDraft((p) => ({ ...p, hairStyle: h.id }))}>{h.label}</Chip>
              ))}
            </Section>
            <Section label="🎨 Nhuộm Tóc (18 bảng màu thời trang)">
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                {AVATAR_OPTIONS.hairColors.map((c) => {
                  const active = draft.hairColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      title={`Nhuộm màu ${c}`}
                      onClick={() => {
                        sound.playTopping();
                        setDraft((p) => ({ ...p, hairColor: c }));
                        setNotice(`🎨 Đã nhuộm tóc màu ${c}! Bấm "Lưu Trang Phục" để giữ màu tóc.`);
                      }}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 99,
                        background: c,
                        border: active ? '3px solid #ea580c' : '2px solid #e2e8f0',
                        transform: active ? 'scale(1.14)' : 'none',
                        boxShadow: active ? '0 0 0 2px #ffedd5, 0 2px 6px rgba(0,0,0,0.28)' : '0 1px 4px rgba(0,0,0,0.2)',
                        cursor: 'pointer',
                      }}
                    />
                  );
                })}
              </div>
            </Section>
            <Section label="👀 Mắt & Miệng">
              {AVATAR_OPTIONS.eyeStyles.map((e) => (
                <Chip key={e.id} active={draft.eyeStyle === e.id} onClick={() => setDraft((p) => ({ ...p, eyeStyle: e.id }))}>{e.label}</Chip>
              ))}
              {AVATAR_OPTIONS.mouthStyles.map((m) => (
                <Chip key={m.id} active={draft.mouthStyle === m.id} onClick={() => setDraft((p) => ({ ...p, mouthStyle: m.id }))}>{m.label}</Chip>
              ))}
            </Section>
          </div>
        )}

        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '5px 9px', fontSize: 11, fontWeight: 700, color: '#92400e', marginBottom: 8 }}>
          📢 {notice}
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playWin();
            onSave(draft);
            onClose();
          }}
          style={{ width: '100%', padding: 14, borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 900, fontSize: 13.5, cursor: 'pointer' }}
        >
          ✅ Lưu Trang Phục (✨ {eleganceNow}đ)
        </button>
      </div>
    </div>
  );
}

function Section({ label, children }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: 10, padding: 8 }}>
      <div style={{ fontSize: 11, fontWeight: 800, color: '#9a3412', marginBottom: 5 }}>{label}</div>
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: '4px 8px',
        borderRadius: 7,
        border: active ? '2px solid #ea580c' : '1px solid #fdba74',
        background: active ? '#ffedd5' : '#fff7ed',
        color: '#7c2d12',
        fontWeight: 800,
        fontSize: 11,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 64 };
const modalStyle = { width: '100%', maxWidth: 760, maxHeight: '92vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 20, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
const tabBtn = { padding: '7px 4px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' };
const itemRow = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #fed7aa', borderRadius: 10, padding: '7px 9px' };
