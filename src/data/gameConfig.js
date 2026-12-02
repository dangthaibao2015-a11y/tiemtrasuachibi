export const SAVE_KEY = 'chibi_milktea_shop_v5_1';

export const RANDOM_SHOP_NAMES = [
  'Trà Sữa Cô Ba Vỉa Hè',
  'Boba Chibi 24/7',
  'Tiệm Trà Nhà Làm',
  'Trà Sữa Full Topping',
  'Góc Trà Sữa Tuổi Thơ',
  'Tiệm Nước Nắng Chiều',
  'Trà Sữa Đậm Vị Sài Gòn',
];

export const GAME_CONSTANTS = {
  INITIAL_MONEY: 500000,
  MILESTONE_MONEY: 2000000,
  SHIFT_DURATION_SEC: 300, // 5 phút mỗi ngày (300 giây)
  MIN_DAILY_CUPS: 10, // Tối thiểu 10 khách/ngày
  DAILY_TARGET_BONUS: 50000, // Thưởng đạt chỉ tiêu 10 khách
  CUSTOMER_PATIENCE_SEC: 45, // 45 giây cho mỗi ly
  MIN_PRICE: 15000,
  MAX_PRICE: 80000,
  MIN_TOPPING_PRICE: 3000,
  MAX_TOPPING_PRICE: 25000,
  BASE_CUP_COST: 6000,
  REFILL_TANK_COST: 15000,
  TANK_MAX_USES: 6,
  TARGET_POUR_MIN: 65,
  TARGET_POUR_MAX: 75,
  TARGET_POUR_IDEAL: 70,
  URBAN_FINE: 150000,
  APP_COMMISSION_RATE: 0.2,
};

export const DRINK_CATEGORIES = [
  { id: 'milktea', label: '🧋 Trà Sữa' },
  { id: 'matcha_coffee', label: '🍵 Matcha/CF' },
  { id: 'fruit_tea', label: '🍑 Trái Cây' },
];

export const FLAVORS = {
  classic: {
    defaultPrice: 30000,
    id: 'classic',
    category: 'milktea',
    name: 'Trà Sữa Truyền Thống',
    short: 'Truyền Thống',
    color: '#d4a373',
    darkColor: '#bc8a5f',
    bonusTip: 0,
    unlockDay: 1,
    unlockPrice: 0,
    unlockedByDefault: true,
    allowedGroups: ['pearl', 'jelly', 'pudding', 'cream', 'taro'],
  },
  thai_green: {
    defaultPrice: 32000,
    id: 'thai_green',
    category: 'milktea',
    name: 'Trà Sữa Thái Xanh',
    short: 'Thái Xanh',
    color: '#52b788',
    darkColor: '#40916c',
    bonusTip: 4000,
    unlockDay: 2,
    unlockPrice: 150000,
    unlockedByDefault: false,
    allowedGroups: ['pearl', 'jelly', 'pudding', 'cream'],
  },
  brown_sugar: {
    defaultPrice: 35000,
    id: 'brown_sugar',
    category: 'milktea',
    name: 'Sữa Tươi Đường Đen',
    short: 'Đường Đen',
    color: '#f8edeb',
    darkColor: '#7f4f24',
    bonusTip: 7000,
    unlockDay: 3,
    unlockPrice: 200000,
    unlockedByDefault: false,
    allowedGroups: ['pearl', 'pudding', 'cream', 'taro'],
  },
  oolong_roasted: {
    defaultPrice: 35000,
    id: 'oolong_roasted',
    category: 'milktea',
    name: 'Trà Sữa Ô Long Nướng',
    short: 'Ô Long Nướng',
    color: '#b07d62',
    darkColor: '#8a5a44',
    bonusTip: 8000,
    unlockDay: 5,
    unlockPrice: 240000,
    unlockedByDefault: false,
    allowedGroups: ['pearl', 'jelly', 'pudding', 'cream', 'taro'],
  },
  matcha_latte: {
    defaultPrice: 38000,
    id: 'matcha_latte',
    category: 'matcha_coffee',
    name: 'Matcha Latte',
    short: 'Matcha Latte',
    color: '#65a30d',
    layerBottomColor: '#fefce8',
    darkColor: '#4d7c0f',
    bonusTip: 10000,
    unlockDay: 3,
    unlockPrice: 220000,
    unlockedByDefault: false,
    allowedGroups: ['pearl', 'pudding', 'cream', 'fruit'],
  },
  salt_coffee: {
    defaultPrice: 32000,
    id: 'salt_coffee',
    category: 'matcha_coffee',
    name: 'Cà Phê Muối',
    short: 'Cà Phê Muối',
    color: '#78350f',
    layerBottomColor: '#d6a479',
    darkColor: '#451a03',
    bonusTip: 7000,
    unlockDay: 2,
    unlockPrice: 160000,
    unlockedByDefault: false,
    allowedGroups: ['cream', 'pudding', 'pearl'],
  },
  milo_dam: {
    defaultPrice: 30000,
    id: 'milo_dam',
    category: 'matcha_coffee',
    name: 'Milo Dầm',
    short: 'Milo Dầm',
    color: '#5c3a21',
    darkColor: '#3b2313',
    bonusTip: 5000,
    unlockDay: 4,
    unlockPrice: 180000,
    unlockedByDefault: false,
    allowedGroups: ['pearl', 'pudding', 'cream', 'fruit'],
  },
  peach_tea: {
    defaultPrice: 34000,
    id: 'peach_tea',
    category: 'fruit_tea',
    name: 'Trà Đào Cam Sả',
    short: 'Trà Đào',
    color: '#f59e0b',
    darkColor: '#d97706',
    bonusTip: 6000,
    unlockDay: 4,
    unlockPrice: 190000,
    unlockedByDefault: false,
    allowedGroups: ['jelly', 'fruit', 'pearl'],
  },
  soursop_tea: {
    defaultPrice: 38000,
    id: 'soursop_tea',
    category: 'fruit_tea',
    name: 'Trà Mãng Cầu Hot Trend',
    short: 'Trà Mãng Cầu',
    color: '#eab308',
    darkColor: '#ca8a04',
    bonusTip: 12000,
    unlockDay: 6,
    unlockPrice: 260000,
    unlockedByDefault: false,
    allowedGroups: ['jelly', 'fruit', 'pearl'],
  },
};

