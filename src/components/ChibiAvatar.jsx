import React from 'react';
import { FASHION_CATALOG, createInitialAvatar } from '../data/gameConfig';

export default function ChibiAvatar({
  avatar,
  size = 84,
  flip = false,
  pose = 'standing', // 'standing' | 'sitting'
  reeling = false,
  sweating = false,
  className = 'chibi-float',
}) {
  const av = { ...createInitialAvatar('male'), ...(avatar || {}) };
  const hair = av.hairColor || '#1e293b';
  const skin = av.skinColor || '#fde2c4';

  const fullSetObj = FASHION_CATALOG.fullSets.find((x) => x.id === av.fullSet);
  const hasFullSet = Boolean(fullSetObj && fullSetObj.id !== 'none');
  const topObj = FASHION_CATALOG.tops.find((x) => x.id === av.top) || FASHION_CATALOG.tops[0];
  const botObj = FASHION_CATALOG.bottoms.find((x) => x.id === av.bottom) || FASHION_CATALOG.bottoms[0];
  const shoeObj = FASHION_CATALOG.shoes.find((x) => x.id === av.shoes) || FASHION_CATALOG.shoes[0];

  const shirtColor = hasFullSet ? fullSetObj.color : topObj.color;
  const accentColor = hasFullSet ? fullSetObj.accent : topObj.accent || '#fff7ed';
  const bottomColor = hasFullSet ? fullSetObj.color : botObj.color;
  const shoeColor = shoeObj.color || '#94a3b8';

  const isSitting = pose === 'sitting';
  const isPrincess = hasFullSet && fullSetObj.id === 'princess_dress';
  const isVest = hasFullSet && fullSetObj.id === 'vest_boss';
  const isAoDai = hasFullSet && fullSetObj.id === 'ao_dai';
  const isRoyal = hasFullSet && fullSetObj.id === 'royal_star';

  const leanTransform = isSitting
    ? reeling
      ? 'rotate(-10 60 90) translate(-3 0)'
      : 'rotate(4 60 90)'
    : undefined;

  if (pose === 'back_angled_30') {
    const leanAngled = reeling ? 'translate(0 3) rotate(-4 60 92)' : 'rotate(2 60 92)';
    return (
      <svg
        viewBox="0 0 120 136"
        width={size}
        height={Math.round(size * 1.13)}
        style={{ display: 'block' }}
        role="img"
        aria-label="Nhân vật Chibi ngồi nhìn từ phía sau xéo 30 độ"
      >
        {/* Bóng đổ trên bờ/cầu */}
        <ellipse cx="62" cy="127" rx="31" ry="6.5" fill="rgba(15,23,42,0.24)" />

        <g transform={leanAngled}>
          {/* Cánh tay phải vươn ra trước-phải cầm cần câu */}
          <path d="M78 90 Q98 86 106 76" fill="none" stroke={shirtColor} strokeWidth="10" strokeLinecap="round" />
          <circle cx="106" cy="76" r="5" fill={skin} stroke="#431407" strokeWidth="2" />

          {/* Tay trái vịn nhẹ bên hông */}
          <path d="M40 92 Q28 96 26 105" fill="none" stroke={shirtColor} strokeWidth="9.5" strokeLinecap="round" />

          {/* Lưng áo / Full Bộ xéo nhẹ 30 độ */}
          {isPrincess || isRoyal ? (
            <g>
              <path d="M36 82 L84 82 L96 116 Q60 122 24 116 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.8" strokeLinejoin="round" />
              <path d="M30 110 Q60 117 90 110" fill="none" stroke={accentColor} strokeWidth="3.2" strokeDasharray="6 4" />
              <polygon points="48,94 58,99 48,104" fill={accentColor} stroke="#431407" strokeWidth="1.5" />
              <polygon points="68,94 58,99 68,104" fill={accentColor} stroke="#431407" strokeWidth="1.5" />
              <circle cx="58" cy="99" r="3.6" fill={accentColor} stroke="#431407" strokeWidth="1.4" />
            </g>
          ) : isAoDai ? (
            <path d="M38 82 L82 82 L86 118 L34 118 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.8" strokeLinejoin="round" />
          ) : (
            <g>
              <path d="M34 106 C36 80, 84 80, 86 106 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.8" strokeLinejoin="round" />
              {av.top === 'hoodie_cool' && !hasFullSet && (
                <path d="M42 82 Q60 96 78 82" fill={accentColor} stroke="#431407" strokeWidth="2" />
              )}
              {av.top === 'apron_shop' && !hasFullSet && (
                <path d="M40 98 Q60 103 80 98" fill="none" stroke="#fff7ed" strokeWidth="3" strokeLinecap="round" />
              )}
            </g>
          )}

          {/* Cánh thiên thần */}
          {av.hat === 'angel_wings' && (
            <g opacity="0.96">
              <path d="M44 86 C16 66, 6 90, 24 102 C18 108, 34 109, 46 98 Z" fill="#ffffff" stroke="#93c5fd" strokeWidth="2.2" />
              <path d="M74 86 C104 66, 114 90, 96 102 C102 108, 86 109, 72 98 Z" fill="#ffffff" stroke="#93c5fd" strokeWidth="2.2" />
            </g>
          )}

          {/* Cổ & má/tai nhìn xéo 30 độ về phía trước-phải */}
          <rect x="54" y="75" width="12" height="10" rx="4" fill={skin} />
          <circle cx="28" cy="54" r="5.5" fill={skin} stroke="#431407" strokeWidth="2.2" />
          <circle cx="91" cy="55" r="5.5" fill={skin} stroke="#431407" strokeWidth="2.2" />

          {/* Đầu & tóc nhìn từ sau xéo 30 độ */}
          {av.hairStyle === 'pigtails' && (
            <g>
              <circle cx="20" cy="62" r="13" fill={hair} stroke="#431407" strokeWidth="2.5" />
              <circle cx="100" cy="62" r="13" fill={hair} stroke="#431407" strokeWidth="2.5" />
            </g>
          )}
          <circle cx="60" cy="50" r="32" fill={hair} stroke="#431407" strokeWidth="3" />
          {/* Phần gò má bên phải hơi lộ ra ở góc nhìn xéo 30 độ */}
          <path d="M78 44 C90 46, 92 64, 80 71 C74 65, 74 52, 78 44 Z" fill={skin} stroke="#431407" strokeWidth="2.2" />
          {av.hairStyle === 'long' && (
            <path d="M28 52 C24 80, 28 102, 40 108 L78 108 C90 102, 94 80, 90 52 Z" fill={hair} stroke="#431407" strokeWidth="2.6" />
          )}
          {av.hairStyle === 'bob' && (
            <path d="M29 52 C27 72, 32 82, 42 86 L76 86 C86 82, 91 72, 89 52 Z" fill={hair} stroke="#431407" strokeWidth="2.6" />
          )}
          {av.hairStyle === 'spiky' && (
            <path d="M32 34 L42 14 L54 26 L62 10 L72 26 L84 16 L88 36 Z" fill={hair} stroke="#431407" strokeWidth="2.4" strokeLinejoin="round" />
          )}

          {/* Mắt & má hồng liếc nhẹ 30 độ về phía mặt hồ */}
          <ellipse cx="82" cy="54" rx="3.4" ry="4.4" fill="#1e1b4b" />
          <circle cx="83.1" cy="52.4" r="1.3" fill="#ffffff" />
          <ellipse cx="79" cy="63" rx="3.8" ry="2.2" fill="#fb7185" opacity="0.55" />

          {/* Nón */}
          {av.hat === 'cap' && (
            <g>
              <path d="M34 36 C36 14, 84 14, 86 36 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.5" />
              <rect x="56" y="31" width="22" height="5" rx="2" fill="#e2e8f0" stroke="#431407" strokeWidth="1.5" />
            </g>
          )}
          {av.hat === 'straw' && (
            <g>
              <polygon points="60,8 20,32 100,32" fill="#fde047" stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" />
              <line x1="34" y1="26" x2="86" y2="26" stroke="#dc2626" strokeWidth="3" />
            </g>
          )}
          {av.hat === 'cat_ears' && (
            <g>
              <polygon points="34,28 42,8 52,23" fill={hair} stroke="#431407" strokeWidth="2.3" strokeLinejoin="round" />
              <polygon points="86,28 78,8 68,23" fill={hair} stroke="#431407" strokeWidth="2.3" strokeLinejoin="round" />
            </g>
          )}
          {av.hat === 'crown' && (
            <polygon points="42,22 46,8 54,16 60,5 66,16 74,8 78,22" fill="#facc15" stroke="#92400e" strokeWidth="2.2" strokeLinejoin="round" />
          )}

          {sweating && (
            <path d="M88 38 Q93 46 88 51 Q83 46 88 38 Z" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.4" />
          )}
        </g>

        {/* Ghế xếp nhìn hơi xéo 30 độ từ sau */}
        <g>
          <line x1="36" y1="104" x2="84" y2="128" stroke="#475569" strokeWidth="3.6" strokeLinecap="round" />
          <line x1="84" y1="104" x2="36" y2="128" stroke="#475569" strokeWidth="3.6" strokeLinecap="round" />
          <line x1="36" y1="86" x2="36" y2="125" stroke="#334155" strokeWidth="3.6" strokeLinecap="round" />
          <line x1="84" y1="86" x2="84" y2="125" stroke="#334155" strokeWidth="3.6" strokeLinecap="round" />
          <rect x="34" y="88" width="52" height="22" rx="5" fill="#2563eb" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="42" y1="95" x2="78" y2="95" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (pose === 'side_left_sitting') {
    const leanSide = reeling ? 'rotate(-8 60 95)' : 'rotate(2 60 95)';
    return (
      <svg
        viewBox="0 0 120 136"
        width={size}
        height={Math.round(size * 1.13)}
        style={{ display: 'block' }}
        role="img"
        aria-label="Nhân vật Chibi ngồi bờ trái cầm cần câu"
      >
        <ellipse cx="58" cy="128" rx="30" ry="6" fill="rgba(15,23,42,0.22)" />

        {/* Ghế xếp nhìn nghiêng từ bên trái hướng sang phải */}
        <g>
          <line x1="34" y1="100" x2="72" y2="128" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="72" y1="100" x2="34" y2="128" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="35" y1="74" x2="35" y2="103" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="29" y="76" width="11" height="25" rx="3" fill="#1e3a8a" stroke="#0f172a" strokeWidth="2" />
          <rect x="31" y="99" width="44" height="7" rx="3" fill="#2563eb" stroke="#0f172a" strokeWidth="2" />
        </g>

        <g transform={leanSide}>
          {/* Tóc sau */}
          {av.hairStyle === 'long' && (
            <path d="M28 48 C22 76, 26 98, 38 106 L58 106 L58 50 Z" fill={hair} stroke="#431407" strokeWidth="2.5" />
          )}
          {av.hairStyle === 'bob' && (
            <path d="M29 50 C25 70, 30 82, 42 86 L58 86 L58 50 Z" fill={hair} stroke="#431407" strokeWidth="2.5" />
          )}
          {av.hairStyle === 'pigtails' && (
            <circle cx="24" cy="58" r="12" fill={hair} stroke="#431407" strokeWidth="2.4" />
          )}

          {/* Chân ngồi gập gối hướng sang phải */}
          <path d="M58 100 L84 102 L88 123" fill="none" stroke={bottomColor} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="92" cy="125" rx="9" ry="4.8" fill={shoeColor} stroke="#0f172a" strokeWidth="2.1" />

          {/* Thân áo nhìn nghiêng */}
          <path d="M40 103 C41 81, 74 81, 76 103 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.7" strokeLinejoin="round" />

          {/* Cánh tay trước cầm chặt cán cần câu đưa ra phía trước (bên phải) */}
          <path d="M56 89 L84 89" fill="none" stroke={shirtColor} strokeWidth="9.5" strokeLinecap="round" />
          <circle cx="87" cy="89" r="5.5" fill={skin} stroke="#431407" strokeWidth="2.1" />

          {/* Đầu & mặt nghiêng nhìn sang phải ra mặt hồ */}
          <circle cx="56" cy="48" r="31" fill={hair} stroke="#431407" strokeWidth="2.9" />
          <circle cx="62" cy="54" r="26" fill={skin} stroke="#431407" strokeWidth="2.9" />
          <circle cx="38" cy="55" r="5.5" fill={skin} stroke="#431407" strokeWidth="2.2" />

          {/* Mái tóc nghiêng */}
          <path d="M31 48 C35 22, 82 22, 87 47 C76 38, 64 42, 54 36 C45 42, 37 39, 31 48 Z" fill={hair} stroke="#431407" strokeWidth="2.3" strokeLinejoin="round" />

          {/* Nón */}
          {av.hat === 'cap' && (
            <g>
              <path d="M36 30 C40 13, 76 13, 80 30 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.3" />
              <line x1="56" y1="30" x2="94" y2="30" stroke="#431407" strokeWidth="3.2" strokeLinecap="round" />
            </g>
          )}
          {av.hat === 'straw' && (
            <g>
              <polygon points="58,8 22,28 94,28" fill="#fde047" stroke="#92400e" strokeWidth="2.4" strokeLinejoin="round" />
              <line x1="36" y1="23" x2="80" y2="23" stroke="#dc2626" strokeWidth="2.6" />
            </g>
          )}
          {av.hat === 'crown' && (
            <polygon points="42,22 46,8 54,16 60,5 66,16 74,8 78,22" fill="#facc15" stroke="#92400e" strokeWidth="2.2" strokeLinejoin="round" />
          )}

          {/* Mắt & má hồng nhìn sang phải */}
          <circle cx="74" cy="53" r="4.1" fill="#1e1b4b" />
          <circle cx="75.3" cy="51.6" r="1.5" fill="#ffffff" />
          <ellipse cx="70" cy="62" rx="4.5" ry="2.6" fill="#fb7185" opacity="0.55" />
          <path d="M74 67 Q79 71 83 67" fill="none" stroke="#431407" strokeWidth="2.3" strokeLinecap="round" />

          {sweating && (
            <path d="M36 37 Q31 45 36 50 Q41 45 36 37 Z" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.4" />
          )}
        </g>
      </svg>
    );
  }

  if (pose === 'back_sitting') {
    const leanBack = reeling ? 'translate(0 3) scale(1.03)' : undefined;
    return (
      <svg
        viewBox="0 0 120 136"
        width={size}
        height={Math.round(size * 1.13)}
        style={{ display: 'block' }}
        role="img"
        aria-label="Nhân vật Chibi nhìn từ sau lưng"
      >
        {/* Bóng đổ trên bờ cỏ */}
        <ellipse cx="60" cy="126" rx="32" ry="7" fill="rgba(15,23,42,0.22)" />

        <g transform={leanBack}>
          {/* Tay phải vươn ra phía trước cầm cần câu */}
          <path d="M80 92 Q96 86 102 74" fill="none" stroke={shirtColor} strokeWidth="10" strokeLinecap="round" />
          <circle cx="102" cy="74" r="5" fill={skin} stroke="#431407" strokeWidth="2" />
          {/* Tay trái vịn nhẹ */}
          <path d="M40 92 Q28 96 26 105" fill="none" stroke={shirtColor} strokeWidth="9.5" strokeLinecap="round" />

          {/* Lưng áo / Full Bộ nhìn từ phía sau */}
          {isPrincess || isRoyal ? (
            <g>
              <path d="M36 82 L84 82 L96 116 Q60 122 24 116 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.8" strokeLinejoin="round" />
              <path d="M30 110 Q60 117 90 110" fill="none" stroke={accentColor} strokeWidth="3.2" strokeDasharray="6 4" />
              {/* Nơ to thắt sau lưng váy */}
              <polygon points="50,94 60,99 50,104" fill={accentColor} stroke="#431407" strokeWidth="1.5" />
              <polygon points="70,94 60,99 70,104" fill={accentColor} stroke="#431407" strokeWidth="1.5" />
              <circle cx="60" cy="99" r="3.8" fill={accentColor} stroke="#431407" strokeWidth="1.4" />
            </g>
          ) : isAoDai ? (
            <path d="M38 82 L82 82 L86 118 L34 118 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.8" strokeLinejoin="round" />
          ) : (
            <g>
              <path d="M34 106 C36 80, 84 80, 86 106 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.8" strokeLinejoin="round" />
              {/* Mũ hoodie sau lưng */}
              {av.top === 'hoodie_cool' && !hasFullSet && (
                <path d="M42 82 Q60 96 78 82" fill={accentColor} stroke="#431407" strokeWidth="2" />
              )}
              {/* Dây cột tạp dề sau lưng */}
              {av.top === 'apron_shop' && !hasFullSet && (
                <path d="M40 98 Q60 103 80 98" fill="none" stroke="#fff7ed" strokeWidth="3" strokeLinecap="round" />
              )}
            </g>
          )}

          {/* Cánh thiên thần sau lưng */}
          {av.hat === 'angel_wings' && (
            <g opacity="0.96">
              <path d="M46 86 C16 66, 6 90, 24 102 C18 108, 34 109, 48 98 Z" fill="#ffffff" stroke="#93c5fd" strokeWidth="2.2" />
              <path d="M74 86 C104 66, 114 90, 96 102 C102 108, 86 109, 72 98 Z" fill="#ffffff" stroke="#93c5fd" strokeWidth="2.2" />
            </g>
          )}

          {/* Tai hai bên & Cổ */}
          <rect x="54" y="75" width="12" height="10" rx="4" fill={skin} />
          <circle cx="28" cy="54" r="5.5" fill={skin} stroke="#431407" strokeWidth="2.2" />
          <circle cx="92" cy="54" r="5.5" fill={skin} stroke="#431407" strokeWidth="2.2" />

          {/* Sau đầu & Kiểu tóc nhìn từ phía sau */}
          {av.hairStyle === 'pigtails' && (
            <g>
              <circle cx="20" cy="62" r="13" fill={hair} stroke="#431407" strokeWidth="2.5" />
              <circle cx="100" cy="62" r="13" fill={hair} stroke="#431407" strokeWidth="2.5" />
            </g>
          )}
          <circle cx="60" cy="50" r="32" fill={hair} stroke="#431407" strokeWidth="3" />
          {av.hairStyle === 'long' && (
            <path d="M28 52 C24 80, 28 102, 40 108 L80 108 C92 102, 96 80, 92 52 Z" fill={hair} stroke="#431407" strokeWidth="2.6" />
          )}
          {av.hairStyle === 'bob' && (
            <path d="M29 52 C27 72, 32 82, 42 86 L78 86 C88 82, 93 72, 91 52 Z" fill={hair} stroke="#431407" strokeWidth="2.6" />
          )}
          {av.hairStyle === 'spiky' && (
            <path d="M32 34 L42 14 L54 26 L62 10 L72 26 L84 16 L88 36 Z" fill={hair} stroke="#431407" strokeWidth="2.4" strokeLinejoin="round" />
          )}

          {/* Nón nhìn từ sau */}
          {av.hat === 'cap' && (
            <g>
              <path d="M34 36 C36 14, 84 14, 86 36 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.5" />
              <rect x="52" y="31" width="16" height="5" rx="2" fill="#e2e8f0" stroke="#431407" strokeWidth="1.5" />
            </g>
          )}
          {av.hat === 'straw' && (
            <g>
              <polygon points="60,8 20,32 100,32" fill="#fde047" stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" />
              <line x1="34" y1="26" x2="86" y2="26" stroke="#dc2626" strokeWidth="3" />
            </g>
          )}
          {av.hat === 'cat_ears' && (
            <g>
              <polygon points="34,28 42,8 52,23" fill={hair} stroke="#431407" strokeWidth="2.3" strokeLinejoin="round" />
              <polygon points="86,28 78,8 68,23" fill={hair} stroke="#431407" strokeWidth="2.3" strokeLinejoin="round" />
            </g>
          )}
          {av.hat === 'crown' && (
            <polygon points="42,22 46,8 54,16 60,5 66,16 74,8 78,22" fill="#facc15" stroke="#92400e" strokeWidth="2.2" strokeLinejoin="round" />
          )}

          {/* Giọt mồ hôi sau gáy khi mệt */}
          {sweating && (
            <path d="M88 38 Q93 46 88 51 Q83 46 88 38 Z" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.4" />
          )}
        </g>

        {/* MẶT SAU GHẾ XẾP CÂU CÁ (nằm đè lên phần lưng dưới đúng góc nhìn từ sau) */}
        <g>
          {/* Khung chân ghế chữ X */}
          <line x1="36" y1="104" x2="84" y2="128" stroke="#475569" strokeWidth="3.6" strokeLinecap="round" />
          <line x1="84" y1="104" x2="36" y2="128" stroke="#475569" strokeWidth="3.6" strokeLinecap="round" />
          {/* Hai thanh đứng tựa lưng */}
          <line x1="36" y1="86" x2="36" y2="125" stroke="#334155" strokeWidth="3.6" strokeLinecap="round" />
          <line x1="84" y1="86" x2="84" y2="125" stroke="#334155" strokeWidth="3.6" strokeLinecap="round" />
          {/* Tấm vải tựa lưng ghế */}
          <rect x="34" y="88" width="52" height="22" rx="5" fill="#2563eb" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="42" y1="95" x2="78" y2="95" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 120 136"
      width={size}
      height={Math.round(size * 1.13)}
      className={isSitting ? '' : className}
      style={{ transform: flip ? 'scaleX(-1)' : undefined, display: 'block' }}
      role="img"
      aria-label="Nhân vật Chibi"
    >
      {/* Đổ bóng mặt đất */}
      <ellipse cx="60" cy="128" rx="30" ry="6" fill="rgba(15,23,42,0.18)" />

      {/* Cánh thiên thần (phía sau lưng) */}
      {av.hat === 'angel_wings' && (
        <g opacity="0.95">
          <path d="M40 84 C14 66, 6 88, 22 100 C16 106, 30 108, 42 98 Z" fill="#ffffff" stroke="#93c5fd" strokeWidth="2.2" />
          <path d="M80 84 C106 66, 114 88, 98 100 C104 106, 90 108, 78 98 Z" fill="#ffffff" stroke="#93c5fd" strokeWidth="2.2" />
        </g>
      )}

      {/* GHẾ XẾP CÂU CÁ (khi ở tư thế ngồi) */}
      {isSitting && (
        <g>
          {/* Khung kim loại chữ X */}
          <line x1="34" y1="102" x2="72" y2="128" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="72" y1="102" x2="34" y2="128" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
          {/* Tựa lưng ghế */}
          <line x1="36" y1="74" x2="36" y2="104" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="29" y="75" width="12" height="26" rx="3" fill="#1e3a8a" stroke="#0f172a" strokeWidth="2" />
          {/* Mặt vải ghế ngồi */}
          <rect x="31" y="99" width="44" height="7" rx="3" fill="#2563eb" stroke="#0f172a" strokeWidth="2" />
        </g>
      )}

      <g transform={leanTransform}>
        {/* Tóc sau */}
        {av.hairStyle === 'long' && (
          <path d="M24 50 C20 80, 24 102, 36 108 L84 108 C96 102, 100 80, 96 50 Z" fill={hair} stroke="#431407" strokeWidth="2.6" />
        )}
        {av.hairStyle === 'bob' && (
          <path d="M25 52 C23 74, 28 86, 38 90 L82 90 C92 86, 97 74, 95 52 Z" fill={hair} stroke="#431407" strokeWidth="2.6" />
        )}
        {av.hairStyle === 'pigtails' && (
          <g>
            <circle cx="22" cy="62" r="12" fill={hair} stroke="#431407" strokeWidth="2.4" />
            <circle cx="98" cy="62" r="12" fill={hair} stroke="#431407" strokeWidth="2.4" />
          </g>
        )}

        {/* CHÂN & GIÀY DÉP */}
        {isSitting ? (
          <g>
            {/* Chân ngồi co gối gác xuống đất */}
            <path d="M62 100 L84 102 L88 122" fill="none" stroke={bottomColor} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M54 102 L74 105 L76 124" fill="none" stroke={bottomColor} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            {/* Đôi giày/dép đang mang */}
            <ellipse cx="91" cy="124" rx="8" ry="4.5" fill={shoeColor} stroke="#0f172a" strokeWidth="2" />
            <ellipse cx="79" cy="126" rx="8" ry="4.5" fill={shoeColor} stroke="#0f172a" strokeWidth="2" />
          </g>
        ) : (
          <g>
            {/* Chân đứng */}
            <rect x="44" y="106" width="11" height="16" rx="4" fill={bottomColor} stroke="#431407" strokeWidth="2.4" />
            <rect x="65" y="106" width="11" height="16" rx="4" fill={bottomColor} stroke="#431407" strokeWidth="2.4" />
            {/* Giày */}
            <ellipse cx="49" cy="124" rx="8.5" ry="4.5" fill={shoeColor} stroke="#0f172a" strokeWidth="2.2" />
            <ellipse cx="71" cy="124" rx="8.5" ry="4.5" fill={shoeColor} stroke="#0f172a" strokeWidth="2.2" />
          </g>
        )}

        {/* THÂN & QUẦN ÁO / FULL BỘ */}
        {isPrincess || isRoyal ? (
          <g>
            {/* Váy công chúa / Hoàng gia xòe bồng */}
            <path d="M38 84 L82 84 L96 118 Q60 124 24 118 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M30 113 Q60 120 90 113" fill="none" stroke={accentColor} strokeWidth="3.5" strokeDasharray="6 4" />
            {/* Nơ giữa eo */}
            <circle cx="60" cy="95" r="4.5" fill={accentColor} stroke="#431407" strokeWidth="1.5" />
          </g>
        ) : isAoDai ? (
          <g>
            <path d="M38 84 L82 84 L86 118 L64 118 L60 102 L56 118 L34 118 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.8" strokeLinejoin="round" />
            <circle cx="60" cy="94" r="5" fill={accentColor} opacity="0.9" />
          </g>
        ) : (
          <g>
            {/* Áo có cổ, nếp gấp & đổ bóng */}
            <path d="M35 104 C37 82, 83 82, 85 104 Z" fill={shirtColor} stroke="#431407" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M38 103 C46 96, 74 96, 82 103" fill="none" stroke="rgba(15,23,42,0.22)" strokeWidth="2" strokeLinecap="round" />
            <path d="M46 84 L52 94 L60 88 L68 94 L74 84" fill="none" stroke={accentColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            {/* Quần / Chân váy */}
            {!isSitting && (
              botObj.isSkirt ? (
                <path d="M38 102 L82 102 L88 114 L32 114 Z" fill={bottomColor} stroke="#431407" strokeWidth="2.5" />
              ) : (
                <rect x="40" y="102" width="40" height="10" rx="3" fill={bottomColor} stroke="#431407" strokeWidth="2.4" />
              )
            )}
            {/* Chi tiết áo */}
            {av.top === 'apron_shop' && !hasFullSet && (
              <path d="M46 90 L74 90 L76 106 L44 106 Z" fill="#fff7ed" stroke="#431407" strokeWidth="2" />
            )}
            {av.top === 'hoodie_cool' && !hasFullSet && (
              <path d="M50 86 L53 98 M70 86 L67 98" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" />
            )}
            {isVest && (
              <g>
                <polygon points="52,84 68,84 60,104" fill="#ffffff" />
                <polygon points="57,86 63,86 60,103" fill="#facc15" stroke="#431407" strokeWidth="1.2" />
              </g>
            )}
          </g>
        )}

        {/* Cổ áo */}
        <path d="M52 85 Q60 92 68 85" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />

        {/* ĐẦU & KHUÔN MẶT */}
        <circle cx="60" cy="48" r="33" fill={hair} stroke="#431407" strokeWidth="3" />
        <circle cx="28" cy="55" r="5.8" fill={skin} stroke="#431407" strokeWidth="2.3" />
        <circle cx="92" cy="55" r="5.8" fill={skin} stroke="#431407" strokeWidth="2.3" />
        <circle cx="60" cy="54" r="28" fill={skin} stroke="#431407" strokeWidth="3" />

        {/* Mái tóc */}
        {av.hairStyle === 'spiky' ? (
          <path d="M30 47 L38 20 L49 36 L60 14 L71 36 L82 20 L90 47 C78 38, 42 38, 30 47 Z" fill={hair} stroke="#431407" strokeWidth="2.4" strokeLinejoin="round" />
        ) : av.hairStyle === 'parted' ? (
          <path d="M31 50 C35 22, 85 22, 89 50 C77 40, 66 34, 60 30 C54 34, 43 40, 31 50 Z" fill={hair} stroke="#431407" strokeWidth="2.4" strokeLinejoin="round" />
        ) : (
          <path d="M31 48 C35 22, 85 22, 89 48 C77 37, 68 44, 60 37 C51 44, 41 37, 31 48 Z" fill={hair} stroke="#431407" strokeWidth="2.4" strokeLinejoin="round" />
        )}

        {/* NÓN & PHỤ KIỆN */}
        {av.hat === 'cap' && (
          <g>
            <rect x="41" y="13" width="38" height="13" rx="6" fill={shirtColor} stroke="#431407" strokeWidth="2.4" />
            <line x1="34" y1="26" x2="86" y2="26" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
        {av.hat === 'straw' && (
          <g>
            <polygon points="60,7 22,28 98,28" fill="#fde047" stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" />
            <line x1="36" y1="23" x2="84" y2="23" stroke="#dc2626" strokeWidth="2.8" />
          </g>
        )}
        {av.hat === 'cat_ears' && (
          <g>
            <polygon points="34,28 42,8 52,23" fill={hair} stroke="#431407" strokeWidth="2.3" strokeLinejoin="round" />
            <polygon points="86,28 78,8 68,23" fill={hair} stroke="#431407" strokeWidth="2.3" strokeLinejoin="round" />
          </g>
        )}
        {av.hat === 'crown' && (
          <polygon points="42,22 46,8 54,16 60,5 66,16 74,8 78,22" fill="#facc15" stroke="#92400e" strokeWidth="2.2" strokeLinejoin="round" />
        )}
        {av.hat === 'bunny_ears' && (
          <g>
            <ellipse cx="44" cy="14" rx="5.5" ry="13" fill="#fbcfe8" stroke="#db2777" strokeWidth="2" />
            <ellipse cx="76" cy="14" rx="5.5" ry="13" fill="#fbcfe8" stroke="#db2777" strokeWidth="2" />
          </g>
        )}
        {av.hat === 'beret_paris' && (
          <ellipse cx="60" cy="21" rx="26" ry="8" fill="#be185d" stroke="#431407" strokeWidth="2.2" />
        )}
        {av.hat === 'halo_light' && (
          <ellipse cx="60" cy="10" rx="18" ry="4.5" fill="none" stroke="#fde047" strokeWidth="3.2" />
        )}

        {/* Má hồng */}
        <ellipse cx="40" cy="64" rx="5.2" ry="3" fill="#fb7185" opacity="0.55" />
        <ellipse cx="80" cy="64" rx="5.2" ry="3" fill="#fb7185" opacity="0.55" />

        {/* Mắt Anime Chibi nhiều lớp + catchlight + lông mi */}
        {av.hat === 'sunglasses_hat' || av.eyeStyle === 'cool' ? (
          <>
            <rect x="37" y="48" width="19" height="11" rx="4" fill="#0f172a" stroke="#facc15" strokeWidth="1.2" />
            <rect x="64" y="48" width="19" height="11" rx="4" fill="#0f172a" stroke="#facc15" strokeWidth="1.2" />
            <line x1="56" y1="53" x2="64" y2="53" stroke="#facc15" strokeWidth="2.4" />
          </>
        ) : av.eyeStyle === 'happy' ? (
          <>
            <path d="M41 56 Q48 48 55 56" fill="none" stroke="#1e1b4b" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M65 56 Q72 48 79 56" fill="none" stroke="#1e1b4b" strokeWidth="3.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="48" cy="55" rx="6.2" ry="7.4" fill="#ffffff" stroke="#1e1b4b" strokeWidth="1.6" />
            <ellipse cx="48.5" cy="56" rx="4.4" ry="5.5" fill="#4f46e5" />
            <circle cx="48.5" cy="56.5" r="2.2" fill="#1e1b4b" />
            <circle cx="46.2" cy="52.6" r="2.1" fill="#ffffff" />
            <circle cx="50.5" cy="58.5" r="1.1" fill="#e0e7ff" />
            <path d="M41.5 51.5 Q48 47.5 54.5 51.5" fill="none" stroke="#1e1b4b" strokeWidth="2.6" strokeLinecap="round" />

            <ellipse cx="72" cy="55" rx="6.2" ry="7.4" fill="#ffffff" stroke="#1e1b4b" strokeWidth="1.6" />
            <ellipse cx="71.5" cy="56" rx="4.4" ry="5.5" fill="#4f46e5" />
            <circle cx="71.5" cy="56.5" r="2.2" fill="#1e1b4b" />
            <circle cx="69.2" cy="52.6" r="2.1" fill="#ffffff" />
            <circle cx="73.5" cy="58.5" r="1.1" fill="#e0e7ff" />
            <path d="M65.5 51.5 Q72 47.5 78.5 51.5" fill="none" stroke="#1e1b4b" strokeWidth="2.6" strokeLinecap="round" />

            {av.eyeStyle === 'glasses' && (
              <g>
                <circle cx="48" cy="55" r="8.8" fill="rgba(255,255,255,0.22)" stroke="#334155" strokeWidth="2" />
                <circle cx="72" cy="55" r="8.8" fill="rgba(255,255,255,0.22)" stroke="#334155" strokeWidth="2" />
                <line x1="56.8" y1="55" x2="63.2" y2="55" stroke="#334155" strokeWidth="2" />
              </g>
            )}
          </>
        )}

        {/* Miệng */}
        {reeling ? (
          <ellipse cx="60" cy="69" rx="4.5" ry="3.5" fill="#7f1d1d" stroke="#431407" strokeWidth="2" />
        ) : av.mouthStyle === 'cat' ? (
          <path d="M52 68 Q56 72 60 68 Q64 72 68 68" fill="none" stroke="#431407" strokeWidth="2.4" strokeLinecap="round" />
        ) : av.mouthStyle === 'open' ? (
          <path d="M52 66 Q60 77 68 66 Z" fill="#ef4444" stroke="#431407" strokeWidth="2.2" />
        ) : av.mouthStyle === 'calm' ? (
          <line x1="54" y1="69" x2="66" y2="69" stroke="#431407" strokeWidth="2.5" strokeLinecap="round" />
        ) : (
          <path d="M52 67 Q60 75 68 67" fill="none" stroke="#431407" strokeWidth="2.6" strokeLinecap="round" />
        )}

        {/* Giọt mồ hôi khi mệt/nắng (<40% thể lực) */}
        {sweating && (
          <path d="M84 36 Q89 44 84 49 Q79 44 84 36 Z" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.4" />
        )}

        {/* Hiệu ứng lấp lánh cho Full Bộ xịn */}
        {(isPrincess || isRoyal || isVest) && (
          <g fill="#fde047">
            <text x="16" y="34" fontSize="12">✨</text>
            <text x="94" y="42" fontSize="12">✨</text>
          </g>
        )}
      </g>
    </svg>
  );
}
