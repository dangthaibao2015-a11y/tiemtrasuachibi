import React from 'react';
import { GARDEN_CONSTANTS, formatVND } from '../data/gameConfig';
import { sound } from '../utils/sound';

export default function AquariumModal({ shopName, aquarium = [], likes = 0, onSellFromAquarium, onClose }) {
  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#0369a1' }}>🐠 Bể Cá Trưng Bày — {shopName}</h2>
            <div style={{ fontSize: 12, color: '#0c4a6e', marginTop: 2 }}>
              Đang nuôi: <strong>{aquarium.length}/{GARDEN_CONSTANTS.MAX_AQUARIUM_FISH} con</strong> · ❤️ <strong>{likes}</strong> lượt thích từ hàng xóm
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        {/* Bể nước kính trưng bày */}
        <div
          style={{
            position: 'relative',
            minHeight: 170,
            borderRadius: 14,
            background: 'linear-gradient(180deg, #bae6fd 0%, #38bdf8 45%, #0284c7 100%)',
            border: '3px solid #0369a1',
            padding: 12,
            marginBottom: 10,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            boxShadow: 'inset 0 6px 18px rgba(255,255,255,0.45)',
          }}
        >
          {aquarium.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#e0f2fe', fontWeight: 700, fontSize: 13 }}>
              Bể cá đang trống!<br />
              <span style={{ fontSize: 11.5 }}>Hãy đi câu cá rồi bấm "🐠 Thả bể" để trưng bày khoe hàng xóm nhé.</span>
            </div>
          ) : (
            aquarium.map((f, idx) => (
              <div
                key={f.uid || idx}
                className="chibi-float"
                style={{
                  background: 'rgba(255,255,255,0.88)',
                  border: `2px solid ${f.color || '#0284c7'}`,
                  borderRadius: 12,
                  padding: '6px 10px',
                  textAlign: 'center',
                  minWidth: 96,
                }}
              >
                <div style={{ fontSize: 28, lineHeight: 1.1 }}>{f.icon}</div>
                <div style={{ fontSize: 11, fontWeight: 900, color: '#0f172a' }}>
                  {f.name} {f.isCrown ? '👑' : ''}
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: f.color || '#0284c7' }}>
                  {f.weight}kg · {f.rarity}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Danh sách quản lý bán cá trong bể */}
        {aquarium.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
            {aquarium.map((f) => (
              <div key={f.uid} style={rowStyle}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
                  {f.icon} {f.name} {f.isCrown ? '👑' : ''} ({f.weight}kg) — <span style={{ color: '#15803d' }}>{formatVND(f.sellPrice)}</span>
                </div>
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 480, maxHeight: '88vh', overflowY: 'auto', background: '#f0f9ff', border: '3px solid #38bdf8', borderRadius: 16, padding: 15, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #7dd3fc', background: '#e0f2fe', color: '#0369a1', fontWeight: 700, cursor: 'pointer' };
const rowStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #bae6fd', borderRadius: 9, padding: '6px 9px' };
