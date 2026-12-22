/* Chạy:  node tests/run-tests.js
 * Test các hàm luật chơi thuần trong rules.js (không cần trình duyệt).
 */
'use strict';
const assert = require('assert');
const M = require('../rules.js');
const R = M.RULES;

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + (e && e.message)); }
}
// Mốc thời gian theo giờ VN: vn('2026-11-16 23:50') -> ms
function vn(s) { return Date.parse(s.replace(' ', 'T') + ':00+07:00'); }
let seq = 0;
function ctx(time, extra) { return Object.assign({ now: vn(time), id: 'e' + (++seq) }, extra || {}); }
function must(r) { if (!r.ok) throw new Error('Hành động thất bại: ' + r.error); return r.state; }
function fresh() { return M.createInitialState(vn('2026-11-01 08:00')); }

/* ================================================================
 * 1. ĐỐI CHIẾU SỐ LIỆU VỚI ĐẶC TẢ (gõ lại độc lập từ đề bài)
 * ================================================================ */
const SPEC = {
  conv: { home: 15, class: 25, work: 20, gym: 30 },
  fun: 5,
  box: { per: 300, rewards: [2, 4, 7] },
  shop: [
    ['Đi cafe học', 55], ['Net 2 tiếng', 70], ['Đồ ăn/uống <60k', 70], ['1 vé xem phim', 90],
    ['Mua đồ <100k', 111], ['Mua đồ <150k', 150], ['Trượt băng', 175], ['Mua đồ <250k', 222],
    ['Mua đồ <350k', 333], ['Mua đồ <500k', 444], ['Mua đồ <700k', 555], ['Mua đồ <1tr', 777],
    ['Mua đồ <1tr5', 888], ['Mua đồ <2tr5', 999], ['Du lịch', 1001], ['Điều ước', 2006], ['Xoài cứu chuỗi', 35],
  ],
  day: [
    [3, '10 Muffin'], [5, '20 Muffin'], [10, '30 Muffin'], [15, '1 vé xem phim'], [20, '40 Muffin'], [25, '45 Muffin'],
    [30, 'Mua đồ <150k'], [35, '50 Muffin'], [40, '55 Muffin'], [45, '1 vé xem phim'], [50, '60 Muffin'],
    [55, '65 Muffin'], [60, 'Mua đồ <250k'], [65, '75 Muffin'], [70, '1 vé xem phim'], [75, 'Du lịch'],
  ],
  habit: [
    [3, '8 Muffin'], [5, '15 Muffin'], [7, 'Đi cafe học'], [14, '20 Muffin'], [20, '20 Muffin'], [25, '25 Muffin'],
    [30, 'Mua đồ <100k'], [35, '25 Muffin'], [40, '30 Muffin'], [45, 'Đồ ăn/uống <60k HOẶC Net 2 tiếng'],
    [50, '30 Muffin'], [55, '35 Muffin'], [60, 'Mua đồ <150k'], [65, '35 Muffin'], [70, '40 Muffin'],
    [75, 'Đồ ăn/uống <60k HOẶC Net 2 tiếng'], [80, '40 Muffin'], [85, '45 Muffin'], [90, 'Mua đồ <350k'],
    [95, '45 Muffin'], [100, 'Mua đồ <1tr'],
  ],
  bag: ['Đi Cafe Học', 'Net 2 Tiếng', 'Đồ Ăn/Uống <60k', 'Vé Xem Phim', 'Thẻ Mua <100k', 'Thẻ Mua <150k',
    'Vé Trượt Băng', 'Thẻ Mua <250k', 'Thẻ Mua <350k', 'Thẻ Mua <500k', 'Thẻ Mua <700k', 'Thẻ Mua <1tr',
    'Thẻ Mua <1tr5', 'Thẻ Mua <2tr5', 'Du Lịch', 'Điều Ước', 'Xoài Cứu Chuỗi'],
};
function codeReward(r) { return r.fun ? r.fun + ' phút' : M.rewardText(r); }

const table = [];
function row(group, key, spec, code) {
  const okk = String(spec) === String(code);
  table.push({ group, key, spec: String(spec), code: String(code), ok: okk });
}
console.log('\n[1] Đối chiếu số liệu');
['home', 'class', 'work', 'gym'].forEach((c) => row('Quy đổi', M.CAT_LABEL[c], SPEC.conv[c] + ' phút', R.MINUTES_PER_MUFFIN[c] + ' phút'));
row('Đổi giải trí', '1 Muffin thường', SPEC.fun + ' phút', R.FUN_MINUTES_PER_MUFFIN + ' phút');
row('Hộp', 'Phút ở nhà / ngày', SPEC.box.per, R.BOX.HOME_MINUTES_PER_DAY);
row('Hộp', 'Phần thưởng', SPEC.box.rewards.join(', '), R.BOX.REWARDS.map((x) => x.muffin).join(', '));
row('Hộp', 'Xác suất đều', 'có', R.BOX.REWARDS.every((x) => x.weight === R.BOX.REWARDS[0].weight) ? 'có' : 'không');
row('Cửa hàng', 'Số món', SPEC.shop.length, R.SHOP.length);
SPEC.shop.forEach(([name, price], i) => row('Cửa hàng', name, price, R.SHOP[i] ? (R.SHOP[i].name === name ? R.SHOP[i].price : R.SHOP[i].name) : '-'));
row('Chuỗi Ngày', 'Số mốc', SPEC.day.length, R.DAY_STREAK_REWARDS.length);
SPEC.day.forEach(([at, txt], i) => { const m = R.DAY_STREAK_REWARDS[i]; row('Chuỗi Ngày', 'Mốc ' + at, txt, m && m.at === at ? codeReward(m.reward) : '-'); });
row('Chuỗi Thói Quen', 'Số mốc', SPEC.habit.length, R.HABIT_STREAK_REWARDS.length);
SPEC.habit.forEach(([at, txt], i) => { const m = R.HABIT_STREAK_REWARDS[i]; row('Chuỗi Thói Quen', 'Mốc ' + at, txt, m && m.at === at ? codeReward(m.reward) : '-'); });
row('Túi Đồ', 'Số thẻ', SPEC.bag.length, R.SHOP.length);
SPEC.bag.forEach((name, i) => row('Túi Đồ', 'Thẻ ' + (i + 1), name, R.SHOP[i].bagName));

test('Toàn bộ ' + table.length + ' số liệu khớp đặc tả', () => {
  const bad = table.filter((r) => !r.ok);
  assert.strictEqual(bad.length, 0, 'Lệch: ' + JSON.stringify(bad));
});

/* ================================================================
 * 2. QUY ĐỔI + PHÚT LẺ
 * ================================================================ */
console.log('\n[2] Quy đổi phút');
test('Ở nhà 35 phút → 2 Muffin, lẻ 5 phút giữ lại; thêm 10 phút → +1', () => {
  let s = fresh();
  let r = M.logMinutes(s, 'home', 35, ctx('2026-11-16 09:00')); s = must(r);
  assert.strictEqual(r.entry.gained, 2); assert.strictEqual(s.muffin, 2); assert.strictEqual(s.acc.home % 15, 5);
  r = M.logMinutes(s, 'home', 10, ctx('2026-11-16 10:00')); s = must(r);
  assert.strictEqual(r.entry.gained, 1); assert.strictEqual(s.muffin, 3);
});
test('Mỗi loại có phút lẻ riêng (lớp 24 + lớp 1 = 1; làm việc 19 → 0; gym 59 → 1)', () => {
  let s = fresh();
  s = must(M.logMinutes(s, 'class', 24, ctx('2026-11-16 09:00'))); assert.strictEqual(s.muffin, 0);
  s = must(M.logMinutes(s, 'work', 19, ctx('2026-11-16 09:00'))); assert.strictEqual(s.muffin, 0);
  s = must(M.logMinutes(s, 'class', 1, ctx('2026-11-16 09:00'))); assert.strictEqual(s.muffin, 1);
  s = must(M.logMinutes(s, 'gym', 59, ctx('2026-11-16 09:00'))); assert.strictEqual(s.muffin, 2);
  s = must(M.logMinutes(s, 'work', 1, ctx('2026-11-16 09:00'))); assert.strictEqual(s.muffin, 3);
});
test('Validate: 0, số âm, thập phân, >600 phút bị từ chối', () => {
  const s = fresh();
  assert.ok(!M.logMinutes(s, 'home', 0, ctx('2026-11-16 09:00')).ok);
  assert.ok(!M.logMinutes(s, 'home', 601, ctx('2026-11-16 09:00')).ok);
  assert.ok(M.logMinutes(s, 'home', 600, ctx('2026-11-16 09:00')).ok);
  assert.ok(!M.parsePositiveInt('-5').ok);
  assert.ok(!M.parsePositiveInt('2.5').ok);
  assert.ok(!M.parsePositiveInt('abc').ok);
  assert.ok(!M.parsePositiveInt('').ok);
  assert.strictEqual(M.parsePositiveInt(' 42 ').value, 42);
});

/* ================================================================
 * 3. HỘP HUYỀN THOẠI
 * ================================================================ */
console.log('\n[3] Hộp Huyền Thoại');
const BOXD = '2026-11-16';
test('299 phút ở nhà trong ngày: chưa mở được; 300: mở được 1 lần', () => {
  let s = fresh();
  s = must(M.logMinutes(s, 'home', 299, ctx('2026-11-16 09:00')));
  assert.strictEqual(M.boxInfo(s, BOXD).available, 0); assert.ok(!M.openBox(s, ctx('2026-11-16 10:00')).ok);
  const r = M.logMinutes(s, 'home', 1, ctx('2026-11-16 09:30')); s = must(r);
  assert.strictEqual(r.entry.boxGained, 1);
  assert.deepStrictEqual([M.boxInfo(s, BOXD).available, M.boxInfo(s, BOXD).progress, M.boxInfo(s, BOXD).ready], [1, 300, true]);
});
test('Mỗi ngày chỉ mở 1 lần dù học 600 phút', () => {
  let s = fresh();
  const r1 = M.logMinutes(s, 'home', 600, ctx('2026-11-16 09:00')); s = must(r1);
  assert.strictEqual(r1.entry.boxGained, 1);
  s = must(M.openBox(s, ctx('2026-11-16 10:00', { rand: 0 })));
  assert.strictEqual(M.boxInfo(s, BOXD).available, 0); assert.ok(M.boxInfo(s, BOXD).opened);
  const r2 = M.openBox(s, ctx('2026-11-16 11:00'));
  assert.ok(!r2.ok && /đã mở/.test(r2.error), r2.error);
  const r3 = M.logMinutes(s, 'home', 300, ctx('2026-11-16 12:00')); s = must(r3);
  assert.strictEqual(r3.entry.boxGained, 0); assert.strictEqual(M.boxInfo(s, BOXD).available, 0);
});
test('Tính riêng từng ngày: phút hôm qua không cộng sang, lượt hôm qua không mở thì mất', () => {
  let s = fresh();
  s = must(M.logMinutes(s, 'home', 150, ctx('2026-11-15 09:00')));
  s = must(M.logMinutes(s, 'home', 100, ctx('2026-11-16 09:00')));
  assert.strictEqual(M.boxInfo(s, BOXD).available, 0); assert.strictEqual(M.boxInfo(s, BOXD).progress, 100);
  s = must(M.logMinutes(s, 'home', 350, ctx('2026-11-17 09:00'))); // đủ ngày 17 nhưng không mở
  assert.strictEqual(M.boxInfo(s, '2026-11-17').available, 1);
  assert.strictEqual(M.boxInfo(s, '2026-11-18').available, 0);
  assert.ok(!M.openBox(s, ctx('2026-11-18 09:00')).ok);
  s = must(M.logMinutes(s, 'home', 300, ctx('2026-11-18 09:00')));
  s = must(M.openBox(s, ctx('2026-11-18 10:00', { rand: 0.5 })));
  assert.strictEqual(s.days['2026-11-18'].box, 1);
});
test('Phút ở loại khác không tính vào hộp', () => {
  let s = fresh();
  s = must(M.logMinutes(s, 'class', 400, ctx('2026-11-16 09:00')));
  assert.strictEqual(M.boxInfo(s, BOXD).available, 0);
});
test('Hoàn tác mở hộp: mở lại được trong ngày', () => {
  let s = must(M.logMinutes(fresh(), 'home', 300, ctx('2026-11-16 09:00')));
  s = must(M.openBox(s, ctx('2026-11-16 10:00', { rand: 0 })));
  s = must(M.undoLast(s));
  assert.strictEqual(M.boxInfo(s, BOXD).available, 1);
});
test('Mở hộp: phần thưởng theo rand (2/4/7), cộng vào Muffin thường', () => {
  assert.strictEqual(M.pickBoxReward(0), 2); assert.strictEqual(M.pickBoxReward(0.34), 4);
  assert.strictEqual(M.pickBoxReward(0.99), 7);
  let s = fresh();
  s = must(M.logMinutes(s, 'home', 300, ctx('2026-11-16 09:00'))); // +20 Muffin
  const r = M.openBox(s, ctx('2026-11-16 10:00', { rand: 0.9 })); s = must(r);
  assert.strictEqual(r.entry.reward, 7); assert.strictEqual(s.muffin, 20 + 7);
  assert.strictEqual(M.boxInfo(s, BOXD).available, 0); assert.strictEqual(s.boxOpened, 1);
});
test('Xác suất đều (mô phỏng 30.000 lần, mỗi loại ~1/3)', () => {
  const cnt = { 2: 0, 4: 0, 7: 0 };
  for (let i = 0; i < 30000; i++) cnt[M.pickBoxReward(Math.random())]++;
  Object.values(cnt).forEach((v) => assert.ok(Math.abs(v / 30000 - 1 / 3) < 0.02, JSON.stringify(cnt)));
});

