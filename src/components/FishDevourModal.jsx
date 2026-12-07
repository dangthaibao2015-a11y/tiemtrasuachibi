import React, { useState, useEffect, useRef, useCallback } from 'react';

const START_MASS_G = 50; // Khởi điểm 50g
const MIN_MASS_G = 25; // Dưới mức này nếu dính cá lớn sẽ đuối sức / kết thúc ván
const BASE_RATE_PER_G = 180; // Quy đổi cơ bản 180đ / gram (tăng theo cấp / mốc trọng lượng)

const STAGES = [
  { minG: 0, title: 'Cá Con Rạn', mult: 1.0, badge: '#38bdf8' },
  { minG: 180, title: 'Cá Đuôi Gai', mult: 1.2, badge: '#22c55e' },
  { minG: 500, title: 'Cá Thu Biển', mult: 1.45, badge: '#eab308' },
  { minG: 1200, title: 'Cá Mập Rạn', mult: 1.8, badge: '#f97316' },
  { minG: 3000, title: 'Cá Kiếm Săn Mồi', mult: 2.25, badge: '#ef4444' },
  { minG: 7500, title: 'Thủy Quái Vực Sâu', mult: 2.8, badge: '#a855f7' },
];

// 36 loài cá đa dạng từ cá tép/cá rạn nhỏ tới cá săn mồi, cá khủng & thủy quái đại dương sâu
// shape: 'oval' | 'puffer' | 'elongated' | 'ray' | 'sword' | 'shark' | 'whale'
const FISH_SPECIES = [
  { id: 'planktiv_minnow', name: 'Cá Cơm Nhỏ', baseMass: 14, speed: 150, bodyColor: '#7dd3fc', finColor: '#bae6fd', accentColor: '#e0f2fe', kind: 'normal', shape: 'elongated', aggro: 0.05 },
  { id: 'neon_fry', name: 'Cá Tép Neon', baseMass: 22, speed: 144, bodyColor: '#38bdf8', finColor: '#7dd3fc', accentColor: '#22d3ee', kind: 'normal', shape: 'elongated', aggro: 0.05 },
  { id: 'cardinal_tet', name: 'Cá Hồng Mi Rạn', baseMass: 32, speed: 136, bodyColor: '#fb7185', finColor: '#fecdd3', accentColor: '#38bdf8', kind: 'normal', shape: 'oval', aggro: 0.06 },
  { id: 'guppy_tail', name: 'Cá Bảy Màu Rạn', baseMass: 42, speed: 130, bodyColor: '#f472b6', finColor: '#fbcfe8', accentColor: '#fde047', kind: 'normal', shape: 'oval', aggro: 0.08 },
  { id: 'clown_fish', name: 'Cá Hề Rạn', baseMass: 56, speed: 122, bodyColor: '#fb923c', finColor: '#fed7aa', accentColor: '#ffffff', kind: 'normal', shape: 'oval', aggro: 0.1 },
  { id: 'damselfish', name: 'Cá Thia Xanh', baseMass: 70, speed: 126, bodyColor: '#2563eb', finColor: '#93c5fd', accentColor: '#fde047', kind: 'normal', shape: 'oval', aggro: 0.12 },
  { id: 'butterfly_fish', name: 'Cá Bướm Biển', baseMass: 88, speed: 114, bodyColor: '#fde047', finColor: '#fef08a', accentColor: '#0f172a', kind: 'normal', shape: 'oval', aggro: 0.14 },
  { id: 'angelfish', name: 'Cá Thiên Thần', baseMass: 112, speed: 106, bodyColor: '#facc15', finColor: '#fef08a', accentColor: '#f59e0b', kind: 'normal', shape: 'oval', aggro: 0.16 },
  { id: 'seahorse_king', name: 'Cá Ngựa Rạn', baseMass: 135, speed: 98, bodyColor: '#c084fc', finColor: '#e9d5ff', accentColor: '#fef08a', kind: 'normal', shape: 'elongated', aggro: 0.2 },
  { id: 'puffer_boom', name: 'Cá Nóc Gai', baseMass: 165, speed: 92, bodyColor: '#a3e635', finColor: '#d9f99d', accentColor: '#4d7c0f', kind: 'puffer', shape: 'puffer', aggro: 0.28 },
  { id: 'balloon_puffer', name: 'Cá Nóc Phồng Vàng', baseMass: 215, speed: 88, bodyColor: '#facc15', finColor: '#fef9c3', accentColor: '#ca8a04', kind: 'puffer', shape: 'puffer', aggro: 0.3 },
  { id: 'mackerel', name: 'Cá Thu Đốm', baseMass: 290, speed: 136, bodyColor: '#60a5fa', finColor: '#93c5fd', accentColor: '#1d4ed8', kind: 'normal', shape: 'elongated', aggro: 0.36 },
  { id: 'parrotfish', name: 'Cá Vẹt Ngọc Bích', baseMass: 370, speed: 118, bodyColor: '#2dd4bf', finColor: '#99f6e4', accentColor: '#f472b6', kind: 'normal', shape: 'oval', aggro: 0.38 },
  { id: 'snapper_red', name: 'Cá Hồng Vĩ', baseMass: 460, speed: 124, bodyColor: '#ef4444', finColor: '#fca5a5', accentColor: '#fef2f2', kind: 'normal', shape: 'oval', aggro: 0.42 },
  { id: 'lionfish', name: 'Cá Sư Tử', baseMass: 610, speed: 102, bodyColor: '#f43f5e', finColor: '#fda4af', accentColor: '#fff1f2', kind: 'hunter', shape: 'puffer', aggro: 0.5 },
  { id: 'tuna_bluefin', name: 'Cá Ngừ Vây Xanh', baseMass: 780, speed: 152, bodyColor: '#1e40af', finColor: '#fde047', accentColor: '#60a5fa', kind: 'hunter', shape: 'elongated', aggro: 0.58 },
  { id: 'moray_eel', name: 'Lươn Biển Hung Dữ', baseMass: 980, speed: 146, bodyColor: '#10b981', finColor: '#6ee7b7', accentColor: '#064e3b', kind: 'hunter', shape: 'elongated', aggro: 0.65 },
  { id: 'electric_eel', name: 'Lươn Điện Vực Sâu', baseMass: 1220, speed: 150, bodyColor: '#38bdf8', finColor: '#e0f2fe', accentColor: '#fde047', kind: 'hunter', shape: 'elongated', aggro: 0.7 },
  { id: 'barracuda', name: 'Cá Nhồng Săn', baseMass: 1500, speed: 162, bodyColor: '#94a3b8', finColor: '#cbd5e1', accentColor: '#334155', kind: 'hunter', shape: 'elongated', aggro: 0.74 },
  { id: 'stingray_spotted', name: 'Cá Đuối Sao Biển', baseMass: 1850, speed: 116, bodyColor: '#0284c7', finColor: '#38bdf8', accentColor: '#e0f2fe', kind: 'hunter', shape: 'ray', aggro: 0.64 },
  { id: 'stingray_giant', name: 'Cá Đuối Ó Khủng', baseMass: 2350, speed: 120, bodyColor: '#475569', finColor: '#64748b', accentColor: '#e2e8f0', kind: 'hunter', shape: 'ray', aggro: 0.68 },
  { id: 'reef_shark', name: 'Cá Mập Xám', baseMass: 2900, speed: 138, bodyColor: '#64748b', finColor: '#475569', accentColor: '#e2e8f0', kind: 'hunter', shape: 'shark', aggro: 0.8 },
  { id: 'leopard_shark', name: 'Cá Mập Báo Gấm', baseMass: 3650, speed: 142, bodyColor: '#d97706', finColor: '#b45309', accentColor: '#fef3c7', kind: 'hunter', shape: 'shark', aggro: 0.82 },
  { id: 'hammerhead_shark', name: 'Cá Mập Đầu Búa', baseMass: 4500, speed: 148, bodyColor: '#52525b', finColor: '#3f3f46', accentColor: '#f4f4f5', kind: 'shark', shape: 'shark', aggro: 0.85 },
  { id: 'manta_titan', name: 'Cá Đuối Manta Khủng', baseMass: 5600, speed: 124, bodyColor: '#1e293b', finColor: '#0f172a', accentColor: '#f8fafc', kind: 'boss', shape: 'ray', aggro: 0.84 },
  { id: 'swordfish', name: 'Cá Kiếm Mũi Nhọn', baseMass: 6900, speed: 172, bodyColor: '#0ea5e9', finColor: '#0369a1', accentColor: '#e0f2fe', kind: 'boss', shape: 'sword', aggro: 0.86 },
  { id: 'marlin_royal', name: 'Cá Cờ Hoàng Gia', baseMass: 8400, speed: 176, bodyColor: '#2563eb', finColor: '#1d4ed8', accentColor: '#fde047', kind: 'boss', shape: 'sword', aggro: 0.88 },
  { id: 'tiger_shark', name: 'Cá Mập Hổ Khổng Lồ', baseMass: 10200, speed: 150, bodyColor: '#78350f', finColor: '#92400e', accentColor: '#fde68a', kind: 'boss', shape: 'shark', aggro: 0.9 },
  { id: 'great_white', name: 'Cá Mập Trắng Đại Dương', baseMass: 12500, speed: 154, bodyColor: '#334155', finColor: '#1e293b', accentColor: '#f8fafc', kind: 'boss', shape: 'shark', aggro: 0.92 },
  { id: 'angler_abyss', name: 'Cá Quỷ Đèn Vực Sâu', baseMass: 14800, speed: 116, bodyColor: '#1e1b4b', finColor: '#312e81', accentColor: '#fde047', kind: 'boss', shape: 'puffer', aggro: 0.92 },
  { id: 'abyss_leviathan', name: 'Cá Voi Sát Thủ Khủng', baseMass: 17500, speed: 120, bodyColor: '#312e81', finColor: '#4338ca', accentColor: '#f8fafc', kind: 'boss', shape: 'whale', aggro: 0.93 },
  { id: 'sperm_whale_king', name: 'Cá Nhà Táng Cổ Đại', baseMass: 20500, speed: 108, bodyColor: '#3f3f46', finColor: '#27272a', accentColor: '#d4d4d8', kind: 'boss', shape: 'whale', aggro: 0.92 },
  { id: 'megalodon_king', name: 'Cá Mập Siêu Khủng Meg', baseMass: 24500, speed: 144, bodyColor: '#18181b', finColor: '#27272a', accentColor: '#f87171', kind: 'boss', shape: 'shark', aggro: 0.96 },
  { id: 'kraken_sea_serpent', name: 'Mãng Xà Biển Sâu', baseMass: 28500, speed: 134, bodyColor: '#4c1d95', finColor: '#6d28d9', accentColor: '#f472b6', kind: 'boss', shape: 'elongated', aggro: 0.95 },
  { id: 'blue_whale_titan', name: 'Cá Voi Xanh Khổng Lồ', baseMass: 34000, speed: 98, bodyColor: '#1d4ed8', finColor: '#1e40af', accentColor: '#bae6fd', kind: 'boss', shape: 'whale', aggro: 0.92 },
  { id: 'abyss_sovereign', name: 'Chúa Tể Đại Dương', baseMass: 42000, speed: 130, bodyColor: '#0f172a', finColor: '#38bdf8', accentColor: '#fde047', kind: 'boss', shape: 'whale', aggro: 0.98 },
];

