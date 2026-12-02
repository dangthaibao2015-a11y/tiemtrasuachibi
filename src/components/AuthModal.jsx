import React, { useState } from 'react';
import { authNeonUser, changeNeonPassword } from '../utils/neonClient';
import { sound } from '../utils/sound';

export default function AuthModal({
  currentUser,
  neonReady,
  currentGameState,
  forceLogin = true,
  initialMode = 'login',
  onAuthSuccess,
  onClose,
}) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'change_pass'
  const [username, setUsername] = useState(currentUser || '');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      if (mode === 'change_pass') {
        if (newPassword !== confirmPassword) {
          throw new Error('Mật khẩu mới nhập lại không khớp!');
        }
        const targetAcc = currentUser || username;
        const res = await changeNeonPassword(targetAcc, password, newPassword);
        sound.playTingTing();
        setSuccessMsg(res.message || 'Đổi mật khẩu thành công!');
        setPassword('');
        setNewPassword('');
        setConfirmPassword('');
        return;
      }

      const user = await authNeonUser(mode, username, password, mode === 'register' ? currentGameState : null);
      sound.playTingTing();
      onAuthSuccess(user);
      onClose();
    } catch (err) {
      sound.playFail();
      setErrorMsg(err.message || 'Không thể thực hiện yêu cầu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>
              {forceLogin ? '🔐 Đăng Nhập Quán (Bắt Buộc)' : '👤 Tài Khoản & Đổi Mật Khẩu'}
            </h2>
            <div style={{ fontSize: 11.5, color: neonReady ? '#15803d' : '#b45309', fontWeight: 700, marginTop: 2 }}>
              {neonReady ? '🟢 Đã kết nối Neon PostgreSQL' : '🟡 Đang kiểm tra / chờ kết nối Neon'}
              {currentUser ? ` · @${currentUser}` : ''}
            </div>
          </div>
          {!forceLogin && (
            <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: currentUser ? '1fr 1fr 1fr' : '1fr 1fr', gap: 5, marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => { setMode('login'); setErrorMsg(''); setSuccessMsg(''); }}
            style={{ ...tabBtn, background: mode === 'login' ? '#ea580c' : '#ffedd5', color: mode === 'login' ? '#fff' : '#7c2d12' }}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setErrorMsg(''); setSuccessMsg(''); }}
            style={{ ...tabBtn, background: mode === 'register' ? '#ea580c' : '#ffedd5', color: mode === 'register' ? '#fff' : '#7c2d12' }}
          >
            Tạo TK mới
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={() => { setMode('change_pass'); setErrorMsg(''); setSuccessMsg(''); }}
              style={{ ...tabBtn, background: mode === 'change_pass' ? '#ea580c' : '#ffedd5', color: mode === 'change_pass' ? '#fff' : '#7c2d12' }}
            >
              Đổi mật khẩu
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <input
            type="text"
            autoComplete="username"
            disabled={mode === 'change_pass' && Boolean(currentUser)}
            placeholder="Tên tài khoản (vd: quan_tra_sua_01)"
            value={mode === 'change_pass' && currentUser ? currentUser : username}
            onChange={(e) => setUsername(e.target.value)}
            style={inputStyle}
          />

          <input
            type="password"
            autoComplete="current-password"
            placeholder={
              mode === 'change_pass'
                ? 'Mật khẩu hiện tại (hoặc 12345 nếu vừa reset)'
                : 'Mật khẩu (tối thiểu 4 ký tự)'
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
          />

          {mode === 'change_pass' && (
            <>
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Mật khẩu mới (tối thiểu 4 ký tự)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={inputStyle}
              />
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={inputStyle}
              />
            </>
          )}

          {errorMsg && (
            <div style={{ background: '#fee2e2', border: '1px solid #ef4444', color: '#b91c1c', borderRadius: 8, padding: '7px 10px', fontSize: 12, fontWeight: 700 }}>
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div style={{ background: '#dcfce7', border: '1px solid #22c55e', color: '#15803d', borderRadius: 8, padding: '7px 10px', fontSize: 12, fontWeight: 700 }}>
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{ padding: '11px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
          >
            {loading
              ? 'Đang xử lý...'
              : mode === 'register'
              ? '✨ Tạo Tài Khoản & Vào Quán'
              : mode === 'change_pass'
              ? '🔑 Xác Nhận Đổi Mật Khẩu'
              : '🚀 Đăng Nhập Vào Quán'}
          </button>
        </form>

        {/* Khi chưa login (quên mật khẩu) hiện hướng dẫn nhắn Zalo 0345235272 */}
        {!currentUser && mode !== 'change_pass' && (
          <div
            style={{
              marginTop: 12,
              background: '#eff6ff',
              border: '1.5px solid #93c5fd',
              borderRadius: 10,
              padding: '8px 10px',
              fontSize: 12,
              color: '#1e3a8a',
              lineHeight: 1.45,
            }}
          >
            <strong>❓ Quên mật khẩu?</strong> Chưa đăng nhập được thì nhắn Zalo{' '}
            <a
              href="https://zalo.me/0345235272"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#2563eb', fontWeight: 900, textDecoration: 'underline' }}
            >
              0345235272
            </a>{' '}
            để reset lại thành <strong>12345</strong>; đăng nhập xong vào phần tài khoản để <strong>Đổi mật khẩu</strong> nhé!
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.78)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 62 };
const modalStyle = { width: '100%', maxWidth: 430, background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 16, boxShadow: '0 20px 45px rgba(0,0,0,0.35)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
const tabBtn = { padding: '8px 4px', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: 9, border: '1.5px solid #fdba74', fontSize: 13.5, fontWeight: 700, color: '#431407', background: '#fff', outline: 'none' };