/* ================================================================
 * 4. KHO, ĐỔI PHÚT, MUA
 * ================================================================ */
console.log('\n[4] Kho / Đổi phút / Mua');
function rich(muffin, kho) { const s = fresh(); s.muffin = muffin; s.kho = kho; return s; }
// Mở khóa đổi phút cho 1 ngày (giả lập đã gửi đủ 5 Muffin vào Kho hôm đó)
function unlock(s, day) {
  day = day || '2026-11-16';
  s.days[day] = Object.assign({ home: 0, class: 0, work: 0, gym: 0, earned: 0, spent: 0, deposited: 0, conv: 0 }, s.days[day] || {});
  s.days[day].deposited = Math.max(s.days[day].deposited || 0, R.DAILY_KHO_MIN);
  return s;
}
test('Gửi Kho: trừ thường, cộng Kho; không gửi quá số đang có', () => {
  let s = rich(10, 0);
  assert.ok(!M.deposit(s, 11, ctx('2026-11-16 09:00')).ok);
  s = must(M.deposit(s, 4, ctx('2026-11-16 09:00')));
  assert.deepStrictEqual([s.muffin, s.kho], [6, 4]);
});
test('Kho KHÔNG đổi ra phút giải trí', () => {
  const s = rich(0, 500);
  const r = M.convertFun(s, 1, ctx('2026-11-16 09:00'));
  assert.ok(!r.ok);
  const s2 = must(M.convertFun(unlock(rich(3, 500)), 3, ctx('2026-11-16 09:00')));
  assert.deepStrictEqual([s2.muffin, s2.kho, s2.fun], [0, 500, 15]);
});
test('Mua: trừ Kho trước, thiếu thì trừ thêm thường', () => {
  let s = rich(100, 40);
  const p = M.purchasePreview(s, 'cafe');
  assert.deepStrictEqual([p.fromKho, p.fromMuffin, p.can], [40, 15, true]);
  const r = M.buyItem(s, 'cafe', ctx('2026-11-16 09:00')); s = must(r);
  assert.deepStrictEqual([s.kho, s.muffin, s.inventory.cafe], [0, 85, 1]);
  // Kho đủ thì không đụng Muffin thường
  s = must(M.buyItem(rich(5, 100), 'net', ctx('2026-11-16 09:00')));
  assert.deepStrictEqual([s.kho, s.muffin], [30, 5]);
});
test('Mua khi thiếu điểm bị từ chối và báo thiếu bao nhiêu', () => {
  const s = rich(10, 40);
  const p = M.purchasePreview(s, 'cafe');
  assert.strictEqual(p.short, 5);
  const r = M.buyItem(s, 'cafe', ctx('2026-11-16 09:00'));
  assert.ok(!r.ok); assert.ok(/Thiếu 5/.test(r.error));
});
test('Dùng đồ / tiêu phút không vượt quá số đang có', () => {
  let s = rich(0, 0); s.fun = 20;
  assert.ok(!M.useItem(s, 'cafe', ctx('2026-11-16 09:00')).ok);
  assert.ok(!M.spendFun(s, 21, ctx('2026-11-16 09:00'), 'tiktok').ok);
  s = must(M.spendFun(s, 20, ctx('2026-11-16 09:00'), 'tiktok')); assert.strictEqual(s.fun, 0);
});

/* ================================================================
 * 5. CHUỖI
 * ================================================================ */
console.log('\n[5] Chuỗi');
function logDay(s, day, minutes) { return must(M.logMinutes(s, 'home', minutes, ctx(day + ' 12:00'))); } // Chuỗi ngày chỉ tính phút ở nhà
test('Qua nửa đêm (giờ VN): 23:50 và 00:10 là 2 ngày khác nhau', () => {
  let s = fresh();
  s = must(M.logMinutes(s, 'home', 60, ctx('2026-11-15 23:50')));
  s = must(M.logMinutes(s, 'home', 60, ctx('2026-11-16 00:10')));
  assert.strictEqual(M.dateKey(vn('2026-11-15 23:50')), '2026-11-15');
  assert.strictEqual(M.dateKey(vn('2026-11-16 00:10')), '2026-11-16');
  assert.strictEqual(M.computeDayStreak(s, '2026-11-16').count, 2);
});
test('Chuỗi ngày chỉ tính phút Học ở nhà: loại khác không cộng vào', () => {
  let s = fresh();
  s = must(M.logMinutes(s, 'home', 30, ctx('2026-11-16 09:00')));
  assert.strictEqual(M.computeDayStreak(s, '2026-11-16').count, 0);
  s = must(M.logMinutes(s, 'gym', 30, ctx('2026-11-16 18:00')));
  s = must(M.logMinutes(s, 'class', 120, ctx('2026-11-16 18:00')));
  s = must(M.logMinutes(s, 'work', 120, ctx('2026-11-16 18:00')));
  let st = M.computeDayStreak(s, '2026-11-16');
  assert.deepStrictEqual([st.count, st.todayMinutes], [0, 30]);
  s = must(M.logMinutes(s, 'home', 30, ctx('2026-11-16 19:00')));
  st = M.computeDayStreak(s, '2026-11-16');
  assert.deepStrictEqual([st.count, st.todayMinutes, st.todayDone], [1, 60, true]);
});
test('Ngày trước streakHomeFrom vẫn tính tổng phút (chuỗi cũ không gãy); migrate điền ngày bắt đầu', () => {
  let s = fresh();
  for (let d = 13; d <= 15; d++) s = must(M.logMinutes(s, 'work', 60, ctx('2026-11-' + d + ' 12:00')));
  delete s.settings.streakHomeFrom;
  const m = M.migrate(s, vn('2026-11-16 08:00'));
  assert.strictEqual(m.settings.streakHomeFrom, '2026-11-16');
  assert.strictEqual(M.computeDayStreak(m, '2026-11-15').count, 3);       // 3 ngày cũ tính tổng
  let t = must(M.logMinutes(m, 'work', 90, ctx('2026-11-16 12:00')));
  assert.strictEqual(M.computeDayStreak(t, '2026-11-16').todayDone, false); // từ hôm nay chỉ tính ở nhà
  t = must(M.logMinutes(t, 'home', 60, ctx('2026-11-16 13:00')));
  assert.strictEqual(M.computeDayStreak(t, '2026-11-16').count, 4);
  assert.strictEqual(M.migrate(t, vn('2026-11-20 08:00')).settings.streakHomeFrom, '2026-11-16'); // không đổi lại
});
test('Hôm nay chưa ghi thì chuỗi hôm qua vẫn còn; bỏ lỡ 1 ngày thì về 0', () => {
  let s = fresh();
  s = logDay(s, '2026-11-13', 60); s = logDay(s, '2026-11-14', 60);
  assert.strictEqual(M.computeDayStreak(s, '2026-11-15').count, 2); // hôm nay (15) chưa ghi
  assert.strictEqual(M.computeDayStreak(s, '2026-11-16').count, 0); // bỏ lỡ ngày 15
});
test('Nhận mốc: chưa đạt bị từ chối; nhận 2 lần trong 1 lượt bị từ chối', () => {
  let s = fresh();
  for (let d = 1; d <= 5; d++) s = logDay(s, '2026-11-0' + d, 60);
  const today = '2026-11-05';
  assert.ok(!M.claimDayMilestone(s, 10, today, ctx('2026-11-05 20:00')).ok);
  const mu0 = s.muffin, er0 = s.days[today].earned;
  s = must(M.claimDayMilestone(s, 5, today, ctx('2026-11-05 20:00')));
  assert.strictEqual(s.muffin, mu0 + 20); assert.strictEqual(s.fun, 0);
  assert.strictEqual(s.days[today].earned, er0 + 20);
  const r2 = M.claimDayMilestone(s, 5, today, ctx('2026-11-05 20:01'));
  assert.ok(!r2.ok);
});
test('Chuỗi đứt rồi đạt lại thì được nhận lại mốc', () => {
  let s = fresh();
  for (let d = 1; d <= 5; d++) s = logDay(s, '2026-11-0' + d, 60);
  s = must(M.claimDayMilestone(s, 5, '2026-11-05', ctx('2026-11-05 20:00')));
  // bỏ ngày 06, chạy lại 07..11
  for (let d = 7; d <= 11; d++) s = logDay(s, '2026-11-' + String(d).padStart(2, '0'), 60);
  assert.strictEqual(M.computeDayStreak(s, '2026-11-11').count, 5);
  const mu0 = s.muffin;
  s = must(M.claimDayMilestone(s, 5, '2026-11-11', ctx('2026-11-11 20:00')));
  assert.strictEqual(s.muffin, mu0 + 20);
});
test('Mốc là món → vào Túi Đồ (mốc 15 = vé xem phim)', () => {
  let s = fresh();
  for (let d = 1; d <= 15; d++) s = logDay(s, '2026-11-' + String(d).padStart(2, '0'), 90);
  s = must(M.claimDayMilestone(s, 15, '2026-11-15', ctx('2026-11-15 21:00')));
  assert.strictEqual(s.inventory.movie, 1);
});
test('Đổi ngưỡng STREAK_MIN trong cài đặt áp dụng ngay', () => {
  let s = fresh(); s = logDay(s, '2026-11-16', 45);
  assert.strictEqual(M.computeDayStreak(s, '2026-11-16').count, 0);
  s.settings.streakMin = 30;
  assert.strictEqual(M.computeDayStreak(s, '2026-11-16').count, 1);
});
test('Đổi ngưỡng chỉ áp dụng từ hôm nay: tăng ngưỡng không làm gãy chuỗi cũ', () => {
  let s = fresh();
  for (let d = 10; d <= 16; d++) s = logDay(s, '2026-11-' + d, 90);
  s = logDay(s, '2026-11-17', 300);
  assert.strictEqual(M.computeDayStreak(s, '2026-11-17').count, 8);
  s = must(M.setStreakMin(s, 240, '2026-11-17'));
  let st = M.computeDayStreak(s, '2026-11-17');
  assert.deepStrictEqual([st.count, st.min, st.todayDone], [8, 240, true]);
  assert.deepStrictEqual(s.settings.streakMinHist, [{ until: '2026-11-16', min: 60 }]);
  s = must(M.setStreakMin(s, 400, '2026-11-17')); // đổi lần nữa trong ngày: ngày cũ vẫn giữ 60
  st = M.computeDayStreak(s, '2026-11-17');
  assert.deepStrictEqual([st.count, st.todayDone, s.settings.streakMinHist.length], [7, false, 1]);
  assert.strictEqual(M.streakMinFor(s, '2026-11-16'), 60); assert.strictEqual(M.streakMinFor(s, '2026-11-18'), 400);
  assert.ok(!M.setStreakMin(s, 0, '2026-11-17').ok);
});
test('Dữ liệu cũ đã lỡ tăng ngưỡng: mở bản mới thì ngày trước hôm nay về ngưỡng mặc định', () => {
  let s = fresh();
  for (let d = 10; d <= 17; d++) s = logDay(s, '2026-11-' + d, 90);
  s.settings.streakMin = 240; delete s.settings.streakMinHist;
  assert.strictEqual(M.computeDayStreak(s, '2026-11-17').count, 0);
  const m = M.migrate(s, vn('2026-11-17 16:40'));
  assert.deepStrictEqual(m.settings.streakMinHist, [{ until: '2026-11-16', min: 60 }]);
  assert.strictEqual(M.computeDayStreak(m, '2026-11-17').count, 7);
  const again = M.migrate(m, vn('2026-11-18 09:00'));
  assert.deepStrictEqual(again.settings.streakMinHist, m.settings.streakMinHist);
});
test('Mốc 3 ngày: Chuỗi ngày +10 Muffin, Thói quen +8 Muffin', () => {
  let s = fresh(); s.fun = 0;
  for (let d = 14; d <= 16; d++) s = logDay(s, '2026-11-' + d, 90);
  assert.ok(!M.claimDayMilestone(logDay(fresh(), '2026-11-16', 90), 3, '2026-11-16', ctx('2026-11-16 21:00')).ok);
  const mu0 = s.muffin;
  s = must(M.claimDayMilestone(s, 3, '2026-11-16', ctx('2026-11-16 21:00')));
  assert.strictEqual(s.muffin, mu0 + 10); assert.strictEqual(s.fun, 0);
  s = must(M.addHabit(s, 'Đọc sách', ctx('2026-11-10 08:00', { id: 'h3' })));
  s.habits[0].done.push('2026-11-14', '2026-11-15', '2026-11-16');
  s = must(M.claimHabitMilestone(s, 'h3', 3, null, '2026-11-16', ctx('2026-11-16 21:05')));
  assert.strictEqual(s.muffin, mu0 + 18); assert.strictEqual(s.fun, 0);
});
test('Chuỗi thói quen: tick +1, bỏ lỡ về 0, mốc 45 cho chọn món', () => {
  let s = must(M.addHabit(fresh(), 'Đọc sách', ctx('2026-09-01 08:00', { id: 'h1' })));
  // giả lập 45 ngày liên tiếp kết thúc 2026-11-16
  const h = s.habits[0];
  for (let i = 0; i < 45; i++) h.done.push(M.addDays('2026-11-16', -i));
  assert.strictEqual(M.computeHabitStreak(h, '2026-11-16').count, 45);
  assert.strictEqual(M.computeHabitStreak(h, '2026-11-18').count, 0);
  assert.ok(!M.claimHabitMilestone(s, 'h1', 45, null, '2026-11-16', ctx('2026-11-16 20:00')).ok);
  s = must(M.claimHabitMilestone(s, 'h1', 45, 'net', '2026-11-16', ctx('2026-11-16 20:00')));
  assert.strictEqual(s.inventory.net, 1);
  assert.ok(!M.claimHabitMilestone(s, 'h1', 45, 'food', '2026-11-16', ctx('2026-11-16 20:01')).ok);
});
test('Tick thói quen trong 7 ngày gần nhất, tick lại = bỏ tick', () => {
  let s = must(M.addHabit(fresh(), 'Chạy bộ', ctx('2026-11-01 08:00', { id: 'h2' })));
  assert.ok(!M.toggleHabitDay(s, 'h2', '2026-11-09', '2026-11-16').ok); // 7 ngày trước: quá xa
  assert.ok(!M.toggleHabitDay(s, 'h2', '2026-11-17', '2026-11-16').ok); // ngày mai
  assert.ok(M.toggleHabitDay(s, 'h2', '2026-11-10', '2026-11-16').ok);  // 6 ngày trước: được
  // tick bù 2 ngày trước nối chuỗi
  const b = must(M.toggleHabitDay(must(M.toggleHabitDay(must(M.toggleHabitDay(s, 'h2', '2026-11-14', '2026-11-16')), 'h2', '2026-11-15', '2026-11-16')), 'h2', '2026-11-16', '2026-11-16'));
  assert.strictEqual(M.computeHabitStreak(b.habits[0], '2026-11-16').count, 3);
  s = must(M.toggleHabitDay(s, 'h2', '2026-11-15', '2026-11-16'));
  s = must(M.toggleHabitDay(s, 'h2', '2026-11-16', '2026-11-16'));
  assert.strictEqual(M.computeHabitStreak(s.habits[0], '2026-11-16').count, 2);
  s = must(M.toggleHabitDay(s, 'h2', '2026-11-16', '2026-11-16'));
  assert.strictEqual(M.computeHabitStreak(s.habits[0], '2026-11-16').count, 1);
});

