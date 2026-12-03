export const SAVE_KEY = 'chibi_milktea_shop_v6';
export const SESSION_USER_KEY = 'chibi_milktea_user_v6';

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
  MIN_RESERVE_MONEY: 100000,
  MILESTONE_MONEY: 2000000,
  SHIFT_DURATION_SEC: 300,
  CUSTOMER_PATIENCE_MIN: 25,
  CUSTOMER_PATIENCE_MAX: 30,
  EXTRA_CUP_PATIENCE_SEC: 15,
  QUEUE_STEP_PATIENCE_SEC: 15,
  MAX_QUEUE_SIZE: 5,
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
  SHAKE_DURATION_SEC: 3,
};

export const DRINK_CATEGORIES = [
  { id: 'milktea', label: '🧋 Trà Sữa' },
  { id: 'matcha_coffee', label: '🍵 Matcha/CF' },
  { id: 'fruit_tea', label: '🍑 Trái Cây' },
];

export const FLAVORS = {
  classic: {
    defaultPrice: 30000,
    marketPrice: 30000,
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
    marketPrice: 32000,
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
    defaultPrice: 38000,
    marketPrice: 40000,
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
    defaultPrice: 38000,
    marketPrice: 40000,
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
    defaultPrice: 46000,
    marketPrice: 50000,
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
    marketPrice: 33000,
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
    marketPrice: 30000,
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
    defaultPrice: 36000,
    marketPrice: 39000,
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
    defaultPrice: 48000,
    marketPrice: 52000,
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
  { id: 'pearl', group: 'pearl', name: 'Trân châu đen', short: 'TC Đen', marketPrice: 6000, unlockDay: 1, packPrice: 30000, packQty: 10, urgentPrice: 45000, icon: '⚫', unlockedByDefault: true, initialStock: 10 },
  { id: 'white_pearl', group: 'pearl', name: 'Trân châu trắng (3Q)', short: 'TC Trắng', marketPrice: 7000, unlockDay: 2, packPrice: 35000, packQty: 10, urgentPrice: 52000, icon: '⚪', unlockedByDefault: false, initialStock: 0 },
  { id: 'golden_pearl', group: 'pearl', name: 'Trân châu hoàng kim', short: 'TC Hoàng Kim', marketPrice: 7500, unlockDay: 3, packPrice: 38000, packQty: 10, urgentPrice: 56000, icon: '🟡', unlockedByDefault: false, initialStock: 0 },
  { id: 'brown_sugar_pearl', group: 'pearl', name: 'Trân châu đường đen', short: 'TC Đường Đen', marketPrice: 8000, unlockDay: 5, packPrice: 42000, packQty: 10, urgentPrice: 62000, icon: '🟤', unlockedByDefault: false, initialStock: 0 },

  { id: 'coconut_jelly', group: 'jelly', name: 'Thạch dừa', short: 'Thạch dừa', marketPrice: 6000, unlockDay: 2, packPrice: 28000, packQty: 10, urgentPrice: 42000, icon: '⬜', unlockedByDefault: false, initialStock: 0 },
  { id: 'grass_jelly', group: 'jelly', name: 'Sương sáo', short: 'Sương sáo', marketPrice: 6000, unlockDay: 2, packPrice: 30000, packQty: 10, urgentPrice: 45000, icon: '⬛', unlockedByDefault: false, initialStock: 0 },
  { id: 'water_chestnut', group: 'jelly', name: 'Thạch củ năng', short: 'Củ năng', marketPrice: 8500, unlockDay: 4, packPrice: 40000, packQty: 8, urgentPrice: 60000, icon: '🔴', unlockedByDefault: false, initialStock: 0 },
  { id: 'popping_boba', group: 'jelly', name: 'Thạch nổ', short: 'Thạch nổ', marketPrice: 9500, unlockDay: 6, packPrice: 46000, packQty: 8, urgentPrice: 68000, icon: '🫧', unlockedByDefault: false, initialStock: 0 },

  { id: 'pudding', group: 'pudding', name: 'Pudding trứng', short: 'Pudding', marketPrice: 8000, unlockDay: 1, packPrice: 38000, packQty: 8, urgentPrice: 58000, icon: '🍮', unlockedByDefault: true, initialStock: 6 },
  { id: 'flan', group: 'pudding', name: 'Bánh flan', short: 'Bánh flan', marketPrice: 12000, unlockDay: 3, packPrice: 52000, packQty: 6, urgentPrice: 78000, icon: '🍰', unlockedByDefault: false, initialStock: 0 },
  { id: 'tofu_pudding', group: 'pudding', name: 'Tàu hũ non', short: 'Tàu hũ', marketPrice: 9500, unlockDay: 7, packPrice: 45000, packQty: 8, urgentPrice: 68000, icon: '🥣', unlockedByDefault: false, initialStock: 0 },

  { id: 'cheese_jelly', group: 'cream', name: 'Thạch phô mai viên', short: 'Phô mai viên', marketPrice: 9500, unlockDay: 3, packPrice: 44000, packQty: 8, urgentPrice: 66000, icon: '🧀', unlockedByDefault: false, initialStock: 0 },
  { id: 'cream_cheese', group: 'cream', name: 'Kem cheese', short: 'Kem cheese', marketPrice: 12000, unlockDay: 4, packPrice: 50000, packQty: 6, urgentPrice: 75000, icon: '☁️', unlockedByDefault: false, initialStock: 0 },
  { id: 'brulee', group: 'cream', name: 'Kem trứng nướng', short: 'Kem trứng', marketPrice: 14000, unlockDay: 5, packPrice: 58000, packQty: 6, urgentPrice: 85000, icon: '🔥', unlockedByDefault: false, initialStock: 0 },

  { id: 'taro_ball', group: 'taro', name: 'Khoai dẻo', short: 'Khoai dẻo', marketPrice: 9500, unlockDay: 5, packPrice: 45000, packQty: 8, urgentPrice: 68000, icon: '🍠', unlockedByDefault: false, initialStock: 0 },
  { id: 'red_bean', group: 'taro', name: 'Đậu đỏ', short: 'Đậu đỏ', marketPrice: 7000, unlockDay: 6, packPrice: 36000, packQty: 10, urgentPrice: 54000, icon: '🫘', unlockedByDefault: false, initialStock: 0 },
  { id: 'chia_seed', group: 'taro', name: 'Hạt chia', short: 'Hạt chia', marketPrice: 6500, unlockDay: 7, packPrice: 32000, packQty: 10, urgentPrice: 48000, icon: '🌱', unlockedByDefault: false, initialStock: 0 },

  { id: 'aloe', group: 'fruit', name: 'Nha đam', short: 'Nha đam', marketPrice: 6500, unlockDay: 3, packPrice: 32000, packQty: 10, urgentPrice: 48000, icon: '🥒', unlockedByDefault: false, initialStock: 0 },
  { id: 'peach', group: 'fruit', name: 'Đào miếng', short: 'Đào miếng', marketPrice: 12500, unlockDay: 4, packPrice: 55000, packQty: 6, urgentPrice: 82000, icon: '🍑', unlockedByDefault: false, initialStock: 0 },
  { id: 'oreo', group: 'fruit', name: 'Oreo vụn', short: 'Oreo vụn', marketPrice: 9000, unlockDay: 5, packPrice: 42000, packQty: 8, urgentPrice: 64000, icon: '🍪', unlockedByDefault: false, initialStock: 0 },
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
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_MAX,
    isReviewer: false,
    quotes: [
      'Cô ơi cho con 1 ly uống tan trường nha!',
      'Hôm nay kiểm tra 10 điểm, tự thưởng ly trà sữa!',
      'Cho con nhiều topping xíu nha chủ quán dễ thương!',
      'Nắng quá trời, làm giùm con ly mát lạnh với!',
      'Mấy bạn cùng lớp khen quán mình ngon nên con ghé thử nè!',
      'Làm nhanh giúp con kẻo trễ chuyến xe buýt cuối nha!',
      'Cho con 1 ly nạp năng lượng học thêm buổi tối ạ!',
    ],
  },
  {
    id: 'office',
    name: 'Chị Lan (Văn phòng)',
    shirt: '#ec4899',
    hair: '#451a03',
    skin: '#fce1c6',
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_MAX,
    isReviewer: false,
    quotes: [
      'Cho chị 1 ly tỉnh táo chạy deadline với em!',
      'Chiều nay buồn ngủ quá, cứu chị một ly đi chủ quán!',
      'Sếp vừa duyệt lương nên chị tự thưởng ly ngon nè!',
      'Ủng hộ quán mình nha, làm đậm vị giúp chị với!',
      'Hôm nay họp căng thẳng quá, phải làm ly ngọt mới dịu lại được.',
      'Chị mua uống trước, ngon thì mai rủ cả phòng đặt chung nha!',
      'Pha chuẩn gu giúp chị nhé, chị ghiền quán em lắm đó!',
    ],
  },
  {
    id: 'shipper',
    name: 'Anh Hùng (Đơn App)',
    shirt: '#16a34a',
    hair: '#0f172a',
    skin: '#e9c39b',
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_MAX,
    isReviewer: false,
    isAppOrder: true,
    quotes: [
      'Ting ting! Có đơn App giao gấp nè chủ quán!',
      'Khách đặt trên app dặn làm đúng món, đừng sai kẻo anh bị 1 sao nha!',
      'Nắng bể đầu luôn, làm nhanh giúp anh còn đi đơn tiếp!',
      'Đơn này khách quen đặt lại nè, pha chuẩn giúp anh nha!',
      'Quán mình nay nổ đơn App liên tục luôn ha!',
      'Làm lẹ tay giùm anh, khách đang hối quá trời rồi!',
    ],
  },
  {
    id: 'tiktoker',
    name: 'Vy Review (TikToker)',
    shirt: '#a855f7',
    hair: '#9d174d',
    skin: '#fff0db',
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_MAX,
    isReviewer: true,
    quotes: [
      'Hello mấy bà! Nay tui đi test thử quán trà sữa vỉa hè này nha!',
      'Nghe đồn quán này pha đỉnh lắm, để tui kiểm chứng trực tiếp luôn!',
      'Làm chuẩn chỉnh tui quay clip cho lên xu hướng 1 triệu view liền!',
      'Đang livestream nè chủ quán ơi, pha đẹp đẹp lên hình cho xinh nha!',
      'Khán giả comment kêu tui thử món này, làm xuất sắc giùm tui nhé!',
      'Tui chấm gắt lắm đó nha, ngon là 5 sao còn dở là tui nói thẳng à!',
    ],
  },
  {
    id: 'shady',
    name: 'Thanh niên vội vã',
    shirt: '#334155',
    hair: '#18181b',
    skin: '#f3cfb3',
    patience: GAME_CONSTANTS.CUSTOMER_PATIENCE_MAX,
    isReviewer: false,
    highTransferRisk: true,
    quotes: [
      'Làm lẹ giùm anh, anh chuyển khoản trước rồi nè!',
      'Mạng 4G hơi lag, đưa ly trước đi lát tiền qua liền á!',
      'Anh đang bận nghe điện thoại, làm nhanh giúp anh 1 ly mang đi!',
      'Cho 1 ly y như order, anh vội đón bạn gái lắm rồi!',
      'Pha gấp giùm cái, đứng ngoài nắng nóng muốn xỉu!',
      'Đừng quên topping của anh nha, vội nhưng vẫn soi kỹ đó!',
    ],
  },
];

