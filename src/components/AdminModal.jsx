import React, { useCallback, useEffect, useState } from 'react';
import { FLAVORS, GAME_CONSTANTS, TOPPINGS, UPGRADES, formatVND } from '../data/gameConfig';
import { syncAdminPanel } from '../utils/neonClient';
import { sound } from '../utils/sound';

export default function AdminModal({
  currentUsername,
  currentMoney,
  onAdjustSelfMoney,
  onSetSelfState,
  onUnlockAllTest,
  onTriggerUrbanQte,
  onTriggerEodEvent,
  onClose,
}) {
  const [tab, setTab] = useState('users'); // 'users' | 'menu' | 'rooms' | 'logs'
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [targetInput, setTargetInput] = useState(currentUsername || '');
  const [amountInput, setAmountInput] = useState(100000);
  const [dayInput, setDayInput] = useState(1);
  const [msg, setMsg] = useState('Chọn tài khoản để bơm tiền, đổi ngày hoặc reset mật khẩu về 12345!');

  const refreshPanel = useCallback(async () => {
    setLoading(true);
    try {
      const data = await syncAdminPanel();
      setUsers(data.users);
      setRooms(data.rooms);
      setLogs(data.logs);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPanel();
  }, [refreshPanel]);

  const runAdminAction = async (payload) => {
    try {
      const data = await syncAdminPanel(payload);
      setUsers(data.users);
      setRooms(data.rooms);
      setLogs(data.logs);
      if (data.notice) setMsg(data.notice);
      sound.playTingTing();

      const cleanTarget = String(payload.username || '').trim().toLowerCase().replace(/^@/, '');
      if (currentUsername && cleanTarget === currentUsername.toLowerCase()) {
        if (payload.action === 'adjust_money' && payload.deltaMoney) {
          onAdjustSelfMoney(Number(payload.deltaMoney));
        } else if (payload.action === 'set_money' && payload.setMoney !== undefined) {
          onSetSelfState({ money: Number(payload.setMoney) });
        } else if (payload.action === 'set_day' && payload.day !== undefined) {
          onSetSelfState({ day: Number(payload.day) });
        }
      }
    } catch (err) {
      sound.playFail();
      setMsg(err.message || 'Thao tác thất bại');
    }
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>🛠️ Bảng Quản Lý Quán & Sới</h2>
            <div style={{ fontSize: 11.5, color: '#9a3412', marginTop: 2 }}>
              Bơm tiền, reset pass <strong>12345</strong>, mở kho test & dọn phòng bài
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginBottom: 10 }}>
          <button
            type="button"
            onClick={() => setTab('users')}
            style={{ ...tabBtn, background: tab === 'users' ? '#ea580c' : '#ffedd5', color: tab === 'users' ? '#fff' : '#7c2d12' }}
          >
            👥 TK ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('menu')}
            style={{ ...tabBtn, background: tab === 'menu' ? '#ea580c' : '#ffedd5', color: tab === 'menu' ? '#fff' : '#7c2d12' }}
          >
            🧋 Kho/Món
          </button>
          <button
            type="button"
            onClick={() => setTab('rooms')}
            style={{ ...tabBtn, background: tab === 'rooms' ? '#ea580c' : '#ffedd5', color: tab === 'rooms' ? '#fff' : '#7c2d12' }}
          >
            🃏 Phòng ({rooms.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('logs')}
            style={{ ...tabBtn, background: tab === 'logs' ? '#ea580c' : '#ffedd5', color: tab === 'logs' ? '#fff' : '#7c2d12' }}
          >
            📜 Log
          </button>
        </div>

        {tab === 'users' && (
          <>
            <div style={{ background: '#ffffff', border: '1.5px solid #fdba74', borderRadius: 12, padding: 10, marginBottom: 10 }}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 7, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Tên tài khoản (@username)"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  style={{ ...inputStyle, flex: 1, minWidth: 130 }}
                />
                <input
                  type="number"
                  step={10000}
                  value={amountInput}
                  onChange={(e) => setAmountInput(Number(e.target.value || 0))}
                  style={{ ...inputStyle, width: 112 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 7 }}>
                {[50000, 100000, 500000, 1000000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAmountInput(preset);
                      runAdminAction({ action: 'adjust_money', username: targetInput, deltaMoney: preset });
                    }}
                    style={{ padding: '6px 3px', borderRadius: 7, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}
                  >
                    +{formatVND(preset)}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => runAdminAction({ action: 'set_money', username: targetInput, setMoney: amountInput })}
                  style={{ padding: '6px 9px', borderRadius: 7, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                >
                  Đặt quỹ = {formatVND(amountInput)}
                </button>
                <button
                  type="button"
                  onClick={() => runAdminAction({ action: 'reset_password', username: targetInput })}
                  style={{ padding: '6px 9px', borderRadius: 7, border: 'none', background: '#7c3aed', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                >
                  🔑 Reset pass → 12345
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={dayInput}
                    onChange={(e) => setDayInput(Number(e.target.value || 1))}
                    style={{ ...inputStyle, width: 54, padding: '5px 6px', fontSize: 11.5 }}
                  />
                  <button
                    type="button"
                    onClick={() => runAdminAction({ action: 'set_day', username: targetInput, day: dayInput })}
                    style={{ padding: '6px 8px', borderRadius: 7, border: 'none', background: '#d97706', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
                  >
                    Đặt Ngày
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: 14, fontSize: 12, color: '#9a3412' }}>Đang tải danh sách...</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
                {users.map((u) => (
                  <div key={u.username} style={userRow}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 12.5, color: '#431407' }}>
                        {u.shopName} <span style={{ color: '#9a3412' }}>@{u.username}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#15803d', fontWeight: 800 }}>
                        {formatVND(u.money)} · Ngày {u.day} · ⭐ {Number(u.avgRating || 5).toFixed(1)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => {
                          setTargetInput(u.username);
                          runAdminAction({ action: 'adjust_money', username: u.username, deltaMoney: amountInput || 100000 });
                        }}
                        style={addBtn}
                      >
                        +Bơm
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTargetInput(u.username);
                          runAdminAction({ action: 'reset_password', username: u.username });
                        }}
                        style={{ ...addBtn, background: '#7c3aed' }}
                        title="Reset mật khẩu thành 12345"
                      >
                        🔑12345
                      </button>
                      {u.username !== currentUsername && (
                        <button
                          type="button"
                          onClick={() => runAdminAction({ action: 'delete_user', username: u.username })}
                          style={{ ...addBtn, background: '#dc2626' }}
                          title="Xóa tài khoản test"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'menu' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ background: '#ffffff', border: '1.5px solid #fdba74', borderRadius: 12, padding: 10 }}>
              <div style={{ fontWeight: 800, fontSize: 13, color: '#7c2d12', marginBottom: 4 }}>
                ⚡ Bơm Kho & Mở Khóa Nhanh (Quán hiện tại)
              </div>
              <div style={{ fontSize: 11.5, color: '#78350f', marginBottom: 8 }}>
                Tổng {Object.keys(FLAVORS).length} món nước · {TOPPINGS.length} topping · {UPGRADES.length} nâng cấp.
              </div>
              <button
                type="button"
                onClick={() => {
                  onUnlockAllTest();
                  sound.playWin();
                  setMsg('Đã bơm đầy 30 đá, 25 topping/món, đầy bình trà sữa & mở full nâng cấp cho quán hiện tại!');
                }}
                style={{ width: '100%', padding: '10px', borderRadius: 9, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}
              >
                🔓 Mở Full Món/Topping + Bơm Đầy Kho & Bình ({GAME_CONSTANTS.TANK_MAX_USES} lượt)
              </button>
            </div>

            <div style={{ background: '#ffffff', border: '1.5px solid #fdba74', borderRadius: 12, padding: 10 }}>
              <div style={{ fontWeight: 800, fontSize: 13, color: '#7c2d12', marginBottom: 6 }}>
                🚨 Test Sự Kiện Nhanh
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerUrbanQte();
                    setMsg('Đã kích hoạt cảnh báo Trật tự đô thị (3s)!');
                    onClose();
                  }}
                  style={{ flex: 1, padding: '8px', borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' }}
                >
                  🚨 Gọi Đô Thị QTE
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerEodEvent();
                    setMsg('Đã chốt ca & tung sự kiện cuối ngày!');
                    onClose();
                  }}
                  style={{ flex: 1, padding: '8px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' }}
                >
                  ⚡ Sự Kiện Cuối Ngày
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'rooms' && (
          <div>
            <button
              type="button"
              onClick={() => runAdminAction({ action: 'clear_rooms' })}
              style={{ width: '100%', padding: '9px', borderRadius: 9, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 12.5, cursor: 'pointer', marginBottom: 8 }}
            >
              🧹 Dọn sạch tất cả phòng bài & sới đang treo
            </button>
            {rooms.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#9a3412' }}>Không có phòng bài nào đang mở.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {rooms.map((r) => (
                  <div key={r.roomCode} style={userRow}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12.5 }}>
                        [{r.roomCode}] {r.roomName} ({r.players.length}/4 người)
                      </div>
                      <div style={{ fontSize: 11, color: '#78350f' }}>
                        Cược: {formatVND(r.betAmount)} · {r.players.map((p) => `@${p.username}`).join(', ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => runAdminAction({ action: 'delete_room', roomCode: r.roomCode })}
                      style={{ ...addBtn, background: '#dc2626' }}
                    >
                      Giải tán
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'logs' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 250, overflowY: 'auto' }}>
            {logs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 16, fontSize: 12, color: '#9a3412' }}>Chưa có nhật ký thao tác nào.</div>
            ) : (
              logs.map((l) => (
                <div key={l.id} style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: 8, padding: '6px 9px', fontSize: 11.5 }}>
                  <strong>• {l.text}</strong>
                </div>
              ))
            )}
          </div>
        )}

        <div style={{ marginTop: 10, padding: '7px 10px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 11.5, fontWeight: 700, color: '#92400e' }}>
          {msg}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 65 };
const modalStyle = { width: '100%', maxWidth: 490, maxHeight: '90vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 15, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
const tabBtn = { padding: '7px 3px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 11, cursor: 'pointer' };
const inputStyle = { padding: '8px 10px', borderRadius: 8, border: '1.5px solid #fdba74', fontSize: 12.5, fontWeight: 700, color: '#431407', background: '#fff7ed', outline: 'none' };
const userRow = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#ffffff', border: '1px solid #fed7aa', borderRadius: 10, padding: '8px 10px' };
const addBtn = { padding: '5px 8px', borderRadius: 7, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' };