export const TOPPING_GROUPS = [
  { id: 'pearl', label: 'Trân châu' },
  { id: 'jelly', label: 'Thạch' },
  { id: 'pudding', label: 'Pudding' },
  { id: 'cream', label: 'Kem/PM' },
  { id: 'taro', label: 'Khoai/Hạt' },
  { id: 'fruit', label: 'Trái cây' },
];

export const TOPPINGS = [
  { id: 'pearl', group: 'pearl', name: 'Trân châu đen', short: 'TC Đen', unlockDay: 1, packPrice: 30000, packQty: 10, urgentPrice: 45000, icon: '⚫', unlockedByDefault: true, initialStock: 10 },
  { id: 'white_pearl', group: 'pearl', name: 'Trân châu trắng (3Q)', short: 'TC Trắng', unlockDay: 2, packPrice: 35000, packQty: 10, urgentPrice: 52000, icon: '⚪', unlockedByDefault: false, initialStock: 0 },
  { id: 'golden_pearl', group: 'pearl', name: 'Trân châu hoàng kim', short: 'TC Hoàng Kim', unlockDay: 3, packPrice: 38000, packQty: 10, urgentPrice: 56000, icon: '🟡', unlockedByDefault: false, initialStock: 0 },
  { id: 'brown_sugar_pearl', group: 'pearl', name: 'Trân châu đường đen', short: 'TC Đường Đen', unlockDay: 5, packPrice: 42000, packQty: 10, urgentPrice: 62000, icon: '🟤', unlockedByDefault: false, initialStock: 0 },

  { id: 'coconut_jelly', group: 'jelly', name: 'Thạch dừa', short: 'Thạch dừa', unlockDay: 2, packPrice: 28000, packQty: 10, urgentPrice: 42000, icon: '⬜', unlockedByDefault: false, initialStock: 0 },
  { id: 'grass_jelly', group: 'jelly', name: 'Sương sáo', short: 'Sương sáo', unlockDay: 2, packPrice: 30000, packQty: 10, urgentPrice: 45000, icon: '⬛', unlockedByDefault: false, initialStock: 0 },
  { id: 'water_chestnut', group: 'jelly', name: 'Thạch củ năng', short: 'Củ năng', unlockDay: 4, packPrice: 40000, packQty: 8, urgentPrice: 60000, icon: '🔴', unlockedByDefault: false, initialStock: 0 },
  { id: 'popping_boba', group: 'jelly', name: 'Thạch nổ', short: 'Thạch nổ', unlockDay: 6, packPrice: 46000, packQty: 8, urgentPrice: 68000, icon: '🫧', unlockedByDefault: false, initialStock: 0 },

  { id: 'pudding', group: 'pudding', name: 'Pudding trứng', short: 'Pudding', unlockDay: 1, packPrice: 38000, packQty: 8, urgentPrice: 58000, icon: '🍮', unlockedByDefault: true, initialStock: 6 },
  { id: 'flan', group: 'pudding', name: 'Bánh flan', short: 'Bánh flan', unlockDay: 3, packPrice: 52000, packQty: 6, urgentPrice: 78000, icon: '🍰', unlockedByDefault: false, initialStock: 0 },
  { id: 'tofu_pudding', group: 'pudding', name: 'Tàu hũ non', short: 'Tàu hũ', unlockDay: 7, packPrice: 45000, packQty: 8, urgentPrice: 68000, icon: '🥣', unlockedByDefault: false, initialStock: 0 },

  { id: 'cheese_jelly', group: 'cream', name: 'Thạch phô mai viên', short: 'Phô mai viên', unlockDay: 3, packPrice: 44000, packQty: 8, urgentPrice: 66000, icon: '🧀', unlockedByDefault: false, initialStock: 0 },
  { id: 'cream_cheese', group: 'cream', name: 'Kem cheese', short: 'Kem cheese', unlockDay: 4, packPrice: 50000, packQty: 6, urgentPrice: 75000, icon: '☁️', unlockedByDefault: false, initialStock: 0 },
  { id: 'brulee', group: 'cream', name: 'Kem trứng nướng', short: 'Kem trứng', unlockDay: 5, packPrice: 58000, packQty: 6, urgentPrice: 85000, icon: '🔥', unlockedByDefault: false, initialStock: 0 },

  { id: 'taro_ball', group: 'taro', name: 'Khoai dẻo', short: 'Khoai dẻo', unlockDay: 5, packPrice: 45000, packQty: 8, urgentPrice: 68000, icon: '🍠', unlockedByDefault: false, initialStock: 0 },
  { id: 'red_bean', group: 'taro', name: 'Đậu đỏ', short: 'Đậu đỏ', unlockDay: 6, packPrice: 36000, packQty: 10, urgentPrice: 54000, icon: '🫘', unlockedByDefault: false, initialStock: 0 },
  { id: 'chia_seed', group: 'taro', name: 'Hạt chia', short: 'Hạt chia', unlockDay: 7, packPrice: 32000, packQty: 10, urgentPrice: 48000, icon: '🌱', unlockedByDefault: false, initialStock: 0 },

  { id: 'aloe', group: 'fruit', name: 'Nha đam', short: 'Nha đam', unlockDay: 3, packPrice: 32000, packQty: 10, urgentPrice: 48000, icon: '🥒', unlockedByDefault: false, initialStock: 0 },
  { id: 'peach', group: 'fruit', name: 'Đào miếng', short: 'Đào miếng', unlockDay: 4, packPrice: 55000, packQty: 6, urgentPrice: 82000, icon: '🍑', unlockedByDefault: false, initialStock: 0 },
  { id: 'oreo', group: 'fruit', name: 'Oreo vụn', short: 'Oreo vụn', unlockDay: 5, packPrice: 42000, packQty: 8, urgentPrice: 64000, icon: '🍪', unlockedByDefault: false, initialStock: 0 },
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
    desc: 'Tốc độ rót êm hơn, dễ căn trúng vạch chuẩn 70% hơn.',
    price: 200000,
    type: 'permanent',
  },
];

