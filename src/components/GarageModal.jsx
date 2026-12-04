import React, { useState } from 'react';
import { VEHICLES_CATALOG, calculateElegance, createInitialGarageState, formatVND } from '../data/gameConfig';
import { sound } from '../utils/sound';

const CAT_TABS = [
  { id: 'all', label: '🚘 Tất Cả' },
  { id: 'bicycle', label: '🚲 Xe Đạp' },
  { id: 'motorcycle', label: '🏍️ Xe Máy/Moto' },
  { id: 'car', label: '🏎️ Xe Hơi/Siêu Xe' },
];

function WheelDetail({ cx, cy, r, spokeCount = 6, rimColor = '#e2e8f0', isAlloy = false }) {
  const spokes = Array.from({ length: spokeCount }, (_, i) => {
    const angle = (i * Math.PI * 2) / spokeCount;
    const x2 = cx + Math.cos(angle) * (r - 2.2);
    const y2 = cy + Math.sin(angle) * (r - 2.2);
    return <line key={i} x1={cx} y1={cy} x2={x2} y2={y2} stroke={rimColor} strokeWidth={isAlloy ? '2.1' : '1.2'} strokeLinecap="round" />;
  });
  return (
    <g>
      <circle cx={cx + 1} cy={cy + 2.5} r={r} fill="rgba(2,6,23,0.35)" />
      <circle cx={cx} cy={cy} r={r} fill="#0f172a" stroke="#334155" strokeWidth="2.2" />
      <circle cx={cx} cy={cy} r={r - 2.6} fill="none" stroke={rimColor} strokeWidth="1.3" opacity="0.85" />
      {spokes}
      <circle cx={cx} cy={cy} r={isAlloy ? 3.5 : 2.3} fill={rimColor} stroke="#0f172a" strokeWidth="1" />
    </g>
  );
}

