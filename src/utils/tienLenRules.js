// Bộ luật Tiến Lên Miền Nam chuẩn (3 < 4 < ... < K < A < 2; ♠ < ♣ < ♦ < ♥)
export const TL_RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
export const TL_SUITS = ['♠', '♣', '♦', '♥'];

export function getCardRankVal(rank) {
  return TL_RANKS.indexOf(String(rank));
}

export function getCardSuitVal(suit) {
  return TL_SUITS.indexOf(String(suit));
}

export function getCardPower(card) {
  return getCardRankVal(card.rank) * 4 + getCardSuitVal(card.suit);
}

export function cardId(card) {
  return `${card.rank}${card.suit}`;
}

export function sortTienLenCards(cards) {
  return [...cards].sort((a, b) => getCardPower(a) - getCardPower(b));
}

// Nhận diện bộ bài hợp lệ Tiến Lên Miền Nam
export function analyzeTienLenCombo(cards) {
  if (!Array.isArray(cards) || cards.length === 0) return null;
  const sorted = sortTienLenCards(cards);
  const n = sorted.length;
  const ranks = sorted.map((c) => getCardRankVal(c.rank));
  const maxPower = getCardPower(sorted[n - 1]);
  const hasTwo = ranks.includes(12); // '2' có index 12

  if (n === 1) {
    return { type: 'single', length: 1, maxPower, isTwo: hasTwo, label: `Rác ${sorted[0].rank}${sorted[0].suit}` };
  }

  if (n === 2) {
    if (ranks[0] === ranks[1]) {
      return { type: 'pair', length: 2, maxPower, isTwo: hasTwo, label: `Đôi ${sorted[0].rank}` };
    }
    return null;
  }

  if (n === 3) {
    if (ranks[0] === ranks[1] && ranks[1] === ranks[2]) {
      return { type: 'triple', length: 3, maxPower, isTwo: hasTwo, label: `Sám cô ${sorted[0].rank}` };
    }
  }

  if (n === 4) {
    if (ranks[0] === ranks[1] && ranks[1] === ranks[2] && ranks[2] === ranks[3]) {
      return { type: 'four', length: 4, maxPower, isTwo: hasTwo, label: `TỨ QUÝ ${sorted[0].rank}!` };
    }
  }

  // Sảnh (>= 3 lá liên tiếp, KHÔNG chứa 2)
  if (n >= 3 && !hasTwo) {
    let isStraight = true;
    for (let i = 1; i < n; i++) {
      if (ranks[i] !== ranks[i - 1] + 1) {
        isStraight = false;
        break;
      }
    }
    if (isStraight) {
      return { type: 'straight', length: n, maxPower, isTwo: false, label: `Sảnh ${n} lá (${sorted[0].rank}→${sorted[n - 1].rank})` };
    }
  }

  // 3 đôi thông (6 lá) hoặc 4 đôi thông (8 lá), KHÔNG chứa 2
  if ((n === 6 || n === 8) && !hasTwo) {
    let isPairSeq = true;
    const pairCount = n / 2;
    for (let i = 0; i < pairCount; i++) {
      if (ranks[i * 2] !== ranks[i * 2 + 1]) {
        isPairSeq = false;
        break;
      }
      if (i > 0 && ranks[i * 2] !== ranks[(i - 1) * 2] + 1) {
        isPairSeq = false;
        break;
      }
    }
    if (isPairSeq) {
      return {
        type: pairCount === 3 ? 'three_pairs' : 'four_pairs',
        length: n,
        maxPower,
        isTwo: false,
        label: pairCount === 3 ? '3 ĐÔI THÔNG!' : '4 ĐÔI THÔNG!',
      };
    }
  }

  return null;
}

// Kiểm tra playCards có chặt / đè hợp lệ lên tableCards hay không
export function canBeatTienLen(playCards, tableCards) {
  const play = analyzeTienLenCombo(playCards);
  if (!play) return { ok: false, reason: 'Bộ bài không hợp lệ!' };

  // Đánh mở vòng mới
  if (!tableCards || tableCards.length === 0) {
    return { ok: true, combo: play, isChop: false };
  }

  const table = analyzeTienLenCombo(tableCards);
  if (!table) return { ok: true, combo: play, isChop: false };

  // 1. Cùng loại & cùng độ dài -> so lá cao nhất
  if (play.type === table.type && play.length === table.length) {
    if (play.maxPower > table.maxPower) {
      const isChop = (play.type === 'four' || play.type === 'three_pairs' || play.type === 'four_pairs');
      return { ok: true, combo: play, isChop };
    }
    return { ok: false, reason: 'Bài đánh ra phải lớn hơn bài trên bàn!' };
  }

  // 2. Luật chặt chuẩn Miền Nam:
  // - 3 đôi thông: chặt được 1 con 2
  if (play.type === 'three_pairs' && table.type === 'single' && table.isTwo) {
    return { ok: true, combo: play, isChop: true };
  }

  // - Tứ quý: chặt được 1 con 2, đôi 2, hoặc 3 đôi thông
  if (play.type === 'four') {
    if ((table.type === 'single' && table.isTwo) || (table.type === 'pair' && table.isTwo) || table.type === 'three_pairs') {
      return { ok: true, combo: play, isChop: true };
    }
  }

  // - 4 đôi thông: chặt được 1 con 2, đôi 2, 3 đôi thông, hoặc tứ quý
  if (play.type === 'four_pairs') {
    if (
      (table.type === 'single' && table.isTwo) ||
      (table.type === 'pair' && table.isTwo) ||
      table.type === 'three_pairs' ||
      table.type === 'four'
    ) {
      return { ok: true, combo: play, isChop: true };
    }
  }

  return { ok: false, reason: 'Không đúng loại bài hoặc không đủ hàng để chặt!' };
}
