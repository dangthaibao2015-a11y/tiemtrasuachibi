import React from 'react';
import { FLAVORS, GAME_CONSTANTS } from '../data/gameConfig';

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

  // Tọa độ vùng bên trong ly: y từ 64 (100%) đến 210 (0%)
  const cupTopY = 64;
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

  const hasPearl = toppings.includes('pearl');
  const hasPudding = toppings.includes('pudding');
  const hasCheeseJelly = toppings.includes('cheese_jelly');
  const hasCreamCheese = toppings.includes('cream_cheese');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg viewBox="0 0 210 235" width="195" height="215" role="img" aria-label="Ly trà sữa đang pha">
        <defs>
          <clipPath id="cupInnerClip">
            <polygon points="48,64 162,64 146,210 64,210" />
          </clipPath>
        </defs>

        {/* Dòng trà sữa đang chảy từ vòi xuống */}
        {isPouring && (
          <rect
            x="100"
            y="8"
            width="10"
            height={Math.max(20, liquidTopY - 6)}
            rx="5"
            fill={flavor.color}
            opacity="0.92"
          />
        )}

        {/* Ống hút to hút trân châu */}
        <polygon
          points="126,18 140,21 118,204 106,202"
          fill="#fb7185"
          stroke="#431407"
          strokeWidth="2.5"
          opacity="0.9"
        />

        {/* Nội dung bên trong ly (đã clip theo dáng ly) */}
        <g clipPath="url(#cupInnerClip)">
          {/* Nền ly mờ */}
          <rect x="40" y="60" width="130" height="155" fill="rgba(255,255,255,0.65)" />

          {/* Mực trà sữa */}
          {clampedFill > 0 && (
            <g>
              <rect
                x="40"
                y={liquidTopY}
                width="130"
                height={liquidHeight + 4}
                fill={flavor.color}
              />
              {/* Bề mặt sóng nhẹ */}
              <ellipse cx="105" cy={liquidTopY} rx="58" ry="5" fill={flavor.darkColor} opacity="0.45" />

              {/* Vệt đường đen nếu là Sữa Tươi Đường Đen */}
              {flavorId === 'brown_sugar' && (
                <g opacity="0.72">
                  <path d="M52 135 Q68 150 58 175 Q74 188 64 208" fill="none" stroke="#582f0e" strokeWidth="6" strokeLinecap="round" />
                  <path d="M150 128 Q134 152 142 178 Q128 192 136 208" fill="none" stroke="#582f0e" strokeWidth="6" strokeLinecap="round" />
                  <path d="M98 155 Q110 172 100 198" fill="none" stroke="#7f4f24" strokeWidth="5" strokeLinecap="round" />
                </g>
              )}
            </g>
          )}

          {/* Topping 1: Trân châu đen dưới đáy ly */}
          {hasPearl && (
            <g>
              {[
                [74, 202], [86, 203], [98, 201], [110, 203], [122, 202], [134, 201],
                [80, 192], [93, 193], [105, 191], [118, 193], [129, 192],
                [88, 183], [102, 184], [115, 183],
              ].map(([cx, cy], i) => (
                <g key={i}>
                  <circle cx={cx} cy={cy} r="5.5" fill="#18181b" stroke="#09090b" strokeWidth="1" />
                  <circle cx={cx - 1.5} cy={cy - 1.5} r="1.4" fill="#71717a" />
                </g>
              ))}
            </g>
          )}

          {/* Topping 2: Pudding trứng vàng mịn */}
          {hasPudding && (
            <g>
              <path
                d="M72 176 L96 176 L100 192 L68 192 Z"
                fill="#facc15"
                stroke="#ca8a04"
                strokeWidth="1.6"
              />
              <path
                d="M108 170 L132 170 L136 186 L104 186 Z"
                fill="#fde047"
                stroke="#ca8a04"
                strokeWidth="1.6"
              />
            </g>
          )}

          {/* Topping 3: Thạch phô mai vuông */}
          {hasCheeseJelly && (
            <g>
              {[
                [72, 146, -12],
                [100, 152, 15],
                [124, 142, -8],
                [88, 162, 8],
              ].map(([x, y, rot], idx) => (
                <g key={idx} transform={`translate(${x}, ${y}) rotate(${rot})`}>
                  <rect width="16" height="16" rx="3" fill="#fef08a" stroke="#eab308" strokeWidth="1.8" />
                  <rect x="4" y="4" width="8" height="8" rx="1.5" fill="#f59e0b" opacity="0.85" />
                </g>
              ))}
            </g>
          )}

          {/* Viên đá theo mức 1 / 2 / 3 */}
          {iceLevel > 0 && (
            <g>
              {Array.from({ length: iceLevel * 3 }).map((_, i) => {
                const col = i % 3;
                const row = Math.floor(i / 3);
                const baseY = Math.min(148, Math.max(78, liquidTopY + 6)) + row * 18;
                const x = 66 + col * 28 + (row % 2) * 5;
                return (
                  <rect
                    key={i}
                    x={x}
                    y={baseY}
                    width="18"
                    height="16"
                    rx="4"
                    fill="rgba(224, 242, 254, 0.85)"
                    stroke="#7dd3fc"
                    strokeWidth="1.8"
                    transform={`rotate(${(i % 2 === 0 ? 1 : -1) * 10} ${x + 9} ${baseY + 8})`}
                  />
                );
              })}
            </g>
          )}

          {/* Topping 4: Lớp Kem Cheese bồng bềnh trên mặt */}
          {hasCreamCheese && (
            <g>
              <path
                d={`M42 ${Math.min(180, Math.max(66, liquidTopY - 12))} Q65 ${Math.min(172, Math.max(60, liquidTopY - 22))} 88 ${Math.min(180, Math.max(66, liquidTopY - 12))} Q112 ${Math.min(172, Math.max(60, liquidTopY - 22))} 136 ${Math.min(180, Math.max(66, liquidTopY - 12))} Q155 ${Math.min(172, Math.max(60, liquidTopY - 20))} 168 ${Math.min(180, Math.max(66, liquidTopY - 10))} L168 ${Math.min(198, Math.max(82, liquidTopY + 10))} L42 ${Math.min(198, Math.max(82, liquidTopY + 10))} Z`}
                fill="#fffbeb"
                stroke="#fde68a"
                strokeWidth="2"
              />
            </g>
          )}
        </g>

        {/* Vùng vạch chuẩn 70% bên hông ly */}
        <rect
          x="166"
          y={zoneTopY}
          width="10"
          height={zoneBottomY - zoneTopY}
          rx="3"
          fill={inTargetZone ? '#22c55e' : '#86efac'}
          stroke="#15803d"
          strokeWidth="1.5"
        />
        <line x1="156" y1={idealY} x2="180" y2={idealY} stroke="#15803d" strokeWidth="2" strokeDasharray="3 2" />
        <text x="182" y={idealY + 4} fontSize="10" fontWeight="800" fill="#15803d">
          70%
        </text>

        {/* Khung ly trong suốt & Nắp vòm dễ thương */}
        <polygon
          points="48,64 162,64 146,210 64,210"
          fill="none"
          stroke="#431407"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <rect x="42" y="56" width="126" height="10" rx="5" fill="#fed7aa" stroke="#431407" strokeWidth="3" />

        {/* Mặt cười kawaii trên thân ly */}
        <circle cx="94" cy="136" r="3" fill="#431407" opacity="0.7" />
        <circle cx="116" cy="136" r="3" fill="#431407" opacity="0.7" />
        <path d="M99 142 Q105 148 111 142" fill="none" stroke="#431407" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      </svg>

      {/* Thanh hiển thị % mực rót */}
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          padding: '4px 10px',
          borderRadius: 99,
          background: inTargetZone ? '#dcfce7' : clampedFill > maxZone ? '#fee2e2' : '#ffedd5',
          color: inTargetZone ? '#15803d' : clampedFill > maxZone ? '#b91c1c' : '#9a3412',
          border: '1px solid currentColor',
        }}
      >
        Mực trà sữa: {Math.round(clampedFill)}% {inTargetZone ? '✓ Chuẩn 70%!' : clampedFill > maxZone ? '(Lố mức!)' : '(Cần 65–75%)'}
      </div>
    </div>
  );
}
