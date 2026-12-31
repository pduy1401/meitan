/* Cắt xoay ảnh. Dùng: Crop.open({ image, ratio }) → Promise<null | {canvas}>; image là canvas đủ nét, ratio là 'free', 'orig', '4:5' hoặc số (rộng/cao) */
(function () {
'use strict';
const PROXY = 2048, HIT = 44, RAD = Math.PI / 180, EPS = 1e-3;
const RATIOS = [['free', 'Tự do'], ['orig', 'Gốc'], ...['1:1', '4:5', '3:4', '2:3', '9:16', '4:3', '3:2', '16:9'].map(r => [r, r])];
const HANDLES = [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0], ['nw', -1, -1], ['ne', 1, -1], ['sw', -1, 1], ['se', 1, 1]]; // góc sau cùng để nằm trên cạnh
const I = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  turn: '<rect x="3.500" y="10" width="11" height="10.500" rx="2"/><path d="M8.500 5.500H15a5 5 0 0 1 5 5V14M17 11.500l3 3 3-3"/>',
  fliph: '<path d="M12 3.500v17M9 7L3.500 17.500H9zM15 7l5.500 10.500H15z"/>', flipv: '<path d="M3.500 12h17M7 9l10.500-5.500V9zM7 15l10.500 5.500V15z"/>',
  reset: '<path d="M4.500 5v4.500H9M5 9.500A8 8 0 1 1 4 13"/>',
};
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const shape = r => { // hình minh hoạ tỉ lệ trên chip
  if (r === 'free') return svg('<path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/>');
  if (r === 'orig') return svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4.500 17l4.500-4.500 3 3 2.500-2.500 5 4.500M15 8.500v.01"/>');
  const [a, b] = r.split(':').map(Number), m = 17 / Math.max(a, b), w = a * m, h = b * m; return svg(`<rect x="${12 - w / 2}" y="${12 - h / 2}" width="${w}" height="${h}" rx="1.500"/>`);
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const turn = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };

