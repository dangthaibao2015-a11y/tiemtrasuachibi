import React, { useState } from 'react';
import { authNeonUser } from '../utils/neonClient';
import { sound } from '../utils/sound';

export default function AuthModal({ currentUser, neonReady, currentGameState, onAuthSuccess, onPlayGuest, onClose }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!neonReady) {
      setErrorMsg('Chưa kết nối Neon DB. Bạn có thể bấm "Chơi tạm tại máy" bên dưới.');
      return;
    }
    setLoading(true);
    try {
      const user = await authNeonUser(mode, username, password, mode === 'register' ? currentGameState : null);
      sound.playTingTing();
      onAuthSuccess(user);
      onClose();
    } catch (err) {
      sound.playFail();
      setErrorMsg(err.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>🔐 Tài Khoản Quán (Neon DB)</h2>
            <div style={{ fontSize: 11.5, color: neonReady ? '#15803d' : '#b45309', fontWeight: 700, marginTop: 2 }}>
              {neonReady ? '🟢 Đã kết nối Neon PostgreSQL' : '🟡 Chế độ máy cục bộ (chưa gắn DATABASE_URL Neon)'}
              {currentUser ? ` · Đang đăng nhập: @${currentUser}` : ''}
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => { setMode('login'); setErrorMsg(''); }}
            style={{ ...tabBtn, background: mode === 'login' ? '#ea580c' : '#ffedd5', color: mode === 'login' ? '#fff' : '#7c2d12' }}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setErrorMsg(''); }}
            style={{ ...tabBtn, background: mode === 'register' ? '#ea580c' : '#ffedd5', color: mode === 'register' ? '#fff' : '#7c2d12' }}
          >
            Tạo tài khoản mới
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <input
            type="text"
            autoComplete="username"
            placeholder="Tên tài khoản (vd: quan_tra_sua_01)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={inputStyle}
          />
          <input
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            placeholder="Mật khẩu (tối thiểu 4 ký tự)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
          />

          {errorMsg && (
            <div style={{ background: '#fee2e2', border: '1px solid #ef4444', color: '#b91c1c', borderRadius: 8, padding: '7px 10px', fontSize: 12, fontWeight: 700 }}>
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{ padding: '11px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
          >
            {loading ? 'Đang xử lý...' : mode === 'register' ? '✨ Tạo Tài Khoản & Lưu Lên Neon' : '🚀 Đăng Nhập'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => { onPlayGuest(); onClose(); }}
          style={{ marginTop: 10, width: '100%', padding: '9px', borderRadius: 10, border: '1.5px solid #fdba74', background: '#fff', color: '#7c2d12', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}
        >
          Chơi tạm tại máy (không cần tài khoản)
        </button>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 62 };
const modalStyle = { width: '100%', maxWidth: 420, background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 16, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
const tabBtn = { flex: 1, padding: '8px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: 9, border: '1.5px solid #fdba74', fontSize: 13.5, fontWeight: 700, color: '#431407', background: '#fff', outline: 'none' };