/* ================================================================
 * 6. HOÀN TÁC TỪNG LOẠI HÀNH ĐỘNG
 * ================================================================ */
console.log('\n[6] Hoàn tác');
function snapshot(s) { return JSON.stringify({ m: s.muffin, k: s.kho, f: s.fun, a: s.acc, b: s.boxAcc, o: s.boxOpened, i: s.inventory, c: s.dayStreak.claims, h: s.habits.map((x) => x.claims) }); }
function undoRestores(name, setup, act) {
  test('Hoàn tác "' + name + '" trả về đúng như trước', () => {
    const s0 = setup();
    const s1 = must(act(s0));
    assert.notStrictEqual(snapshot(s1), snapshot(s0));
    const s2 = must(M.undoLast(s1));
    assert.strictEqual(snapshot(s2), snapshot(s0));
    assert.strictEqual(s2.log.length, s0.log.length);
  });
}
const T = '2026-11-16 10:00';
undoRestores('ghi phút (có phút lẻ)', () => must(M.logMinutes(fresh(), 'home', 7, ctx(T))), (s) => M.logMinutes(s, 'home', 8, ctx(T)));
undoRestores('gửi kho', () => rich(10, 0), (s) => M.deposit(s, 6, ctx(T)));
undoRestores('đổi phút', () => unlock(rich(10, 3)), (s) => M.convertFun(s, 4, ctx(T)));
undoRestores('mua', () => rich(30, 40), (s) => M.buyItem(s, 'cafe', ctx(T)));
undoRestores('dùng đồ', () => { const s = rich(0, 0); s.inventory.movie = 2; return s; }, (s) => M.useItem(s, 'movie', ctx(T)));
undoRestores('phân rã vào Kho', () => { const s = rich(0, 5); s.inventory.movie = 1; return s; }, (s) => M.salvageItem(s, 'movie', 'kho', ctx(T)));
undoRestores('phân rã vào Muffin thường', () => { const s = rich(3, 0); s.inventory.movie = 1; return s; }, (s) => M.salvageItem(s, 'movie', 'muffin', ctx(T)));
undoRestores('tiêu phút',() => { const s = rich(0, 0); s.fun = 50; return s; }, (s) => M.spendFun(s, 20, ctx(T), 'game'));
undoRestores('mở hộp', () => must(M.logMinutes(fresh(), 'home', 400, ctx(T))), (s) => M.openBox(s, ctx(T, { rand: 0.5 })));
undoRestores('nhận thưởng chuỗi ngày', () => { let s = fresh(); for (let d = 12; d <= 16; d++) s = logDay(s, '2026-11-' + d, 60); return s; },
  (s) => M.claimDayMilestone(s, 5, '2026-11-16', ctx(T)));
undoRestores('nhận thưởng chuỗi thói quen', () => {
  const s = must(M.addHabit(fresh(), 'Thiền', ctx(T, { id: 'h9' })));
  for (let i = 0; i < 7; i++) s.habits[0].done.push(M.addDays('2026-11-16', -i));
  return s;
}, (s) => M.claimHabitMilestone(s, 'h9', 7, null, '2026-11-16', ctx(T)));

test('Hoàn tác ghi phút bị chặn nếu Muffin đã tiêu', () => {
  let s = must(M.logMinutes(fresh(), 'home', 45, ctx(T))); // +3
  s = must(M.convertFun(unlock(s), 3, ctx(T)));
  const logId = s.log[0].id;
  const r = M.deleteEntry(s, logId);
  assert.ok(!r.ok);
});
test('Hoàn tác ghi phút ở nhà bị chặn nếu đã dùng phút đó mở hộp', () => {
  let s = must(M.logMinutes(fresh(), 'home', 365, ctx(T)));
  s = must(M.openBox(s, ctx(T, { rand: 0 })));
  s.muffin = 1000; // đủ Muffin để không bị chặn bởi lý do khác
  const r = M.deleteEntry(s, s.log[0].id);
  assert.ok(!r.ok && /mở Hộp/.test(r.error), r.error);
});
test('Xóa bản ghi ở giữa nhật ký: tự trừ lại điểm và phút trong ngày', () => {
  let s = fresh();
  s = must(M.logMinutes(s, 'home', 30, ctx('2026-11-15 09:00')));
  s = must(M.logMinutes(s, 'gym', 60, ctx('2026-11-16 09:00')));
  s = must(M.deleteEntry(s, s.log[0].id));
  assert.strictEqual(s.muffin, 2);
  assert.strictEqual(s.days['2026-11-15'].home, 0);
  assert.strictEqual(s.days['2026-11-16'].gym, 60);
  assert.strictEqual(s.log.length, 1);
});
test('Hoàn tác mua bị chặn nếu món đã dùng', () => {
  let s = must(M.buyItem(rich(100, 0), 'cafe', ctx(T)));
  const buyId = s.log[0].id;
  s = must(M.useItem(s, 'cafe', ctx(T)));
  assert.ok(!M.deleteEntry(s, buyId).ok);
});

test('Tiêu phút: bắt buộc chọn mục, cộng dồn theo mục trong ngày, nhớ mục lần trước', () => {
  let s = fresh(); s.fun = 100;
  assert.ok(!M.spendFun(s, 5, ctx('2026-11-16 09:00')).ok);
  assert.ok(!M.spendFun(s, 5, ctx('2026-11-16 09:00'), 'zalo').ok);
  s = must(M.spendFun(s, 5, ctx('2026-11-16 09:00'), 'tiktok'));
  s = must(M.spendFun(s, 20, ctx('2026-11-16 10:00'), 'tiktok'));
  s = must(M.spendFun(s, 30, ctx('2026-11-16 11:00'), 'game'));
  s = must(M.spendFun(s, 10, ctx('2026-11-17 09:00'), 'youtube'));
  assert.strictEqual(s.fun, 35); assert.strictEqual(s.meta.lastFunApp, 'youtube');
  const u = M.funUseInfo(s, '2026-11-16');
  assert.strictEqual(u.total, 55);
  assert.deepStrictEqual(u.list.map((x) => [x.id, x.minutes]), [['game', 30], ['tiktok', 25]]);
  assert.strictEqual(M.funUseInfo(s, '2026-11-17').total, 10);
  assert.ok(/TikTok/.test(M.describeEntry(s.log[1])));
});
test('Hoàn tác tiêu phút: trả phút về Quỹ và trừ khỏi thống kê theo mục', () => {
  let s = fresh(); s.fun = 50;
  s = must(M.spendFun(s, 5, ctx('2026-11-16 09:00'), 'tiktok'));
  s = must(M.spendFun(s, 15, ctx('2026-11-16 10:00'), 'tiktok'));
  s = must(M.undoLast(s));
  assert.strictEqual(s.fun, 45);
  assert.deepStrictEqual(M.funUseInfo(s, '2026-11-16').list.map((x) => [x.id, x.minutes]), [['tiktok', 5]]);
  s = must(M.undoLast(s));
  assert.strictEqual(M.funUseInfo(s, '2026-11-16').total, 0);
});
test('Thống kê giải trí 7 ngày: cộng theo mục, so với phút học, bỏ ngày ngoài khoảng', () => {
  let s = fresh(); s.fun = 500;
  s = must(M.logMinutes(s, 'home', 120, ctx('2026-11-16 08:00')));
  s = must(M.logMinutes(s, 'gym', 30, ctx('2026-11-14 08:00')));
  s = must(M.spendFun(s, 20, ctx('2026-11-16 20:00'), 'tiktok'));
  s = must(M.spendFun(s, 10, ctx('2026-11-14 20:00'), 'tiktok'));
  s = must(M.spendFun(s, 15, ctx('2026-11-14 21:00'), 'game'));
  s = must(M.spendFun(s, 55, ctx('2026-11-01 21:00'), 'youtube')); // ngoài 7 ngày
  const r = M.funStatsRange(s, '2026-11-16', 7);
  assert.strictEqual(r.days.length, 7); assert.strictEqual(r.days[6].date, '2026-11-16');
  assert.strictEqual(r.fun, 45); assert.strictEqual(r.study, 150); assert.strictEqual(r.avg, 6);
  assert.deepStrictEqual(r.list.map((x) => [x.id, x.minutes]), [['tiktok', 30], ['game', 15]]);
  assert.deepStrictEqual(r.days[4].use, { tiktok: 10, game: 15 }); assert.strictEqual(r.days[4].total, 25);
  assert.strictEqual(M.funStatsRange(s, '2026-11-16', 30).per.youtube, 55);
  assert.strictEqual(M.funStatsRange(fresh(), '2026-11-16', 7).fun, 0);
});
test('Khoảng ngày tùy chọn: thống kê theo ngày kết thúc bất kỳ', () => {
  let s = fresh(); s.fun = 100;
  s = must(M.spendFun(s, 10, ctx('2026-11-12 20:00'), 'tiktok'));
  s = must(M.spendFun(s, 20, ctx('2026-11-15 20:00'), 'game'));
  const r = M.funStatsRange(s, '2026-11-14', 3);
  assert.deepStrictEqual(r.days.map((d) => d.date), ['2026-11-12', '2026-11-13', '2026-11-14']);
  assert.strictEqual(r.fun, 10); assert.deepStrictEqual(r.list.map((x) => x.id), ['tiktok']);
  const st = M.statsRange(s, '2026-11-14', 3);
  assert.strictEqual(st.length, 3); assert.strictEqual(st[0].date, '2026-11-12'); assert.strictEqual(st[2].date, '2026-11-14');
});
test('Giới hạn mỗi mục mỗi ngày: đủ thì khoá, vượt bị từ chối, qua ngày mở lại', () => {
  let s = fresh(); s.fun = 500;
  assert.deepStrictEqual(R.FUN_APPS.map((a) => a.limit), [45, 60, 15, 15, 15, 60, 60]);
  s = must(M.spendFun(s, 30, ctx('2026-11-16 10:00'), 'tiktok'));
  let r = M.spendFun(s, 20, ctx('2026-11-16 11:00'), 'tiktok');
  assert.ok(!r.ok); assert.ok(/còn 15 phút/.test(r.error), r.error);
  s = must(M.spendFun(s, 15, ctx('2026-11-16 12:00'), 'tiktok'));
  const l = M.funAppLimit(s, '2026-11-16', 'tiktok');
  assert.deepStrictEqual([l.used, l.left, l.locked], [45, 0, true]);
  r = M.spendFun(s, 1, ctx('2026-11-16 13:00'), 'tiktok');
  assert.ok(!r.ok); assert.ok(/dùng hết 45 phút/.test(r.error), r.error);
  assert.ok(M.funUseInfo(s, '2026-11-16').list[0].locked);
  s = must(M.spendFun(s, 15, ctx('2026-11-16 14:00'), 'facebook'));
  assert.strictEqual(M.funLimits(s, '2026-11-16').filter((x) => x.locked).length, 2);
  assert.ok(!M.spendFun(s, 61, ctx('2026-11-16 15:00'), 'youtube').ok);
  s = must(M.spendFun(s, 45, ctx('2026-11-17 00:05'), 'tiktok'));
  assert.strictEqual(M.funAppLimit(s, '2026-11-17', 'tiktok').locked, true);
});
test('Hoàn tác lần tiêu phút thì mục bị khoá mở lại', () => {
  let s = fresh(); s.fun = 100;
  s = must(M.spendFun(s, 15, ctx('2026-11-16 10:00', { id: 'ig1' }), 'instagram'));
  assert.ok(M.funAppLimit(s, '2026-11-16', 'instagram').locked);
  s = must(M.deleteEntry(s, 'ig1'));
  assert.deepStrictEqual([M.funAppLimit(s, '2026-11-16', 'instagram').left, s.fun], [15, 100]);
});
test('Bản ghi tiêu phút cũ (chưa có mục) vẫn hoàn tác được', () => {
  let s = fresh(); s.fun = 0;
  s.log.push({ id: 'old1', t: 0, date: '2026-11-10', type: 'spendFun', minutes: 10 });
  s = must(M.deleteEntry(s, 'old1'));
  assert.strictEqual(s.fun, 10);
});

