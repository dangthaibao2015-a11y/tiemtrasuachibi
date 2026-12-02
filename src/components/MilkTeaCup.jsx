import React from 'react';
import { FLAVORS, GAME_CONSTANTS, TOPPINGS } from '../data/gameConfig';

export default function MilkTeaCup({
  size = 'M',
  flavorId = 'classic',
  fillPercent = 0,
  iceLevel = 0,
  toppings = [],
  torched = false,
  lidType = 'none', // 'none' | 'seal' | 'dome'
  isPouring = false,
  smoothTap = false,
}) {
  const flavor = FLAVORS[flavorId] || FLAVORS.classic;
  const clampedFill = Math.max(0, Math.min(100, fillPercent));

  const cupTopY = size === 'L' ? 54 : 68;
  const cupBottomY = 210;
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
  const hasOreo = toppings.includes('oreo');
  const cupPoly = size === 'L' ? '44,54 166,54 148,210 62,210' : '50,68 160,68 145,210 65,210';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      <svg viewBox="0 0 210 232" width="188" height="208" role="img" aria-label="Ly đồ uống đang pha">
        <defs>
          <clipPath id="cupInnerClipV4">
            <polygon points={cupPoly} />
          </clipPath>
        </defs>

        {isPouring && (
          <rect x="100" y="4" width="10" height={Math.max(20, liquidTopY - 2)} rx="5" fill={flavor.color} opacity="0.92" />
        )}

        {/* Ống hút */}
        <polygon points="126,14 140,17 118,204 106,202" fill="#fb7185" stroke="#431407" strokeWidth="2.5" opacity="0.9" />

        {/* Nắp cầu trong suốt nếu chọn Nắp cầu */}
        {lidType === 'dome' && (
          <path
            d={size === 'L' ? 'M42 54 C46 14, 164 14, 168 54 Z' : 'M48 68 C52 28, 158 28, 162 68 Z'}
            fill="rgba(255,255,255,0.45)"
            stroke="#431407"
            strokeWidth="3"
          />
        )}

        <g clipPath="url(#cupInnerClipV4)">
          <rect x="40" y="50" width="132" height="165" fill="rgba(255,255,255,0.72)" />

          {/* Mực nước & phân tầng (Matcha Latte / Cà Phê Muối / Đường Đen) */}
          {clampedFill > 0 && (
            <g>
              {flavor.layerBottomColor ? (
                <>
                  <rect x="40" y={liquidTopY + liquidHeight * 0.45} width="132" height={liquidHeight * 0.58} fill={flavor.layerBottomColor} />
                  <rect x="40" y={liquidTopY} width="132" height={liquidHeight * 0.48} fill={flavor.color} />
                </>
              ) : (
                <rect x="40" y={liquidTopY} width="132" height={liquidHeight + 4} fill={flavor.color} />
              )}
              <ellipse cx="105" cy={liquidTopY} rx="58" ry="5" fill={flavor.darkColor} opacity="0.4" />

              {flavorId === 'brown_sugar' && (
                <g opacity="0.72">
                  <path d="M52 130 Q68 150 58 175 Q74 188 64 208" fill="none" stroke="#582f0e" strokeWidth="6" strokeLinecap="round" />
                  <path d="M150 124 Q134 152 142 178 Q128 192 136 208" fill="none" stroke="#582f0e" strokeWidth="6" strokeLinecap="round" />
                </g>
              )}
            </g>
          )}

          {/* Vạch chuẩn nằm ngang xuyên thân ly */}
          <rect x="40" y={zoneTopY} width="132" height={zoneBottomY - zoneTopY} fill={inTargetZone ? 'rgba(34, 197, 94, 0.25)' : 'rgba(34, 197, 94, 0.13)'} />
          <line x1="40" y1={idealY} x2="170" y2={idealY} stroke="#15803d" strokeWidth="2.2" strokeDasharray="6 4" />

          {/* Hiển thị trực quan các topping đã thả vào ly */}
          {toppings.map((tid, idx) => {
            const t = TOPPINGS.find((x) => x.id === tid);
            if (!t) return null;
            if (tid === 'cream_cheese' || tid === 'brulee') return null;
            const yPos = 196 - (idx % 4) * 20;
            const xOffset = (idx % 2 === 0 ? -12 : 12);
            return (
              <g key={tid}>
                <text x={82 + xOffset} y={yPos} fontSize="18" textAnchor="middle">{t.icon}</text>
                <text x={118 + xOffset * 0.5} y={yPos - 4} fontSize="18" textAnchor="middle">{t.icon}</text>
                <text x={100} y={yPos + 4} fontSize="16" textAnchor="middle">{t.icon}</text>
              </g>
            );
          })}

          {/* Viên đá */}
          {iceLevel > 0 && (
            <g>
              {Array.from({ length: iceLevel * 3 }).map((_, i) => {
                const col = i % 3;
                const row = Math.floor(i / 3);
                const baseY = Math.min(146, Math.max(cupTopY + 12, liquidTopY + 6)) + row * 17;
                const x = 66 + col * 28 + (row % 2) * 5;
                return (
                  <rect
                    key={i}
                    x={x}
                    y={baseY}
                    width="17"
                    height="15"
                    rx="4"
                    fill="rgba(224, 242, 254, 0.85)"
                    stroke="#7dd3fc"
                    strokeWidth="1.6"
                    transform={`rotate(${(i % 2 === 0 ? 1 : -1) * 10} ${x + 8} ${baseY + 7})`}
                  />
                );
              })}
            </g>
          )}

          {/* Lớp Kem Cheese / Kem trứng nướng trên mặt */}
          {hasCreamTop && (
            <g>
              <path
                d={`M42 ${Math.min(176, Math.max(cupTopY + 4, liquidTopY - 10))} Q65 ${Math.min(168, Math.max(cupTopY - 4, liquidTopY - 20))} 88 ${Math.min(176, Math.max(cupTopY + 4, liquidTopY - 10))} Q112 ${Math.min(168, Math.max(cupTopY - 4, liquidTopY - 20))} 136 ${Math.min(176, Math.max(cupTopY + 4, liquidTopY - 10))} Q155 ${Math.min(168, Math.max(cupTopY - 2, liquidTopY - 18))} 168 ${Math.min(176, Math.max(cupTopY + 4, liquidTopY - 8))} L168 ${Math.min(194, Math.max(cupTopY + 20, liquidTopY + 10))} L42 ${Math.min(194, Math.max(cupTopY + 20, liquidTopY + 10))} Z`}
                fill={toppings.includes('brulee') ? (torched ? '#d97706' : '#fef08a') : '#fffbeb'}
                stroke={torched ? '#92400e' : '#fde68a'}
                strokeWidth="2"
              />
              {hasOreo && (
                <text x="105" y={Math.min(182, Math.max(cupTopY + 14, liquidTopY))} fontSize="15" textAnchor="middle">
                  🍪🍪🍪
                </text>
              )}
            </g>
          )}
        </g>

        {/* Khung ly */}
        <polygon points={cupPoly} fill="none" stroke="#431407" strokeWidth="3.5" strokeLinejoin="round" />

        {/* Miệng ly / Màng dập kín */}
        <rect
          x={size === 'L' ? 38 : 44}
          y={cupTopY - 6}
          width={size === 'L' ? 134 : 122}
          height="9"
          rx="4"
          fill={lidType === 'seal' ? '#22c55e' : lidType === 'dome' ? '#38bdf8' : '#fed7aa'}
          stroke="#431407"
          strokeWidth="2.8"
        />

        {/* Badge Size trên thân ly */}
        <circle cx="105" cy="142" r="14" fill="rgba(255,255,255,0.75)" />
        <text x="105" y="147" textAnchor="middle" fontSize="13" fontWeight="900" fill="#431407">
          {size}
        </text>
      </svg>

      {/* THANH MỨC VẠCH NẰM NGANG */}
      <div style={{ width: '100%', maxWidth: 230, marginTop: 2 }}>
        <div
          style={{
            position: 'relative',
            height: 15,
            background: '#ffedd5',
            borderRadius: 99,
            border: '2px solid #9a3412',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${minZone}%`,
              width: `${maxZone - minZone}%`,
              background: 'rgba(34, 197, 94, 0.35)',
              borderLeft: '2px dashed #15803d',
              borderRight: '2px dashed #15803d',
              zIndex: 2,
            }}
          />
          <div
            style={{
              height: '100%',
              width: `${clampedFill}%`,
              background: inTargetZone ? '#22c55e' : clampedFill > maxZone ? '#ef4444' : '#f97316',
              transition: 'width 0.04s linear',
            }}
          />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11,
            fontWeight: 800,
            marginTop: 2,
            color: inTargetZone ? '#15803d' : clampedFill > maxZone ? '#b91c1c' : '#9a3412',
          }}
        >
          <span>0%</span>
          <span>
            {Math.round(clampedFill)}% {inTargetZone ? '✓ Chuẩn!' : clampedFill > maxZone ? 'Lố vạch!' : '(Vạch 70%)'}
          </span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}
