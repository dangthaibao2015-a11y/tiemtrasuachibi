import React, { useCallback, useEffect, useState } from 'react';
import { FLAVORS, GARDEN_SEEDS, calculateElegance, createInitialGardenState, formatVND } from '../data/gameConfig';
import { syncChat, syncNeighbors } from '../utils/neonClient';
import { sound } from '../utils/sound';
import ChibiAvatar from './ChibiAvatar';

function formatLastSeen(sec) {
  if (sec < 60) return 'vừa xong';
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  return `${Math.floor(h / 24)} ngày trước`;
}

export default function NeighborsModal({
  currentUsername,
  currentShopName,
  myAvatar,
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
  const [shopChatMsgs, setShopChatMsgs] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [msg, setMsg] = useState('Chọn một tiệm hàng xóm để ghé thăm trực tiếp!');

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

  // Load chat riêng của tiệm đang ghé thăm
  useEffect(() => {
    if (!visitingUser) return;
    const ch = `shop_${visitingUser}`;
    const fetchCh = () => syncChat(ch).then(setShopChatMsgs).catch(() => {});
    fetchCh();
    const iv = setInterval(fetchCh, 4000);
    return () => clearInterval(iv);
  }, [visitingUser]);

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

  const handleSendShopChat = async () => {
    const text = chatInput.trim();
    if (!text || !visitingUser) return;
    try {
      const list = await syncChat(`shop_${visitingUser}`, {
        username: currentUsername,
        shopName: currentShopName || 'Khách ghé chơi',
        text,
      });
      setShopChatMsgs(list);
      setChatInput('');
      sound.playTopping();
    } catch {
      // ignore
    }
  };

  const lastChat = shopChatMsgs.length > 0 ? shopChatMsgs[shopChatMsgs.length - 1] : null;

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, color: '#7c2d12' }}>🏘️ Thăm Tiệm Hàng Xóm</h2>
            <div style={{ fontSize: 11, color: '#9a3412' }}>Quỹ: <strong>{formatVND(money)}</strong> · Đá: <strong>{iceStock ?? 0}</strong></div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 9 }}>
          <button onClick={() => { setTab('list'); setVisitingUser(''); }} style={{ ...tabBtn, background: tab === 'list' ? '#ea580c' : '#ffedd5', color: tab === 'list' ? '#fff' : '#7c2d12' }}>
            🏪 Xóm ({neighbors.length})
          </button>
          <button onClick={() => setTab('logs')} style={{ ...tabBtn, background: tab === 'logs' ? '#ea580c' : '#ffedd5', color: tab === 'logs' ? '#fff' : '#7c2d12' }}>
            💌 Nhật Ký ({logs.length})
          </button>
        </div>

        {tab === 'logs' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 280, overflowY: 'auto' }}>
            {logs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#9a3412' }}>Chưa có tương tác hàng xóm nào.</div>
            ) : (
              logs.map((l) => (
                <div key={l.id} style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: 8, padding: '7px 9px', fontSize: 11.5 }}>{l.message}</div>
              ))
            )}
          </div>
        ) : !activeHost ? (
          loading ? (
            <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#9a3412' }}>Đang tải danh sách hàng xóm...</div>
          ) : neighbors.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#9a3412' }}>Chưa có hàng xóm nào khác trong xóm.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 300, overflowY: 'auto' }}>
              {neighbors.map((n) => (
                <div key={n.username} style={rowStyle}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <ChibiAvatar avatar={n.avatar} size={46} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 12.5, color: '#431407', display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                        <span>{n.isOnline ? '🟢' : '⚪'} {n.shopName}</span>
                        <span style={{ color: '#9a3412', fontSize: 10.5 }}>@{n.username}</span>
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: n.isOnline ? '#15803d' : '#64748b' }}>
                        {n.isOnline ? `Online · ${n.activity || 'Đang mở quán'}` : `Offline · ${formatLastSeen(n.lastSeenSec || 0)}`}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#78350f' }}>N.{n.day} · ⭐ {Number(n.avgRating || 5).toFixed(1)} · ✨ {calculateElegance(n.avatar, n.fishing)}đ · ❤️ {n.likes || 0}</div>
                    </div>
                  </div>
                  <button onClick={() => setVisitingUser(n.username)} style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}>
                    Vào tiệm →
                  </button>
                </div>
              ))}
            </div>
          )
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto' }}>
            {/* KHUNG CẢNH TIỆM TRÀ SỮA HÀNG XÓM TRỰC QUAN */}
            <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', border: '2.5px solid #ea580c', background: 'linear-gradient(180deg, #ffedd5 0%, #fed7aa 65%, #d6a479 100%)', padding: 10 }}>
              {/* Mái hiên & Bảng hiệu */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ea580c', color: '#fff', borderRadius: 9, padding: '5px 9px', marginBottom: 8 }}>
                <div style={{ fontWeight: 900, fontSize: 12.5 }}>🧋 {activeHost.shopName} (✨{calculateElegance(activeHost.avatar, activeHost.fishing)}đ · ⭐{Number(activeHost.avgRating || 5).toFixed(1)})</div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button onClick={() => doAction({ action: 'like_shop' })} style={{ padding: '3px 7px', borderRadius: 6, border: 'none', background: '#ec4899', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>❤️ {activeHost.likes || 0}</button>
                  <button onClick={() => setVisitingUser('')} style={{ padding: '3px 7px', borderRadius: 6, border: 'none', background: '#fff', color: '#9a3412', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>← Ra</button>
                </div>
              </div>

              {/* Bong bóng thoại chat mới nhất */}
              {lastChat && (
                <div style={{ background: 'rgba(255,255,255,0.92)', border: '1.5px solid #fb923c', borderRadius: 10, padding: '4px 8px', fontSize: 11, color: '#431407', marginBottom: 6 }}>
                  💬 <strong>@{lastChat.username}:</strong> “{lastChat.text}”
                </div>
              )}

              {/* Chủ quán đứng sau quầy + Bạn đứng trước quầy */}
              <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', paddingTop: 4 }}>
                <div style={{ textAlign: 'center' }}>
                  <ChibiAvatar avatar={myAvatar} size={68} />
                  <div style={{ fontSize: 9.5, fontWeight: 800, color: '#7c2d12', background: 'rgba(255,255,255,0.75)', borderRadius: 99, padding: '1px 6px' }}>Bạn (Khách)</div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: activeHost.isOnline ? '#15803d' : '#475569', background: activeHost.isOnline ? '#dcfce7' : '#e2e8f0', borderRadius: 99, padding: '1px 6px', marginBottom: 2 }}>
                    {activeHost.isOnline ? `🟢 ${activeHost.activity || 'Đang mở quán'}` : `⚪ Offline (${formatLastSeen(activeHost.lastSeenSec || 0)})`}
                  </div>
                  <ChibiAvatar avatar={activeHost.avatar} size={72} flip />
                  <div style={{ background: '#9a3412', color: '#fef08a', fontSize: 10, fontWeight: 900, padding: '3px 10px', borderRadius: 6, marginTop: -8, position: 'relative' }}>
                    QUẦY @{activeHost.username}
                  </div>
                </div>
              </div>

              {/* Bể cá mini đặt ngay góc tiệm */}
              {(activeHost.aquarium || []).length > 0 && (
                <div style={{ marginTop: 8, background: 'linear-gradient(90deg, #38bdf8, #0284c7)', border: '2px solid #0369a1', borderRadius: 9, padding: '4px 7px', display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: 10, fontWeight: 900, color: '#fff' }}>🐠 Bể cá:</span>
                  {activeHost.aquarium.map((f, idx) => (
                    <span key={idx} style={{ background: 'rgba(255,255,255,0.88)', borderRadius: 6, padding: '1px 5px', fontSize: 10.5, fontWeight: 800 }}>{f.icon}{f.isCrown ? '👑' : ''}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Chat nhanh tại tiệm hàng xóm */}
            <div style={{ display: 'flex', gap: 5 }}>
              <input
                type="text"
                placeholder={`Nhắn cho @${activeHost.username}...`}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSendShopChat(); }}
                style={{ flex: 1, padding: '6px 8px', borderRadius: 8, border: '1.5px solid #fdba74', fontSize: 11.5, outline: 'none' }}
              />
              <button onClick={handleSendShopChat} style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}>💬 Chat</button>
            </div>

            {/* Mua trà sữa ủng hộ & Tặng quà */}
            <div style={cardBox}>
              <div style={{ fontWeight: 800, fontSize: 11.5, color: '#7c2d12', marginBottom: 4 }}>🧋 Đặt Trà Sữa Ủng Hộ & Tặng Quà:</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {Object.values(FLAVORS).filter((f) => activeHost.unlockedFlavors?.[f.id]).slice(0, 3).map((f) => {
                  const p = activeHost.flavorPrices?.[f.id] ?? f.defaultPrice ?? 32000;
                  return (
                    <button key={f.id} disabled={money < p} onClick={() => doAction({ action: 'buy_drink', drinkName: f.short, price: p, reviewText: 'Trà sữa ngon quá hàng xóm ơi!', stars: 5 })} style={{ padding: '5px 8px', borderRadius: 7, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>
                      🧋 {f.short} ({formatVND(p)})
                    </button>
                  );
                })}
                <button disabled={money < 50000} onClick={() => doAction({ action: 'gift_money', amount: 50000 })} style={{ padding: '5px 8px', borderRadius: 7, border: 'none', background: '#eab308', color: '#422006', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>🧧 Lì xì 50k</button>
                <button disabled={(iceStock ?? 0) < 5} onClick={() => doAction({ action: 'gift_ice' })} style={{ padding: '5px 8px', borderRadius: 7, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>🧊 Tặng 5 đá</button>
              </div>
            </div>

            {/* Sạp trước cửa */}
            {(activeHost.garden?.stall || []).length > 0 && (
              <div style={cardBox}>
                <div style={{ fontWeight: 800, fontSize: 11.5, color: '#166534', marginBottom: 4 }}>🏪 Sạp Rau Trước Cửa:</div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {activeHost.garden.stall.map((item) => (
                    <button key={item.uid} disabled={money < item.price} onClick={() => doAction({ action: 'buy_stall', stallUid: item.uid })} style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid #86efac', background: '#dcfce7', color: '#166534', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}>
                      {item.icon} {item.name} ({formatVND(item.price)})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Góc vườn hàng xóm */}
            <div style={cardBox}>
              <div style={{ fontWeight: 800, fontSize: 11.5, color: '#166534', marginBottom: 4 }}>
                🪴 Vườn Hàng Xóm {activeHost.garden?.hasDog ? '(⚠️ Có Boss Corgi giữ vườn!)' : ''}:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                {(activeHost.garden?.pots || []).map((pot) => {
                  const seed = GARDEN_SEEDS.find((s) => s.id === pot.seedId);
                  const isReady = Boolean(seed && Number(pot.readyAt || 0) <= Date.now());
                  return (
                    <div key={pot.id} style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, padding: 5, textAlign: 'center', fontSize: 10 }}>
                      {!seed ? <span style={{ color: '#94a3b8' }}>🪴 Trống</span> : isReady ? (
                        <>
                          <div>{seed.icon} Chín!</div>
                          <button disabled={(pot.stolenCount || 0) >= 1} onClick={() => doAction({ action: 'steal_crop', potId: pot.id })} style={{ marginTop: 2, width: '100%', padding: '3px', borderRadius: 5, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 9.5, cursor: 'pointer' }}>
                            {(pot.stolenCount || 0) >= 1 ? 'Đã chôm' : '🥷 Chôm 1'}
                          </button>
                        </>
                      ) : (
                        <>
                          <div>🌿 {seed.name}</div>
                          {!pot.watered ? (
                            <button onClick={() => doAction({ action: 'water_plant', potId: pot.id })} style={{ marginTop: 2, width: '100%', padding: '3px', borderRadius: 5, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 9.5, cursor: 'pointer' }}>💧 Tưới hộ</button>
                          ) : <span style={{ color: '#0284c7', fontWeight: 700 }}>Đã tưới</span>}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div style={{ marginTop: 8, padding: '6px 9px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 11.5, fontWeight: 700, color: '#92400e' }}>
          📢 {msg}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 62 };
const modalStyle = { width: '100%', maxWidth: 500, maxHeight: '92vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 13, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer', fontSize: 11.5 };
const tabBtn = { padding: '7px 4px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' };
const rowStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #fed7aa', borderRadius: 10, padding: '7px 9px' };
const cardBox = { background: '#fff', border: '1px solid #fed7aa', borderRadius: 10, padding: 8 };