/* ================================================================
 * 7. XUẤT / NHẬP JSON, MIGRATE, SỐ DƯ BAN ĐẦU
 * ================================================================ */
console.log('\n[7] Xuất/Nhập, migrate, số dư ban đầu');
test('Xuất rồi nhập lại JSON giữ nguyên dữ liệu', () => {
  let s = fresh();
  s = must(M.logMinutes(s, 'home', 400, ctx(T)));
  s = must(M.openBox(s, ctx(T, { rand: 0.2 })));
  s = must(M.deposit(s, 5, ctx(T)));
  s = must(M.addHabit(s, 'Đọc sách', ctx(T, { id: 'hx' })));
  s = must(M.addGoals(s, '2026-11-16', ['Làm bài tập'], '2026-11-16', ctx(T)));
  s = must(M.addTasks(s, 'Ôn chương 1\nĐọc sách', ctx(T)));
  const text = M.exportData(s, vn(T));
  const r = M.importData(text, vn(T));
  assert.ok(r.ok, r.error);
  assert.deepStrictEqual(r.state, s);
});
test('Nhập file sai bị từ chối', () => {
  assert.ok(!M.importData('không phải json', 0).ok);
  assert.ok(!M.importData('{"a":1}', 0).ok);
  assert.ok(!M.importData(JSON.stringify({ app: 'muffin-study-game', state: { muffin: -3 } }), 0).ok);
});
test('Migrate dữ liệu thiếu trường (schema 0) → điền mặc định', () => {
  const s = M.migrate({ muffin: 12, kho: 3 }, vn(T));
  assert.strictEqual(s.schemaVersion, M.SCHEMA_VERSION);
  assert.strictEqual(s.muffin, 12); assert.strictEqual(s.fun, 0);
  assert.deepStrictEqual(s.goalDays, {}); assert.deepStrictEqual(s.tasks, []); assert.strictEqual(s.inventory.wish, 0);
  assert.strictEqual(s.dayStreak.cycleBase, 0);
});
test('Số dư ban đầu: Chu kì, phút lẻ, chuỗi, mốc đã nhận', () => {
  const today = '2026-11-16';
  let s = fresh();
  s = must(M.applySetup(s, {
    muffin: 50, kho: 120, fun: 25, cycles: 3,
    rem: { home: 7, class: 0, work: 14, gym: 0 }, dayStreak: 12, dayIncludesToday: false, dayClaimedUpTo: 10,
    inventory: { movie: 2 },
  }, today));
  assert.strictEqual(M.computeDayStreak(s, today).count, 12);
  assert.strictEqual(M.computeDayStreak(s, today).cycles, 3);
  const st = M.milestoneStatus(R.DAY_STREAK_REWARDS, M.computeDayStreak(s, today), s.dayStreak.claims);
  assert.deepStrictEqual(st.slice(0, 4).map((x) => x.status), ['claimed', 'claimed', 'claimed', 'locked']);
  // phút lẻ 7 + 8 phút → +1 Muffin
  s = must(M.logMinutes(s, 'home', 8, ctx('2026-11-16 09:00')));
  assert.strictEqual(s.muffin, 51);
  // hôm nay đủ 60 phút → chuỗi 13
  s = must(M.logMinutes(s, 'home', 57, ctx('2026-11-16 10:00')));
  assert.strictEqual(M.computeDayStreak(s, today).count, 13);
  assert.ok(!M.applySetup(s, { dayStreak: 76 }, today).ok); // tối đa 75 (1 chu kì)
  assert.strictEqual(M.computeDayStreak(s, today).cycles, 3); // Chu Kì khai báo vẫn giữ sau khi ghi thêm
});
test('Migrate v1 → v2: 10 ô mục tiêu cũ thành mục tiêu hôm nay', () => {
  const old = {
    schemaVersion: 1, muffin: 5, kho: 0,
    goals: { date: '2026-11-16', items: [{ text: 'Ôn tiếng Anh', done: true }, { text: '', done: false }, { text: 'Tập gym', done: false }] },
  };
  const s = M.migrate(old, vn('2026-11-16 09:00'));
  assert.strictEqual(s.goals, undefined);
  const g = M.goalsOf(s, '2026-11-16');
  assert.deepStrictEqual(g.map((x) => [x.text, x.done]), [['Ôn tiếng Anh', true], ['Tập gym', false]]);
});

/* ================================================================
 * 8. LUẬT MỚI: CHU KÌ 75 NGÀY, GỬI KHO MỖI NGÀY, GIỚI HẠN 2 TIẾNG
 * ================================================================ */
console.log('\n[8] Chu Kì 75 ngày / Gửi Kho 5 / Giới hạn 120 phút');
function runDays(s, endDay, n) { for (let i = n - 1; i >= 0; i--) s = logDay(s, M.addDays(endDay, -i), 60); return s; }
test('Chuỗi 75 ngày: ngày 75 = 75/75, Chu Kì +1; ngày 76 quay về ngày 1', () => {
  let s = runDays(fresh(), '2026-11-16', 75);
  let st = M.computeDayStreak(s, '2026-11-16');
  assert.deepStrictEqual([st.count, st.total, st.cycles], [75, 75, 1]);
  s = logDay(s, '2026-11-17', 60);
  st = M.computeDayStreak(s, '2026-11-17');
  assert.deepStrictEqual([st.count, st.total, st.cycles, st.runStart], [1, 76, 1, '2026-11-17']);
});
test('Chuỗi 80 ngày: ngày 5 của chu kì 2, nhận lại được mốc 5', () => {
  let s = runDays(fresh(), '2026-11-16', 75);
  s = must(M.claimDayMilestone(s, 5, '2026-11-16', ctx('2026-11-16 21:00')));
  assert.ok(!M.claimDayMilestone(s, 5, '2026-11-16', ctx('2026-11-16 21:01')).ok);
  for (let i = 1; i <= 5; i++) s = logDay(s, M.addDays('2026-11-16', i), 60);
  const st = M.computeDayStreak(s, '2026-11-21');
  assert.deepStrictEqual([st.count, st.cycles], [5, 1]);
  const before = s.muffin;
  s = must(M.claimDayMilestone(s, 5, '2026-11-21', ctx('2026-11-21 21:00')));
  assert.strictEqual(s.muffin, before + 20);
  assert.ok(!M.claimDayMilestone(s, 10, '2026-11-21', ctx('2026-11-21 21:00')).ok);
});
test('Chu Kì không mất khi chuỗi đứt; đi hết 150 ngày = 2 Chu Kì', () => {
  let s = runDays(fresh(), '2026-06-01', 150);
  assert.strictEqual(M.computeDayStreak(s, '2026-06-01').cycles, 2);
  assert.strictEqual(M.computeDayStreak(s, '2026-06-01').count, 75);
  const st = M.computeDayStreak(s, '2026-06-10'); // đã đứt
  assert.deepStrictEqual([st.count, st.cycles], [0, 2]);
});
test('Chưa gửi đủ 5 Muffin vào Kho trong ngày thì chưa đổi phút được', () => {
  let s = rich(50, 0);
  let r = M.convertFun(s, 2, ctx('2026-11-16 09:00'));
  assert.ok(!r.ok && /gửi đủ 5/.test(r.error), r.error);
  s = must(M.deposit(s, 3, ctx('2026-11-16 09:05')));
  assert.ok(!M.convertFun(s, 2, ctx('2026-11-16 09:06')).ok);
  s = must(M.deposit(s, 2, ctx('2026-11-16 09:07')));
  assert.strictEqual(M.funConvertInfo(s, '2026-11-16').khoOk, true);
  s = must(M.convertFun(s, 2, ctx('2026-11-16 09:08')));
  assert.strictEqual(s.fun, 10);
  // sang ngày mới phải gửi lại
  assert.ok(!M.convertFun(s, 1, ctx('2026-11-17 09:00')).ok);
});
test('Mỗi ngày đổi tối đa 120 phút (24 Muffin); mai đổi tiếp được', () => {
  let s = unlock(rich(100, 0));
  assert.ok(!M.convertFun(s, 25, ctx('2026-11-16 09:00')).ok);
  s = must(M.convertFun(s, 20, ctx('2026-11-16 09:00')));
  const info = M.funConvertInfo(s, '2026-11-16');
  assert.deepStrictEqual([info.converted, info.leftMin, info.maxMuffin], [100, 20, 4]);
  assert.ok(!M.convertFun(s, 5, ctx('2026-11-16 10:00')).ok);
  s = must(M.convertFun(s, 4, ctx('2026-11-16 10:00')));
  assert.strictEqual(M.funConvertInfo(s, '2026-11-16').leftMin, 0);
  assert.ok(!M.convertFun(s, 1, ctx('2026-11-16 11:00')).ok);
  s = must(M.convertFun(unlock(s, '2026-11-17'), 1, ctx('2026-11-17 09:00')));
  assert.strictEqual(s.fun, 125);
});
test('Hoàn tác gửi Kho / đổi phút trả lại số đã gửi và số phút đã đổi trong ngày', () => {
  let s = rich(50, 0);
  s = must(M.deposit(s, 5, ctx(T)));
  s = must(M.convertFun(s, 10, ctx(T)));
  assert.deepStrictEqual([s.days['2026-11-16'].deposited, s.days['2026-11-16'].conv], [5, 50]);
  s = must(M.undoLast(s));
  assert.strictEqual(s.days['2026-11-16'].conv, 0);
  s = must(M.undoLast(s));
  assert.strictEqual(s.days['2026-11-16'].deposited, 0);
  assert.ok(!M.funConvertInfo(s, '2026-11-16').khoOk);
});

