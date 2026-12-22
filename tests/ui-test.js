/* Chạy:  node tests/ui-test.js   (cần Node 22 trở lên và Microsoft Edge; đặt biến EDGE nếu cài chỗ khác)
 * Mở từng màn hình ở khung 375px với dữ liệu mẫu: báo lỗi JavaScript, màn trống, tràn ngang. Kèm vài thao tác dễ mất dữ liệu.
 * Dùng hồ sơ Edge tạm nên không đụng dữ liệu thật. Không thay được việc thử trên iPhone.
 */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 5187, BASE = 'http://localhost:' + PORT;
const VIEWS = ['today', 'goals', 'shop', 'streak', 'bag', 'habits', 'goalsPast', 'tasks', 'stats', 'log', 'help', 'settings', 'setup'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'muffin-ui-'));
const server = spawn(process.execPath, [path.join(__dirname, 'serve.js')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + dir, 'about:blank'], { stdio: 'ignore' });
edge.on('error', (e) => { console.log('Không mở được Edge: ' + e.message); server.kill(); process.exit(1); });

let ws, seq = 0, errors = [], failed = 0;
const waiting = {};
function cdp(method, params) {
  return new Promise((ok, bad) => { const id = ++seq; waiting[id] = { ok, bad }; ws.send(JSON.stringify({ id, method, params: params || {} })); });
}
async function js(code) {
  const r = await cdp('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description);
  return r.result.value;
}
async function until(code, what) {
  for (let i = 0; i < 100; i++) { try { if (await js(code)) return; } catch (e) { /* trang đang chuyển */ } await sleep(50); }
  throw new Error('Chờ quá lâu: ' + what);
}
async function open(view) {
  await cdp('Page.navigate', { url: 'about:blank' });
  await cdp('Page.navigate', { url: BASE + '/tests/demo.html#' + view });
  await until("location.pathname === '/index.html' && !!window.__muffin && document.querySelector('#view').children.length > 0", 'màn ' + view);
}
const click = (sel) => js('document.querySelector(' + JSON.stringify(sel) + ').click()');
async function check(name, fn) {
  errors = [];
  try { await fn(); await sleep(100); if (errors.length) throw new Error(errors.join(' | ')); console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + e.message); }
}
function same(a, b, what) { if (a !== b) throw new Error(what + ': ' + a + ' (cần ' + b + ')'); }

async function main() {
  const portFile = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !fs.existsSync(portFile); i++) await sleep(50);
  await sleep(200);
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  const page = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find((x) => x.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id) { const w = waiting[m.id]; delete waiting[m.id]; m.error ? w.bad(new Error(m.error.message)) : w.ok(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
  };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });

  for (const theme of ['light', 'dark']) {
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] });
    for (const v of VIEWS) await check(v + ' (' + theme + ')', async () => {
      await open(v);
      same(await js('document.documentElement.scrollWidth'), 375, 'Bề ngang trang');
    });
  }
  await check('4 nhóm Cửa hàng vừa khung 375px', async () => {
    await open('shop');
    same(await js("(() => { const f = document.querySelector('.filt'); return f.scrollWidth <= f.clientWidth; })()"), true, 'Vừa khung');
  });
  await check('Chấm nhắc sao lưu: hiện khi quá 7 ngày, tắt khi vừa xuất', async () => {
    await open('today');
    same(await js("document.querySelectorAll('.ib .nb').length"), 1, 'Số chấm');
    await js("(() => { const s = window.__muffin.state; s.meta.lastExport = Date.now(); location.hash = 'shop'; })()");
    await sleep(100); await js("location.hash = 'today'"); await sleep(100);
    same(await js("document.querySelectorAll('.ib .nb').length"), 0, 'Số chấm');
  });
  await check('Bộ nhớ đầy: reset hỏi lại, chọn Dừng lại thì dữ liệu còn nguyên', async () => {
    await open('settings');
    const before = await js('JSON.stringify(window.__muffin.state)');
    await js("(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/backup/i.test(k)) throw new Error('day'); return o.call(this, k, v); }; })()");
    await click('[data-act=reset]'); await click('[data-m=yes]');
    await until("(document.querySelector('#mTitle') || {}).textContent === 'Không tự sao lưu được'", 'hộp hỏi lại');
    await click('[data-m=no]'); await sleep(100);
    same(await js('JSON.stringify(window.__muffin.state)') === before, true, 'Dữ liệu còn nguyên');
    await click('[data-act=reset]'); await click('[data-m=yes]');
    await until("(document.querySelector('#mTitle') || {}).textContent === 'Không tự sao lưu được'", 'hộp hỏi lại');
    await click('[data-m=yes]'); await sleep(100);
    same(await js('window.__muffin.state.muffin'), 0, 'Muffin sau khi chọn Vẫn tiếp tục');
  });
}
main().catch((e) => { failed++; console.log('Lỗi khi chạy: ' + e.message); }).finally(async () => {
  try { await cdp('Browser.close'); } catch (e) { /* đã đóng */ }
  edge.kill(); server.kill(); await sleep(500);
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* thư mục tạm, Windows tự dọn */ }
  console.log(failed ? '\n' + failed + ' mục lỗi.' : '\nGiao diện: tất cả đều đạt.');
  process.exit(failed ? 1 : 0);
});
