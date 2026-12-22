/*
 * Muffin Study Game: LUẬT CHƠI + HÀM THUẦN
 * ------------------------------------------------------------------
 * File này KHÔNG đụng tới DOM hay localStorage, để chạy được cả trong
 * trình duyệt lẫn Node (tests/run-tests.js).
 *
 * Mọi hàm hành động có dạng:  action(state, tham số..., ctx) -> Kết quả
 *   Kết quả thành công: { ok: true,  state: <state mới>, entry: <bản ghi nhật ký> }
 *   Kết quả thất bại:   { ok: false, error: '<thông báo tiếng Việt>' }
 * State cũ không bao giờ bị sửa (luôn trả về bản sao mới).
 * ctx = { now: <mili-giây>, id: <chuỗi id duy nhất>, rand: <số 0..1> }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MuffinRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ================================================================
   * RULES: SỐ LIỆU BẮT BUỘC GIỮ NGUYÊN (không đổi, không làm tròn)
   * ================================================================ */
  const RULES = {
    // Quy đổi phút → Muffin thường: cần bao nhiêu phút cho 1 Muffin
    MINUTES_PER_MUFFIN: {
      home: 15,  // Học ở nhà:   15 phút = 1 Muffin
      class: 25, // Học trên lớp: 25 phút = 1 Muffin
      work: 20,  // Làm việc:    20 phút = 1 Muffin
      gym: 30,   // Thể thao:    30 phút = 1 Muffin
    },

    // Đổi phút giải trí: 1 Muffin thường = 5 phút giải trí.
    // Muffin trong Kho KHÔNG được đổi ra phút giải trí.
    FUN_MINUTES_PER_MUFFIN: 5,

    // Các mục giải trí khi tiêu phút từ Quỹ giải trí (chọn 1 mục mỗi lần tiêu).
    // limit: số phút tối đa mỗi ngày cho mục đó; dùng hết thì khoá tới hết ngày, qua 0:00 đếm lại.
    FUN_APPS: [
      { id: 'tiktok', name: 'TikTok', limit: 45 },
      { id: 'youtube', name: 'YouTube', limit: 60 },
      { id: 'facebook', name: 'Facebook', limit: 15 },
      { id: 'instagram', name: 'Instagram', limit: 15 },
      { id: 'threads', name: 'Threads', limit: 15 },
      { id: 'game', name: 'Game', limit: 60 },
      { id: 'web', name: 'Website', limit: 60 },
    ],

    // Hộp Huyền Thoại: trong 1 ngày học ở nhà đủ 300 phút thì mở được 1 lần (mỗi ngày tối đa 1 lần).
    // Tính riêng từng ngày: qua ngày mới đếm lại từ 0, không mở trong ngày thì mất lượt.
    // Mỗi lượt thưởng ngẫu nhiên 2, 4 hoặc 7 Muffin thường, xác suất đều nhau (weight bằng nhau).
    BOX: {
      HOME_MINUTES_PER_DAY: 300,
      REWARDS: [
        { muffin: 2, weight: 1 },
        { muffin: 4, weight: 1 },
        { muffin: 7, weight: 1 },
      ],
    },

    // Cửa Hàng: tên món - giá Muffin. group: small = Giải trí, shopping = Mua sắm, big = Trải nghiệm
    // bagName: tên thẻ hiện trong Túi Đồ.
    SHOP: [
      { id: 'cafe',   name: 'Đi cafe học',     bagName: 'Đi Cafe Học',     price: 55,   group: 'big',      icon: '☕' },
      { id: 'net',    name: 'Net 2 tiếng',     bagName: 'Net 2 Tiếng',     price: 70,   group: 'small',    icon: '🎮' },
      { id: 'food',   name: 'Đồ ăn/uống <60k', bagName: 'Đồ Ăn/Uống <60k', price: 70,   group: 'shopping', icon: '🧋' },
      { id: 'movie',  name: '1 vé xem phim',   bagName: 'Vé Xem Phim',     price: 90,   group: 'small',    icon: '🎬' },
      { id: 'buy100', name: 'Mua đồ <100k',    bagName: 'Thẻ Mua <100k',   price: 111,  group: 'shopping', icon: '🛍️' },
      { id: 'buy150', name: 'Mua đồ <150k',    bagName: 'Thẻ Mua <150k',   price: 150,  group: 'shopping', icon: '🛍️' },
      { id: 'skate',  name: 'Trượt băng',      bagName: 'Vé Trượt Băng',   price: 175,  group: 'big',      icon: '⛸️' },
      { id: 'buy250', name: 'Mua đồ <250k',    bagName: 'Thẻ Mua <250k',   price: 222,  group: 'shopping', icon: '🛍️' },
      { id: 'buy350', name: 'Mua đồ <350k',    bagName: 'Thẻ Mua <350k',   price: 333,  group: 'shopping', icon: '🛍️' },
      { id: 'buy500', name: 'Mua đồ <500k',    bagName: 'Thẻ Mua <500k',   price: 444,  group: 'shopping', icon: '🎁' },
      { id: 'buy700', name: 'Mua đồ <700k',    bagName: 'Thẻ Mua <700k',   price: 555,  group: 'shopping', icon: '🎁' },
      { id: 'buy1m',  name: 'Mua đồ <1tr',     bagName: 'Thẻ Mua <1tr',    price: 777,  group: 'shopping', icon: '💎' },
      { id: 'buy1m5', name: 'Mua đồ <1tr5',    bagName: 'Thẻ Mua <1tr5',   price: 888,  group: 'shopping', icon: '💎' },
      { id: 'buy2m5', name: 'Mua đồ <2tr5',    bagName: 'Thẻ Mua <2tr5',   price: 999,  group: 'shopping', icon: '💎' },
      { id: 'travel', name: 'Du lịch',         bagName: 'Du Lịch',         price: 1001, group: 'big',      icon: '✈️' },
      { id: 'wish',   name: 'Điều ước',        bagName: 'Điều Ước',        price: 2006, group: 'big',      icon: '🌟' },
      { id: 'mango',  name: 'Xoài cứu chuỗi',  bagName: 'Xoài Cứu Chuỗi',  price: 35,   group: 'special',  icon: '🥭' },
    ],
    // Xoài cứu chuỗi (v1.22): giữ tối đa 1 quả. Bấm Dùng = hôm nay là ngày xoài (chuỗi ngày giữ nguyên, không cộng ngày).
    // Quên dùng mà hụt ngưỡng thì qua 1:30 sáng hôm sau app tự ăn. Mỗi tuần (thứ Hai tới Chủ nhật) ăn tối đa 1 quả.
    MANGO: { ITEM: 'mango', MAX_HOLD: 1 },

    // Thưởng Chuỗi Ngày. Phần thưởng: { muffin: số Muffin thường } hoặc { item: id món trong SHOP }
    // (Thưởng phút giải trí cũ đã quy ra Muffin: 5 phút = 1 Muffin.)
    DAY_STREAK_REWARDS: [
      { at: 3,  reward: { muffin: 10 } },
      { at: 5,  reward: { muffin: 20 } },
      { at: 10, reward: { muffin: 30 } },
      { at: 15, reward: { item: 'movie' } },   // 1 vé xem phim
      { at: 20, reward: { muffin: 40 } },
      { at: 25, reward: { muffin: 45 } },
      { at: 30, reward: { item: 'buy150' } },  // Mua đồ <150k
      { at: 35, reward: { muffin: 50 } },
      { at: 40, reward: { muffin: 55 } },
      { at: 45, reward: { item: 'movie' } },
      { at: 50, reward: { muffin: 60 } },
      { at: 55, reward: { muffin: 65 } },
      { at: 60, reward: { item: 'buy250' } },  // Mua đồ <250k
      { at: 65, reward: { muffin: 75 } },
      { at: 70, reward: { item: 'movie' } },
      { at: 75, reward: { item: 'travel' } },  // Du lịch
    ],

    // Thưởng Chuỗi Thói Quen (mỗi thói quen có chuỗi riêng).
    // { choice: [...] } = được chọn 1 trong các món.
    HABIT_STREAK_REWARDS: [
      { at: 3,   reward: { muffin: 8 } },
      { at: 5,   reward: { muffin: 15 } },
      { at: 7,   reward: { item: 'cafe' } },             // Đi cafe học
      { at: 14,  reward: { muffin: 20 } },
      { at: 20,  reward: { muffin: 20 } },
      { at: 25,  reward: { muffin: 25 } },
      { at: 30,  reward: { item: 'buy100' } },           // Mua đồ <100k
      { at: 35,  reward: { muffin: 25 } },
      { at: 40,  reward: { muffin: 30 } },
      { at: 45,  reward: { choice: ['food', 'net'] } },  // Đồ ăn/uống <60k HOẶC Net 2 tiếng
      { at: 50,  reward: { muffin: 30 } },
      { at: 55,  reward: { muffin: 35 } },
      { at: 60,  reward: { item: 'buy150' } },           // Mua đồ <150k
      { at: 65,  reward: { muffin: 35 } },
      { at: 70,  reward: { muffin: 40 } },
      { at: 75,  reward: { choice: ['food', 'net'] } },
      { at: 80,  reward: { muffin: 40 } },
      { at: 85,  reward: { muffin: 45 } },
      { at: 90,  reward: { item: 'buy350' } },           // Mua đồ <350k
      { at: 95,  reward: { muffin: 45 } },
      { at: 100, reward: { item: 'buy1m' } },            // Mua đồ <1tr
    ],
    // Thói quen kiểu Số lần: cộng dồn số ngày đã làm (mỗi ngày tối đa 1 lần), bỏ ngày không về 0.
    // Mỗi mốc chỉ nhận 1 lần. Chỉ thưởng Muffin thường, không có món (v1.21: luôn thấp hơn Chuỗi thói quen).
    HABIT_COUNT_REWARDS: [
      { at: 2,  reward: { muffin: 2 } },
      { at: 4,  reward: { muffin: 2 } },
      { at: 6,  reward: { muffin: 3 } },
      { at: 8,  reward: { muffin: 3 } },
      { at: 10, reward: { muffin: 4 } },
      { at: 12, reward: { muffin: 5 } },
      { at: 14, reward: { muffin: 5 } },
      { at: 16, reward: { muffin: 6 } },
      { at: 18, reward: { muffin: 8 } },
      { at: 20, reward: { muffin: 15 } },
      { at: 25, reward: { muffin: 12 } },
      { at: 30, reward: { muffin: 15 } },
      { at: 35, reward: { muffin: 15 } },
      { at: 40, reward: { muffin: 20 } },
      { at: 45, reward: { muffin: 15 } },
      { at: 50, reward: { muffin: 25 } },
    ],
    // Sau mốc 50: cứ thêm 3 lần lại được 15 Muffin thường (53, 56, 59, ...)
    HABIT_COUNT_REPEAT: { after: 50, every: 3, reward: { muffin: 15 } },
    // Tick bù thói quen: hôm nay và tối đa 6 ngày trước (đúng 7 ngày hiện trên thẻ)
    HABIT_TICK_BACK_DAYS: 6,

    /* ---------- Các mặc định cho luật chưa rõ ở bản cũ (mục 3) ---------- */
    // Một ngày được tính vào Chuỗi Ngày khi phút Học ở nhà >= ngưỡng này (từ v1.19.0).
    // Ngày trước state.settings.streakHomeFrom vẫn tính theo tổng phút mọi loại như bản cũ (để chuỗi đã có không gãy).
    // Có thể đổi trong Cài đặt (lưu ở state.settings.streakMin). Đổi ngưỡng chỉ áp dụng từ hôm đổi trở đi:
    // ngày cũ giữ ngưỡng cũ, lưu ở state.settings.streakMinHist = [{ until: ngày cuối, min }] tăng dần.
    STREAK_MIN_MINUTES: 60,
    // Ngày tính theo giờ Asia/Ho_Chi_Minh (UTC+7, không có giờ mùa hè).
    TZ_OFFSET_HOURS: 7,
    GOAL_DAY_START_HOURS: 4, // Mục tiêu: ngày mới bắt đầu lúc 4h sáng (trước 4h vẫn là mục tiêu của hôm trước)
    LATE_LOG_MINUTES: 90, // 0h tới trước 1:30 sáng được chọn ghi phút (và mở hộp) cho hôm qua; cũng là giờ tự ăn Xoài
    // Mỗi lần ghi tối đa 600 phút.
    MAX_MINUTES_PER_ENTRY: 600,
    // Nhắc sao lưu nếu quá 7 ngày chưa xuất JSON.
    BACKUP_REMIND_DAYS: 7,
    // Chu Kì: mỗi lần Chuỗi Ngày đi hết 75 ngày thì Chu Kì +1,
    // ngày thứ 76 quay về ngày 1 và các mốc thưởng 5 → 75 nhận lại được.
    DAY_STREAK_CYCLE_DAYS: 75,
    // Mỗi ngày chỉ được đổi tối đa 120 phút giải trí (2 tiếng) từ Muffin thường.
    FUN_CONVERT_MAX_MINUTES_PER_DAY: 120,
    // Mỗi ngày phải gửi đủ 5 Muffin vào Kho thì mới được đổi phút giải trí hôm đó.
    DAILY_KHO_MIN: 5,
    // Mốc Gửi Kho trong ngày: gửi càng nhiều thì giới hạn đổi phút hôm đó càng cao.
    // Gửi 5 → đổi tối đa 120 phút; gửi 10 → 135 phút; gửi 15 → 150 phút.
    // halfMin: giới hạn khi đang nuôi Heo Đất hoặc đang nợ (60/75/90).
    KHO_TIERS: [
      { kho: 5, maxMin: 120, halfMin: 60 },
      { kho: 10, maxMin: 135, halfMin: 75 },
      { kho: 15, maxMin: 150, halfMin: 90 },
    ],
    // Mục tiêu: thêm bao nhiêu mục mỗi ngày cũng được, lên kế hoạch được cho hôm nay và 6 ngày tới.
    GOAL_PLAN_DAYS: 7,
    // Thưởng mục tiêu: hoàn thành đủ 10 mục tiêu trong 1 ngày → +2 Muffin thường (mỗi ngày 1 lần).
    GOAL_BONUS_COUNT: 10,
    GOAL_BONUS_MUFFIN: 2,
    // Các mốc thưởng mục tiêu trong ngày, theo thứ tự (cộng dồn): đủ 10 mục +2, đủ 15 mục thêm +1.
    GOAL_BONUS_TIERS: [
      { count: 10, muffin: 2 },
      { count: 15, muffin: 1 },
    ],
    /* ---------- Tăng tốc mua đồ (v1.16) ---------- */
    // Heo Đất: ghim 1 món muốn mua. Trong lúc nuôi, mỗi lần gửi Kho được thêm 30% (làm tròn xuống).
    // Kho đủ giá món (hoặc mua món đó, hoặc ứng trước) thì Heo Đất xong, giữ thưởng. Huỷ thì Kho bị trừ lại phần thưởng, Kho không đủ thì chưa huỷ được.
    HEO: { BONUS_PCT: 30 },
    // Đang nuôi Heo Đất hoặc đang nợ: giới hạn đổi phút giải trí theo KHO_TIERS[].halfMin: 60/75/90.
    // Ứng Trước: Kho từ nửa giá món trở lên thì nhận món ngay, phần thiếu thành nợ (lãi tính 1 lần lúc ứng).
    LOAN: {
      MIN_KHO_RATIO: 0.5,
      TERMS: [ // tự chọn kỳ hạn
        { days: 7, pct: 3 },
        { days: 14, pct: 6 },
        { days: 30, pct: 9 },
      ],
      REPAY_SHARE: 0.5,     // 50% Muffin kiếm được tự trả nợ
      LATE_PCT_PER_WEEK: 5, // quá hạn: mỗi tuần (tính cả tuần chưa trọn) cộng thêm 5% khoản nợ ban đầu
      BAN_DAYS: 60,         // trả xong mà trễ hạn: 60 ngày sau mới được ứng lại
    },
    // Tuần Cày: đặt cọc 30 Muffin, 7 ngày liền học ở nhà 10 phút = 1 Muffin.
    // Ngày nào cũng học ở nhà đủ 150 phút thì cuối tuần nhận lại cọc + thưởng 20; hụt 1 ngày thì mất cọc.
    SPRINT: { DAYS: 7, DEPOSIT: 30, BONUS: 20, MIN_HOME: 150, HOME_RATE: 10 },
    // Phân rã: đổi 1 món trong Túi Đồ ngược lại thành Muffin, theo % giá Cửa hàng (làm tròn xuống).
    // Vào Kho 80% (chỉ dùng mua đồ) hoặc vào Muffin thường 60% (đổi được phút giải trí).
    // Không tính vào mốc gửi Kho trong ngày, không có thưởng Heo Đất, không tính là Muffin kiếm được.
    SALVAGE: { KHO_PCT: 80, MUFFIN_PCT: 60 },

    // Kho nhiệm vụ: tối đa 300 nhiệm vụ.
    TASK_BANK_MAX: 300,
    // Giữ tối đa bấy nhiêu bản ghi nhật ký (cũ hơn thì không hoàn tác được nữa).
    LOG_MAX: 3000,
  };

  const CATS = ['home', 'class', 'work', 'gym'];
  const CAT_LABEL = { home: 'Học ở nhà', class: 'Học trên lớp', work: 'Làm việc', gym: 'Thể thao' };
  const CAT_SHORT = { home: 'Ở nhà', class: 'Trên lớp', work: 'Làm việc', gym: 'Thể thao' };
  const SHOP_GROUPS = [
    { id: 'small', name: 'Giải trí nhỏ' },
    { id: 'shopping', name: 'Mua sắm' },
    { id: 'big', name: 'Trải nghiệm lớn' },
    { id: 'special', name: 'Đặc biệt' },
  ];
  const ITEM = {};
  RULES.SHOP.forEach((it) => { ITEM[it.id] = it; });
  const FUN_APP = {};
  RULES.FUN_APPS.forEach((a) => { FUN_APP[a.id] = a; });

  const SCHEMA_VERSION = 2;
  const DAY_MS = 86400000;

  /* ================================================================
   * Tiện ích
   * ================================================================ */
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function ok(state, entry) { return { ok: true, state: state, entry: entry || null }; }
  function fail(error) { return { ok: false, error: error }; }
  function isNonNegInt(n) { return typeof n === 'number' && Number.isInteger(n) && n >= 0; }

  // Ngày (YYYY-MM-DD) theo giờ Việt Nam từ mốc thời gian (ms)
  function dateKey(ms) {
    return new Date(ms + RULES.TZ_OFFSET_HOURS * 3600000).toISOString().slice(0, 10);
  }
  // Ngày của mục tiêu: đổi ngày lúc GOAL_DAY_START_HOURS giờ sáng thay vì 0h
  function goalDayKey(ms) {
    return dateKey(ms - RULES.GOAL_DAY_START_HOURS * 3600000);
  }
  // Trong khung 0h tới trước LATE_LOG_MINUTES (1:30) sáng: trả về ngày hôm qua (được ghi bù), ngoài khung: null
  function lateYesterday(ms) {
    const t = new Date(ms + RULES.TZ_OFFSET_HOURS * 3600000);
    return t.getUTCHours() * 60 + t.getUTCMinutes() < RULES.LATE_LOG_MINUTES ? addDays(dateKey(ms), -1) : null;
  }
  // Giờ hết ghi bù dạng chữ: 90 → "1:30"
  const LATE_TXT = Math.floor(RULES.LATE_LOG_MINUTES / 60) + ':' + String(RULES.LATE_LOG_MINUTES % 60).padStart(2, '0');
  // Cộng/trừ ngày trên chuỗi YYYY-MM-DD
  function addDays(key, n) {
    return new Date(Date.parse(key + 'T00:00:00Z') + n * DAY_MS).toISOString().slice(0, 10);
  }
  function daysBetween(a, b) { // b - a (số ngày)
    return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY_MS);
  }

  /**
   * Kiểm tra ô nhập: chỉ nhận số nguyên dương.
   * opts: { max, maxMsg, allowZero }
   * Trả về { ok, value } hoặc { ok:false, error }
   */
  function parsePositiveInt(raw, opts) {
    opts = opts || {};
    const s = String(raw == null ? '' : raw).trim();
    if (s === '') return fail('Bạn chưa nhập số.');
    if (!/^\d+$/.test(s)) return fail('Chỉ nhập số nguyên dương (không dấu, không thập phân).');
    const v = parseInt(s, 10);
    if (!opts.allowZero && v <= 0) return fail('Số phải lớn hơn 0.');
    if (opts.max != null && v > opts.max) return fail(opts.maxMsg || ('Tối đa ' + opts.max + '.'));
    return { ok: true, value: v };
  }

  // deposited: Muffin đã gửi Kho trong ngày; conv: phút giải trí đã đổi trong ngày
  function emptyDay() { return { home: 0, class: 0, work: 0, gym: 0, earned: 0, spent: 0, deposited: 0, conv: 0, goalBonus: 0 }; }
  function ensureDay(s, key) {
    if (!s.days[key]) s.days[key] = emptyDay();
    return s.days[key];
  }
  function dayTotal(day) { return day ? CATS.reduce((t, c) => t + (day[c] || 0), 0) : 0; }
  function clampDown(obj, k, n) { obj[k] = Math.max(0, (obj[k] || 0) - n); }

  function emptyInventory() {
    const inv = {};
    RULES.SHOP.forEach((it) => { inv[it.id] = 0; });
    return inv;
  }

  /* ================================================================
   * State ban đầu
   * ================================================================ */
  function createInitialState(now) {
    now = now || Date.now();
    return {
      schemaVersion: SCHEMA_VERSION,
      createdAt: now,
      muffin: 0,       // Muffin thường
      kho: 0,          // Muffin trong Kho (chỉ dùng mua đồ)
      fun: 0,          // Quỹ Thời Gian Giải Trí (phút)
      // Phút cộng dồn của từng loại, dùng để quy đổi. Phút lẻ = acc % tỷ lệ (giữ lại, không mất).
      acc: { home: 0, class: 0, work: 0, gym: 0 },
      boxAcc: 0,       // (cũ, không còn dùng) phút ở nhà cộng dồn của luật hộp trước v1.4
      boxOpened: 0,    // Tổng số lần đã mở hộp (để thống kê). Ngày đã mở hộp: days[ngày].box = 1
      inventory: emptyInventory(),
      days: {},        // { 'YYYY-MM-DD': { home, class, work, gym, earned, spent, deposited, conv } }
      // anchor: { count, endDate } từ số dư ban đầu; cycleBase: số Chu Kì khai từ bản cũ
      dayStreak: { anchor: null, claims: [], cycleBase: 0, mango: [], mangoChecked: null }, // mango: ngày được Xoài cứu; mangoChecked: ngày cuối đã xét tự ăn
      habits: [],      // [{ id, name, createdAt, done: ['YYYY-MM-DD'], anchor, claims: [] }]
      goalDays: {},    // Mục tiêu theo ngày: { 'YYYY-MM-DD': [{ id, text, done }] }
      tasks: [],       // Kho nhiệm vụ: [{ id, text }]
      heo: null,       // Heo Đất: { id, item, start, bonus }
      loan: null,      // Ứng Trước: { id, item, fromKho, short, pct, days, start, due, total, paid, earned }
      sprint: null,    // Tuần Cày: { id, start, end, acc }
      credit: { discount: false, banUntil: null }, // trả nợ đúng hạn → lần sau lãi giảm 1 bậc; trễ → cấm ứng tới banUntil
      log: [],
      settings: { streakMin: RULES.STREAK_MIN_MINUTES, streakMinHist: [], streakHomeFrom: dateKey(now) }, // streakHomeFrom: ngày đầu Chuỗi ngày chỉ tính phút ở nhà
      meta: { lastExport: null, setupDone: false, welcomeDismissed: false, lastFunApp: null },
    };
  }

  /* ================================================================
   * Migrate: nâng cấp dữ liệu cũ lên schema mới, điền giá trị thiếu
   * ================================================================ */
  function fillDefaults(target, defaults) {
    Object.keys(defaults).forEach((k) => {
      const d = defaults[k];
      if (target[k] === undefined || target[k] === null && d !== null) {
        target[k] = clone(d);
      } else if (d && typeof d === 'object' && !Array.isArray(d) && typeof target[k] === 'object' && !Array.isArray(target[k]) && target[k] !== null) {
        // chỉ điền sâu với object "cấu trúc" (không điền vào days vì days là map tự do)
        if (k !== 'days') fillDefaults(target[k], d);
      }
    });
    return target;
  }

  function migrate(raw, now) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Dữ liệu không hợp lệ.');
    const s = clone(raw);
    const v = s.schemaVersion || 0;
    if (v > SCHEMA_VERSION) throw new Error('Dữ liệu được tạo từ phiên bản app mới hơn.');
    // v1 -> v2: 10 ô mục tiêu cố định → mục tiêu theo ngày; thêm Kho nhiệm vụ; Chu Kì theo chuỗi 75 ngày.
    if (v < 2) {
      const g = s.goals;
      s.goalDays = s.goalDays || {};
      if (g && Array.isArray(g.items)) {
        const t = dateKey(now || Date.now());
        const items = g.items.filter((x) => x && x.text).map((x, i) => ({ id: 'm' + i + '_' + (now || 0), text: String(x.text), done: g.date === t ? !!x.done : false }));
        if (items.length) s.goalDays[t] = items;
      }
      delete s.goals;
      if (s.dayStreak && s.dayStreak.cycleBase == null) s.dayStreak.cycleBase = 0;
    }
    // Ngưỡng chuỗi trước bản 1.9.0 áp ngược cho mọi ngày cũ. Lần đầu mở bản mới: ngày trước hôm nay
    // dùng ngưỡng mặc định nếu ngưỡng hiện tại cao hơn (để đổi ngưỡng không làm gãy chuỗi đã có).
    if (!s.settings || typeof s.settings !== 'object' || Array.isArray(s.settings)) s.settings = {};
    if (!Array.isArray(s.settings.streakMinHist)) {
      s.settings.streakMinHist = [];
      const cur = s.settings.streakMin;
      if (Number.isInteger(cur) && cur > RULES.STREAK_MIN_MINUTES) {
        s.settings.streakMinHist.push({ until: addDays(dateKey(now || Date.now()), -1), min: RULES.STREAK_MIN_MINUTES });
      }
    }
    fillDefaults(s, createInitialState(now || s.createdAt || Date.now()));
    s.schemaVersion = SCHEMA_VERSION;
    // Bảo đảm kiểu dữ liệu tối thiểu
    ['muffin', 'kho', 'fun', 'boxAcc', 'boxOpened'].forEach((k) => {
      if (!isNonNegInt(s[k])) throw new Error('Trường "' + k + '" không hợp lệ.');
    });
    CATS.forEach((c) => { if (!isNonNegInt(s.acc[c])) throw new Error('Trường acc.' + c + ' không hợp lệ.'); });
    Object.keys(s.inventory).forEach((k) => { if (!isNonNegInt(s.inventory[k])) throw new Error('Túi đồ không hợp lệ.'); });
    if (!Array.isArray(s.log) || !Array.isArray(s.habits)) throw new Error('Nhật ký / thói quen không hợp lệ.');
    s.habits.forEach((h) => { fillDefaults(h, { done: [], anchor: null, claims: [] }); });
    if (!s.goalDays || typeof s.goalDays !== 'object' || Array.isArray(s.goalDays)) throw new Error('Mục tiêu không hợp lệ.');
    Object.keys(s.goalDays).forEach((d) => { if (!Array.isArray(s.goalDays[d])) throw new Error('Mục tiêu ngày ' + d + ' không hợp lệ.'); });
    if (!Array.isArray(s.tasks)) throw new Error('Kho nhiệm vụ không hợp lệ.');
    if (!isNonNegInt(s.dayStreak.cycleBase)) throw new Error('Chu Kì không hợp lệ.');
    if (!Array.isArray(s.dayStreak.mango)) s.dayStreak.mango = [];
    return s;
  }

  /* ================================================================
   * Nhật ký
   * ================================================================ */
  function pushLog(s, entry) {
    s.log.push(entry);
    if (s.log.length > RULES.LOG_MAX) s.log.splice(0, s.log.length - RULES.LOG_MAX);
  }
  function baseEntry(type, ctx) {
    return { id: ctx.id || (String(ctx.now) + Math.random().toString(36).slice(2, 7)), t: ctx.now, date: dateKey(ctx.now), type: type };
  }

  /* ================================================================
   * HÀNH ĐỘNG
   * ================================================================ */

  // Ghi phút. Phút lẻ chưa đủ 1 Muffin được giữ trong acc để cộng dồn lần sau.
  function logMinutes(state, cat, minutes, ctx) {
    if (CATS.indexOf(cat) < 0) return fail('Loại không hợp lệ.');
    if (!Number.isInteger(minutes) || minutes <= 0) return fail('Số phút phải là số nguyên dương.');
    if (minutes > RULES.MAX_MINUTES_PER_ENTRY) return fail('Mỗi lần ghi tối đa ' + RULES.MAX_MINUTES_PER_ENTRY + ' phút.');
    const today = dateKey(ctx.now);
    const forDate = ctx.date || today;
    if (forDate !== today && forDate !== lateYesterday(ctx.now)) return fail('Chỉ ghi cho hôm qua được từ 0h tới trước ' + LATE_TXT + ' sáng.');
    const s = clone(state);
    const entry = baseEntry('log', ctx);
    if (forDate !== today) { entry.date = forDate; entry.late = 1; }
    // Tuần Cày: phút ở nhà trong 7 ngày cày dùng bộ đếm riêng với tỷ lệ 10 phút
    const sp = s.sprint;
    const inSprint = cat === 'home' && sp && entry.date >= sp.start && entry.date <= sp.end;
    const rate = inSprint ? RULES.SPRINT.HOME_RATE : RULES.MINUTES_PER_MUFFIN[cat];
    const before = inSprint ? sp.acc : s.acc[cat];
    const gained = Math.floor((before + minutes) / rate) - Math.floor(before / rate);
    if (inSprint) { sp.acc = before + minutes; entry.sprint = sp.id; } else s.acc[cat] = before + minutes;
    entry.loanPay = 0;
    earn(s, gained, entry, entry.date);
    const day = ensureDay(s, entry.date);
    let boxGained = 0;
    if (cat === 'home') {
      const per = RULES.BOX.HOME_MINUTES_PER_DAY;
      if (!day.box && day.home < per && day.home + minutes >= per) boxGained = 1;
    }
    day[cat] += minutes;
    day.earned += gained;
    entry.cat = cat; entry.minutes = minutes; entry.gained = gained; entry.boxGained = boxGained;
    pushLog(s, entry);
    return ok(s, entry);
  }

  // Gửi Muffin thường vào Kho (một chiều)
  function deposit(state, amount, ctx) {
    if (!Number.isInteger(amount) || amount <= 0) return fail('Số Muffin phải là số nguyên dương.');
    if (amount > state.muffin) return fail('Bạn chỉ có ' + state.muffin + ' Muffin thường.');
    const s = clone(state);
    s.muffin -= amount; s.kho += amount;
    const entry = baseEntry('deposit', ctx); entry.amount = amount;
    // Heo Đất: thưởng thêm 30% khi gửi; Kho đủ giá món thì Heo Đất xong
    if (s.heo) {
      const bonus = Math.floor(amount * RULES.HEO.BONUS_PCT / 100);
      if (bonus > 0) { s.kho += bonus; s.heo.bonus += bonus; entry.bonus = bonus; entry.heoId = s.heo.id; }
      if (s.kho >= ITEM[s.heo.item].price) { entry.heoDone = clone(s.heo); s.heo = null; }
    }
    const day = ensureDay(s, entry.date);
    day.deposited = (day.deposited || 0) + amount;
    pushLog(s, entry);
    return ok(s, entry);
  }

  // Tình trạng đổi phút giải trí trong ngày: đã gửi Kho bao nhiêu, đã đổi bao nhiêu phút, còn đổi được bao nhiêu
  function funConvertInfo(state, today) {
    const day = state.days[today] || {};
    // Muffin trả nợ trong ngày cũng tính là đã gửi Kho
    const deposited = (day.deposited || 0) + (day.loanPaid || 0);
    const converted = day.conv || 0;
    const half = !!(state.heo || state.loan); // Heo Đất / đang nợ: dùng giới hạn thấp halfMin
    const tiers = RULES.KHO_TIERS.map((x) => ({ kho: x.kho, maxMin: half ? x.halfMin : x.maxMin }));
    const reached = tiers.filter((x) => deposited >= x.kho);
    const tier = reached.length ? reached[reached.length - 1] : null; // mốc cao nhất đã đạt
    const next = tiers.find((x) => deposited < x.kho) || null;        // mốc kế tiếp chưa đạt
    const maxMin = tier ? tier.maxMin : tiers[0].maxMin;
    const leftMin = Math.max(0, maxMin - converted);
    const per = RULES.FUN_MINUTES_PER_MUFFIN;
    const li = state.loan ? loanInfo(state, today) : null;
    return {
      deposited: deposited, needKho: RULES.DAILY_KHO_MIN, khoOk: deposited >= RULES.DAILY_KHO_MIN,
      tier: tier, next: next, goalKho: next ? next.kho : tiers[tiers.length - 1].kho, // goalKho: mốc đang nhắm tới (hết mốc thì là mốc cuối)
      converted: converted, maxMin: maxMin, leftMin: leftMin, half: half,
      lateLock: !!(li && li.overdue), // nợ quá hạn: khoá đổi phút
      maxMuffin: Math.min(state.muffin, Math.floor(leftMin / per)), // số Muffin còn đổi được hôm nay
    };
  }

  // Đổi Muffin thường → phút giải trí (Kho không dùng được ở đây)
  function convertFun(state, amount, ctx) {
    if (!Number.isInteger(amount) || amount <= 0) return fail('Số Muffin phải là số nguyên dương.');
    const info = funConvertInfo(state, dateKey(ctx.now));
    if (info.lateLock) return fail('Nợ đã quá hạn: khoá đổi phút giải trí tới khi trả xong.');
    if (!info.khoOk) return fail('Hôm nay cần gửi đủ ' + info.needKho + ' Muffin vào Kho trước khi đổi phút (đã gửi ' + info.deposited + '/' + info.needKho + ').');
    if (amount > state.muffin) return fail('Bạn chỉ có ' + state.muffin + ' Muffin thường (Muffin trong Kho không đổi ra phút được).');
    const minutes = amount * RULES.FUN_MINUTES_PER_MUFFIN;
    if (minutes > info.leftMin) {
      return fail(info.leftMin <= 0
        ? 'Hôm nay đã đổi đủ ' + info.maxMin + ' phút giải trí. Mai đổi tiếp nhé.'
        : 'Mỗi ngày chỉ đổi tối đa ' + info.maxMin + ' phút. Hôm nay còn đổi được ' + info.leftMin + ' phút (' + Math.floor(info.leftMin / RULES.FUN_MINUTES_PER_MUFFIN) + ' Muffin).');
    }
    const s = clone(state);
    s.muffin -= amount; s.fun += minutes;
    const entry = baseEntry('convert', ctx); entry.amount = amount; entry.minutes = minutes;
    const day = ensureDay(s, entry.date);
    day.spent += amount;
    day.conv = (day.conv || 0) + minutes;
    pushLog(s, entry);
    return ok(s, entry);
  }

  // Xem trước khi mua: trừ Kho trước, thiếu thì trừ thêm Muffin thường
  function purchasePreview(state, itemId) {
    const it = ITEM[itemId];
    if (!it) return { can: false, fromKho: 0, fromMuffin: 0, short: 0 };
    const fromKho = Math.min(state.kho, it.price);
    const fromMuffin = it.price - fromKho;
    const short = Math.max(0, fromMuffin - state.muffin);
    const held = itemId === RULES.MANGO.ITEM && (state.inventory[itemId] || 0) >= RULES.MANGO.MAX_HOLD; // Xoài: dùng xong mới mua tiếp
    return { can: short === 0 && !held, held: held, fromKho: fromKho, fromMuffin: fromMuffin, short: short, price: it.price };
  }

  function buyItem(state, itemId, ctx) {
    const it = ITEM[itemId];
    if (!it) return fail('Không có món này.');
    const p = purchasePreview(state, itemId);
    if (p.held) return fail('Đang có 1 quả xoài, dùng xong mới mua tiếp.');
    if (!p.can) return fail('Thiếu ' + p.short + ' Muffin để đổi "' + it.name + '".');
    const s = clone(state);
    s.kho -= p.fromKho; s.muffin -= p.fromMuffin;
    s.inventory[itemId] = (s.inventory[itemId] || 0) + 1;
    const entry = baseEntry('buy', ctx);
    entry.item = itemId; entry.fromKho = p.fromKho; entry.fromMuffin = p.fromMuffin;
    if (s.heo && s.heo.item === itemId) { entry.heoDone = clone(s.heo); s.heo = null; } // mua đúng món đang nuôi Heo Đất
    ensureDay(s, entry.date).spent += it.price;
    pushLog(s, entry);
    return ok(s, entry);
  }

  function useItem(state, itemId, ctx) {
    if (!ITEM[itemId]) return fail('Không có món này.');
    if (!(state.inventory[itemId] > 0)) return fail('Bạn không còn "' + ITEM[itemId].bagName + '".');
    const mango = itemId === RULES.MANGO.ITEM;
    const today = dateKey(ctx.now);
    if (mango) { const why = mangoBlock(state, today); if (why) return fail(why); }
    const s = clone(state);
    s.inventory[itemId] -= 1;
    const entry = baseEntry('use', ctx); entry.item = itemId;
    if (mango) { s.dayStreak.mango.push(today); entry.mangoDay = today; }
    pushLog(s, entry);
    return ok(s, entry);
  }

  // Phân rã: { kho, muffin } nhận được nếu phân rã 1 món
  function salvageQuote(itemId) {
    const it = ITEM[itemId];
    if (!it) return { kho: 0, muffin: 0 };
    return { kho: Math.floor(it.price * RULES.SALVAGE.KHO_PCT / 100), muffin: Math.floor(it.price * RULES.SALVAGE.MUFFIN_PCT / 100) };
  }
  // to: 'kho' | 'muffin'
  function salvageItem(state, itemId, to, ctx) {
    const it = ITEM[itemId];
    if (!it) return fail('Không có món này.');
    if (to !== 'kho' && to !== 'muffin') return fail('Hãy chọn nhận vào Kho hay Muffin thường.');
    if (!(state.inventory[itemId] > 0)) return fail('Bạn không còn "' + it.bagName + '".');
    if (state.loan && state.loan.item === itemId) return fail('Đang nợ món "' + it.name + '", trả xong nợ mới phân rã được.');
    const amount = salvageQuote(itemId)[to];
    const s = clone(state);
    s.inventory[itemId] -= 1;
    const entry = baseEntry('salvage', ctx); entry.item = itemId; entry.to = to; entry.amount = amount;
    if (to === 'kho') {
      s.kho += amount;
      if (s.heo && s.kho >= ITEM[s.heo.item].price) { entry.heoDone = clone(s.heo); s.heo = null; } // Kho đủ giá thì Heo Đất xong
    } else {
      s.muffin += amount;
    }
    pushLog(s, entry);
    return ok(s, entry);
  }

  // app: id trong RULES.FUN_APPS (bắt buộc). Phút đã tiêu theo mục lưu ở days[ngày].funUse = { app: phút }.
  function spendFun(state, minutes, ctx, app) {
    if (!Number.isInteger(minutes) || minutes <= 0) return fail('Số phút phải là số nguyên dương.');
    if (minutes > state.fun) return fail('Quỹ giải trí chỉ còn ' + state.fun + ' phút.');
    if (!FUN_APP[app]) return fail('Hãy chọn mục giải trí.');
    const lim = funAppLimit(state, dateKey(ctx.now), app);
    if (lim.locked) return fail(lim.name + ' hôm nay đã dùng hết ' + lim.limit + ' phút.');
    if (minutes > lim.left) return fail(lim.name + ' hôm nay chỉ còn ' + lim.left + ' phút.');
    const s = clone(state);
    s.fun -= minutes;
    const entry = baseEntry('spendFun', ctx); entry.minutes = minutes; entry.app = app;
    const day = ensureDay(s, entry.date);
    day.funUse = day.funUse || {};
    day.funUse[app] = (day.funUse[app] || 0) + minutes;
    s.meta.lastFunApp = app;
    pushLog(s, entry);
    return ok(s, entry);
  }

  // Giới hạn trong ngày của 1 mục: { id, name, limit, used, left, locked }
  function funAppLimit(state, date, app) {
    const a = FUN_APP[app];
    const used = ((((state.days[date] || {}).funUse) || {})[app]) || 0;
    const left = Math.max(0, a.limit - used);
    return { id: a.id, name: a.name, limit: a.limit, used: used, left: left, locked: left === 0 };
  }
  // Giới hạn trong ngày của mọi mục, theo thứ tự RULES.FUN_APPS
  function funLimits(state, date) { return RULES.FUN_APPS.map((a) => funAppLimit(state, date, a.id)); }
  // Phút giải trí đã tiêu trong ngày theo mục, xếp giảm dần: { total, list: [{ id, name, minutes, limit, left, locked }] }
  function funUseInfo(state, date) {
    const use = ((state.days[date] || {}).funUse) || {};
    const list = RULES.FUN_APPS.filter((a) => use[a.id] > 0).map((a) => {
      const l = funAppLimit(state, date, a.id);
      return { id: a.id, name: a.name, minutes: use[a.id], limit: l.limit, left: l.left, locked: l.locked };
    });
    list.sort((a, b) => b.minutes - a.minutes);
    return { total: list.reduce((n, x) => n + x.minutes, 0), list: list };
  }

  /* ================================================================
   * TĂNG TỐC MUA ĐỒ: Heo Đất, Ứng Trước, Tuần Cày
   * ================================================================ */

  // Cộng Muffin kiếm được. Đang nợ thì 50% tự trả nợ (đếm cộng dồn để số lẻ không bị mất).
  // Ghi vào entry: loanId, loanPay. Trả hết nợ thì đóng khoản nợ.
  function earn(s, amount, entry, date) {
    if (!(amount > 0)) return 0;
    const L = s.loan;
    let pay = 0;
    if (L) {
      const share = RULES.LOAN.REPAY_SHARE;
      const before = Math.floor(L.earned * share);
      L.earned += amount;
      pay = Math.min(Math.floor(L.earned * share) - before, loanOwed(L, date));
      L.paid += pay;
      entry.loanId = L.id; entry.loanPay = pay;
      if (pay) { const d = ensureDay(s, date); d.loanPaid = (d.loanPaid || 0) + pay; }
      if (loanOwed(L, date) <= 0) closeLoan(s, date, entry);
    }
    s.muffin += amount - pay;
    return pay;
  }
  // Trừ lại Muffin đã kiếm (hoàn tác). Trả về thông báo lỗi hoặc null.
  function unearn(s, amount, e) {
    const pay = e.loanPay || 0;
    const L = s.loan && s.loan.id === e.loanId ? s.loan : null;
    if (pay && !L) return 'Một phần Muffin này đã dùng trả xong khoản nợ, không hoàn tác được.';
    const keep = Math.max(0, amount - pay);
    if (s.muffin < keep) return 'Cần trừ lại ' + keep + ' Muffin thường nhưng chỉ còn ' + s.muffin + ' (đã tiêu hoặc gửi Kho).';
    if (L) {
      L.earned = Math.max(0, L.earned - amount);
      L.paid = Math.max(0, L.paid - pay);
      if (pay) clampDown(ensureDay(s, e.date), 'loanPaid', pay);
    }
    s.muffin -= keep;
    return null;
  }

  /* ---------- Heo Đất ---------- */
  function startHeo(state, itemId, ctx) {
    const it = ITEM[itemId];
    if (!it) return fail('Không có món này.');
    if (it.group === 'special') return fail('Món Đặc biệt không nuôi Heo Đất được.');
    if (state.heo) return fail('Đang nuôi Heo Đất cho "' + ITEM[state.heo.item].name + '".');
    if (state.loan) return fail('Đang nợ: trả xong nợ mới nuôi Heo Đất được.');
    if (state.kho >= it.price) return fail('Kho đã đủ mua "' + it.name + '" rồi.');
    const s = clone(state);
    const entry = baseEntry('heoStart', ctx); entry.item = itemId;
    s.heo = { id: entry.id, item: itemId, start: entry.date, bonus: 0 };
    pushLog(s, entry);
    return ok(s, entry);
  }
  function cancelHeo(state, ctx) {
    if (!state.heo) return fail('Không có Heo Đất nào.');
    const s = clone(state);
    const take = s.heo.bonus;
    if (s.kho < take) return fail('Kho còn thiếu ' + (take - s.kho) + ' Muffin để trả lại thưởng Heo Đất. Gửi thêm vào Kho rồi huỷ.');
    const entry = baseEntry('heoCancel', ctx); entry.heo = clone(s.heo); entry.take = take;
    s.kho -= take; s.heo = null;
    pushLog(s, entry);
    return ok(s, entry);
  }
  // { item, price, kho, need, bonus, pct } hoặc null
  function heoInfo(state) {
    const h = state.heo;
    if (!h) return null;
    const it = ITEM[h.item];
    return { id: h.id, item: h.item, name: it.name, price: it.price, kho: state.kho, need: Math.max(0, it.price - state.kho), bonus: h.bonus, start: h.start, pct: RULES.HEO.BONUS_PCT };
  }

  /* ---------- Ứng Trước ---------- */
  // Phạt quá hạn: mỗi tuần (kể cả tuần chưa trọn) +5% khoản nợ ban đầu
  function loanPenalty(L, date) {
    const over = daysBetween(L.due, date);
    if (over <= 0) return 0;
    return Math.ceil(L.total * RULES.LOAN.LATE_PCT_PER_WEEK / 100) * Math.ceil(over / 7);
  }
  function loanOwed(L, date) { return Math.max(0, L.total + loanPenalty(L, date) - L.paid); }
  // Lãi của kỳ hạn thứ i (đã tính giảm 1 bậc nếu lần trước trả đúng hạn)
  function loanPct(state, i) {
    const T = RULES.LOAN.TERMS;
    if (!(state.credit && state.credit.discount)) return T[i].pct;
    return i > 0 ? T[i - 1].pct : 0;
  }
  // Tình trạng ứng trước một món: { can, reason, short, minKho, terms:[{days, pct, interest, total, due}] }
  function loanQuote(state, itemId, today) {
    const it = ITEM[itemId];
    const minKho = Math.ceil(it.price * RULES.LOAN.MIN_KHO_RATIO);
    const short = Math.max(0, it.price - state.kho);
    const ban = state.credit && state.credit.banUntil && today < state.credit.banUntil ? state.credit.banUntil : null;
    let reason = null;
    if (it.group === 'special') reason = 'Món Đặc biệt không ứng trước được.';
    else if (state.loan) reason = 'Đang có một khoản nợ, trả xong mới ứng tiếp được.';
    else if (ban) reason = 'Lần trước trả trễ hạn: tới ' + ban.slice(8, 10) + '/' + ban.slice(5, 7) + ' mới được ứng lại.';
    else if (state.kho >= it.price) reason = 'Kho đã đủ mua món này rồi.';
    else if (state.kho < minKho) reason = 'Kho cần từ ' + minKho + ' (nửa giá) mới ứng trước được, còn thiếu ' + (minKho - state.kho) + '.';
    const terms = RULES.LOAN.TERMS.map((t, i) => {
      const pct = loanPct(state, i);
      const interest = Math.ceil(short * pct / 100);
      return { days: t.days, pct: pct, interest: interest, total: short + interest, due: addDays(today, t.days), perDay: Math.ceil((short + interest) / t.days) }; // perDay: trung bình mỗi ngày để trả hết đúng hạn
    });
    return { can: !reason, reason: reason, short: short, minKho: minKho, price: it.price, terms: terms, discount: !!(state.credit && state.credit.discount) };
  }
  function takeLoan(state, itemId, termIdx, ctx) {
    if (!ITEM[itemId]) return fail('Không có món này.');
    const today = dateKey(ctx.now);
    const q = loanQuote(state, itemId, today);
    if (!q.can) return fail(q.reason);
    const t = q.terms[termIdx];
    if (!t) return fail('Hãy chọn kỳ hạn.');
    const s = clone(state);
    const entry = baseEntry('loan', ctx);
    entry.item = itemId; entry.fromKho = s.kho; entry.credit = clone(s.credit || {});
    if (s.heo) { entry.heoDone = clone(s.heo); s.heo = null; } // Kho dùng hết cho món này nên Heo Đất xong
    s.loan = { id: entry.id, item: itemId, fromKho: s.kho, short: q.short, pct: t.pct, days: t.days, start: today, due: t.due, total: t.total, paid: 0, earned: 0 };
    entry.total = t.total; entry.due = t.due; entry.days = t.days; entry.pct = t.pct;
    s.credit = { discount: false, banUntil: (s.credit && s.credit.banUntil) || null };
    s.kho = 0;
    s.inventory[itemId] = (s.inventory[itemId] || 0) + 1;
    ensureDay(s, today).spent += entry.fromKho;
    pushLog(s, entry);
    return ok(s, entry);
  }
  // Trả thêm bằng Muffin thường
  function payLoan(state, amount, ctx) {
    if (!state.loan) return fail('Không có khoản nợ nào.');
    if (!Number.isInteger(amount) || amount <= 0) return fail('Số Muffin phải là số nguyên dương.');
    if (amount > state.muffin) return fail('Bạn chỉ có ' + state.muffin + ' Muffin thường.');
    const today = dateKey(ctx.now);
    const owe = loanOwed(state.loan, today);
    if (amount > owe) return fail('Chỉ còn nợ ' + owe + ' Muffin.');
    const s = clone(state);
    const entry = baseEntry('loanPay', ctx); entry.amount = amount; entry.loanId = s.loan.id;
    s.muffin -= amount; s.loan.paid += amount;
    const d = ensureDay(s, today); d.loanPaid = (d.loanPaid || 0) + amount;
    if (loanOwed(s.loan, today) <= 0) closeLoan(s, today, entry);
    pushLog(s, entry);
    return ok(s, entry);
  }
  // Trả xong: đúng hạn → lần sau giảm lãi 1 bậc; trễ → cấm ứng BAN_DAYS ngày
  function closeLoan(s, date, entry) {
    const onTime = date <= s.loan.due;
    entry.loanClosed = { item: s.loan.item, onTime: onTime };
    s.credit = onTime ? { discount: true, banUntil: (s.credit && s.credit.banUntil) || null } : { discount: false, banUntil: addDays(date, RULES.LOAN.BAN_DAYS) };
    s.loan = null;
  }
  // { item, name, total, penalty, paid, owed, due, daysLeft, overdue, pct, days, start }
  function loanInfo(state, today) {
    const L = state.loan;
    if (!L) return null;
    const pen = loanPenalty(L, today);
    const owed = loanOwed(L, today);
    return { id: L.id, item: L.item, name: ITEM[L.item].name, total: L.total, penalty: pen, paid: L.paid, owed: owed, due: L.due, start: L.start,
      daysLeft: daysBetween(today, L.due), overdue: today > L.due && owed > 0, pct: L.pct, days: L.days };
  }

  /* ---------- Tuần Cày ---------- */
  function startSprint(state, ctx) {
    const S = RULES.SPRINT;
    if (state.sprint) return fail('Đang có Tuần Cày rồi.');
    if (state.muffin < S.DEPOSIT) return fail('Cần ' + S.DEPOSIT + ' Muffin thường để đặt cọc (đang có ' + state.muffin + ').');
    const s = clone(state);
    const entry = baseEntry('sprintStart', ctx);
    s.muffin -= S.DEPOSIT;
    s.sprint = { id: entry.id, start: entry.date, end: addDays(entry.date, S.DAYS - 1), acc: 0 };
    pushLog(s, entry);
    return ok(s, entry);
  }
  // { start, end, idx (ngày thứ mấy, 1..7), days:[{date, home, status: ok|miss|today|future}], failed, finished, allOk }
  function sprintInfo(state, today) {
    const sp = state.sprint;
    if (!sp) return null;
    const S = RULES.SPRINT;
    const days = [];
    for (let i = 0; i < S.DAYS; i++) {
      const d = addDays(sp.start, i);
      const home = (state.days[d] && state.days[d].home) || 0;
      const status = home >= S.MIN_HOME ? 'ok' : d < today ? 'miss' : d === today ? 'today' : 'future';
      days.push({ date: d, home: home, status: status });
    }
    const failed = days.some((x) => x.status === 'miss');
    return { id: sp.id, start: sp.start, end: sp.end, idx: Math.min(S.DAYS, daysBetween(sp.start, today) + 1), days: days,
      failed: failed, finished: today > sp.end, allOk: days.every((x) => x.status === 'ok'), min: S.MIN_HOME, deposit: S.DEPOSIT, bonus: S.BONUS };
  }
  // Hết 7 ngày thì nhận kết quả: đủ cả 7 ngày → nhận lại cọc + thưởng; hụt → mất cọc
  function claimSprint(state, ctx) {
    const S = RULES.SPRINT;
    const today = dateKey(ctx.now);
    const si = sprintInfo(state, today);
    if (!si) return fail('Không có Tuần Cày nào.');
    if (!si.finished) return fail('Tuần Cày chưa hết, tới ' + si.end.slice(8, 10) + '/' + si.end.slice(5, 7) + ' mới xong.');
    const s = clone(state);
    const entry = baseEntry('sprintEnd', ctx);
    entry.sprint = clone(s.sprint); entry.win = si.allOk ? 1 : 0;
    s.sprint = null;
    if (si.allOk) {
      entry.bonus = S.BONUS;
      s.muffin += S.DEPOSIT; // trả lại cọc
      ensureDay(s, today).earned += S.BONUS;
      earn(s, S.BONUS, entry, today);
    }
    pushLog(s, entry);
    return ok(s, entry);
  }

  // Bản trước v1.20 không lưu entry.bonus, lúc đó thưởng là 30
  function sprintBonus(e) { return e.bonus != null ? e.bonus : 30; }

  /* ---------- Hộp Huyền Thoại ---------- */
  // Hộp tính theo từng ngày: đủ HOME_MINUTES_PER_DAY phút ở nhà trong ngày `today` và chưa mở hôm đó.
  function boxInfo(state, today) {
    const per = RULES.BOX.HOME_MINUTES_PER_DAY;
    const day = state.days[today || dateKey(Date.now())] || {};
    const home = day.home || 0;
    const opened = !!day.box;
    const ready = home >= per && !opened;
    return { per: per, home: home, progress: Math.min(home, per), opened: opened, ready: ready, available: ready ? 1 : 0, left: Math.max(0, per - home) };
  }

  // Chọn phần thưởng theo weight với số ngẫu nhiên r ∈ [0,1)
  function pickBoxReward(r) {
    const list = RULES.BOX.REWARDS;
    const total = list.reduce((t, x) => t + x.weight, 0);
    let x = r * total;
    for (let i = 0; i < list.length; i++) {
      if (x < list[i].weight) return list[i].muffin;
      x -= list[i].weight;
    }
    return list[list.length - 1].muffin;
  }

  // Ngày của hộp đang xét: hôm nay, trừ khi trong khung 0h-1:30 hộp hôm qua đủ phút mà chưa mở (và hộp hôm nay chưa sẵn)
  function boxDay(state, now) {
    const t = dateKey(now), y = lateYesterday(now);
    if (y && boxInfo(state, y).ready && !boxInfo(state, t).ready) return y;
    return t;
  }

  function openBox(state, ctx) {
    const today = boxDay(state, ctx.now);
    const bi = boxInfo(state, today);
    if (bi.opened) return fail('Hôm nay đã mở hộp rồi. Mai quay lại nhé.');
    if (!bi.ready) return fail('Học ở nhà đủ ' + bi.per + ' phút hôm nay mới mở được hộp (còn ' + bi.left + ' phút).');
    const s = clone(state);
    const reward = pickBoxReward(ctx.rand != null ? ctx.rand : Math.random());
    s.boxOpened += 1;
    const entry = baseEntry('box', ctx); entry.reward = reward;
    if (entry.date !== today) { entry.date = today; entry.late = 1; }
    earn(s, reward, entry, entry.date);
    const day = ensureDay(s, entry.date);
    day.earned += reward; day.box = 1;
    pushLog(s, entry);
    return ok(s, entry);
  }

  /* ---------- Chuỗi ---------- */
  // Đếm chuỗi liên tiếp kết thúc ở hôm nay (nếu hôm nay đã đạt) hoặc hôm qua.
  // Hôm nay chưa đạt thì chuỗi vẫn còn (chưa đứt) cho tới hết ngày.
  // skip(d): ngày nối chuỗi nhưng không cộng (ngày Xoài). days: các ngày được đếm, mới nhất trước.
  function countRun(qualified, today, skip) {
    const pass = (d) => qualified(d) || (!!skip && skip(d));
    const todayDone = qualified(today);
    let d = pass(today) ? today : addDays(today, -1);
    const days = [];
    for (let i = 0; i < 100000 && pass(d); i++) { if (qualified(d)) days.push(d); d = addDays(d, -1); }
    return { count: days.length, todayDone: todayDone, runStart: days.length ? days[days.length - 1] : null, days: days };
  }
  function anchorCovers(anchor, d) {
    if (!anchor || !(anchor.count > 0)) return false;
    const diff = daysBetween(d, anchor.endDate); // endDate - d
    return diff >= 0 && diff < anchor.count;
  }

  function streakMin(state) {
    const v = state.settings && state.settings.streakMin;
    return Number.isInteger(v) && v > 0 ? v : RULES.STREAK_MIN_MINUTES;
  }
  // Phút được tính cho Chuỗi ngày của ngày d: từ streakHomeFrom chỉ tính Học ở nhà, trước đó tính tổng mọi loại
  function streakMinutes(state, d) {
    const day = state.days[d];
    if (!day) return 0;
    const from = state.settings && state.settings.streakHomeFrom;
    return from && d < from ? dayTotal(day) : (day.home || 0);
  }
  // Ngưỡng áp dụng cho ngày d: ngày nằm trong một mốc cũ thì dùng ngưỡng cũ, còn lại dùng ngưỡng hiện tại
  function streakMinFor(state, d) {
    const hist = state.settings && state.settings.streakMinHist;
    if (Array.isArray(hist)) {
      for (let i = 0; i < hist.length; i++) {
        const h = hist[i];
        if (h && d <= h.until && Number.isInteger(h.min) && h.min > 0) return h.min;
      }
    }
    return streakMin(state);
  }
  // Đổi ngưỡng Chuỗi ngày: áp dụng từ hôm nay, ngày trước đó giữ ngưỡng cũ
  function setStreakMin(state, min, today) {
    if (!Number.isInteger(min) || min <= 0 || min > 1440) return fail('Ngưỡng phải từ 1 đến 1440 phút.');
    const s = clone(state);
    if (!s.settings || typeof s.settings !== 'object') s.settings = {};
    const cur = streakMin(s);
    if (min === cur) return ok(s);
    const hist = Array.isArray(s.settings.streakMinHist) ? s.settings.streakMinHist : [];
    const until = addDays(today, -1);
    const last = hist[hist.length - 1];
    if (!last || last.until < until) hist.push({ until: until, min: cur });
    s.settings.streakMinHist = hist;
    s.settings.streakMin = min;
    return ok(s);
  }

  // Ngày d đủ điều kiện Chuỗi ngày (đủ phút hoặc nằm trong chuỗi khai ban đầu)
  function dayQualified(state, d) {
    return streakMinutes(state, d) >= streakMinFor(state, d) || anchorCovers(state.dayStreak && state.dayStreak.anchor, d);
  }

  /* ---------- Xoài cứu chuỗi ---------- */
  function mangoDays(state) { const m = state.dayStreak && state.dayStreak.mango; return Array.isArray(m) ? m : []; }
  function isMangoDay(state, d) { return mangoDays(state).indexOf(d) >= 0; }
  // Thứ Hai của tuần chứa ngày d
  function weekStart(d) { return addDays(d, -((new Date(Date.parse(d + 'T00:00:00Z')).getUTCDay() + 6) % 7)); }
  // Lý do không cứu được ngày d bằng Xoài (null = cứu được)
  function mangoBlock(state, d) {
    if (dayQualified(state, d)) return 'Hôm nay đã đủ phút, không cần xoài.';
    if (isMangoDay(state, d)) return 'Hôm nay đã dùng xoài rồi.';
    const prev = addDays(d, -1);
    if (!dayQualified(state, prev) && !isMangoDay(state, prev)) return 'Chưa có chuỗi để cứu.';
    const w = weekStart(d);
    if (mangoDays(state).some((x) => weekStart(x) === w)) return 'Tuần này đã dùng xoài rồi, thứ Hai tuần sau mới dùng được.';
    return null;
  }
  // Tự ăn Xoài cho các ngày đã khoá (qua 1:30 sáng hôm sau) mà hụt ngưỡng.
  // Có ngày mới cần xét: trả state mới (cập nhật mangoChecked) kèm eaten = các ngày được cứu. Không có: null.
  function autoMango(state, ctx) {
    const c = addDays(dateKey(ctx.now), lateYesterday(ctx.now) ? -2 : -1); // ngày cuối không còn ghi bù được
    const ds = state.dayStreak || {};
    let from = ds.mangoChecked ? addDays(ds.mangoChecked, 1) : c; // lần đầu: chỉ xét ngày vừa khoá, không cứu ngược
    if (from > c) return null;
    if (daysBetween(from, c) > 60) from = addDays(c, -60); // lâu không mở app: chỉ xét 60 ngày gần nhất
    const s = clone(state);
    const id = RULES.MANGO.ITEM, eaten = [];
    for (let d = from; d <= c && s.inventory[id] > 0; d = addDays(d, 1)) {
      if (mangoBlock(s, d)) continue;
      s.inventory[id] -= 1;
      s.dayStreak.mango.push(d);
      eaten.push(d);
      const entry = baseEntry('mangoAuto', ctx); entry.id += '_' + d; entry.day = d;
      pushLog(s, entry);
    }
    s.dayStreak.mangoChecked = c;
    return { ok: true, state: s, eaten: eaten };
  }
  function dropMangoDay(s, d) { const m = mangoDays(s), i = m.indexOf(d); if (i >= 0) m.splice(i, 1); }

  // Số Chu Kì đã hoàn thành trong lịch sử: mỗi đoạn chuỗi liên tiếp dài L ngày cho floor(L / 75) Chu Kì
  function completedCycles(state) {
    const N = RULES.DAY_STREAK_CYCLE_DAYS;
    const set = {};
    Object.keys(state.days).forEach((d) => { if (streakMinutes(state, d) >= streakMinFor(state, d)) set[d] = true; });
    const a = state.dayStreak && state.dayStreak.anchor;
    if (a && a.count > 0) for (let i = 0; i < a.count; i++) set[addDays(a.endDate, -i)] = true;
    mangoDays(state).forEach((d) => { if (!set[d]) set[d] = 'x'; }); // ngày Xoài: nối chuỗi, không đếm
    const list = Object.keys(set).sort();
    let total = 0, len = 0, prev = null;
    list.forEach((d) => {
      const next = prev && addDays(prev, 1) === d;
      if (set[d] === 'x') len = next ? len : 0;
      else { len = next ? len + 1 : 1; if (len % N === 0) total++; }
      prev = d;
    });
    return total;
  }

  /**
   * Chuỗi Ngày: ngày được tính khi phút Học ở nhà >= ngưỡng (ngày trước streakHomeFrom: tổng phút).
   * Chuỗi chạy theo Chu Kì 75 ngày: ngày 76 quay về ngày 1 của chu kì mới.
   * Trả về:
   *   count     ngày thứ mấy trong chu kì hiện tại (0..75), dùng cho mốc thưởng
   *   runStart  ngày bắt đầu chu kì hiện tại (mốc đã nhận gắn với ngày này)
   *   total     tổng số ngày liên tiếp (không chia chu kì)
   *   cycles    Chu Kì = số lần đã đi hết 75 ngày từ trước tới nay (cả bản cũ)
   */
  function computeDayStreak(state, today) {
    const N = RULES.DAY_STREAK_CYCLE_DAYS;
    const anchor = state.dayStreak && state.dayStreak.anchor;
    const r = countRun((d) => dayQualified(state, d), today, (d) => isMangoDay(state, d));
    const idx = r.count > 0 ? Math.floor((r.count - 1) / N) : 0;
    return {
      count: r.count - idx * N,
      runStart: r.count ? r.days[r.count - 1 - idx * N] : null,
      todayMango: isMangoDay(state, today),
      total: r.count,
      fullRunStart: r.runStart,
      todayDone: r.todayDone,
      todayMinutes: streakMinutes(state, today),
      min: streakMinFor(state, today),
      cycles: ((state.dayStreak && state.dayStreak.cycleBase) || 0) + completedCycles(state),
    };
  }

  // Chuỗi Thói Quen của 1 thói quen
  function computeHabitStreak(habit, today) {
    const set = {};
    (habit.done || []).forEach((d) => { set[d] = true; });
    return countRun((d) => !!set[d] || anchorCovers(habit.anchor, d), today);
  }

  function claimKey(runStart, at) { return runStart + '|' + at; }

  // Thói quen kiểu Số lần
  function isCountHabit(h) { return !!h && h.kind === 'count'; }
  function habitCount(h) { return (h.done || []).length; }
  // Danh sách mốc Số lần: bảng cố định + các mốc lặp sau mốc cuối (tới mốc kế tiếp chưa đạt)
  function countMilestoneList(count) {
    const list = RULES.HABIT_COUNT_REWARDS.slice();
    const rp = RULES.HABIT_COUNT_REPEAT;
    for (let at = rp.after + rp.every; at <= Math.max(count, rp.after) + rp.every; at += rp.every) list.push({ at: at, reward: rp.reward });
    return list;
  }
  function countKey(at) { return 'c|' + at; }
  // Trạng thái 1 thói quen (2 kiểu): { kind, count, todayDone, ms: [{at, reward, status}] }
  function habitMilestones(habit, today) {
    if (isCountHabit(habit)) {
      const n = habitCount(habit);
      const claims = habit.claims || [];
      return {
        kind: 'count', count: n, todayDone: (habit.done || []).indexOf(today) >= 0,
        ms: countMilestoneList(n).map((m) => ({ at: m.at, reward: m.reward, status: claims.indexOf(countKey(m.at)) >= 0 ? 'claimed' : (n >= m.at ? 'ready' : 'locked') })),
      };
    }
    const st = computeHabitStreak(habit, today);
    return { kind: 'streak', count: st.count, todayDone: st.todayDone, streak: st, ms: milestoneStatus(RULES.HABIT_STREAK_REWARDS, st, habit.claims) };
  }

  // Trạng thái từng mốc: 'claimed' | 'ready' | 'locked'
  function milestoneStatus(list, streak, claims) {
    return list.map((m) => {
      const claimed = !!streak.runStart && claims.indexOf(claimKey(streak.runStart, m.at)) >= 0;
      return { at: m.at, reward: m.reward, status: claimed ? 'claimed' : (streak.count >= m.at ? 'ready' : 'locked') };
    });
  }

  // Trao phần thưởng: phút → Quỹ giải trí, món → Túi Đồ
  function grantReward(s, reward, choice) {
    if (reward.fun) { s.fun += reward.fun; return { fun: reward.fun }; }
    if (reward.muffin) return { muffin: reward.muffin }; // người gọi cộng bằng earn() sau khi có bản ghi
    let item = reward.item;
    if (reward.choice) {
      if (reward.choice.indexOf(choice) < 0) return null;
      const fm = /^fun(\d+)$/.exec(choice);
      if (fm) { const f = parseInt(fm[1], 10); s.fun += f; return { fun: f }; }
      const mm = /^muffin(\d+)$/.exec(choice);
      if (mm) return { muffin: parseInt(mm[1], 10) }; // người gọi cộng bằng earn()
      item = choice;
    }
    s.inventory[item] = (s.inventory[item] || 0) + 1;
    return { item: item };
  }

  function claimDayMilestone(state, at, today, ctx) {
    const m = RULES.DAY_STREAK_REWARDS.find((x) => x.at === at);
    if (!m) return fail('Không có mốc này.');
    const st = computeDayStreak(state, today);
    if (st.count < at) return fail('Chưa đạt mốc ' + at + ' ngày (đang ' + st.count + ').');
    const key = claimKey(st.runStart, at);
    if (state.dayStreak.claims.indexOf(key) >= 0) return fail('Mốc này đã nhận trong lượt chuỗi hiện tại.');
    const s = clone(state);
    const got = grantReward(s, m.reward);
    s.dayStreak.claims.push(key);
    const entry = baseEntry('claimDay', ctx);
    entry.at = at; entry.key = key; entry.got = got;
    if (got.muffin) { ensureDay(s, entry.date).earned += got.muffin; earn(s, got.muffin, entry, entry.date); }
    pushLog(s, entry);
    return ok(s, entry);
  }

  function claimHabitMilestone(state, habitId, at, choice, today, ctx) {
    const hi = state.habits.findIndex((h) => h.id === habitId);
    if (hi < 0) return fail('Không tìm thấy thói quen.');
    const hb = state.habits[hi];
    let m, key;
    if (isCountHabit(hb)) {
      const n = habitCount(hb);
      m = countMilestoneList(n).find((x) => x.at === at);
      if (!m) return fail('Không có mốc này.');
      if (n < at) return fail('Chưa đạt mốc ' + at + ' lần (đang ' + n + ').');
      key = countKey(at);
      if (hb.claims.indexOf(key) >= 0) return fail('Mốc này đã nhận rồi.');
    } else {
      m = RULES.HABIT_STREAK_REWARDS.find((x) => x.at === at);
      if (!m) return fail('Không có mốc này.');
      const st = computeHabitStreak(hb, today);
      if (st.count < at) return fail('Chưa đạt mốc ' + at + ' ngày (đang ' + st.count + ').');
      key = claimKey(st.runStart, at);
      if (hb.claims.indexOf(key) >= 0) return fail('Mốc này đã nhận trong lượt chuỗi hiện tại.');
    }
    if (m.reward.choice && m.reward.choice.indexOf(choice) < 0) return fail('Hãy chọn 1 phần thưởng.');
    const s = clone(state);
    const got = grantReward(s, m.reward, choice);
    s.habits[hi].claims.push(key);
    const entry = baseEntry('claimHabit', ctx);
    entry.habitId = habitId; entry.habitName = s.habits[hi].name; entry.at = at; entry.key = key; entry.got = got;
    if (isCountHabit(hb)) entry.kind = 'count';
    if (got.muffin) { ensureDay(s, entry.date).earned += got.muffin; earn(s, got.muffin, entry, entry.date); }
    pushLog(s, entry);
    return ok(s, entry);
  }

  /* ---------- Thói quen ---------- */
  function addHabit(state, name, ctx, kind) {
    const n = String(name || '').trim();
    if (!n) return fail('Hãy nhập tên thói quen.');
    if (n.length > 60) return fail('Tên thói quen tối đa 60 ký tự.');
    const s = clone(state);
    const h = { id: ctx.id || ('h' + ctx.now), name: n, createdAt: ctx.now, done: [], anchor: null, claims: [] };
    if (kind === 'count') h.kind = 'count';
    s.habits.push(h);
    return ok(s);
  }
  function renameHabit(state, habitId, name) {
    const n = String(name || '').trim();
    if (!n) return fail('Tên không được để trống.');
    const s = clone(state);
    const h = s.habits.find((x) => x.id === habitId);
    if (!h) return fail('Không tìm thấy thói quen.');
    h.name = n.slice(0, 60);
    return ok(s);
  }
  function removeHabit(state, habitId) {
    const s = clone(state);
    const before = s.habits.length;
    s.habits = s.habits.filter((h) => h.id !== habitId);
    if (s.habits.length === before) return fail('Không tìm thấy thói quen.');
    return ok(s);
  }
  // Đưa thói quen tới vị trí `to` (kéo thả trong tab Thói quen)
  function moveHabit(state, habitId, to) {
    const s = clone(state);
    const i = s.habits.findIndex((x) => x.id === habitId);
    if (i < 0) return fail('Không tìm thấy thói quen.');
    if (!(Number.isInteger(to) && to >= 0 && to < s.habits.length)) return fail('Vị trí không hợp lệ.');
    s.habits.splice(to, 0, s.habits.splice(i, 1)[0]);
    return ok(s);
  }
  // Tick / bỏ tick một ngày (hôm nay và HABIT_TICK_BACK_DAYS ngày trước)
  function toggleHabitDay(state, habitId, day, today) {
    const back = daysBetween(day, today);
    if (!(back >= 0 && back <= RULES.HABIT_TICK_BACK_DAYS)) return fail('Chỉ tick được ' + (RULES.HABIT_TICK_BACK_DAYS + 1) + ' ngày gần nhất.');
    const s = clone(state);
    const h = s.habits.find((x) => x.id === habitId);
    if (!h) return fail('Không tìm thấy thói quen.');
    const i = h.done.indexOf(day);
    if (i >= 0) h.done.splice(i, 1); else h.done.push(day);
    // giữ gọn: chỉ lưu 400 ngày gần nhất
    h.done.sort();
    if (h.done.length > 400 && !isCountHabit(h)) h.done = h.done.slice(-400);
    return ok(s);
  }

  /* ---------- Mục tiêu theo ngày ---------- */
  // Mỗi ngày có danh sách mục tiêu riêng (không giới hạn số mục). Sang ngày mới là danh sách mới, tick cũ không mang theo.
  // Hoàn thành đủ 10 mục tiêu trong ngày → tự cộng 2 Muffin thường; bỏ tick xuống dưới 10 thì trừ lại.
  // Sửa được mục tiêu của hôm nay và 6 ngày tới; chỉ tick được mục tiêu của hôm nay.
  // "Hôm nay" của mục tiêu do giao diện truyền vào, tính bằng goalDayKey (đổi ngày lúc 4h sáng).
  function goalsOf(state, date) { return (state.goalDays && state.goalDays[date]) || []; }
  function planDates(today) {
    const out = [];
    for (let i = 0; i < RULES.GOAL_PLAN_DAYS; i++) out.push(addDays(today, i));
    return out;
  }
  function checkPlanDate(date, today) {
    const diff = daysBetween(today, date);
    if (diff < 0) return 'Không sửa được mục tiêu của ngày đã qua.';
    if (diff >= RULES.GOAL_PLAN_DAYS) return 'Chỉ lên kế hoạch được tới ' + (RULES.GOAL_PLAN_DAYS - 1) + ' ngày tới.';
    return null;
  }
  function cleanText(text, max) { return String(text || '').replace(/\s+/g, ' ').trim().slice(0, max || 80); }
  function sameText(a, b) { return a.toLowerCase() === b.toLowerCase(); }

  // Thêm nhiều mục tiêu vào 1 ngày (bỏ qua mục trùng tên đã có trong ngày đó)
  function addGoals(state, date, texts, today, ctx) {
    const err = checkPlanDate(date, today);
    if (err) return fail(err);
    const s = clone(state);
    const list = s.goalDays[date] ? s.goalDays[date] : (s.goalDays[date] = []);
    let added = 0, dup = 0;
    (Array.isArray(texts) ? texts : [texts]).forEach((raw, i) => {
      const t = cleanText(raw);
      if (!t) return;
      if (list.some((g) => sameText(g.text, t))) { dup++; return; }
      list.push({ id: (ctx.id || ('g' + ctx.now)) + '_' + i, text: t, done: false });
      added++;
    });
    if (!list.length) delete s.goalDays[date];
    if (!added) return fail(dup ? 'Mục tiêu này đã có trong ngày.' : 'Hãy nhập tên mục tiêu.');
    const r = ok(s);
    r.added = added; r.dup = dup;
    return r;
  }
  function editGoal(state, date, goalId, text, today) {
    const err = checkPlanDate(date, today);
    if (err) return fail(err);
    const s = clone(state);
    const list = s.goalDays[date] || [];
    const g = list.find((x) => x.id === goalId);
    if (!g) return fail('Không tìm thấy mục tiêu.');
    const t = cleanText(text);
    if (!t) return removeGoal(state, date, goalId, today);
    g.text = t;
    return ok(s);
  }
  function removeGoal(state, date, goalId, today) {
    const err = checkPlanDate(date, today);
    if (err) return fail(err);
    const s = clone(state);
    const list = s.goalDays[date] || [];
    const i = list.findIndex((x) => x.id === goalId);
    if (i < 0) return fail('Không tìm thấy mục tiêu.');
    list.splice(i, 1);
    if (!list.length) delete s.goalDays[date];
    const b = settleGoalBonus(s, date, null);
    if (b.error) return fail(b.error);
    return ok(s);
  }
  function toggleGoal(state, date, goalId, today, ctx) {
    if (date !== today) return fail('Chỉ tick được mục tiêu của hôm nay.');
    const s = clone(state);
    const g = (s.goalDays[date] || []).find((x) => x.id === goalId);
    if (!g) return fail('Không tìm thấy mục tiêu.');
    g.done = !g.done;
    const b = settleGoalBonus(s, date, ctx);
    if (b.error) return fail(b.error);
    const r = ok(s, b.entry);
    r.bonus = b.gained ? b.gained : b.removed ? -b.removed : 0;
    return r;
  }
  // Số mốc thưởng đã nhận, suy từ tổng Muffin thưởng đã cộng trong ngày (các mốc cộng dồn theo thứ tự)
  function goalBonusLevel(got) {
    const tiers = RULES.GOAL_BONUS_TIERS;
    let level = 0, sum = 0;
    while (level < tiers.length && sum + tiers[level].muffin <= got) { sum += tiers[level].muffin; level++; }
    return level;
  }
  // Thông tin thưởng mục tiêu của 1 ngày.
  // need/reward: mốc kế tiếp chưa nhận (hết mốc thì là mốc cuối, reward 0); total: tổng Muffin tối đa trong ngày
  function goalBonusInfo(state, date) {
    const tiers = RULES.GOAL_BONUS_TIERS;
    const done = goalsOf(state, date).filter((g) => g.done).length;
    const got = (state.days[date] && state.days[date].goalBonus) || 0;
    const level = goalBonusLevel(got);
    const next = tiers[level] || null;
    return {
      done: done, got: got, level: level, tiers: tiers,
      need: next ? next.count : tiers[tiers.length - 1].count,
      reward: next ? next.muffin : 0,
      prev: level > 0 ? tiers[level - 1].count : 0,
      total: tiers.reduce((n, x) => n + x.muffin, 0),
    };
  }
  // Đủ số mục của mốc kế tiếp → cộng thưởng mốc đó (mỗi mốc 1 lần/ngày, có bản ghi riêng).
  // Bỏ tick xuống dưới mốc đã nhận → trừ lại thưởng của mốc đó và bỏ bản ghi.
  function settleGoalBonus(s, date, ctx) {
    const tiers = RULES.GOAL_BONUS_TIERS;
    let info = goalBonusInfo(s, date);
    let gained = 0, removed = 0, entry = null;
    while (ctx && info.level < tiers.length && info.done >= tiers[info.level].count) {
      const t = tiers[info.level];
      const day = ensureDay(s, date);
      day.earned += t.muffin; day.goalBonus = (day.goalBonus || 0) + t.muffin;
      entry = baseEntry('goalBonus', ctx); entry.date = date; entry.amount = t.muffin; entry.tier = t.count;
      if (gained) entry.id += '_' + t.count;
      earn(s, t.muffin, entry, date);
      pushLog(s, entry);
      gained += t.muffin;
      info = goalBonusInfo(s, date);
    }
    while (info.level > 0 && info.done < tiers[info.level - 1].count) {
      const t = tiers[info.level - 1];
      let li = -1;
      for (let i = s.log.length - 1; i >= 0; i--) {
        const e = s.log[i];
        if (e.type === 'goalBonus' && e.date === date && (e.tier || RULES.GOAL_BONUS_COUNT) === t.count) { li = i; break; }
      }
      const err = unearn(s, t.muffin, li >= 0 ? s.log[li] : {});
      if (err) return { error: 'Thưởng ' + t.muffin + ' Muffin của mục tiêu hôm nay đã được dùng, không bỏ tick được.' };
      const day = ensureDay(s, date);
      clampDown(day, 'earned', t.muffin); clampDown(day, 'goalBonus', t.muffin);
      if (li >= 0) s.log.splice(li, 1);
      removed += t.muffin;
      info = goalBonusInfo(s, date);
    }
    return { entry: entry, gained: gained, removed: removed };
  }
  // Chép tên các mục tiêu từ một ngày sang ngày khác (không chép dấu tick)
  function copyGoals(state, fromDate, toDate, today, ctx) {
    const texts = goalsOf(state, fromDate).map((g) => g.text);
    if (!texts.length) return fail('Ngày đó không có mục tiêu để chép.');
    return addGoals(state, toDate, texts, today, ctx);
  }
  // Dọn mục tiêu cũ hơn 60 ngày cho gọn bộ nhớ
  function pruneGoalDays(state, today) {
    const old = Object.keys(state.goalDays || {}).filter((d) => daysBetween(d, today) > 60);
    if (!old.length) return state;
    const s = clone(state);
    old.forEach((d) => { delete s.goalDays[d]; });
    return s;
  }

  /* ---------- Kho nhiệm vụ ---------- */
  // Thêm nhiều nhiệm vụ một lúc (mỗi dòng 1 nhiệm vụ), bỏ dòng trống và dòng trùng
  function addTasks(state, texts, ctx) {
    const s = clone(state);
    let added = 0, dup = 0;
    const lines = Array.isArray(texts) ? texts : String(texts || '').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const t = cleanText(lines[i]);
      if (!t) continue;
      if (s.tasks.some((x) => sameText(x.text, t))) { dup++; continue; }
      if (s.tasks.length >= RULES.TASK_BANK_MAX) return fail('Kho nhiệm vụ tối đa ' + RULES.TASK_BANK_MAX + ' mục.');
      s.tasks.push({ id: (ctx.id || ('t' + ctx.now)) + '_' + i, text: t });
      added++;
    }
    if (!added) return fail(dup ? 'Các nhiệm vụ này đã có trong kho.' : 'Hãy nhập ít nhất 1 nhiệm vụ.');
    const r = ok(s);
    r.added = added; r.dup = dup;
    return r;
  }
  function editTask(state, taskId, text) {
    const t = cleanText(text);
    if (!t) return fail('Tên nhiệm vụ không được để trống.');
    const s = clone(state);
    const x = s.tasks.find((k) => k.id === taskId);
    if (!x) return fail('Không tìm thấy nhiệm vụ.');
    if (s.tasks.some((k) => k.id !== taskId && sameText(k.text, t))) return fail('Kho đã có nhiệm vụ này.');
    x.text = t;
    return ok(s);
  }
  function removeTask(state, taskId) {
    const s = clone(state);
    const n = s.tasks.length;
    s.tasks = s.tasks.filter((k) => k.id !== taskId);
    if (s.tasks.length === n) return fail('Không tìm thấy nhiệm vụ.');
    return ok(s);
  }
  // Đưa nhiệm vụ từ Kho vào mục tiêu của một ngày (nhiệm vụ vẫn ở lại trong Kho để dùng lại)
  function addTasksToDay(state, taskIds, date, today, ctx) {
    const texts = taskIds.map((id) => (state.tasks.find((k) => k.id === id) || {}).text).filter(Boolean);
    if (!texts.length) return fail('Hãy chọn ít nhất 1 nhiệm vụ.');
    return addGoals(state, date, texts, today, ctx);
  }

  /* ================================================================
   * HOÀN TÁC / XÓA BẢN GHI: tự cộng hoặc trừ lại điểm
   * ================================================================ */
  function revertOn(s, e) {
    switch (e.type) {
      case 'log': {
        const sp = e.sprint ? s.sprint : null;
        if (e.sprint && (!sp || sp.id !== e.sprint)) return 'Tuần Cày của lần ghi này đã kết thúc, không hoàn tác được.';
        const rate = sp ? RULES.SPRINT.HOME_RATE : RULES.MINUTES_PER_MUFFIN[e.cat];
        const acc = sp ? sp.acc : s.acc[e.cat];
        const newAcc = Math.max(0, acc - e.minutes);
        const loss = Math.floor(acc / rate) - Math.floor(newAcc / rate);
        const day = ensureDay(s, e.date);
        if (e.cat === 'home' && day.box && (day.home || 0) - e.minutes < RULES.BOX.HOME_MINUTES_PER_DAY) return 'Số phút này đã dùng để mở Hộp Huyền Thoại. Hãy hoàn tác lần mở hộp trước.';
        const err = unearn(s, loss, e);
        if (err) return err;
        if (sp) sp.acc = newAcc; else s.acc[e.cat] = newAcc;
        clampDown(day, e.cat, e.minutes);
        clampDown(day, 'earned', loss);
        return null;
      }
      case 'deposit': {
        const bonus = e.bonus || 0;
        if (bonus && !e.heoDone && !(s.heo && s.heo.id === e.heoId)) return 'Heo Đất của lần gửi này đã kết thúc, không hoàn tác được.';
        if (e.heoDone && (s.heo || s.loan)) return 'Heo Đất của lần gửi này đã xong và đang có Heo Đất hoặc khoản nợ khác, không hoàn tác được.';
        const total = e.amount + bonus;
        if (s.kho < total) return 'Kho chỉ còn ' + s.kho + ' Muffin, không đủ để rút lại ' + total + '.';
        const dd = s.days[e.date] || {};
        const after = Object.assign({}, s, { days: Object.assign({}, s.days, { [e.date]: Object.assign({}, dd, { deposited: Math.max(0, (dd.deposited || 0) - e.amount) }) }) });
        const fa = funConvertInfo(after, e.date);
        if ((dd.conv || 0) > 0 && (!fa.khoOk || (dd.conv || 0) > fa.maxMin)) return 'Số phút giải trí đã đổi hôm đó cần mốc Kho này. Hãy hoàn tác lần đổi phút trước.';
        s.kho -= total; s.muffin += e.amount;
        if (e.heoDone) s.heo = clone(e.heoDone);
        if (bonus && s.heo) s.heo.bonus = Math.max(0, s.heo.bonus - bonus);
        clampDown(ensureDay(s, e.date), 'deposited', e.amount);
        return null;
      }
      case 'convert': {
        if (s.fun < e.minutes) return 'Quỹ giải trí chỉ còn ' + s.fun + ' phút, không đủ trừ lại ' + e.minutes + ' phút.';
        s.fun -= e.minutes; s.muffin += e.amount;
        const day = ensureDay(s, e.date);
        clampDown(day, 'spent', e.amount);
        clampDown(day, 'conv', e.minutes);
        return null;
      }
      case 'buy':
        if (!(s.inventory[e.item] > 0)) return 'Món "' + ITEM[e.item].bagName + '" đã được dùng, không hoàn tác được.';
        if (e.heoDone && (s.heo || s.loan)) return 'Đang có Heo Đất hoặc khoản nợ khác, không hoàn tác lần mua này được.';
        if (e.heoDone) s.heo = clone(e.heoDone);
        s.inventory[e.item] -= 1; s.kho += e.fromKho; s.muffin += e.fromMuffin;
        clampDown(ensureDay(s, e.date), 'spent', e.fromKho + e.fromMuffin);
        return null;
      case 'use':
        s.inventory[e.item] = (s.inventory[e.item] || 0) + 1;
        if (e.mangoDay) dropMangoDay(s, e.mangoDay);
        return null;
      case 'mangoAuto':
        s.inventory[RULES.MANGO.ITEM] = (s.inventory[RULES.MANGO.ITEM] || 0) + 1;
        dropMangoDay(s, e.day);
        return null;
      case 'salvage':
        if (e.to === 'kho') {
          if (s.kho < e.amount) return 'Kho chỉ còn ' + s.kho + ' Muffin, không đủ trừ lại ' + e.amount + '.';
          if (e.heoDone && (s.heo || s.loan)) return 'Đang có Heo Đất hoặc khoản nợ khác, không hoàn tác lần phân rã này được.';
          s.kho -= e.amount;
          if (e.heoDone) s.heo = clone(e.heoDone);
        } else {
          if (s.muffin < e.amount) return 'Chỉ còn ' + s.muffin + ' Muffin thường, không đủ trừ lại ' + e.amount + '.';
          s.muffin -= e.amount;
        }
        s.inventory[e.item] = (s.inventory[e.item] || 0) + 1;
        return null;
      case 'spendFun': {
        s.fun += e.minutes;
        const use = e.app && (ensureDay(s, e.date).funUse || null);
        if (use && use[e.app]) { use[e.app] = Math.max(0, use[e.app] - e.minutes); if (!use[e.app]) delete use[e.app]; }
        return null;
      }
      case 'box': {
        const err = unearn(s, e.reward, e);
        if (err) return err;
        s.boxOpened = Math.max(0, s.boxOpened - 1);
        clampDown(ensureDay(s, e.date), 'earned', e.reward);
        ensureDay(s, e.date).box = 0;
        return null;
      }
      case 'goalBonus': {
        const err = unearn(s, e.amount, e);
        if (err) return err;
        const day = ensureDay(s, e.date);
        clampDown(day, 'earned', e.amount); clampDown(day, 'goalBonus', e.amount);
        return null;
      }
      case 'heoStart':
        if (!s.heo || s.heo.id !== e.id) return 'Heo Đất này đã kết thúc, không hoàn tác được.';
        if (s.heo.bonus > 0) return 'Heo Đất đã có thưởng từ lần gửi Kho. Hãy hoàn tác các lần gửi đó trước.';
        s.heo = null;
        return null;
      case 'heoCancel':
        if (s.heo || s.loan) return 'Đang có Heo Đất hoặc khoản nợ khác, không hoàn tác được.';
        s.kho += e.take; s.heo = clone(e.heo);
        return null;
      case 'loan': {
        const L = s.loan;
        if (!L || L.id !== e.id) return 'Khoản nợ này đã đóng, không hoàn tác được.';
        if (L.paid > 0 || L.earned > 0) return 'Đã có Muffin trả vào khoản nợ này. Hãy hoàn tác các lần đó trước.';
        if (!(s.inventory[e.item] > 0)) return 'Món "' + ITEM[e.item].bagName + '" đã được dùng, không hoàn tác được.';
        s.inventory[e.item] -= 1; s.kho += e.fromKho; s.loan = null;
        s.credit = clone(e.credit || { discount: false, banUntil: null });
        if (e.heoDone) s.heo = clone(e.heoDone);
        clampDown(ensureDay(s, e.date), 'spent', e.fromKho);
        return null;
      }
      case 'loanPay': {
        const L = s.loan;
        if (!L || L.id !== e.loanId) return 'Khoản nợ đã trả xong, không hoàn tác được.';
        L.paid = Math.max(0, L.paid - e.amount); s.muffin += e.amount;
        clampDown(ensureDay(s, e.date), 'loanPaid', e.amount);
        return null;
      }
      case 'sprintStart':
        if (!s.sprint || s.sprint.id !== e.id) return 'Tuần Cày này đã kết thúc, không hoàn tác được.';
        if (s.sprint.acc > 0) return 'Hãy hoàn tác các lần ghi phút trong Tuần Cày trước.';
        s.sprint = null; s.muffin += RULES.SPRINT.DEPOSIT;
        return null;
      case 'sprintEnd': {
        const S = RULES.SPRINT;
        if (s.sprint) return 'Đang có Tuần Cày khác, không hoàn tác được.';
        if (e.win) {
          const B = sprintBonus(e);
          const keep = B - (e.loanPay || 0);
          if (s.muffin < keep + S.DEPOSIT) return 'Cần trừ lại ' + (keep + S.DEPOSIT) + ' Muffin thường nhưng chỉ còn ' + s.muffin + '.';
          const err = unearn(s, B, e);
          if (err) return err;
          s.muffin -= S.DEPOSIT;
          clampDown(ensureDay(s, e.date), 'earned', B);
        }
        s.sprint = clone(e.sprint);
        return null;
      }
      case 'claimDay':
      case 'claimHabit': {
        if (e.got.fun) {
          if (s.fun < e.got.fun) return 'Quỹ giải trí chỉ còn ' + s.fun + ' phút, không đủ trừ lại ' + e.got.fun + ' phút.';
          s.fun -= e.got.fun;
        } else if (e.got.muffin) {
          const err = unearn(s, e.got.muffin, e);
          if (err) return err;
          clampDown(ensureDay(s, e.date), 'earned', e.got.muffin);
        } else {
          if (!(s.inventory[e.got.item] > 0)) return 'Món thưởng đã được dùng, không hoàn tác được.';
          s.inventory[e.got.item] -= 1;
        }
        const list = e.type === 'claimDay' ? s.dayStreak.claims : ((s.habits.find((h) => h.id === e.habitId) || {}).claims || []);
        const i = list.indexOf(e.key);
        if (i >= 0) list.splice(i, 1);
        return null;
      }
      default:
        return 'Không hoàn tác được loại bản ghi này.';
    }
  }

  // Xóa (hoàn tác) một bản ghi bất kỳ theo id
  function deleteEntry(state, entryId) {
    const idx = state.log.findIndex((e) => e.id === entryId);
    if (idx < 0) return fail('Không tìm thấy bản ghi.');
    const s = clone(state);
    const e = s.log[idx];
    const err = revertOn(s, e);
    if (err) return fail(err);
    s.log.splice(idx, 1);
    return ok(s, e);
  }
  // Hoàn tác hành động gần nhất
  function undoLast(state) {
    if (!state.log.length) return fail('Chưa có hành động nào để hoàn tác.');
    return deleteEntry(state, state.log[state.log.length - 1].id);
  }

  /* ================================================================
   * Mô tả bản ghi (hiển thị trong Nhật ký)
   * ================================================================ */
  // Tên 1 lựa chọn: món trong cửa hàng, 'muffinN' = N Muffin, 'funN' = N phút giải trí (cũ)
  function choiceName(id) {
    const fm = /^fun(\d+)$/.exec(id);
    if (fm) return fm[1] + ' phút giải trí';
    const mm = /^muffin(\d+)$/.exec(id);
    return mm ? mm[1] + ' Muffin' : ITEM[id].name;
  }
  function rewardText(r) {
    if (!r) return '';
    if (r.fun) return r.fun + ' phút giải trí';
    if (r.muffin) return r.muffin + ' Muffin';
    if (r.item) return ITEM[r.item].name;
    if (r.choice) return r.choice.map(choiceName).join(' HOẶC ');
    return '';
  }
  function shortDate(k) { return k ? k.slice(8, 10) + '/' + k.slice(5, 7) : ''; }
  function describeEntry(e) {
    const pay = e.loanPay ? ' · trả nợ ' + e.loanPay : '';
    const closed = e.loanClosed ? ' · trả xong nợ' : '';
    return describeBase(e) + pay + closed;
  }
  function describeBase(e) {
    switch (e.type) {
      case 'log': return 'Ghi ' + e.minutes + ' phút ' + CAT_LABEL[e.cat] + ' → +' + e.gained + ' 🧁' + (e.sprint ? ' (Tuần Cày)' : '') + (e.boxGained ? ' · mở được hộp' : '');
      case 'deposit': return 'Gửi ' + e.amount + ' Muffin vào Kho' + (e.bonus ? ' (+' + e.bonus + ' Heo Đất)' : '') + (e.heoDone ? ' · Heo Đất đầy' : '');
      case 'heoStart': return 'Nuôi Heo Đất: ' + ITEM[e.item].name;
      case 'heoCancel': return 'Huỷ Heo Đất ' + ITEM[e.heo.item].name + ' (Kho -' + e.take + ')';
      case 'loan': return 'Ứng trước "' + ITEM[e.item].name + '" (Kho -' + e.fromKho + ', nợ ' + e.total + ', hạn ' + shortDate(e.due) + ')';
      case 'loanPay': return 'Trả nợ ' + e.amount + ' Muffin';
      case 'sprintStart': return 'Bắt đầu Tuần Cày (cọc ' + RULES.SPRINT.DEPOSIT + ')';
      case 'sprintEnd': return e.win ? 'Xong Tuần Cày 7/7 → nhận lại cọc ' + RULES.SPRINT.DEPOSIT + ' + thưởng ' + sprintBonus(e) + ' 🧁' : 'Kết thúc Tuần Cày, mất cọc ' + RULES.SPRINT.DEPOSIT;
      case 'convert': return 'Đổi ' + e.amount + ' Muffin → ' + e.minutes + ' phút giải trí';
      case 'buy': return 'Đổi "' + ITEM[e.item].name + '" (Kho -' + e.fromKho + ', Thường -' + e.fromMuffin + ')';
      case 'use': return 'Dùng "' + ITEM[e.item].bagName + '"' + (e.mangoDay ? ' (cứu chuỗi ' + shortDate(e.mangoDay) + ')' : '');
      case 'mangoAuto': return 'Tự ăn Xoài cứu chuỗi ngày ' + shortDate(e.day);
      case 'salvage': return 'Phân rã "' + ITEM[e.item].bagName + '" → +' + e.amount + (e.to === 'kho' ? ' Kho' : ' 🧁') + (e.heoDone ? ' · Heo Đất đầy' : '');
      case 'spendFun': return 'Tiêu ' + e.minutes + ' phút giải trí' + (FUN_APP[e.app] ? ' · ' + FUN_APP[e.app].name : '');
      case 'box': return 'Mở Hộp Huyền Thoại → +' + e.reward + ' 🧁';
      case 'goalBonus': return 'Hoàn thành ' + (e.tier || RULES.GOAL_BONUS_COUNT) + ' mục tiêu trong ngày → +' + e.amount + ' 🧁';
      case 'claimDay': return 'Nhận thưởng Chuỗi Ngày mốc ' + e.at + ': ' + rewardText(e.got);
      case 'claimHabit': return (e.kind === 'count' ? 'Nhận thưởng Thói Quen "' + e.habitName + '" mốc ' + e.at + ' lần: ' : 'Nhận thưởng Chuỗi Thói Quen "' + e.habitName + '" mốc ' + e.at + ': ') + rewardText(e.got);
      default: return e.type;
    }
  }

  /* ================================================================
   * Số dư ban đầu (chuyển từ bản cũ)
   * input: { muffin, kho, fun, cycles (Chu Kì = số lần đi hết 75 ngày), rem:{home,class,work,gym},
   *          dayStreak, dayIncludesToday, dayClaimedUpTo, inventory:{id:n},
   *          habits: { [id]: { streak, includesToday, claimedUpTo } } }
   * Ghi đè số dư, xóa nhật ký hoàn tác (vì số dư đã thay mới).
   * ================================================================ */
  function applySetup(state, input, today) {
    const n = (v) => (v === undefined || v === null || v === '' ? 0 : v);
    const fields = ['muffin', 'kho', 'fun', 'cycles', 'dayStreak', 'dayClaimedUpTo'];
    for (const f of fields) if (!isNonNegInt(n(input[f]))) return fail('Ô "' + f + '" phải là số nguyên ≥ 0.');
    const N = RULES.DAY_STREAK_CYCLE_DAYS;
    if (n(input.dayStreak) > N) return fail('Ngày trong chu kì chỉ từ 0 đến ' + N + '.');
    const s = clone(state);
    s.muffin = n(input.muffin); s.kho = n(input.kho); s.fun = n(input.fun);
    const rem = input.rem || {};
    for (const c of CATS) {
      const r = n(rem[c]);
      if (!isNonNegInt(r) || r >= RULES.MINUTES_PER_MUFFIN[c]) return fail('Phút lẻ "' + CAT_LABEL[c] + '" phải từ 0 đến ' + (RULES.MINUTES_PER_MUFFIN[c] - 1) + '.');
      s.acc[c] = r;
    }
    const inv = input.inventory || {};
    for (const it of RULES.SHOP) {
      const v = n(inv[it.id]);
      if (!isNonNegInt(v)) return fail('Số lượng "' + it.bagName + '" không hợp lệ.');
      s.inventory[it.id] = v;
    }
    // Chuỗi ngày
    const ds = n(input.dayStreak);
    // Chu Kì khai báo; nếu đang đúng ngày 75 thì chu kì đó sẽ tự được đếm nên trừ ra để không đếm 2 lần
    s.dayStreak = {
      anchor: ds > 0 ? { count: ds, endDate: input.dayIncludesToday ? today : addDays(today, -1) } : null,
      claims: [],
      cycleBase: 0,
      mango: [],
      mangoChecked: null,
    };
    s.dayStreak.cycleBase = Math.max(0, n(input.cycles) - completedCycles(s));
    if (ds > 0) {
      const st = computeDayStreak(s, today);
      RULES.DAY_STREAK_REWARDS.forEach((m) => {
        if (m.at <= n(input.dayClaimedUpTo) && m.at <= st.count) s.dayStreak.claims.push(claimKey(st.runStart, m.at));
      });
    }
    // Chuỗi thói quen
    const hin = input.habits || {};
    for (const h of s.habits) {
      const x = hin[h.id];
      if (!x || isCountHabit(h)) continue;
      const hs = n(x.streak);
      if (!isNonNegInt(hs) || !isNonNegInt(n(x.claimedUpTo))) return fail('Chuỗi thói quen "' + h.name + '" không hợp lệ.');
      h.anchor = hs > 0 ? { count: hs, endDate: x.includesToday ? today : addDays(today, -1) } : null;
      h.claims = [];
      if (hs > 0) {
        const st = computeHabitStreak(h, today);
        RULES.HABIT_STREAK_REWARDS.forEach((m) => {
          if (m.at <= n(x.claimedUpTo) && m.at <= st.count) h.claims.push(claimKey(st.runStart, m.at));
        });
      }
    }
    s.log = [];
    s.meta.setupDone = true;
    s.meta.welcomeDismissed = true;
    return ok(s);
  }

  /* ================================================================
   * Xuất / Nhập JSON
   * ================================================================ */
  function exportData(state, now) {
    return JSON.stringify({ app: 'muffin-study-game', schemaVersion: SCHEMA_VERSION, exportedAt: new Date(now).toISOString(), state: state }, null, 2);
  }
  function importData(text, now) {
    let obj;
    try { obj = JSON.parse(text); } catch (e) { return fail('File không phải JSON hợp lệ.'); }
    if (!obj || obj.app !== 'muffin-study-game' || !obj.state) return fail('File này không phải bản sao lưu của Muffin.');
    try { return ok(migrate(obj.state, now)); } catch (e) { return fail('Dữ liệu lỗi: ' + e.message); }
  }

  /* ================================================================
   * Thống kê
   * ================================================================ */
  function statsRange(state, today, n) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = addDays(today, -i);
      const day = state.days[d] || emptyDay();
      out.push({ date: d, home: day.home, class: day.class, work: day.work, gym: day.gym, earned: day.earned, spent: day.spent, total: dayTotal(day) });
    }
    return out;
  }
  // Thống kê giải trí n ngày gần nhất (tính cả hôm nay):
  // { days:[{ date, use:{app:phút}, total }], per:{app:phút}, list:[{id,name,minutes}] giảm dần, fun, study, avg }
  function funStatsRange(state, today, n) {
    const days = [], per = {};
    let fun = 0, study = 0;
    for (let i = n - 1; i >= 0; i--) {
      const d = addDays(today, -i);
      const day = state.days[d] || emptyDay();
      const use = {};
      let total = 0;
      Object.keys(day.funUse || {}).forEach((a) => {
        const v = day.funUse[a] || 0;
        if (!FUN_APP[a] || v <= 0) return;
        use[a] = v; total += v; per[a] = (per[a] || 0) + v;
      });
      fun += total; study += dayTotal(day);
      days.push({ date: d, use: use, total: total });
    }
    const list = RULES.FUN_APPS.filter((a) => per[a.id] > 0).map((a) => ({ id: a.id, name: a.name, minutes: per[a.id] }));
    list.sort((a, b) => b.minutes - a.minutes);
    return { days: days, per: per, list: list, fun: fun, study: study, avg: Math.round(fun / n) };
  }
  function statsAllTime(state) {
    let earned = 0, spent = 0;
    Object.keys(state.days).forEach((k) => { earned += state.days[k].earned || 0; spent += state.days[k].spent || 0; });
    return { earned: earned, spent: spent };
  }

  function needsBackupReminder(state, now) {
    const last = state.meta.lastExport || state.createdAt;
    return now - last > RULES.BACKUP_REMIND_DAYS * DAY_MS;
  }

  return {
    RULES, CATS, CAT_LABEL, CAT_SHORT, SHOP_GROUPS, ITEM, SCHEMA_VERSION,
    dateKey, addDays, daysBetween, parsePositiveInt, dayTotal, lateYesterday, boxDay, goalDayKey,
    createInitialState, migrate,
    logMinutes, deposit, convertFun, purchasePreview, buyItem, useItem, salvageQuote, salvageItem, spendFun, funUseInfo,
    boxInfo, pickBoxReward, openBox,
    computeDayStreak, computeHabitStreak, autoMango, isMangoDay, mangoBlock, weekStart, LATE_TXT, milestoneStatus, claimDayMilestone, claimHabitMilestone, habitMilestones, habitCount, isCountHabit, choiceName,
    addHabit, renameHabit, removeHabit, moveHabit, toggleHabitDay, funConvertInfo,
    goalsOf, planDates, addGoals, editGoal, removeGoal, toggleGoal, goalBonusInfo, copyGoals, pruneGoalDays,
    addTasks, editTask, removeTask, addTasksToDay,
    deleteEntry, undoLast, describeEntry, rewardText,
    startHeo, cancelHeo, heoInfo, loanQuote, takeLoan, payLoan, loanInfo, startSprint, sprintInfo, claimSprint,
    applySetup, exportData, importData, statsRange, funStatsRange, setStreakMin, streakMinFor, streakMinutes, funLimits, funAppLimit, statsAllTime, needsBackupReminder,
  };
});