function VehicleSvg({ vehicle }) {
  const c = vehicle.color || '#0284c7';
  const vid = vehicle.id || '';
  const gradId = `vgrad_${vid.replace(/[^a-zA-Z0-9_]/g, '')}`;

  if (vehicle.category === 'bicycle') {
    const isCarbon = vid.includes('carbon');
    const isTouring = vid.includes('touring');
    return (
      <svg viewBox="0 0 112 62" width="96" height="54" role="img" aria-label={vehicle.name}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isCarbon ? '#475569' : '#bae6fd'} />
            <stop offset="50%" stopColor={c} />
            <stop offset="100%" stopColor="#09090b" />
          </linearGradient>
        </defs>
        <ellipse cx="56" cy="57" rx="44" ry="3.5" fill="rgba(15,23,42,0.22)" />
        <WheelDetail cx="24" cy="43" r={isCarbon ? 13 : 12.5} spokeCount={isCarbon ? 8 : 10} rimColor={isCarbon ? '#facc15' : '#e2e8f0'} isAlloy={isCarbon} />
        <WheelDetail cx="86" cy="43" r={isCarbon ? 13 : 12.5} spokeCount={isCarbon ? 8 : 10} rimColor={isCarbon ? '#facc15' : '#e2e8f0'} isAlloy={isCarbon} />
        {/* Khung sườn xe đạp có độ dày & bóng */}
        <path
          d={isCarbon
            ? 'M24 43 L48 22 L78 24 L86 43 M48 22 L54 43 L24 43 M78 24 L73 13'
            : 'M24 43 L46 25 L75 25 L86 43 M46 25 L52 43 L24 43 M75 25 L70 15'}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={isCarbon ? '4.4' : '3.2'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Yên xe & tay lái */}
        <path d="M40 21 Q47 18 54 21" fill="none" stroke="#1e293b" strokeWidth="3.6" strokeLinecap="round" />
        <path d={isCarbon ? 'M71 13 Q78 12 81 17' : 'M66 15 Q74 14 76 19'} fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
        {isTouring && <rect x="18" y="23" width="14" height="3" rx="1.5" fill="#64748b" />}
        {isCarbon && <circle cx="54" cy="43" r="3" fill="#facc15" />}
      </svg>
    );
  }

  if (vehicle.category === 'motorcycle') {
    const isCruiser = vid.includes('brelay') || vid.includes('harley');
    const isSport = vid.includes('ducati') || vid.includes('underbone');
    return (
      <svg viewBox="0 0 120 64" width="104" height="56" role="img" aria-label={vehicle.name}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
            <stop offset="35%" stopColor={c} />
            <stop offset="100%" stopColor="#09090b" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="59" rx="48" ry="3.8" fill="rgba(15,23,42,0.25)" />
        <WheelDetail cx="25" cy="45" r="12.5" spokeCount={5} rimColor="#cbd5e1" isAlloy />
        <WheelDetail cx="91" cy="45" r="12.5" spokeCount={5} rimColor="#cbd5e1" isAlloy />
        {/* Ống xả crom & khối động cơ */}
        <path d={isCruiser ? 'M50 43 L92 44' : 'M48 42 L84 40'} fill="none" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="46" y="32" width="18" height="11" rx="3" fill="#475569" stroke="#0f172a" strokeWidth="1.8" />
        {/* Thân xe / bình xăng / yếm */}
        {isCruiser ? (
          <path d="M26 36 L44 25 Q60 20 74 25 L91 45" fill="none" stroke={`url(#${gradId})`} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M26 38 L42 26 L68 23 L84 28 L91 45" fill="none" stroke={`url(#${gradId})`} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        )}
        <ellipse cx={isSport ? 64 : 58} cy="24" rx={isCruiser ? 11 : 10} ry="5.5" fill={`url(#${gradId})`} stroke="#0f172a" strokeWidth="1.8" />
        {/* Yên xe & tay lái + đèn pha */}
        <path d="M36 28 Q47 25 54 28" fill="none" stroke="#1e293b" strokeWidth="4.2" strokeLinecap="round" />
        <line x1="74" y1="24" x2="69" y2="13" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx={isSport ? 85 : 80} cy={isSport ? 28 : 23} r="3.4" fill="#fef08a" stroke="#0f172a" strokeWidth="1.4" />
      </svg>
    );
  }

  const isSupercar = vid.includes('lambo') || vid.includes('porsche') || vid.includes('hypercar');
  const isRolls = vid.includes('rolls');
  return (
    <svg viewBox="0 0 128 64" width="110" height="56" role="img" aria-label={vehicle.name}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
          <stop offset="30%" stopColor={c} />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`${gradId}_win`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <ellipse cx="64" cy="58" rx="52" ry="4" fill="rgba(15,23,42,0.28)" />
      {/* Thân xe hơi / siêu xe có đường gân & bóng phản chiếu */}
      <path
        d={isSupercar
          ? 'M10 42 L16 30 L38 22 L62 17 L88 21 L112 31 L118 42 Z'
          : isRolls
          ? 'M10 43 L13 24 L36 16 L86 16 L112 24 L118 43 Z'
          : 'M12 43 L18 28 L42 18 L76 18 L98 28 L116 36 L116 43 Z'}
        fill={`url(#${gradId})`}
        stroke="#0f172a"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Cửa sổ & cột kính */}
      <path
        d={isSupercar
          ? 'M39 24 L60 19 L83 22 L92 30 L34 30 Z'
          : 'M36 20 L74 20 L92 29 L31 29 Z'}
        fill={`url(#${gradId}_win)`}
        stroke="#0f172a"
        strokeWidth="1.6"
      />
      {/* Đường nẹp cửa & tay nắm */}
      <line x1="62" y1="20" x2="62" y2="43" stroke="rgba(15,23,42,0.35)" strokeWidth="1.4" />
      <line x1="16" y1="36" x2="112" y2="36" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
      {/* Đèn pha & đèn hậu */}
      <rect x="108" y="31" width="7" height="4.5" rx="1.5" fill="#fef08a" stroke="#0f172a" strokeWidth="1.1" />
      <rect x="12" y="31" width="6" height="4.5" rx="1.5" fill="#ef4444" stroke="#0f172a" strokeWidth="1.1" />
      {isRolls && <line x1="115" y1="24" x2="115" y2="31" stroke="#facc15" strokeWidth="2" />}
      <WheelDetail cx="33" cy="45" r="10.5" spokeCount={6} rimColor={isSupercar ? '#facc15' : '#e2e8f0'} isAlloy />
      <WheelDetail cx="95" cy="45" r="10.5" spokeCount={6} rimColor={isSupercar ? '#facc15' : '#e2e8f0'} isAlloy />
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
    <div style={overlayStyle} className="garage-overlay">
      <div style={modalStyle} className="pop-in garage-modal">
        <div className="garage-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, color: '#0f172a' }}>🏎️ Gara Trưng Bày Xe (8 Chỗ)</h2>
            <div style={{ fontSize: 11.5, color: '#334155', marginTop: 2 }}>
              Quỹ: <strong style={{ color: '#15803d' }}>{formatVND(money)}</strong> · Đã sở hữu: <strong>{ownedIds.length}</strong> xe · Tổng Thanh lịch: <strong style={{ color: '#7c3aed' }}>{totalElegance}đ</strong> (Xe cộng dồn: +{vehicleBonusElegance}đ)
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        {/* GARA 8 CHỖ TRƯNG BÀY */}
        <div className="garage-slotsbox" style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)', border: '2.5px solid #f59e0b', borderRadius: 14, padding: 10, marginBottom: 8 }}>
          <div className="garage-slotsbox-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 11, fontWeight: 800, color: '#fde047' }}>
            <span>🏟️ Bục Trưng Bày 8 Xe (Bấm chọn 1 ô để gán xe)</span>
            <span style={{ color: '#cbd5e1' }}>Đang chọn: Ô #{selectedSlotIdx + 1}</span>
          </div>
          <div className="garage-slots" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7 }}>
            {displaySlots.map((vid, idx) => {
              const vObj = vid ? VEHICLES_CATALOG.find((x) => x.id === vid) : null;
              const isSel = selectedSlotIdx === idx;
              return (
                <div
                  key={idx}
                  className="garage-slot"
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
                      <img
                        src={`/vehicles/${vObj.id}.svg`}
                        alt={vObj.name}
                        className="garage-slot-img"
                        style={{ width: 96, height: 52, objectFit: 'contain', display: 'block' }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'block';
                        }}
                      />
                      <div style={{ display: 'none' }}><VehicleSvg vehicle={vObj} /></div>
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
        <div className="garage-tabs" style={{ display: 'flex', gap: 5, overflowX: 'auto', marginBottom: 7 }}>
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
        <div className="garage-list" style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 230, overflowY: 'auto', marginBottom: 8 }}>
          {visibleVehicles.map((veh) => {
            const isOwned = ownedIds.includes(veh.id);
            const canAfford = money >= veh.price;
            return (
              <div key={veh.id} style={rowStyle} className="garage-row">
                <div className="garage-row-main" style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <img
                    src={`/vehicles/${veh.id}.svg`}
                    alt={veh.name}
                    className="garage-row-img"
                    style={{ width: 102, height: 54, objectFit: 'contain', display: 'block', flexShrink: 0 }}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'block';
                    }}
                  />
                  <div style={{ display: 'none' }}><VehicleSvg vehicle={veh} /></div>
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
                  className="garage-buy"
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

        <div className="garage-notice" style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '6px 9px', fontSize: 11, fontWeight: 700, color: '#92400e' }}>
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
