import React from 'react';

// Vẽ hình dạng cụ thể cho từng loài cá (hỗ trợ cả chế độ shadow=true làm bóng bơi dưới nước)
export default function FishSprite({ speciesId = 'crucian', size = 54, shadow = false, flip = false }) {
  const fillMain = (c) => (shadow ? 'rgba(2, 6, 23, 0.56)' : c);
  const strokeMain = shadow ? 'none' : '#0f172a';
  const sw = shadow ? 0 : 2.2;

  const renderBody = () => {
    switch (speciesId) {
      case 'shark':
        return (
          <g>
            {/* Vây lưng nhọn đặc trưng cá mập */}
            <polygon points="34,26 46,6 54,26" fill={fillMain('#64748b')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="40,46 50,58 55,44" fill={fillMain('#64748b')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            {/* Đuôi xẻ nhọn */}
            <polygon points="16,35 2,16 10,35 3,52" fill={fillMain('#475569')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            {/* Thân cá mập thuôn dài */}
            <path d="M14 35 Q40 16 74 32 Q62 46 14 35 Z" fill={fillMain('#94a3b8')} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                <path d="M24 38 Q48 45 70 34 L50 37 Z" fill="#f8fafc" />
                <circle cx="62" cy="30" r="2.6" fill="#0f172a" />
                <path d="M56 38 L66 36" stroke="#0f172a" strokeWidth="1.8" />
                <line x1="48" y1="30" x2="48" y2="36" stroke="#475569" strokeWidth="1.5" />
                <line x1="44" y1="30" x2="44" y2="36" stroke="#475569" strokeWidth="1.5" />
              </>
            )}
          </g>
        );
      case 'whale':
        return (
          <g>
            {/* Đuôi cá voi */}
            <path d="M16 38 Q4 26 2 22 Q12 30 18 34 Q8 44 2 48 Q12 44 18 40 Z" fill={fillMain('#0284c7')} stroke={strokeMain} strokeWidth={sw} />
            {/* Thân tròn to */}
            <path d="M16 38 C18 14, 72 14, 74 36 C74 50, 26 52, 16 38 Z" fill={fillMain('#38bdf8')} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                <path d="M36 46 Q56 49 72 40 Q56 40 36 46 Z" fill="#e0f2fe" />
                <circle cx="62" cy="33" r="3" fill="#0f172a" />
                <circle cx="61" cy="32" r="1" fill="#fff" />
                {/* Tia nước phun */}
                <path d="M52 16 Q48 6 42 8 M52 16 Q56 6 62 8" fill="none" stroke="#7dd3fc" strokeWidth="2.4" strokeLinecap="round" />
              </>
            )}
          </g>
        );
      case 'puffer':
        return (
          <g>
            <polygon points="16,34 4,25 4,43" fill={fillMain('#fbbf24')} stroke={strokeMain} strokeWidth={sw} />
            <circle cx="44" cy="34" r="22" fill={fillMain('#fde047')} stroke={strokeMain} strokeWidth={sw} />
            {/* Gai cá nóc */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={44 + Math.cos(rad) * 21}
                  y1={34 + Math.sin(rad) * 21}
                  x2={44 + Math.cos(rad) * 26}
                  y2={34 + Math.sin(rad) * 26}
                  stroke={fillMain('#ca8a04')}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              );
            })}
            {!shadow && (
              <>
                <ellipse cx="44" cy="43" rx="14" ry="8" fill="#fef9c3" />
                <circle cx="55" cy="29" r="3.2" fill="#0f172a" />
                <circle cx="54" cy="28" r="1.1" fill="#fff" />
                <circle cx="63" cy="35" r="2.2" fill="#f97316" />
              </>
            )}
          </g>
        );
      case 'squid':
        return (
          <g>
            {/* Xúc tu mực */}
            <path d="M26 30 Q12 24 4 28 M26 35 Q12 35 4 37 M26 40 Q12 46 6 48" fill="none" stroke={fillMain('#fb7185')} strokeWidth="3.5" strokeLinecap="round" />
            {/* Thân ống nhọn */}
            <path d="M24 26 L68 35 L24 44 Z" fill={fillMain('#fda4af')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="54,28 72,35 54,42" fill={fillMain('#f43f5e')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            {!shadow && (
              <>
                <circle cx="32" cy="32" r="2.8" fill="#0f172a" />
                <circle cx="32" cy="38" r="2.8" fill="#0f172a" />
              </>
            )}
          </g>
        );
      case 'lobster':
      case 'shrimp_king': {
        const isLobster = speciesId === 'lobster';
        const col = isLobster ? '#dc2626' : '#0ea5e9';
        return (
          <g>
            {/* Râu & 2 càng to */}
            <path d="M56 26 Q68 14 76 20 Q68 28 58 30" fill={fillMain(col)} stroke={strokeMain} strokeWidth={sw} />
            <path d="M56 44 Q68 56 76 50 Q68 42 58 40" fill={fillMain(col)} stroke={strokeMain} strokeWidth={sw} />
            {/* Đuôi xòe */}
            <polygon points="18,35 4,24 8,35 4,46" fill={fillMain(col)} stroke={strokeMain} strokeWidth={sw} />
            {/* Thân phân đốt */}
            <ellipse cx="40" cy="35" rx="22" ry="11" fill={fillMain(col)} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                <line x1="30" y1="25" x2="30" y2="45" stroke="#7f1d1d" strokeWidth="1.5" />
                <line x1="40" y1="24" x2="40" y2="46" stroke="#7f1d1d" strokeWidth="1.5" />
                <circle cx="55" cy="32" r="2.3" fill="#0f172a" />
              </>
            )}
          </g>
        );
      }
      case 'carp':
        return (
          <g>
            {/* Vây đuôi thướt tha cá chép vàng */}
            <path d="M20 35 Q4 16 6 35 Q4 54 20 35 Z" fill={fillMain('#f97316')} stroke={strokeMain} strokeWidth={sw} />
            <path d="M32 22 Q44 10 52 22 Z" fill={fillMain('#fb923c')} stroke={strokeMain} strokeWidth={sw} />
            <ellipse cx="44" cy="35" rx="24" ry="14" fill={fillMain('#facc15')} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                <path d="M36 28 Q44 35 36 42" fill="none" stroke="#ea580c" strokeWidth="2" />
                <circle cx="58" cy="32" r="2.8" fill="#0f172a" />
                <circle cx="57" cy="31" r="1" fill="#fff" />
                <path d="M67 37 Q73 41 70 44" fill="none" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" />
              </>
            )}
          </g>
        );
      case 'tuna':
        return (
          <g>
            <polygon points="18,35 4,18 11,35 4,52" fill={fillMain('#1e3a8a')} stroke={strokeMain} strokeWidth={sw} />
            <path d="M34 20 L48 10 L52 22 Z" fill={fillMain('#2563eb')} stroke={strokeMain} strokeWidth={sw} />
            <ellipse cx="44" cy="35" rx="27" ry="15" fill={fillMain('#3b82f6')} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                <path d="M22 39 Q46 49 68 38" fill="none" stroke="#e0f2fe" strokeWidth="5" opacity="0.85" />
                <circle cx="60" cy="31" r="2.8" fill="#0f172a" />
              </>
            )}
          </g>
        );
      default: {
        // crucian / tilapia
        const c = speciesId === 'tilapia' ? '#2dd4bf' : '#cbd5e1';
        return (
          <g>
            <polygon points="20,35 6,22 6,48" fill={fillMain(c)} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            <ellipse cx="44" cy="35" rx="22" ry="14" fill={fillMain(c)} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                <path d="M36 28 Q41 35 36 42" fill="none" stroke="#64748b" strokeWidth="1.8" />
                <circle cx="56" cy="31" r="2.6" fill="#0f172a" />
                <circle cx="55.3" cy="30.2" r="0.9" fill="#fff" />
              </>
            )}
          </g>
        );
      }
    }
  };

  return (
    <svg
      viewBox="0 0 80 68"
      width={size}
      height={Math.round(size * 0.85)}
      style={{ transform: flip ? 'scaleX(-1)' : undefined, display: 'inline-block' }}
      role="img"
      aria-label={speciesId}
    >
      {renderBody()}
    </svg>
  );
}
