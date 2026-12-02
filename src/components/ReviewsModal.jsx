import React, { useState } from 'react';
import { formatVND } from '../data/gameConfig';
import { sound } from '../utils/sound';

export default function ReviewsModal({ shopName, money, avgRating, ratingCount, reviews, onReplyReview, onClose }) {
  const [tab, setTab] = useState('unreplied'); // 'unreplied' | 'replied'
  const [customReplies, setCustomReplies] = useState({});

  const unreplied = reviews.filter((r) => !r.reply);
  const replied = reviews.filter((r) => Boolean(r.reply));
  const list = tab === 'unreplied' ? unreplied : replied;

  const handleSendCustom = (r) => {
    const text = (customReplies[r.id] || '').trim();
    if (!text) return;
    sound.playTingTing();
    onReplyReview(r.id, text, 'custom');
    setCustomReplies((prev) => ({ ...prev, [r.id]: '' }));
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: '#7c2d12' }}>💬 Đánh Giá — {shopName}</h2>
            <div style={{ fontSize: 12.5, color: '#9a3412', marginTop: 2 }}>
              Điểm hiện tại: <strong>⭐ {avgRating.toFixed(1)}</strong> ({ratingCount} lượt) · Quỹ: <strong style={{ color: '#15803d' }}>{formatVND(money)}</strong>
            </div>
          </div>
          <button onClick={onClose} style={closeBtn}>Đóng ✕</button>
        </div>

        {/* 2 Tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <button
            onClick={() => setTab('unreplied')}
            style={{
              ...tabBtn,
              background: tab === 'unreplied' ? '#ea580c' : '#ffedd5',
              color: tab === 'unreplied' ? '#fff' : '#7c2d12',
            }}
          >
            📩 Chưa trả lời ({unreplied.length})
          </button>
          <button
            onClick={() => setTab('replied')}
            style={{
              ...tabBtn,
              background: tab === 'replied' ? '#ea580c' : '#ffedd5',
              color: tab === 'replied' ? '#fff' : '#7c2d12',
            }}
          >
            ✅ Đã trả lời ({replied.length})
          </button>
        </div>

        {list.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 12px', color: '#9a3412', fontSize: 13 }}>
            {tab === 'unreplied' ? 'Tuyệt vời! Bạn đã trả lời hết đánh giá của khách.' : 'Chưa có đánh giá nào được trả lời.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {list.map((r) => {
              const isBad = r.stars <= 2;
              return (
                <div
                  key={r.id}
                  style={{
                    background: '#ffffff',
                    border: `2px solid ${isBad ? '#fca5a5' : '#fed7aa'}`,
                    borderRadius: 12,
                    padding: '10px 11px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong style={{ fontSize: 13, color: '#431407' }}>{r.customer}</strong>
                    <span style={{ fontSize: 12.5 }}>{'⭐'.repeat(r.stars)}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#431407', lineHeight: 1.4, marginBottom: 8 }}>
                    “{r.text}”
                  </div>

                  {r.reply ? (
                    <div
                      style={{
                        background: '#fff7ed',
                        borderLeft: '3px solid #ea580c',
                        borderRadius: 6,
                        padding: '6px 9px',
                        fontSize: 12,
                        color: '#7c2d12',
                      }}
                    >
                      <strong>Chủ quán trả lời:</strong> {r.reply}
                      {r.effectNote && (
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#15803d', marginTop: 2 }}>
                          → {r.effectNote}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {/* Nút trả lời nhanh theo tình huống */}
                      {isBad ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          <button
                            onClick={() => {
                              sound.playTingTing();
                              onReplyReview(r.id, 'Quán thành thật xin lỗi bạn nhiều ạ, mình sẽ rút kinh nghiệm ngay! 🙏', 'apologize');
                            }}
                            style={{ ...quickBtn, background: '#e0f2fe', color: '#0369a1' }}
                          >
                            🙏 Xin lỗi chân thành
                          </button>
                          <button
                            disabled={money < 25000}
                            onClick={() => {
                              sound.playWin();
                              onReplyReview(r.id, 'Quán xin phép hoàn 25k chuộc lỗi, mong bạn thông cảm nha! 💝', 'refund');
                            }}
                            style={{ ...quickBtn, background: '#dcfce7', color: '#15803d' }}
                          >
                            💸 Hoàn 25k gỡ sao
                          </button>
                          <button
                            onClick={() => {
                              sound.playFail();
                              onReplyReview(r.id, 'Khó tính quá thì qua quán máy lạnh mà uống nha bạn! 😤', 'clapback');
                            }}
                            style={{ ...quickBtn, background: '#fee2e2', color: '#b91c1c' }}
                          >
                            🔥 Khẩu chiến lại
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          <button
                            onClick={() => {
                              sound.playTingTing();
                              onReplyReview(r.id, 'Cảm ơn bạn yêu nhiều nha! Hẹn gặp lại bạn ở quán ❤️', 'thank');
                            }}
                            style={{ ...quickBtn, background: '#dcfce7', color: '#15803d' }}
                          >
                            ❤️ Cảm ơn khách
                          </button>
                          <button
                            onClick={() => {
                              sound.playTingTing();
                              onReplyReview(r.id, 'Quán mãi yêu bạn! Lần sau ghé mình pha thật ngon nữa nha 🧋', 'thank');
                            }}
                            style={{ ...quickBtn, background: '#fef3c7', color: '#92400e' }}
                          >
                            🧋 Mời ghé lại
                          </button>
                        </div>
                      )}

                      {/* Ô tự gõ câu trả lời */}
                      <div style={{ display: 'flex', gap: 5, marginTop: 2 }}>
                        <input
                          type="text"
                          maxLength={100}
                          placeholder="Hoặc tự gõ câu trả lời..."
                          value={customReplies[r.id] || ''}
                          onChange={(e) => setCustomReplies((prev) => ({ ...prev, [r.id]: e.target.value }))}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleSendCustom(r); }}
                          style={{
                            flex: 1,
                            padding: '6px 9px',
                            borderRadius: 8,
                            border: '1.5px solid #fdba74',
                            fontSize: 12,
                            outline: 'none',
                          }}
                        />
                        <button
                          onClick={() => handleSendCustom(r)}
                          style={{
                            padding: '6px 11px',
                            borderRadius: 8,
                            border: 'none',
                            background: '#ea580c',
                            color: '#fff',
                            fontWeight: 800,
                            fontSize: 12,
                            cursor: 'pointer',
                          }}
                        >
                          Gửi
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.62)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 58 };
const modalStyle = { width: '100%', maxWidth: 500, maxHeight: '88vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 15, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const closeBtn = { padding: '6px 12px', borderRadius: 8, border: '1px solid #fdba74', background: '#ffedd5', color: '#9a3412', fontWeight: 700, cursor: 'pointer' };
const tabBtn = { flex: 1, padding: '9px 6px', borderRadius: 10, border: 'none', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' };
const quickBtn = { padding: '5px 8px', borderRadius: 7, border: 'none', fontWeight: 800, fontSize: 11, cursor: 'pointer' };