test('Mốc Gửi Kho: 5 → 120 phút, 10 → 135 phút, 15 → 150 phút', () => {
  let s = rich(100, 0);
  const D = '2026-11-16';
  s = must(M.deposit(s, 5, ctx('2026-11-16 09:00')));
  assert.deepStrictEqual([M.funConvertInfo(s, D).maxMin, M.funConvertInfo(s, D).goalKho], [120, 10]);
  s = must(M.convertFun(s, 24, ctx('2026-11-16 09:01')));
  assert.ok(!M.convertFun(s, 1, ctx('2026-11-16 09:02')).ok);
  s = must(M.deposit(s, 5, ctx('2026-11-16 09:03')));
  assert.deepStrictEqual([M.funConvertInfo(s, D).maxMin, M.funConvertInfo(s, D).leftMin], [135, 15]);
  s = must(M.convertFun(s, 3, ctx('2026-11-16 09:04')));
  assert.ok(!M.convertFun(s, 1, ctx('2026-11-16 09:05')).ok);
  s = must(M.deposit(s, 7, ctx('2026-11-16 09:06')));
  const i = M.funConvertInfo(s, D);
  assert.deepStrictEqual([i.maxMin, i.leftMin, i.next, i.goalKho], [150, 15, null, 15]);
  s = must(M.convertFun(s, 3, ctx('2026-11-16 09:07')));
  assert.strictEqual(s.days[D].conv, 150);
});
test('Xóa lần gửi Kho bị chặn nếu phút đã đổi cần mốc đó', () => {
  let s = rich(100, 0);
  s = must(M.deposit(s, 5, ctx(T)));
  s = must(M.deposit(s, 5, ctx(T)));
  s = must(M.convertFun(s, 27, ctx(T))); // 135 phút, cần mốc 10
  const dep2 = s.log.filter((e) => e.type === 'deposit')[1];
  const r = M.deleteEntry(s, dep2.id);
  assert.ok(!r.ok && /hoàn tác lần đổi phút/.test(r.error), r.error);
  s = must(M.deposit(s, 1, ctx(T)));
  s = must(M.undoLast(s)); // còn 10 vẫn đủ mốc 10
  assert.strictEqual(s.days['2026-11-16'].deposited, 10);
  s = must(M.undoLast(s)); // gỡ lần đổi phút
  s = must(M.undoLast(s)); // rồi rút Kho được
  assert.strictEqual(s.days['2026-11-16'].deposited, 5);
});

/* ================================================================
 * 9. MỤC TIÊU THEO NGÀY + KHO NHIỆM VỤ
 * ================================================================ */
