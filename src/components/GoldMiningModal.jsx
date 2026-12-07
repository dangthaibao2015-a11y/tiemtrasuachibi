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
    // Tỷ lệ: 20% cạm bẫy | 30% đá/đất rỗng | 50% vàng (phân - chỉ - cây)
    let node;
    if (roll < 20) {
      // Cạm bẫy 20%
      const trapRoll = Math.random() * 100;
      if (trapRoll < 55) {
        node = {
          id: `node_${i}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'trap_small',
          label: 'Bẫy Gai Nhỏ',
          icon: '🪤',
          radius: 17,
          speedFactor: 0.9,
          penaltyRate: 0.08, // Trừ 8% tiền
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
          penaltyRate: 0.28, // Trừ 28% tiền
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
          penaltyRate: 0.7, // Lớn nhất mất 70% tiền
          penaltyDesc: 'MẤT 70% TIỀN MẶT!',
        };
      }
    } else if (roll < 50) {
      // Đá / sỏi thường 30%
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
      // Vàng 50% (tính theo phân - chỉ - cây)
      const goldRoll = Math.random() * 100;
      if (goldRoll < 52) {
        const phan = 1 + Math.floor(Math.random() * 4); // 1 - 4 phân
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
        const chi = 1 + Math.floor(Math.random() * 3); // 1 - 3 chỉ (10 - 30 phân)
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
        const cay = Math.random() < 0.8 ? 1 : 2; // 1 - 2 cây (100 - 200 phân)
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

    // Đặt vị trí ngẫu nhiên không chồng lấn quá sát
    let x = 60 + Math.random() * 480;
    let y = 135 + Math.random() * 210;
    for (let attempt = 0; attempt < 25; attempt++) {
      const tx = 55 + Math.random() * 490;
      const ty = 130 + Math.random() * 215;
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

export function GoldMiningModal({
  isOpen = true,
  onClose,
  money = 0,
  goldPhan = 0,
  onUpdateGame,
}) {
  const [nodes, setNodes] = useState(() => generateMiningField());
  const [angle, setAngle] = useState(0); // -70 đến +70 độ
  const [hookState, setHookState] = useState('SWING'); // SWING | EXTEND | RETRACT
  const [hookLen, setHookLen] = useState(36);
  const [caughtNode, setCaughtNode] = useState(null);
  const [logBanner, setLogBanner] = useState(
    'Bấm THẢ MÓC (hoặc phím Space) để đào vàng! Coi chừng cạm bẫy (20%)!'
  );
  const [sellPhanInput, setSellPhanInput] = useState(1);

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
    setSellPhanInput((prev) => {
      if (goldPhan <= 0) return 1;
      return Math.min(Math.max(1, prev), goldPhan);
    });
  }, [goldPhan]);

  // Vòng lặp điều khiển móc câu
  useEffect(() => {
    if (isOpen === false) return;
    let rafId;
    let lastTs = performance.now();

    const ORIGIN_X = 300;
    const ORIGIN_Y = 48;
    const MAX_LEN = 340;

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

        // Kiểm tra chạm vật phẩm
        const hit = nodesRef.current.find(
          (n) => Math.hypot(n.x - tipX, n.y - tipY) <= n.radius + 10
        );

        if (hit) {
          caughtRef.current = hit;
          setCaughtNode(hit);
          setNodes((prev) => prev.filter((item) => item.id !== hit.id));
          stateRef.current = 'RETRACT';
          setHookState('RETRACT');
        } else if (nextLen >= MAX_LEN || tipX <= 15 || tipX >= 585 || tipY >= 365) {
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
                `🎉 Đào trúng ${finished.label} (+${formatGoldWeight(
                  finished.phanValue
                )})!`
              );
            } else if (finished.kind.startsWith('trap_')) {
              const curMoney = Math.max(0, moneyRef.current || 0);
              const lostAmount = Math.round(curMoney * finished.penaltyRate);
              onUpdateRef.current?.((prev) => ({
                ...prev,
                money: Math.max(0, (prev.money || 0) - lostAmount),
              }));
              setLogBanner(
                `💥 DÍNH ${finished.label.toUpperCase()} (${
                  finished.penaltyDesc
                }) -> Mất ${lostAmount.toLocaleString('vi-VN')}đ!`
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
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="bg-amber-50 rounded-2xl max-w-3xl w-full p-5 shadow-2xl border-2 border-amber-400 space-y-3">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-2.5">
          <div>
            <h2 className="text-lg font-extrabold text-amber-950">
              ⛏️ MỎ ĐÀO VÀNG CHIBI • PHÂN - CHỈ - CÂY
            </h2>
            <p className="text-[11px] text-amber-800">
              10 phân = 1 chỉ ({(GOLD_PRICE_PER_PHAN * 10).toLocaleString('vi-VN')}đ) • 10 chỉ = 1 cây ({(GOLD_PRICE_PER_PHAN * 100).toLocaleString('vi-VN')}đ)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold bg-yellow-200 text-amber-950 px-2.5 py-1 rounded-lg border border-yellow-400">
              Kho vàng: {formatGoldWeight(goldPhan)}
            </span>
            <span className="text-xs font-mono font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg">
              {Math.round(money).toLocaleString('vi-VN')}đ
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold"
            >
              Đóng
            </button>
          </div>
        </div>

        {/* Khu vực hầm mỏ */}
        <div
          onClick={handleDropHook}
          className="relative w-full h-[370px] rounded-xl overflow-hidden border-2 border-amber-700 cursor-pointer select-none bg-gradient-to-b from-sky-200 via-amber-800 to-stone-900"
        >
          {/* Mặt đất & máy tời */}
          <div className="absolute top-0 inset-x-0 h-[56px] bg-gradient-to-b from-sky-200 to-emerald-200 border-b-4 border-amber-700 flex items-center justify-center">
            <div className="bg-amber-900 text-amber-100 text-xs font-extrabold px-3 py-1 rounded-full shadow">
              👷 Máy Đào Vàng (Bấm vào màn hình để thả móc)
            </div>
          </div>

          {/* Dây cáp & móc câu */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            <line
              x1={300}
              y1={48}
              x2={hookTipX}
              y2={hookTipY}
              stroke="#1e293b"
              strokeWidth="3"
            />
            <circle cx={300} cy={48} r="6" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
            <circle cx={hookTipX} cy={hookTipY} r="7" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          </svg>

          {/* Vật phẩm đang được kéo lên */}
          {caughtNode && (
            <div
              style={{
                left: hookTipX - caughtNode.radius,
                top: hookTipY - caughtNode.radius,
                width: caughtNode.radius * 2,
                height: caughtNode.radius * 2,
              }}
              className="absolute flex flex-col items-center justify-center pointer-events-none"
            >
              <span className="text-2xl drop-shadow">{caughtNode.icon}</span>
            </div>
          )}

          {/* Các mỏ vàng, đá và cạm bẫy dưới lòng đất */}
          {nodes.map((node) => {
            const isTrap = node.kind.startsWith('trap_');
            const isGold = node.kind.startsWith('gold_');
            return (
              <div
                key={node.id}
                style={{
                  left: node.x - node.radius,
                  top: node.y - node.radius,
                  width: node.radius * 2,
                  height: node.radius * 2,
                }}
                className={`absolute rounded-full flex flex-col items-center justify-center shadow-md ${
                  isGold
                    ? 'bg-yellow-400/25 border border-yellow-300/70'
                    : isTrap
                    ? 'bg-red-500/25 border border-red-400/70'
                    : 'bg-slate-400/20 border border-slate-300/40'
                }`}
              >
                <span className="text-xl leading-none">{node.icon}</span>
                <span className="text-[9px] font-extrabold text-white bg-black/60 px-1 rounded mt-0.5 whitespace-nowrap">
                  {node.label}
                </span>
              </div>
            );
          })}

          {nodes.length === 0 && hookState === 'SWING' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNewMine();
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm shadow-lg"
              >
                ⛏️ Đào hết mỏ rồi! Bấm mở hầm mới
              </button>
            </div>
          )}
        </div>

        {/* Thanh thông báo trạng thái */}
        <div className="bg-amber-100 border border-amber-300 rounded-lg px-3 py-2 text-xs font-bold text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <span>{logBanner}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={hookState !== 'SWING'}
              onClick={handleDropHook}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-extrabold"
            >
              🪝 Thả móc
            </button>
            <button
              type="button"
              disabled={hookState !== 'SWING'}
              onClick={handleNewMine}
              className="px-3 py-1.5 rounded-lg bg-stone-700 hover:bg-stone-800 disabled:opacity-40 text-white font-bold"
            >
              Đổi hầm mới
            </button>
          </div>
        </div>

        {/* Quầy bán vàng ra tiền */}
        <div className="bg-white rounded-xl p-3 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-700">
            <div className="font-extrabold text-slate-900">
              🏪 Tiệm Kim Hoàn (Quy đổi vàng ra tiền)
            </div>
            <div>
              Hiện có: <strong>{formatGoldWeight(goldPhan)}</strong> ({goldPhan} phân) • Giá:{' '}
              <strong>{GOLD_PRICE_PER_PHAN.toLocaleString('vi-VN')}đ / phân</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={goldPhan < 1}
              onClick={() => handleSellGold(1)}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-xs font-bold"
            >
              Bán 1 phân (+85k)
            </button>
            <button
              type="button"
              disabled={goldPhan < 10}
              onClick={() => handleSellGold(10)}
              className="px-2.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white text-xs font-bold"
            >
              Bán 1 chỉ (+850k)
            </button>
            <button
              type="button"
              disabled={goldPhan < 100}
              onClick={() => handleSellGold(100)}
              className="px-2.5 py-1.5 rounded-lg bg-yellow-600 hover:bg-yellow-700 disabled:opacity-40 text-white text-xs font-bold"
            >
              Bán 1 cây (+8.5tr)
            </button>
            <button
              type="button"
              disabled={goldPhan <= 0}
              onClick={() => handleSellGold(goldPhan)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-extrabold"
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
