import React, { useCallback, useEffect, useState } from 'react';
import { formatVND } from '../data/gameConfig';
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
  const [targetUser, setTargetUser] = useState(currentUsername || '');
  const [deltaAmount, setDeltaAmount] = useState(500000);
  const [exactMoney, setExactMoney] = useState(currentMoney ?? 500000);
  const [dayValue, setDayValue] = useState(1);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('Quản lý tài khoản, bơm/trừ tiền, chỉnh ngày, reset mật khẩu & dọn phòng.');

  const refreshPanel = useCallback(async () => {
    setLoading(true);
    try {
      const data = await syncAdminPanel();
      setUsers(data.users || []);
      setRooms(data.rooms || []);
      setLogs(data.logs || []);
      if (data.notice) setMsg(data.notice);
    } catch (err) {
      setMsg(err.message || 'Không thể tải dữ liệu Admin');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPanel();
  }, [refreshPanel]);

  const sendAdminAction = async (payload) => {
    setLoading(true);
    try {
      const data = await syncAdminPanel(payload);
      setUsers(data.users || []);
      setRooms(data.rooms || []);
      setLogs(data.logs || []);
      if (data.notice) setMsg(data.notice);
      sound.playTingTing();

      const cleanTarget = String(payload.username || '').trim().toLowerCase().replace(/^@/, '');
      if (cleanTarget && cleanTarget === String(currentUsername || '').trim().toLowerCase()) {
        if (payload.setMoney !== undefined && payload.setMoney !== '') {
          const nextM = Number(payload.setMoney);
          onSetSelfState?.({ money: nextM });
        } else if (payload.deltaMoney) {
          onAdjustSelfMoney?.(Number(payload.deltaMoney));
        }
        if (payload.action === 'set_day' && payload.day) {
          onSetSelfState?.({ day: Number(payload.day) });
        }
      }
    } catch (err) {
      sound.playFail();
      setMsg(err.message || 'Thao tác thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, color: '#7c2d12' }}>🛠️ Bảng Quản Trị Hệ Thống</h2>
            <div style={{ fontSize: 11, color: '#9a3412' }}>
              Tài khoản đang đăng nhập: <strong>@{currentUsername || 'guest'}</strong> · Quỹ hiện tại: <strong>{formatVND(currentMoney)}</strong>
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 9, padding: '6px 9px', fontSize: 11.5, fontWeight: 700, color: '#92400e', marginBottom: 9 }}>
          📢 {msg}
        </div>

        {/* Thao tác nhanh trên tài khoản hiện tại */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5, marginBottom: 9 }}>
          <button
            type="button"
            onClick={() => {
              sound.playWin();
              onAdjustSelfMoney?.(500000);
              setMsg('Đã cộng nhanh +500.000đ vào quỹ của bạn!');
            }}
            style={quickActionBtn('#16a34a')}
          >
            +500k Quỹ
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playWin();
              onUnlockAllTest?.();
              setMsg('Đã mở khóa toàn bộ vị, topping, đá & nâng cấp!');
            }}
            style={quickActionBtn('#0284c7')}
          >
            🔓 Full Đồ
          </button>
          <button
            type="button"
            onClick={() => sendAdminAction({ action: 'clear_rooms' })}
            style={quickActionBtn('#dc2626')}
          >
            🧹 Dọn Phòng
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 10 }}>
          <button
            type="button"
            onClick={() => {
              onTriggerUrbanQte?.();
              onClose();
            }}
            style={quickActionBtn('#ea580c')}
          >
            🚨 Test QTE Đô Thị
          </button>
          <button
            type="button"
            onClick={() => {
              onTriggerEodEvent?.();
              onClose();
            }}
            style={quickActionBtn('#7c3aed')}
          >
            🌙 Tổng Kết Ngày
          </button>
        </div>

        {/* Chỉnh tiền / ngày / mật khẩu cho tài khoản */}
        <div style={boxStyle}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7c2d12', marginBottom: 6 }}>👤 Chỉnh Tài Khoản</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 6 }}>
            <input
              type="text"
              placeholder="Tên tài khoản (vd: quan_01)"
              value={targetUser}
              onChange={(e) => setTargetUser(e.target.value)}
              style={{ ...inputStyle, flex: '1 1 120px', minWidth: 0 }}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => sendAdminAction({ action: 'reset_password', username: targetUser })}
              style={smallBtn('#d97706')}
            >
              Reset MK (12345)
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => sendAdminAction({ action: 'delete_user', username: targetUser })}
              style={smallBtn('#dc2626')}
            >
              Xóa TK
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 6, alignItems: 'center' }}>
            <input
              type="number"
              step={10000}
              value={deltaAmount}
              onChange={(e) => setDeltaAmount(Number(e.target.value || 0))}
              style={{ ...inputStyle, flex: '1 1 120px', minWidth: 0 }}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => sendAdminAction({ action: 'adjust_money', username: targetUser, deltaMoney: deltaAmount })}
              style={smallBtn('#16a34a')}
            >
              Cộng/Trừ
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
            <input
              type="number"
              step={10000}
              value={exactMoney}
              onChange={(e) => setExactMoney(Number(e.target.value || 0))}
              style={{ ...inputStyle, flex: '1 1 120px', minWidth: 0 }}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => sendAdminAction({ action: 'set_money', username: targetUser, setMoney: exactMoney })}
              style={smallBtn('#2563eb')}
            >
              Đặt quỹ
            </button>
            <input
              type="number"
              min={1}
              max={999}
              value={dayValue}
              onChange={(e) => setDayValue(Math.max(1, Number(e.target.value || 1)))}
              style={{ ...inputStyle, width: 62 }}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => sendAdminAction({ action: 'set_day', username: targetUser, day: dayValue })}
              style={smallBtn('#7c3aed')}
            >
              Đổi ngày
            </button>
          </div>
        </div>

        {/* Danh sách phòng bài đang mở */}
        {rooms.length > 0 && (
          <div style={boxStyle}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7c2d12', marginBottom: 5 }}>🃏 Phòng Đang Mở ({rooms.length})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 110, overflowY: 'auto' }}>
              {rooms.map((r) => (
                <div key={r.roomCode} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, background: '#fff7ed', padding: '5px 8px', borderRadius: 7 }}>
                  <span><strong>[{r.roomCode}]</strong> {r.roomName} · {r.players?.length || 0}/4 · {formatVND(r.betAmount)}</span>
                  <button
                    type="button"
                    onClick={() => sendAdminAction({ action: 'delete_room', roomCode: r.roomCode })}
                    style={{ padding: '3px 7px', borderRadius: 6, border: 'none', background: '#dc2626', color: '#fff', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}
                  >
                    Đóng
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Danh sách tài khoản gần đây */}
        <div style={boxStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: '#7c2d12' }}>📋 Danh Sách Tài Khoản ({users.length})</span>
            <button type="button" onClick={refreshPanel} style={{ padding: '2px 7px', borderRadius: 6, border: '1px solid #fdba74', background: '#fff7ed', color: '#9a3412', fontSize: 10.5, fontWeight: 800, cursor: 'pointer' }}>
              ↻ Tải lại
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 135, overflowY: 'auto' }}>
            {users.map((u) => (
              <div
                key={u.username}
                onClick={() => {
                  setTargetUser(u.username);
                  setExactMoney(u.money);
                  setDayValue(u.day);
                }}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, background: targetUser === u.username ? '#ffedd5' : '#f8fafc', padding: '5px 8px', borderRadius: 7, cursor: 'pointer' }}
              >
                <span><strong>@{u.username}</strong> · {u.shopName} · N.{u.day}</span>
                <strong style={{ color: '#15803d' }}>{formatVND(u.money)}</strong>
              </div>
            ))}
          </div>
        </div>

        {logs.length > 0 && (
          <div style={{ fontSize: 10.5, color: '#78350f', background: '#fff', borderRadius: 8, padding: '6px 8px', border: '1px solid #fed7aa' }}>
            <strong>Lịch sử gần nhất:</strong> {logs[0].text}
          </div>
        )}
      </div>
    </div>
  );
}

function quickActionBtn(bg) {
  return {
    padding: '7px 6px',
    borderRadius: 9,
    border: 'none',
    background: bg,
    color: '#fff',
    fontWeight: 800,
    fontSize: 11,
    cursor: 'pointer',
  };
}

function smallBtn(bg) {
  return {
    padding: '6px 9px',
    borderRadius: 8,
    border: 'none',
    background: bg,
    color: '#fff',
    fontWeight: 800,
    fontSize: 11,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 66 };
const modalStyle = { width: '100%', maxWidth: 820, maxHeight: '92vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 20, boxShadow: '0 20px 50px rgba(0,0,0,0.4)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
const boxStyle = { background: '#ffffff', border: '1.5px solid #fed7aa', borderRadius: 11, padding: 9, marginBottom: 8 };
const inputStyle = { padding: '6px 8px', borderRadius: 8, border: '1.5px solid #fdba74', fontSize: 11.5, fontWeight: 700, color: '#431407', outline: 'none' };