export const CUSTOMER_ARCHETYPES = [
  {
    id: 'student',
    name: 'Bé Bi (Học sinh)',
    shirt: '#3b82f6',
    hair: '#1e293b',
    skin: '#fde2c4',
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_SEC,
    isReviewer: false,
    quotes: ['Cô ơi cho con 1 ly uống tan trường nha!', 'Làm đúng món giúp con nha cô!'],
  },
  {
    id: 'office',
    name: 'Chị Lan (Văn phòng)',
    shirt: '#ec4899',
    hair: '#451a03',
    skin: '#fce1c6',
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_SEC,
    isReviewer: false,
    quotes: ['Cho chị 1 ly tỉnh táo chạy deadline với em!', 'Ủng hộ quán mình nha em ơi!'],
  },
  {
    id: 'shipper',
    name: 'Anh Hùng (Đơn App)',
    shirt: '#16a34a',
    hair: '#0f172a',
    skin: '#e9c39b',
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_SEC,
    isReviewer: false,
    isAppOrder: true,
    quotes: ['Ting ting! Có đơn App giao gấp nè chủ quán!', 'Làm nhanh đúng món giúp anh nha!'],
  },
  {
    id: 'tiktoker',
    name: 'Vy Review (TikToker)',
    shirt: '#a855f7',
    hair: '#9d174d',
    skin: '#fff0db',
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_SEC,
    isReviewer: true,
    quotes: ['Hello mấy bà! Nay tui review quán này nha!', 'Làm chuẩn tui chấm 5 sao lên xu hướng liền!'],
  },
  {
    id: 'shady',
    name: 'Thanh niên vội vã',
    shirt: '#334155',
    hair: '#18181b',
    skin: '#f3cfb3',
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_SEC,
    isReviewer: false,
    highTransferRisk: true,
    quotes: ['Làm lẹ giùm anh, anh chuyển khoản trước rồi nè!', 'Mạng hơi lag, đưa ly trước đi tiền qua liền á!'],
  },
];