let isOpen = false;
/* rect: khung đặt sẵn { cx, cy, w, h, t } theo điểm ảnh gốc và độ nghiêng; lock: giữ nguyên tỉ lệ, ẩn nút đổi */
function open({ image, ratio = 'free', rect = null, title = 'Cắt xoay', lock = false } = {}) {
  if (isOpen || !image || !image.width || !image.height) return Promise.resolve(null);
  isOpen = true;
  return new Promise(resolve => {
  const W = image.width, H = image.height, back = document.activeElement, off = new AbortController(), on = (t, ev, f, o) => t.addEventListener(ev, f, { signal: off.signal, ...o });
  /* Toạ độ cắt: gốc ở tâm ảnh, trục theo màn hình, đơn vị là điểm ảnh gốc.
     S.c = khung (x, y là tâm); S.base = khung trước khi chỉnh nghiêng, tâm tính theo trục ảnh, nhờ vậy kéo góc về 0 là khung về như cũ.
     V = cách đặt lên màn hình: màn = V.x + V.k * toạ độ cắt */
  let S, V = { k: 1, x: 0, y: 0 }, sw = 0, sh = 0, raf = 0, anim = 0, busy = false, live = false, toastT = 0, first = '', asked = '', askT = 0;
  const parse = r => { if (r === 'free' || r === 'orig') return r; const [a, b] = String(r).split(':').map(Number), v = a / (b || 1); return v > 0 && isFinite(v) ? (RATIOS.some(q => q[0] === r) ? r : v) : 'free'; };
  const oriented = () => S.rot % 2 ? [H, W] : [W, H];
  const ratioOf = r => { if (r === 'free') return 0; if (r === 'orig') { const [a, b] = oriented(); return a / b; } if (typeof r === 'number') return r; const [a, b] = r.split(':').map(Number); return a / b; };
  const minSide = () => Math.min(32, W, H);

  /* nửa bề rộng, cao của khung khi chiếu lên trục ảnh */
  const ext = c => { const a = Math.abs(S.t) * RAD, C = Math.cos(a), N = Math.sin(a); return [(c.w * C + c.h * N) / 2, (c.w * N + c.h * C) / 2]; };
  const inside = c => { const [ow, oh] = oriented(), [ex, ey] = ext(c), [x, y] = turn(c.x, c.y, -S.t * RAD); return Math.abs(x) + ex <= ow / 2 + EPS && Math.abs(y) + ey <= oh / 2 + EPS; };
  /* thu khung vừa đủ rồi dời tâm để ảnh luôn phủ kín khung */
  const cover = c => {
    const [ow, oh] = oriented(); let [ex, ey] = ext(c); const s = Math.min(1, ow / 2 / ex, oh / 2 / ey); ex *= s; ey *= s;
    const q = turn(c.x, c.y, -S.t * RAD), mx = Math.max(0, ow / 2 - ex), my = Math.max(0, oh / 2 - ey), [x, y] = turn(clamp(q[0], -mx, mx), clamp(q[1], -my, my), S.t * RAD);
    return { x, y, w: c.w * s, h: c.h * s };
  };
  const rebase = () => { const [x, y] = turn(S.c.x, S.c.y, -S.t * RAD); S.base = { x, y, w: S.c.w, h: S.c.h }; };
  const fromBase = () => { const b = S.base, [x, y] = turn(b.x, b.y, S.t * RAD); S.c = cover({ x, y, w: b.w, h: b.h }); };
  /* khung lớn nhất theo tỉ lệ r, giữ tâm gần chỗ đang xem */
  const largest = r => { const m = W + H; S.c = cover({ x: S.c.x, y: S.c.y, w: r > 1 ? m : m * r, h: r > 1 ? m / r : m }); rebase(); };
  const start = () => { S = { rot: 0, fx: 1, fy: 1, t: 0, ratio: parse(ratio), c: { x: 0, y: 0, w: W, h: H } }; if (rect) { S.t = rect.t; S.base = { x: rect.cx - W / 2, y: rect.cy - H / 2, w: rect.w, h: rect.h }; return fromBase(); } const r = ratioOf(S.ratio); if (r) largest(r); rebase(); };
  const outRect = () => {
    const [ow, oh] = oriented(), c = S.c;
    if (S.t) return { w: Math.max(1, Math.floor(c.w + EPS)), h: Math.max(1, Math.floor(c.h + EPS)) };
    const w = clamp(Math.round(c.w), 1, ow), h = clamp(Math.round(c.h), 1, oh);
    return { w, h, x: clamp(Math.round(c.x - c.w / 2 + ow / 2), 0, ow - w), y: clamp(Math.round(c.y - c.h / 2 + oh / 2), 0, oh - h) };
  };
  const same = () => { const o = outRect(); return !S.t && !S.rot && S.fx > 0 && S.fy > 0 && o.w === W && o.h === H; };

  const look = () => [S.rot, S.fx, S.fy, S.t, ...['x', 'y', 'w', 'h'].map(k => Math.round(S.c[k]))].join();

  /* ---------- Giao diện ---------- */
  const root = document.createElement('div'); root.className = 'cr'; for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'crTitle']]) root.setAttribute(k, v);
  root.innerHTML = `
    <div class="cr-stage" tabindex="0" role="application" aria-label="Khung cắt" aria-describedby="crHelp"><canvas aria-hidden="true"></canvas>${HANDLES.map(h => `<i data-h="${h[0]}"></i>`).join('')}</div>
    <p id="crHelp" hidden>Phím mũi tên dời ảnh, cộng và trừ để phóng, Shift với mũi tên đổi cỡ khung.</p>
    <div class="cr-panel">
      <div class="cr-tools" role="group" aria-label="Xoay và lật"><button type="button" data-a="turn">${svg(I.turn)}Xoay 90°</button><button type="button" data-a="fliph">${svg(I.fliph)}Lật ngang</button><button type="button" data-a="flipv">${svg(I.flipv)}Lật dọc</button><button type="button" data-a="reset">${svg(I.reset)}Đặt lại</button></div>
      <div class="cr-angle"><label for="crAngle">Chỉnh nghiêng</label><input type="range" id="crAngle" data-fine min="-45" max="45" step="0.1" value="0"><button type="button" data-a="zero" title="Về 0°"></button></div>
      <div class="cr-ratios" data-fade role="group" aria-label="Tỉ lệ khung">${RATIOS.map(([r, t]) => `<button type="button" data-r="${r}">${shape(r)}${t}</button>`).join('')}</div>
      <div class="cr-foot"><button type="button" class="cr-ico" data-a="close" aria-label="Huỷ cắt xoay" title="Huỷ">${svg(I.x)}</button><div><h2 id="crTitle">Cắt xoay</h2><span class="cr-size"></span></div><button type="button" class="cr-ico" data-a="ok" aria-label="Áp dụng" title="Áp dụng">${svg(I.ok)}</button></div>
    </div>
    <div class="cr-toast" role="status" hidden></div>`;
  const $ = s => root.querySelector(s), stage = $('.cr-stage'), canvas = $('canvas'), ctx = canvas.getContext('2d'), slider = $('#crAngle'), zero = $('[data-a=zero]'), size = $('.cr-size'), hs = HANDLES.map(h => $(`[data-h=${h[0]}]`)), chips = [...root.querySelectorAll('[data-r]')];
  const peers = [...document.body.children].filter(e => !e.inert); peers.forEach(e => { e.inert = true; });
  if (lock) { $('.cr-ratios').hidden = $('[data-a=turn]').hidden = true; } $('#crTitle').textContent = title;
  document.body.append(root);

  /* bản thu nhỏ để kéo mượt; thu từng nửa cho khỏi răng cưa */
  let proxy = null;
  if (Math.max(W, H) > PROXY) {
    let src = image; const k = PROXY / Math.max(W, H);
    for (let last = false; !last;) {
      last = Math.max(src.width, src.height) / 2 <= PROXY; const c = document.createElement('canvas'), z = last ? 1 : .5;
      c.width = Math.max(1, Math.round(last ? W * k : src.width * z)); c.height = Math.max(1, Math.round(last ? H * k : src.height * z));
      const x = c.getContext('2d'); if (!x) break; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); if (src !== image) src.width = src.height = 0; src = c;
    }
    if (src !== image) proxy = src;
  }

  /* ---------- Vẽ ---------- */
  const fit = () => { const m = Math.min(30, sw / 8, sh / 8), k = Math.min((sw - 2 * m) / S.c.w, (sh - 2 * m) / S.c.h); return { k, x: sw / 2 - k * S.c.x, y: sh / 2 - k * S.c.y }; };
  const frame = () => { const { c } = S, w = c.w * V.k, h = c.h * V.k; return { x: V.x + c.x * V.k - w / 2, y: V.y + c.y * V.k - h / 2, w, h }; };
  const place = g => { g.rotate(S.t * RAD); const q = [[1, 0], [0, 1], [-1, 0], [0, -1]][S.rot]; g.transform(q[0], q[1], -q[1], q[0], 0, 0); g.scale(S.fx, S.fy); };
  const draw = () => { if (!raf) raf = requestAnimationFrame(paint); };
  function paint() {
    raf = 0; if (!sw || !sh) return;
    const d = canvas.width / sw, f = frame(), src = proxy && (live || anim || V.k * d <= proxy.width / W * 1.1) ? proxy : image;
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, sw, sh);
    ctx.save(); ctx.translate(V.x, V.y); ctx.scale(V.k, V.k); place(ctx); ctx.imageSmoothingQuality = live ? 'medium' : 'high'; ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
    ctx.fillStyle = '#000000a6'; ctx.beginPath(); ctx.rect(0, 0, sw, sh); ctx.rect(f.x, f.y, f.w, f.h); ctx.fill('evenodd');
    const line = (w, c, ...p) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); for (const q of p) { ctx.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) ctx.lineTo(q[i], q[i + 1]); } ctx.stroke(); };
    const X = f.x, Y = f.y, R = X + f.w, B = Y + f.h, g = [1, 2].flatMap(i => [[X + f.w * i / 3, Y, X + f.w * i / 3, B], [X, Y + f.h * i / 3, R, Y + f.h * i / 3]]);
    line(2.5, '#0003', ...g); line(1, '#ffffffa0', ...g);
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.strokeRect(X, Y, f.w, f.h);
    const n = Math.min(22, f.w / 4, f.h / 4), o = 1.5, mx = X + f.w / 2, my = Y + f.h / 2; ctx.lineJoin = 'miter';
    line(4, '#fff', [X - o, Y + n, X - o, Y - o, X + n, Y - o], [R - n, Y - o, R + o, Y - o, R + o, Y + n], [R + o, B - n, R + o, B + o, R - n, B + o], [X + n, B + o, X - o, B + o, X - o, B - n],
      [mx - n / 2, Y - o, mx + n / 2, Y - o], [mx - n / 2, B + o, mx + n / 2, B + o], [X - o, my - n / 2, X - o, my + n / 2], [R + o, my - n / 2, R + o, my + n / 2]);
    /* vùng chạm 44px; khung càng nhỏ càng đẩy ra ngoài để còn chỗ kéo ảnh */
    const ix = Math.min(HIT / 2, f.w / 4), iy = Math.min(HIT / 2, f.h / 4);
    HANDLES.forEach(([, hx, hy], i) => { const s = hs[i].style, w = hx ? HIT : Math.max(HIT, f.w - 2 * ix), h = hy ? HIT : Math.max(HIT, f.h - 2 * iy);
      s.width = w + 'px'; s.height = h + 'px'; s.transform = `translate(${hx < 0 ? X + ix - w : hx ? R - ix : mx - w / 2}px,${hy < 0 ? Y + iy - h : hy ? B - iy : my - h / 2}px)`; });
  }
  function ui() {
    const p = (S.t + 45) / 90, at = `calc(var(--thumb)/2 + (100% - var(--thumb))*${p})`, o = outRect(), deg = S.t.toFixed(1).replace(/\.0$/, '').replace('.', ',').replace('-', '−') + '°';
    slider.value = S.t; slider.setAttribute('aria-valuetext', deg.replace('°', ' độ')); slider.style.setProperty('--a', p < .5 ? at : '50%'); slider.style.setProperty('--b', p < .5 ? '50%' : at);
    zero.textContent = deg; zero.setAttribute('aria-label', `Góc ${deg}, bấm để về 0°`); zero.disabled = !S.t;
    const s = `${o.w} × ${o.h}`; if (size.textContent !== s) size.textContent = s;
    chips.forEach(b => b.setAttribute('aria-pressed', b.dataset.r === S.ratio));
  }
  const refresh = () => { ui(); draw(); };
  const halt = () => { cancelAnimationFrame(anim); anim = 0; };
  /* đưa khung về giữa, to vừa màn hình */
  function settle(smooth) {
    halt(); const a = V, b = fit();
    if (!smooth || matchMedia('(prefers-reduced-motion:reduce)').matches) { V = b; return refresh(); }
    const c = { ...S.c }, A = [a.x + a.k * c.x, a.y + a.k * c.y], B = [b.x + b.k * c.x, b.y + b.k * c.y], t0 = performance.now();
    const step = now => {
      const p = clamp((now - t0) / 220, 0, 1), e = 1 - (1 - p) ** 3, k = a.k * (b.k / a.k) ** e;
      V = { k, x: A[0] + (B[0] - A[0]) * e - k * c.x, y: A[1] + (B[1] - A[1]) * e - k * c.y }; anim = p < 1 ? requestAnimationFrame(step) : 0; if (!anim) V = b; draw();
    };
    ui(); anim = requestAnimationFrame(step);
  }

  /* ---------- Dời, phóng, kéo khung ---------- */
  /* dời ảnh (dx, dy) px và phóng z lần quanh điểm (px, py) trên màn hình; khung đứng yên trên màn hình */
  function move(dx, dy, z = 1, px = 0, py = 0) {
    const f = frame(), c = S.c, P = [(px - V.x) / V.k, (py - V.y) / V.k], low = Math.max(1, Math.min(c.w, c.h) / minSide()); z = Math.min(z, low);
    S.c = cover({ x: P[0] + (c.x - P[0]) / z - dx / V.k / z, y: P[1] + (c.y - P[1]) / z - dy / V.k / z, w: c.w / z, h: c.h / z });
    const k = f.w / S.c.w; V = { k, x: f.x + f.w / 2 - k * S.c.x, y: f.y + f.h / 2 - k * S.c.y }; rebase(); refresh();
  }
  /* đi từ a (hợp lệ) tới b, dừng ở chỗ xa nhất còn nằm trong ảnh */
  const reach = (a, b, ok) => { const at = t => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t }); let r = ok(b); if (r) return r; let lo = 0, hi = 1; r = a; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, q = ok(at(m)); if (q) { lo = m; r = q; } else hi = m; } return r; };
  const plain = q => inside(q) ? q : null;
  /* kéo tay nắm (hx, hy) từ khung c0 đi (dx, dy) theo toạ độ cắt */
  function resize(c0, hx, hy, dx, dy, least) {
    const r = ratioOf(S.ratio), lw = Math.min(least, c0.w), lh = Math.min(least, c0.h);
    if (!r) {
      let c = c0;
      if (hx) { const w = Math.max(lw, c0.w + hx * dx); c = reach(c, { ...c, w, x: c0.x + hx * (w - c0.w) / 2 }, plain); }
      if (hy) { const h = Math.max(lh, c0.h + hy * dy); c = reach(c, { ...c, h, y: c0.y + hy * (h - c0.h) / 2 }, plain); }
      return c;
    }
    const grow = hx && hy ? (hx * dx * c0.w + hy * dy * c0.h) / (c0.w ** 2 + c0.h ** 2) : hx ? hx * dx / c0.w : hy * dy / c0.h, s = Math.max(1 + grow, lw / c0.w, lh / c0.h), w = c0.w * s, h = c0.h * s;
    /* kéo cạnh: hai bên nở đều, chạm mép thì dồn sang bên còn chỗ */
    return reach(c0, { w, h, x: c0.x + hx * (w - c0.w) / 2, y: c0.y + hy * (h - c0.h) / 2 }, q => { if (inside(q)) return q; if (hx && hy) return null; const v = cover(q); return v.w > q.w - .01 && Math.abs(hx ? v.x - q.x : v.y - q.y) < .01 ? v : null; });
  }

  const pts = new Map(); let grab = null, prev = null;
  const pos = e => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const pair = () => { const p = [...pts.values()]; return p.length < 2 ? { x: p[0][0], y: p[0][1], d: 0 } : { x: (p[0][0] + p[1][0]) / 2, y: (p[0][1] + p[1][1]) / 2, d: Math.max(20, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])) }; };
  on(stage, 'pointerdown', e => {
    if (busy || e.button > 0 || grab || pts.size > 1) return;
    e.preventDefault(); stage.focus({ preventScroll: true }); halt(); try { stage.setPointerCapture(e.pointerId); } catch {}
    const p = pos(e), h = !pts.size && HANDLES.find(q => q[0] === e.target.dataset.h); live = true;
    if (h) { grab = { id: e.pointerId, h, p, c: { ...S.c } }; stage.style.cursor = getComputedStyle(e.target).cursor; } else { pts.set(e.pointerId, p); prev = pair(); stage.style.cursor = 'grabbing'; }
  });
  on(stage, 'pointermove', e => {
    const p = pos(e);
    if (grab && grab.id === e.pointerId) { const q = [clamp(p[0], 0, sw), clamp(p[1], 0, sh)]; S.c = resize(grab.c, grab.h[1], grab.h[2], (q[0] - grab.p[0]) / V.k, (q[1] - grab.p[1]) / V.k, Math.max(minSide(), 48 / V.k)); rebase(); refresh(); return; }
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, p); const n = pair(); move(n.x - prev.x, n.y - prev.y, n.d && prev.d ? n.d / prev.d : 1, prev.x, prev.y); prev = n;
  });
  const drop = e => {
    if (grab && grab.id === e.pointerId) grab = null; else if (pts.delete(e.pointerId)) { if (pts.size) { prev = pair(); return; } } else return;
    live = false; stage.style.cursor = ''; settle(true);
  };
  on(stage, 'pointerup', drop); on(stage, 'pointercancel', drop); on(stage, 'lostpointercapture', drop);
  let wheelT = 0;
  on(stage, 'wheel', e => {
    e.preventDefault(); if (busy || grab || pts.size) return; halt(); const p = pos(e), d = clamp(e.deltaY * (e.deltaMode ? 24 : 1), -120, 120); live = true;
    move(0, 0, Math.exp(-d * (e.ctrlKey ? .008 : .0018)), p[0], p[1]); clearTimeout(wheelT); wheelT = setTimeout(() => { if (grab || pts.size) return; live = false; settle(true); }, 160);
  }, { passive: false });
  for (const ev of ['gesturestart', 'gesturechange']) on(root, ev, e => e.preventDefault(), { passive: false }); // Safari: không phóng cả trang

  /* ---------- Nút ---------- */
  function setRatio(r) { S.ratio = r; const v = ratioOf(r); if (v) largest(v); settle(true); }
  function angle(t) { S.t = clamp(Math.round(t * 10) / 10, -45, 45) || 0; fromBase(); halt(); V = fit(); refresh(); }
  function flip(h) {
    const b = S.base; S.t = -S.t || 0; S.rot = (4 - S.rot) % 4; if (h) { S.fx *= -1; b.x *= -1; } else { S.fy *= -1; b.y *= -1; }
    if (S.fx < 0 && S.fy < 0) { S.fx = S.fy = 1; S.rot = (S.rot + 2) % 4; } // lật cả hai chiều chính là xoay 180°
    fromBase(); settle();
  }
  function quarter() {
    const b = S.base, r = S.ratio; S.rot = (S.rot + 1) % 4; S.base = { x: -b.y, y: b.x, w: b.h, h: b.w };
    if (typeof r === 'number') S.ratio = 1 / r; else if (r.includes(':')) { const o = r.split(':').reverse().join(':'); if (RATIOS.some(q => q[0] === o)) S.ratio = o; }
    fromBase(); if (r === '4:5') largest(ratioOf(r)); settle(); // 5:4 không có chip nên giữ 4:5
  }
  const toast = t => { const b = $('.cr-toast'); b.textContent = t; b.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { b.hidden = true; }, 4500); };

  /* ---------- Xuất ---------- */
  function render() {
    const o = outRect(), [ow, oh] = oriented(), c = document.createElement('canvas'); c.width = o.w; c.height = o.h; const g = c.getContext('2d'); if (!g) throw Error('crop-memory');
    if (S.t) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.translate(o.w / 2 - S.c.x, o.h / 2 - S.c.y); }
    else { g.imageSmoothingEnabled = false; g.translate(ow / 2 - o.x, oh / 2 - o.y); } // không nghiêng: chép đúng từng điểm ảnh
    place(g); g.drawImage(image, -W / 2, -H / 2); return { canvas: c, map: g.getTransform().translate(-W / 2, -H / 2) };
  }
  function close(result) {
    off.abort(); ro.disconnect(); halt(); cancelAnimationFrame(raf); clearTimeout(wheelT); clearTimeout(toastT); if (proxy) proxy.width = proxy.height = 0; canvas.width = canvas.height = 0;
    root.remove(); peers.forEach(e => { e.inert = false; }); isOpen = false; if (back && back.focus && document.contains(back)) back.focus({ preventScroll: true }); resolve(result);
  }
  /* phím Esc, nút Quay lại hoặc vuốt nhầm từ mép màn hình: khung đã chỉnh thì hỏi lại một lần */
  function leave() {
    const now = look(); if (now === first || now === asked && performance.now() - askT < 4500) return close(null);
    asked = now; askT = performance.now(); toast('Khung vừa chỉnh chưa áp dụng. Quay lại lần nữa để bỏ.');
  }
  async function apply() {
    if (busy) return; if (same()) return close(null);
    busy = true; root.classList.add('busy'); size.textContent = 'Đang cắt…'; await new Promise(r => setTimeout(r, 40));
    let c; try { c = render(); } catch { busy = false; root.classList.remove('busy'); ui(); return toast('Máy không đủ bộ nhớ để cắt ảnh này.'); }
    close(c);
  }
  on(root, 'click', e => {
    const b = e.target.closest('button'); if (!b || busy || grab || pts.size) return;
    if (b.dataset.r) return setRatio(b.dataset.r);
    switch (b.dataset.a) {
      case 'turn': return quarter(); case 'fliph': return flip(true); case 'flipv': return flip(false);
      case 'reset': start(); return settle(true); case 'zero': angle(0); return slider.focus({ preventScroll: true });
      case 'close': return close(null); case 'ok': return apply();
    }
  });
  let sliding = false; on(slider, 'pointerdown', () => { sliding = live = true; }); for (const ev of ['pointerup', 'pointercancel', 'change', 'blur']) on(slider, ev, () => { sliding = live = false; draw(); });
  on(slider, 'input', () => { const v = +slider.value; angle(sliding && Math.abs(v) < .4 ? 0 : v); }); // hít nhẹ về 0 khi kéo tay

  /* ---------- Bàn phím; chặn phím tắt, dán và thả ảnh của trang bên dưới ---------- */
  on(window, 'keydown', e => {
    if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) { e.preventDefault(); return e.stopImmediatePropagation(); }
    if (busy) { if (!e.ctrlKey && !e.metaKey) e.preventDefault(); return e.stopImmediatePropagation(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return leave(); }
    if (e.key === 'Tab') {
      const f = [...root.querySelectorAll('button:not(:disabled),input,[tabindex="0"]')], i = f.indexOf(document.activeElement);
      if (i < 0 || i === (e.shiftKey ? 0 : f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.target === slider) { if (d) { e.preventDefault(); angle(S.t + (d[0] - d[1]) * (e.shiftKey ? .1 : .5)); } return; }
    if (e.target !== stage || grab || pts.size) return;
    if (e.key === 'Enter') { e.preventDefault(); return apply(); }
    if (d && e.shiftKey) { e.preventDefault(); halt(); V = fit(); const q = 24 / V.k, c0 = S.c, c = resize(c0, d[0] && 1, d[1] && 1, d[0] * q, d[1] * q, minSide()); S.c = c.w === c0.w && c.h === c0.h ? resize(c0, -Math.abs(d[0]), -Math.abs(d[1]), -d[0] * q, -d[1] * q, minSide()) : c; rebase(); return settle(); }
    if (d) { e.preventDefault(); halt(); return move(d[0] * 16, d[1] * 16); }
    if ('+=-_'.includes(e.key)) { e.preventDefault(); halt(); const f = frame(); move(0, 0, '+='.includes(e.key) ? 1.1 : 1 / 1.1, f.x + f.w / 2, f.y + f.h / 2); settle(); }
  }, { capture: true });
  on(window, 'paste', e => e.stopImmediatePropagation(), { capture: true });
  for (const ev of ['dragenter', 'dragover', 'dragleave', 'drop']) on(window, ev, e => { e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true });

  start(); first = look();
  const ro = new ResizeObserver(() => { // đang kéo mà xoay máy thì bỏ lần kéo đó
    sw = stage.clientWidth; sh = stage.clientHeight; const d = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(sw * d); canvas.height = Math.round(sh * d);
    grab = null; pts.clear(); live = false; stage.style.cursor = ''; halt(); if (sw && sh) { V = fit(); ui(); cancelAnimationFrame(raf); paint(); }
  });
  ro.observe(stage); stage.focus({ preventScroll: true });
  const chip = $('[aria-pressed=true]'); if (chip) chip.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
}
window.Crop = { open };
})();
