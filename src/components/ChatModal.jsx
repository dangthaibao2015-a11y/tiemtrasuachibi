import React, { useCallback, useEffect, useState } from 'react';
import { syncChat } from '../utils/neonClient';
import { sound } from '../utils/sound';

export default function ChatModal({ username, shopName, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const loadMsgs = useCallback(async () => {
    try {
      const list = await syncChat('global');
      setMessages(list);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadMsgs();
    const iv = setInterval(loadMsgs, 3500);
    return () => clearInterval(iv);
  }, [loadMsgs]);

  const handleSend = async () => {
    const clean = input.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      const list = await syncChat('global', { username, shopName, text: clean });
      setMessages(list);
      setInput('');
      sound.playTopping();
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17.5, color: '#7c2d12' }}>💬 Chat Chung Cả Xóm</h2>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        <div style={{ background: '#fff', border: '1.5px solid #fed7aa', borderRadius: 12, padding: 8, height: 260, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#9a3412', fontSize: 12, marginTop: 20 }}>Chưa có tin nhắn nào — mở lời chào xóm đi nào!</div>
          ) : (
            messages.map((m) => {
              const isMe = m.username === username;
              return (
                <div key={m.id} style={{ alignSelf: isMe ? 'flex-end' : 'flex-start', maxWidth: '84%', background: isMe ? '#ffedd5' : '#f1f5f9', border: isMe ? '1px solid #fb923c' : '1px solid #cbd5e1', borderRadius: 10, padding: '5px 8px' }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: isMe ? '#c2410c' : '#475569' }}>
                    {m.shopName} (@{m.username})
                  </div>
                  <div style={{ fontSize: 12.5, color: '#0f172a', marginTop: 1 }}>{m.text}</div>
                </div>
              );
            })
          )}
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <input
            type="text"
            maxLength={160}
            placeholder="Nhắn gì đó cho cả xóm..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
            style={{ flex: 1, padding: '8px 10px', borderRadius: 9, border: '1.5px solid #fdba74', fontSize: 12.5, outline: 'none' }}
          />
          <button disabled={sending} onClick={handleSend} style={{ padding: '8px 14px', borderRadius: 9, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}>
            Gửi
          </button>
        </div>
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 64 };
const modalStyle = { width: '100%', maxWidth: 720, background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 20, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '5px 10px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
