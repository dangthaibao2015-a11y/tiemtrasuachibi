import React from 'react';

const PALETTES = {
  crucian: { body: '#cbd5e1', belly: '#f8fafc', fin: '#94a3b8', accent: '#64748b' },
  tilapia: { body: '#2dd4bf', belly: '#ccfbf1', fin: '#0d9488', accent: '#115e59' },
  tilapia_red: { body: '#fb7185', belly: '#ffe4e6', fin: '#e11d48', accent: '#9f1239' },
  shrimp_king: { body: '#38bdf8', belly: '#e0f2fe', fin: '#0284c7', accent: '#0369a1' },
  catfish: { body: '#64748b', belly: '#e2e8f0', fin: '#475569', accent: '#334155' },
  carp: { body: '#facc15', belly: '#fef9c3', fin: '#f97316', accent: '#ea580c' },
  arowana: { body: '#fbbf24', belly: '#fef3c7', fin: '#f59e0b', accent: '#dc2626' },
  dragon_jade: { body: '#34d399', belly: '#d1fae5', fin: '#059669', accent: '#047857' },
  crocodile: { body: '#22c55e', belly: '#dcfce7', fin: '#15803d', accent: '#166534' },
  albino_croc: { body: '#f8fafc', belly: '#ffffff', fin: '#fda4af', accent: '#f43f5e' },
  clownfish: { body: '#f97316', belly: '#fff7ed', fin: '#ea580c', accent: '#ffffff' },
  mackerel: { body: '#38bdf8', belly: '#f0f9ff', fin: '#0284c7', accent: '#0369a1' },
  squid: { body: '#fda4af', belly: '#fff1f2', fin: '#f43f5e', accent: '#e11d48' },
  puffer: { body: '#fde047', belly: '#fefce8', fin: '#eab308', accent: '#ca8a04' },
  tuna: { body: '#3b82f6', belly: '#eff6ff', fin: '#1d4ed8', accent: '#1e3a8a' },
  lobster: { body: '#ef4444', belly: '#fee2e2', fin: '#dc2626', accent: '#991b1b' },
  ray: { body: '#818cf8', belly: '#e0e7ff', fin: '#4f46e5', accent: '#3730a3' },
  dolphin_bottle: { body: '#38bdf8', belly: '#f8fafc', fin: '#0284c7', accent: '#0369a1' },
  pink_dolphin: { body: '#f472b6', belly: '#fdf2f8', fin: '#ec4899', accent: '#db2777' },
  pink_dolphin_river: { body: '#f472b6', belly: '#fdf2f8', fin: '#ec4899', accent: '#db2777' },
  pink_dolphin_royal: { body: '#ec4899', belly: '#fce7f3', fin: '#db2777', accent: '#facc15' },
  shark: { body: '#94a3b8', belly: '#f8fafc', fin: '#64748b', accent: '#475569' },
  whale: { body: '#0ea5e9', belly: '#e0f2fe', fin: '#0284c7', accent: '#0369a1' },
};

function getPalette(speciesId) {
  if (PALETTES[speciesId]) return PALETTES[speciesId];
  if (speciesId.includes('pink_dolphin')) return PALETTES.pink_dolphin;
  if (speciesId.includes('dolphin') || speciesId === 'orca_killer') return PALETTES.dolphin_bottle;
  if (speciesId.includes('croc') || speciesId.includes('gar')) return PALETTES.crocodile;
  if (speciesId.includes('dragon') || speciesId.includes('arowana')) return PALETTES.arowana;
  if (speciesId.includes('shark') || speciesId.includes('megalodon')) return PALETTES.shark;
  if (speciesId.includes('whale') || speciesId.includes('leviathan')) return PALETTES.whale;
  if (speciesId.includes('ray')) return PALETTES.ray;
  if (speciesId.includes('squid') || speciesId.includes('octopus') || speciesId.includes('kraken')) return PALETTES.squid;
  if (speciesId.includes('crab') || speciesId.includes('lobster') || speciesId.includes('shrimp')) return PALETTES.lobster;
  if (speciesId.includes('puffer') || speciesId.includes('jelly')) return PALETTES.puffer;
  if (speciesId.includes('carp') || speciesId.includes('koi')) return PALETTES.carp;
  return { body: '#60a5fa', belly: '#eff6ff', fin: '#2563eb', accent: '#1d4ed8' };
}