export const SCOLD_QUOTES = [
  'Trời đất ơi pha cái kiểu gì vậy?! Sai tùm lum rồi, KHÔNG TRẢ TIỀN ĐÂU!',
  'Đặt một đằng làm một nẻo, bán buôn kiểu này dẹp tiệm đi! Tôi không trả tiền!',
  'Làm ăn cẩu thả quá trời! Mang về mà uống đi, cho 1 sao cảnh cáo!',
  'Sai món tùm lum thế này ai mà trả tiền cho nổi!',
  'Ủa chủ quán có đọc order không vậy?! Ly này bỏ đi, tôi không trả tiền đâu!',
  'Pha kiểu gì mà lệch hết trơn vậy trời, quá thất vọng, 1 sao không nói nhiều!',
  'Tốn thời gian đứng chờ mà giao sai món, bye luôn khỏi ghé lại!',
  'Trời ơi tin được không, order rõ ràng thế mà làm sai bét nhè!',
];

export const PRAISE_QUOTES = [
  'Ngon xuất sắc luôn chủ quán ơi! Đúng chuẩn 5 sao!',
  'Pha vừa miệng, topping ngập tràn, mai ghé ủng hộ tiếp nha!',
  'Quán nhỏ mà chất lượng không thua tiệm lớn, 10 điểm!',
  'Uống một ngụm là tỉnh cả người, đúng gu tôi luôn!',
  'Thơm béo vừa phải, topping giòn sần sật, đỉnh của chóp!',
  'Chủ quán pha mát tay quá trời, sẽ giới thiệu cho bạn bè tới mua!',
  'Ly này xứng đáng 100 điểm không có nhưng!',
  'Chuẩn vị, giá ổn, phục vụ nhanh gọn — cho hẳn 5 sao!',
];