console.log('\n[9] Mục tiêu theo ngày / Kho nhiệm vụ');
const D = '2026-11-16';
test('Thêm mục tiêu: không giới hạn số mục, bỏ mục trùng (không phân biệt hoa thường)', () => {
  let s = fresh();
  const r = M.addGoals(s, D, ['Ôn bài', 'ôn bài', '  ', 'Tập gym'], D, ctx(T));
  s = must(r);
  assert.deepStrictEqual([r.added, r.dup], [2, 1]);
  const many = []; for (let i = 0; i < 30; i++) many.push('Việc ' + i);
  s = must(M.addGoals(s, D, many, D, ctx(T)));
  s = must(M.addGoals(s, D, ['Thêm nữa'], D, ctx(T)));
  assert.strictEqual(M.goalsOf(s, D).length, 33);
});
function tenGoals() {
  const list = []; for (let i = 1; i <= 12; i++) list.push('Mục tiêu ' + i);
  return must(M.addGoals(fresh(), D, list, D, ctx(T)));
}
function tick(s, i) { const r = M.toggleGoal(s, D, M.goalsOf(s, D)[i].id, D, ctx(T)); return r; }
test('Xong 10 mục tiêu trong ngày → +2 Muffin (1 lần/ngày), có ghi nhật ký', () => {
  let s = tenGoals();
  for (let i = 0; i < 9; i++) s = must(tick(s, i));
  assert.strictEqual(s.muffin, 0);
  const r = tick(s, 9); s = must(r);
  assert.deepStrictEqual([r.bonus, s.muffin, s.days[D].earned, s.days[D].goalBonus], [2, 2, 2, 2]);
  assert.strictEqual(s.log[s.log.length - 1].type, 'goalBonus');
  s = must(tick(s, 10)); s = must(tick(s, 11)); // mục 11, 12 không cộng thêm
  assert.strictEqual(s.muffin, 2);
  assert.strictEqual(s.log.filter((e) => e.type === 'goalBonus').length, 1);
});
test('Bỏ tick xuống dưới 10 → trừ lại 2 Muffin; tick lại → được lại', () => {
  let s = tenGoals();
  for (let i = 0; i < 10; i++) s = must(tick(s, i));
  const r = tick(s, 3); s = must(r);
  assert.deepStrictEqual([r.bonus, s.muffin, s.days[D].goalBonus, s.log.length], [-2, 0, 0, 0]);
  s = must(tick(s, 3));
  assert.strictEqual(s.muffin, 2);
  // đã tiêu hết Muffin thưởng thì không bỏ tick được
  s.muffin = 1;
  assert.ok(!tick(s, 0).ok);
});
test('Hoàn tác thưởng mục tiêu: trừ 2 Muffin, tick lại đủ 10 thì nhận lại', () => {
  let s = tenGoals();
  for (let i = 0; i < 10; i++) s = must(tick(s, i));
  s = must(M.undoLast(s));
  assert.deepStrictEqual([s.muffin, s.days[D].goalBonus, s.days[D].earned], [0, 0, 0]);
  s = must(tick(s, 10)); // mục thứ 11 → đủ ≥ 10 lại → nhận lại
  assert.strictEqual(s.muffin, 2);
});
test('Xóa 1 mục đã tick làm còn dưới 10 → trừ lại thưởng', () => {
  let s = tenGoals();
  for (let i = 0; i < 10; i++) s = must(tick(s, i));
  s = must(M.removeGoal(s, D, M.goalsOf(s, D)[0].id, D));
  assert.deepStrictEqual([s.muffin, s.days[D].goalBonus], [0, 0]);
});
function goals(n) {
  const list = []; for (let i = 1; i <= n; i++) list.push('Mục tiêu ' + i);
  return must(M.addGoals(fresh(), D, list, D, ctx(T)));
}
test('Đủ 15 mục tiêu → thêm +1 Muffin (tổng 3), bản ghi riêng cho từng mốc', () => {
  let s = goals(17);
  for (let i = 0; i < 14; i++) s = must(tick(s, i));
  assert.deepStrictEqual([s.muffin, M.goalBonusInfo(s, D).need, M.goalBonusInfo(s, D).reward], [2, 15, 1]);
  const r = tick(s, 14); s = must(r);
  assert.deepStrictEqual([r.bonus, r.entry.tier, s.muffin, s.days[D].goalBonus, s.days[D].earned], [1, 15, 3, 3, 3]);
  assert.deepStrictEqual(s.log.filter((e) => e.type === 'goalBonus').map((e) => [e.tier, e.amount]), [[10, 2], [15, 1]]);
  s = must(tick(s, 15)); s = must(tick(s, 16)); // mục 16, 17 không cộng thêm
  assert.strictEqual(s.muffin, 3);
  assert.deepStrictEqual([M.goalBonusInfo(s, D).reward, M.goalBonusInfo(s, D).total], [0, 3]);
});
test('Bỏ tick từ 15 xuống 14 → trừ 1; xuống 9 → trừ thêm 2; hoàn tác mốc 15 chỉ trừ 1', () => {
  let s = goals(15);
  for (let i = 0; i < 15; i++) s = must(tick(s, i));
  let r = tick(s, 0); s = must(r);
  assert.deepStrictEqual([r.bonus, s.muffin, s.days[D].goalBonus], [-1, 2, 2]);
  for (let i = 1; i <= 5; i++) s = must(tick(s, i)); // còn 9 mục xong
  assert.deepStrictEqual([s.muffin, s.days[D].goalBonus, s.log.filter((e) => e.type === 'goalBonus').length], [0, 0, 0]);
  for (let i = 0; i <= 5; i++) s = must(tick(s, i)); // lại đủ 15
  assert.strictEqual(s.muffin, 3);
  s = must(M.undoLast(s));
  assert.deepStrictEqual([s.muffin, s.days[D].goalBonus, M.goalBonusInfo(s, D).level], [2, 2, 1]);
});
test('Sửa được mục tiêu của ngày mai và 6 ngày tới; không sửa ngày đã qua hoặc quá xa', () => {
  let s = fresh();
  const tmr = M.addDays(D, 1), d6 = M.addDays(D, 6);
  s = must(M.addGoals(s, tmr, ['Đi bơi'], D, ctx(T)));
  s = must(M.addGoals(s, d6, ['Ôn thi'], D, ctx(T)));
  assert.ok(!M.addGoals(s, M.addDays(D, 7), ['Xa quá'], D, ctx(T)).ok);
  assert.ok(!M.addGoals(s, M.addDays(D, -1), ['Hôm qua'], D, ctx(T)).ok);
  const id = M.goalsOf(s, tmr)[0].id;
  s = must(M.editGoal(s, tmr, id, 'Đi bơi 30 phút', D));
  assert.strictEqual(M.goalsOf(s, tmr)[0].text, 'Đi bơi 30 phút');
  // ngày mai chưa tick được, tới ngày mai thì tick được
  assert.ok(!M.toggleGoal(s, tmr, id, D).ok);
  s = must(M.toggleGoal(s, tmr, id, tmr, ctx(T)));
  assert.strictEqual(M.goalsOf(s, tmr)[0].done, true);
  // xóa bằng cách để trống tên
  s = must(M.editGoal(s, d6, M.goalsOf(s, d6)[0].id, '   ', D));
  assert.strictEqual(M.goalsOf(s, d6).length, 0);
});
test('Mỗi ngày một danh sách riêng: hôm sau không mang tick của hôm trước', () => {
  let s = must(M.addGoals(fresh(), D, ['Đọc sách'], D, ctx(T)));
  s = must(M.toggleGoal(s, D, M.goalsOf(s, D)[0].id, D, ctx(T)));
  assert.strictEqual(M.goalsOf(s, M.addDays(D, 1)).length, 0);
  s = must(M.copyGoals(s, D, M.addDays(D, 1), D, ctx(T)));
  assert.deepStrictEqual(M.goalsOf(s, M.addDays(D, 1)).map((g) => [g.text, g.done]), [['Đọc sách', false]]);
  assert.strictEqual(M.goalsOf(s, D)[0].done, true);
});
test('Kho nhiệm vụ: thêm nhiều dòng, bỏ trùng, sửa, xóa', () => {
  let s = fresh();
  const r = M.addTasks(s, 'Ôn chương 3\n\nTập gym chân\nôn chương 3\nĐọc 20 trang', ctx(T));
  s = must(r);
  assert.deepStrictEqual([r.added, r.dup, s.tasks.length], [3, 1, 3]);
  assert.ok(!M.addTasks(s, 'Tập gym chân', ctx(T)).ok);
  assert.ok(!M.editTask(s, s.tasks[0].id, 'Đọc 20 trang').ok); // trùng tên khác
  s = must(M.editTask(s, s.tasks[0].id, 'Ôn chương 3 và 4'));
  s = must(M.removeTask(s, s.tasks[1].id));
  assert.deepStrictEqual(s.tasks.map((k) => k.text), ['Ôn chương 3 và 4', 'Đọc 20 trang']);
});
test('Lấy nhiệm vụ từ Kho vào mục tiêu của 1 ngày; nhiệm vụ vẫn ở lại kho', () => {
  let s = must(M.addTasks(fresh(), ['A', 'B', 'C'], ctx(T)));
  const ids = s.tasks.map((k) => k.id);
  s = must(M.addTasksToDay(s, [ids[0], ids[2]], M.addDays(D, 2), D, ctx(T)));
  assert.deepStrictEqual(M.goalsOf(s, M.addDays(D, 2)).map((g) => g.text), ['A', 'C']);
  assert.strictEqual(s.tasks.length, 3);
  const r = M.addTasksToDay(s, [ids[0]], M.addDays(D, 2), D, ctx(T));
  assert.ok(!r.ok); // đã có trong ngày đó
  assert.ok(!M.addTasksToDay(s, [], D, D, ctx(T)).ok);
});
test('Dọn mục tiêu cũ hơn 60 ngày', () => {
  const s = fresh();
  s.goalDays['2026-08-01'] = [{ id: 'x', text: 'Cũ', done: false }];
  s.goalDays['2026-11-10'] = [{ id: 'y', text: 'Mới', done: false }];
  const s2 = M.pruneGoalDays(s, D);
  assert.deepStrictEqual(Object.keys(s2.goalDays), ['2026-11-10']);
});
test('Ghi phút sau 0h: chọn tính cho hôm qua (tới trước 1:30 sáng)', () => {
  let s = fresh();
  assert.strictEqual(M.lateYesterday(vn('2026-11-18 01:00')), '2026-11-17');
  assert.strictEqual(M.lateYesterday(vn('2026-11-18 01:29')), '2026-11-17');
  assert.strictEqual(M.lateYesterday(vn('2026-11-18 01:30')), null);
  assert.strictEqual(M.lateYesterday(vn('2026-11-17 21:00')), null);
  const r = M.logMinutes(s, 'class', 240, ctx('2026-11-18 01:00', { date: '2026-11-17' }));
  assert.ok(r.ok);
  assert.strictEqual(r.entry.date, '2026-11-17'); assert.strictEqual(r.entry.late, 1);
  assert.strictEqual(r.state.days['2026-11-17'].class, 240);
  assert.ok(!r.state.days['2026-11-18'] || !r.state.days['2026-11-18'].class);
  assert.strictEqual(r.state.muffin, s.muffin + Math.floor(240 / R.MINUTES_PER_MUFFIN.class));
  // Chọn hôm nay vẫn như cũ
  const r2 = M.logMinutes(s, 'class', 30, ctx('2026-11-18 01:00', { date: '2026-11-18' }));
  assert.strictEqual(r2.entry.date, '2026-11-18'); assert.ok(!r2.entry.late);
  // Từ 1:30 hoặc lùi quá 1 ngày thì không được
  assert.ok(!M.logMinutes(s, 'class', 30, ctx('2026-11-18 01:30', { date: '2026-11-17' })).ok);
  assert.ok(!M.logMinutes(s, 'class', 30, ctx('2026-11-18 01:00', { date: '2026-11-16' })).ok);
  // Hoàn tác trả lại đúng ngày hôm qua
  s = M.undoLast(r.state).state;
  assert.strictEqual(s.days['2026-11-17'].class || 0, 0);
});
test('Ghi bù hôm qua đủ phút ở nhà thì mở được hộp của hôm qua trước 1:30 sáng', () => {
  let s = fresh();
  const r = M.logMinutes(s, 'home', R.BOX.HOME_MINUTES_PER_DAY, ctx('2026-11-18 01:00', { date: '2026-11-17' }));
  assert.strictEqual(r.entry.boxGained, 1);
  s = r.state;
  assert.strictEqual(M.boxDay(s, vn('2026-11-18 01:20')), '2026-11-17');
  assert.strictEqual(M.boxDay(s, vn('2026-11-18 05:00')), '2026-11-18');
  const o = M.openBox(s, ctx('2026-11-18 01:20', { rand: 0 }));
  assert.ok(o.ok);
  assert.strictEqual(o.entry.date, '2026-11-17');
  assert.strictEqual(o.state.days['2026-11-17'].box, 1);
  assert.ok(!o.state.days['2026-11-18'] || !o.state.days['2026-11-18'].box);
  assert.strictEqual(M.boxDay(o.state, vn('2026-11-18 01:40')), '2026-11-18');
  // Hoàn tác mở hộp trả lại hộp hôm qua
  const u = M.undoLast(o.state).state;
  assert.strictEqual(u.days['2026-11-17'].box, 0);
});
test('Mục tiêu đổi ngày lúc 4h sáng: 1h sáng vẫn tick được mục tiêu hôm trước', () => {
  assert.strictEqual(M.goalDayKey(vn('2026-11-18 01:00')), '2026-11-17');
  assert.strictEqual(M.goalDayKey(vn('2026-11-18 03:59')), '2026-11-17');
  assert.strictEqual(M.goalDayKey(vn('2026-11-18 04:00')), '2026-11-18');
  assert.strictEqual(M.goalDayKey(vn('2026-11-17 23:30')), '2026-11-17');
  const D17 = '2026-11-17';
  let s = must(M.addGoals(fresh(), D17, Array.from({ length: 10 }, (_, i) => 'Mục ' + i), D17, ctx('2026-11-17 08:00')));
  const ids = M.goalsOf(s, D17).map((g) => g.id);
  for (let i = 0; i < 9; i++) s = must(M.toggleGoal(s, D17, ids[i], D17, ctx('2026-11-17 22:00')));
  // 1h sáng ngày 18: hôm nay của mục tiêu vẫn là 17
  const now = '2026-11-18 01:00';
  const r = M.toggleGoal(s, D17, ids[9], M.goalDayKey(vn(now)), ctx(now));
  assert.ok(r.ok);
  assert.strictEqual(r.bonus, 2);
  assert.strictEqual(r.entry.date, D17);
  assert.strictEqual(r.state.days[D17].goalBonus, 2);
  // 4h sáng thì hết tick được
  assert.ok(!M.toggleGoal(s, D17, ids[9], M.goalDayKey(vn('2026-11-18 04:00')), ctx('2026-11-18 04:00')).ok);
});
test('Thói quen Số lần: cộng dồn, bỏ ngày không về 0, mỗi mốc nhận 1 lần', () => {
  const T0 = '2026-11-19';
  let s = must(M.addHabit(fresh(), 'Đi gym', ctx('2026-11-19 08:00'), 'count'));
  const id = s.habits[0].id;
  assert.strictEqual(s.habits[0].kind, 'count');
  // làm cách ngày: hôm qua và hôm nay
  s = must(M.toggleHabitDay(s, id, M.addDays(T0, -1), T0));
  s = must(M.toggleHabitDay(s, id, T0, T0));
  let info = M.habitMilestones(s.habits[0], T0);
  assert.strictEqual(info.kind, 'count'); assert.strictEqual(info.count, 2); assert.ok(info.todayDone);
  assert.strictEqual(info.ms.find((m) => m.at === 2).status, 'ready');
  // 2 ngày sau (bỏ 1 ngày ở giữa) vẫn còn 2 lần
  assert.strictEqual(M.habitMilestones(s.habits[0], M.addDays(T0, 2)).count, 2);
  const mu2 = s.muffin;
  const r = M.claimHabitMilestone(s, id, 2, null, T0, ctx('2026-11-19 09:00'));
  assert.ok(r.ok); assert.strictEqual(r.state.muffin, mu2 + 2); assert.strictEqual(r.entry.kind, 'count');
  assert.ok(M.describeEntry(r.entry).includes('mốc 2 lần'));
  assert.ok(!M.claimHabitMilestone(r.state, id, 2, null, T0, ctx('2026-11-19 09:01')).ok); // đã nhận
  assert.ok(!M.claimHabitMilestone(r.state, id, 4, null, T0, ctx('2026-11-19 09:02')).ok); // chưa tới
  // bỏ tick rồi tick lại không nhận lại được
  let s2 = must(M.toggleHabitDay(r.state, id, T0, T0));
  s2 = must(M.toggleHabitDay(s2, id, T0, T0));
  assert.strictEqual(M.habitMilestones(s2.habits[0], T0).ms.find((m) => m.at === 2).status, 'claimed');
});
test('Thói quen Số lần: bảng thưởng chỉ có Muffin, mốc lặp sau 50', () => {
  const T0 = '2026-11-19';
  const exp = { 2: '2 Muffin', 4: '2 Muffin', 6: '3 Muffin', 8: '3 Muffin', 10: '4 Muffin',
    12: '5 Muffin', 14: '5 Muffin', 16: '6 Muffin', 18: '8 Muffin',
    20: '15 Muffin', 25: '12 Muffin', 30: '15 Muffin', 35: '15 Muffin',
    40: '20 Muffin', 45: '15 Muffin', 50: '25 Muffin' };
  assert.ok(R.HABIT_COUNT_REWARDS.every((m) => Object.keys(m.reward).join() === 'muffin'), 'chỉ được thưởng Muffin');
  Object.keys(exp).forEach((at) => {
    const m = R.HABIT_COUNT_REWARDS.find((x) => x.at === +at);
    assert.ok(m, 'thiếu mốc ' + at); assert.strictEqual(M.rewardText(m.reward), exp[at]);
  });
  assert.deepStrictEqual(R.HABIT_COUNT_REWARDS.map((m) => m.at), [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 25, 30, 35, 40, 45, 50]);
  let s = must(M.addHabit(fresh(), 'Đọc', ctx('2026-11-19 08:00'), 'count'));
  const id = s.habits[0].id;
  s.habits[0].done = Array.from({ length: 56 }, (_, i) => M.addDays(T0, -i)).sort();
  const ms = M.habitMilestones(s.habits[0], T0).ms;
  assert.deepStrictEqual(ms.filter((m) => m.at > 50).map((m) => [m.at, m.status]), [[53, 'ready'], [56, 'ready'], [59, 'locked']]);
  // Mốc 20: 15 Muffin, không cần chọn
  const fun0 = s.fun, mu20 = s.muffin;
  const c20 = M.claimHabitMilestone(s, id, 20, null, T0, ctx('2026-11-19 09:00'));
  assert.ok(c20.ok); assert.strictEqual(c20.state.muffin, mu20 + 15); assert.strictEqual(c20.state.fun, fun0);
  assert.ok(M.describeEntry(c20.entry).endsWith('15 Muffin'));
  const u20 = M.undoLast(c20.state); assert.ok(u20.ok); assert.strictEqual(u20.state.muffin, mu20);
  // Mốc 25 và mốc lặp 53: +12 và +15 Muffin thường, hoàn tác trừ lại
  const mu0 = s.muffin;
  const c25 = M.claimHabitMilestone(s, id, 25, null, T0, ctx('2026-11-19 10:00'));
  assert.strictEqual(c25.state.muffin, mu0 + 12);
  assert.strictEqual(c25.state.days[T0].earned, 12);
  const c53 = M.claimHabitMilestone(c25.state, id, 53, null, T0, ctx('2026-11-19 10:01'));
  assert.ok(c53.ok); assert.strictEqual(c53.state.muffin, mu0 + 27);
  assert.ok(!M.claimHabitMilestone(c53.state, id, 59, null, T0, ctx('2026-11-19 10:02')).ok);
  const u = M.undoLast(c53.state);
  assert.ok(u.ok); assert.strictEqual(u.state.muffin, mu0 + 12);
  assert.strictEqual(M.habitMilestones(u.state.habits[0], T0).ms.find((m) => m.at === 53).status, 'ready');
  // Mốc 50: 25 Muffin, không có món
  const c50 = M.claimHabitMilestone(s, id, 50, null, T0, ctx('2026-11-19 10:03'));
  assert.strictEqual(c50.state.muffin, mu0 + 25);
  assert.deepStrictEqual(c50.state.inventory, s.inventory);
});
test('Thói quen chuỗi vẫn như cũ khi có thêm kiểu Số lần', () => {
  const T0 = '2026-11-19';
  let s = must(M.addHabit(fresh(), 'Đọc sách', ctx('2026-11-19 08:00')));
  assert.ok(!s.habits[0].kind);
  const id = s.habits[0].id;
  s.habits[0].done = [M.addDays(T0, -2), M.addDays(T0, -1), T0];
  const info = M.habitMilestones(s.habits[0], T0);
  assert.strictEqual(info.kind, 'streak'); assert.strictEqual(info.count, 3);
  assert.strictEqual(info.ms.find((m) => m.at === 3).status, 'ready');
  const r = M.claimHabitMilestone(s, id, 3, null, T0, ctx('2026-11-19 09:00'));
  assert.ok(r.ok); assert.ok(!r.entry.kind);
  // gãy chuỗi thì về 0 (khác Số lần)
  assert.strictEqual(M.habitMilestones(r.state.habits[0], M.addDays(T0, 2)).count, 0);
});

/* ================================================================
 * TĂNG TỐC MUA ĐỒ (v1.16): Heo Đất, Ứng Trước, Tuần Cày
 * ================================================================ */