export default function FishSprite({ speciesId = 'crucian', size = 54, shadow = false, flip = false }) {
  const pal = getPalette(speciesId);
  const fillBody = shadow ? 'rgba(15, 23, 42, 0.58)' : pal.body;
  const fillBelly = shadow ? 'rgba(15, 23, 42, 0.58)' : pal.belly;
  const fillFin = shadow ? 'rgba(15, 23, 42, 0.58)' : pal.fin;
  const stroke = shadow ? 'none' : '#0f172a';
  const sw = shadow ? 0 : 2.1;

  const isDolphinLike = speciesId.includes('dolphin') || speciesId === 'orca_killer';
  const isCrocLike = speciesId.includes('croc') || speciesId.includes('gar');
  const isRayLike = speciesId.includes('ray');
  const isCephalopod = speciesId.includes('squid') || speciesId.includes('octopus') || speciesId.includes('kraken');
  const isCrustacean = speciesId.includes('crab') || speciesId.includes('lobster') || speciesId.includes('shrimp');
  const isJellyLike = speciesId.includes('jelly');

  const renderShape = () => {
    if (isDolphinLike) {
      return (
        <g>
          <path d="M18 35 L4 22 L10 35 L4 48 Z" fill={fillFin} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M36 22 L46 8 L54 23 Z" fill={fillFin} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M15 35 C18 16, 60 16, 75 34 L62 42 C46 46, 24 44, 15 35 Z" fill={fillBody} stroke={stroke} strokeWidth={sw} />
          {!shadow && (
            <>
              <path d="M24 38 Q48 45 70 35 Q48 40 24 38 Z" fill={fillBelly} />
              <circle cx="58" cy="30" r="3" fill="#0f172a" />
              <circle cx="57" cy="29" r="1.1" fill="#ffffff" />
              <ellipse cx="55" cy="35" rx="3" ry="1.6" fill="#fb7185" opacity="0.6" />
              <path d="M62 36 Q68 38 72 35" fill="none" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
            </>
          )}
        </g>
      );
    }

    if (isCrocLike) {
      return (
        <g>
          <polygon points="22,27 26,19 30,27 35,18 40,27 45,19 50,27" fill={fillFin} stroke={stroke} strokeWidth={sw * 0.85} strokeLinejoin="round" />
          <path d="M18 36 L2 27 L6 37 L2 46 L18 40 Z" fill={fillFin} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M16 34 Q42 26 76 33 L76 41 Q44 45 16 40 Z" fill={fillBody} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <rect x="24" y="40" width="6" height="8" rx="2" fill={fillFin} stroke={stroke} strokeWidth={sw * 0.85} />
          <rect x="52" y="40" width="6" height="8" rx="2" fill={fillFin} stroke={stroke} strokeWidth={sw * 0.85} />
          {!shadow && (
            <>
              <circle cx="56" cy="29" r="3.6" fill="#facc15" stroke="#0f172a" strokeWidth="1.4" />
              <circle cx="56.5" cy="29" r="1.4" fill="#0f172a" />
            </>
          )}
        </g>
      );
    }

    if (isRayLike) {
      return (
        <g>
          <path d="M18 35 Q8 32 2 25" fill="none" stroke={fillFin} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M16 35 Q42 11 72 35 Q42 59 16 35 Z" fill={fillBody} stroke={stroke} strokeWidth={sw} />
          {!shadow && (
            <>
              <ellipse cx="44" cy="36" rx="14" ry="8" fill={fillBelly} opacity="0.55" />
              <circle cx="38" cy="29" r="2" fill="#ffffff" />
              <circle cx="48" cy="39" r="2" fill="#ffffff" />
              <circle cx="58" cy="34" r="2.6" fill="#0f172a" />
              <circle cx="57.2" cy="33.2" r="0.9" fill="#ffffff" />
            </>
          )}
        </g>
      );
    }

    if (isCephalopod) {
      return (
        <g>
          <path d="M26 29 Q12 22 4 27 M26 35 Q12 35 4 37 M26 41 Q12 47 6 49" fill="none" stroke={fillFin} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M24 25 L69 35 L24 45 Z" fill={fillBody} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <polygon points="55,28 72,35 55,42" fill={fillFin} stroke={stroke} strokeWidth={sw * 0.9} strokeLinejoin="round" />
          {!shadow && (
            <>
              <circle cx="33" cy="32" r="2.8" fill="#0f172a" />
              <circle cx="32.2" cy="31.2" r="1" fill="#ffffff" />
              <circle cx="33" cy="38" r="2.8" fill="#0f172a" />
              <circle cx="32.2" cy="37.2" r="1" fill="#ffffff" />
            </>
          )}
        </g>
      );
    }

    if (isCrustacean) {
      return (
        <g>
          <path d="M56 26 Q68 14 76 20 Q68 28 58 30" fill={fillFin} stroke={stroke} strokeWidth={sw} />
          <path d="M56 44 Q68 56 76 50 Q68 42 58 40" fill={fillFin} stroke={stroke} strokeWidth={sw} />
          <polygon points="18,35 4,23 8,35 4,47" fill={fillFin} stroke={stroke} strokeWidth={sw} />
          <ellipse cx="40" cy="35" rx="22" ry="12" fill={fillBody} stroke={stroke} strokeWidth={sw} />
          {!shadow && (
            <>
              <ellipse cx="42" cy="39" rx="14" ry="5" fill={fillBelly} opacity="0.6" />
              <circle cx="55" cy="32" r="2.6" fill="#0f172a" />
              <circle cx="54.3" cy="31.3" r="0.9" fill="#ffffff" />
            </>
          )}
        </g>
      );
    }

    if (isJellyLike) {
      return (
        <g>
          <path d="M22 34 C22 14, 58 14, 58 34 Z" fill={fillBody} stroke={stroke} strokeWidth={sw} />
          <path d="M28 34 Q26 48 29 56 M36 34 Q39 50 36 58 M44 34 Q42 49 45 57 M52 34 Q54 48 51 56" fill="none" stroke={fillFin} strokeWidth="2.5" strokeLinecap="round" />
          {!shadow && (
            <>
              <circle cx="35" cy="26" r="2.3" fill="#0f172a" />
              <circle cx="47" cy="26" r="2.3" fill="#0f172a" />
            </>
          )}
        </g>
      );
    }

    return (
      <g>
        <polygon points="20,35 5,21 9,35 5,49" fill={fillFin} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M34 21 Q44 10 53 22 Z" fill={fillFin} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
        <ellipse cx="44" cy="35" rx="23" ry="14.5" fill={fillBody} stroke={stroke} strokeWidth={sw} />
        {!shadow && (
          <>
            <path d="M25 39 Q44 48 64 39 Q44 42 25 39 Z" fill={fillBelly} opacity="0.85" />
            <path d="M37 28 Q42 35 37 42" fill="none" stroke={pal.accent} strokeWidth="1.6" />
            <circle cx="57" cy="32" r="3.1" fill="#0f172a" />
            <circle cx="56" cy="30.8" r="1.15" fill="#ffffff" />
            <ellipse cx="53" cy="37" rx="3" ry="1.6" fill="#fb7185" opacity="0.55" />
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
      {renderShape()}
    </svg>
  );
}
