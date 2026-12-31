/* Ghép ảnh: mẫu lưới và dải ảnh dài. Dùng: Collage.open({ current, again, done }) với current là hàm async trả ImageBitmap/canvas hoặc null;
   again: mở lại bản đang làm dở; done: gọi sau khi đã đóng hẳn */
(function () {
'use strict';
const MAX = 12, ZMAX = 5, TOUCH = matchMedia('(pointer:coarse)').matches, PROXY = TOUCH ? 1280 : 2048; // điện thoại giữ bản xem trước nhỏ cho nhẹ, lúc lưu đọc lại từ tệp
const RATIOS = ['4:5', '3:4', '1:1', '4:3', '2:3', '3:2', '9:16', '16:9'];
const COLORS = [['#ffffff', 'Trắng'], ['#000000', 'Đen'], ['#f3ece2', 'Kem'], ['#d9d9de', 'Xám nhạt'], ['#55555c', 'Xám đậm'], ['#ffd6de', 'Hồng nhạt'], ['#ff3b68', 'Hồng đậm'], ['#ffe08a', 'Vàng'], ['#cfe8d5', 'Xanh lá nhạt'], ['#cfe0f5', 'Xanh trời'], ['#1f2c4d', 'Xanh đêm'], ['#d9cdf0', 'Tím nhạt']];

/* ---------- Mẫu: mỗi ô là [x, y, rộng, cao, đè lên ô khác?] theo tỉ lệ 0..1 ---------- */
const rows = (...r) => { // rows([cao, sốÔ | [các bề rộng]], …)
  const H = r.reduce((a, q) => a + q[0], 0), out = []; let y = 0;
  for (const [h, n] of r) { const ws = Array.isArray(n) ? n : Array(n).fill(1), W = ws.reduce((a, b) => a + b); let x = 0; for (const w of ws) { out.push([x / W, y / H, w / W, h / H]); x += w; } y += h; }
  return out;
};
const flip = L => L.map(([x, y, w, h, o]) => [y, x, h, w, o]); // đổi hàng thành cột
const eq = (...n) => rows(...n.map(k => [1, k]));
const FULL = [0, 0, 1, 1], over = (...r) => [...r, 1];
const LAYOUTS = [
  [FULL], [[.1, .07, .8, .74]],
  eq(2), eq(1, 1), rows([1, [2, 1]]), rows([2, 1], [1, 1]), [FULL, over(.6, .62, .36, .34)], [FULL, over(.25, .25, .5, .5)],
  rows([3, 1], [2, 2]), flip(rows([3, 1], [2, 2])), flip(rows([2, 2], [3, 1])), eq(3), eq(1, 1, 1), [FULL, over(.05, .64, .4, .31), over(.55, .64, .4, .31)],
  eq(2, 2), rows([2, 1], [1, 3]), flip(rows([2, 1], [1, 3])), rows([1, [3, 2]], [1, [2, 3]]), eq(1, 1, 1, 1), [FULL, over(.04, .72, .28, .24), over(.36, .72, .28, .24), over(.68, .72, .28, .24)],
  rows([3, 2], [2, 3]), [[0, 0, .6, .4], [.6, 0, .4, .6], [.4, .4, .2, .2], [0, .4, .4, .6], [.4, .6, .6, .4]], [[0, 0, .5, 1], [.5, 0, .25, .5], [.75, 0, .25, .5], [.5, .5, .25, .5], [.75, .5, .25, .5]], [...eq(2, 2), over(.3, .3, .4, .4)],
  eq(2, 2, 2), eq(3, 3), [[0, 0, 2 / 3, 2 / 3], [2 / 3, 0, 1 / 3, 1 / 3], [2 / 3, 1 / 3, 1 / 3, 1 / 3], [0, 2 / 3, 1 / 3, 1 / 3], [1 / 3, 2 / 3, 1 / 3, 1 / 3], [2 / 3, 2 / 3, 1 / 3, 1 / 3]],
  eq(2, 3, 2), rows([2, 1], [1, 3], [1, 3]),
  eq(3, 2, 3), eq(2, 2, 2, 2),
  eq(3, 3, 3), rows([2, 1], [1, 4], [1, 4]),
  eq(3, 4, 3), eq(4, 3, 4), eq(3, 3, 3, 3), eq(4, 4, 4),
].map((cells, id) => ({ id, cells, n: cells.length }));

const I = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>', add: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  swap: '<path d="M20 11.500V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h4M4.500 16l4-4 3 3M15 9v.01M14.500 17.500h6M18.500 15l2.500 2.500-2.500 2.500"/>',
  bin: '<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7M10.500 11v5M13.500 11v5"/>',
  grid: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 13h16M12 13v7"/>',
  strip: '<path d="M7 3v18M17 3v18M7 9h10M7 15h10"/>', down: '<rect x="8" y="3" width="8" height="18" rx="1.500"/><path d="M8 9h8M8 15h8"/>', right: '<rect x="3" y="8" width="18" height="8" rx="1.500"/><path d="M9 8v8M15 8v8"/>',
};
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const drop = b => { if (b) b.close ? b.close() : b.width = 0; }; // ảnh giải mã có thể là ImageBitmap hoặc canvas
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (tag, cls, html, attrs) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (tag === 'button') e.type = 'button'; for (const k in attrs || {}) e.setAttribute(k, attrs[k]); return e; };

