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
  MIN_RESERVE_MONEY: 100000, // Luôn giữ lại ít nhất 100k để mở quán tiếp
  MILESTONE_MONEY: 2000000,
  SHIFT_DURATION_SEC: 300, // 5 phút mỗi ngày (300 giây)
  CUSTOMER_PATIENCE_MIN: 25, // Người đầu tiên: 25-30s cho ly đầu
  CUSTOMER_PATIENCE_MAX: 30,
  EXTRA_CUP_PATIENCE_SEC: 15, // Mỗi ly mua thêm được +15s
  QUEUE_STEP_PATIENCE_SEC: 15, // Mỗi người đứng sau trong hàng chờ chỉ được +15s
  MAX_QUEUE_SIZE: 5, // Hàng chờ tối đa 5 khách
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
    marketPrice: 30000, // Phân khúc bình dân (25k-35k đẹp)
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
    marketPrice: 32000, // Bình dân (26k-36k đẹp)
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
    marketPrice: 40000, // Tầm trung (35k-46k đẹp)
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
    marketPrice: 40000, // Tầm trung (35k-46k đẹp)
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
    marketPrice: 50000, // Cao cấp / Hot trend (45k-58k vẫn mua bình thường)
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
    marketPrice: 33000, // Bình dân (26k-38k đẹp)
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
    marketPrice: 30000, // Bình dân học sinh (24k-35k đẹp)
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
    marketPrice: 39000, // Tầm trung (34k-45k đẹp)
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
    marketPrice: 52000, // Cao cấp / Hot trend (46k-60k vẫn mua bình thường)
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

// Đánh giá theo TỶ LỆ giá bán thực tế so với giá trị thị trường của từng món
export function evaluatePriceRatio(ratio) {
  if (ratio <= 0.9) {
    // Rẻ hơn giá thị trường -> Khách kéo tới nườm nượp
    return { tier: 'cheap', spawnMs: 2300, walkAwayChance: 0.02 };
  }
  if (ratio <= 1.15) {
    // Sát giá thị trường của món đó -> Bán đều, khách vui vẻ mua
    return { tier: 'fair', spawnMs: 3600, walkAwayChance: 0.09 };
  }
  if (ratio <= 1.35) {
    // Hơi nhỉnh hơn mặt bằng -> Bắt đầu kén khách nhẹ
    const step = (ratio - 1.15) / 0.2;
    return {
      tier: 'high',
      spawnMs: Math.round(5200 + step * 2500),
      walkAwayChance: 0.25 + step * 0.35, // 25% -> 60%
    };
  }
  // Hét giá quá cao so với giá trị món (ratio > 1.35) -> Ế chỏng chơ (65% -> 98% quay xe)
  const over = Math.min(1, (ratio - 1.35) / 0.55);
  return {
    tier: 'skyhigh',
    spawnMs: Math.round(8500 + over * 6500),
    walkAwayChance: Math.min(0.98, 0.65 + over * 0.33),
  };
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
  };
}
