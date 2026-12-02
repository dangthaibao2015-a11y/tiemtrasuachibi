import React from 'react';
import { FLAVORS, GAME_CONSTANTS, TOPPINGS } from '../data/gameConfig';

// Ly trà sữa thu gọn để không chiếm diện tích, thao tác nhanh
export default function MilkTeaCup({
  flavorId = 'classic',
  fillPercent = 0,
  iceLevel = 0,
  toppings = [],
  isPouring = false,
  smoothTap = false,
}) {
  const flavor = FLAVORS[flavorId] || FLAVORS.classic;
  const clampedFill = Math.max(0, Math.min(100, fillPercent));

  const cupTopY = 58;
  const cupBottomY = 198;
  const cupHeight = cupBottomY - cupTopY;
  const liquidHeight = (clampedFill / 100) * cupHeight;
  const liquidTopY = cupBottomY - liquidHeight;

  const minZone = smoothTap ? GAME_CONSTANTS.TARGET_POUR_MIN - 3 : GAME_CONSTANTS.TARGET_POUR_MIN;
  const maxZone = smoothTap ? GAME_CONSTANTS.TARGET_POUR_MAX + 3 : GAME_CONSTANTS.TARGET_POUR_MAX;

  const zoneTopY = cupBottomY - (maxZone / 100) * cupHeight;
  const zoneBottomY = cupBottomY - (minZone / 100) * cupHeight;
  const idealY = cupBottomY - (GAME_CONSTANTS.TARGET_POUR_IDEAL / 100) * cupHeight;
  const inTargetZone = clampedFill >= minZone && clampedFill <= maxZone;

  const hasCreamTop = toppings.includes('cream_cheese') || toppings.includes('brulee');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      <svg viewBox="0 0 190 212" width="132" height="148" role="img" aria-label="Ly đồ uống đang pha">
        <defs>
          <clipPath id="cupInnerClipV5">
            <polygon points="42,58 148,58 134,198 56,198" />
          </clipPath>
        </defs>

        {isPouring && (
          <rect x="90" y="4" width="10" height={Math.max(18, liquidTopY - 2)} rx="5" fill={flavor.color} opacity="0.92" />
        )}

        <polygon points="116,12 128,15 108,194 98,192" fill="#fb7185" stroke="#431407" strokeWidth="2.5" opacity="0.9" />

        <g clipPath="url(#cupInnerClipV5)">
          <rect x="34" y="54" width="124" height="148" fill="rgba(255,255,255,0.72)" />

          {clampedFill > 0 && (
            <g>
              {flavor.layerBottomColor ? (
                <>
                  <rect x="34" y={liquidTopY + liquidHeight * 0.45} width="124" height={liquidHeight * 0.58} fill={flavor.layerBottomColor} />
                  <rect x="34" y={liquidTopY} width="124" height={liquidHeight * 0.48} fill={flavor.color} />
                </>
              ) : (
                <rect x="34" y={liquidTopY} width="124" height={liquidHeight + 4} fill={flavor.color} />
              )}
              <ellipse cx="95" cy={liquidTopY} rx="52" ry="4.5" fill={flavor.darkColor} opacity="0.4" />

              {flavorId === 'brown_sugar' && (
                <g opacity="0.72">
                  <path d="M46 124 Q60 144 52 168 Q66 180 56 196" fill="none" stroke="#582f0e" strokeWidth="5.5" strokeLinecap="round" />
                  <path d="M138 120 Q124 146 132 170 Q118 184 126 196" fill="none" stroke="#582f0e" strokeWidth="5.5" strokeLinecap="round" />
                </g>
              )}
            </g>
          )}

          {/* Vạch chuẩn nằm ngang xuyên thân ly */}
          <rect x="34" y={zoneTopY} width="124" height={zoneBottomY - zoneTopY} fill={inTargetZone ? 'rgba(34, 197, 94, 0.25)' : 'rgba(34, 197, 94, 0.14)'} />
          <line x1="34" y1={idealY} x2="156" y2={idealY} stroke="#15803d" strokeWidth="2.2" strokeDasharray="6 4" />

          {/* Topping trong ly */}
          {toppings.map((tid, idx) => {
            const t = TOPPINGS.find((x) => x.id === tid);
            if (!t || tid === 'cream_cheese' || tid === 'brulee') return null;
            const yPos = 186 - (idx % 4) * 19;
            const xOff = idx % 2 === 0 ? -10 : 10;
            return (
              <g key={tid}>
                <text x={74 + xOff} y={yPos} fontSize="17" textAnchor="middle">{t.icon}</text>
                <text x={110 + xOff * 0.4} y={yPos - 4} fontSize="17" textAnchor="middle">{t.icon}</text>
                <text x={94} y={yPos + 4} fontSize="15" textAnchor="middle">{t.icon}</text>
              </g>
            );
          })}

          {/* Viên đá */}
          {iceLevel > 0 && (
            <g>
              {Array.from({ length: iceLevel * 3 }).map((_, i) => {
                const col = i % 3;
                const row = Math.floor(i / 3);
                const baseY = Math.min(138, Math.max(70, liquidTopY + 5)) + row * 16;
                const x = 58 + col * 26 + (row % 2) * 4;
                return (
                  <rect
                    key={i}
                    x={x}
                    y={baseY}
                    width="16"
                    height="14"
                    rx="3.5"
                    fill="rgba(224, 242, 254, 0.85)"
                    stroke="#7dd3fc"
                    strokeWidth="1.5"
                    transform={`rotate(${(i % 2 === 0 ? 1 : -1) * 10} ${x + 8} ${baseY + 7})`}
                  />
                );
              })}
            </g>
          )}

          {/* Lớp kem trên mặt */}
          {hasCreamTop && (
            <path
              d={`M36 ${Math.min(168, Math.max(62, liquidTopY - 9))} Q58 ${Math.min(160, Math.max(54, liquidTopY - 18))} 80 ${Math.min(168, Math.max(62, liquidTopY - 9))} Q104 ${Math.min(160, Math.max(54, liquidTopY - 18))} 126 ${Math.min(168, Math.max(62, liquidTopY - 9))} Q144 ${Math.min(160, Math.max(56, liquidTopY - 16))} 156 ${Math.min(168, Math.max(62, liquidTopY - 7))} L156 ${Math.min(186, Math.max(78, liquidTopY + 10))} L36 ${Math.min(186, Math.max(78, liquidTopY + 10))} Z`}
              fill={toppings.includes('brulee') ? '#fde047' : '#fffbeb'}
              stroke="#fde68a"
              strokeWidth="2"
            />
          )}
        </g>

        <polygon points="42,58 148,58 134,198 56,198" fill="none" stroke="#431407" strokeWidth="3.2" strokeLinejoin="round" />
        <rect x="36" y="51" width="118" height="9" rx="4.5" fill="#fed7aa" stroke="#431407" strokeWidth="2.8" />
        <circle cx="84" cy="128" r="2.8" fill="#431407" opacity="0.65" />
        <circle cx="106" cy="128" r="2.8" fill="#431407" opacity="0.65" />
        <path d="M89 134 Q95 140 101 134" fill="none" stroke="#431407" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      </svg>

      {/* THANH VẠCH NẰM NGANG GỌN */}
      <div style={{ width: '100%', maxWidth: 180, marginTop: 2 }}>
        <div style={{ position: 'relative', height: 13, background: '#ffedd5', borderRadius: 99, border: '2px solid #9a3412', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${minZone}%`, width: `${maxZone - minZone}%`, background: 'rgba(34, 197, 94, 0.35)', borderLeft: '2px dashed #15803d', borderRight: '2px dashed #15803d', zIndex: 2 }} />
          <div style={{ height: '100%', width: `${clampedFill}%`, background: inTargetZone ? '#22c55e' : clampedFill > maxZone ? '#ef4444' : '#f97316', transition: 'width 0.04s linear' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 800, marginTop: 2, color: inTargetZone ? '#15803d' : clampedFill > maxZone ? '#b91c1c' : '#9a3412' }}>
          <span>0%</span>
          <span>{Math.round(clampedFill)}% {inTargetZone ? '✓ Chuẩn' : '(70%)'}</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}