export function formatMass(grams) {
  const g = Math.max(0, Math.round(grams || 0));
  if (g >= 1000) {
    return `${(g / 1000).toFixed(2)} kg`;
  }
  return `${g} g`;
}

function getStageForMass(massG) {
  let current = STAGES[0];
  for (const st of STAGES) {
    if (massG >= st.minG) current = st;
  }
  return current;
}

export function calculateFishCashValue(massG) {
  const safeMass = Math.max(0, Number(massG || 0));
  const stage = getStageForMass(safeMass);
  return Math.round((safeMass * BASE_RATE_PER_G * stage.mult) / 100) * 100;
}

// Đánh giá độ khó của từng cá NPC dựa trên cơ chế thử thách:
// 1. Ngưỡng ăn an toàn: người chơi phải >= npc.mass * 1.18 (không còn chuyện vừa bằng hoặc nhỉnh nhẹ là nuốt trọn)
// 2. Cá "Giáp / Gai / Săn Mồi" (puffer, hunter, boss hoặc cá >= 72% khối lượng người chơi): cắn nhiều cọc mới nuốt nổi, nếu lướt/đâm vội khi chưa đủ áp đảo sẽ bị phản đòn!
function evaluateNpcChallenge(npc, playerMass) {
  const eatThreshold = npc.mass * 1.18;
  const canEat = playerMass >= eatThreshold;
  const isArmored =
    npc.kind === 'puffer' ||
    npc.kind === 'boss' ||
    (npc.kind === 'hunter' && npc.mass >= playerMass * 0.65);
  const bitesRequired = isArmored ? 2 : 1;
  const isDanger = playerMass < npc.mass * 1.04;
  return {
    canEat,
    eatThreshold,
    bitesRequired,
    isArmored,
    isDanger,
  };
}