console.log('\n[v1.16] Heo Đất, Ứng Trước, Tuần Cày');
test('Heo Đất: gửi Kho +30%, giới hạn giải trí còn nửa, huỷ thì trừ lại thưởng', () => {
  let s = fresh(); s.muffin = 100;
  s = must(M.startHeo(s, 'buy1m', ctx('2026-11-20 08:00')));
  assert.strictEqual(M.heoInfo(s).price, 777);
  const d = M.deposit(s, 10, ctx('2026-11-20 08:05'));
  assert.ok(d.ok); assert.strictEqual(d.state.kho, 13); assert.strictEqual(d.entry.bonus, 3);
  s = d.state;
  // gửi 10: mốc Heo Đất 75
  assert.strictEqual(M.funConvertInfo(s, '2026-11-20').maxMin, 75);
  s = must(M.deposit(s, 5, ctx('2026-11-20 08:06'))); // +1 thưởng
  assert.strictEqual(s.kho, 19); assert.strictEqual(s.heo.bonus, 4);
  assert.strictEqual(M.funConvertInfo(s, '2026-11-20').maxMin, 90);
  // không có Heo Đất: giới hạn đầy đủ
  const c = must(M.cancelHeo(s, ctx('2026-11-20 08:07')));
  assert.strictEqual(c.kho, 15); assert.strictEqual(c.heo, null);
  assert.strictEqual(M.funConvertInfo(c, '2026-11-20').maxMin, 150);
  // hoàn tác huỷ → lấy lại Heo Đất và thưởng
  const u = must(M.undoLast(c));
  assert.strictEqual(u.kho, 19); assert.strictEqual(u.heo.bonus, 4);
  // hoàn tác lần gửi có thưởng
  const u2 = must(M.undoLast(u));
  assert.strictEqual(u2.kho, 13); assert.strictEqual(u2.heo.bonus, 3); assert.strictEqual(u2.muffin, 90);
});
test('Heo Đất: Kho đủ giá thì tự xong, hoàn tác lần gửi thì nuôi lại', () => {
  let s = fresh(); s.muffin = 100; s.kho = 100;
  s = must(M.startHeo(s, 'buy100', ctx('2026-11-20 08:00'))); // giá 111
  const d = M.deposit(s, 10, ctx('2026-11-20 08:01'));
  assert.strictEqual(d.state.kho, 113); assert.strictEqual(d.state.heo, null); assert.ok(d.entry.heoDone);
  const u = must(M.undoLast(d.state));
  assert.strictEqual(u.kho, 100); assert.strictEqual(u.heo.item, 'buy100'); assert.strictEqual(u.heo.bonus, 0);
  assert.ok(!M.startHeo(fresh(), 'nope', ctx('2026-11-20 08:00')).ok);
});
test('Ứng Trước: cần nửa giá, lãi theo kỳ hạn 7/14/30 ngày', () => {
  let s = fresh(); s.kho = 388;
  assert.ok(!M.loanQuote(s, 'buy1m', '2026-11-20').can); // cần 389
  s.kho = 450;
  const q = M.loanQuote(s, 'buy1m', '2026-11-20');
  assert.ok(q.can); assert.strictEqual(q.short, 327);
  assert.deepStrictEqual(q.terms.map((t) => [t.days, t.pct, t.total, t.perDay]), [[7, 3, 337, 49], [14, 6, 347, 25], [30, 9, 357, 12]]);
  const r = M.takeLoan(s, 'buy1m', 2, ctx('2026-11-20 09:00'));
  assert.ok(r.ok);
  s = r.state;
  assert.strictEqual(s.kho, 0); assert.strictEqual(s.inventory.buy1m, 1);
  assert.strictEqual(s.loan.total, 357); assert.strictEqual(s.loan.due, '2026-12-20');
  assert.ok(!M.takeLoan(s, 'buy100', 0, ctx('2026-11-20 09:01')).ok); // chỉ 1 khoản nợ
  assert.ok(!M.startHeo(s, 'buy100', ctx('2026-11-20 09:01')).ok);    // đang nợ không nuôi Heo
  assert.strictEqual(M.funConvertInfo(s, '2026-11-20').maxMin, 60);   // giới hạn còn nửa
  // hoàn tác khi chưa trả gì
  const u = must(M.undoLast(s));
  assert.strictEqual(u.kho, 450); assert.strictEqual(u.inventory.buy1m, 0); assert.strictEqual(u.loan, null);
});
test('Ứng Trước: 50% Muffin kiếm được tự trả nợ, số lẻ cộng dồn, tính vào Gửi Kho', () => {
  let s = fresh(); s.kho = 450;
  s = must(M.takeLoan(s, 'buy1m', 2, ctx('2026-11-20 09:00')));
  const a = M.logMinutes(s, 'home', 60, ctx('2026-11-20 10:00')); // +4 → trả 2
  assert.strictEqual(a.entry.loanPay, 2); assert.strictEqual(a.state.muffin, 2); assert.strictEqual(a.state.loan.paid, 2);
  s = a.state;
  s = must(M.logMinutes(s, 'home', 15, ctx('2026-11-20 10:10'))); // +1 → trả 0
  assert.strictEqual(s.muffin, 3); assert.strictEqual(s.loan.paid, 2);
  const b = M.logMinutes(s, 'home', 15, ctx('2026-11-20 10:20')); // +1 → trả 1
  assert.strictEqual(b.entry.loanPay, 1); assert.strictEqual(b.state.muffin, 3);
  s = b.state;
  // 3 Muffin trả nợ trong ngày, gửi thêm 2 là đủ 5
  assert.strictEqual(M.funConvertInfo(s, '2026-11-20').deposited, 3);
  // hoàn tác lần ghi cuối
  const u = must(M.undoLast(s));
  assert.strictEqual(u.muffin, 3); assert.strictEqual(u.loan.paid, 2); assert.strictEqual(u.loan.earned, 5);
  // Hộp Huyền Thoại cũng trích 50%
  let t = must(M.logMinutes(s, 'home', 300, ctx('2026-11-20 15:00')));
  const box = M.openBox(t, ctx('2026-11-20 15:01', { rand: 0.9 })); // 7 Muffin
  assert.ok(box.entry.loanPay >= 3 && box.entry.loanPay <= 4);
  // không hoàn tác được khoản ứng khi đã trả một phần
  const del = M.deleteEntry(s, s.log.find((e) => e.type === 'loan').id);
  assert.ok(!del.ok);
});
test('Ứng Trước: trả xong đúng hạn thì lần sau giảm lãi 1 bậc', () => {
  let s = fresh(); s.kho = 100; s.muffin = 60;
  s = must(M.takeLoan(s, 'buy150', 0, ctx('2026-11-20 09:00'))); // thiếu 50, 7 ngày 3% → 52
  assert.strictEqual(s.loan.total, 52);
  assert.ok(!M.payLoan(s, 53, ctx('2026-11-21 09:00')).ok);
  s = must(M.payLoan(s, 40, ctx('2026-11-21 09:00')));
  const r = M.payLoan(s, 12, ctx('2026-11-22 09:00'));
  assert.ok(r.ok); assert.ok(r.entry.loanClosed.onTime);
  s = r.state;
  assert.strictEqual(s.loan, null); assert.strictEqual(s.credit.discount, true);
  s.kho = 400;
  const q = M.loanQuote(s, 'buy500', '2026-11-22');
  assert.deepStrictEqual(q.terms.map((t) => t.pct), [0, 3, 6]);
  s = must(M.takeLoan(s, 'buy500', 0, ctx('2026-11-22 10:00')));
  assert.strictEqual(s.loan.total, 44); assert.strictEqual(s.credit.discount, false);
  // khoản nợ đã đóng thì lần trả cuối không hoàn tác được
  assert.ok(!M.deleteEntry(s, r.entry.id).ok);
});
test('Ứng Trước: quá hạn cộng 5%/tuần, khoá đổi phút, trả xong bị cấm ứng 60 ngày', () => {
  let s = fresh(); s.kho = 400; s.muffin = 200;
  s = must(M.takeLoan(s, 'buy700', 0, ctx('2026-11-01 09:00'))); // thiếu 155, 7 ngày 3% → 160, hạn 08/11
  assert.strictEqual(s.loan.total, 160); assert.strictEqual(s.loan.due, '2026-11-08');
  assert.strictEqual(M.loanInfo(s, '2026-11-08').overdue, false);
  const li = M.loanInfo(s, '2026-11-09');
  assert.ok(li.overdue); assert.strictEqual(li.penalty, 8); assert.strictEqual(li.owed, 168);
  assert.strictEqual(M.loanInfo(s, '2026-11-16').penalty, 16); // sang tuần thứ 2
  s = must(M.deposit(s, 5, ctx('2026-11-09 09:00')));
  const cv = M.convertFun(s, 1, ctx('2026-11-09 09:01'));
  assert.ok(!cv.ok && /quá hạn/.test(cv.error));
  const r = M.payLoan(s, 168, ctx('2026-11-09 10:00'));
  assert.ok(r.ok); assert.strictEqual(r.entry.loanClosed.onTime, false);
  assert.strictEqual(r.state.credit.banUntil, '2027-01-08');
  r.state.kho = 400;
  assert.ok(!M.loanQuote(r.state, 'buy700', '2026-12-01').can);
  assert.ok(M.loanQuote(r.state, 'buy700', '2027-01-08').can);
  assert.ok(M.convertFun(r.state, 1, ctx('2026-11-09 10:01')).ok); // trả xong thì mở khoá
});
test('Ứng Trước lấy Kho của Heo Đất thì Heo Đất xong, hoàn tác thì nuôi lại', () => {
  let s = fresh(); s.kho = 400; s.muffin = 100;
  s = must(M.startHeo(s, 'buy1m', ctx('2026-11-20 08:00')));
  s = must(M.deposit(s, 10, ctx('2026-11-20 08:01'))); // Kho 413
  const r = M.takeLoan(s, 'buy1m', 1, ctx('2026-11-20 08:02'));
  assert.ok(r.ok); assert.strictEqual(r.state.heo, null); assert.strictEqual(r.state.loan.fromKho, 413);
  const u = must(M.undoLast(r.state));
  assert.strictEqual(u.heo.bonus, 3); assert.strictEqual(u.kho, 413);
});
test('Tuần Cày: 10 phút = 1 Muffin, đủ 150 phút cả 7 ngày thì hoàn cọc + thưởng 20', () => {
  let s = fresh(); s.muffin = 40;
  assert.ok(!M.startSprint(Object.assign(fresh(), { muffin: 29 }), ctx('2026-11-20 07:00')).ok);
  s = must(M.startSprint(s, ctx('2026-11-20 07:00')));
  assert.strictEqual(s.muffin, 10); assert.strictEqual(s.sprint.end, '2026-11-26');
  let got = 0;
  for (let i = 0; i < 7; i++) {
    const d = M.addDays('2026-11-20', i);
    const r = M.logMinutes(s, 'home', 150, ctx(d + ' 09:00'));
    got += r.entry.gained;
    s = r.state;
  }
  assert.strictEqual(got, 105); // 1050/10, phút lẻ cộng dồn (bình thường 1050/15 = 70)
  assert.strictEqual(s.acc.home, 0); // phút ở nhà trong tuần không vào bộ đếm thường
  const si = M.sprintInfo(s, '2026-11-26');
  assert.ok(si.allOk); assert.ok(!si.finished);
  assert.ok(!M.claimSprint(s, ctx('2026-11-26 22:00')).ok);
  // ghi phút "Thể thao" không dùng tỷ lệ cày
  assert.strictEqual(M.logMinutes(s, 'gym', 30, ctx('2026-11-26 21:00')).entry.gained, 1);
  const before = s.muffin;
  const c = M.claimSprint(s, ctx('2026-11-27 08:00'));
  assert.ok(c.ok); assert.strictEqual(c.entry.win, 1);
  assert.strictEqual(c.state.muffin, before + 50); assert.strictEqual(c.state.sprint, null);
  // sau tuần cày quay về 15 phút
  assert.strictEqual(M.logMinutes(c.state, 'home', 150, ctx('2026-11-27 09:00')).entry.gained, 10);
  // lần ghi trong tuần đã xong không hoàn tác được
  const logE = c.state.log.find((e) => e.type === 'log' && e.sprint);
  assert.ok(!M.deleteEntry(c.state, logE.id).ok);
  // hoàn tác lần nhận kết quả → tuần cày quay lại
  const u = must(M.undoLast(c.state));
  assert.strictEqual(u.muffin, before); assert.ok(u.sprint);
});
test('Tuần Cày: hụt 1 ngày dưới 150 phút thì mất cọc', () => {
  let s = fresh(); s.muffin = 30;
  s = must(M.startSprint(s, ctx('2026-11-20 07:00')));
  s = must(M.logMinutes(s, 'home', 150, ctx('2026-11-20 09:00')));
  s = must(M.logMinutes(s, 'home', 100, ctx('2026-11-21 09:00')));
  const si = M.sprintInfo(s, '2026-11-22');
  assert.ok(si.failed); assert.strictEqual(si.days[1].status, 'miss'); assert.strictEqual(si.days[2].status, 'today');
  const before = s.muffin;
  const c = M.claimSprint(s, ctx('2026-11-27 08:00'));
  assert.ok(c.ok); assert.strictEqual(c.entry.win, 0); assert.strictEqual(c.state.muffin, before);
  // hoàn tác lần bắt đầu khi đã ghi phút trong tuần thì bị chặn
  const st = s.log.find((e) => e.type === 'sprintStart');
  assert.ok(!M.deleteEntry(s, st.id).ok);
});
test('Phân rã: Kho 80%, Muffin thường 60%, làm tròn xuống', () => {
  assert.deepStrictEqual(M.salvageQuote('movie'), { kho: 72, muffin: 54 });
  assert.deepStrictEqual(M.salvageQuote('cafe'), { kho: 44, muffin: 33 });
  assert.deepStrictEqual(M.salvageQuote('wish'), { kho: 1604, muffin: 1203 });
  let s = rich(0, 0); s.inventory.movie = 2;
  s = must(M.salvageItem(s, 'movie', 'kho', ctx('2026-11-20 09:00')));
  assert.strictEqual(s.kho, 72); assert.strictEqual(s.inventory.movie, 1);
  const d = s.days['2026-11-20'] || {};
  assert.ok(!d.deposited && !d.earned); // không tính mốc gửi Kho, không tính Muffin kiếm được
  s = must(M.salvageItem(s, 'movie', 'muffin', ctx('2026-11-20 09:01')));
  assert.strictEqual(s.muffin, 54); assert.strictEqual(s.inventory.movie, 0);
  assert.ok(!M.salvageItem(s, 'movie', 'kho', ctx('2026-11-20 09:02')).ok); // hết món
  assert.ok(!M.salvageItem(rich(0, 0), 'nope', 'kho', ctx('2026-11-20 09:02')).ok);
  const t = rich(0, 0); t.inventory.cafe = 1;
  assert.ok(!M.salvageItem(t, 'cafe', 'abc', ctx('2026-11-20 09:02')).ok);
});
test('Phân rã: không thưởng Heo Đất, Kho đủ giá thì Heo Đất xong; hoàn tác trả lại Heo', () => {
  let s = rich(0, 50); s.inventory.movie = 1;
  s = must(M.startHeo(s, 'buy100', ctx('2026-11-20 08:00'))); // giá 111
  const r = M.salvageItem(s, 'movie', 'kho', ctx('2026-11-20 09:00'));
  assert.ok(r.ok); assert.strictEqual(r.state.kho, 122); assert.strictEqual(r.state.heo, null); assert.ok(r.entry.heoDone);
  const u = must(M.undoLast(r.state));
  assert.strictEqual(u.kho, 50); assert.ok(u.heo && u.heo.item === 'buy100'); assert.strictEqual(u.inventory.movie, 1);
});
test('Phân rã: món đang ứng trước thì bị chặn, món khác vẫn được', () => {
  let s = rich(0, 400); s.inventory.cafe = 1;
  s = must(M.takeLoan(s, 'buy1m', 2, ctx('2026-11-20 09:00')));
  assert.ok(!M.salvageItem(s, 'buy1m', 'muffin', ctx('2026-11-20 09:05')).ok);
  assert.ok(M.salvageItem(s, 'cafe', 'muffin', ctx('2026-11-20 09:05')).ok);
});
test('Phân rã: hoàn tác bị chặn khi Kho/Muffin không đủ trừ lại', () => {
  let s = rich(0, 0); s.inventory.movie = 1;
  s = must(M.salvageItem(s, 'movie', 'muffin', ctx('2026-11-20 09:00')));
  s.muffin = 10;
  assert.ok(!M.undoLast(s).ok);
});
test('Dữ liệu cũ (chưa có heo/loan/sprint) vẫn mở được', () => {
  const old = fresh(); delete old.heo; delete old.loan; delete old.sprint; delete old.credit;
  const m = M.migrate(old, vn('2026-11-20 08:00'));
  assert.strictEqual(m.heo, null); assert.strictEqual(m.loan, null); assert.strictEqual(m.sprint, null);
  assert.deepStrictEqual(m.credit, { discount: false, banUntil: null });
});

