import React, { useState, useEffect, useRef } from 'react';

const GOLD_PRICE_PER_PHAN = 85000; // 1 phân = 85.000đ -> 1 chỉ = 850.000đ -> 1 cây = 8.500.000đ

function formatGoldWeight(totalPhan) {
  const safePhan = Math.max(0, Math.floor(totalPhan || 0));
  const cay = Math.floor(safePhan / 100);
  const remAfterCay = safePhan % 100;
  const chi = Math.floor(remAfterCay / 10);
  const phan = remAfterCay % 10;

  const parts = [];
  if (cay > 0) parts.push(`${cay} cây`);
  if (chi > 0) parts.push(`${chi} chỉ`);
  if (phan > 0 || parts.length === 0) parts.push(`${phan} phân`);
  return parts.join(' ');
}

function generateMiningField() {
  const items = [];
  const totalNodes = 14;

  for (let i = 0; i < totalNodes; i++) {
    const roll = Math.random() * 100;
    let node;
    if (roll < 20) {
      const trapRoll = Math.random() * 100;
      if (trapRoll < 55) {
        node = {
          id: `node_${i}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'trap_small',
          label: 'Bẫy Gai Nhỏ',
          icon: '🪤',
          radius: 17,
          speedFactor: 0.9,
          penaltyRate: 0.08,
          penaltyDesc: 'Trừ 8% tiền mặt',
        };
      } else if (trapRoll < 88) {
        node = {
          id: `node_${i}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'trap_medium',
          label: 'Mìn Nổ Vừa',
          icon: '💣',
          radius: 21,
          speedFactor: 0.72,
          penaltyRate: 0.28,
          penaltyDesc: 'Trừ 28% tiền mặt',
        };
      } else {
        node = {
          id: `node_${i}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'trap_mega',
          label: 'Đại Địa Chấn',
          icon: '🌋',
          radius: 25,
          speedFactor: 0.55,
          penaltyRate: 0.7,
          penaltyDesc: 'MẤT 70% TIỀN MẶT!',
        };
      }
    } else if (roll < 50) {
      node = {
        id: `node_${i}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'rock',
        label: 'Đá Cuội',
        icon: '🪨',
        radius: 20,
        speedFactor: 0.52,
        phanValue: 0,
      };
    } else {
      const goldRoll = Math.random() * 100;
      if (goldRoll < 52) {
        const phan = 1 + Math.floor(Math.random() * 4);
        node = {
          id: `node_${i}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'gold_phan',
          label: `Vàng ${phan} Phân`,
          icon: '✨',
          radius: 14,
          speedFactor: 1.0,
          phanValue: phan,
        };
      } else if (goldRoll < 86) {
        const chi = 1 + Math.floor(Math.random() * 3);
        node = {
          id: `node_${i}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'gold_chi',
          label: `Vàng ${chi} Chỉ`,
          icon: '🪙',
          radius: 20,
          speedFactor: 0.68,
          phanValue: chi * 10,
        };
      } else {
        const cay = Math.random() < 0.8 ? 1 : 2;
        node = {
          id: `node_${i}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'gold_cay',
          label: `Vàng ${cay} Cây`,
          icon: '🏆',
          radius: 27,
          speedFactor: 0.42,
          phanValue: cay * 100,
        };
      }
    }

    let x = 60 + Math.random() * 480;
    let y = 140 + Math.random() * 205;
    for (let attempt = 0; attempt < 25; attempt++) {
      const tx = 55 + Math.random() * 490;
      const ty = 138 + Math.random() * 205;
      const tooClose = items.some(
        (existing) => Math.hypot(existing.x - tx, existing.y - ty) < existing.radius + node.radius + 14
      );
      if (!tooClose) {
        x = tx;
        y = ty;
        break;
      }
    }

    items.push({ ...node, x, y });
  }

  return items;
}

const styles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 9999,
    background: 'rgba(2, 6, 23, 0.78)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    overflowY: 'auto',
  },
  card: {
    background: '#fffbeb',
    borderRadius: 18,
    maxWidth: 780,
    width: '100%',
    maxHeight: '92vh',
    overflowY: 'auto',
    padding: 16,
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
    border: '2px solid #f59e0b',
    color: '#451a03',
  },
  header: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderBottom: '1px solid #fde68a',
    paddingBottom: 10,
    marginBottom: 10,
  },
  title: {
    margin: 0,
    fontSize: 17,
    fontWeight: 900,
    color: '#451a03',
  },
  sub: {
    fontSize: 11.5,
    color: '#92400e',
    marginTop: 2,
  },
  badgeGold: {
    fontSize: 12,
    fontWeight: 800,
    background: '#fef08a',
    color: '#713f12',
    padding: '5px 10px',
    borderRadius: 9,
    border: '1px solid #facc15',
  },
  badgeMoney: {
    fontSize: 12,
    fontWeight: 800,
    background: '#dcfce7',
    color: '#14532d',
    padding: '5px 10px',
    borderRadius: 9,
    border: '1px solid #86efac',
  },
  closeBtn: {
    padding: '6px 12px',
    borderRadius: 9,
    border: 'none',
    background: '#e2e8f0',
    color: '#0f172a',
    fontSize: 12,
    fontWeight: 800,
    cursor: 'pointer',
  },
  mineBox: {
    position: 'relative',
    width: '100%',
    height: 360,
    borderRadius: 14,
    overflow: 'hidden',
    border: '2px solid #b45309',
    cursor: 'pointer',
    userSelect: 'none',
    background: 'linear-gradient(180deg, #bae6fd 0%, #bae6fd 58px, #92400e 62px, #451a03 58%, #1c1917 100%)',
  },
  surfaceBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 60,
    background: 'linear-gradient(180deg, #bae6fd, #bbf7d0)',
    borderBottom: '4px solid #b45309',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    padding: '0 14px',
    zIndex: 2,
  },
  rigPill: {
    background: '#78350f',
    color: '#fef3c7',
    fontSize: 11.5,
    fontWeight: 800,
    padding: '4px 11px',
    borderRadius: 999,
    boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
  },
  logBar: {
    background: '#fef3c7',
    border: '1px solid #fcd34d',
    borderRadius: 10,
    padding: '8px 12px',
    marginTop: 10,
    fontSize: 12,
    fontWeight: 800,
    color: '#451a03',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  shopBox: {
    background: '#ffffff',
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
    border: '1px solid #fde68a',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
};

// Thằng chibi ngồi gập người (hunched/crouched) trên mặt đất, gồng/dồn lực kéo tời
function ChibiHunchedMiner({ hookState, isGripping }) {
  const isPulling = hookState === 'RETRACT';
  const isDropping = hookState === 'EXTEND';
  const torsoTilt = isPulling ? -14 : isDropping ? 18 : 10;
  const headDrop = isPulling ? 8 : isDropping ? 12 : 7;

  return (
    <g transform={`translate(300, 48)`}>
      {/* Đệm / bệ ngồi gập người */}
      <rect x="-24" y="4" width="48" height="7" rx="3.5" fill="#92400e" />

      {/* Chân ngồi gập đầu gối sát thân */}
      <path
        d="M -8 5 L -22 -3 L -14 -12"
        fill="none"
        stroke="#1e293b"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx="-14" cy="-13" rx="5.5" ry="3.2" fill="#334155" />

      {/* Thân + đầu gập về phía trước */}
      <g
        transform={`translate(0, 3) rotate(${torsoTilt})`}
        style={{ transition: 'transform 140ms ease-out' }}
      >
        {/* Áo bảo hộ chibi */}
        <rect x="-11" y="-22" width="22" height="20" rx="7" fill="#ea580c" stroke="#7c2d12" strokeWidth="2" />
        {/* Dây đeo chéo */}
        <line x1="-6" y1="-21" x2="4" y2="-3" stroke="#fde047" strokeWidth="2.2" />
        <line x1="6" y1="-21" x2="-4" y2="-3" stroke="#fde047" strokeWidth="2.2" />

        {/* Đầu gập cúi xuống */}
        <g transform={`translate(4, ${-28 + headDrop})`}>
          {/* Mặt chibi */}
          <circle cx="0" cy="0" r="10.5" fill="#fde68a" stroke="#78350f" strokeWidth="2" />
          {/* Mũ bảo hộ vàng */}
          <path d="M -11.5 -2 A 11.5 9 0 0 1 11.5 -2 Z" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
          <path d="M 5 -2 L 15 -1" stroke="#854d0e" strokeWidth="2.5" strokeLinecap="round" />

          {/* Biểu cảm gập người dồn lực / ngạc nhiên */}
          {isPulling ? (
            <>
              <line x1="-5" y1="0" x2="-1" y2="2" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
              <line x1="-5" y1="3" x2="-1" y2="1" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
              <line x1="2" y1="2" x2="6" y2="0" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
              <line x1="2" y1="1" x2="6" y2="3" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
              <path d="M -2 6 Q 1 4 4 6" fill="none" stroke="#991b1b" strokeWidth="1.8" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="-2.5" cy="1.5" r="1.7" fill="#0f172a" />
              <circle cx="4.5" cy="1.5" r="1.7" fill="#0f172a" />
              <path d="M -1 5.5 Q 1.5 7.5 4 5.5" fill="none" stroke="#7c2d12" strokeWidth="1.7" strokeLinecap="round" />
            </>
          )}
        </g>

        {/* Tay gập giữ dây tời */}
        <path
          d={
            isPulling
              ? 'M -2 -16 L -12 -9 L -4 -2'
              : 'M 3 -15 L 11 -8 L 3 -1'
          }
          fill="none"
          stroke="#fde68a"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Cụm ròng rọc / đầu tời ngay tại điểm thả dây (0, 0) */}
      <circle cx="0" cy="0" r="7.5" fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" />
      <circle cx="0" cy="0" r="2.5" fill={isGripping ? '#ef4444' : '#fef3c7'} />
    </g>
  );
}

// Đầu móc kẹp (claw / hook) xoay theo góc dây và mở ngàm khi thả / kẹp khi thu
function ClawHookHead({ x, y, angleDeg, hookState, hasCaught }) {
  const isOpen = hookState === 'EXTEND' || (hookState === 'SWING' && !hasCaught);
  const jawSpread = hasCaught ? 14 : isOpen ? 34 : 18;

  return (
    <g transform={`translate(${x}, ${y}) rotate(${-angleDeg})`}>
      {/* Khớp nối kẹp */}
      <circle cx="0" cy="0" r="5.5" fill="#eab308" stroke="#422006" strokeWidth="2" />
      <rect x="-3" y="3" width="6" height="6" rx="2" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.8" />

      {/* Ngàm kẹp trái */}
      <path
        d={`M -2 8 Q ${-8 - jawSpread * 0.35} 15 ${-6 - jawSpread * 0.25} 23 L ${-2 - jawSpread * 0.1} 20 Q ${-4 - jawSpread * 0.2} 15 0 9 Z`}
        fill="#e2e8f0"
        stroke="#0f172a"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Ngàm kẹp phải */}
      <path
        d={`M 2 8 Q ${8 + jawSpread * 0.35} 15 ${6 + jawSpread * 0.25} 23 L ${2 + jawSpread * 0.1} 20 Q ${4 + jawSpread * 0.2} 15 0 9 Z`}
        fill="#e2e8f0"
        stroke="#0f172a"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </g>
  );
}

export function GoldMiningModal({
  isOpen = true,
  onClose,
  money = 0,
  goldPhan = 0,
  onUpdateGame,
}) {
  const [nodes, setNodes] = useState(() => generateMiningField());
  const [angle, setAngle] = useState(0);
  const [hookState, setHookState] = useState('SWING');
  const [hookLen, setHookLen] = useState(36);
  const [caughtNode, setCaughtNode] = useState(null);
  const [logBanner, setLogBanner] = useState(
    'Bấm THẢ MÓC (hoặc phím Space) để đào vàng! Coi chừng cạm bẫy (20%)!'
  );

  const dirRef = useRef(1);
  const angleRef = useRef(0);
  const lenRef = useRef(36);
  const stateRef = useRef('SWING');
  const caughtRef = useRef(null);
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;

  const moneyRef = useRef(money);
  moneyRef.current = money;

  const onUpdateRef = useRef(onUpdateGame);
  onUpdateRef.current = onUpdateGame;

  useEffect(() => {
    if (isOpen === false) return;
    let rafId;
    let lastTs = performance.now();

    const ORIGIN_X = 300;
    const ORIGIN_Y = 48;
    const MAX_LEN = 335;

    const tick = (ts) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      if (stateRef.current === 'SWING') {
        let nextAngle = angleRef.current + dirRef.current * 82 * dt;
        if (nextAngle >= 72) {
          nextAngle = 72;
          dirRef.current = -1;
        } else if (nextAngle <= -72) {
          nextAngle = -72;
          dirRef.current = 1;
        }
        angleRef.current = nextAngle;
        setAngle(nextAngle);
      } else if (stateRef.current === 'EXTEND') {
        const nextLen = lenRef.current + 290 * dt;
        lenRef.current = nextLen;
        setHookLen(nextLen);

        const rad = (angleRef.current * Math.PI) / 180;
        const tipX = ORIGIN_X + Math.sin(rad) * nextLen;
        const tipY = ORIGIN_Y + Math.cos(rad) * nextLen;

        const hit = nodesRef.current.find(
          (n) => Math.hypot(n.x - tipX, n.y - tipY) <= n.radius + 10
        );

        if (hit) {
          caughtRef.current = hit;
          setCaughtNode(hit);
          setNodes((prev) => prev.filter((item) => item.id !== hit.id));
          stateRef.current = 'RETRACT';
          setHookState('RETRACT');
        } else if (nextLen >= MAX_LEN || tipX <= 15 || tipX >= 585 || tipY >= 355) {
          stateRef.current = 'RETRACT';
          setHookState('RETRACT');
        }
      } else if (stateRef.current === 'RETRACT') {
        const speedFactor = caughtRef.current ? caughtRef.current.speedFactor : 1.35;
        const nextLen = lenRef.current - 260 * speedFactor * dt;

        if (nextLen <= 36) {
          lenRef.current = 36;
          setHookLen(36);

          const finished = caughtRef.current;
          caughtRef.current = null;
          setCaughtNode(null);
          stateRef.current = 'SWING';
          setHookState('SWING');

          if (finished) {
            if (finished.kind.startsWith('gold_')) {
              onUpdateRef.current?.((prev) => ({
                ...prev,
                goldPhan: (prev.goldPhan || 0) + finished.phanValue,
              }));
              setLogBanner(
                `🎉 Đào trúng ${finished.label} (+${formatGoldWeight(finished.phanValue)})!`
              );
            } else if (finished.kind.startsWith('trap_')) {
              const curMoney = Math.max(0, moneyRef.current || 0);
              const lostAmount = Math.round(curMoney * finished.penaltyRate);
              onUpdateRef.current?.((prev) => ({
                ...prev,
                money: Math.max(0, (prev.money || 0) - lostAmount),
              }));
              setLogBanner(
                `💥 DÍNH ${finished.label.toUpperCase()} (${finished.penaltyDesc}) -> Mất ${lostAmount.toLocaleString('vi-VN')}đ!`
              );
            } else {
              setLogBanner('🪨 Kéo trúng đá cuội (30% rỗng), không có giá trị!');
            }
          } else {
            setLogBanner('Móc trượt rồi! Canh góc chuẩn rồi thả lại nhé.');
          }
        } else {
          lenRef.current = nextLen;
          setHookLen(nextLen);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen]);

  const handleDropHook = () => {
    if (stateRef.current !== 'SWING') return;
    if (nodes.length === 0) {
      setNodes(generateMiningField());
    }
    stateRef.current = 'EXTEND';
    setHookState('EXTEND');
  };

  useEffect(() => {
    if (isOpen === false) return;
    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowDown') {
        e.preventDefault();
        handleDropHook();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (isOpen === false) return null;

  const handleSellGold = (phanToSell) => {
    const qty = Math.min(Math.max(0, Math.floor(phanToSell)), goldPhan);
    if (qty <= 0) return;
    const earned = qty * GOLD_PRICE_PER_PHAN;
    onUpdateGame?.((prev) => ({
      ...prev,
      money: (prev.money || 0) + earned,
      goldPhan: Math.max(0, (prev.goldPhan || 0) - qty),
    }));
    setLogBanner(
      `💰 Đã bán ${formatGoldWeight(qty)} thu về +${earned.toLocaleString('vi-VN')}đ!`
    );
  };

  const handleNewMine = () => {
    if (stateRef.current !== 'SWING') return;
    setNodes(generateMiningField());
    setLogBanner('⛏️ Đã mở khu mỏ mới (Tỷ lệ: 20% Cạm bẫy • 30% Đá • 50% Vàng)!');
  };

  const rad = (angle * Math.PI) / 180;
  const hookTipX = 300 + Math.sin(rad) * hookLen;
  const hookTipY = 48 + Math.cos(rad) * hookLen;

  return (
    <div style={styles.backdrop} onClick={onClose}>
      <div style={styles.card} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div>
            <h2 style={styles.title}>⛏️ MỎ ĐÀO VÀNG CHIBI • PHÂN - CHỈ - CÂY</h2>
            <div style={styles.sub}>
              10 phân = 1 chỉ ({(GOLD_PRICE_PER_PHAN * 10).toLocaleString('vi-VN')}đ) • 10 chỉ = 1 cây ({(GOLD_PRICE_PER_PHAN * 100).toLocaleString('vi-VN')}đ)
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={styles.badgeGold}>Kho vàng: {formatGoldWeight(goldPhan)}</span>
            <span style={styles.badgeMoney}>{Math.round(money).toLocaleString('vi-VN')}đ</span>
            <button type="button" onClick={onClose} style={styles.closeBtn}>
              Đóng
            </button>
          </div>
        </div>

        {/* Khu vực hầm mỏ */}
        <div onClick={handleDropHook} style={styles.mineBox}>
          <div style={styles.surfaceBar}>
            <div style={styles.rigPill}>
              Bấm màn hình / Space thả kẹp
            </div>
          </div>

          <svg
            viewBox="0 0 600 360"
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 3 }}
          >
            {/* Dây cáp nối từ đầu tời xuống đầu kẹp */}
            <line
              x1={300}
              y1={48}
              x2={hookTipX}
              y2={hookTipY}
              stroke="#1e293b"
              strokeWidth="3.2"
            />

            {/* Đầu kẹp / móc ở cuối dây */}
            <ClawHookHead
              x={hookTipX}
              y={hookTipY}
              angleDeg={angle}
              hookState={hookState}
              hasCaught={Boolean(caughtNode)}
            />

            {/* Chibi ngồi gập người điều khiển tời */}
            <ChibiHunchedMiner
              hookState={hookState}
              isGripping={Boolean(caughtNode)}
            />
          </svg>

          {caughtNode && (
            <div
              style={{
                position: 'absolute',
                left: `${(hookTipX / 600) * 100}%`,
                top: `${((hookTipY + 24) / 360) * 100}%`,
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'none',
                zIndex: 4,
              }}
            >
              <span style={{ fontSize: 24 }}>{caughtNode.icon}</span>
            </div>
          )}

          {nodes.map((node) => {
            const isTrap = node.kind.startsWith('trap_');
            const isGold = node.kind.startsWith('gold_');
            return (
              <div
                key={node.id}
                style={{
                  position: 'absolute',
                  left: `${(node.x / 600) * 100}%`,
                  top: `${(node.y / 360) * 100}%`,
                  width: node.radius * 2,
                  height: node.radius * 2,
                  transform: 'translate(-50%, -50%)',
                  borderRadius: '999px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isGold
                    ? 'rgba(250, 204, 21, 0.25)'
                    : isTrap
                    ? 'rgba(239, 68, 68, 0.25)'
                    : 'rgba(148, 163, 184, 0.22)',
                  border: isGold
                    ? '1.5px solid rgba(253, 224, 71, 0.85)'
                    : isTrap
                    ? '1.5px solid rgba(248, 113, 113, 0.85)'
                    : '1.5px solid rgba(203, 213, 225, 0.5)',
                  zIndex: 2,
                }}
              >
                <span style={{ fontSize: 20, lineHeight: 1 }}>{node.icon}</span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 800,
                    color: '#ffffff',
                    background: 'rgba(0, 0, 0, 0.68)',
                    padding: '1px 5px',
                    borderRadius: 5,
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {node.label}
                </span>
              </div>
            );
          })}

          {nodes.length === 0 && hookState === 'SWING' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(0,0,0,0.55)',
                zIndex: 5,
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNewMine();
                }}
                style={{
                  padding: '10px 16px',
                  borderRadius: 12,
                  border: 'none',
                  background: '#f59e0b',
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: 13.5,
                  cursor: 'pointer',
                }}
              >
                ⛏️ Đào hết mỏ rồi! Bấm mở hầm mới
              </button>
            </div>
          )}
        </div>

        {/* Thanh thông báo trạng thái */}
        <div style={styles.logBar}>
          <span>{logBanner}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              disabled={hookState !== 'SWING'}
              onClick={handleDropHook}
              style={{
                padding: '6px 12px',
                borderRadius: 9,
                border: 'none',
                background: '#d97706',
                color: '#fff',
                fontWeight: 800,
                fontSize: 12,
                cursor: hookState === 'SWING' ? 'pointer' : 'not-allowed',
                opacity: hookState === 'SWING' ? 1 : 0.45,
              }}
            >
              🪝 Thả móc
            </button>
            <button
              type="button"
              disabled={hookState !== 'SWING'}
              onClick={handleNewMine}
              style={{
                padding: '6px 12px',
                borderRadius: 9,
                border: 'none',
                background: '#44403c',
                color: '#fff',
                fontWeight: 800,
                fontSize: 12,
                cursor: hookState === 'SWING' ? 'pointer' : 'not-allowed',
                opacity: hookState === 'SWING' ? 1 : 0.45,
              }}
            >
              Đổi hầm mới
            </button>
          </div>
        </div>

        {/* Quầy bán vàng ra tiền */}
        <div style={styles.shopBox}>
          <div style={{ fontSize: 12, color: '#334155' }}>
            <div style={{ fontWeight: 900, color: '#0f172a', fontSize: 13 }}>
              🏪 Tiệm Kim Hoàn (Quy đổi vàng ra tiền)
            </div>
            <div>
              Hiện có: <strong>{formatGoldWeight(goldPhan)}</strong> ({goldPhan} phân) • Giá:{' '}
              <strong>{GOLD_PRICE_PER_PHAN.toLocaleString('vi-VN')}đ / phân</strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              disabled={goldPhan < 1}
              onClick={() => handleSellGold(1)}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: 'none',
                background: '#f59e0b',
                color: '#fff',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: goldPhan >= 1 ? 'pointer' : 'not-allowed',
                opacity: goldPhan >= 1 ? 1 : 0.4,
              }}
            >
              Bán 1 phân (+85k)
            </button>
            <button
              type="button"
              disabled={goldPhan < 10}
              onClick={() => handleSellGold(10)}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: 'none',
                background: '#ea580c',
                color: '#fff',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: goldPhan >= 10 ? 'pointer' : 'not-allowed',
                opacity: goldPhan >= 10 ? 1 : 0.4,
              }}
            >
              Bán 1 chỉ (+850k)
            </button>
            <button
              type="button"
              disabled={goldPhan < 100}
              onClick={() => handleSellGold(100)}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: 'none',
                background: '#ca8a04',
                color: '#fff',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: goldPhan >= 100 ? 'pointer' : 'not-allowed',
                opacity: goldPhan >= 100 ? 1 : 0.4,
              }}
            >
              Bán 1 cây (+8.5tr)
            </button>
            <button
              type="button"
              disabled={goldPhan <= 0}
              onClick={() => handleSellGold(goldPhan)}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: 'none',
                background: '#16a34a',
                color: '#fff',
                fontSize: 11.5,
                fontWeight: 900,
                cursor: goldPhan > 0 ? 'pointer' : 'not-allowed',
                opacity: goldPhan > 0 ? 1 : 0.4,
              }}
            >
              Bán hết ({(goldPhan * GOLD_PRICE_PER_PHAN).toLocaleString('vi-VN')}đ)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GoldMiningModal;
