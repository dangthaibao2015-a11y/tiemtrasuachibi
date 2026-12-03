import React, { useState } from 'react';
import { AVATAR_OPTIONS, createInitialAvatar } from '../data/gameConfig';
import { sound } from '../utils/sound';
import ChibiAvatar from './ChibiAvatar';

export default function AvatarModal({ avatar, onSave, onClose }) {
  const [draft, setDraft] = useState(() => ({ ...createInitialAvatar('male'), ...(avatar || {}) }));

  const update = (patch) => {
    sound.playTopping();
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>👗 Tủ Đồ & Tạo Nhân Vật</h2>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#fff', border: '2px solid #fed7aa', borderRadius: 14, padding: 10, marginBottom: 10 }}>
          <ChibiAvatar avatar={draft} size={108} />
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            {AVATAR_OPTIONS.genders.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => update({ gender: g.id, hairStyle: g.id === 'female' ? 'long' : 'short', outfit: g.id === 'female' ? 'dress' : 'apron' })}
                style={{
                  padding: '5px 14px',
                  borderRadius: 9,
                  border: draft.gender === g.id ? '2px solid #ea580c' : '1px solid #fdba74',
                  background: draft.gender === g.id ? '#ffedd5' : '#fff',
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 260, overflowY: 'auto', marginBottom: 10 }}>
          <Section label="💇 Kiểu tóc">
            {AVATAR_OPTIONS.hairStyles.map((h) => (
              <Chip key={h.id} active={draft.hairStyle === h.id} onClick={() => update({ hairStyle: h.id })}>{h.label}</Chip>
            ))}
          </Section>

          <Section label="🎨 Màu tóc">
            {AVATAR_OPTIONS.hairColors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => update({ hairColor: c })}
                style={{ width: 24, height: 24, borderRadius: 99, background: c, border: draft.hairColor === c ? '3px solid #ea580c' : '2px solid #fff', boxShadow: '0 1px 4px rgba(0,0,0,0.25)', cursor: 'pointer' }}
              />
            ))}
          </Section>

          <Section label="👀 Khuôn mặt (Mắt & Miệng)">
            {AVATAR_OPTIONS.eyeStyles.map((e) => (
              <Chip key={e.id} active={draft.eyeStyle === e.id} onClick={() => update({ eyeStyle: e.id })}>{e.label}</Chip>
            ))}
            {AVATAR_OPTIONS.mouthStyles.map((m) => (
              <Chip key={m.id} active={draft.mouthStyle === m.id} onClick={() => update({ mouthStyle: m.id })}>{m.label}</Chip>
            ))}
          </Section>

          <Section label="👕 Trang phục">
            {AVATAR_OPTIONS.outfits.map((o) => (
              <Chip key={o.id} active={draft.outfit === o.id} onClick={() => update({ outfit: o.id })}>{o.label}</Chip>
            ))}
          </Section>

          <Section label="🎩 Nón / Phụ kiện">
            {AVATAR_OPTIONS.hats.map((h) => (
              <Chip key={h.id} active={draft.hat === h.id} onClick={() => update({ hat: h.id })}>{h.label}</Chip>
            ))}
          </Section>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playWin();
            onSave(draft);
            onClose();
          }}
          style={{ width: '100%', padding: 11, borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 900, fontSize: 14, cursor: 'pointer' }}
        >
          ✅ Lưu Nhân Vật
        </button>
      </div>
    </div>
  );
}

function Section({ label, children }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: 10, padding: 8 }}>
      <div style={{ fontSize: 11.5, fontWeight: 800, color: '#9a3412', marginBottom: 5 }}>{label}</div>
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

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 64 };
const modalStyle = { width: '100%', maxWidth: 460, maxHeight: '90vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 14, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
