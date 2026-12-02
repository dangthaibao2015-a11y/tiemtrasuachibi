import React from 'react';

export default function ChibiCustomer({
  archetype,
  mood = 'happy', // 'happy' | 'waiting' | 'angry' | 'shocked' | 'expensive'
  size = 118,
  isBoss = false,
}) {
  const hair = isBoss ? '#3b1d0c' : archetype?.hair || '#1e293b';
  const skin = isBoss ? '#fde2c4' : archetype?.skin || '#fde2c4';
  const shirt = isBoss ? '#f97316' : archetype?.shirt || '#3b82f6';
  const isReviewer = archetype?.isReviewer;

  return (
    <svg
      viewBox="0 0 120 128"
      width={size}
      height={size}
      className={mood === 'angry' || mood === 'shocked' ? 'shake-anim' : 'chibi-float'}
      role="img"
      aria-label={isBoss ? 'Chủ quán chibi' : archetype?.name || 'Khách hàng chibi'}
    >
      {/* Đổ bóng mềm */}
      <ellipse cx="60" cy="118" rx="28" ry="6" fill="rgba(67,20,7,0.12)" />

      {/* Thân áo chibi */}
      <path
        d="M34 114 C36 86, 84 86, 86 114 Z"
        fill={shirt}
        stroke="#431407"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Tạp dề nếu là chủ quán */}
      {isBoss && (
        <path
          d="M45 96 L75 96 L78 114 L42 114 Z"
          fill="#fff7ed"
          stroke="#431407"
          strokeWidth="2.2"
        />
      )}

      {/* Cổ áo */}
      <path d="M52 88 Q60 96 68 88" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />

      {/* Tóc sau */}
      <circle cx="60" cy="50" r="35" fill={hair} stroke="#431407" strokeWidth="3" />

      {/* Tai chibi */}
      <circle cx="27" cy="56" r="6" fill={skin} stroke="#431407" strokeWidth="2.5" />
      <circle cx="93" cy="56" r="6" fill={skin} stroke="#431407" strokeWidth="2.5" />

      {/* Khuôn mặt tròn dễ thương */}
      <circle cx="60" cy="56" r="30" fill={skin} stroke="#431407" strokeWidth="3" />

      {/* Tóc mái */}
      <path
        d="M30 50 C34 24, 86 24, 90 50 C78 39, 68 46, 60 39 C51 46, 40 39, 30 50 Z"
        fill={hair}
        stroke="#431407"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Nơ / Kính nếu là TikToker hoặc Chủ quán */}
      {isBoss && (
        <g>
          <rect x="42" y="14" width="36" height="14" rx="6" fill="#fb923c" stroke="#431407" strokeWidth="2.5" />
          <line x1="36" y1="28" x2="84" y2="28" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {isReviewer && (
        <g>
          <circle cx="48" cy="57" r="9" fill="rgba(255,255,255,0.28)" stroke="#7e22ce" strokeWidth="2.2" />
          <circle cx="72" cy="57" r="9" fill="rgba(255,255,255,0.28)" stroke="#7e22ce" strokeWidth="2.2" />
          <line x1="57" y1="57" x2="63" y2="57" stroke="#7e22ce" strokeWidth="2.2" />
        </g>
      )}

      {/* Má hồng */}
      <ellipse cx="40" cy="66" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.55" />
      <ellipse cx="80" cy="66" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.55" />

      {/* Mắt & Biểu cảm */}
      {mood === 'happy' && (
        <>
          <circle cx="48" cy="57" r="4.5" fill="#1e1b4b" />
          <circle cx="46.5" cy="55.3" r="1.7" fill="#ffffff" />
          <circle cx="72" cy="57" r="4.5" fill="#1e1b4b" />
          <circle cx="70.5" cy="55.3" r="1.7" fill="#ffffff" />
          <path d="M52 69 Q60 77 68 69" fill="none" stroke="#431407" strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {mood === 'waiting' && (
        <>
          <circle cx="48" cy="57" r="4.2" fill="#1e1b4b" />
          <circle cx="47" cy="55.5" r="1.4" fill="#ffffff" />
          <circle cx="72" cy="57" r="4.2" fill="#1e1b4b" />
          <circle cx="71" cy="55.5" r="1.4" fill="#ffffff" />
          <line x1="54" y1="71" x2="66" y2="71" stroke="#431407" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {(mood === 'angry' || mood === 'expensive') && (
        <>
          <line x1="41" y1="49" x2="53" y2="53" stroke="#431407" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="79" y1="49" x2="67" y2="53" stroke="#431407" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="48" cy="58" r="4" fill="#1e1b4b" />
          <circle cx="72" cy="58" r="4" fill="#1e1b4b" />
          <path d="M51 74 Q60 66 69 74" fill="none" stroke="#431407" strokeWidth="2.8" strokeLinecap="round" />
          {/* Gân giận */}
          <path d="M84 34 L88 38 M88 34 L84 38" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}

      {mood === 'shocked' && (
        <>
          <circle cx="48" cy="57" r="5.5" fill="#fff" stroke="#1e1b4b" strokeWidth="2.4" />
          <circle cx="48" cy="57" r="2.2" fill="#1e1b4b" />
          <circle cx="72" cy="57" r="5.5" fill="#fff" stroke="#1e1b4b" strokeWidth="2.4" />
          <circle cx="72" cy="57" r="2.2" fill="#1e1b4b" />
          <ellipse cx="60" cy="72" rx="5.5" ry="6.5" fill="#7f1d1d" stroke="#431407" strokeWidth="2.2" />
          {/* Giọt mồ hôi */}
          <path d="M86 42 Q90 48 86 52 Q82 48 86 42 Z" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}