test('Kéo thói quen tới vị trí mới; Tuần Cày cũ (không lưu bonus) hoàn tác trừ 30', () => {
  let s = fresh();
  ['a', 'b', 'c'].forEach((id, i) => { s = must(M.addHabit(s, id.toUpperCase(), ctx('2026-11-19 08:0' + i, { id: id }))); });
  s = must(M.moveHabit(s, 'c', 0));
  assert.deepStrictEqual(s.habits.map((h) => h.id), ['c', 'a', 'b']);
  s = must(M.moveHabit(s, 'c', 2));
  assert.deepStrictEqual(s.habits.map((h) => h.id), ['a', 'b', 'c']);
  assert.ok(!M.moveHabit(s, 'a', 3).ok); assert.ok(!M.moveHabit(s, 'a', -1).ok); assert.ok(!M.moveHabit(s, 'x', 0).ok);
  assert.ok(M.describeEntry({ type: 'sprintEnd', win: 1 }).indexOf('thưởng 30') > 0);
  assert.ok(M.describeEntry({ type: 'sprintEnd', win: 1, bonus: 20 }).indexOf('thưởng 20') > 0);
});

console.log('\n[v1.22] Xoài cứu chuỗi');
// 16/11/2026 là thứ Hai. Chuỗi 16, 17, 18 (3 ngày), có sẵn Kho để mua xoài.
function mangoBase() {
  let s = fresh();
  ['2026-11-16', '2026-11-17', '2026-11-18'].forEach((d) => { s = logDay(s, d, 60); });
  s.kho = 100;
  return s;
}
test('Xoài: giá 35, trừ Kho trước, giữ tối đa 1 quả', () => {
  let s = mangoBase();
  s = must(M.buyItem(s, 'mango', ctx('2026-11-18 20:00')));
  assert.strictEqual(s.inventory.mango, 1); assert.strictEqual(s.kho, 65);
  assert.ok(!M.purchasePreview(s, 'mango').can); assert.ok(M.purchasePreview(s, 'mango').held);
  assert.ok(!M.buyItem(s, 'mango', ctx('2026-11-18 20:01')).ok);
  assert.ok(!M.startHeo(s, 'mango', ctx('2026-11-18 20:02')).ok);
  assert.ok(!M.loanQuote(s, 'mango', '2026-11-18').can);
});
test('Xoài: bấm Dùng giữ chuỗi hôm nay, ngày xoài không cộng; tuần đó không dùng thêm', () => {
  let s = must(M.buyItem(mangoBase(), 'mango', ctx('2026-11-18 20:00')));
  s = must(M.useItem(s, 'mango', ctx('2026-11-19 08:00')));
  let st = M.computeDayStreak(s, '2026-11-19');
  assert.strictEqual(st.count, 3); assert.ok(st.todayMango); assert.ok(!st.todayDone);
  s = logDay(s, '2026-11-20', 60);
  st = M.computeDayStreak(s, '2026-11-20');
  assert.strictEqual(st.count, 4); assert.strictEqual(st.runStart, '2026-11-16');
  // Mua quả mới, thứ Bảy cùng tuần không dùng được, thứ Hai tuần sau thì được
  s.kho = 100;
  s = must(M.buyItem(s, 'mango', ctx('2026-11-20 21:00')));
  assert.ok(/Tuần này/.test(M.useItem(s, 'mango', ctx('2026-11-21 08:00')).error));
  s = logDay(s, '2026-11-21', 60); s = logDay(s, '2026-11-22', 60);
  s = must(M.useItem(s, 'mango', ctx('2026-11-23 08:00')));
  assert.strictEqual(M.computeDayStreak(s, '2026-11-24').count, 6);
  // Hoàn tác lần dùng: trả quả, bỏ ngày xoài
  const u = must(M.undoLast(s));
  assert.strictEqual(u.inventory.mango, 1); assert.ok(!M.isMangoDay(u, '2026-11-23'));
});
test('Xoài: không dùng khi hôm nay đã đủ phút hoặc chưa có chuỗi', () => {
  let s = must(M.buyItem(mangoBase(), 'mango', ctx('2026-11-18 20:00')));
  assert.ok(!M.useItem(s, 'mango', ctx('2026-11-18 21:00')).ok); // 18 đã đủ phút
  assert.ok(!M.useItem(s, 'mango', ctx('2026-11-20 08:00')).ok); // 19 hụt, chuỗi đã đứt
});
test('Xoài: tự ăn lúc 1:30 sáng hôm sau, trước 1:30 thì chưa', () => {
  let s = must(M.buyItem(mangoBase(), 'mango', ctx('2026-11-18 20:00')));
  // 19/11 không học. 20/11 lúc 1:00 vẫn còn ghi bù được nên chưa ăn
  let r = M.autoMango(s, ctx('2026-11-20 01:00'));
  s = r.state;
  assert.deepStrictEqual(r.eaten, []); assert.strictEqual(s.inventory.mango, 1);
  r = M.autoMango(s, ctx('2026-11-20 01:30'));
  s = r.state;
  assert.deepStrictEqual(r.eaten, ['2026-11-19']); assert.strictEqual(s.inventory.mango, 0);
  assert.strictEqual(M.computeDayStreak(s, '2026-11-20').count, 3);
  assert.strictEqual(M.autoMango(s, ctx('2026-11-20 09:00')), null); // đã xét rồi
  assert.ok(/Tự ăn Xoài/.test(M.describeEntry(s.log[s.log.length - 1])));
  // Hoàn tác tự ăn: trả quả, chuỗi đứt
  const u = must(M.undoLast(s));
  assert.strictEqual(u.inventory.mango, 1); assert.strictEqual(M.computeDayStreak(u, '2026-11-20').count, 0);
});
test('Xoài: lỡ 2 ngày liền chỉ cứu được 1 (giữ tối đa 1 quả), chuỗi vẫn đứt', () => {
  let s = must(M.buyItem(mangoBase(), 'mango', ctx('2026-11-18 20:00')));
  s.dayStreak.mangoChecked = '2026-11-18';
  const r = M.autoMango(s, ctx('2026-11-21 09:00'));
  assert.deepStrictEqual(r.eaten, ['2026-11-19']);
  assert.strictEqual(M.computeDayStreak(r.state, '2026-11-21').count, 0);
});
test('Xoài: dữ liệu cũ chưa có xoài vẫn mở được, Chu Kì đi qua ngày xoài không cộng', () => {
  const old = fresh(); delete old.dayStreak.mango; delete old.dayStreak.mangoChecked; delete old.inventory.mango;
  const m = M.migrate(old, vn('2026-11-20 08:00'));
  assert.deepStrictEqual(m.dayStreak.mango, []); assert.strictEqual(m.inventory.mango, 0);
  // 75 ngày đủ phút, có 1 ngày xoài chen giữa: vẫn đúng 1 Chu Kì, ngày 76 về 1
  let s = fresh();
  const start = '2026-11-02';
  for (let i = 0; i < 76; i++) { const d = M.addDays(start, i); if (i !== 30) s = logDay(s, d, 60); }
  s.dayStreak.mango = [M.addDays(start, 30)];
  const st = M.computeDayStreak(s, M.addDays(start, 75));
  assert.strictEqual(st.cycles, 1); assert.strictEqual(st.count, 75); assert.strictEqual(st.total, 75);
  const st2 = M.computeDayStreak(logDay(s, M.addDays(start, 76), 60), M.addDays(start, 76));
  assert.strictEqual(st2.count, 1); assert.strictEqual(st2.runStart, M.addDays(start, 76));
});

console.log('\n[v1.23] Sửa lỗi xoài và Heo Đất');
test('Xoài: dùng và tự ăn được ngay sau khi nhập số dư, không cần mở lại app', () => {
  const s = must(M.applySetup(fresh(), { dayStreak: 5, inventory: { mango: 1 } }, '2026-12-10'));
  assert.deepStrictEqual(must(M.useItem(s, 'mango', ctx('2026-12-10 20:00'))).dayStreak.mango, ['2026-12-10']);
  assert.deepStrictEqual(M.autoMango(s, ctx('2026-12-11 08:00')).eaten, ['2026-12-10']);
});
test('Heo Đất: Kho không đủ trả lại thưởng thì chưa huỷ được, gửi thêm thì huỷ được', () => {
  let s = fresh(); s.muffin = 1000;
  s = must(M.startHeo(s, 'wish', ctx('2026-12-10 08:00')));
  s = must(M.deposit(s, 600, ctx('2026-12-10 08:01')));
  s = must(M.buyItem(s, 'buy1m', ctx('2026-12-10 08:02')));
  assert.strictEqual(s.kho, 3); assert.strictEqual(M.cancelHeo(s, ctx('2026-12-10 08:03')).ok, false);
  s = must(M.deposit(s, 177, ctx('2026-12-10 08:04')));
  assert.strictEqual(must(M.cancelHeo(s, ctx('2026-12-10 08:05'))).kho, 0);
});

/* ================================================================ */
if (process.argv.includes('--table')) {
  console.log('\nBẢNG ĐỐI CHIẾU');
  console.log('| Nhóm | Mục | Đặc tả | Trong code | Khớp |\n|---|---|---|---|---|');
  table.forEach((r) => console.log('| ' + [r.group, r.key, r.spec, r.code, r.ok ? '✅' : '❌'].join(' | ') + ' |'));
}
console.log('\n' + passed + ' test đạt, ' + failed + ' test lỗi.');
process.exit(failed ? 1 : 0);
