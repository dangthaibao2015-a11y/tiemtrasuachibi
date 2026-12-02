export const SAVE_KEY = 'chibi_milktea_shop_v1';

export const GAME_CONSTANTS = {
  INITIAL_MONEY: 500000,
  GOAL_MONEY: 2000000,
  MAX_DAYS: 7,
  SHIFT_DURATION_SEC: 65,
  MIN_PRICE: 15000,
  MAX_PRICE: 80000,
  BASE_CUP_COST: 6000, // Ly, ống hút, trà sữa nền, đá
  TARGET_POUR_MIN: 65,
  TARGET_POUR_MAX: 75,
  TARGET_POUR_IDEAL: 70,
  URBAN_FINE: 150000,
};

export const FLAVORS = {
  classic: {
    id: 'classic',
    name: 'Trà Sữa Truyền Thống',
    short: 'Truyền Thống',
    color: '#d4a373',
    darkColor: '#bc8a5f',
    bonusTip: 0,
    unlockedByDefault: true,
  },
  thai_green: {
    id: 'thai_green',
    name: 'Trà Sữa Thái Xanh',
    short: 'Thái Xanh',
    color: '#52b788',
    darkColor: '#40916c',
    bonusTip: 5000,
    unlockedByDefault: false,
  },
  brown_sugar: {
    id: 'brown_sugar',
    name: 'Sữa Tươi Đường Đen',
    short: 'Đường Đen',
    color: '#f8edeb',
    darkColor: '#7f4f24',
    stripeColor: '#582f0e',
    bonusTip: 8000,
    unlockedByDefault: false,
  },
};

export const TOPPINGS = [
  {
    id: 'pearl',
    name: 'Trân châu đen',
    short: 'Trân châu',
    packPrice: 30000,
    packQty: 10,
    urgentPrice: 45000,
    color: '#27272a',
    icon: '⚫',
    unlockedByDefault: true,
    initialStock: 10,
  },
  {
    id: 'pudding',
    name: 'Pudding trứng',
    short: 'Pudding',
    packPrice: 40000,
    packQty: 8,
    urgentPrice: 60000,
    color: '#facc15',
    icon: '🍮',
    unlockedByDefault: true,
    initialStock: 6,
  },
  {
    id: 'cheese_jelly',
    name: 'Thạch phô mai',
    short: 'Thạch PM',
    packPrice: 45000,
    packQty: 8,
    urgentPrice: 68000,
    color: '#fde047',
    icon: '🧀',
    unlockedByDefault: false,
    initialStock: 0,
  },
  {
    id: 'cream_cheese',
    name: 'Kem cheese',
    short: 'Kem cheese',
    packPrice: 50000,
    packQty: 6,
    urgentPrice: 75000,
    color: '#fffbeb',
    icon: '☁️',
    unlockedByDefault: false,
    initialStock: 0,
  },
];

export const ICE_LEVELS = [
  { level: 1, label: 'Ít đá' },
  { level: 2, label: 'Vừa đá' },
  { level: 3, label: 'Nhiều đá' },
];

export const UPGRADES = [
  {
    id: 'rebuild_sign',
    name: 'Làm lại bảng hiệu LED',
    desc: 'Khôi phục lượng khách bình thường sau khi bị đô thị thu bảng hiệu.',
    price: 120000,
    type: 'sign',
  },
  {
    id: 'transfer_speaker',
    name: 'Loa Ting-Ting báo CK',
    desc: 'Tự động phát hiện ngay bill chuyển khoản giả, không cần bấm check thủ công.',
    price: 250000,
    type: 'permanent',
  },
  {
    id: 'smooth_tap',
    name: 'Vòi bình trà sữa xịn',
    desc: 'Tốc độ rót êm hơn, dễ căn trúng vạch chuẩn 70% (vùng xanh rộng hơn).',
    price: 200000,
    type: 'permanent',
  },
  {
    id: 'flavor_thai_green',
    name: 'Mở khóa Trà Sữa Thái Xanh',
    desc: 'Thêm vị Thái Xanh mát mắt, khách thưởng thêm +5k tiền tip.',
    price: 180000,
    type: 'flavor',
    flavorId: 'thai_green',
  },
  {
    id: 'flavor_brown_sugar',
    name: 'Mở khóa Sữa Tươi Đường Đen',
    desc: 'Món best-seller vệt đường đen đẹp mắt, khách thưởng thêm +8k tiền tip.',
    price: 260000,
    type: 'flavor',
    flavorId: 'brown_sugar',
  },
];

