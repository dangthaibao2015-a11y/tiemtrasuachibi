import React from 'react';
import { AVATAR_OPTIONS, createInitialAvatar } from '../data/gameConfig';

export default function ChibiAvatar({ avatar, size = 84, flip = false, className = 'chibi-float' }) {
  const av = { ...createInitialAvatar('male'), ...(avatar || {}) };
  const outfitObj = AVATAR_OPTIONS.outfits.find((o) => o.id === av.outfit) || AVATAR_OPTIONS.outfits[0];
  const shirt = outfitObj.color;
  const hair = av.hairColor || '#1e293b';
  const skin = av.skinColor || '#fde2c4';

  return (
    <svg
      viewBox="0 0 120 128"
      width={size}
      height={size}
      className={className}
      style={{ transform: flip ? 'scaleX(-1)' : undefined }}
      role="img"
      aria-label="Nhân vật Chibi"
    >
      <ellipse cx="60" cy="118" rx="28" ry="6" fill="rgba(67,20,7,0.14)" />

      {/* Tóc sau (cho tóc dài / bob / buộc 2 bên) */}
      {av.hairStyle === 'long' && (
        <path d="M24 52 C20 82, 24 106, 36 112 L84 112 C96 106, 100 82, 96 52 Z" fill={hair} stroke="#431407" strokeWidth="2.8" />
      )}
      {av.hairStyle === 'bob' && (
        <path d="M25 54 C23 76, 28 88, 38 92 L82 92 C92 88, 97 76, 95 54 Z" fill={hair} stroke="#431407" strokeWidth="2.8" />
      )}
      {av.hairStyle === 'pigtails' && (
        <g>
          <circle cx="22" cy="64" r="13" fill={hair} stroke="#431407" strokeWidth="2.6" />
          <circle cx="98" cy="64" r="13" fill={hair} stroke="#431407" strokeWidth="2.6" />
        </g>
      )}

      {/* Thân & Trang phục */}
      {av.outfit === 'dress' ? (
        <path d="M30 116 L40 86 L80 86 L90 116 Z" fill={shirt} stroke="#431407" strokeWidth="3" strokeLinejoin="round" />
      ) : (
        <path d="M34 114 C36 86, 84 86, 86 114 Z" fill={shirt} stroke="#431407" strokeWidth="3" strokeLinejoin="round" />
      )}

      {av.outfit === 'apron' && (
        <path d="M45 95 L75 95 L78 114 L42 114 Z" fill="#fff7ed" stroke="#431407" strokeWidth="2.2" />
      )}
      {av.outfit === 'hoodie' && (
        <path d="M48 88 L52 104 M72 88 L68 104" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      )}
      {av.outfit === 'royal' && (
        <polygon points="56,90 64,90 60,108" fill="#facc15" stroke="#431407" strokeWidth="1.5" />
      )}

      {/* Cổ áo */}
      <path d="M52 88 Q60 96 68 88" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />

      {/* Đầu & Tóc nền */}
      <circle cx="60" cy="50" r="34" fill={hair} stroke="#431407" strokeWidth="3" />
      <circle cx="27" cy="57" r="6" fill={skin} stroke="#431407" strokeWidth="2.4" />
      <circle cx="93" cy="57" r="6" fill={skin} stroke="#431407" strokeWidth="2.4" />
      <circle cx="60" cy="56" r="29" fill={skin} stroke="#431407" strokeWidth="3" />

      {/* Mái tóc */}
      {av.hairStyle === 'spiky' ? (
        <path d="M29 49 L38 22 L49 38 L60 16 L71 38 L82 22 L91 49 C78 40, 42 40, 29 49 Z" fill={hair} stroke="#431407" strokeWidth="2.5" strokeLinejoin="round" />
      ) : av.hairStyle === 'parted' ? (
        <path d="M30 52 C34 24, 86 24, 90 52 C78 42, 66 36, 60 32 C54 36, 42 42, 30 52 Z" fill={hair} stroke="#431407" strokeWidth="2.5" strokeLinejoin="round" />
      ) : (
        <path d="M30 50 C34 24, 86 24, 90 50 C78 39, 68 46, 60 39 C51 46, 40 39, 30 50 Z" fill={hair} stroke="#431407" strokeWidth="2.5" strokeLinejoin="round" />
      )}

      {/* Nón / Phụ kiện */}
      {av.hat === 'cap' && (
        <g>
          <rect x="41" y="14" width="38" height="14" rx="6" fill={shirt} stroke="#431407" strokeWidth="2.5" />
          <line x1="34" y1="28" x2="86" y2="28" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {av.hat === 'straw' && (
        <g>
          <polygon points="60,8 22,30 98,30" fill="#fde047" stroke="#92400e" strokeWidth="2.6" strokeLinejoin="round" />
          <line x1="36" y1="25" x2="84" y2="25" stroke="#dc2626" strokeWidth="3" />
        </g>
      )}
      {av.hat === 'cat_ears' && (
        <g>
          <polygon points="34,30 42,10 52,25" fill={hair} stroke="#431407" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="86,30 78,10 68,25" fill={hair} stroke="#431407" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      )}
      {av.hat === 'crown' && (
        <polygon points="42,24 46,10 54,18 60,7 66,18 74,10 78,24" fill="#facc15" stroke="#92400e" strokeWidth="2.2" strokeLinejoin="round" />
      )}

      {/* Má hồng */}
      <ellipse cx="40" cy="66" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.55" />
      <ellipse cx="80" cy="66" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.55" />

      {/* Mắt */}
      {av.eyeStyle === 'happy' ? (
        <>
          <path d="M43 58 Q48 52 53 58" fill="none" stroke="#1e1b4b" strokeWidth="3" strokeLinecap="round" />
          <path d="M67 58 Q72 52 77 58" fill="none" stroke="#1e1b4b" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : av.eyeStyle === 'cool' ? (
        <>
          <rect x="38" y="51" width="18" height="10" rx="3" fill="#0f172a" />
          <rect x="64" y="51" width="18" height="10" rx="3" fill="#0f172a" />
          <line x1="56" y1="55" x2="64" y2="55" stroke="#0f172a" strokeWidth="2.5" />
        </>
      ) : (
        <>
          <circle cx="48" cy="57" r="4.5" fill="#1e1b4b" />
          <circle cx="46.5" cy="55.3" r="1.7" fill="#ffffff" />
          <circle cx="72" cy="57" r="4.5" fill="#1e1b4b" />
          <circle cx="70.5" cy="55.3" r="1.7" fill="#ffffff" />
          {av.eyeStyle === 'glasses' && (
            <g>
              <circle cx="48" cy="57" r="8.5" fill="rgba(255,255,255,0.22)" stroke="#334155" strokeWidth="2" />
              <circle cx="72" cy="57" r="8.5" fill="rgba(255,255,255,0.22)" stroke="#334155" strokeWidth="2" />
              <line x1="56.5" y1="57" x2="63.5" y2="57" stroke="#334155" strokeWidth="2" />
            </g>
          )}
        </>
      )}

      {/* Miệng */}
      {av.mouthStyle === 'cat' ? (
        <path d="M52 70 Q56 74 60 70 Q64 74 68 70" fill="none" stroke="#431407" strokeWidth="2.5" strokeLinecap="round" />
      ) : av.mouthStyle === 'open' ? (
        <path d="M52 68 Q60 79 68 68 Z" fill="#ef4444" stroke="#431407" strokeWidth="2.2" />
      ) : av.mouthStyle === 'calm' ? (
        <line x1="54" y1="71" x2="66" y2="71" stroke="#431407" strokeWidth="2.6" strokeLinecap="round" />
      ) : (
        <path d="M52 69 Q60 77 68 69" fill="none" stroke="#431407" strokeWidth="2.8" strokeLinecap="round" />
      )}
    </svg>
  );
}
