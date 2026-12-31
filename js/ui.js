/* Phần phụ của giao diện: mờ mép khi hàng nút còn cuộn được, chặn phóng to và kéo giãn trang trên điện thoại. */
(function () {
'use strict';
const ROWS = '.strip,#tabs,.subs,.opts,.cg-opts,.cg-row,.cg-tray,[data-fade]';
let raf = 0;
function fade() {
  raf = 0;
  const L = [...document.querySelectorAll(ROWS)].map(e => { const m = e.scrollWidth-e.clientWidth, x = Math.abs(e.scrollLeft); return [e, m > 2 && x > 2, m > 2 && x < m-2]; }); // đo hết rồi mới đổi lớp
  for (const [e, l, r] of L) { e.classList.toggle('more-l', l); e.classList.toggle('more-r', r); }
}
const ask = () => { raf = raf || requestAnimationFrame(fade); };
new MutationObserver(L => {
  const P = document.getElementById('panel');
  for (const m of L) if (m.target === P && m.attributeName === 'data-key' && m.oldValue !== P.dataset.key) P.scrollTop = 0; // sang mục khác thì về đầu (bảng dọc khi xoay ngang)
  if (L.some(m => m.target.nodeName !== 'OUTPUT')) ask();
}).observe(document.body, { childList:true, subtree:true, attributes:true, attributeOldValue:true, attributeFilter:['hidden', 'data-key'] });
addEventListener('scroll', ask, { capture:true, passive:true });
addEventListener('resize', ask); addEventListener('load', ask); ask();

/* chuột: giữ và kéo ngang các hàng nút như vuốt trên điện thoại, và hai mũi tên ở mép khi rê vào hàng còn cuộn được */
{ const MR = '.strip,#tabs,.subs,.opts'; let D = null, mute = 0, row = null;
  const wide = r => r.scrollWidth-r.clientWidth > 2;
  const mk = d => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nudge'; b.hidden = true; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true');
    b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
    b.onclick = () => { if (row) row.scrollBy({ left:d*row.clientWidth*.8, behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }; document.body.append(b); return b; };
  const A = [mk(-1), mk(1)];
  const place = () => { if (row && (!row.isConnected || !wide(row) || D && D.on)) row = null; const r = row && row.getBoundingClientRect(), x = row && row.scrollLeft, m = row && row.scrollWidth-row.clientWidth;
    A.forEach((b, i) => { b.hidden = !row || (i ? x >= m-2 : x <= 2); if (!b.hidden) { b.style.top = r.top+r.height/2+'px'; b.style.left = (i ? r.right-24 : r.left+24)+'px'; } }); };
  addEventListener('pointerdown', e => { mute = 0; const r = e.pointerType === 'mouse' && e.button === 0 && e.target.closest(MR); if (r && wide(r) && !e.target.closest('input,select')) D = { r, x:e.clientX, s:r.scrollLeft, on:false }; }, true);
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') { row = null; return place(); }
    if (D) { const m = e.clientX-D.x; if (!(e.buttons & 1)) D = null; else if (D.on || Math.abs(m) > 5) { if (!D.on) { D.on = true; document.documentElement.classList.add('dragrow'); } D.r.scrollLeft = D.s-m; return place(); } }
    if (!e.target.closest || !e.target.closest('.nudge')) row = e.target.closest ? e.target.closest(MR) : null; place(); }, true);
  const up = () => { if (D && D.on) { mute = performance.now(); document.documentElement.classList.remove('dragrow'); } D = null; };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); addEventListener('blur', up);
  // vừa kéo xong thì cú bấm đi kèm không tính là chọn nút
  addEventListener('click', e => { if (mute && performance.now()-mute < 300 && e.isTrusted) { e.preventDefault(); e.stopPropagation(); } mute = 0; }, true);
  addEventListener('dragstart', e => { if (e.target.closest && e.target.closest(MR)) e.preventDefault(); }, true);
  addEventListener('scroll', place, { capture:true, passive:true }); document.documentElement.addEventListener('pointerleave', () => { row = null; place(); }); }

/* gợi ý cài lên màn hình chính, chỉ ở màn hình đầu và khi chưa cài */
{ const b = document.getElementById('install'), IOS = window.App && App.IOS; let ev = null;
  if (b && location.protocol === 'https:' && !matchMedia('(display-mode:standalone)').matches && !navigator.standalone) {
    b.hidden = !IOS; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; b.hidden = false; }); addEventListener('appinstalled', () => { b.hidden = true; });
    b.onclick = () => { if (ev) { ev.prompt(); ev = null; b.hidden = true; } else if (window.Install) Install.open(b); else b.textContent = 'Bấm nút Chia sẻ của Safari, rồi chọn Thêm vào MH chính.'; };
  } }

/* Safari bỏ qua user-scalable=no, nên chặn cử chỉ phóng trang ở đây; chụm trên ảnh vẫn do app xử lý bằng pointer */
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive:false });
let free = false; // chạm vào thanh kéo hoặc vùng cuộn được thì để yên
const scrolls = e => { for (; e && e !== document.body && e.nodeType === 1; e = e.parentElement) { if (e.scrollWidth <= e.clientWidth+1 && e.scrollHeight <= e.clientHeight+1) continue; const s = getComputedStyle(e); if (/auto|scroll/.test(s.overflowX+s.overflowY)) return true; } return false; };
document.addEventListener('touchstart', e => { free = !!e.target.closest?.('input') || scrolls(e.target); }, { passive:true });
document.addEventListener('touchmove', e => { if (e.cancelable && (e.touches.length > 1 || !free)) e.preventDefault(); }, { passive:false });