export const CUSTOMER_ARCHETYPES = [
  {
    id: 'student',
    name: 'Bé Bi (Học sinh)',
    shirt: '#3b82f6',
    hair: '#1e293b',
    skin: '#fde2c4',
    maxComfortablePrice: 32000,
    patience: 26,
    isReviewer: false,
    quotes: [
      'Cô ơi cho con 1 ly uống tan trường nha!',
      'Bữa nay kiểm tra 10 điểm, tự thưởng ly trà sữa!',
      'Làm nhanh giúp con kẻo trễ xe buýt nha!',
    ],
  },
  {
    id: 'office',
    name: 'Chị Lan (Văn phòng)',
    shirt: '#ec4899',
    hair: '#451a03',
    skin: '#fce1c6',
    maxComfortablePrice: 49000,
    patience: 24,
    isReviewer: false,
    quotes: [
      'Cho chị 1 ly tỉnh táo chạy deadline với em!',
      'Chiều buồn ngủ quá, làm đậm vị giúp chị nha.',
      'Ủng hộ quán nhỏ dễ thương nè!',
    ],
  },
  {
    id: 'shipper',
    name: 'Anh Hùng (Tài xế)',
    shirt: '#16a34a',
    hair: '#0f172a',
    skin: '#e9c39b',
    maxComfortablePrice: 38000,
    patience: 22,
    isReviewer: false,
    quotes: [
      'Nắng quá chủ quán ơi, cho ly giải khát!',
      'Đang đợi nổ đơn, làm giùm anh ly nhanh nha.',
    ],
  },
  {
    id: 'tiktoker',
    name: 'Vy Review (TikToker)',
    shirt: '#a855f7',
    hair: '#9d174d',
    skin: '#fff0db',
    maxComfortablePrice: 80000,
    patience: 24,
    isReviewer: true,
    quotes: [
      'Hello mấy bà! Nay tui test thử quán trà sữa vỉa hè này nha!',
      'Giá hơi chát nhưng nếu pha chuẩn 70% tui cho lên xu hướng liền!',
    ],
  },
  {
    id: 'shady',
    name: 'Thanh niên vội vã',
    shirt: '#334155',
    hair: '#18181b',
    skin: '#f3cfb3',
    maxComfortablePrice: 60000,
    patience: 21,
    isReviewer: false,
    highTransferRisk: true,
    quotes: [
      'Làm lẹ giùm anh, anh chuyển khoản trước rồi nè!',
      'Mạng 4G hơi yếu, đưa ly trước đi tiền qua liền á!',
    ],
  },
];

export const EXPENSIVE_QUOTES = [
  'Trời ơi mắc dữ vậy! Thôi uống nước lọc!',
  'Gì mà hơn 50k một ly vỉa hè, chê nha!',
  'Giá này vô quán máy lạnh ngồi sướng hơn!',
  'Đắt xắt ra miếng luôn, bye chủ quán!',
];

export const RANDOM_EOD_EVENTS = [
  {
    id: 'scam_call',
    title: 'Bị lừa cuộc gọi "Shipper giao hàng"!',
    desc: 'Lúc dọn quán mệt quá, bạn lỡ chuyển khoản nhầm cho kẻ giả danh shipper thu hộ đơn hàng không có thật.',
    moneyDelta: -120000,
    type: 'scam',
  },
  {
    id: 'scam_deposit',
    title: 'Bị bùng kèo "Đặt 20 ly cho công ty"!',
    desc: 'Khách lạ nhắn đặt sỉ rồi dụ bạn bấm link xác nhận cọc, bay màu một khoản trong ví điện tử.',
    moneyDelta: -150000,
    type: 'scam',
  },
  {
    id: 'heavy_rain',
    title: 'Mưa giông cuối chiều ướt hàng!',
    desc: 'Cơn mưa bất chợt làm ướt mất một ít ly giấy và ống hút, phải bỏ tiền mua bổ sung.',
    moneyDelta: -60000,
    type: 'penalty',
  },
  {
    id: 'ingredient_hike',
    title: 'Nhà cung cấp báo tăng giá sữa & trà!',
    desc: 'Phụ thu vận chuyển cuối ngày khiến bạn tốn thêm một khoản phí nhỏ.',
    moneyDelta: -50000,
    type: 'penalty',
  },
  {
    id: 'urban_patrol_eod',
    title: 'Đội kiểm tra đi ngang nhắc nhở vỉa hè!',
    desc: 'Bạn kê bàn hơi lấn vỉa hè nên bị lập biên bản phạt hành chính và tạm giữ bảng hiệu.',
    moneyDelta: -130000,
    loseSign: true,
    type: 'penalty',
  },
  {
    id: 'lucky_neighbor',
    title: 'Hàng xóm thương tình ủng hộ!',
    desc: 'Cô bán bánh mì kế bên giới thiệu thêm khách quen và lì xì lấy vía buôn may bán đắt.',
    moneyDelta: 70000,
    type: 'bonus',
  },
];

export function formatVND(amount) {
  const sign = amount < 0 ? '-' : '';
  return `${sign}${Math.abs(Math.round(amount)).toLocaleString('vi-VN')}đ`;
}

export function getPriceEvaluation(price) {
  if (price < 30000) {
    return {
      tier: 'cheap',
      label: 'Giá rẻ (< 30k): Khách siêu đông, mua liên tục nhưng lời mỏng!',
      color: '#16a34a',
      spawnMs: 2800,
      walkAwayChance: 0.03,
    };
  }
  if (price < 50000) {
    return {
      tier: 'medium',
      label: 'Giá vừa (30k – 49k): Khách ổn định, cân bằng tốt giữa tốc độ & tiền lời.',
      color: '#d97706',
      spawnMs: 4200,
      walkAwayChance: 0.14,
    };
  }
  return {
    tier: 'expensive',
    label: 'Giá cao (≥ 50k): Rất kén khách! Nhiều người chê mắc bỏ đi, lâu lâu mới có 1 khách.',
    color: '#dc2626',
    spawnMs: 6500,
    walkAwayChance: 0.65,
  };
}

export function createInitialGameState() {
  const initialStock = {};
  const unlockedToppings = {};
  TOPPINGS.forEach((t) => {
    initialStock[t.id] = t.initialStock;
    unlockedToppings[t.id] = t.unlockedByDefault;
  });

  return {
    day: 1,
    money: GAME_CONSTANTS.INITIAL_MONEY,
    price: 32000,
    hasSign: true,
    trendingBuff: 0, // +1 ngày mai đông khách, -1 ngày mai vắng khách
    stock: initialStock,
    unlockedToppings,
    unlockedFlavors: {
      classic: true,
      thai_green: false,
      brown_sugar: false,
    },
    upgrades: {
      transfer_speaker: false,
      smooth_tap: false,
    },
  };
}