function createFishNpc(width, height, playerMass, options = {}) {
  const { forceBoss = false, tierBucket = null, initialPos = null } = options;
  let candidatePool = FISH_SPECIES;

  if (forceBoss || tierBucket === 'giant') {
    candidatePool = FISH_SPECIES.filter((s) => s.baseMass >= Math.max(1200, playerMass * 1.35));
    if (candidatePool.length === 0) candidatePool = FISH_SPECIES.slice(-6);
  } else if (tierBucket === 'small') {
    const smaller = FISH_SPECIES.filter((s) => s.baseMass <= Math.max(95, playerMass * 0.72));
    candidatePool = smaller.length > 0 ? smaller : FISH_SPECIES.slice(0, 5);
  } else if (tierBucket === 'medium') {
    const mid = FISH_SPECIES.filter(
      (s) => s.baseMass > playerMass * 0.72 && s.baseMass <= Math.max(2600, playerMass * 3.8)
    );
    candidatePool = mid.length > 0 ? mid : FISH_SPECIES.slice(5, 18);
  } else {
    const ratioRoll = Math.random();
    if (ratioRoll < 0.44) {
      const smaller = FISH_SPECIES.filter((s) => s.baseMass <= playerMass * 0.75);
      candidatePool = smaller.length > 0 ? smaller : [FISH_SPECIES[0], FISH_SPECIES[1]];
    } else if (ratioRoll < 0.74) {
      const bigger = FISH_SPECIES.filter(
        (s) => s.baseMass > playerMass * 0.75 && s.baseMass <= playerMass * 3.6
      );
      candidatePool = bigger.length > 0 ? bigger : FISH_SPECIES.slice(2, 10);
    } else {
      const giant = FISH_SPECIES.filter((s) => s.baseMass > playerMass * 1.35);
      candidatePool = giant.length > 0 ? giant : FISH_SPECIES.slice(-6);
    }
  }

  const spec = candidatePool[Math.floor(Math.random() * candidatePool.length)];
  const variance = 0.82 + Math.random() * 0.48;
  const mass = Math.max(12, Math.round(spec.baseMass * variance));
  const radius = Math.max(13, Math.min(72, Math.round(11 + Math.pow(mass, 0.35) * 2.4)));

  const fromLeft = Math.random() < 0.5;
  const x = initialPos
    ? initialPos.x
    : fromLeft
    ? -radius - 16
    : width + radius + 16;
  const y = initialPos
    ? initialPos.y
    : 76 + Math.random() * Math.max(120, height - 140);
  const dir = initialPos ? (Math.random() < 0.5 ? -1 : 1) : fromLeft ? 1 : -1;

  // Cá nhỏ có xu hướng bơi lách/thoát nhanh hơn khi người chơi áp sát
  const agility = spec.baseMass <= 160 ? 1.25 : spec.kind === 'hunter' || spec.kind === 'boss' ? 1.15 : 0.95;

  return {
    id: `npc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    speciesId: spec.id,
    name: spec.name,
    kind: spec.kind,
    shape: spec.shape || 'oval',
    mass,
    radius,
    x,
    y,
    vx: dir * spec.speed * (0.9 + Math.random() * 0.38),
    vy: (Math.random() - 0.5) * 58,
    dir,
    aggro: spec.aggro,
    agility,
    hpBites: 1,
    biteCooldown: 0,
    wobblePhase: Math.random() * Math.PI * 2,
    bodyColor: spec.bodyColor,
    finColor: spec.finColor,
    accentColor: spec.accentColor,
  };
}

function drawFishSvg({
  radius,
  dir,
  bodyColor,
  finColor,
  accentColor,
  kind,
  shape = 'oval',
  isPlayer,
  canEat,
  isDanger,
  tailSwing,
}) {
  const scaleX = dir < 0 ? -1 : 1;
  const w = radius * 2.7;
  const h = radius * 2.15;
  // Toàn bộ viền (line) cá đều màu đen thuần #000000
  const strokeCol = '#000000';
  const strokeW = isPlayer || isDanger ? '2.4' : '2';

  return (
    <svg
      width={w}
      height={h}
      viewBox="-48 -38 96 76"
      style={{
        overflow: 'visible',
        display: 'block',
        transform: `scaleX(${scaleX})`,
        filter: isPlayer
          ? 'drop-shadow(0 0 10px rgba(56, 189, 248, 0.85))'
          : isDanger
          ? 'drop-shadow(0 0 8px rgba(248, 113, 113, 0.72))'
          : canEat
          ? 'drop-shadow(0 0 6px rgba(74, 222, 128, 0.55))'
          : 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.45))',
      }}
    >
      {/* Đuôi vẫy */}
      <g transform={`translate(-22, 0) rotate(${tailSwing})`}>
        {shape === 'ray' ? (
          <path
            d="M 0 0 L -22 -4 L -18 0 L -22 4 Z"
            fill={finColor}
            stroke={strokeCol}
            strokeWidth="1.8"
          />
        ) : shape === 'shark' || shape === 'whale' ? (
          <path
            d="M 0 0 L -18 -18 L -11 0 L -18 18 Z"
            fill={finColor}
            stroke={strokeCol}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M 0 0 L -16 -14 L -10 0 L -16 14 Z"
            fill={finColor}
            stroke={strokeCol}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
      </g>

      {/* Vây lưng đặc trưng */}
      {shape !== 'ray' && (
        <path
          d={
            shape === 'shark' || shape === 'whale' || kind === 'boss' || isPlayer
              ? 'M -11 -13 L 3 -30 L 15 -12 Z'
              : 'M -8 -12 L 3 -21 L 10 -11 Z'
          }
          fill={finColor}
          stroke={strokeCol}
          strokeWidth="2"
        />
      )}

      {/* Thân cá theo từng dáng đặc trưng */}
      {shape === 'puffer' && (
        <circle
          cx="0"
          cy="0"
          r="21"
          fill={bodyColor}
          stroke={strokeCol}
          strokeWidth={strokeW}
        />
      )}

      {shape === 'elongated' && (
        <ellipse
          cx="0"
          cy="0"
          rx="29"
          ry="11"
          fill={bodyColor}
          stroke={strokeCol}
          strokeWidth={strokeW}
        />
      )}

      {shape === 'ray' && (
        <polygon
          points="24,0 -4,-22 -22,0 -4,22"
          fill={bodyColor}
          stroke={strokeCol}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
      )}

      {shape === 'sword' && (
        <>
          <ellipse
            cx="-2"
            cy="0"
            rx="24"
            ry="13"
            fill={bodyColor}
            stroke={strokeCol}
            strokeWidth={strokeW}
          />
          <polygon points="21,-2.5 45,0 21,2.5" fill="#e2e8f0" stroke="#000000" strokeWidth="1.6" />
        </>
      )}

      {shape === 'shark' && (
        <path
          d="M -25 0 C -18 -17, 12 -18, 28 -2 C 31 0, 31 2, 27 5 C 12 17, -18 16, -25 0 Z"
          fill={bodyColor}
          stroke={strokeCol}
          strokeWidth={strokeW}
        />
      )}

      {shape === 'whale' && (
        <path
          d="M -26 2 C -22 -21, 16 -22, 30 -3 C 33 1, 31 14, 14 16 C -6 18, -22 14, -26 2 Z"
          fill={bodyColor}
          stroke={strokeCol}
          strokeWidth={strokeW}
        />
      )}

      {shape === 'oval' && (
        <ellipse
          cx="0"
          cy="0"
          rx="24"
          ry="16"
          fill={bodyColor}
          stroke={strokeCol}
          strokeWidth={strokeW}
        />
      )}

      {/* Hoa văn / sọc trang trí */}
      {shape === 'shark' || shape === 'whale' ? (
        <path d="M -5 -10 L -2 0 L -5 10" fill="none" stroke="#000000" strokeWidth="2.2" opacity="0.65" />
      ) : shape === 'ray' ? (
        <>
          <circle cx="-4" cy="-7" r="2.2" fill={accentColor} stroke="#000000" strokeWidth="0.8" opacity="0.85" />
          <circle cx="5" cy="-4" r="2.2" fill={accentColor} stroke="#000000" strokeWidth="0.8" opacity="0.85" />
          <circle cx="-4" cy="7" r="2.2" fill={accentColor} stroke="#000000" strokeWidth="0.8" opacity="0.85" />
          <circle cx="5" cy="4" r="2.2" fill={accentColor} stroke="#000000" strokeWidth="0.8" opacity="0.85" />
        </>
      ) : (
        <circle cx="-5" cy="-2" r="3.4" fill={accentColor} stroke="#000000" strokeWidth="0.9" opacity="0.6" />
      )}

      {/* Vây ngực */}
      {shape !== 'ray' && (
        <path
          d="M 2 3 L -7 14 L 7 11 Z"
          fill={finColor}
          stroke={strokeCol}
          strokeWidth="1.8"
        />
      )}

      {/* Mắt cá */}
      <circle cx={shape === 'sword' ? '11' : '14'} cy="-4" r="4.4" fill="#ffffff" stroke="#000000" strokeWidth="1.2" />
      <circle cx={shape === 'sword' ? '12.3' : '15.3'} cy="-4" r="2.2" fill="#000000" />
      <circle cx={shape === 'sword' ? '13' : '16'} cy="-5" r="0.9" fill="#ffffff" />
    </svg>
  );
}

const styles = {
  root: {
    position: 'fixed',
    inset: 0,
    width: '100vw',
    height: '100vh',
    zIndex: 9999,
    overflow: 'hidden',
    userSelect: 'none',
    touchAction: 'none',
    background:
      'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.28), transparent 48%), linear-gradient(180deg, #075985 0%, #0c4a6e 36%, #082f49 75%, #04192b 100%)',
    fontFamily: 'inherit',
  },
  rayLayer: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    background:
      'repeating-linear-gradient(115deg, rgba(186, 230, 253, 0.05) 0px, rgba(186, 230, 253, 0.05) 38px, transparent 38px, transparent 115px)',
    zIndex: 1,
  },
  seafloor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 54,
    background: 'linear-gradient(180deg, rgba(120, 53, 15, 0.35), rgba(69, 26, 3, 0.92))',
    borderTop: '2px solid rgba(251, 191, 36, 0.25)',
    pointerEvents: 'none',
    zIndex: 2,
  },
  hudTop: {
    position: 'fixed',
    top: 12,
    left: 12,
    right: 12,
    zIndex: 20,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    pointerEvents: 'none',
  },
  hudGroup: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    pointerEvents: 'auto',
  },
  pill: {
    background: 'rgba(15, 23, 42, 0.72)',
    backdropFilter: 'blur(8px)',
    color: '#f8fafc',
    border: '1px solid rgba(148, 163, 184, 0.32)',
    borderRadius: 12,
    padding: '7px 12px',
    fontSize: 12.5,
    fontWeight: 800,
    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.28)',
  },
  cashOutBtn: {
    background: 'linear-gradient(90deg, #16a34a, #15803d)',
    color: '#ffffff',
    border: '1px solid #86efac',
    borderRadius: 12,
    padding: '8px 14px',
    fontSize: 12.5,
    fontWeight: 900,
    cursor: 'pointer',
    boxShadow: '0 8px 20px rgba(22, 163, 74, 0.35)',
  },
  exitBtn: {
    background: 'rgba(30, 41, 59, 0.88)',
    color: '#f1f5f9',
    border: '1px solid rgba(203, 213, 225, 0.35)',
    borderRadius: 12,
    padding: '8px 13px',
    fontSize: 12.5,
    fontWeight: 800,
    cursor: 'pointer',
  },
  alertBanner: {
    position: 'fixed',
    top: 64,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 22,
    background: 'rgba(127, 29, 29, 0.92)',
    color: '#fef2f2',
    border: '1.5px solid #fca5a5',
    borderRadius: 999,
    padding: '6px 16px',
    fontSize: 12.5,
    fontWeight: 900,
    boxShadow: '0 10px 24px rgba(0, 0, 0, 0.4)',
    pointerEvents: 'none',
    whiteSpace: 'nowrap',
  },
  bottomControls: {
    position: 'fixed',
    bottom: 16,
    left: 16,
    right: 16,
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    pointerEvents: 'none',
  },
  tipBox: {
    background: 'rgba(15, 23, 42, 0.68)',
    color: '#bae6fd',
    border: '1px solid rgba(125, 211, 252, 0.25)',
    borderRadius: 10,
    padding: '6px 11px',
    fontSize: 11.5,
    fontWeight: 700,
    pointerEvents: 'none',
  },
  dashBtn: {
    pointerEvents: 'auto',
    background: 'linear-gradient(90deg, #0284c7, #2563eb)',
    color: '#ffffff',
    border: '1.5px solid #93c5fd',
    borderRadius: 14,
    padding: '10px 16px',
    fontSize: 13,
    fontWeight: 900,
    cursor: 'pointer',
    boxShadow: '0 8px 22px rgba(37, 99, 235, 0.4)',
  },
  overlayCard: {
    position: 'fixed',
    inset: 0,
    zIndex: 30,
    background: 'rgba(2, 6, 23, 0.72)',
    backdropFilter: 'blur(5px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalBox: {
    background: 'linear-gradient(180deg, #0f172a, #1e293b)',
    color: '#f8fafc',
    border: '2px solid #38bdf8',
    borderRadius: 20,
    padding: 22,
    maxWidth: 440,
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
  },
};

const BUBBLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 5.7 + 3) % 98}%`,
  size: 5 + (i % 4) * 3,
  duration: 6 + (i % 5) * 2.2,
  delay: -(i * 1.3),
}));

