import React from 'react';

// Vẽ hình dạng cụ thể cho từng loài cá / sinh vật nước ngọt & nước mặn (hỗ trợ cả chế độ shadow=true)
export default function FishSprite({ speciesId = 'crucian', size = 54, shadow = false, flip = false }) {
  const fillMain = (c) => (shadow ? 'rgba(2, 6, 23, 0.58)' : c);
  const strokeMain = shadow ? 'none' : '#0f172a';
  const sw = shadow ? 0 : 2.2;

  const isPinkDolphin = speciesId.includes('pink_dolphin');
  const isDolphin = speciesId.includes('dolphin') || speciesId === 'orca_killer';
  const isShark = speciesId.includes('shark') || speciesId.includes('megalodon') || speciesId === 'sturgeon_f';
  const isWhale = speciesId.includes('whale');
  const isRay = speciesId.includes('ray');
  const isJelly = speciesId.includes('jelly');
  const isOctopus = speciesId.includes('octopus') || speciesId.includes('kraken');
  const isSquid = speciesId.includes('squid') || speciesId.includes('cuttlefish');
  const isCrab = speciesId.includes('crab');
  const isShrimp = speciesId.includes('shrimp') || speciesId.includes('lobster') || speciesId.includes('prawns');
  const isShell = speciesId.includes('oyster') || speciesId.includes('clam') || speciesId.includes('snail') || speciesId.includes('scallop');
  const isTurtle = speciesId.includes('turtle');
  const isCroc = speciesId.includes('croc') || speciesId.includes('gar');
  const isDragon = speciesId.includes('dragon') || speciesId.includes('arowana') || speciesId.includes('leviathan');
  const isPuffer = speciesId.includes('puffer') || speciesId.includes('lionfish') || speciesId.includes('sunfish') || speciesId.includes('urchin');

  const renderBody = () => {
    if (isPinkDolphin || isDolphin) {
      const bodyCol = isPinkDolphin ? '#f472b6' : speciesId === 'orca_killer' ? '#1e293b' : '#38bdf8';
      const bellyCol = isPinkDolphin ? '#fbcfe8' : '#f8fafc';
      return (
        <g>
          <path d="M16 36 L4 24 L10 36 L4 48 Z" fill={fillMain(bodyCol)} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M36 22 L46 9 L53 23 Z" fill={fillMain(bodyCol)} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M14 36 C18 16, 62 16, 74 34 L62 42 C46 46, 24 44, 14 36 Z" fill={fillMain(bodyCol)} stroke={strokeMain} strokeWidth={sw} />
          {!shadow && (
            <>
              <path d="M24 38 Q48 45 70 35 Q48 40 24 38 Z" fill={bellyCol} />
              <circle cx="58" cy="31" r="2.7" fill="#0f172a" />
              <circle cx="57.2" cy="30.2" r="1" fill="#ffffff" />
              <path d="M62 36 Q68 38 72 35" fill="none" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
            </>
          )}
        </g>
      );
    }

    if (isCroc) {
      return (
        <g>
          <polygon points="20,28 24,20 28,28 33,19 38,28 43,20 48,28" fill={fillMain('#15803d')} stroke={strokeMain} strokeWidth={sw * 0.8} strokeLinejoin="round" />
          <path d="M18 36 L2 28 L6 37 L2 45 L18 40 Z" fill={fillMain('#166534')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M16 34 Q42 26 76 33 L76 41 Q44 45 16 40 Z" fill={fillMain('#22c55e')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
          <rect x="24" y="40" width="6" height="8" rx="2" fill={fillMain('#15803d')} stroke={strokeMain} strokeWidth={sw * 0.8} />
          <rect x="52" y="40" width="6" height="8" rx="2" fill={fillMain('#15803d')} stroke={strokeMain} strokeWidth={sw * 0.8} />
          {!shadow && (
            <>
              <circle cx="56" cy="29" r="3.4" fill="#facc15" stroke="#0f172a" strokeWidth="1.4" />
              <circle cx="56.5" cy="29" r="1.3" fill="#0f172a" />
            </>
          )}
        </g>
      );
    }

    if (isDragon) {
      const dCol = speciesId.includes('jade') ? '#10b981' : '#f59e0b';
      return (
        <g>
          <polygon points="18,34 3,18 9,34 3,50" fill={fillMain(dCol)} stroke={strokeMain} strokeWidth={sw} />
          <path d="M16 34 Q44 18 75 34 Q46 50 16 34 Z" fill={fillMain(dCol)} stroke={strokeMain} strokeWidth={sw} />
          {!shadow && (
            <>
              <path d="M72 34 Q78 27 76 22 M72 36 Q78 42 75 46" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
              <circle cx="62" cy="31" r="2.6" fill="#0f172a" />
            </>
          )}
        </g>
      );
    }

    if (isRay) {
      return (
        <g>
          <path d="M18 35 Q8 32 2 26" fill="none" stroke={fillMain('#475569')} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M16 35 Q42 12 72 35 Q42 58 16 35 Z" fill={fillMain('#6366f1')} stroke={strokeMain} strokeWidth={sw} />
          {!shadow && (
            <>
              <circle cx="40" cy="29" r="2.1" fill="#e0e7ff" />
              <circle cx="48" cy="39" r="2.1" fill="#e0e7ff" />
              <circle cx="58" cy="34" r="2.4" fill="#0f172a" />
            </>
          )}
        </g>
      );
    }

    if (isShark) {
      const sCol = speciesId.includes('hammerhead') ? '#64748b' : '#94a3b8';
      return (
        <g>
          <polygon points="34,26 46,6 54,26" fill={fillMain('#64748b')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
          <polygon points="16,35 2,16 10,35 3,52" fill={fillMain('#475569')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M14 35 Q40 16 74 32 Q62 46 14 35 Z" fill={fillMain(sCol)} stroke={strokeMain} strokeWidth={sw} />
          {!shadow && (
            <>
              <path d="M24 38 Q48 45 70 34 L50 37 Z" fill="#f8fafc" />
              <circle cx="62" cy="30" r="2.6" fill="#0f172a" />
              <path d="M56 38 L66 36" stroke="#0f172a" strokeWidth="1.8" />
            </>
          )}
        </g>
      );
    }

    if (isWhale) {
      return (
        <g>
          <path d="M16 38 Q4 26 2 22 Q12 30 18 34 Q8 44 2 48 Q12 44 18 40 Z" fill={fillMain('#0284c7')} stroke={strokeMain} strokeWidth={sw} />
          <path d="M16 38 C18 14, 72 14, 74 36 C74 50, 26 52, 16 38 Z" fill={fillMain('#38bdf8')} stroke={strokeMain} strokeWidth={sw} />
          {!shadow && (
            <>
              <path d="M36 46 Q56 49 72 40 Q56 40 36 46 Z" fill="#e0f2fe" />
              <circle cx="62" cy="33" r="3" fill="#0f172a" />
            </>
          )}
        </g>
      );
    }

    if (isJelly) {
      const jCol = speciesId.includes('pink') || speciesId.includes('crystal') ? '#f472b6' : '#a78bfa';
      return (
        <g>
          <path d="M22 34 C22 14, 58 14, 58 34 Z" fill={fillMain(jCol)} stroke={strokeMain} strokeWidth={sw} />
          <path d="M28 34 Q26 48 29 56 M36 34 Q39 50 36 58 M44 34 Q42 49 45 57 M52 34 Q54 48 51 56" fill="none" stroke={fillMain(jCol)} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    }

    if (isOctopus) {
      const oCol = '#fb7185';
      return (
        <g>
          <circle cx="44" cy="28" r="16" fill={fillMain(oCol)} stroke={strokeMain} strokeWidth={sw} />
          <path d="M24 38 Q12 48 16 56 M32 40 Q26 52 30 58 M44 41 Q44 54 44 59 M56 40 Q62 52 58 58 M64 38 Q75 48 72 56" fill="none" stroke={fillMain(oCol)} strokeWidth="3.2" strokeLinecap="round" />
          {!shadow && (
            <>
              <circle cx="38" cy="27" r="2.5" fill="#0f172a" />
              <circle cx="50" cy="27" r="2.5" fill="#0f172a" />
            </>
          )}
        </g>
      );
    }

    if (isSquid) {
      return (
        <g>
          <path d="M26 30 Q12 24 4 28 M26 35 Q12 35 4 37 M26 40 Q12 46 6 48" fill="none" stroke={fillMain('#fb7185')} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M24 26 L68 35 L24 44 Z" fill={fillMain('#fda4af')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
          {!shadow && (
            <>
              <circle cx="32" cy="32" r="2.6" fill="#0f172a" />
              <circle cx="32" cy="38" r="2.6" fill="#0f172a" />
            </>
          )}
        </g>
      );
    }

    if (isCrab) {
      const cCol = speciesId.includes('snow') ? '#f97316' : '#ef4444';
      return (
        <g>
          <ellipse cx="40" cy="38" rx="18" ry="12" fill={fillMain(cCol)} stroke={strokeMain} strokeWidth={sw} />
          <path d="M54 30 Q66 18 72 24 Q65 31 56 33 M54 44 Q66 54 72 48 Q65 42 56 40" fill={fillMain(cCol)} stroke={strokeMain} strokeWidth={sw} />
          {!shadow && (
            <>
              <circle cx="34" cy="34" r="2.3" fill="#0f172a" />
              <circle cx="45" cy="34" r="2.3" fill="#0f172a" />
            </>
          )}
        </g>
      );
    }

    if (isShrimp) {
      const shCol = speciesId.includes('lobster') ? '#dc2626' : '#fb923c';
      return (
        <g>
          <path d="M56 26 Q68 14 76 20 Q68 28 58 30" fill={fillMain(shCol)} stroke={strokeMain} strokeWidth={sw} />
          <path d="M56 44 Q68 56 76 50 Q68 42 58 40" fill={fillMain(shCol)} stroke={strokeMain} strokeWidth={sw} />
          <polygon points="18,35 4,24 8,35 4,46" fill={fillMain(shCol)} stroke={strokeMain} strokeWidth={sw} />
          <ellipse cx="40" cy="35" rx="22" ry="11" fill={fillMain(shCol)} stroke={strokeMain} strokeWidth={sw} />
          {!shadow && <circle cx="55" cy="32" r="2.3" fill="#0f172a" />}
        </g>
      );
    }

    if (isShell) {
      return (
        <g>
          <path d="M18 42 Q40 14 62 42 Z" fill={fillMain('#e2e8f0')} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
          <rect x="16" y="42" width="48" height="8" rx="4" fill={fillMain('#cbd5e1')} stroke={strokeMain} strokeWidth={sw * 0.9} />
        </g>
      );
    }

    if (isTurtle) {
      return (
        <g>
          <path d="M22 38 C22 20, 58 20, 58 38 Z" fill={fillMain('#16a34a')} stroke={strokeMain} strokeWidth={sw} />
          <circle cx="64" cy="36" r="6" fill={fillMain('#4ade80')} stroke={strokeMain} strokeWidth={sw * 0.9} />
          <rect x="26" y="38" width="6" height="8" rx="2" fill={fillMain('#22c55e')} stroke={strokeMain} strokeWidth={sw * 0.8} />
          <rect x="48" y="38" width="6" height="8" rx="2" fill={fillMain('#22c55e')} stroke={strokeMain} strokeWidth={sw * 0.8} />
        </g>
      );
    }

    if (isPuffer) {
      return (
        <g>
          <polygon points="16,34 4,25 4,43" fill={fillMain('#fbbf24')} stroke={strokeMain} strokeWidth={sw} />
          <circle cx="44" cy="34" r="21" fill={fillMain('#fde047')} stroke={strokeMain} strokeWidth={sw} />
          {!shadow && <circle cx="55" cy="29" r="3" fill="#0f172a" />}
        </g>
      );
    }

    const fCol =
      speciesId === 'clownfish' || speciesId === 'tilapia_red'
        ? '#f97316'
        : speciesId === 'carp' || speciesId.includes('koi')
        ? '#facc15'
        : speciesId === 'tuna' || speciesId === 'marlin_blue' || speciesId === 'mackerel'
        ? '#3b82f6'
        : '#60a5fa';
    return (
      <g>
        <polygon points="20,35 6,22 6,48" fill={fillMain(fCol)} stroke={strokeMain} strokeWidth={sw} strokeLinejoin="round" />
        <ellipse cx="44" cy="35" rx="22" ry="14" fill={fillMain(fCol)} stroke={strokeMain} strokeWidth={sw} />
        {!shadow && (
          <>
            <path d="M36 28 Q41 35 36 42" fill="none" stroke="#1e293b" strokeWidth="1.6" />
            <circle cx="56" cy="31" r="2.6" fill="#0f172a" />
            <circle cx="55.3" cy="30.2" r="0.9" fill="#fff" />
          </>
        )}
      </g>
    );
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
