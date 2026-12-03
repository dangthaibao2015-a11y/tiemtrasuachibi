import React from 'react';
import { GAME_CONSTANTS, formatVND } from '../data/gameConfig';

export default function MilkTeaDispenser({
  flavor,
  unlocked,
  tankLeft,
  activePouring,
  autoPour = false,
  highlightHint = false,
  onStartPour,
  onStopPour,
  onRefillTank,
}) {
  const isEmpty = tankLeft <= 0;
  const tankPercent = Math.round((tankLeft / GAME_CONSTANTS.TANK_MAX_USES) * 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%', minWidth: 0 }}>
      <button
        className={`hold-btn ${highlightHint && unlocked && !isEmpty ? 'pulse-hint' : ''}`}
        disabled={!unlocked || isEmpty}
        onPointerDown={(e) => {
          if (!unlocked || isEmpty) return;
          e.preventDefault();
          onStartPour(flavor.id, autoPour);
        }}
        onPointerUp={onStopPour}
        onPointerLeave={onStopPour}
        onPointerCancel={onStopPour}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 3px 4px',
          borderRadius: 11,
          border: activePouring
            ? '2.5px solid #ea580c'
            : highlightHint && unlocked && !isEmpty
            ? '2.5px solid #f97316'
            : isEmpty
            ? '2px solid #ef4444'
            : '2px solid #cbd5e1',
          background: unlocked
            ? activePouring
              ? '#ffedd5'
              : isEmpty
              ? '#fef2f2'
              : 'linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)'
            : '#e2e8f0',
          cursor: unlocked && !isEmpty ? 'pointer' : 'not-allowed',
          width: '100%',
        }}
      >
        <svg viewBox="0 0 80 84" width="48" height="52" role="img" aria-label={flavor.name}>
          <rect x="20" y="6" width="40" height="8" rx="3" fill="#94a3b8" stroke="#334155" strokeWidth="2.2" />
          <rect x="33" y="2" width="14" height="5" rx="2" fill="#64748b" stroke="#334155" strokeWidth="1.8" />
          <rect x="16" y="14" width="48" height="48" rx="8" fill={unlocked ? '#f8fafc' : '#cbd5e1'} stroke="#334155" strokeWidth="2.5" />
          {unlocked && tankLeft > 0 && (
            <rect
              x="19"
              y={17 + ((100 - tankPercent) / 100) * 42}
              width="42"
              height={(tankPercent / 100) * 42}
              rx="4"
              fill={flavor.color}
              opacity="0.94"
              className={activePouring ? 'liquid-wave' : ''}
            />
          )}
          <path d="M22 62 L18 74 L62 74 L58 62 Z" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
          <rect x="35" y="55" width="10" height="10" rx="2" fill="#475569" stroke="#1e293b" strokeWidth="1.8" />
          <rect x="37" y="63" width="6" height="10" rx="2" fill={activePouring ? '#ea580c' : '#1e293b'} />
          <line x1="40" y1="55" x2={activePouring ? '50' : '40'} y2={activePouring ? '49' : '47'} stroke="#dc2626" strokeWidth="3.2" strokeLinecap="round" />
          {activePouring && <line x1="40" y1="73" x2="40" y2="83" stroke={flavor.color} strokeWidth="5.5" strokeLinecap="round" />}
          {!unlocked && <text x="40" y="45" textAnchor="middle" fontSize="18">🔒</text>}
        </svg>

        <div style={{ fontSize: 10, fontWeight: 800, color: '#431407', marginTop: 1, textAlign: 'center', lineHeight: 1.15 }}>
          {flavor.short}
        </div>
        <div
          style={{
            fontSize: 9,
            marginTop: 2,
            padding: '1px 5px',
            borderRadius: 99,
            background: activePouring ? '#ea580c' : unlocked && !isEmpty ? '#ffedd5' : 'transparent',
            color: activePouring ? '#fff' : isEmpty ? '#dc2626' : '#9a3412',
            fontWeight: 800,
          }}
        >
          {unlocked ? (isEmpty ? 'Hết!' : activePouring ? 'Đang rót' : autoPour ? `Bấm rót 70% (${tankLeft})` : `Đè rót (${tankLeft})`) : `Ngày ${flavor.unlockDay}`}
        </div>
      </button>

      {unlocked && isEmpty && (
        <button
          onClick={() => onRefillTank(flavor.id)}
          style={{ padding: '4px 4px', borderRadius: 7, border: 'none', background: '#ea580c', color: '#fff', fontSize: 9.5, fontWeight: 800, cursor: 'pointer' }}
        >
          🫖 Ủ mới ({formatVND(GAME_CONSTANTS.REFILL_TANK_COST)})
        </button>
      )}
    </div>
  );
}
