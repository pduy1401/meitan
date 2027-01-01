/* Bản mới của app. Tìm lúc mở, lúc quay lại app và 15 phút một lần khi đang xem; tải ngầm xong thì hiện nút nhỏ, không tự đổi giữa chừng.
   Bấm Cập nhật: App.park() cất ảnh đang chỉnh vào kho của máy, ghi xong hẳn mới cho worker mới thay bản cũ rồi tải lại trang.
   Số bản lấy từ OWN trong sw.js nên phát hành chỉ cần tăng một số. */
(function () {
'use strict';
const S = navigator.serviceWorker, EVERY = 15*60e3, GAP = 60e3, WAIT = 8000, READY = 'Có bản mới rồi. Bấm Cập nhật là xong, ảnh đang chỉnh vẫn giữ nguyên.', $ = s => document.querySelector(s);
let reg = null, mine = '', fresh = null, later = null, going = false, asked = false, want = false, last = 0, showT = 0, start = () => {};
const num = t => (/meitan-app-v([\w.]+)/.exec(t || '') || [])[1] || '';
/* hỏi số bản của một worker; bản cũ không biết trả lời thì để trống */
const ask = w => new Promise(ok => { const c = new MessageChannel(), t = setTimeout(ok, 1500, ''); c.port1.onmessage = e => { clearTimeout(t); ok(num(String(e.data))); }; try { w.postMessage('ver', [c.port2]); } catch { ok(''); } });
const cap = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, new Error('slow')))]);

const label = () => { for (const b of document.querySelectorAll('.ver')) { b.hidden = false; b.textContent = fresh ? 'Có bản mới · Cập nhật' : (mine ? `Bản ${mine} · ` : '')+'Kiểm tra bản mới'; } const t = $('#vtag'); if (t) { t.hidden = !mine; t.textContent = `Bản ${mine}`; t.classList.toggle('old', !!fresh); } if (mine) $('h1').dataset.v = `Bản ${mine}`; };
/* chạm vào số bản: nói đang dùng bản nào, kèm mã ngắn để chụp gửi khi có lỗi (cách tách người, luồng phụ chạy P hay tắt T, bản iOS) */
const about = () => { const i = App.det && App.det.info || {}, v = (/OS (\d+)_(\d+)/.exec(navigator.userAgent) || []).slice(1).join('.'); return `Bạn đang dùng Bản ${mine}${fresh ? ', đã có bản mới hơn' : ''}. Mã máy: ${[i.why || (i.people ? '0' : 'K')+(Detect.cpu ? 'L' : 'M'), Shape.wallHere ? 'T' : 'P', v, App.probe && App.probe()].filter(Boolean).join('-')}`; };
/* đang vẽ hay đang kéo thì đợi, vì nút hiện ra làm khung ảnh đổi cỡ */
function show() { clearTimeout(showT); const b = $('#upd'); if (!fresh || fresh === later || going) { b.hidden = true; return; } if (b.hidden && App.hands) { showT = setTimeout(show, 600); return; } b.hidden = false; }

if (S && window.App && $('#upd')) start = () => {
  let used = false; for (const n of ['pointerdown', 'keydown', 'dragenter']) addEventListener(n, () => { used = true; }, { capture:true, once:true });
  const had = S.controller, calm = () => !used && App.idle; // chưa ai chạm vào màn hình đầu: đổi sang bản mới luôn, khỏi hỏi
  const me = (had ? ask(had) : fetch('sw.js', { cache:'no-cache' }).then(r => r.text()).then(num).catch(() => '')).then(v => { mine = v; label(); });
  /* w là bản khác với trang đang chạy thì mời cập nhật */
  async function found(w) { const v = await ask(w); await me; if (w.state === 'redundant' || (v && v === mine)) return; fresh = w; if (want) { later = null; App.say(READY); } want = false; label(); show(); }
  function up() { const w = reg.waiting; if (!w || !reg.active || going) return; if (had && !asked && calm()) { asked = true; w.postMessage('go'); } else found(w); }
  function watch() { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') up(); else if (w.state === 'redundant' && want && !reg.installing && !reg.waiting) { want = false; App.say('Chưa tải được bản mới. Kiểm tra mạng rồi thử lại nhé.'); } }); }
  // bản mới đã thay ở dưới, có thể do thẻ khác bấm: thẻ này không tự tải lại, chỉ mời
  S.addEventListener('controllerchange', () => { if (going) return; if (asked && calm()) return location.reload(); if (S.controller) found(S.controller); });
  const enrol = () => S.register('sw.js').then(r => { if (reg) return; reg = r; up(); watch(); r.addEventListener('updatefound', watch); });
  const tick = () => { if (!reg || document.hidden || !navigator.onLine || Date.now()-last < GAP) return; last = Date.now(); reg.update().catch(() => {}); };
  enrol().then(() => { if (had) tick(); }).catch(e => console.warn(e));
  setInterval(tick, EVERY); document.addEventListener('visibilitychange', tick); addEventListener('pageshow', e => { if (e.persisted) tick(); });

  let looking = false;
  async function manual() {
    App.menu(false); if (looking) return; if (!navigator.onLine) return App.say('Đang không có mạng nên chưa kiểm tra được.'); looking = true; App.say('Đang kiểm tra…');
    try {
      if (!reg) await cap(enrol(), 12000); last = Date.now(); await cap(reg.update(), 12000); const w = reg.installing;
      if (w && reg.active) { want = true; App.say('Đang tải bản mới…'); }
      else { if (reg.waiting) await found(reg.waiting); if (fresh) { later = null; show(); } App.say(fresh ? READY : 'Bạn đang dùng bản mới nhất.'); }
    } catch (e) { console.warn(e); App.say('Chưa kiểm tra được. Bạn xem lại mạng rồi thử lại nhé.'); } finally { looking = false; }
  }

  async function go() {
    if (going) return; App.menu(false); const no = App.notNow(); if (no) return App.say(no);
    going = true; show();
    if (!await App.park()) {
      going = false; later = null; show(); // chưa giữ được ảnh thì không tải lại
      if (!App.dirty) App.say('Máy hết chỗ hoặc đang chặn lưu nên chưa cập nhật được. Xong ảnh này, bạn đóng app rồi mở lại là có bản mới.');
      else if (confirm('Máy hết chỗ hoặc đang chặn lưu, cập nhật lúc này sẽ mất ảnh đang chỉnh nên app chưa làm.\n\nBạn lưu ảnh ra máy trước nhé? Lưu xong, đóng app rồi mở lại là có bản mới.')) setTimeout(() => $('#save').click());
      return;
    }
    const w = reg && reg.waiting; let ok;
    if (w) ok = await new Promise(done => { S.addEventListener('controllerchange', () => done(true), { once:true }); setTimeout(done, WAIT, false); reg.active && reg.active.postMessage('stop'); w.postMessage('go'); });
    else ok = !!fresh && fresh.state !== 'redundant';
    if (ok) { App.letGo(); location.reload(); return; }
    going = false; App.unpark(); if (fresh && fresh.state === 'redundant') fresh = null; if (reg && reg.waiting) found(reg.waiting); label(); show(); App.say('Chưa đổi được sang bản mới, có thể máy đang tải nốt phần nhận diện. Lát nữa bạn bấm lại nhé.');
  }
  label(); if ($('#vtag')) $('#vtag').onclick = () => fresh ? go() : App.say(about()); $('#updGo').onclick = go; $('#updNo').onclick = () => { later = fresh; show(); };
  for (const b of document.querySelectorAll('.ver')) b.onclick = () => fresh ? go() : manual();
};
window.Update = { start:() => start() };
})();
