import React, { useCallback, useEffect, useState } from 'react';
import { FLAVORS, GARDEN_SEEDS, createInitialGardenState, formatVND } from '../data/gameConfig';
import { syncNeighbors } from '../utils/neonClient';
import { sound } from '../utils/sound';

export default function NeighborsModal({
  currentUsername,
  money,
  iceStock,
  onApplySelfPatch,
  onClose,
}) {
  const [tab, setTab] = useState('list'); // 'list' | 'logs'
  const [neighbors, setNeighbors] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visitingUser, setVisitingUser] = useState('');
  const [reviewInput, setReviewInput] = useState('Trà sữa ngon quá hàng xóm ơi!');
  const [msg, setMsg] = useState('Chọn một quán hàng xóm để ghé thăm, mua ủng hộ, tặng quà hoặc... chôm rau!');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await syncNeighbors(currentUsername);
      setNeighbors((data.neighbors || []).filter((n) => n.username !== currentUsername));
      setLogs(data.logs || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [currentUsername]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeHost = neighbors.find((n) => n.username === visitingUser) || null;

  const doAction = async (payload) => {
    try {
      const data = await syncNeighbors(currentUsername, { ...payload, fromUser: currentUsername, toUser: visitingUser });
      setNeighbors((data.neighbors || []).filter((n) => n.username !== currentUsername));
      setLogs(data.logs || []);
      if (data.notice) setMsg(data.notice);

      if (data.selfDeltaMoney || data.selfDeltaIce || data.stolenItem) {
        onApplySelfPatch((prev) => {
          const g = { ...createInitialGardenState(), ...(prev.garden || {}) };
          const nextHarvested = { ...(g.harvested || {}) };
          if (data.stolenItem?.seedId) {
            nextHarvested[data.stolenItem.seedId] = (nextHarvested[data.stolenItem.seedId] || 0) + 1;
          }
          return {
            ...prev,
            money: prev.money + Number(data.selfDeltaMoney || 0),
            iceStock: Math.max(0, (prev.iceStock ?? 0) + Number(data.selfDeltaIce || 0)),
            garden: { ...g, harvested: nextHarvested },
          };
        });
      }
      sound.playTingTing();
    } catch (err) {
      sound.playFail();
      setMsg(err.message || 'Thao tác thất bại');
    }
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>🏘️ Thăm Hàng Xóm</h2>
            <div style={{ fontSize: 11.5, color: '#9a3412', marginTop: 2 }}>
              Quỹ của bạn: <strong>{formatVND(money)}</strong> · Đá: <strong>{iceStock ?? 0}</strong>
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 10 }}>
          <button
            onClick={() => { setTab('list'); setVisitingUser(''); }}
            style={{ ...tabBtn, background: tab === 'list' ? '#ea580c' : '#ffedd5', color: tab === 'list' ? '#fff' : '#7c2d12' }}
          >
            🏘️ Xóm Trà Sữa ({neighbors.length})
          </button>
          <button
            onClick={() => setTab('logs')}
            style={{ ...tabBtn, background: tab === 'logs' ? '#ea580c' : '#ffedd5', color: tab === 'logs' ? '#fff' : '#7c2d12' }}
          >
            💌 Nhật Ký ({logs.length})
          </button>
        </div>

        {tab === 'logs' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 280, overflowY: 'auto' }}>
            {logs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#9a3412' }}>Chưa có tương tác hàng xóm nào.</div>
            ) : (
              logs.map((l) => (
                <div key={l.id} style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: 8, padding: '7px 9px', fontSize: 11.5 }}>
                  {l.message}
                </div>
              ))
            )}
          </div>
        ) : !activeHost ? (
          loading ? (
            <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#9a3412' }}>Đang tải danh sách hàng xóm...</div>
          ) : neighbors.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#9a3412' }}>Chưa có hàng xóm nào khác trên Neon DB.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 290, overflowY: 'auto' }}>
              {neighbors.map((n) => (
                <div key={n.username} style={rowStyle}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 13, color: '#431407' }}>
                      {n.shopName} <span style={{ color: '#9a3412', fontSize: 11 }}>@{n.username}</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#78350f' }}>
                      Ngày {n.day} · ⭐ {Number(n.avgRating || 5).toFixed(1)} · ❤️ {n.likes || 0} · 🐠 {(n.aquarium || []).length} cá
                    </div>
                  </div>
                  <button
                    onClick={() => setVisitingUser(n.username)}
                    style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' }}
                  >
                    Ghé thăm →
                  </button>
                </div>
              ))}
            </div>
          )
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 330, overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffedd5', borderRadius: 10, padding: '7px 10px' }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 13.5, color: '#7c2d12' }}>🏠 {activeHost.shopName} (@{activeHost.username})</div>
                <div style={{ fontSize: 11, color: '#9a3412' }}>Ngày {activeHost.day} · ⭐ {Number(activeHost.avgRating || 5).toFixed(1)} · ❤️ {activeHost.likes || 0}</div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button onClick={() => doAction({ action: 'like_shop' })} style={{ padding: '5px 8px', borderRadius: 7, border: 'none', background: '#ec4899', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}>
                  ❤️ Thả tim
                </button>
                <button onClick={() => setVisitingUser('')} style={closeBtn}>← Quay lại</button>
              </div>
            </div>

            {/* Bể cá của hàng xóm */}
            <div style={cardBox}>
              <div style={{ fontWeight: 800, fontSize: 12, color: '#0369a1', marginBottom: 4 }}>🐠 Bể Cá Trưng Bày ({(activeHost.aquarium || []).length}):</div>
              {(activeHost.aquarium || []).length === 0 ? (
                <div style={{ fontSize: 11, color: '#64748b' }}>Hàng xóm chưa thả con cá nào vào bể.</div>
              ) : (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {activeHost.aquarium.map((f, idx) => (
                    <span key={idx} style={{ background: '#e0f2fe', border: '1px solid #7dd3fc', borderRadius: 8, padding: '3px 7px', fontSize: 11, fontWeight: 800 }}>
                      {f.icon} {f.name} {f.isCrown ? '👑' : ''} ({f.weight}kg)
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Mua trà sữa ủng hộ + Tặng quà */}
            <div style={cardBox}>
              <div style={{ fontWeight: 800, fontSize: 12, color: '#7c2d12', marginBottom: 5 }}>🧋 Đặt Trà Sữa Ủng Hộ & Tặng Quà:</div>
              <input
                type="text"
                placeholder="Lời nhắn review cho hàng xóm..."
                value={reviewInput}
                onChange={(e) => setReviewInput(e.target.value)}
                style={{ width: '100%', padding: '6px 8px', borderRadius: 7, border: '1px solid #fdba74', fontSize: 11.5, marginBottom: 6 }}
              />
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {Object.values(FLAVORS)
                  .filter((f) => activeHost.unlockedFlavors?.[f.id])
                  .slice(0, 3)
                  .map((f) => {
                    const p = activeHost.flavorPrices?.[f.id] ?? f.defaultPrice ?? 32000;
                    return (
                      <button
                        key={f.id}
                        disabled={money < p}
                        onClick={() => doAction({ action: 'buy_drink', drinkName: f.short, price: p, reviewText: reviewInput, stars: 5 })}
                        style={{ padding: '5px 8px', borderRadius: 7, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                      >
                        🧋 {f.short} ({formatVND(p)})
                      </button>
                    );
                  })}
                <button
                  disabled={money < 50000}
                  onClick={() => doAction({ action: 'gift_money', amount: 50000 })}
                  style={{ padding: '5px 8px', borderRadius: 7, border: 'none', background: '#eab308', color: '#422006', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                >
                  🧧 Lì xì 50k
                </button>
                <button
                  disabled={(iceStock ?? 0) < 5}
                  onClick={() => doAction({ action: 'gift_ice' })}
                  style={{ padding: '5px 8px', borderRadius: 7, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                >
                  🧊 Tặng 5 đá
                </button>
              </div>
            </div>

            {/* Sạp trước cửa của hàng xóm */}
            <div style={cardBox}>
              <div style={{ fontWeight: 800, fontSize: 12, color: '#166534', marginBottom: 4 }}>🏪 Sạp Trước Cửa ({(activeHost.garden?.stall || []).length}):</div>
              {(activeHost.garden?.stall || []).length === 0 ? (
                <div style={{ fontSize: 11, color: '#64748b' }}>Sạp đang trống.</div>
              ) : (
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {activeHost.garden.stall.map((item) => (
                    <button
                      key={item.uid}
                      disabled={money < item.price}
                      onClick={() => doAction({ action: 'buy_stall', stallUid: item.uid })}
                      style={{ padding: '5px 8px', borderRadius: 8, border: '1px solid #86efac', background: '#dcfce7', color: '#166534', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                    >
                      {item.icon} {item.name} · Mua {formatVND(item.price)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Vườn hàng xóm: Tưới hộ hoặc Chôm */}
            <div style={cardBox}>
              <div style={{ fontWeight: 800, fontSize: 12, color: '#166534', marginBottom: 4 }}>
                🪴 Vườn Hàng Xóm {activeHost.garden?.hasDog ? '(⚠️ Có Boss Corgi giữ vườn!)' : ''}:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                {(activeHost.garden?.pots || []).map((pot) => {
                  const seed = GARDEN_SEEDS.find((s) => s.id === pot.seedId);
                  const isReady = Boolean(seed && Number(pot.readyAt || 0) <= Date.now());
                  return (
                    <div key={pot.id} style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, padding: 6, textAlign: 'center', fontSize: 10.5 }}>
                      {!seed ? (
                        <span style={{ color: '#94a3b8' }}>🪴 Trống</span>
                      ) : isReady ? (
                        <>
                          <div>{seed.icon} Chín!</div>
                          <button
                            disabled={(pot.stolenCount || 0) >= 1}
                            onClick={() => doAction({ action: 'steal_crop', potId: pot.id })}
                            style={{ marginTop: 3, width: '100%', padding: '3px', borderRadius: 5, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 10, cursor: 'pointer' }}
                          >
                            {(pot.stolenCount || 0) >= 1 ? 'Đã chôm' : '🥷 Chôm 1'}
                          </button>
                        </>
                      ) : (
                        <>
                          <div>🌿 {seed.name}</div>
                          {!pot.watered ? (
                            <button
                              onClick={() => doAction({ action: 'water_plant', potId: pot.id })}
                              style={{ marginTop: 3, width: '100%', padding: '3px', borderRadius: 5, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 10, cursor: 'pointer' }}
                            >
                              💧 Tưới hộ
                            </button>
                          ) : (
                            <span style={{ color: '#0284c7', fontWeight: 700 }}>Đã tưới</span>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div style={{ marginTop: 8, padding: '7px 10px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 11.5, fontWeight: 700, color: '#92400e' }}>
          📢 {msg}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 62 };
const modalStyle = { width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 14, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer', fontSize: 11.5 };
const tabBtn = { padding: '8px 4px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 12, cursor: 'pointer' };
const rowStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #fed7aa', borderRadius: 10, padding: '8px 10px' };
const cardBox = { background: '#fff', border: '1px solid #fed7aa', borderRadius: 10, padding: 8 };
