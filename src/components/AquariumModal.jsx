import React, { useEffect, useState } from 'react';
import { GARDEN_CONSTANTS, formatVND } from '../data/gameConfig';
import { sound } from '../utils/sound';
import FishSprite from './FishSprite';

export default function AquariumModal({ shopName, aquarium = [], likes = 0, onTakeOutFromAquarium, onSellFromAquarium, onClose }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const iv = setInterval(() => setTick((t) => (t + 1) % 3600), 80);
    return () => clearInterval(iv);
  }, []);

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#0369a1' }}>🐠 Bể Cá Trưng Bày — {shopName}</h2>
            <div style={{ fontSize: 12, color: '#0c4a6e', marginTop: 2 }}>
              Đang nuôi: <strong>{aquarium.length}/{GARDEN_CONSTANTS.MAX_AQUARIUM_FISH} con</strong> · ❤️ <strong>{likes}</strong> lượt thích
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        {/* Bể kính sống động có cát đáy, rong biển, san hô, bọt khí & cá bơi lượn */}
        <div
          style={{
            position: 'relative',
            height: 210,
            borderRadius: 14,
            background: 'linear-gradient(180deg, #7dd3fc 0%, #0ea5e9 55%, #0369a1 100%)',
            border: '4px solid #0c4a6e',
            marginBottom: 10,
            overflow: 'hidden',
            boxShadow: 'inset 0 8px 22px rgba(255,255,255,0.45)',
          }}
        >
          {/* Nền cát, đá san hô, rong biển đung đưa & sủi bọt */}
          <svg viewBox="0 0 380 210" width="100%" height="100%" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0 }}>
            {/* Ánh đèn rọi từ mặt nước */}
            <polygon points="50,0 120,0 160,210 20,210" fill="rgba(255,255,255,0.09)" />
            <polygon points="220,0 290,0 330,210 190,210" fill="rgba(255,255,255,0.08)" />
            {/* Cát vàng đáy bể */}
            <path d="M0 176 Q100 166 200 178 T380 172 L380 210 L0 210 Z" fill="#fde68a" />
            {/* Đá san hô */}
            <ellipse cx="75" cy="182" rx="28" ry="12" fill="#94a3b8" />
            <ellipse cx="305" cy="184" rx="34" ry="14" fill="#64748b" />
            {/* Rong biển đung đưa */}
            {[36, 52, 330, 348].map((x, i) => (
              <path
                key={i}
                d={`M${x} 184 Q${x + Math.sin(tick * 0.12 + i) * 10} 152 ${x + Math.cos(tick * 0.1 + i) * 6} 122`}
                fill="none"
                stroke="#15803d"
                strokeWidth="5"
                strokeLinecap="round"
              />
            ))}
            {/* Sủi bọt khí liên tục */}
            {[28, 34, 344].map((bx, i) => (
              <circle
                key={i}
                cx={bx + Math.sin(tick * 0.15 + i) * 3}
                cy={185 - ((tick * 2.2 + i * 55) % 175)}
                r={2.5 + (i % 2)}
                fill="rgba(255,255,255,0.75)"
              />
            ))}
          </svg>

          {aquarium.length === 0 ? (
            <div style={{ position: 'relative', zIndex: 2, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: '#e0f2fe', fontWeight: 700, fontSize: 13, padding: 18 }}>
              Bể cá đang trống!<br />
              <span style={{ fontSize: 11.5 }}>Đi câu cá rồi bấm "🐠 Thả bể" để cá bơi tung tăng khoe hàng xóm nhé.</span>
            </div>
          ) : (
            aquarium.map((f, idx) => {
              const speed = 0.65 + (idx % 3) * 0.25;
              const phase = (tick * speed + idx * 70) % 200;
              const goingRight = phase < 100;
              const xPct = goingRight ? 12 + phase * 0.76 : 12 + (200 - phase) * 0.76;
              const yPct = 20 + (idx % 3) * 23 + Math.sin(tick * 0.12 + idx) * 4;
              return (
                <div
                  key={f.uid || idx}
                  style={{
                    position: 'absolute',
                    left: `${xPct}%`,
                    top: `${yPct}%`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: 2,
                    pointerEvents: 'none',
                  }}
                >
                  <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    {f.isCrown && (
                      <span
                        style={{
                          position: 'absolute',
                          top: -6,
                          left: goingRight ? '55%' : '45%',
                          transform: 'translate(-50%, -50%)',
                          fontSize: 12,
                          lineHeight: 1,
                          zIndex: 3,
                          filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.45))',
                        }}
                      >
                        👑
                      </span>
                    )}
                    <FishSprite
                      speciesId={f.speciesId}
                      size={f.shadow === 'boss' ? 66 : f.shadow === 'large' ? 56 : 46}
                      flip={!goingRight}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Quản lý cá trong bể */}
        {aquarium.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
            {aquarium.map((f) => (
              <div key={f.uid} style={rowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
                  <FishSprite speciesId={f.speciesId} size={34} />
                  <span>{f.name} {f.isCrown ? '👑' : ''} ({f.weight}kg) — <span style={{ color: '#15803d' }}>{formatVND(f.sellPrice)}</span></span>
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTopping();
                      onTakeOutFromAquarium?.(f.uid);
                    }}
                    style={{ padding: '4px 9px', borderRadius: 7, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                  >
                    🧺 Lấy ra giỏ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTingTing();
                      onSellFromAquarium(f.uid);
                    }}
                    style={{ padding: '4px 9px', borderRadius: 7, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                  >
                    Bán cá
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 760, maxHeight: '88vh', overflowY: 'auto', background: '#f0f9ff', border: '3px solid #38bdf8', borderRadius: 16, padding: 20, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #7dd3fc', background: '#e0f2fe', color: '#0369a1', fontWeight: 700, cursor: 'pointer' };
const rowStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #bae6fd', borderRadius: 9, padding: '6px 9px' };
