import React, { useState } from 'react';
import { VEHICLES_CATALOG, calculateElegance, createInitialGarageState, formatVND } from '../data/gameConfig';
import { sound } from '../utils/sound';

const CAT_TABS = [
  { id: 'all', label: '🚘 Tất Cả' },
  { id: 'bicycle', label: '🚲 Xe Đạp' },
  { id: 'motorcycle', label: '🏍️ Xe Máy/Moto' },
  { id: 'car', label: '🏎️ Xe Hơi/Siêu Xe' },
];

function VehicleSvg({ vehicle }) {
  const c = vehicle.color || '#0284c7';
  if (vehicle.category === 'bicycle') {
    return (
      <svg viewBox="0 0 90 54" width="76" height="46" role="img" aria-label={vehicle.name}>
        <circle cx="20" cy="38" r="11" fill="none" stroke="#1e293b" strokeWidth="3" />
        <circle cx="70" cy="38" r="11" fill="none" stroke="#1e293b" strokeWidth="3" />
        <path d="M20 38 L40 20 L64 20 L70 38 M40 20 L46 38 L20 38 M64 20 L58 12" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="35" y1="19" x2="46" y2="19" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (vehicle.category === 'motorcycle') {
    return (
      <svg viewBox="0 0 96 54" width="82" height="46" role="img" aria-label={vehicle.name}>
        <circle cx="22" cy="39" r="10.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="2.5" />
        <circle cx="74" cy="39" r="10.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="2.5" />
        <path d="M24 33 L42 22 L66 22 L74 39" fill="none" stroke={c} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M40 22 L54 16 L66 22" fill={c} stroke="#0f172a" strokeWidth="2" />
        <line x1="62" y1="22" x2="58" y2="11" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 104 54" width="88" height="46" role="img" aria-label={vehicle.name}>
      <path d="M14 34 L22 18 L42 14 L68 14 L84 22 L92 34 Z" fill={c} stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M27 20 L42 16 L64 16 L76 22 Z" fill="#e0f2fe" opacity="0.88" />
      <circle cx="28" cy="38" r="8.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2.5" />
      <circle cx="76" cy="38" r="8.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2.5" />
    </svg>
  );
}

export default function GarageModal({ money, avatar, fishingState, garageState, onUpdateGame, onClose }) {
  const garage = { ...createInitialGarageState(), ...(garageState || {}) };
  const ownedIds = Array.isArray(garage.ownedIds) ? garage.ownedIds : ['bike_old_thong_nhat'];
  const displaySlots = Array.isArray(garage.displaySlots) && garage.displaySlots.length === 8
    ? garage.displaySlots
    : createInitialGarageState().displaySlots;

  const [catFilter, setCatFilter] = useState('all');
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [notice, setNotice] = useState('Sở hữu xe nào là CỘNG DỒN điểm Thanh Lịch xe đó! Chọn ô Gara (8 chỗ) để trưng bày.');

  const totalElegance = calculateElegance(avatar, fishingState, garage);
  const vehicleBonusElegance = ownedIds.reduce((sum, id) => {
    const v = VEHICLES_CATALOG.find((x) => x.id === id);
    return sum + Number(v?.elegance || 0);
  }, 0);

  const visibleVehicles = catFilter === 'all'
    ? VEHICLES_CATALOG
    : VEHICLES_CATALOG.filter((v) => v.category === catFilter);

  const handleBuyVehicle = (veh) => {
    if (ownedIds.includes(veh.id)) {
      onUpdateGame((prev) => {
        const g = { ...createInitialGarageState(), ...(prev.garage || {}) };
        const nextSlots = [...(g.displaySlots || createInitialGarageState().displaySlots)];
        nextSlots[selectedSlotIdx] = veh.id;
        return { ...prev, garage: { ...g, displaySlots: nextSlots, featuredId: veh.id } };
      });
      sound.playTopping();
      setNotice(`Đã đưa ${veh.icon} ${veh.name} lên Ô Gara #${selectedSlotIdx + 1}!`);
      return;
    }

    if (money < veh.price) {
      sound.playFail();
      setNotice(`❌ Không đủ ${formatVND(veh.price)} để mua ${veh.name}!`);
      return;
    }

    sound.playWin();
    onUpdateGame((prev) => {
      const g = { ...createInitialGarageState(), ...(prev.garage || {}) };
      const nextOwned = Array.from(new Set([...(g.ownedIds || []), veh.id]));
      const nextSlots = [...(g.displaySlots || createInitialGarageState().displaySlots)];
      // Đặt vào ô đang chọn nếu trống, hoặc tìm ô trống đầu tiên
      if (!nextSlots[selectedSlotIdx]) {
        nextSlots[selectedSlotIdx] = veh.id;
      } else {
        const emptyIdx = nextSlots.findIndex((x) => !x);
        if (emptyIdx !== -1) nextSlots[emptyIdx] = veh.id;
      }
      return {
        ...prev,
        money: prev.money - veh.price,
        garage: { ...g, ownedIds: nextOwned, displaySlots: nextSlots, featuredId: veh.id },
      };
    });
    setNotice(`🎉 Đã mua ${veh.icon} ${veh.name} (-${formatVND(veh.price)}, cộng dồn +${veh.elegance}đ Thanh lịch)!`);
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, color: '#0f172a' }}>🏎️ Gara Trưng Bày Xe (8 Chỗ)</h2>
            <div style={{ fontSize: 11.5, color: '#334155', marginTop: 2 }}>
              Quỹ: <strong style={{ color: '#15803d' }}>{formatVND(money)}</strong> · Đã sở hữu: <strong>{ownedIds.length}</strong> xe · Tổng Thanh lịch: <strong style={{ color: '#7c3aed' }}>{totalElegance}đ</strong> (Xe cộng dồn: +{vehicleBonusElegance}đ)
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        {/* GARA 8 CHỖ TRƯNG BÀY */}
        <div style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)', border: '2.5px solid #f59e0b', borderRadius: 14, padding: 10, marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 11, fontWeight: 800, color: '#fde047' }}>
            <span>🏟️ Bục Trưng Bày 8 Xe (Bấm chọn 1 ô để gán xe)</span>
            <span style={{ color: '#cbd5e1' }}>Đang chọn: Ô #{selectedSlotIdx + 1}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7 }}>
            {displaySlots.map((vid, idx) => {
              const vObj = vid ? VEHICLES_CATALOG.find((x) => x.id === vid) : null;
              const isSel = selectedSlotIdx === idx;
              return (
                <div
                  key={idx}
                  onClick={() => setSelectedSlotIdx(idx)}
                  style={{
                    background: isSel ? '#334155' : '#1e293b',
                    border: isSel ? '2px solid #facc15' : '1.5px solid #475569',
                    borderRadius: 10,
                    padding: '6px 4px',
                    minHeight: 82,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    color: '#fff',
                  }}
                >
                  <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#94a3b8', padding: '0 3px' }}>
                    <span>#{idx + 1}</span>
                    {vObj && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateGame((prev) => {
                            const g = { ...createInitialGarageState(), ...(prev.garage || {}) };
                            const nextSlots = [...(g.displaySlots || createInitialGarageState().displaySlots)];
                            nextSlots[idx] = null;
                            return { ...prev, garage: { ...g, displaySlots: nextSlots } };
                          });
                        }}
                        style={{ background: 'none', border: 'none', color: '#fca5a5', fontSize: 9.5, fontWeight: 900, cursor: 'pointer', padding: 0 }}
                        title="Cất xe khỏi bục"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  {vObj ? (
                    <>
                      <VehicleSvg vehicle={vObj} />
                      <div style={{ fontSize: 9.5, fontWeight: 800, color: '#fef08a', textAlign: 'center', lineHeight: 1.15 }}>
                        {vObj.name}
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: 10, color: '#64748b', marginBottom: 10 }}>Ô trống</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bộ lọc loại xe */}
        <div style={{ display: 'flex', gap: 5, overflowX: 'auto', marginBottom: 7 }}>
          {CAT_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCatFilter(t.id)}
              style={{
                padding: '5px 9px',
                borderRadius: 8,
                border: catFilter === t.id ? '2px solid #0284c7' : '1px solid #cbd5e1',
                background: catFilter === t.id ? '#e0f2fe' : '#fff',
                color: '#0f172a',
                fontWeight: 800,
                fontSize: 11,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Danh sách xe đạp / xe máy & mô-tô / xe hơi & siêu xe */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 230, overflowY: 'auto', marginBottom: 8 }}>
          {visibleVehicles.map((veh) => {
            const isOwned = ownedIds.includes(veh.id);
            const canAfford = money >= veh.price;
            return (
              <div key={veh.id} style={rowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <VehicleSvg vehicle={veh} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 12, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <span>{veh.icon} {veh.name}</span>
                      <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 99, background: '#fef3c7', color: '#92400e', fontWeight: 900 }}>{veh.tierLabel}</span>
                      <span style={{ color: '#7c3aed', fontSize: 11 }}>(+{veh.elegance}đ ✨)</span>
                    </div>
                    <div style={{ fontSize: 10.5, color: '#475569' }}>{veh.desc}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleBuyVehicle(veh)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: isOwned ? '#0284c7' : canAfford ? '#16a34a' : '#94a3b8',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: 11,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isOwned ? `Đưa lên #${selectedSlotIdx + 1}` : `Mua ${formatVND(veh.price)}`}
                </button>
              </div>
            );
          })}
        </div>

        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '6px 9px', fontSize: 11, fontWeight: 700, color: '#92400e' }}>
          📢 {notice}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14, zIndex: 65 };
const modalStyle = { width: '100%', maxWidth: 880, height: '86vh', maxHeight: '86vh', overflowY: 'auto', background: '#f8fafc', border: '3px solid #0284c7', borderRadius: 18, padding: 18, boxShadow: '0 24px 55px rgba(0,0,0,0.4)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#e2e8f0', color: '#0f172a', fontWeight: 700, cursor: 'pointer' };
const rowStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '7px 9px' };