/* ---------- Vẽ: dùng chung cho xem trước và lưu ---------- */
/* phần ảnh nằm trong ô, tính theo 0..1 của ảnh; p = {w, h, z, cx, cy} */
function crop(p, w, h) {
  const k = Math.max(w / p.w, h / p.h) * p.z, fw = Math.min(1, w / (k * p.w)), fh = Math.min(1, h / (k * p.h));
  return { k, fw, fh, x: clamp(p.cx, fw / 2, 1 - fw / 2) - fw / 2, y: clamp(p.cy, fh / 2, 1 - fh / 2) - fh / 2 };
}
/* ô theo điểm ảnh thật; làm tròn từng mép để hai ô sát nhau không hở */
const snap = (c, s) => { const x = Math.round(c.x * s), y = Math.round(c.y * s); return { x, y, w: Math.max(1, Math.round((c.x + c.w) * s) - x), h: Math.max(1, Math.round((c.y + c.h) * s) - y) }; };
function round(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); }
function drawBase(ctx, color) { ctx.fillStyle = color; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; }
function drawCell(ctx, g, c, s, p, src) {
  const b = snap(c, s), r = g.radius * s;
  if (c.over && g.gap) { const q = Math.round(g.gap * s); ctx.fillStyle = g.color; round(ctx, b.x - q, b.y - q, b.w + 2 * q, b.h + 2 * q, r ? r + q : 0); ctx.fill(); }
  if (!p) { if (c.over) { ctx.fillStyle = g.color; round(ctx, b.x, b.y, b.w, b.h, r); ctx.fill(); } return; }
  const a = crop(p, b.w, b.h), W = src.width, H = src.height;
  ctx.save(); if (r > 0) { round(ctx, b.x, b.y, b.w, b.h, r); ctx.clip(); }
  ctx.drawImage(src, a.x * W, a.y * H, a.fw * W, a.fh * H, b.x, b.y, b.w, b.h); ctx.restore();
}

