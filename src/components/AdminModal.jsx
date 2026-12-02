import React, { useCallback, useEffect, useState } from 'react';
import { formatVND } from '../data/gameConfig';
import { syncAdminPanel } from '../utils/neonClient';
import { sound } from '../utils/sound';

export default function AdminModal({ currentUsername, onAdjustSelfMoney, onSetSelfState, onClose }) {
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedUser, setSelectedUser] = useState('');
  const [amountInput, setAmountInput] = useState(100000);
  const [dayInput, setDayInput] = useState(1);
  const [msg, setMsg] = useState('Chọn 1 tài khoản từ danh sách bên dưới để thao tác!');

  const refreshPanel = useCallback(async () => {
    setLoading(true);
    try {
      const data = await syncAdminPanel();
      setUsers(data.users);
      setRooms(data.rooms);
      setLogs(data.logs);
      setSelectedUser((prev) => {
        if (prev && data.users.some((u) => u.username === prev)) return prev;
        const firstOther = data.users.find((u) => u.username !== currentUsername);
        return firstOther ? firstOther.username : data.users[0]?.username || '';
      });
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [currentUsername]);

  useEffect(() => {
    refreshPanel();
  }, [refreshPanel]);

  const activeTarget = users.find((u) => u.username === selectedUser) || null;

  const runOnChosenUser = async (payload) => {
    const cleanTarget = String(payload.username || selectedUser || '').trim().toLowerCase().replace(/^@/, '');
    if (!cleanTarget) {
      sound.playFail();
      setMsg('Bạn chưa chọn tài khoản người dùng nào!');
      return;
    }

    try {
      const data = await syncAdminPanel({ ...payload, username: cleanTarget });
      setUsers(data.users);
      setRooms(data.rooms);
      setLogs(data.logs);
      if (data.notice) setMsg(data.notice);
      sound.playTingTing();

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

  const handleRoomOrSystemAction = async (payload) => {
    try {
      const data = await syncAdminPanel(payload);
      setUsers(data.users);
      setRooms(data.rooms);
      setLogs(data.logs);
      if (data.notice) setMsg(data.notice);
      sound.playTingTing();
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
            <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>🛠️ Quản Lý Người Dùng</h2>
            <div style={{ fontSize: 11.5, color: '#9a3412', marginTop: 2 }}>
              Đang chọn: <strong>{selectedUser ? `@${selectedUser}` : 'Chưa chọn'}</strong>
              {activeTarget ? ` · ${formatVND(activeTarget.money)} · Ngày ${activeTarget.day}` : ''}
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        {/* Chọn user cần thao tác */}
        <div style={{ background: '#ffffff', border: '1.5px solid #fdba74', borderRadius: 12, padding: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7c2d12', marginBottom: 5 }}>
            1. Chọn tài khoản người dùng:
          </div>
          <select
            value={selectedUser}
            onChange={(e) => {
              const uName = e.target.value;
              setSelectedUser(uName);
              const found = users.find((x) => x.username === uName);
              if (found) setDayInput(found.day || 1);
            }}
            style={{ ...inputStyle, width: '100%', marginBottom: 8 }}
          >
            <option value="">-- Chọn user --</option>
            {users.map((u) => (
              <option key={u.username} value={u.username}>
                @{u.username} — {u.shopName} ({formatVND(u.money)} · N.{u.day})
              </option>
            ))}
          </select>

          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7c2d12', marginBottom: 5 }}>
            2. Thao tác cho @{selectedUser || '...'}:
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 7, alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#431407' }}>Tiền:</span>
            <input
              type="number"
              step={10000}
              value={amountInput}
              onChange={(e) => setAmountInput(Number(e.target.value || 0))}
              style={{ ...inputStyle, flex: 1 }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 7 }}>
            {[50000, 100000, 500000, 1000000].map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={!selectedUser}
                onClick={() => {
                  setAmountInput(preset);
                  runOnChosenUser({ action: 'adjust_money', username: selectedUser, deltaMoney: preset });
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
              disabled={!selectedUser}
              onClick={() => runOnChosenUser({ action: 'set_money', username: selectedUser, setMoney: amountInput })}
              style={{ padding: '6px 9px', borderRadius: 7, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
            >
              Set tiền = {formatVND(amountInput)}
            </button>
            <button
              type="button"
              disabled={!selectedUser}
              onClick={() => runOnChosenUser({ action: 'reset_password', username: selectedUser })}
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
                disabled={!selectedUser}
                onClick={() => runOnChosenUser({ action: 'set_day', username: selectedUser, day: dayInput })}
                style={{ padding: '6px 8px', borderRadius: 7, border: 'none', background: '#d97706', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
              >
                Đặt Ngày
              </button>
            </div>
            {selectedUser && selectedUser !== currentUsername && (
              <button
                type="button"
                onClick={() => runOnChosenUser({ action: 'delete_user', username: selectedUser })}
                style={{ padding: '6px 8px', borderRadius: 7, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}
              >
                🗑️ Xóa user
              </button>
            )}
          </div>
        </div>

        {/* Danh sách user để bấm chọn nhanh */}
        <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7c2d12', marginBottom: 5 }}>
          Danh sách tài khoản:
        </div>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 12, fontSize: 12, color: '#9a3412' }}>Đang tải...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 160, overflowY: 'auto', marginBottom: 8 }}>
            {users.map((u) => {
              const isPicked = u.username === selectedUser;
              return (
                <div
                  key={u.username}
                  onClick={() => {
                    setSelectedUser(u.username);
                    setDayInput(u.day || 1);
                  }}
                  style={{
                    ...userRow,
                    border: isPicked ? '2px solid #ea580c' : '1px solid #fed7aa',
                    background: isPicked ? '#ffedd5' : '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 12.5, color: '#431407' }}>
                      @{u.username} · {u.shopName}
                    </div>
                    <div style={{ fontSize: 11, color: '#15803d', fontWeight: 800 }}>
                      {formatVND(u.money)} · Ngày {u.day}
                    </div>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: isPicked ? '#ea580c' : '#78350f' }}>
                    {isPicked ? '✓ Đang chọn' : 'Chọn'}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Dọn phòng bài nếu cần */}
        {rooms.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', border: '1px solid #fed7aa', borderRadius: 9, padding: '6px 9px', marginBottom: 8, fontSize: 11 }}>
            <span>Đang có <strong>{rooms.length}</strong> phòng bài 4P</span>
            <button
              type="button"
              onClick={() => handleRoomOrSystemAction({ action: 'clear_rooms' })}
              style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, fontSize: 10.5, cursor: 'pointer' }}
            >
              Dọn phòng
            </button>
          </div>
        )}

        {logs.length > 0 && (
          <div style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: 9, padding: '6px 9px', marginBottom: 8, maxHeight: 74, overflowY: 'auto', fontSize: 11 }}>
            {logs.slice(0, 4).map((l) => (
              <div key={l.id}>• {l.text}</div>
            ))}
          </div>
        )}

        <div style={{ padding: '7px 10px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 11.5, fontWeight: 700, color: '#92400e' }}>
          {msg}
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 65 };
const modalStyle = { width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 15, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
const inputStyle = { padding: '8px 10px', borderRadius: 8, border: '1.5px solid #fdba74', fontSize: 12.5, fontWeight: 700, color: '#431407', background: '#fff7ed', outline: 'none' };
const userRow = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, borderRadius: 10, padding: '7px 10px' };