export function FishDevourModal({
  isOpen = true,
  onClose,
  money = 0,
  onUpdateGame,
}) {
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const [massG, setMassG] = useState(START_MASS_G);
  const [eatenCount, setEatenCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState(
    'Thử thách: chỉ ăn được cá nhẹ hơn ít nhất 18%! Cá lớn sẽ truy đuổi & tiêu hao khối lượng.'
  );
  const [bossWarning, setBossWarning] = useState(null);
  const [dashReady, setDashReady] = useState(true);
  const [roundEnded, setRoundEnded] = useState(null);

  const [renderState, setRenderState] = useState({
    px: 640,
    py: 360,
    pDir: 1,
    pRadius: 24,
    tailPhase: 0,
    hurtFlash: 0,
    npcs: [],
    popups: [],
  });

  const moneyRef = useRef(money);
  moneyRef.current = money;

  const onUpdateRef = useRef(onUpdateGame);
  onUpdateRef.current = onUpdateGame;

  const roundEndedRef = useRef(null);
  roundEndedRef.current = roundEnded;

  const rootRef = useRef(null);

  const gameRef = useRef({
    px: 640,
    py: 360,
    pDir: 1,
    massG: START_MASS_G,
    eatenCount: 0,
    pointerX: null,
    pointerY: null,
    keys: new Set(),
    dashUntil: 0,
    dashCooldownUntil: 0,
    hurtFlash: 0,
    tailPhase: 0,
    staminaDrainTimer: 0,
    spawnTimer: 0,
    bossTimer: 11,
    npcs: [],
    popups: [],
  });

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const initOcean = useCallback((w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const initialNpcs = [];
    // Giảm số cá khởi tạo xuống 16 con để màn hình thoáng và dễ né cá lớn
    const totalInit = 16;

    for (let i = 0; i < totalInit; i++) {
      let tierBucket = 'small';
      if (i >= Math.floor(totalInit * 0.5) && i < Math.floor(totalInit * 0.8)) {
        tierBucket = 'medium';
      } else if (i >= Math.floor(totalInit * 0.8)) {
        tierBucket = 'giant';
      }

      // Rải đều khắp màn hình nhưng chừa vùng an toàn quanh tâm khởi điểm của người chơi
      let x = 90 + Math.random() * Math.max(140, w - 180);
      let y = 92 + Math.random() * Math.max(140, h - 170);
      if (Math.hypot(x - cx, y - cy) < 150) {
        x = x < cx ? Math.max(85, x - 170) : Math.min(w - 85, x + 170);
      }

      initialNpcs.push(
        createFishNpc(w, h, START_MASS_G, {
          tierBucket,
          initialPos: { x, y },
        })
      );
    }

    gameRef.current = {
      px: cx,
      py: cy,
      pDir: 1,
      massG: START_MASS_G,
      eatenCount: 0,
      pointerX: null,
      pointerY: null,
      keys: new Set(),
      dashUntil: 0,
      dashCooldownUntil: 0,
      hurtFlash: 0,
      tailPhase: 0,
      staminaDrainTimer: 0,
      spawnTimer: 0.9,
      bossTimer: 10.5,
      npcs: initialNpcs,
      popups: [],
    };
    setMassG(START_MASS_G);
    setEatenCount(0);
    setRoundEnded(null);
    setBossWarning(null);
    setDashReady(true);
    setStatusMsg(
      'Thử thách: chỉ ăn được cá nhẹ hơn ít nhất 18%! Cá lớn sẽ truy đuổi & tiêu hao khối lượng.'
    );
  }, []);

  useEffect(() => {
    if (isOpen === false) return;
    initOcean(viewport.w, viewport.h);
  }, [isOpen, initOcean]);

  const triggerDash = useCallback(() => {
    if (roundEndedRef.current) return;
    const now = performance.now();
    const g = gameRef.current;
    if (now < g.dashCooldownUntil) return;
    g.dashUntil = now + 240;
    g.dashCooldownUntil = now + 1850;
    setDashReady(false);
    setTimeout(() => setDashReady(true), 1850);
  }, []);

  useEffect(() => {
    if (isOpen === false) return;
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '].includes(k)) {
        e.preventDefault();
      }
      // Khi dùng bàn phím thì tắt khóa theo con trỏ chuột
      gameRef.current.pointerX = null;
      gameRef.current.pointerY = null;
      gameRef.current.keys.add(k);
      if (e.code === 'Space' || e.code === 'ShiftLeft') {
        triggerDash();
      }
    };
    const onKeyUp = (e) => {
      gameRef.current.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isOpen, triggerDash]);

  // Vòng lặp mô phỏng đại dương 60fps với cơ chế thử thách cao hơn
  useEffect(() => {
    if (isOpen === false) return;
    let rafId;
    let lastTs = performance.now();

    const loop = (now) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const g = gameRef.current;

      const isDashing = now < g.dashUntil;
      g.tailPhase += dt * (isDashing ? 28 : 13);
      if (g.hurtFlash > 0) g.hurtFlash = Math.max(0, g.hurtFlash - dt * 2.5);

      const pRadius = Math.max(18, Math.min(76, Math.round(13 + Math.pow(g.massG, 0.36) * 2.55)));

      if (!roundEndedRef.current) {
        // Thử thách trao đổi chất: cá càng to càng tốn năng lượng duy trì (mỗi 2.2 giây hao nhẹ khối lượng)
        if (g.massG > START_MASS_G) {
          g.staminaDrainTimer += dt;
          if (g.staminaDrainTimer >= 2.2) {
            g.staminaDrainTimer = 0;
            const metabLoss = Math.max(2, Math.round(g.massG * 0.018));
            g.massG = Math.max(START_MASS_G, g.massG - metabLoss);
            setMassG(g.massG);
          }
        }

        let moveX = 0;
        let moveY = 0;
        if (g.keys.has('arrowleft') || g.keys.has('a')) moveX -= 1;
        if (g.keys.has('arrowright') || g.keys.has('d')) moveX += 1;
        if (g.keys.has('arrowup') || g.keys.has('w')) moveY -= 1;
        if (g.keys.has('arrowdown') || g.keys.has('s')) moveY += 1;

        // Cá càng lớn bơi càng nặng nề hơn
        const baseSpeed = Math.max(135, 250 - Math.log10(g.massG + 10) * 32);
        const speed = baseSpeed * (isDashing ? 1.85 : 1);

        if (moveX !== 0 || moveY !== 0) {
          const len = Math.hypot(moveX, moveY) || 1;
          g.px += (moveX / len) * speed * dt;
          g.py += (moveY / len) * speed * dt;
          if (Math.abs(moveX) > 0.05) g.pDir = moveX > 0 ? 1 : -1;
        } else if (typeof g.pointerX === 'number' && typeof g.pointerY === 'number') {
          const dx = g.pointerX - g.px;
          const dy = g.pointerY - g.py;
          const dist = Math.hypot(dx, dy);
          if (dist > 1) {
            if (Math.abs(dx) > 1.5) g.pDir = dx > 0 ? 1 : -1;
            // Khi đang lướt (Dash) thì tăng tốc vượt mức trỏ chuột
            if (isDashing) {
              const step = Math.max(dist, speed * dt);
              g.px += (dx / dist) * Math.min(dist + 26, step);
              g.py += (dy / dist) * Math.min(dist + 26, step);
            } else {
              g.px = g.pointerX;
              g.py = g.pointerY;
            }
          }
        }

        g.px = Math.max(pRadius + 8, Math.min(w - pRadius - 8, g.px));
        g.py = Math.max(72 + pRadius, Math.min(h - 56 - pRadius, g.py));

        // Giới hạn tối đa 22 con cá trên màn hình để giữ không gian thoáng
        g.spawnTimer -= dt;
        if (g.spawnTimer <= 0 && g.npcs.length < 22) {
          g.spawnTimer = 0.75 + Math.random() * 0.55;
          g.npcs.push(createFishNpc(w, h, g.massG));
        }

        g.bossTimer -= dt;
        if (g.bossTimer <= 0 && g.npcs.length < 24) {
          g.bossTimer = 10.0 + Math.random() * 4.5;
          const boss = createFishNpc(w, h, g.massG, { forceBoss: true });
          g.npcs.push(boss);
          setBossWarning(`⚠️ Cảnh báo: ${boss.name} (${formatMass(boss.mass)}) đang săn mồi!`);
          setTimeout(() => setBossWarning(null), 3200);
        }

        const remaining = [];
        for (const npc of g.npcs) {
          npc.wobblePhase += dt * 4.6;
          if (npc.biteCooldown > 0) npc.biteCooldown = Math.max(0, npc.biteCooldown - dt);

          let vx = npc.vx;
          let vy = npc.vy + Math.sin(npc.wobblePhase) * 22 * dt;

          const toPx = g.px - npc.x;
          const toPy = g.py - npc.y;
          const d = Math.hypot(toPx, toPy) || 1;
          const challenge = evaluateNpcChallenge(npc, g.massG);

          // Cá lớn / săn mồi chủ động truy đuổi người chơi
          if (!challenge.canEat && npc.mass >= g.massG * 1.05 && d < 390) {
            const chaseForce = (55 + npc.aggro * 95) * npc.agility;
            vx += (toPx / d) * chaseForce * dt;
            vy += (toPy / d) * chaseForce * dt;
          } else if (challenge.canEat && d < 210 && npc.mass < g.massG * 0.55) {
            // Cá nhỏ cảnh giác và né khi người chơi lại gần
            const fleeForce = 68 * npc.agility;
            vx -= (toPx / d) * fleeForce * dt;
            vy -= (toPy / d) * fleeForce * dt;
          }

          // Giới hạn vận tốc NPC để giữ nhịp bơi ổn định
          const maxNpcSpeed = Math.max(95, Math.hypot(npc.vx, npc.vy) * 1.45);
          const curSpeed = Math.hypot(vx, vy);
          if (curSpeed > maxNpcSpeed) {
            vx = (vx / curSpeed) * maxNpcSpeed;
            vy = (vy / curSpeed) * maxNpcSpeed;
          }

          let nextX = npc.x + vx * dt;
          let nextY = npc.y + vy * dt;

          if (nextY < 74 + npc.radius || nextY > h - 60 - npc.radius) {
            vy = -vy;
            npc.vy = -Math.abs(npc.vy || 35) * (nextY < 74 + npc.radius ? -1 : 1);
            nextY = Math.max(74 + npc.radius, Math.min(h - 60 - npc.radius, nextY));
          }

          const distToPlayer = Math.hypot(nextX - g.px, nextY - g.py);
          // Hitbox chặt chẽ hơn (0.68) để tránh ăn hụt hoặc chạm mép oan uổng
          const hitDist = pRadius + npc.radius * 0.68;

          if (distToPlayer < hitDist) {
            if (challenge.canEat) {
              // Cá giáp/gai/săn mồi cần cắn nhiều lần mới nuốt gọn
              if (challenge.bitesRequired > 1 && npc.hpBites < challenge.bitesRequired && npc.biteCooldown === 0) {
                npc.hpBites += 1;
                npc.biteCooldown = 0.55;
                const chipGain = Math.max(5, Math.round(npc.mass * 0.12));
                g.massG += chipGain;
                setMassG(g.massG);
                setStatusMsg(`🛡️ ${npc.name} có lớp giáp! Cắn thêm 1 lần nữa để nuốt gọn (+${formatMass(chipGain)})!`);
                g.popups.push({
                  id: `pop_${now}_${Math.random()}`,
                  x: nextX,
                  y: nextY - 14,
                  text: `GIÁP +${formatMass(chipGain)}`,
                  color: '#93c5fd',
                  life: 0.9,
                });
                // Bật nhẹ NPC ra để người chơi căn cú cắn quyết định
                const bounceAngle = Math.atan2(nextY - g.py, nextX - g.px);
                nextX += Math.cos(bounceAngle) * 34;
                nextY += Math.sin(bounceAngle) * 34;
                remaining.push({ ...npc, x: nextX, y: nextY, vx, vy });
                continue;
              }

              // Lợi nhuận chia đều hơn (26% khối lượng mồi) để leo cấp có tính toán
              const gainG = Math.max(6, Math.round(npc.mass * 0.26));
              g.massG += gainG;
              g.eatenCount += 1;
              setMassG(g.massG);
              setEatenCount(g.eatenCount);
              setStatusMsg(`🍽️ Nuốt ${npc.name} (${formatMass(npc.mass)}) -> +${formatMass(gainG)}!`);
              g.popups.push({
                id: `pop_${now}_${Math.random()}`,
                x: nextX,
                y: nextY - 12,
                text: `+${formatMass(gainG)}`,
                color: '#fde047',
                life: 0.9,
              });
              continue;
            } else {
              // Không đủ ngưỡng ăn: mất khối lượng nặng hơn (35%) và bị hất văng mạnh hơn
              const lossG = Math.max(18, Math.round(g.massG * 0.35));
              g.massG = Math.max(0, g.massG - lossG);
              g.hurtFlash = 1;
              setMassG(g.massG);
              g.popups.push({
                id: `pop_${now}_${Math.random()}`,
                x: g.px,
                y: g.py - 16,
                text: `-${formatMass(lossG)}`,
                color: '#f87171',
                life: 1.0,
              });

              const pushAngle = Math.atan2(g.py - nextY, g.px - nextX);
              g.px = Math.max(pRadius + 10, Math.min(w - pRadius - 10, g.px + Math.cos(pushAngle) * 72));
              g.py = Math.max(76 + pRadius, Math.min(h - 60 - pRadius, g.py + Math.sin(pushAngle) * 72));
              if (typeof g.pointerX === 'number') {
                g.pointerX = g.px;
                g.pointerY = g.py;
              }

              if (g.massG < MIN_MASS_G) {
                roundEndedRef.current = 'exhausted';
                setRoundEnded('exhausted');
                setStatusMsg('Cá của bạn đã kiệt sức vì đụng cá lớn! Có thể rút tiền phần còn lại hoặc bơi lại.');
              } else {
                const reqText = formatMass(Math.ceil(challenge.eatThreshold));
                setStatusMsg(
                  `💥 Chưa đủ sức nuốt ${npc.name} (cần ≥ ${reqText})! Mất ${formatMass(lossG)}!`
                );
              }
              remaining.push({ ...npc, x: nextX, y: nextY, vx, vy });
              continue;
            }
          }

          const outLeft = vx < 0 && nextX < -npc.radius - 60;
          const outRight = vx > 0 && nextX > w + npc.radius + 60;
          if (!outLeft && !outRight) {
            remaining.push({ ...npc, x: nextX, y: nextY, vx, vy });
          }
        }
        g.npcs = remaining;
      }

      g.popups = g.popups
        .map((p) => ({ ...p, y: p.y - 34 * dt, life: p.life - dt }))
        .filter((p) => p.life > 0);

      setRenderState({
        px: g.px,
        py: g.py,
        pDir: g.pDir,
        pRadius,
        tailPhase: g.tailPhase,
        hurtFlash: g.hurtFlash,
        npcs: g.npcs,
        popups: g.popups,
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen]);

  if (isOpen === false) return null;

  const stage = getStageForMass(massG);
  const cashValue = calculateFishCashValue(massG);

  const handleCashOutAndClose = (shouldClose = true) => {
    const payout = calculateFishCashValue(gameRef.current.massG);
    if (payout > 0) {
      onUpdateRef.current?.((prev) => ({
        ...prev,
        money: (prev.money || 0) + payout,
      }));
    }
    if (shouldClose) {
      onClose?.();
    } else {
      setRoundEnded('cashed_out');
    }
  };

  const handlePointerMove = (e) => {
    const rect = rootRef.current?.getBoundingClientRect();
    const x = rect ? e.clientX - rect.left : e.clientX;
    const y = rect ? e.clientY - rect.top : e.clientY;
    gameRef.current.pointerX = x;
    gameRef.current.pointerY = y;
  };

  const tailAngle = Math.sin(renderState.tailPhase) * 20;

  return (
    <div
      ref={rootRef}
      style={styles.root}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerMove}
    >
      <div style={styles.rayLayer} />
      {BUBBLES.map((b) => (
        <div
          key={b.id}
          style={{
            position: 'absolute',
            left: b.left,
            bottom: -20,
            width: b.size,
            height: b.size,
            borderRadius: '999px',
            background: 'rgba(224, 242, 254, 0.24)',
            border: '1px solid rgba(255, 255, 255, 0.35)',
            pointerEvents: 'none',
            zIndex: 2,
            animation: `fishBubbleRise ${b.duration}s linear ${b.delay}s infinite`,
          }}
        />
      ))}

      <style>{`
        @keyframes fishBubbleRise {
          0% { transform: translateY(0) scale(0.9); opacity: 0.15; }
          50% { opacity: 0.55; }
          100% { transform: translateY(-105vh) scale(1.15); opacity: 0; }
        }
      `}</style>

      <div style={styles.seafloor} />

      <div style={styles.hudTop}>
        <div style={styles.hudGroup}>
          <div style={{ ...styles.pill, borderColor: stage.badge, color: '#fef08a' }}>
            🐟 {stage.title} • {formatMass(massG)}
          </div>
          <div style={styles.pill}>
            🍽️ Đã nuốt: {eatenCount} cá • Hệ số x{stage.mult}
          </div>
          <div style={{ ...styles.pill, background: 'rgba(20, 83, 45, 0.85)', borderColor: '#86efac', color: '#dcfce7' }}>
            💰 Quy đổi: {cashValue.toLocaleString('vi-VN')}đ (Ví: {Math.round(money).toLocaleString('vi-VN')}đ)
          </div>
        </div>

        <div style={styles.hudGroup}>
          <button
            type="button"
            onClick={() => handleCashOutAndClose(false)}
            style={styles.cashOutBtn}
          >
            💵 Chốt {cashValue.toLocaleString('vi-VN')}đ
          </button>
          <button
            type="button"
            onClick={() => handleCashOutAndClose(true)}
            style={styles.exitBtn}
          >
            🚪 Rút & Thoát
          </button>
        </div>
      </div>

      {bossWarning && <div style={styles.alertBanner}>{bossWarning}</div>}

      {renderState.npcs.map((npc) => {
        const challenge = evaluateNpcChallenge(npc, massG);
        const { canEat, isDanger, isArmored, bitesRequired } = challenge;
        const leftBites = Math.max(0, bitesRequired - (npc.hpBites - 1));
        return (
          <div
            key={npc.id}
            style={{
              position: 'absolute',
              left: npc.x,
              top: npc.y,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              zIndex: canEat ? 5 : 7,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                position: 'absolute',
                bottom: '100%',
                marginBottom: 2,
                fontSize: 10,
                fontWeight: 800,
                padding: '1px 6px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                color: '#ffffff',
                background: isDanger
                  ? 'rgba(220, 38, 38, 0.86)'
                  : canEat
                  ? 'rgba(22, 163, 74, 0.82)'
                  : 'rgba(217, 119, 6, 0.88)',
              }}
            >
              {npc.name} • {formatMass(npc.mass)}
              {canEat && isArmored && leftBites > 1 ? ` • 🛡️x${leftBites}` : !canEat && !isDanger ? ' • CẦN LỚN HƠN' : ''}
            </div>
            {drawFishSvg({
              radius: npc.radius,
              dir: vxOrDir(npc.vx),
              bodyColor: npc.bodyColor,
              finColor: npc.finColor,
              accentColor: npc.accentColor,
              kind: npc.kind,
              shape: npc.shape,
              isPlayer: false,
              canEat,
              isDanger,
              tailSwing: tailAngle * 0.85,
            })}
          </div>
        );
      })}

      <div
        style={{
          position: 'absolute',
          left: renderState.px,
          top: renderState.py,
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
          zIndex: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: renderState.hurtFlash > 0.2 ? 0.65 : 1,
        }}
      >
        <div
          style={{
            position: 'absolute',
            bottom: '100%',
            marginBottom: 4,
            fontSize: 11,
            fontWeight: 900,
            padding: '2px 7px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
            color: '#0f172a',
            background: '#fef08a',
            boxShadow: '0 2px 8px rgba(0,0,0,0.35)',
          }}
        >
          BẠN • {formatMass(massG)}
        </div>
        {drawFishSvg({
          radius: renderState.pRadius,
          dir: renderState.pDir,
          bodyColor: '#38bdf8',
          finColor: '#facc15',
          accentColor: '#ffffff',
          kind: massG >= 1200 ? 'boss' : 'normal',
          shape: massG >= 3000 ? 'shark' : 'oval',
          isPlayer: true,
          canEat: false,
          isDanger: false,
          tailSwing: tailAngle,
        })}
      </div>

      {renderState.popups.map((p) => (
        <div
          key={p.id}
          style={{
            position: 'fixed',
            left: p.x,
            top: p.y,
            transform: 'translate(-50%, -50%)',
            color: p.color,
            fontWeight: 900,
            fontSize: 14,
            textShadow: '0 2px 6px rgba(0,0,0,0.85)',
            pointerEvents: 'none',
            zIndex: 15,
            opacity: Math.min(1, p.life),
          }}
        >
          {p.text}
        </div>
      ))}

      <div style={styles.bottomControls}>
        <div style={styles.tipBox}>
          {statusMsg} — Rê chuột / chạm hoặc dùng WASD / Mũi tên • Space để Lướt
        </div>

        <button
          type="button"
          onClick={triggerDash}
          style={{
            ...styles.dashBtn,
            opacity: dashReady ? 1 : 0.45,
          }}
        >
          ⚡ Lướt (Space)
        </button>
      </div>

      {roundEnded && (
        <div style={styles.overlayCard}>
          <div style={styles.modalBox}>
            <div style={{ fontSize: 34 }}>
              {roundEnded === 'cashed_out' ? '💰' : '🌊'}
            </div>
            <h2 style={{ margin: '8px 0 6px', fontSize: 20, fontWeight: 900 }}>
              {roundEnded === 'cashed_out'
                ? 'Đã Chốt Tiền Vào Quán!'
                : 'Cá Đã Kiệt Sức Vì Cá Lớn!'}
            </h2>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#cbd5e1', lineHeight: 1.5 }}>
              Cấp đạt được: <strong>{stage.title}</strong> • Khối lượng: <strong>{formatMass(massG)}</strong> • Đã nuốt: <strong>{eatenCount}</strong> cá
              <br />
              {roundEnded === 'cashed_out' ? (
                <>Đã cộng <strong>+{cashValue.toLocaleString('vi-VN')}đ</strong> vào quỹ quán!</>
              ) : (
                <>Giá trị quy đổi còn lại: <strong>{cashValue.toLocaleString('vi-VN')}đ</strong></>
              )}
            </p>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              {roundEnded === 'exhausted' && cashValue > 0 && (
                <button
                  type="button"
                  onClick={() => handleCashOutAndClose(false)}
                  style={styles.cashOutBtn}
                >
                  💵 Nhận {cashValue.toLocaleString('vi-VN')}đ
                </button>
              )}
              <button
                type="button"
                onClick={() => initOcean(viewport.w, viewport.h)}
                style={{
                  background: '#0284c7',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 12,
                  padding: '9px 15px',
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🔄 Bơi Lại Từ 50g
              </button>
              <button
                type="button"
                onClick={onClose}
                style={styles.exitBtn}
              >
                Đóng Cửa Sổ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function vxOrDir(vx) {
  return vx >= 0 ? 1 : -1;
}

export default FishDevourModal;
