import React from 'react';

// Vẽ hình dạng cụ thể cho từng loài cá nước ngọt & nước mặn (hỗ trợ cả chế độ shadow=true)
export default function FishSprite({ speciesId = 'crucian', size = 54, shadow = false, flip = false }) {
  const fillMain = (c) => (shadow ? 'rgba(2, 6, 23, 0.58)' : c);
  const strokeMain = shadow ? 'none' : '#0f172a';
  const sw = shadow ? 0 : 2.2;

  const renderBody = () => {
    switch (speciesId) {
      case 'crocodile':
        return (
          <g>
            {/* Gai lưng cá sấu */}
            <polygon points="20,28 24,20 28,28 33,19 38,28 43,20 48,28" fill={fillMain('#15803d')} stroke={strokeMain} strokeWidth={sw * 0.8} strokeLinejoin="round" />
            {/* Đuôi cá sấu vẫy */}
            <path d="M18 36 L2 28 L6 37 L2 45 L18 40 Z" fill={fillMain('#166534')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            {/* Thân & Mõm dài cá sấu */}
            <path d="M16 34 Q42 26 76 33 L76 41 Q44 45 16 40 Z" fill={fillMain('#22c55e')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            {/* 4 chân ngắn */}
            <rect x="24" y="40" width="6" height="8" rx="2" fill={fillMain('#15803d')} stroke={strokeMain} strokeWidth={sw * 0.8} />
            <rect x="52" y="40" width="6" height="8" rx="2" fill={fillMain('#15803d')} stroke={strokeMain} strokeWidth={sw * 0.8} />
            {!shadow && (
              <>
                {/* Mắt lồi đặc trưng cá sấu + răng trắng */}
                <circle cx="56" cy="29" r="3.6" fill="#facc15" stroke="#0f172a" strokeWidth="1.5" />
                <circle cx="56.5" cy="29" r="1.4" fill="#0f172a" />
                <polygon points="62,36 64,39 66,36 68,39 70,36 72,39" fill="#ffffff" />
              </>
            )}
          </g>
        );
      case 'arowana':
        return (
          <g>
            <polygon points="18,34 4,20 9,34 4,48" fill={fillMain('#f59e0b')} stroke={strokeMain} strokeWidth={sw} />
            <path d="M16 34 Q44 20 74 34 Q46 48 16 34 Z" fill={fillMain('#fbbf24')} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                {/* 2 râu rồng */}
                <path d="M72 34 Q78 28 76 23 M72 36 Q78 41 75 45" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                <circle cx="62" cy="31" r="2.6" fill="#0f172a" />
              </>
            )}
          </g>
        );
      case 'ray':
        return (
          <g>
            {/* Đuôi roi dài cá đuối */}
            <path d="M18 35 Q8 32 2 26" fill="none" stroke={fillMain('#475569')} strokeWidth="2.6" strokeLinecap="round" />
            {/* Cánh cá đuối hình thoi rộng */}
            <path d="M16 35 Q42 12 72 35 Q42 58 16 35 Z" fill={fillMain('#6366f1')} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                <circle cx="36" cy="29" r="2.2" fill="#e0e7ff" />
                <circle cx="46" cy="39" r="2.2" fill="#e0e7ff" />
                <circle cx="54" cy="28" r="2.2" fill="#e0e7ff" />
                <circle cx="58" cy="34" r="2.4" fill="#0f172a" />
              </>
            )}
          </g>
        );
      case 'clownfish':
        return (
          <g>
            <polygon points="20,34 7,24 7,44" fill={fillMain('#f97316')} stroke={strokeMain} strokeWidth={sw} />
            <ellipse cx="44" cy="34" rx="22" ry="14" fill={fillMain('#f97316')} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                <path d="M36 21 L34 47 M50 21 L48 47" stroke="#ffffff" strokeWidth="4.2" />
                <circle cx="56" cy="31" r="2.5" fill="#0f172a" />
                <circle cx="55.3" cy="30.2" r="0.9" fill="#fff" />
              </>
            )}
          </g>
        );
      case 'catfish':
      case 'mackerel': {
        const mainCol = speciesId === 'catfish' ? '#64748b' : '#0284c7';
        return (
          <g>
            <polygon points="18,35 5,22 10,35 5,48" fill={fillMain(mainCol)} stroke={strokeMain} strokeWidth={sw} />
            <ellipse cx="44" cy="35" rx="25" ry="12" fill={fillMain(mainCol)} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                {speciesId === 'catfish' ? (
                  <path d="M66 36 Q75 30 74 25 M66 38 Q75 43 72 47" fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
                ) : (
                  <path d="M34 25 L32 45 M44 24 L42 46 M54 25 L52 45" stroke="#bae6fd" strokeWidth="2.2" opacity="0.7" />
                )}
                <circle cx="59" cy="32" r="2.5" fill="#0f172a" />
              </>
            )}
          </g>
        );
      }
      case 'shark':
        return (
          <g>
            <polygon points="34,26 46,6 54,26" fill={fillMain('#64748b')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="40,46 50,58 55,44" fill={fillMain('#64748b')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="16,35 2,16 10,35 3,52" fill={fillMain('#475569')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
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
            <path d="M16 38 Q4 26 2 22 Q12 30 18 34 Q8 44 2 48 Q12 44 18 40 Z" fill={fillMain('#0284c7')} stroke={strokeMain} strokeWidth={sw} />
            <path d="M16 38 C18 14, 72 14, 74 36 C74 50, 26 52, 16 38 Z" fill={fillMain('#38bdf8')} stroke={strokeMain} strokeWidth={sw} />
            {!shadow && (
              <>
                <path d="M36 46 Q56 49 72 40 Q56 40 36 46 Z" fill="#e0f2fe" />
                <circle cx="62" cy="33" r="3" fill="#0f172a" />
                <circle cx="61" cy="32" r="1" fill="#fff" />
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
            <path d="M26 30 Q12 24 4 28 M26 35 Q12 35 4 37 M26 40 Q12 46 6 48" fill="none" stroke={fillMain('#fb7185')} strokeWidth="3.5" strokeLinecap="round" />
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
            <path d="M56 26 Q68 14 76 20 Q68 28 58 30" fill={fillMain(col)} stroke={strokeMain} strokeWidth={sw} />
            <path d="M56 44 Q68 56 76 50 Q68 42 58 40" fill={fillMain(col)} stroke={strokeMain} strokeWidth={sw} />
            <polygon points="18,35 4,24 8,35 4,46" fill={fillMain(col)} stroke={strokeMain} strokeWidth={sw} />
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