export const GOOD_4STAR_QUOTES = [
  'Ngon, chỉ hơi lệch mực nước xíu, cho 4 sao nha!',
  'Vị ổn áp lắm, lần sau rót chuẩn vạch hơn là 5 sao liền!',
  'Uống cũng cuốn đó chủ quán, trừ nhẹ 1 sao vì mực trà hơi lệch.',
  'Đúng món đúng topping rồi, chỉ hơi ít/nhiều nước xíu thôi!',
];

export const TIMEOUT_QUOTES = [
  'Chờ lâu quá chưa có nước, bỏ về luôn!',
  'Đứng mỏi cả chân mà chưa thấy ly đâu, 1 sao!',
  'Quán làm chậm quá trời, trễ giờ của tôi rồi!',
  'Thôi khỏi uống nữa, chờ lâu phát bực!',
];

export const EXPENSIVE_QUOTES = [
  'Trời ơi mắc dữ vậy! Thôi uống nước lọc!',
  'Gì mà giá chát dữ vậy, chê nha!',
  'Giá này vô quán máy lạnh ngồi sướng hơn!',
  'Đắt xắt ra miếng luôn, sinh viên nghèo sao dám mua!',
  'Nhìn cái bảng giá xong hết khát nước luôn á trời!',
  'Quán vỉa hè mà bán giá trung tâm thương mại hả chủ quán?!',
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

export function evaluatePriceRatio(ratio) {
  if (ratio <= 0.9) return { tier: 'cheap', spawnMs: 2300, walkAwayChance: 0.02 };
  if (ratio <= 1.15) return { tier: 'fair', spawnMs: 3600, walkAwayChance: 0.09 };
  if (ratio <= 1.35) {
    const step = (ratio - 1.15) / 0.2;
    return {
      tier: 'high',
      spawnMs: Math.round(5200 + step * 2500),
      walkAwayChance: 0.25 + step * 0.35,
    };
  }
  const over = Math.min(1, (ratio - 1.35) / 0.55);
  return {
    tier: 'skyhigh',
    spawnMs: Math.round(8500 + over * 6500),
    walkAwayChance: Math.min(0.98, 0.65 + over * 0.33),
  };
}

export const FISHING_RODS = [
  {
    id: 'bamboo',
    name: 'Cần Tre Vỉa Hè',
    icon: '🎋',
    price: 0,
    repairCost: 25000,
    maxDurability: 15,
    rareBonus: 0,
    bossBonus: 0,
    biteWindowMs: 1700,
    reelPower: 12,
    desc: 'Cần cơ bản miễn phí, dễ câu cá nhỏ.',
  },
  {
    id: 'carbon',
    name: 'Cần Carbon Xịn',
    icon: '🎣',
    price: 350000,
    repairCost: 60000,
    maxDurability: 28,
    rareBonus: 0.15,
    bossBonus: 0.05,
    biteWindowMs: 2000,
    reelPower: 16,
    desc: 'Bền hơn, tăng tỉ lệ gặp cá Hiếm & bóng to.',
  },
  {
    id: 'golden',
    name: 'Cần Vàng Chibi',
    icon: '✨',
    price: 950000,
    repairCost: 120000,
    maxDurability: 45,
    rareBonus: 0.28,
    bossBonus: 0.14,
    biteWindowMs: 2300,
    reelPower: 21,
    desc: 'Cần cao cấp săn cá Boss & Vương miện cực đã.',
  },
];

export const FISHING_BAITS = [
  {
    id: 'normal',
    name: 'Mồi Thường',
    icon: '🪱',
    packPrice: 30000,
    packQty: 5,
    rareBonus: 0,
    bossBonus: 0,
    speedFactor: 1.0,
    desc: 'Rẻ, câu được mọi loại cá cơ bản.',
  },
  {
    id: 'good',
    name: 'Mồi Xịn',
    icon: '🦐',
    packPrice: 85000,
    packQty: 5,
    rareBonus: 0.14,
    bossBonus: 0.04,
    speedFactor: 0.8,
    desc: 'Cá cắn nhanh hơn, tăng tỉ lệ cá Hiếm.',
  },
  {
    id: 'super',
    name: 'Mồi Siêu Cấp',
    icon: '🌟',
    packPrice: 190000,
    packQty: 5,
    rareBonus: 0.25,
    bossBonus: 0.15,
    speedFactor: 0.65,
    desc: 'Dụ bóng cá to & cá Boss cực mạnh!',
  },
];

export const FISH_SPECIES = [
  // --- NƯỚC NGỌT (Hồ / Sông) ---
  { id: 'crucian', name: 'Cá Diếc', habitat: 'freshwater', icon: '🐟', shadow: 'small', rarity: 'Thường', color: '#94a3b8', basePrice: 18000, minWeight: 0.2, maxWeight: 0.8, difficulty: 1 },
  { id: 'tilapia', name: 'Cá Rô Phi', habitat: 'freshwater', icon: '🐠', shadow: 'small', rarity: 'Thường', color: '#94a3b8', basePrice: 24000, minWeight: 0.4, maxWeight: 1.4, difficulty: 1 },
  { id: 'shrimp_king', name: 'Tôm Càng Xanh', habitat: 'freshwater', icon: '🦐', shadow: 'small', rarity: 'Thường', color: '#94a3b8', basePrice: 34000, minWeight: 0.2, maxWeight: 0.7, difficulty: 1 },
  { id: 'catfish', name: 'Cá Trê Vàng', habitat: 'freshwater', icon: '🐟', shadow: 'medium', rarity: 'Hiếm', color: '#38bdf8', basePrice: 58000, minWeight: 1.5, maxWeight: 4.5, difficulty: 2 },
  { id: 'carp', name: 'Cá Chép Vàng', habitat: 'freshwater', icon: '🎏', shadow: 'medium', rarity: 'Hiếm', color: '#38bdf8', basePrice: 72000, minWeight: 1.2, maxWeight: 3.8, difficulty: 2 },
  { id: 'arowana', name: 'Cá Rồng Kim Long', habitat: 'freshwater', icon: '🐉', shadow: 'large', rarity: 'Cực hiếm', color: '#a855f7', basePrice: 210000, minWeight: 3.5, maxWeight: 9.0, difficulty: 3 },
  { id: 'crocodile', name: 'Cá Sấu Đầm Lầy', habitat: 'freshwater', icon: '🐊', shadow: 'boss', rarity: 'Boss', color: '#f59e0b', basePrice: 540000, minWeight: 45.0, maxWeight: 140.0, difficulty: 4 },

  // --- NƯỚC MẶN (Biển / Cảng) ---
  { id: 'clownfish', name: 'Cá Hề San Hô', habitat: 'saltwater', icon: '🐠', shadow: 'small', rarity: 'Thường', color: '#94a3b8', basePrice: 26000, minWeight: 0.1, maxWeight: 0.5, difficulty: 1 },
  { id: 'mackerel', name: 'Cá Thu Biển', habitat: 'saltwater', icon: '🐟', shadow: 'medium', rarity: 'Hiếm', color: '#38bdf8', basePrice: 68000, minWeight: 1.5, maxWeight: 5.0, difficulty: 2 },
  { id: 'squid', name: 'Mực Ống Biển', habitat: 'saltwater', icon: '🦑', shadow: 'medium', rarity: 'Hiếm', color: '#38bdf8', basePrice: 85000, minWeight: 0.8, maxWeight: 2.6, difficulty: 2 },
  { id: 'puffer', name: 'Cá Nóc Gai Biển', habitat: 'saltwater', icon: '🐡', shadow: 'medium', rarity: 'Hiếm', color: '#38bdf8', basePrice: 98000, minWeight: 0.9, maxWeight: 3.0, difficulty: 2 },
  { id: 'tuna', name: 'Cá Ngừ Đại Dương', habitat: 'saltwater', icon: '🐟', shadow: 'large', rarity: 'Cực hiếm', color: '#a855f7', basePrice: 195000, minWeight: 8.0, maxWeight: 28.0, difficulty: 3 },
  { id: 'lobster', name: 'Tôm Hùm Alaska', habitat: 'saltwater', icon: '🦞', shadow: 'large', rarity: 'Cực hiếm', color: '#a855f7', basePrice: 245000, minWeight: 2.0, maxWeight: 7.0, difficulty: 3 },
  { id: 'ray', name: 'Cá Đuối Ó Sao', habitat: 'saltwater', icon: '🛸', shadow: 'large', rarity: 'Cực hiếm', color: '#a855f7', basePrice: 265000, minWeight: 12.0, maxWeight: 35.0, difficulty: 3 },
  { id: 'shark', name: 'Cá Mập Trắng Mini', habitat: 'saltwater', icon: '🦈', shadow: 'boss', rarity: 'Boss', color: '#f59e0b', basePrice: 490000, minWeight: 35.0, maxWeight: 95.0, difficulty: 4 },
  { id: 'whale', name: 'Cá Voi Xanh Chibi', habitat: 'saltwater', icon: '🐳', shadow: 'boss', rarity: 'Boss', color: '#f59e0b', basePrice: 720000, minWeight: 80.0, maxWeight: 190.0, difficulty: 4 },
];

export const FISHING_UMBRELLAS = [
  {
    id: 'none',
    name: 'Không dùng dù',
    icon: '🚫',
    price: 0,
    drainReduction: 0,
    elegance: 0,
    desc: 'Ngồi câu trực tiếp dưới trời nắng/mưa.',
  },
  {
    id: 'basic',
    name: 'Dù Vỉa Hè Sọc Đỏ',
    icon: '⛱️',
    price: 150000,
    drainReduction: 0.4,
    elegance: 0,
    desc: 'Giảm 40% tốc độ kiệt sức khi trời Nắng gắt hoặc Mưa rào.',
  },
  {
    id: 'uv_pro',
    name: 'Dù Chống UV Cao Cấp',
    icon: '🏖️',
    price: 380000,
    drainReduction: 0.65,
    elegance: 5,
    desc: 'Giảm 65% tốc độ kiệt sức khi Nắng/Mưa & cộng +5 điểm Thanh lịch!',
  },
];

export const FISHING_SNACKS = [
  { id: 'water', name: 'Nước suối lạnh', icon: '💧', price: 10000, restore: 6, soundText: 'Ực ực... Mát quá!', desc: 'Rẻ, chống khát tạm thời (+6% thể lực).' },
  { id: 'lemon_tea', name: 'Trà chanh giã tay', icon: '🍋', price: 25000, restore: 10, sunnyRestore: 12, soundText: 'Chua ngọt sảng khoái!', desc: '+10% thể lực (+12% khi trời Nắng gắt).' },
  { id: 'rice_paper', name: 'Bánh tráng trộn', icon: '🌯', price: 25000, restore: 10, soundText: 'Măm măm... Cuốn thật!', desc: 'Món quốc dân nhâm nhi bờ hồ (+10% thể lực).' },
  { id: 'sausage', name: 'Lạp xưởng nướng đá', icon: '🌭', price: 30000, restore: 12, soundText: 'Thơm lừng luôn!', desc: 'Hot trend thơm lừng (+12% thể lực).' },
  { id: 'milktea_full', name: 'Trà sữa Full Topping', icon: '🧋', price: 35000, restore: 13, soundText: 'Đậm vị chủ quán!', desc: 'Uống vào tỉnh táo (+13% thể lực).' },
  { id: 'fishball', name: 'Cá viên chiên mắm tỏi', icon: '🍢', price: 35000, restore: 13, soundText: 'Ngon nhức nách!', desc: 'Ăn vặt ngồi chill (+13% thể lực).' },
  { id: 'fried_chicken', name: 'Gà rán giòn rụm', icon: '🍗', price: 45000, restore: 16, soundText: 'Giòn rụm no bụng!', desc: 'No bụng hồi sức tốt (+16% thể lực).' },
  { id: 'spicy_noodle', name: 'Mì cay cấp độ 7', icon: '🍜', price: 55000, restore: 18, rainyRestore: 20, sunnyRestore: 12, soundText: 'Xuýt xoa... Đã quá!', desc: '+18% (+20% trời Mưa, +12% trời Nắng).' },
];

export const FISHING_STAMINA = {
  MAX: 100,
  MIN_FORCE_HOME: 20,
  MAX_SNACKS_PER_SESSION: 3,
  BASE_DRAIN_PER_SEC: {
    cool: 0.27,
    sunny: 0.55,
    rainy: 0.40,
  },
};

export function createInitialFishingState() {
  return {
    ownedRods: {
      bamboo: { durability: 15, maxDurability: 15 },
    },
    equippedRod: 'bamboo',
    baits: {
      normal: 5,
      good: 0,
      super: 0,
    },
    equippedBait: 'normal',
    zone: 'freshwater', // 'freshwater' | 'saltwater'
    ownedUmbrellas: {
      none: true,
    },
    equippedUmbrella: 'none',
    snacks: {
      water: 1,
    },
    bucket: [],
    encyclopedia: {},
  };
}

export const WEATHERS = [
  {
    id: 'sunny',
    label: '☀️ Nắng gắt',
    short: '☀️ Nắng',
    desc: 'Khách khát nước kéo tới đông hơn! Cây vườn nhanh khô.',
    spawnFactor: 0.82,
    fishRareBonus: 0,
    fishBossBonus: 0,
    autoWater: false,
  },
  {
    id: 'cool',
    label: '🌤️ Mát mẻ',
    short: '🌤️ Mát',
    desc: 'Trời đẹp dễ chịu, bán hàng & trồng cây ổn định.',
    spawnFactor: 1.0,
    fishRareBonus: 0.03,
    fishBossBonus: 0.01,
    autoWater: false,
  },
  {
    id: 'rainy',
    label: '🌧️ Mưa rào',
    short: '🌧️ Mưa',
    desc: 'Vườn tự động tưới miễn phí & Hồ cá tăng mạnh tỉ lệ cá Hiếm/Boss!',
    spawnFactor: 1.18,
    fishRareBonus: 0.16,
    fishBossBonus: 0.09,
    autoWater: true,
  },
];

export function getCurrentWeather(nowMs = Date.now()) {
  // Đổi thời tiết chung toàn server mỗi 15 phút
  const slot = Math.floor(nowMs / (15 * 60 * 1000));
  return WEATHERS[slot % WEATHERS.length];
}

export const GARDEN_SEEDS = [
  { id: 'cabbage', name: 'Cải Xanh', icon: '🥬', type: 'veg', seedPrice: 12000, growSec: 45, stallPrice: 28000, harvestQty: 2, cookToppingId: null, desc: 'Rau dễ trồng, bày sạp trước cửa bán lời nhẹ.' },
  { id: 'tomato', name: 'Cà Chua Bi', icon: '🍅', type: 'veg', seedPrice: 18000, growSec: 65, stallPrice: 42000, harvestQty: 2, cookToppingId: null, desc: 'Rau củ hot trên sạp trước cửa.' },
  { id: 'cucumber', name: 'Dưa Leo Sạch', icon: '🥒', type: 'veg', seedPrice: 22000, growSec: 80, stallPrice: 52000, harvestQty: 2, cookToppingId: null, desc: 'Tươi giòn, khách đi ngang rất thích mua.' },
  { id: 'aloe_plant', name: 'Nha Đam Tươi', icon: '🪴', type: 'topping', seedPrice: 20000, growSec: 70, stallPrice: 45000, harvestQty: 2, cookToppingId: 'aloe', cookYield: 4, desc: 'Nấu thành +4 Nha đam topping miễn phí!' },
  { id: 'red_bean_plant', name: 'Đậu Đỏ Quê', icon: '🫘', type: 'topping', seedPrice: 24000, growSec: 85, stallPrice: 50000, harvestQty: 2, cookToppingId: 'red_bean', cookYield: 4, desc: 'Nấu thành +4 Đậu đỏ topping miễn phí!' },
  { id: 'taro_plant', name: 'Khoai Môn Dẻo', icon: '🍠', type: 'topping', seedPrice: 30000, growSec: 100, stallPrice: 65000, harvestQty: 2, cookToppingId: 'taro_ball', cookYield: 4, desc: 'Nấu thành +4 Khoai dẻo topping miễn phí!' },
  { id: 'peach_tree', name: 'Đào Ngâm Tươi', icon: '🍑', type: 'topping', seedPrice: 36000, growSec: 120, stallPrice: 78000, harvestQty: 2, cookToppingId: 'peach', cookYield: 4, desc: 'Nấu thành +4 Đào miếng topping miễn phí!' },
];

export const GARDEN_CONSTANTS = {
  MAX_POTS: 6,
  MAX_STALL_SLOTS: 6,
  MAX_AQUARIUM_FISH: 6,
  FERTILIZER_PACK_PRICE: 25000,
  FERTILIZER_PACK_QTY: 5,
  DOG_PRICE: 250000,
  DOG_FOOD_PRICE: 35000,
  DOG_FOOD_QTY: 5,
};

export const BASE_ELEGANCE = 20;

export const FASHION_CATALOG = {
  tops: [
    { id: 'tshirt_basic', name: 'Áo thun thường', icon: '👕', color: '#f97316', accent: '#fff7ed', price: 0, elegance: 2, free: true },
    { id: 'apron_shop', name: 'Tạp dề chủ quán', icon: '🧋', color: '#ea580c', accent: '#fffbeb', price: 60000, elegance: 5 },
    { id: 'shirt_white', name: 'Sơ mi trắng thanh lịch', icon: '👔', color: '#f8fafc', accent: '#334155', price: 85000, elegance: 7 },
    { id: 'hoodie_cool', name: 'Áo Hoodie năng động', icon: '🧥', color: '#3b82f6', accent: '#dbeafe', price: 140000, elegance: 10 },
    { id: 'sweater_pastel', name: 'Áo Len Pastel', icon: '🧶', color: '#f472b6', accent: '#fdf2f8', price: 185000, elegance: 12 },
    { id: 'bomber_street', name: 'Áo Khoác Bomber', icon: '🔥', color: '#0f172a', accent: '#facc15', price: 240000, elegance: 15 },
  ],
  bottoms: [
    { id: 'shorts_basic', name: 'Quần short thường', icon: '🩳', color: '#475569', price: 0, elegance: 1, free: true },
    { id: 'jeans_blue', name: 'Quần Jean xanh', icon: '👖', color: '#1d4ed8', price: 90000, elegance: 6 },
    { id: 'skirt_pleated', name: 'Chân váy xếp ly', icon: '👗', color: '#ec4899', isSkirt: true, price: 130000, elegance: 9 },
    { id: 'trousers_black', name: 'Quần Tây lịch lãm', icon: '🕶️', color: '#1e293b', price: 155000, elegance: 10 },
  ],
  shoes: [
    { id: 'sandals_basic', name: 'Dép tổ ong / Thường', icon: '🩴', color: '#94a3b8', price: 0, elegance: 1, free: true },
    { id: 'sneaker_pro', name: 'Sneaker năng động', icon: '👟', color: '#ef4444', price: 120000, elegance: 8 },
    { id: 'heels_cute', name: 'Giày Búp Bê / Cao Gót', icon: '👠', color: '#db2777', price: 165000, elegance: 11 },
    { id: 'oxford_shine', name: 'Giày Tây bóng loáng', icon: '👞', color: '#1e1b4b', price: 185000, elegance: 12 },
  ],
  hats: [
    { id: 'none', name: 'Không đội nón', icon: '🚫', price: 0, elegance: 0, free: true },
    { id: 'straw', name: 'Nón lá nông dân', icon: '👒', price: 45000, elegance: 4 },
    { id: 'cap', name: 'Nón lưỡi trai', icon: '🧢', price: 55000, elegance: 5 },
    { id: 'cat_ears', name: 'Bờm Tai Mèo', icon: '🐱', price: 125000, elegance: 9 },
    { id: 'sunglasses_hat', name: 'Kính râm Siêu Ngầu', icon: '🕶️', price: 145000, elegance: 10 },
    { id: 'crown', name: 'Vương Miện Vàng', icon: '👑', price: 450000, elegance: 22 },
    { id: 'angel_wings', name: 'Cánh Thiên Thần Mini', icon: '🪽', price: 650000, elegance: 28 },
  ],
  fullSets: [
    { id: 'none', name: 'Phối đồ rời (không mặc bộ)', icon: '🧩', color: '', price: 0, elegance: 0, free: true },
    { id: 'ao_dai', name: 'Áo Dài Truyền Thống', icon: '🏮', color: '#dc2626', accent: '#facc15', price: 480000, elegance: 35, desc: 'Thướt tha truyền thống, nổi bật cả xóm!' },
    { id: 'vest_boss', name: 'Vest Chủ Tịch', icon: '🤵', color: '#1e1b4b', accent: '#facc15', price: 650000, elegance: 45, desc: 'Lịch lãm chuẩn tổng tài, cà vạt vàng.' },
    { id: 'princess_dress', name: 'Váy Công Chúa', icon: '👸', color: '#f472b6', accent: '#fef08a', price: 750000, elegance: 52, desc: 'Váy xòe bồng bềnh lấp lánh, nơ công chúa.' },
    { id: 'royal_star', name: 'Set Hoàng Gia Siêu Sao', icon: '✨', color: '#7c3aed', accent: '#fde047', price: 1200000, elegance: 80, desc: 'Đỉnh cao thời trang xóm trà sữa, tỏa hào quang!' },
  ],
};

export const AVATAR_OPTIONS = {
  genders: [
    { id: 'male', label: '👦 Nam' },
    { id: 'female', label: '👧 Nữ' },
  ],
  hairStyles: [
    { id: 'short', label: 'Tóc ngắn', gender: 'male' },
    { id: 'spiky', label: 'Tóc vuốt', gender: 'male' },
    { id: 'parted', label: 'Mái 2 bên', gender: 'both' },
    { id: 'bob', label: 'Tóc Bob', gender: 'female' },
    { id: 'long', label: 'Tóc dài', gender: 'female' },
    { id: 'pigtails', label: 'Buộc 2 bên', gender: 'female' },
  ],
  hairColors: ['#1e293b', '#451a03', '#b45309', '#dc2626', '#ec4899', '#7c3aed', '#0284c7'],
  skinColors: ['#fde2c4', '#fce1c6', '#f3cfb3', '#e9c39b', '#fff0db'],
  eyeStyles: [
    { id: 'sparkle', label: 'Long lanh' },
    { id: 'happy', label: 'Cười tít' },
    { id: 'cool', label: 'Ngầu' },
    { id: 'glasses', label: 'Đeo kính' },
  ],
  mouthStyles: [
    { id: 'smile', label: 'Cười tươi' },
    { id: 'cat', label: 'Miệng mèo :3' },
    { id: 'open', label: 'Vui vẻ :D' },
    { id: 'calm', label: 'Điềm tĩnh' },
  ],
};

export function createInitialAvatar(gender = 'male') {
  return {
    gender,
    hairStyle: gender === 'female' ? 'long' : 'short',
    hairColor: '#1e293b',
    skinColor: '#fde2c4',
    eyeStyle: 'sparkle',
    mouthStyle: 'smile',
    top: 'tshirt_basic',
    bottom: 'shorts_basic',
    shoes: 'sandals_basic',
    hat: 'none',
    fullSet: 'none',
    ownedItems: ['tshirt_basic', 'shorts_basic', 'sandals_basic', 'none'],
  };
}

export function calculateElegance(avatar, fishingState = null) {
  const av = { ...createInitialAvatar('male'), ...(avatar || {}) };
  let score = BASE_ELEGANCE; // 20đ cơ bản

  const fullSetObj = FASHION_CATALOG.fullSets.find((x) => x.id === av.fullSet);
  if (fullSetObj && fullSetObj.id !== 'none') {
    score += fullSetObj.elegance;
  } else {
    const topObj = FASHION_CATALOG.tops.find((x) => x.id === av.top) || FASHION_CATALOG.tops[0];
    const botObj = FASHION_CATALOG.bottoms.find((x) => x.id === av.bottom) || FASHION_CATALOG.bottoms[0];
    score += (topObj?.elegance || 0) + (botObj?.elegance || 0);
  }

  const shoeObj = FASHION_CATALOG.shoes.find((x) => x.id === av.shoes) || FASHION_CATALOG.shoes[0];
  const hatObj = FASHION_CATALOG.hats.find((x) => x.id === av.hat) || FASHION_CATALOG.hats[0];
  score += (shoeObj?.elegance || 0) + (hatObj?.elegance || 0);

  if (fishingState?.ownedUmbrellas?.uv_pro) {
    score += 5;
  }
  return score;
}

export const KITCHEN_RECIPES = [
  {
    id: 'cook_aloe',
    name: 'Nha Đam Đường Phèn',
    icon: '🥒',
    ingredients: { aloe_plant: 1 },
    cookSec: 15,
    outputType: 'topping',
    toppingId: 'aloe',
    outputQty: 5,
    desc: '1 Nha Đam Tươi → +5 Nha đam topping (0đ)',
  },
  {
    id: 'cook_red_bean',
    name: 'Đậu Đỏ Ninh Mềm',
    icon: '🫘',
    ingredients: { red_bean_plant: 1 },
    cookSec: 20,
    outputType: 'topping',
    toppingId: 'red_bean',
    outputQty: 5,
    desc: '1 Đậu Đỏ Quê → +5 Đậu đỏ topping (0đ)',
  },
  {
    id: 'cook_taro',
    name: 'Khoai Dẻo Handmade',
    icon: '🍠',
    ingredients: { taro_plant: 1 },
    cookSec: 25,
    outputType: 'topping',
    toppingId: 'taro_ball',
    outputQty: 5,
    desc: '1 Khoai Môn → +5 Khoai dẻo topping (0đ)',
  },
  {
    id: 'cook_peach',
    name: 'Đào Miếng Ngâm Tươi',
    icon: '🍑',
    ingredients: { peach_tree: 1 },
    cookSec: 25,
    outputType: 'topping',
    toppingId: 'peach',
    outputQty: 5,
    desc: '1 Đào Ngâm Tươi → +5 Đào miếng topping (0đ)',
  },
  {
    id: 'cook_veggie_box',
    name: 'Hộp Salad Rau Sạch',
    icon: '🥗',
    ingredients: { cabbage: 1, tomato: 1 },
    cookSec: 18,
    outputType: 'stall_item',
    stallPrice: 95000,
    desc: '1 Cải Xanh + 1 Cà Chua → Bày Sạp bán 95.000đ!',
  },
  {
    id: 'cook_dog_food',
    name: 'Cơm Trộn Boss Corgi',
    icon: '🦴',
    ingredients: { cabbage: 1 },
    cookSec: 12,
    outputType: 'dog_food',
    outputQty: 2,
    desc: '1 Cải Xanh → +2 thức ăn cho Boss Corgi',
  },
];

export function createInitialGardenState() {
  return {
    pots: Array.from({ length: 6 }, (_, i) => ({
      id: i,
      seedId: null,
      plantedAt: 0,
      readyAt: 0,
      watered: false,
      stolenCount: 0,
    })),
    seeds: {
      cabbage: 2,
      aloe_plant: 1,
    },
    fertilizer: 2,
    harvested: {}, // { [seedId]: qty }
    stall: [], // [{ uid, seedId, name, icon, price }]
    hasDog: false,
    dogFood: 0,
    kitchenSlots: [
      { id: 0, unlocked: true, recipeId: null, startedAt: 0, doneAt: 0 },
      { id: 1, unlocked: true, recipeId: null, startedAt: 0, doneAt: 0 },
      { id: 2, unlocked: false, recipeId: null, startedAt: 0, doneAt: 0 },
    ],
  };
}

export function createInitialGameState() {
  const initialStock = {};
  const unlockedToppings = {};
  const toppingPrices = {};
  TOPPINGS.forEach((t) => {
    initialStock[t.id] = t.initialStock;
    unlockedToppings[t.id] = t.unlockedByDefault;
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
    iceStock: 15, // 15 phần đá ban đầu
    flavorPrices,
    toppingPrices,
    hasSign: true,
    milestoneReached: false,
    trendingBuff: 0,
    ratingSum: 24,
    ratingCount: 5,
    recentReviews: [
      { id: 'init_1', customer: 'Khách quen', stars: 5, text: 'Quán mới mở dễ thương, trà sữa thơm!', reply: null, effectNote: null },
    ],
    stock: initialStock,
    unlockedToppings,
    unlockedFlavors,
    tankLevels,
    upgrades: {
      transfer_speaker: false,
      smooth_tap: false,
    },
    fishing: createInitialFishingState(),
    garden: createInitialGardenState(),
    aquarium: [],
    likes: 0,
    avatar: createInitialAvatar('male'),
  };
}
