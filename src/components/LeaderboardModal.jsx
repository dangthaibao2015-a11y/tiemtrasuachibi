import React, { useEffect, useState } from 'react';
import { calculateElegance, formatVND } from '../data/gameConfig';
import { fetchLeaderboardFromNeon } from '../utils/neonClient';

const DEMO_LEADERBOARD = [
  { username: 'tra_sua_sai_gon', shopName: 'Trà Sữa Đậm Vị Sài Gòn', day: 8, money: 2450000, avgRating: 4.9, isDemo: true },
  { username: 'boba_chibi_247', shopName: 'Boba Chibi 24/7', day: 6, money: 1680000, avgRating: 4.7, isDemo: true },
  { username: 'tiem_nang_chieu', shopName: 'Tiệm Nước Nắng Chiều', day: 4, money: 920000, avgRating: 4.5, isDemo: true },
];

export default function LeaderboardModal({ currentUsername, currentShop, neonReady, onClose }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const rows = await fetchLeaderboardFromNeon();
      if (!active) return;
      if (rows.length > 0) {
        setEntries(rows);
      } else {
        const selfItem = {
          username: currentUsername || 'ban_hien_tai',
          shopName: currentShop.shopName || 'Tiệm Trà Sữa Chibi',
          day: currentShop.day,
          money: currentShop.money,
          avgRating: currentShop.avgRating,
        };
        const merged = [...DEMO_LEADERBOARD, selfItem].sort((a, b) => b.money - a.money);
        setEntries(merged);
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [currentShop, currentUsername]);

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>🏆 Bảng Xếp Hạng Quán Trà Sữa</h2>
            <div style={{ fontSize: 11.5, color: '#9a3412', marginTop: 2 }}>
              Xếp hạng các tiệm trà sữa giàu nhất xóm
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 20, color: '#9a3412', fontWeight: 700 }}>Đang tải bảng xếp hạng...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {entries.map((item, idx) => {
              const isMe = currentUsername && item.username === currentUsername;
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
              return (
                <div
                  key={`${item.username}_${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    background: isMe ? '#ffedd5' : '#ffffff',
                    border: isMe ? '2px solid #ea580c' : '1.5px solid #fed7aa',
                    borderRadius: 11,
                    padding: '9px 11px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span style={{ fontSize: 16, fontWeight: 900, width: 28, textAlign: 'center' }}>{medal}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 13, color: '#431407', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.shopName} {isMe && <span style={{ color: '#ea580c' }}>(Bạn)</span>}
                      </div>
                      <div style={{ fontSize: 11, color: '#78350f' }}>
                        @{item.username} · N.{item.day} · ⭐ {Number(item.avgRating || 5).toFixed(1)} · ✨ {item.elegance ?? calculateElegance(item.avatar, item.fishing)}đ
                      </div>
                    </div>
                  </div>
                  <div style={{ fontWeight: 900, fontSize: 13.5, color: '#15803d', whiteSpace: 'nowrap' }}>
                    {formatVND(item.money)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 60 };
const modalStyle = { width: '100%', maxWidth: 480, maxHeight: '88vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 15, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '6px 12px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