export const SCOLD_QUOTES = [
  'Trời đất ơi pha cái kiểu gì vậy?! Sai tùm lum rồi, KHÔNG TRẢ TIỀN ĐÂU!',
  'Đặt một đằng làm một nẻo, bán buôn kiểu này dẹp tiệm đi! Tôi không trả tiền!',
  'Làm ăn cẩu thả quá trời! Mang về mà uống đi, cho 1 sao cảnh cáo!',
  'Sai món tùm lum thế này ai mà trả tiền cho nổi!',
];

export const PRAISE_QUOTES = [
  'Ngon xuất sắc luôn chủ quán ơi! Đúng chuẩn 5 sao!',
  'Pha vừa miệng, topping ngập tràn, mai ghé ủng hộ tiếp nha!',
  'Quán nhỏ mà chất lượng không thua tiệm lớn, 10 điểm!',
];

export const EXPENSIVE_QUOTES = [
  'Trời ơi mắc dữ vậy! Thôi uống nước lọc!',
  'Gì mà giá chát dữ vậy, chê nha!',
  'Giá này vô quán máy lạnh ngồi sướng hơn!',
];

export const RANDOM_EOD_EVENTS = [
  {
    id: 'scam_call',
    title: 'Bị lừa cuộc gọi "Shipper giao hàng"!',
    desc: 'Lúc dọn quán mệt quá, bạn lỡ chuyển khoản nhầm cho kẻ giả danh shipper thu hộ đơn hàng ảo.',
    moneyDelta: -100000,
    type: 'scam',
  },
  {
    id: 'heavy_rain',
    title: 'Mưa giông cuối chiều ướt hàng!',
    desc: 'Cơn mưa bất chợt làm ướt một ít ly giấy và ống hút, phải mua bổ sung.',
    moneyDelta: -50000,
    type: 'penalty',
  },
  {
    id: 'urban_patrol_eod',
    title: 'Đội kiểm tra nhắc nhở vỉa hè!',
    desc: 'Kê bàn hơi lấn vỉa hè nên bị phạt hành chính và tạm giữ bảng hiệu.',
    moneyDelta: -120000,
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

export function formatTimeMMSS(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getPriceEvaluation(price) {
  if (price < 30000) return { tier: 'cheap', spawnMs: 2800, walkAwayChance: 0.03 };
  if (price < 50000) return { tier: 'medium', spawnMs: 4200, walkAwayChance: 0.14 };
  return { tier: 'expensive', spawnMs: 6400, walkAwayChance: 0.65 };
}

export function createInitialGameState() {
  const initialStock = {};
  const unlockedToppings = {};
  const toppingPrices = {};
  TOPPINGS.forEach((t) => {
    initialStock[t.id] = t.initialStock;
    unlockedToppings[t.id] = t.unlockedByDefault;
    // Giá bán mặc định gợi ý theo giá nhập/phần
    const unitCost = Math.round(t.packPrice / t.packQty / 1000) * 1000;
    toppingPrices[t.id] = Math.max(5000, unitCost + 3000);
  });

  const unlockedFlavors = {};
  const tankLevels = {};
  const flavorPrices = {};
  Object.values(FLAVORS).forEach((f) => {
    unlockedFlavors[f.id] = Boolean(f.unlockedByDefault);
    tankLevels[f.id] = GAME_CONSTANTS.TANK_MAX_USES;
    flavorPrices[f.id] = f.defaultPrice || 32000;
  });

  return {
    shopName: '',
    day: 1,
    money: GAME_CONSTANTS.INITIAL_MONEY,
    flavorPrices,
    toppingPrices,
    hasSign: true,
    milestoneReached: false,
    trendingBuff: 0,
    ratingSum: 24,
    ratingCount: 5,
    recentReviews: [
      { customer: 'Khách quen', stars: 5, text: 'Quán mới mở dễ thương, trà sữa thơm!' },
    ],
    stock: initialStock,
    unlockedToppings,
    unlockedFlavors,
    tankLevels,
    upgrades: {
      transfer_speaker: false,
      smooth_tap: false,
    },
  };
}