/* Android: thanh kéo của máy bỏ qua chừng 15 điểm ảnh đầu rồi mới nhảy, nên tự tính giá trị theo ngón tay.
   Chạm một cái lên thanh vẫn để máy lo; kéo dọc thì nhường cho cuộn. data-fine: 60 điểm đầu đi chậm lại để chỉnh nhỏ */
const IP = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (!IP) {
  const T = 24, SLOP = 2; let R = null, mute = null;
  const say = (i, n) => i.dispatchEvent(new Event(n, { bubbles:true }));
  const put = v => { const { i, a, z } = R, o = i.value; i.value = Math.max(a, Math.min(z, v)); if (i.value !== o) say(i, 'input'); R.v = i.value; };
  const move = x => { const m = x-R.x, n = Math.abs(m); put(R.v0+(R.fine ? Math.sign(m)*(n < 60 ? n*.4 : n-36) : m)*R.k); };
  const end = back => { const q = R; R = null; if (!q.on) return; if (back) { q.i.value = q.v0; say(q.i, 'input'); } mute = { i:q.i, v:q.i.value, t:performance.now() }; say(q.i, 'change'); mute.v = q.i.value; };
  // sự kiện của chính máy trong lúc kéo (và cú chạm giả ngay sau đó) bị bỏ, để hai bên không giành nhau
  for (const n of ['input', 'change', 'dblclick']) addEventListener(n, e => { if (!e.isTrusted) return; const m = R && R.on ? R : mute; if (!m || e.target !== m.i || (m === mute && performance.now()-m.t > 500)) return; e.stopImmediatePropagation(); if (m.i.value !== m.v) m.i.value = m.v; }, true);
  addEventListener('keydown', () => { mute = null; }, true);
  addEventListener('pointerdown', e => {
    if (R) { if (!R.on) R = null; return; } mute = null; const i = e.target; if (e.pointerType !== 'touch' || !e.isPrimary || i.type !== 'range' || i.disabled) return;
    const b = i.getBoundingClientRect(), a = +i.min, z = +(i.max || 100), k = (z-a)/Math.max(1, b.width-T), at = a+(e.clientX-b.left-T/2)*k; R = { i, a, z, k, id:e.pointerId, x:e.clientX, y:e.clientY, far:Math.abs(at-i.value)/k >= 24 ? at : null, fine:i.hasAttribute('data-fine') };
  }, true);
  addEventListener('pointermove', e => {
    if (!R || e.pointerId !== R.id) return; const dx = e.clientX-R.x, dy = Math.abs(e.clientY-R.y);
    if (!R.on) { const n = Math.abs(dx); if (dy > 8 && dy > n) { R = null; return; } if (n < SLOP || n <= dy) return; R.on = true; R.v0 = R.far ?? +R.i.value; R.v = R.i.value; R.x += Math.sign(dx)*(n < 12 ? n-1 : SLOP); }
    move(e.clientX);
  }, true);
  addEventListener('pointerup', e => { if (R && e.pointerId === R.id) { if (R.on) move(e.clientX); end(); } }, true);
  addEventListener('pointercancel', e => { if (R && e.pointerId === R.id) end(Math.abs(e.clientY-R.y) > Math.abs(e.clientX-R.x)); }, true);
}

/* iPhone chỉ nhận ngón tay đặt đúng núm tròn: chạm hay kéo ở chỗ khác trên thanh thì tự tính giá trị. Chạm trúng núm vẫn để máy lo */
if (IP) {
  let R = null; const T = 24; // --thumb trong style.css
  const put = x => { const { i, b, a, z } = R, v = i.value; i.value = a+(z-a)*Math.max(0, Math.min(1, (x-b.left-T/2)/(b.width-T))); if (i.value !== v) i.dispatchEvent(new Event('input', { bubbles:true })); };
  const end = () => { const i = R.i; R = null; i.dispatchEvent(new Event('change', { bubbles:true })); };
  document.addEventListener('touchstart', e => {
    const i = e.target, t = e.touches[0]; if (R && R.on) end(); R = null; if (e.touches.length > 1 || i.type !== 'range' || i.disabled) return;
    const b = i.getBoundingClientRect(), a = +i.min, z = +(i.max || 100), d = t.clientX-(b.left+T/2+(b.width-T)*(i.value-a)/(z-a)); if (Math.abs(d) <= T/2) return;
    R = { i, b, a, z, x:t.clientX, y:t.clientY, d:Math.abs(d) < 24 ? d : 0 }; // sát núm thì kéo tiếp từ chỗ cũ, không nhảy
  }, { passive:true });
  document.addEventListener('touchmove', e => {
    if (!R) return; const t = e.touches[0], dx = Math.abs(t.clientX-R.x), dy = Math.abs(t.clientY-R.y);
    if (!R.on) { if (dx < 4 && dy < 4) return; if (dy > dx) { R = null; return; } R.on = true; }
    if (e.cancelable) e.preventDefault(); put(t.clientX-R.d);
  }, { passive:false });
  document.addEventListener('touchend', e => { if (!R) return; put(e.changedTouches[0].clientX-R.d); end(); });
  document.addEventListener('touchcancel', () => { if (R && R.on) end(); R = null; });
}
})();