/* bản thu nhỏ vừa đủ nét cho bề rộng cần vẽ, để kéo và phóng luôn mượt */
const sized = (p, need) => p.mips.reduce((best, m) => m.width >= need && m.width < best.width ? m : best, p.proxy);

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
let isOpen = false;
function open({ current, again, done } = {}) {
  if (isOpen) return; isOpen = true;
  const back = document.activeElement, off = new AbortController(), on = (t, ev, f, o) => t.addEventListener(ev, f, { signal: off.signal, ...o });
  const S = { mode: 'grid', sec: 'layout', layout: LAYOUTS[2], ratio: '4:5', dir: 'v', gap: 12, border: 12, radius: 0, color: '#ffffff' };
  let order = [null, null], sel = -1, added = false, dirty = false, alive = true, saving = false, G, scale = 1, raf = 0, target = -1, queue = Promise.resolve(), toastT = 0;
  const photos = () => order.filter(Boolean);

  /* ---------- Khung giao diện ---------- */
  const root = el('div', 'cg', `
    <div class="cg-top"><button type="button" class="cg-ico" data-a="close" aria-label="Đóng ghép ảnh" title="Đóng">${svg(I.x)}</button><h2 id="cgTitle">Ghép ảnh</h2>
      <button type="button" class="cg-add" data-a="add">${svg(I.add)}<span>Thêm ảnh</span></button>
      <div class="cg-savebox"><button type="button" class="cg-save" data-a="save" aria-expanded="false">Lưu ảnh</button><div class="cg-menu" hidden></div></div></div>
    <div class="cg-stage"><div class="cg-paper"><canvas aria-hidden="true"></canvas><div class="cg-cells"></div></div>
      <div class="cg-empty">${svg(I.grid)}<p class="cg-lead">Chọn ảnh để ghép</p><p>Tối đa ${MAX} ảnh, nhận cả ảnh HEIC của iPhone.</p><button type="button" class="primary" data-a="add">Chọn ảnh</button></div></div>
    <div class="cg-ctx"></div>
    <div class="cg-panel"><div class="cg-opts" role="group" aria-label="Phần chỉnh"></div><div class="cg-body"></div>
      <div class="cg-tabs" role="group" aria-label="Kiểu ghép"><button type="button" data-mode="grid">${svg(I.grid)}Mẫu</button><button type="button" data-mode="strip">${svg(I.strip)}Dải ảnh</button></div></div>
    <div class="cg-busy" role="status" hidden></div><div class="cg-toast" role="status" hidden></div>
    <input type="file" accept="image/*,.heic,.heif" multiple hidden>`, { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cgTitle' });
  const $ = s => root.querySelector(s), stage = $('.cg-stage'), paper = $('.cg-paper'), canvas = $('canvas'), cellsEl = $('.cg-cells'), ctxEl = $('.cg-ctx'), body = $('.cg-body'), menu = $('.cg-menu'), file = $('input[type=file]'), saveBtn = $('.cg-save');
  if (/iP(hone|ad|od).* OS 16_/.test(navigator.userAgent)) file.accept = 'image/*';
  const hiddenPeers = [...document.body.children].filter(e => !e.inert); hiddenPeers.forEach(e => { e.inert = true; });
  document.body.append(root);

  const toast = t => { const b = $('.cg-toast'); b.textContent = t; b.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { b.hidden = true; }, 4500); };
  const busy = t => { const b = $('.cg-busy'); b.textContent = t || ''; b.hidden = !t; };
  const touched = () => { dirty = added; hideShare(); keepSoon(); };
  let shareBtn = null; const hideShare = () => { if (shareBtn) shareBtn.remove(); shareBtn = null; };

  /* ---------- Hình học, đơn vị: cạnh dài mẫu lưới hoặc bề ngang dải = 1000 ---------- */
  function geometry() {
    const { gap, border: B, radius, color } = S, g = { gap, radius, color, cells: [] };
    if (S.mode === 'grid') {
      const [a, b] = S.ratio.split(':').map(Number), m = 1000 / Math.max(a, b); g.W = a * m; g.H = b * m;
      const w = g.W - 2 * B, h = g.H - 2 * B;
      S.layout.cells.forEach(([x, y, cw, ch, o], i) => g.cells.push(o ? { i, over: true, x: B + x * w, y: B + y * h, w: cw * w, h: ch * h }
        : { i, x: B + x * (w + gap), y: B + y * (h + gap), w: cw * (w + gap) - gap, h: ch * (h + gap) - gap }));
    } else {
      const v = S.dir === 'v', t = 1000 - 2 * B; let at = B;
      order.forEach((p, i) => { if (!p) return; const len = v ? t * p.h / p.w : t * p.w / p.h; g.cells.push(v ? { i, x: B, y: at, w: t, h: len } : { i, x: at, y: B, w: len, h: t }); at += len + gap; });
      const L = Math.max(1, at - (g.cells.length ? gap : 0) + B); g.W = v ? 1000 : L; g.H = v ? L : 1000;
    }
    return g;
  }
  /* cỡ tệp lưu: mẫu lưới theo cạnh dài, dải ảnh theo bề ngang rồi chặn 16000 px và 60 MP (điện thoại 16,7 MP, iPhone không vẽ được canvas lớn hơn) */
  function outSize(four) {
    const g = geometry(), grid = S.mode === 'grid';
    let s = grid ? (four ? 3840 : 1920) / 1000 : (four ? 2160 : 1080) / 1000;
    if (!grid) s = Math.min(s, 16000 / Math.max(g.W, g.H), Math.sqrt((TOUCH ? 16.7e6 : 60e6) / (g.W * g.H)));
    const fit = grid ? Math.round : Math.floor; return { g, s, w: Math.max(1, fit(g.W * s + 1e-6)), h: Math.max(1, fit(g.H * s + 1e-6)) };
  }

  /* ---------- Xem trước ---------- */
  function draw() {
    raf = 0; if (!alive || !G) return;
    const ctx = canvas.getContext('2d'), s = canvas.width / G.W; drawBase(ctx, S.color);
    for (const c of G.cells) { const p = order[c.i]; drawCell(ctx, G, c, s, p, p && sized(p, crop(p, c.w * s, c.h * s).k * p.w)); }
  }
  const drawSoon = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function place() {
    const none = !photos().length; root.classList.toggle('none', none); saveBtn.disabled = none || saving; if (none) return;
    G = geometry(); const strip = S.mode === 'strip', v = S.dir === 'v', sw = stage.clientWidth, sh = stage.clientHeight;
    stage.classList.toggle('scroll', strip); stage.dataset.dir = strip ? S.dir : '';
    scale = strip ? Math.max(120, Math.min(420, (v ? sw : sh) - 28)) / 1000 : Math.max(.05, Math.min((sw - 28) / G.W, (sh - 20) / G.H));
    const w = Math.round(G.W * scale), h = Math.round(G.H * scale), d = Math.min(devicePixelRatio || 1, 16000 / Math.max(w, h), Math.sqrt(16e6 / (w * h)));
    paper.style.width = w + 'px'; paper.style.height = h + 'px';
    const cw = Math.round(w * d), ch = Math.round(h * d); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    pts.clear();
    while (cellsEl.children.length > G.cells.length) cellsEl.lastChild.remove();
    while (cellsEl.children.length < G.cells.length) cellsEl.append(el('button', 'cg-cell'));
    G.cells.forEach((c, k) => {
      const b = cellsEl.children[k], p = order[c.i]; b.dataset.i = c.i; b.dataset.k = 'cell' + c.i;
      Object.assign(b.style, { left: c.x * scale + 'px', top: c.y * scale + 'px', width: c.w * scale + 'px', height: c.h * scale + 'px', borderRadius: Math.min(S.radius, c.w / 2, c.h / 2) * scale + 'px', touchAction: strip && p.z === 1 ? 'pan-x pan-y' : 'none' });
      b.classList.toggle('blank', !p); b.classList.toggle('dark', parseInt(S.color.slice(1, 3), 16) * .3 + parseInt(S.color.slice(3, 5), 16) * .59 + parseInt(S.color.slice(5), 16) * .11 < 128); b.setAttribute('aria-pressed', c.i === sel);
      b.setAttribute('aria-label', p ? `Ảnh ở ô ${k + 1}${c.i === sel ? ', đang chọn' : ''}. Phím mũi tên để dời, cộng trừ để phóng, Delete để xoá` : `Ô ${k + 1} còn trống, thêm ảnh`);
      const want = p ? '' : svg(I.add); if (!!b.firstChild !== !!want) b.innerHTML = want;
    });
    cancelAnimationFrame(raf); draw();
  }

  /* ---------- Hàng dưới ảnh: ảnh chưa dùng, nút cho ảnh đang chọn ---------- */
  function context() {
    ctxEl.textContent = ''; if (!photos().length) return;
    const n = S.mode === 'grid' ? S.layout.n : order.length, spare = order.map((p, i) => i).filter(i => i >= n && order[i]);
    if (spare.length) {
      const tray = el('div', 'cg-tray', null, { role: 'group', 'aria-label': 'Ảnh chưa dùng' }); tray.append(el('span', '', 'Chưa dùng'));
      spare.forEach((i, k) => { const b = el('button', '', null, { 'aria-label': `Ảnh chưa dùng ${k + 1}`, 'aria-pressed': i === sel, 'data-k': 'cell' + i }); b.append(order[i].thumb); b.onclick = () => tap(i); tray.append(b); }); ctxEl.append(tray);
    }
    if (sel >= 0) {
      const bar = el('div', 'cg-tools', null, { role: 'group', 'aria-label': 'Ảnh đang chọn' }), add = (k, icon, label, f) => { const b = el('button', 'cg-ico', svg(icon), { 'aria-label': label, title: label, 'data-k': k }); b.onclick = f; bar.append(b); };
      if (!spare.length) bar.append(el('span', '', (TOUCH ? 'Chạm' : 'Bấm')+' ô khác để đổi chỗ'));
      if (sel < n) { add('zo', I.minus, 'Thu nhỏ ảnh', () => zoomAt(sel, 1 / 1.2)); add('zi', I.add, 'Phóng to ảnh', () => zoomAt(sel, 1.2)); }
      add('rep', I.swap, 'Thay ảnh khác', () => pick(sel)); add('del', I.bin, 'Xoá ảnh', () => remove(sel)); ctxEl.append(bar);
    } else if (!spare.length) ctxEl.append(el('p', '', S.mode === 'grid' ? (TOUCH ? 'Kéo để dời ảnh, chụm để phóng. Chạm hai ô để đổi chỗ.' : 'Kéo để dời ảnh, lăn chuột để phóng. Bấm hai ô để đổi chỗ.') : TOUCH ? 'Chạm hai ảnh để đổi chỗ, chụm để phóng.' : 'Bấm hai ảnh để đổi chỗ, giữ Ctrl và lăn chuột để phóng.'));
  }

  /* ---------- Bảng chỉnh ---------- */
  const SECS = { grid: [['layout', 'Kiểu ghép'], ['ratio', 'Tỉ lệ'], ['space', 'Viền'], ['color', 'Màu nền']], strip: [['dir', 'Hướng'], ['space', 'Viền'], ['color', 'Màu nền']] };
  const icon = L => `<svg viewBox="0 0 40 40" aria-hidden="true">${L.cells.map(([x, y, w, h, o]) => `<rect x="${(3 + x * 34 + (o ? 0 : 1)).toFixed(1)}" y="${(3 + y * 34 + (o ? 0 : 1)).toFixed(1)}" width="${(w * 34 - (o ? 0 : 2)).toFixed(1)}" height="${(h * 34 - (o ? 0 : 2)).toFixed(1)}" rx="1.500"${o ? ' class="o"' : ''}/>`).join('')}</svg>`;
  let lastList = '';
  function panel() {
    const keep = body.firstChild && lastList === S.sec + photos().length ? body.firstChild.scrollLeft : -1; lastList = S.sec + photos().length;
    root.querySelectorAll('[data-mode]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.mode === S.mode); b.dataset.k = 'mode' + b.dataset.mode; });
    const opts = $('.cg-opts'); opts.textContent = '';
    for (const [id, t] of SECS[S.mode]) { const b = el('button', '', t, { 'aria-pressed': S.sec === id, 'data-k': 'sec' + id }); b.onclick = () => { S.sec = id; refresh(); }; opts.append(b); }
    body.textContent = ''; const row = el('div', 'cg-row cg-' + S.sec); body.append(row);
    const btn = (k, html, pressed, f, attrs) => { const b = el('button', '', html, { 'aria-pressed': pressed, 'data-k': k, ...attrs }); b.onclick = () => { f(); touched(); refresh(); }; row.append(b); return b; };
    if (S.sec === 'layout') {
      const n = Math.max(1, photos().length), fits = L => L.n === n || (n === 1 && L.n === 2), kind = {}, one = L => { kind[L.n] = (kind[L.n] || 0) + 1; btn('lay' + L.id, icon(L) + `<span>${L.n} ảnh</span>`, L === S.layout, () => setLayout(L), { 'aria-label': `Mẫu ${L.n} ảnh, kiểu ${kind[L.n]}` }); };
      LAYOUTS.filter(fits).forEach(one); row.append(el('i', 'cg-sep')); LAYOUTS.filter(L => !fits(L)).forEach(one);
    } else if (S.sec === 'ratio') {
      for (const r of RATIOS) { const [a, b] = r.split(':'), m = 22 / Math.max(a, b); btn('r' + r, `<svg viewBox="0 0 26 26" aria-hidden="true"><rect x="${13 - a * m / 2}" y="${13 - b * m / 2}" width="${a * m}" height="${b * m}" rx="2"/></svg><span>${r}</span>`, r === S.ratio, () => { S.ratio = r; }); }
    } else if (S.sec === 'dir') {
      btn('dv', svg(I.down) + '<span>Dọc</span>', S.dir === 'v', () => { S.dir = 'v'; }); btn('dh', svg(I.right) + '<span>Ngang</span>', S.dir === 'h', () => { S.dir = 'h'; });
    } else if (S.sec === 'space') {
      for (const [k, t, max] of [['gap', 'Khoảng cách', 60], ['border', 'Viền ngoài', 80], ['radius', 'Bo góc', 120]]) {
        const l = el('label', '', `<span>${t}</span>`), i = el('input', '', null, { type: 'range', min: 0, max: 100, 'data-k': k }), o = el('output');
        i.value = Math.round(S[k] / max * 100); const show = () => { o.textContent = i.value; i.style.setProperty('--b', i.value + '%'); };
        i.oninput = () => { S[k] = i.value / 100 * max; show(); touched(); place(); }; show(); l.append(i, o); row.append(l);
      }
    } else {
      for (const [c, t] of COLORS) btn('c' + c, '', c === S.color, () => { S.color = c; }, { 'aria-label': t, title: t, style: '--c:' + c });
      const i = el('input', '', null, { type: 'color', 'aria-label': 'Chọn màu khác', title: 'Chọn màu khác', 'data-k': 'cpick' }); i.value = S.color;
      i.oninput = () => { S.color = i.value; touched(); row.querySelectorAll('[aria-pressed]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === 'c' + S.color)); place(); }; row.append(i);
    }
    const cur = row.querySelector('[aria-pressed=true]'); row.scrollLeft = keep >= 0 ? keep : cur ? cur.offsetLeft - row.offsetLeft - (row.clientWidth - cur.offsetWidth) / 2 : 0;
  }
  /* vẽ lại tất cả, giữ tiêu điểm bàn phím ở đúng nút */
  function refresh() {
    if (!alive) return; const a = document.activeElement, inside = root.contains(a), k = inside && a.dataset.k;
    if (sel >= 0 && !order[sel]) sel = -1;
    context(); panel(); place(); // place sau cùng: chiều cao vùng ảnh phụ thuộc bảng chỉnh
    if (inside && (!document.contains(a) || a.offsetParent === null)) (k && root.querySelector(`[data-k="${CSS.escape(k)}"]`) || $(photos().length ? '.cg-add' : '.cg-empty button')).focus({ preventScroll: true });
  }

  /* ---------- Thao tác với ảnh ---------- */
  function setLayout(L) { const keep = order[sel]; S.layout = L; order = photos(); while (order.length < L.n) order.push(null); sel = keep ? order.indexOf(keep) : -1; }
  function tap(i) {
    if (!order[i] && sel < 0) return pick(i);
    if (sel < 0) sel = i; else if (sel === i) sel = -1; else { [order[sel], order[i]] = [order[i], order[sel]]; sel = -1; touched(); }
    refresh();
  }
  const free = p => { if (!p) return; for (const c of [p.proxy, p.thumb, ...p.mips]) c.width = 0; drop(p.full); p.full = p.file = p.blob = null; };
  function remove(i) { free(order[i]); if (i < S.layout.n) order[i] = null; else order.splice(i, 1); sel = -1; touched(); refresh(); $(photos().length ? '.cg-add' : '.cg-empty button').focus({ preventScroll: true }); }
  const cellOf = i => G && G.cells.find(c => c.i === i);
  function zoomAt(i, f, u = .5, v = .5) {
    const p = order[i], c = cellOf(i); if (!p || !c) return; const a = crop(p, c.w, c.h), X = a.x + u * a.fw, Y = a.y + v * a.fh;
    p.z = clamp(p.z * f, 1, ZMAX); if (p.z < 1.01) p.z = 1; p.cx = p.cy = .5; const b = crop(p, c.w, c.h);
    p.cx = clamp(X - u * b.fw + b.fw / 2, b.fw / 2, 1 - b.fw / 2); p.cy = clamp(Y - v * b.fh + b.fh / 2, b.fh / 2, 1 - b.fh / 2);
    const e = cellsEl.querySelector(`[data-i="${i}"]`); if (e && !pts.size) e.style.touchAction = S.mode === 'strip' && p.z === 1 ? 'pan-x pan-y' : 'none'; touched(); drawSoon();
  }
  function pan(i, dx, dy) { // dx, dy theo px màn hình; trả false khi ảnh vừa khít, không dời được
    const p = order[i], c = cellOf(i); if (!p || !c) return false; const a = crop(p, c.w, c.h); if (a.fw > .999 && a.fh > .999) return false;
    p.cx = clamp(a.x + a.fw / 2 - dx / (scale * a.k * p.w), a.fw / 2, 1 - a.fw / 2); p.cy = clamp(a.y + a.fh / 2 - dy / (scale * a.k * p.h), a.fh / 2, 1 - a.fh / 2); touched(); drawSoon(); return true;
  }

  /* ---------- Thêm ảnh ---------- */
  function pick(i = -1) { target = i; file.value = ''; file.click(); }
  const decode = f => { const A = window.App; return A && A.decode ? A.decode(f, () => { if (alive) busy('Đang đọc ảnh iPhone…'); }) : createImageBitmap(f); };
  function makePhoto(bmp, f) {
    const w = bmp.width, h = bmp.height; if (!w || !h) throw new Error('ảnh rỗng');
    const mk = (max, from = bmp) => { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height); return c; };
    const small = Math.max(w, h) <= PROXY, proxy = mk(PROXY), mips = []; for (let m = PROXY / 2; m >= 256; m /= 2) if (m < Math.max(w, h)) mips.push(mk(m, mips.at(-1) || proxy));
    const p = { w, h, z: 1, cx: .5, cy: .5, proxy, mips, thumb: mk(160, mips.at(-1) || proxy), file: small ? null : f, full: null, blob: f, k: uid() }; // blob: ảnh để giữ bản làm dở
    if (!small && !f) p.full = bmp; else drop(bmp); // ảnh lớn: chỉ giữ bản xem trước, lúc lưu đọc lại từ tệp để đỡ tốn bộ nhớ
    return p;
  }
  function putPhoto(p, at = -1) {
    if (at >= 0 && at < order.length) { free(order[at]); order[at] = p; return; }
    const i = order.indexOf(null); if (i >= 0) order[i] = p; else order.push(p);
  }
  function fitLayout() { const n = photos().length; if (n > S.layout.n) setLayout(LAYOUTS.find(L => L.n >= n)); }
  function addFiles(list, at = -1) {
    const files = [...list], old = at >= 0 ? order[at] : null; if (!files.length) return queue; // nhớ ảnh cần thay, vì ô có thể bị đổi chỗ trong lúc mở tệp
    const spot = () => old ? order.indexOf(old) : order[at] === null ? at : -1;
    return queue = queue.then(async () => {
      let bad = 0, net = false, over = 0, k = 0;
      for (const f of files) {
        if (!alive) return; k++; const swapIn = at >= 0 && order[spot()]; if (!swapIn && photos().length >= MAX) { over = files.length - k + 1; break; }
        busy(files.length > 1 ? `Đang mở ảnh ${k}/${files.length}…` : 'Đang mở ảnh…');
        try { const bmp = await decode(f); if (!alive) { drop(bmp); return; } const p = makePhoto(bmp, f); putPhoto(p, at >= 0 ? spot() : -1); at = -1; added = true; touched(); }
        catch (e) { console.error(e); bad++; net = net || (e && e.message === 'heic-net'); }
      }
      busy(); fitLayout(); refresh(); if (added) keepSoon();
      const m = []; if (over) m.push(`Tối đa ${MAX} ảnh, đã bỏ qua ${over} ảnh.`); if (net) m.push('Chưa tải được bộ đọc ảnh iPhone. Kiểm tra mạng rồi thử lại.'); else if (bad) m.push(`Không đọc được ${bad} tệp. App nhận ảnh HEIC, JPG, PNG và WebP.`); if (m.length) toast(m.join(' '));
    });
  }
  file.onchange = () => { const at = target; target = -1; addFiles(file.files, at); };

  /* ---------- Lưu ---------- */
  function showMenu(show) {
    menu.hidden = !show; saveBtn.setAttribute('aria-expanded', show); if (!show) return; $('.cg-toast').hidden = true; menu.innerHTML = '';
    // bảng chia sẻ của nhiều máy Android không có mục lưu ảnh, nên luôn có thêm cách tải tệp về
    for (const dl of !(window.App && App.IOS) && canShare(new File(['a'], 'a.jpg', { type: 'image/jpeg' })) ? [false, true] : [false]) {
      menu.append(el('b', '', dl ? 'Tải tệp về máy' : 'Cỡ ảnh'));
      for (const four of [false, true]) { const o = outSize(four), b = el('button', '', `<span>${four ? '4K, nét nhất' : 'Full HD, tệp nhẹ'}</span><small>${o.w} × ${o.h} px</small>`); b.onclick = () => save(four, dl); menu.append(b); }
    }
    const blank = S.mode === 'grid' ? order.slice(0, S.layout.n).filter(p => !p).length : 0; if (blank) menu.append(el('p', '', `Còn ${blank} ô trống, ô trống sẽ là màu nền.`));
    menu.querySelector('button').focus();
  }
  const canShare = f => !!(window.App && App.canShare && App.canShare(f));
  function download(f, low) {
    const a = el('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    dirty = false; keepSoon(0); toast(low ? `Đã lưu, nhưng ${low} ảnh kém nét hơn vì không đọc lại được tệp gốc.` : 'Đã lưu ảnh vào thư mục tải về.');
  }
  /* điện thoại: mở bảng chia sẻ để lưu thẳng vào Ảnh; vẽ lâu quá thì phải chạm thêm một lần */
  async function share(f, low, again) {
    const r = await App.deliver(f); if (!alive) return; if (r === 'abort') { toast('Chưa lưu ảnh. Bấm Lưu ảnh để thử lại.'); return; }
    if (r === 'shared') { dirty = false; keepSoon(0); toast('Đã chuyển ảnh sang mục bạn chọn.'+(low ? ` ${low} ảnh kém nét hơn vì không đọc lại được tệp gốc.` : '')); }
    else if (r === 'no' || again) download(f, low);
    else { hideShare(); $('.cg-toast').hidden = true; shareBtn = el('button', 'primary cg-share', 'Lưu vào Ảnh'); shareBtn.onclick = () => { hideShare(); share(f, low, true); }; root.append(shareBtn); }
  }
  async function save(four, dl) {
    if (saving) return; hideShare(); saving = true; showMenu(false); saveBtn.disabled = true; saveBtn.focus(); root.classList.add('saving'); busy('Đang lưu ảnh…'); await new Promise(r => setTimeout(r, 30));
    const c = document.createElement('canvas'); let low = 0;
    try {
      const { g, s, w, h } = outSize(four), list = order.slice(); c.width = w; c.height = h; const ctx = c.getContext('2d', { alpha: false }); if (!ctx) throw new Error('canvas'); drawBase(ctx, g.color);
      for (const cell of g.cells) {
        const p = list[cell.i]; let src = p && p.proxy, tmp = null;
        if (p && (p.file || p.full) && crop(p, cell.w * s, cell.h * s).k * p.w / p.proxy.width > 1) { // bản xem trước không đủ nét cho ô này
          if (p.full) src = p.full; else try { src = tmp = await decode(p.file); } catch (e) { console.error(e); low++; }
          if (!alive) { drop(tmp); return; } busy('Đang lưu ảnh…');
        }
        drawCell(ctx, g, cell, s, p, src); drop(tmp);
      }
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)); if (!blob) throw new Error('toBlob'); if (!alive) return;
      const f = new File([blob], 'ghep-anh.jpg', { type: 'image/jpeg' }); if (!dl && canShare(f)) share(f, low); else download(f, low);
    } catch (e) { console.error(e); if (alive) toast(four ? 'Máy không đủ bộ nhớ để lưu cỡ 4K. Thử lại với Full HD.' : 'Chưa lưu được ảnh. Hãy thử lại.'); }
    finally { c.width = c.height = 0; saving = false; if (alive) { busy(); root.classList.remove('saving'); saveBtn.disabled = !photos().length; if (document.activeElement === document.body) saveBtn.focus(); } }
  }

  /* ---------- Giữ bản đang làm dở trong máy (Draft.collage), để mở lại khi điện thoại đóng trang lúc chạy nền ---------- */
  let kid = uid(), kt = 0, kseq = 0, ver = 0, todo = false, told = false, coming = !!again; // coming: đang mở lại, chưa được ghi đè hay xoá bản cũ
  const Keep = window.Draft && Draft.collage;
  function keepSoon(ms = 800) { if (!alive || coming || !Keep) return; todo = true; ver++; clearTimeout(kt); kt = setTimeout(keep, ms); }
  function pack() {
    const c = G ? canvas : photos()[0].thumb, t = document.createElement('canvas'), n = t.width = t.height = 144, k = Math.max(n / c.width, n / c.height); t.getContext('2d').drawImage(c, (n - c.width * k) / 2, (n - c.height * k) / 2, c.width * k, c.height * k);
    return [{ id: kid, at: Date.now(), thumb: t.toDataURL('image/jpeg', .8), s: { ...S, layout: S.layout.id }, order: order.map(p => p && { k: p.k, z: p.z, cx: p.cx, cy: p.cy }) }, photos().map(p => [p.k, p.blob])];
  }
  /* now: đang rời trang, phải gửi ghi ngay */
  async function keep(now) {
    clearTimeout(kt); if (!alive || !todo) return; const n = ++kseq, v = ver;
    try {
      if (!dirty || !photos().length) await Keep.drop(kid); // đã lưu hoặc đã xoá hết ảnh
      else {
        const w = now === true && photos().every(p => p.blob) ? Keep.writeNow(...pack()) : null;
        if (w) await w; else {
          for (const p of photos()) if (!p.blob) { const c = p.full && p.full.toBlob ? p.full : p.proxy, b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); if (order.includes(p)) { if (!b) throw new Error('toBlob'); p.blob = new File([b], 'anh.jpg', { type: 'image/jpeg' }); } }
          if (!alive || n !== kseq || !photos().length || !await Keep.write(...pack(), () => !alive || n !== kseq)) return;
        }
      }
      if (v === ver) todo = false; if (window.App && dirty) App.stay();
    } catch (e) {
      console.warn('Chưa giữ được ảnh ghép đang làm dở', e); if (!alive || n !== kseq) return; kt = setTimeout(keep, 15000);
      if (!told && !document.hidden && (e.message === 'full' || e.name === 'QuotaExceededError')) { told = true; toast('Máy sắp hết chỗ nên app chưa giữ được ảnh ghép đang làm. Bạn nhớ lưu ảnh nhé.'); }
    }
  }
  on(document, 'visibilitychange', () => { if (document.hidden) keep(true); else if (Keep) Keep.fresh(); }); on(window, 'pagehide', () => keep(true));
  async function comeBack() {
    const hint = $('.cg-empty'), L = []; let d = null, lost = 0, bad = 0, net = false; hint.style.visibility = 'hidden'; busy('Đang mở lại ảnh ghép…');
    try { d = await Keep.read(); } catch (e) { console.error(e); }
    for (const o of d ? d.m.order : []) {
      let p = null; if (!alive) break;
      if (o) try { const f = d.blobs[o.k]; if (!f) throw new Error('thiếu ảnh'); bad++; p = Object.assign(makePhoto(await decode(f), f), { k: o.k, z: o.z, cx: o.cx, cy: o.cy }); bad--; } catch (e) { console.error(e); lost++; net = net || e.message === 'heic-net'; }
      L.push(p);
    }
    if (!alive) return L.forEach(free);
    if (net || !L.some(Boolean)) { // thiếu mạng hoặc máy chưa đọc nổi ảnh (hết bộ nhớ) thì giữ nguyên bản dở, lần sau mở lại
      L.forEach(free); if (d && !net && !bad) { kid = d.m.id; coming = false; } close(); if (window.App) App.say(net ? 'Chưa mở lại được ảnh ghép vì chưa tải được bộ đọc ảnh iPhone. Kiểm tra mạng rồi thử lại nhé.' : bad ? 'Máy chưa đọc được ảnh ghép này. Ảnh vẫn còn giữ, bạn thử mở lại lần nữa nhé.' : 'Chưa mở lại được ảnh ghép này. Hãy chọn lại ảnh nhé.'); return;
    }
    Object.assign(S, d.m.s, { layout: LAYOUTS.find(q => q.id === d.m.s.layout) || LAYOUTS.find(q => q.n >= L.length) || LAYOUTS.at(-1) }); order = L; while (order.length < S.layout.n) order.push(null);
    kid = d.m.id; added = dirty = true; coming = false; hint.style.visibility = ''; busy(); refresh(); if (lost) { toast(`Không mở lại được ${lost} ảnh. Bạn thêm lại giúp nhé.`); if (!bad) keepSoon(); }
  }

  /* ---------- Đóng ---------- */
  let ask = null;
  function endAsk() { if (!ask) return; ask.remove(); ask = null; [...root.children].forEach(e => { e.inert = false; }); $('[data-a=close]').focus(); }
  function tryClose() {
    if (ask) return; if (!dirty || !photos().length) return close(); showMenu(false); [...root.children].forEach(e => { e.inert = true; });
    ask = el('div', 'cg-ask', '<div role="alertdialog" aria-modal="true" aria-labelledby="cgAsk" aria-describedby="cgAsk2"><b id="cgAsk">Thoát ghép ảnh?</b><p id="cgAsk2">Ảnh ghép chưa lưu sẽ mất.</p><div><button type="button">Ở lại</button><button type="button" class="primary">Thoát</button></div></div>');
    const [stay, go] = ask.querySelectorAll('button'); stay.onclick = endAsk; go.onclick = close; root.append(ask); stay.focus();
  }
  function close() {
    if (!alive) return; alive = isOpen = false; clearTimeout(kt); off.abort(); ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(toastT);
    order.forEach(free); order = []; canvas.width = canvas.height = 0; root.remove(); hiddenPeers.forEach(e => { e.inert = false; }); if (back && back.focus && document.contains(back)) back.focus();
    Promise.resolve(Keep && !coming && Keep.drop(kid)).catch(e => console.warn(e)).then(() => { if (done) done(); }); // tự thoát thì bỏ bản làm dở
  }

  /* ---------- Chuột, chạm ---------- */
  const pts = new Map(); let hold = -1, moved = false, last = null;
  const state = () => { const q = [...pts.values()]; return q.length > 1 ? { n: 2, x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2, d: Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y) } : { n: q.length, x: q.length && q[0].x, y: q.length && q[0].y }; };
  const uv = (i, x, y) => { const r = cellsEl.querySelector(`[data-i="${i}"]`).getBoundingClientRect(); return [clamp((x - r.left) / r.width, 0, 1), clamp((y - r.top) / r.height, 0, 1)]; };
  on(cellsEl, 'pointerdown', e => {
    const b = e.target.closest('.cg-cell'); if (!b || e.button) return; if (!pts.size) { hold = +b.dataset.i; moved = false; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = state(); if (pts.size > 1) moved = true;
  });
  on(window, 'pointermove', e => {
    if (!pts.has(e.pointerId)) return; if (e.pointerType === 'mouse' && e.isTrusted && !e.buttons) return up(e); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const q = state();
    if (!moved) { if (Math.hypot(q.x - last.x, q.y - last.y) < 6) return; moved = true; }
    if (q.n === 2 && last.n === 2) zoomAt(hold, q.d / Math.max(1, last.d), ...uv(hold, q.x, q.y));
    if (!pan(hold, q.x - last.x, q.y - last.y) && e.pointerType === 'mouse' && S.mode === 'strip') stage.scrollBy(last.x - q.x, last.y - q.y);
    last = q;
  });
  const up = e => { if (pts.delete(e.pointerId)) { last = state(); if (!pts.size && moved) setTimeout(() => { moved = false; }, 0); } }; on(window, 'pointerup', up); on(window, 'pointercancel', up);
  on(cellsEl, 'click', e => { const b = e.target.closest('.cg-cell'); if (b && !(moved && e.detail)) tap(+b.dataset.i); });
  on(stage, 'click', e => { if (sel >= 0 && (e.target === stage || e.target === paper)) { sel = -1; refresh(); } });
  on(stage, 'wheel', e => {
    const b = e.target.closest('.cg-cell'), i = b ? +b.dataset.i : -1;
    if (i >= 0 && order[i] && (S.mode === 'grid' || e.ctrlKey || i === sel)) { e.preventDefault(); zoomAt(i, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -200, 200) * .0016), ...uv(i, e.clientX, e.clientY)); }
    else if (e.ctrlKey) e.preventDefault(); else if (S.mode === 'strip' && S.dir === 'h' && !e.deltaX) { e.preventDefault(); stage.scrollLeft += e.deltaY; }
  }, { passive: false });
  on(cellsEl, 'keydown', e => {
    const b = e.target.closest('.cg-cell'), i = b ? +b.dataset.i : -1, m = { ArrowLeft: [16, 0], ArrowRight: [-16, 0], ArrowUp: [0, 16], ArrowDown: [0, -16] }[e.key]; if (i < 0 || !order[i] || e.ctrlKey || e.metaKey || e.altKey) return;
    if (m) { if (pan(i, ...m)) e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoomAt(i, 1.15); else if (e.key === '-') zoomAt(i, 1 / 1.15); else if (e.key === 'Delete' || e.key === 'Backspace') remove(i);
  });

  on(root, 'click', e => {
    const a = e.target.closest('[data-a]'), m = e.target.closest('[data-mode]'); if (!menu.hidden && !e.target.closest('.cg-savebox')) showMenu(false);
    if (m && m.dataset.mode !== S.mode) { S.mode = m.dataset.mode; S.sec = SECS[S.mode][0][0]; sel = -1; stage.scrollTop = stage.scrollLeft = 0; touched(); refresh(); }
    if (a) ({ close: tryClose, add: () => pick(), save: () => showMenu(menu.hidden) })[a.dataset.a]();
  });
  /* bắt ở pha capture để trình chỉnh ảnh phía dưới không nhận phím tắt, dán hay thả */
  on(window, 'keydown', e => {
    if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (ask) endAsk(); else if (!menu.hidden) { showMenu(false); saveBtn.focus(); } else if (sel >= 0) { sel = -1; refresh(); } else tryClose(); }
    if (e.key === 'Tab') {
      const f = [...(ask || root).querySelectorAll('button,input')].filter(x => !x.disabled && x.offsetParent !== null), i = f.indexOf(document.activeElement); if (!f.length) return;
      if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    }
  }, { capture: true });
  on(window, 'paste', e => { const f = [...(e.clipboardData ? e.clipboardData.files : [])]; e.stopImmediatePropagation(); if (f.length && !ask) { e.preventDefault(); addFiles(f); } }, { capture: true });
  for (const t of ['dragenter', 'dragover', 'dragleave', 'drop']) on(window, t, e => {
    e.preventDefault(); e.stopImmediatePropagation(); root.classList.toggle('drop', !ask && (t === 'dragover' || t === 'dragenter') && [...e.dataTransfer.types].includes('Files'));
    if (t === 'drop' && !ask) { const b = e.target.closest && e.target.closest('.cg-cell'), i = b ? +b.dataset.i : -1; addFiles(e.dataTransfer.files, i >= 0 && !order[i] ? i : -1); }
  }, { capture: true });
  const ro = new ResizeObserver(() => { if (alive) place(); }); ro.observe(stage);

  refresh(); $('.cg-empty button').focus({ preventScroll: true });
  if (again) queue = queue.then(comeBack);
  else if (current) queue = queue.then(async () => {
    busy('Đang mở ảnh…');
    try { const b = await current(); if (!alive) { drop(b); return; } if (b) putPhoto(makePhoto(b, null)); } catch (e) { console.error(e); if (alive) toast('Chưa lấy được ảnh đang chỉnh. Hãy bấm Thêm ảnh.'); }
    if (alive) { busy(); refresh(); }
  });
}
window.Collage = { open };
})();
