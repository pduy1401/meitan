/* Lớp trang trí: chữ, nhãn dán, bút vẽ, che mờ, khung.
   Layers.open({ view, items, tool }) → Promise<null | items>; view là canvas ảnh chưa có lớp, tool là 'text', 'sticker', 'pen', 'hide' hoặc 'frame'.
   Layers.draw(ctx, w, h, items) vẽ các lớp đè lên ảnh đã có trong ctx; xem trước và xuất ảnh đều đi qua hàm này.
   x, y tính theo bề rộng và bề cao ảnh (0..1); mọi cỡ tính theo cạnh dài. */
(function () {
'use strict';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2, EM = 100, LH = 128, PADX = 32, PADY = 14;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const rgb = c => { const n = parseInt(String(c).slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgba = (c, a) => `rgba(${rgb(c)},${a})`;
const mix = (c, d, t) => { const a = rgb(c), b = rgb(d); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = c => { const [r, g, b] = rgb(c); return (r * .3 + g * .59 + b * .11) / 255; };
const paths = new Map(), P = d => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
const rr = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

/* ---------- Phông chữ: chỉ dùng phông có sẵn trong máy và đủ dấu tiếng Việt ---------- */
/* q là phông dự phòng: sx bóp ngang, i nghiêng, để kiểu chữ vẫn khác nhau trên máy ít phông */
const SANS = '-apple-system,system-ui,"Segoe UI",Roboto,"Noto Sans",sans-serif', SERIF = 'ui-serif,"Noto Serif",Georgia,"Times New Roman",serif';
const FONTS = {
  don: { n: 'Đơn giản', w: 500, end: SANS }, dam: { n: 'Đậm', w: 900, end: SANS }, manh: { n: 'Mảnh', w: 200, f: ['"Segoe UI Light"', 'sans-serif-light'], end: SANS },
  tron: { n: 'Bo tròn', w: 700, f: ['ui-rounded', '"SF Pro Rounded"', '"Arial Rounded MT Bold"', '"Varela Round"', 'Nunito', 'Verdana'], end: SANS },
  gon: { n: 'Cao gọn', w: 700, f: ['"Avenir Next Condensed"', '"HelveticaNeue-CondensedBold"', '"Roboto Condensed"', 'sans-serif-condensed', '"Arial Narrow"'], end: SANS, q: { sx: .74 } },
  chan: { n: 'Có chân', w: 600, end: SERIF }, nghieng: { n: 'Tạp chí', w: 400, i: 1, f: ['Palatino', '"Palatino Linotype"', 'Baskerville'], end: SERIF },
  tay: { n: 'Viết tay', w: 400, f: ['"Snell Roundhand"', '"Dancing Script"', '"Segoe Script"', '"Bradley Hand"', 'cursive'], end: SERIF, q: { i: 1, sx: .9 } },
  vui: { n: 'Vui nhộn', w: 700, f: ['"Chalkboard SE"', '"Marker Felt"', 'Noteworthy', '"Comic Sans MS"', '"Comic Neue"', '"Trebuchet MS"'], end: SANS, q: { i: 1 } },
  may: { n: 'Máy chữ', w: 500, f: ['"Courier New"', 'ui-monospace', '"Droid Sans Mono"'], end: 'monospace' },
};
let probe = null;
const meter = () => probe = probe || mk(8, 8).getContext('2d');
/* thiếu phông hoặc thiếu chữ có dấu thì bề rộng đổi theo phông nối sau */
const covers = f => { const g = meter(), m = (c, b) => { g.font = `100px ${f},${b}`; return g.measureText(c).width; }; return [...'ệữỗẳđƠaW'].every(c => Math.abs(m(c, 'monospace') - m(c, 'serif')) < .01) && ['ốô', 'ắă', 'ểê'].every(c => m(c[0], 'serif') < m(c[1], 'serif') * 1.12); }; // vế sau: có phông đẩy dấu sang bên thành "phô´"
const list = s => { const a = s.split(','), end = a.pop(); return [...a.filter(covers), end].join(','); };
function font(id) {
  const F = FONTS[id] || FONTS.don; if (F.css) return F;
  const ok = (F.f || []).filter(covers), q = !ok.length && F.q || {};
  F.sx = q.sx || 1; F.fam = [...ok, list(F.end)].join(','); F.css = `${F.i || q.i ? 'italic ' : ''}${F.w} ${EM}px ${F.fam}`; F.it = F.i || q.i; return F;
}
const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('vi', { granularity: 'grapheme' }) : null, cut = s => seg ? [...seg.segment(s)].map(x => x.segment) : [...s];
const kept = new Map();
/* xếp chữ ở cỡ chuẩn 100 rồi phóng, nên xem trước và ảnh xuất xuống dòng, giãn chữ y hệt nhau */
function layout(it) {
  const key = [it.f, it.ls || 0, it.v].join('|'); let r = kept.get(key); if (r) return r;
  const F = font(it.f), g = meter(), ls = (it.ls || 0) * EM; g.font = F.css; g.textAlign = 'left';
  const lines = String(it.v).normalize('NFC').split('\n').map(t => { const cs = cut(t), n = cs.length; let run = null; if (ls) { let s = ''; run = cs.map((c, i) => { const x = g.measureText(s).width + i * ls; s += c; return [c, x]; }); } return { t, run, w: Math.max(0, g.measureText(t).width + ls * Math.max(0, n - 1)) }; });
  r = { F, lines, w: Math.max(20, ...lines.map(l => l.w)) * F.sx, h: lines.length * LH };
  if (kept.size > 200) kept.clear(); kept.set(key, r); return r;
}
/* ngắt dòng theo từ cho vừa bề rộng max (đơn vị cỡ chuẩn) */
function wrap(it, max) {
  const F = font(it.f), g = meter(), ls = (it.ls || 0) * EM; g.font = F.css; const wide = s => (g.measureText(s).width + ls * Math.max(0, cut(s).length - 1)) * F.sx > max, out = [];
  for (const line of it.v.split('\n')) {
    let cur = '';
    for (let word of line.split(' ')) {
      const t = cur ? cur + ' ' + word : word; if (!wide(t)) { cur = t; continue; }
      if (cur) out.push(cur); cur = word;
      while (wide(cur) && cut(cur).length > 1) { const cs = cut(cur); let n = cs.length - 1; while (n > 1 && wide(cs.slice(0, n).join(''))) n--; out.push(cs.slice(0, n).join('')); cur = cs.slice(n).join(''); }
    }
    out.push(cur);
  }
  return out.join('\n');
}
function drawText(g, it, k) {
  const { F, lines, w, h } = layout(it), x0 = -w / 2 / F.sx, W = w / F.sx;
  if (it.b) { g.fillStyle = rgba(it.b, it.ba ?? 1); g.beginPath(); rr(g, -w / 2 - PADX, -h / 2 - PADY + 4, w + 2 * PADX, h + 2 * PADY - 8, 36); g.fill(); }
  const z0 = it.h ? (it.g ? 12 + 60 * (it.hw ?? .5) : 4 + 14 * (it.hw ?? .5)) : 0; // trình duyệt cắt bóng quá 260 px: vẽ bóng ở bản nhỏ rồi phóng lên
  if (z0 * k > 240) { const z = 235 / z0, M = z0 * 1.3, t = mk((w + 2 * M) * z, (h + 2 * M) * z), q = t.getContext('2d'); q.translate(t.width / 2, t.height / 2); q.scale(z, z); drawText(q, { ...it, b: '' }, z); g.drawImage(t, -w / 2 - M, -h / 2 - M, w + 2 * M, h + 2 * M); t.width = 0; it = { ...it, h: '' }; }
  g.save(); g.scale(F.sx, 1); g.font = F.css; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const each = fn => lines.forEach((l, i) => { const x = x0 + (it.a === 'l' ? 0 : it.a === 'r' ? W - l.w : (W - l.w) / 2), y = -h / 2 + i * LH + LH / 2 + 35; if (l.run) l.run.forEach(([c, q]) => fn(c, x + q, y)); else if (l.t) fn(l.t, x, y); });
  const ow = it.o ? 2 + 26 * (it.ow ?? .35) : 0, hw = it.hw ?? .5, face = () => { if (ow) { g.lineWidth = ow; g.strokeStyle = it.o; each((c, x, y) => g.strokeText(c, x, y)); } else { g.fillStyle = it.c; each((c, x, y) => g.fillText(c, x, y)); } };
  if (it.h && hw) { // bóng của canvas không theo phép phóng nên nhân k
    g.shadowColor = it.g ? it.h : rgba(it.h, .35 + .6 * hw); g.shadowBlur = (it.g ? 12 + 60 * hw : 4 + 14 * hw) * k; g.shadowOffsetX = g.shadowOffsetY = it.g ? 0 : (2 + 8 * hw) * k; face(); if (it.g) face();
    g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0;
  }
  if (ow) face(); g.fillStyle = it.c; each((c, x, y) => g.fillText(c, x, y)); g.restore();
}

/* ---------- Nhãn dán: vẽ trong ô 100 × 100, gốc ở giữa ---------- */
const HEART = 'M0 42C-66 0-50-40-24-40C-9-40 0-28 0-18C0-28 9-40 24-40C50-40 66 0 0 42Z', SPARK = 'M0-48Q6-6 48 0Q6 6 0 48Q-6 6-48 0Q-6-6 0-48Z', CLOUD = 'M-28 24C-48 24-50-2-34-6C-36-28-8-36 3-20C16-30 36-20 32-4C50-3 49 24 30 24Z';
const BOWL = 'M-5-7C-20-32-48-34-46-8C-48 18-22 18-5 5Z', BOWT = 'M-7 3C-10 20-20 32-30 42L-15 40L-9 48C-1 34 2 18 2 6Z', DROP = 'M0-10C-14-22-14-42 0-48C14-42 14-22 0-10Z';
const fill = (g, d, c) => { g.fillStyle = c; g.fill(P(d)); }, line = (g, d, c, w = 6) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P(d)); };
const at = (g, x, y, k, r, f) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); f(g); g.restore(); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const mir = (g, f) => { f(g); g.save(); g.scale(-1, 1); f(g); g.restore(); };
const ring = (g, n, f) => { for (let i = 0; i < n; i++) at(g, 0, 0, 1, i * TAU / n, f); };
const starP = (n, R, r) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(2) + ' ' + (Math.sin(a) * q).toFixed(2); } return d + 'Z'; };
const STAR = starP(5, 46, 21), glow = (g, r, c, a = .9) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(.35, rgba(c, a * .45)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); };
const on = c => lum(c) > .6 ? mix(c, '#000000', .72) : '#ffffff', dark = c => mix(c, '#000000', .28), light = c => mix(c, '#ffffff', .55);
/* số kiểu máy ảnh phim: bảy vạch */
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], SEGP = { a: 'M5 0H35L29 7H11Z', b: 'M37 3V35L30 31V10Z', c: 'M37 39V71L30 64V43Z', d: 'M5 74H35L29 67H11Z', e: 'M3 39V71L10 64V43Z', f: 'M3 3V35L10 31V10Z', g: 'M7 37L12 33H28L33 37L28 41H12Z' };
const adv = c => /\d/.test(c) ? 50 : c === '-' ? 38 : c === ' ' ? 26 : 20, segW = v => [...v].reduce((a, c) => a + adv(c), 0) + 8;
function drawDate(g, it, k) {
  const v = it.v || '', w = segW(v); g.save(); g.transform(1, 0, -.1, 1, 0, 0); g.translate(-w / 2 + 9, -37);
  const all = c => { g.save(); g.fillStyle = c; for (const ch of v) { if (/\d/.test(ch)) for (const s of SEG[ch]) g.fill(P(SEGP[s])); else if (ch === '-') g.fillRect(4, 33, 22, 8); else if (ch === "'") g.fillRect(4, 0, 7, 20); else if (ch === ':') { g.fillRect(4, 20, 8, 8); g.fillRect(4, 46, 8, 8); } else if (ch !== ' ') g.fillRect(3, 66, 8, 8); g.translate(adv(ch), 0); } g.restore(); };
  g.shadowColor = it.c; g.shadowBlur = 16 * k; all(it.c); g.shadowColor = 'transparent'; g.shadowBlur = 0; all(light(it.c)); g.globalAlpha = .55; all(it.c); g.restore();
}
/* kiểu chấm nhỏ: mỗi số là lưới 5 x 7 chấm, mỗi hàng một số nhị phân */
const DOTS = { 0:[14, 17, 19, 21, 25, 17, 14], 1:[4, 12, 4, 4, 4, 4, 14], 2:[14, 17, 1, 2, 4, 8, 31], 3:[31, 2, 4, 2, 1, 17, 14], 4:[2, 6, 10, 18, 31, 2, 2], 5:[31, 16, 30, 1, 1, 17, 14], 6:[6, 8, 16, 30, 17, 17, 14], 7:[31, 1, 2, 4, 8, 8, 8], 8:[14, 17, 17, 14, 17, 17, 14], 9:[14, 17, 17, 15, 1, 2, 12], '/':[0, 1, 2, 4, 8, 16, 0], '-':[0, 0, 0, 31, 0, 0, 0], '.':[0, 0, 0, 0, 0, 4, 4], ':':[0, 4, 4, 0, 4, 4, 0], "'":[4, 4, 8, 0, 0, 0, 0] };
const dateW = it => it.k === 'ngaycham' ? Math.max(1, [...it.v || ''].length) * 60 : segW(it.v || '');
function drawDots(g, it, k) {
  const v = [...it.v || ''], p = new Path2D(), x0 = -dateW(it) / 2 + 10; v.forEach((c, i) => (DOTS[c] || []).forEach((r, y) => { for (let x = 0; x < 5; x++) if (r >> 4 - x & 1) { const X = x0 + i * 60 + x * 10, Y = -30 + y * 10; p.moveTo(X + 4.300, Y); p.arc(X, Y, 4.300, 0, TAU); } }));
  g.save(); g.shadowColor = it.c; g.shadowBlur = 14 * k; g.fillStyle = it.c; g.fill(p); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.fillStyle = mix(it.c, '#ffe9b0', .35); g.fill(p); g.restore();
}
/* [mã, tên, màu sẵn, hàm vẽ, rộng, cao, cỡ sẵn] */
const PINK = '#ff5c8d', GOLD = '#ffd23f', WHITE = '#ffffff';
const GROUPS = [
  ['Tim', [
    ['tim', 'Tim', PINK, (g, c) => { fill(g, HEART, c); at(g, -24, -20, 1, -.6, g => { g.fillStyle = rgba(WHITE, .65); g.beginPath(); g.ellipse(0, 0, 9, 5, 0, 0, TAU); g.fill(); }); }],
    ['timvien', 'Tim viền', WHITE, (g, c) => line(g, HEART, c, 6)],
    ['timdoi', 'Tim đôi', PINK, (g, c) => { at(g, -14, 8, .68, -.22, g => fill(g, HEART, c)); at(g, 24, -18, .44, .3, g => fill(g, HEART, light(c))); }],
    ['timve', 'Tim vẽ tay', '#ff3b68', (g, c) => { line(g, 'M2 40C-28 18-52-4-42-26C-32-44-6-36 1-14C6-38 34-46 43-24C51-2 22 22-6 43', c, 5); line(g, 'M10 30C24 18 36 6 40-6', c, 3); }],
    ['timsang', 'Tim toả sáng', '#ff6fa5', (g, c) => { at(g, 0, 0, 1, 0, g => glow(g, 50, c, .8)); at(g, 0, 0, .56, 0, g => { line(g, HEART, c, 12); line(g, HEART, WHITE, 5); }); }],
    ['timbay', 'Chùm tim', PINK, (g, c) => { for (const [x, y, k, r] of [[-26, 26, .3, -.3], [6, 6, .42, .15], [-20, -18, .24, -.1], [28, -28, .32, .3], [34, 24, .18, .2]]) at(g, x, y, k, r, g => fill(g, HEART, k > .3 ? c : light(c))); }],
  ]],
  ['Dấu ngày', [
    ['ngay', 'Ngày kiểu máy phim', '#ff8a2b', drawDate, 0, 0, .13],
    ['ngaydu', 'Ngày đầy đủ', '#ff8a2b', drawDate, 0, 0, .16],
    ['ngaycham', 'Ngày chấm nhỏ', '#ff6a1f', drawDots, 0, 0, .15],
  ]],
  ['Sao', [
    ['sao', 'Sao', GOLD, (g, c) => { fill(g, STAR, c); line(g, STAR, c, 7); }],
    ['saovien', 'Sao viền', WHITE, (g, c) => line(g, STAR, c, 5)],
    ['saochum', 'Chùm sao', GOLD, (g, c) => { for (const [x, y, k, r] of [[-12, 10, .62, -.2], [30, -26, .32, .25], [32, 30, .22, 0]]) at(g, x, y, k, r, g => { fill(g, STAR, c); line(g, STAR, c, 7); }); }],
    ['saobang', 'Sao băng', GOLD, (g, c) => { at(g, 20, 20, .5, .3, g => { fill(g, STAR, c); line(g, STAR, c, 8); }); line(g, 'M-6 2L-42-34M12-10L-10-34M-16 20L-38-2', c, 5); }],
    ['lapl', 'Lấp lánh', WHITE, (g, c) => fill(g, SPARK, c)],
    ['laplba', 'Ba tia lấp lánh', WHITE, (g, c) => { for (const [x, y, k] of [[-10, 8, .74], [32, -30, .36], [34, 32, .26]]) at(g, x, y, k, 0, g => fill(g, SPARK, c)); }],
    ['tia', 'Tia nhấn', WHITE, (g, c) => line(g, 'M0-14V-46M-12-9L-34-32M12-9L34-32M-16 6L-46 0M16 6L46 0', c, 7)],
    ['phao', 'Pháo hoa', '#ff8a3c', (g, c) => { ring(g, 12, g => { line(g, 'M0-16V-34', c, 4); dot(g, 0, -44, 3.500, light(c)); }); }],
  ]],
  ['Nơ, hoa', [
    ['no', 'Nơ', PINK, (g, c) => { mir(g, g => fill(g, BOWT, dark(c))); mir(g, g => { fill(g, BOWL, c); line(g, 'M-10-3C-20-14-30-16-36-12M-10 2C-20 4-28 6-34 4', dark(c), 2.500); }); g.fillStyle = light(c); g.beginPath(); rr(g, -8, -10, 16, 18, 6); g.fill(); }],
    ['novien', 'Nơ viền', WHITE, (g, c) => { mir(g, g => { line(g, BOWL, c, 4); line(g, 'M-6 8C-10 22-18 32-28 44', c, 4); }); g.fillStyle = c; g.beginPath(); rr(g, -7, -9, 14, 16, 6); g.fill(); }],
    ['cuc', 'Hoa cúc', WHITE, (g, c) => { ring(g, 10, g => { g.fillStyle = c; g.beginPath(); g.ellipse(0, -30, 9, 17, 0, 0, TAU); g.fill(); }); dot(g, 0, 0, 14, GOLD); }],
    ['dao', 'Hoa đào', '#ffa9c6', (g, c) => { ring(g, 5, g => fill(g, 'M0-4C-24-18-20-42-7-47L0-41L7-47C20-42 24-18 0-4Z', c)); ring(g, 5, g => { line(g, 'M0-6V-20', dark(c), 2); dot(g, 0, -22, 2.500, GOLD); }); dot(g, 0, 0, 6, dark(c)); }],
    ['tulip', 'Hoa tulip', '#ff5c5c', (g, c) => { line(g, 'M0 2V46', '#4fae62', 5); fill(g, 'M1 44C24 40 30 22 28 8C12 14 2 28 1 44Z', '#5fc274'); fill(g, 'M-22-34L-10-24L0-46L10-24L22-34C28-6 14 6 0 6C-14 6-28-6-22-34Z', c); }],
    ['hoave', 'Hoa vẽ tay', WHITE, (g, c) => { ring(g, 5, g => line(g, 'M-6-10C-26-26-16-46 0-45C16-46 26-26 6-10', c, 4)); line(g, 'M9 0A9 9 0 1 1 9-.1', c, 4); }],
    ['la', 'Cành lá', '#7ccf8a', (g, c) => { line(g, 'M-26 44C-12 14 6-12 30-42', c, 3.500); for (const [x, y, r] of [[-16, 24, -1.100], [-8, 10, 1.500], [2, -4, -1], [11, -16, 1.600], [20, -29, -.8]]) at(g, x, y, .62, r, g => fill(g, 'M0 0C-14-10-12-30 0-42C12-30 14-10 0 0Z', c)); }],
    ['buom', 'Bướm', '#b794ff', (g, c) => { mir(g, g => { fill(g, 'M-3-4C-14-40-46-44-44-18C-43 0-20 4-3 2Z', c); fill(g, 'M-3 2C-22 4-38 14-30 30C-22 44-6 26-3 8Z', light(c)); dot(g, -30, -20, 5, light(c)); line(g, 'M-1-14C-4-26-8-32-14-36', dark(c), 2.500); }); line(g, 'M0-12V20', dark(c), 5); }],
  ]],
  ['Mây, trời', [
    ['may', 'Mây', WHITE, (g, c) => fill(g, CLOUD, c)],
    ['mayvien', 'Mây viền', WHITE, (g, c) => line(g, CLOUD, c, 5)],
    ['mayve', 'Mây mặt cười', WHITE, (g, c) => { fill(g, CLOUD, c); const k = on(c); dot(g, -14, 3, 3, k); dot(g, 12, 3, 3, k); line(g, 'M-7 9Q-1 16 5 9', k, 3); dot(g, -22, 10, 4, '#ffb3c8'); dot(g, 20, 10, 4, '#ffb3c8'); }],
    ['nang', 'Mặt trời', GOLD, (g, c) => { dot(g, 0, 0, 21, c); ring(g, 8, g => line(g, 'M0-31V-44', c, 7)); }],
    ['trang', 'Trăng', '#ffe58a', (g, c) => { fill(g, 'M14-42A43 43 0 1 0 40 20A36 36 0 0 1 14-42Z', c); at(g, 30, -22, .22, 0, g => fill(g, SPARK, c)); }],
    ['cauvong', 'Cầu vồng', WHITE, (g, c) => { ['#ff6b6b', '#ffb347', '#ffe66d', '#7ddf8f', '#6db8ff'].forEach((q, i) => { g.strokeStyle = q; g.lineWidth = 6.500; g.lineCap = 'butt'; g.beginPath(); g.arc(0, 20, 43 - i * 6, Math.PI, TAU); g.stroke(); }); for (const x of [-31, 31]) at(g, x, 21, .36, 0, g => fill(g, CLOUD, c)); }],
  ]],
  ['Ánh sáng', [
    ['khungsang', 'Khung sáng', '#ffd9f0', (g, c, k) => { for (const [w, a] of [[16, .14], [10, .25], [6, .5]]) { g.strokeStyle = rgba(c, a); g.lineWidth = w; g.beginPath(); rr(g, -40, -56, 80, 112, 10); g.stroke(); } g.strokeStyle = mix(c, WHITE, .8); g.lineWidth = 2; g.beginPath(); rr(g, -40, -56, 80, 112, 10); g.stroke(); }, 100, 132, .3],
    ['vongsang', 'Vòng sáng', '#ffe9a8', (g, c) => { for (const [w, a] of [[18, .14], [11, .28], [6, .5]]) { g.strokeStyle = rgba(c, a); g.lineWidth = w; g.beginPath(); g.arc(0, 0, 39, 0, TAU); g.stroke(); } g.strokeStyle = mix(c, WHITE, .8); g.lineWidth = 2.500; g.beginPath(); g.arc(0, 0, 39, 0, TAU); g.stroke(); }, 100, 100, .25],
    ['loe', 'Loé sáng', '#fff1c9', (g, c) => { glow(g, 50, c); ring(g, 4, g => fill(g, 'M-2.500 0L0-50L2.500 0Z', WHITE)); dot(g, 0, 0, 5, WHITE); }, 100, 100, .18],
    ['bokeh', 'Đốm sáng', '#ffd9a0', (g, c) => { for (const [x, y, r, a] of [[-24, 20, 20, .4], [18, 26, 13, .55], [26, -20, 21, .32], [-18, -26, 14, .5], [2, 0, 9, .65]]) { dot(g, x, y, r, rgba(c, a)); g.strokeStyle = rgba(c, a); g.lineWidth = 1.500; g.stroke(); } }, 100, 100, .28],
  ]],
  ['Khung thoại', [
    ['thoai', 'Thoại tròn', WHITE, (g, c) => fill(g, 'M0-36C34-36 58-22 58 0C58 21 34 34 4 34C-4 34-12 33-19 31L-42 46L-37 24C-50 18-58 10-58 0C-58-22-34-36 0-36Z', c), 124, 96, .2],
    ['thoaivuong', 'Thoại vuông', WHITE, (g, c) => fill(g, 'M-46-36H46Q58-36 58-24V16Q58 28 46 28H-14L-34 46L-32 28H-46Q-58 28-58 16V-24Q-58-36-46-36Z', c), 124, 96, .2],
    ['thoaivien', 'Thoại viền', WHITE, (g, c) => line(g, 'M0-36C34-36 56-22 56 0C56 21 34 34 4 34C-4 34-12 33-19 31L-40 44L-36 24C-49 18-56 10-56 0C-56-22-34-36 0-36Z', c, 4), 124, 96, .2],
    ['nghi', 'Suy nghĩ', WHITE, (g, c) => { at(g, 4, -8, 1.180, 0, g => fill(g, CLOUD, c)); dot(g, -28, 32, 7, c); dot(g, -42, 43, 4, c); }, 124, 100, .2],
    ['no2', 'Bùng nổ', GOLD, (g, c) => { g.save(); g.scale(1.200, .9); fill(g, starP(12, 50, 36), c); g.restore(); }, 124, 94, .2],
  ]],
  ['Mũi tên', [
    ['ten', 'Mũi tên', WHITE, (g, c) => line(g, 'M-42 0H40M20-20L41 0L20 20', c, 8), 100, 60],
    ['tencong', 'Mũi tên cong', WHITE, (g, c) => line(g, 'M-42 28C-34-22 8-36 38 2M14 2L39 5L42-22', c, 6)],
    ['tenlo', 'Mũi tên xoắn', WHITE, (g, c) => line(g, 'M-44 26C-20 34 14 16 6-8C0-26-22-16-14 2C-6 20 26 14 40-14M22-14L41-17L45 4', c, 5)],
    ['khoanh', 'Khoanh tròn', '#ff3b68', (g, c) => line(g, 'M10-28C-30-36-58-16-52 6C-46 28-6 34 26 26C56 18 60-8 40-20C22-31-12-32-34-22', c, 4), 124, 76, .18],
    ['gach', 'Gạch chân', GOLD, (g, c) => line(g, 'M-54 2C-20-6 20-8 54-6C20-2-10 2-32 10C-6 6 18 6 36 8', c, 5), 124, 32, .18],
  ]],
  ['Khác', [
    ['vuong', 'Vương miện', GOLD, (g, c) => { fill(g, 'M-42-22L-22 0L0-34L22 0L42-22L34 28H-34Z', c); g.fillStyle = dark(c); g.beginPath(); rr(g, -34, 20, 68, 8, 3); g.fill(); for (const [x, y] of [[-42, -25], [0, -37], [42, -25]]) dot(g, x, y, 5.500, light(c)); }],
    ['nhac', 'Nốt nhạc', WHITE, (g, c) => { line(g, 'M-18 28V-30L28-40V18', c, 6); line(g, 'M-18-18L28-28', c, 8); for (const [x, y] of [[-28, 30], [18, 20]]) at(g, x, y, 1, -.35, g => { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 13, 9, 0, 0, TAU); g.fill(); }); }],
    ['set', 'Tia chớp', GOLD, (g, c) => { const d = 'M10-46L-28 6H-4L-12 46L28-10H4Z'; fill(g, d, c); line(g, d, c, 5); }],
    ['mahong', 'Má hồng', '#ff7f9f', (g, c) => mir(g, g => { g.save(); g.translate(-38, 0); g.scale(1, .7); glow(g, 24, c, .95); g.restore(); line(g, 'M-46 6L-42-6M-37 6L-33-6', dark(c), 2); }), 124, 40, .13],
  ]],
];
const STICK = new Map(GROUPS.flatMap(g => g[1]).map(s => [s[0], s])), isDate = it => it.t === 'sticker' && /^ngay/.test(it.k);
/* nửa bề rộng, cao của khung bao, theo cạnh dài của ảnh */
function half(it) {
  if (it.t === 'text') { const l = layout(it), k = it.s / EM; return [(l.w / 2 + PADX) * k, (l.h / 2 + PADY) * k]; }
  const s = STICK.get(it.k); if (!s) return [0, 0]; if (isDate(it)) return [it.s, it.s * 92 / dateW(it)];
  const w = s[4] || 100, h = s[5] || 100, k = it.s / Math.max(w, h); return [w * k, h * k];
}

/* ---------- Nét vẽ và nét che ---------- */
function trace(g, p, w, h) {
  const n = p.length; g.beginPath(); g.moveTo(p[0] * w, p[1] * h); if (n < 4) { g.lineTo(p[0] * w + .01, p[1] * h); return; }
  for (let i = 2; i < n - 2; i += 2) g.quadraticCurveTo(p[i] * w, p[i + 1] * h, (p[i] + p[i + 2]) / 2 * w, (p[i + 1] + p[i + 3]) / 2 * h);
  g.lineTo(p[n - 2] * w, p[n - 1] * h);
}
function drawPen(g, it, w, h, L) {
  const W = it.w * L; g.lineWidth = W; g.strokeStyle = it.c; trace(g, it.p, w, h);
  if (it.k === 'marker') { g.globalAlpha = .45; g.stroke(); }
  else if (it.k === 'dash') { g.setLineDash([W * 1.600, W * 2.200]); g.lineDashOffset = (it.o || 0) * L; g.stroke(); }
  else if (it.k === 'neon' && W * 2.500 > 240) { const q = 94 / W, t = mk(w * q, h * q), x = t.getContext('2d'); x.lineCap = x.lineJoin = 'round'; drawPen(x, it, w * q, h * q, L * q); g.drawImage(t, 0, 0, w, h); t.width = 0; g.stroke(); g.lineWidth = W * .5; g.strokeStyle = mix(it.c, WHITE, .85); g.stroke(); }
  else if (it.k === 'neon') { g.shadowColor = it.c; g.shadowBlur = W * 2.500; g.stroke(); g.shadowBlur = W; g.stroke(); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.lineWidth = W * .5; g.strokeStyle = mix(it.c, WHITE, .85); g.stroke(); }
  else g.stroke();
}
/* lưới ô bám theo gốc ảnh và tỉ lệ với cạnh dài, nên ảnh xuất che đúng như lúc xem */
function drawHide(g, it, w, h, L) {
  const soft = it.k === 'blur', b = Math.max(it.b, .004) * L, q = soft ? b / 3 : b, R = it.w * L / 2, pad = soft ? b * 3 : 0;
  let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9; for (let i = 0; i < it.p.length; i += 2) { const x = it.p[i] * w, y = it.p[i + 1] * h; X0 = Math.min(X0, x); X1 = Math.max(X1, x); Y0 = Math.min(Y0, y); Y1 = Math.max(Y1, y); }
  X0 = Math.max(0, Math.floor(X0 - R - 1)); Y0 = Math.max(0, Math.floor(Y0 - R - 1)); X1 = Math.min(w, Math.ceil(X1 + R + 1)); Y1 = Math.min(h, Math.ceil(Y1 + R + 1)); if (X1 <= X0 || Y1 <= Y0) return;
  const gx = Math.floor((X0 - pad) / q), gy = Math.floor((Y0 - pad) / q), nx = Math.ceil((X1 + pad) / q) - gx, ny = Math.ceil((Y1 + pad) / q) - gy, m = soft ? 2 : 4;
  const one = mk(nx * m, ny * m), o = one.getContext('2d', { willReadFrequently: true }), sx = Math.max(0, gx * q), sy = Math.max(0, gy * q), sw = Math.min(w, (gx + nx) * q) - sx, sh = Math.min(h, (gy + ny) * q) - sy, z = m / q;
  o.imageSmoothingQuality = 'high'; o.drawImage(g.canvas, sx, sy, sw, sh, sx * z - gx * m, sy * z - gy * m, sw * z, sh * z);
  const D = o.getImageData(0, 0, nx * m, ny * m).data; let A = new Float32Array(nx * ny * 4);
  for (let y = 0; y < ny * m; y++) for (let x = 0; x < nx * m; x++) { const i = (y * nx * m + x) * 4, j = ((y / m | 0) * nx + (x / m | 0)) * 4, a = D[i + 3]; A[j] += D[i] * a; A[j + 1] += D[i + 1] * a; A[j + 2] += D[i + 2] * a; A[j + 3] += a; }
  if (soft) for (let k = 0; k < 2; k++) { A = box(A, nx, ny, 1, nx, 3); A = box(A, ny, nx, nx, 1, 3); }
  const small = mk(nx, ny), s = small.getContext('2d'), I = s.createImageData(nx, ny); for (let i = 0; i < A.length; i += 4) { const a = A[i + 3]; if (a > 0) { for (let c = 0; c < 3; c++) I.data[i + c] = A[i + c] / a; I.data[i + 3] = 255; } } s.putImageData(I, 0, 0);
  const T = 1024, tw = Math.min(T, X1 - X0), th = Math.min(T, Y1 - Y0), tile = mk(tw, th), t = tile.getContext('2d'); t.lineCap = t.lineJoin = 'round'; t.lineWidth = 2 * R; t.imageSmoothingEnabled = soft; t.imageSmoothingQuality = 'high'; // từng mảnh nhỏ để ảnh lớn không tốn bộ nhớ
  for (let y = Y0; y < Y1; y += T) for (let x = X0; x < X1; x += T) {
    t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, tw, th); t.translate(-x, -y); trace(t, it.p, w, h); t.stroke();
    t.globalCompositeOperation = 'source-in'; t.drawImage(small, gx * q, gy * q, nx * q, ny * q); const cw = Math.min(tw, X1 - x), ch = Math.min(th, Y1 - y); g.drawImage(tile, 0, 0, cw, ch, x, y, cw, ch);
  }
  one.width = small.width = tile.width = 0;
}
/* trung bình trượt dọc theo một chiều, n điểm mỗi hàng, r điểm mỗi bên */
function box(A, n, rows, dx, dy, r) {
  const B = new Float32Array(A.length), at = i => clamp(i, 0, n - 1);
  for (let y = 0; y < rows; y++) for (let c = 0; c < 4; c++) { const o = y * dy * 4 + c, s = dx * 4; let v = 0; for (let i = -r; i <= r; i++) v += A[o + at(i) * s]; for (let i = 0; i < n; i++) { B[o + i * s] = Math.max(0, v); v += A[o + at(i + r + 1) * s] - A[o + at(i - r) * s]; } }
  return B;
}

/* ---------- Khung ảnh: z là độ dày 0..1 ---------- */
const hole = (g, w, h, c, f) => { g.fillStyle = c; g.beginPath(); g.rect(0, 0, w, h); f(); g.fill('evenodd'); };
const FRAMES = [
  ['trang', 'Viền đều', WHITE, (g, w, h, L, c, z) => { const t = L * (.008 + .08 * z); hole(g, w, h, c, () => g.rect(t, t, w - 2 * t, h - 2 * t)); }],
  ['polaroid', 'Polaroid', '#fdfbf6', (g, w, h, L, c, z) => { const t = L * (.012 + .055 * z), b = t * 3.600; hole(g, w, h, c, () => g.rect(t, t, w - 2 * t, h - t - b)); g.strokeStyle = '#0000001f'; g.lineWidth = L * .0015; g.strokeRect(t, t, w - 2 * t, h - t - b); }],
  ['phim', 'Cuộn phim', '#0b0b0c', (g, w, h, L, c, z) => {
    const S = Math.min(w, h), t = S * (.05 + .11 * z), up = h > w, l = up ? h : w, n = Math.max(6, Math.round(l / (t * .72))), q = l / n; g.fillStyle = c; if (up) { g.fillRect(0, 0, t, h); g.fillRect(w - t, 0, t, h); } else { g.fillRect(0, 0, w, t); g.fillRect(0, h - t, w, t); }
    g.fillStyle = lum(c) > .5 ? '#1c1c1f' : '#f4f1e8'; g.beginPath(); for (let i = 0; i < n; i++) for (const e of [t * .27, (up ? w : h) - t * .73]) { const a = (i + .5) * q - q * .26; if (up) rr(g, e, a, t * .46, q * .52, t * .08); else rr(g, a, e, q * .52, t * .46, t * .08); } g.fill(); }],
  ['bo', 'Bo góc', WHITE, (g, w, h, L, c, z) => { const t = L * (.004 + .05 * z); hole(g, w, h, c, () => rr(g, t, t, w - 2 * t, h - 2 * t, L * (.03 + .06 * z))); }],
  ['manh', 'Nét mảnh', WHITE, (g, w, h, L, c, z) => { const t = L * (.02 + .03 * z); g.strokeStyle = c; g.lineWidth = L * (.0015 + .006 * z); g.strokeRect(t, t, w - 2 * t, h - 2 * t); }],
  ['doi', 'Nét đôi', WHITE, (g, w, h, L, c, z) => { const t = L * (.016 + .02 * z), u = t + L * (.01 + .014 * z); g.strokeStyle = c; g.lineWidth = L * (.002 + .01 * z); g.strokeRect(t, t, w - 2 * t, h - 2 * t); g.lineWidth = L * .0018; g.strokeRect(u, u, w - 2 * u, h - 2 * u); }],
  ['goc', 'Góc ngắm', WHITE, (g, w, h, L, c, z) => { const t = L * .035, e = Math.min(w, h) * .13; g.strokeStyle = c; g.lineWidth = L * (.002 + .009 * z); g.lineCap = 'butt'; g.lineJoin = 'miter'; g.beginPath(); for (const [x, y, a, b] of [[t, t, 1, 1], [w - t, t, -1, 1], [t, h - t, 1, -1], [w - t, h - t, -1, -1]]) { g.moveTo(x + a * e, y); g.lineTo(x, y); g.lineTo(x, y + b * e); } g.stroke(); }],
  ['phimanh', 'Điện ảnh', '#000000', (g, w, h, L, c, z) => { const t = h * (.04 + .16 * z); g.fillStyle = c; g.fillRect(0, 0, w, t); g.fillRect(0, h - t, w, t); }],
  ['song', 'Viền sóng', WHITE, (g, w, h, L, c, z) => {
    const r = L * (.012 + .03 * z), nx = Math.max(3, Math.round(w / r / 1.900)), ny = Math.max(3, Math.round(h / r / 1.900)), t = r * .7; hole(g, w, h, c, () => g.rect(t, t, w - 2 * t, h - 2 * t));
    g.beginPath(); const d = (x, y) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }; for (let i = 0; i <= nx; i++) { d(i * w / nx, t); d(i * w / nx, h - t); } for (let i = 0; i <= ny; i++) { d(t, i * h / ny); d(w - t, i * h / ny); } g.fill(); }],
  ['bauduc', 'Bầu dục', WHITE, (g, w, h, L, c, z) => { const t = L * (.004 + .06 * z); hole(g, w, h, c, () => { g.moveTo(w - t, h / 2); g.ellipse(w / 2, h / 2, w / 2 - t, h / 2 - t, 0, 0, TAU); }); }],
];
const FRAME = new Map(FRAMES.map(f => [f[0], f]));

function draw(ctx, w, h, items) {
  const L = Math.max(w, h);
  for (const it of items || []) {
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    try {
      if (it.t === 'pen') { if (it.p.length) drawPen(ctx, it, w, h, L); } else if (it.t === 'hide') { if (it.p.length) drawHide(ctx, it, w, h, L); }
      else if (it.t === 'frame') { const f = FRAME.get(it.k); if (f) f[3](ctx, w, h, L, it.c, it.w); }
      else {
        const s = STICK.get(it.k), k = it.t === 'text' ? it.s * L / EM : isDate(it) ? it.s * L * 2 / dateW(it) : s ? it.s * L * 2 / Math.max(s[4] || 100, s[5] || 100) : 0; if (!(k > 0)) continue;
        ctx.translate(it.x * w, it.y * h); ctx.rotate(it.r || 0); ctx.scale(it.m ? -k : k, k); if (it.t === 'text') drawText(ctx, it, k); else if (isDate(it)) s[3](ctx, it, k); else s[3](ctx, it.c, k);
      }
    } finally { ctx.restore(); }
  }
}

/* ---------- Màn chỉnh ---------- */
const I = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', undo: '<path d="M8.500 5L4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-3"/>', redo: '<path d="M15.500 5L20 9.500 15.500 14M19.500 9.500H10a5.500 5.500 0 0 0 0 11h3"/>',
  up: '<path d="M12 4l8 4.500-8 4.500-8-4.500zM18 13l2 1.200-8 4.800-8-4.800L6 13"/><path d="M12 11V6.500M10 8l2-2 2 2"/>', down: '<path d="M12 20l8-4.500-8-4.500-8 4.500zM18 11l2-1.200L12 5 4 9.800 6 11"/><path d="M12 13v4.500M10 16l2 2 2-2"/>',
  flip: '<path d="M12 3.500v17M9 7L3.500 17.500H9zM15 7l5.500 10.500H15z"/>', copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 5.500v-1h-11v11h1"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', turn: '<path d="M18.500 12a6.500 6.500 0 1 1-2-4.700M17 3.500v4h-4"/>',
  add: '<path d="M12 5v14M5 12h14"/>', l: '<path d="M4 6h16M4 12h10M4 18h13"/>', c: '<path d="M4 6h16M7 12h10M5.500 18h13"/>', r: '<path d="M4 6h16M10 12h10M7 18h13"/>',
  but: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', marker: '<path d="M8 13l7-9 5 4-7 9zM8 13l5 4-2 2.500H5z"/>', dash: '<path d="M3 17l3-2M9 13l3-2M15 9l3-2"/>', neon: '<path d="M4 16c4-10 6 4 9-3s4-4 7-6"/><path d="M12 3v1M5 6l.7.7M19 17l.7.7M12 20v1"/>', tay: '<path d="M9 19l-5-5 9-9 6 6-8 8zM8.500 9.500l6 6M9 19h11"/>',
  mosaic: '<path d="M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16"/>', blur: '<path d="M12 4c4 5 6 7.500 6 10.500a6 6 0 0 1-12 0C6 11.500 8 9 12 4z"/><path d="M9 14.500a3 3 0 0 0 3 3"/>',
};
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const COLORS = [['#ffffff', 'Trắng'], ['#000000', 'Đen'], ['#ff3b68', 'Đỏ hồng'], ['#ff9ecb', 'Hồng phấn'], ['#ff8a3c', 'Cam'], ['#ffd23f', 'Vàng'], ['#3ddc84', 'Xanh lá'], ['#35c2ff', 'Xanh trời'], ['#3c5bff', 'Xanh dương'], ['#a259ff', 'Tím'], ['#8b5e3c', 'Nâu'], ['#9a9aa2', 'Xám']];
const TABS = [['text', 'Chữ'], ['sticker', 'Nhãn dán'], ['pen', 'Bút vẽ'], ['hide', 'Che mờ'], ['frame', 'Khung']];
const PROPS = [['style', 'Kiểu mẫu'], ['font', 'Phông'], ['c', 'Màu'], ['o', 'Viền'], ['h', 'Bóng'], ['b', 'Nền'], ['a', 'Căn chỉnh']];
const PLAIN = { f: 'don', c: WHITE, o: '', ow: .35, h: '', hw: .5, g: 0, b: '', ba: 1, ls: 0 };
const STYLES = [
  ['Viền đen', { f: 'dam', o: '#000000' }], ['Hồng ngọt', { f: 'tron', c: '#ff3b68', o: WHITE, ow: .6 }], ['Đèn neon', { f: 'tron', h: '#ff2fb9', g: 1, hw: .7 }], ['Nhãn đen', { f: 'don', b: '#000000', ba: .7 }],
  ['Giấy nhớ', { f: 'vui', c: '#3a2a00', b: GOLD }], ['Viết tay', { f: 'tay', h: '#000000', hw: .6 }], ['Phim cũ', { f: 'may', c: '#ffb057', h: '#ff5a00', g: 1, hw: .25, ls: .06 }], ['Tạp chí', { f: 'nghieng', ls: .14, h: '#000000', hw: .3 }],
];
/* thanh kéo: thuộc tính, tên, đầu, cuối */
const SL = { s: ['Cỡ chữ', .02, .3], ow: ['Độ dày', 0, 1], hw: ['Độ mạnh', 0, 1], ba: ['Độ đậm', .1, 1], ls: ['Giãn chữ', -.05, .6], pw: ['Cỡ nét', .002, .06], ew: ['Cỡ tẩy', .01, .16], hbw: ['Cỡ bút', .02, .3], hb: ['Cỡ ô', .006, .06], w: ['Độ dày', 0, 1] };
const rank = it => it.t === 'hide' ? 0 : it.t === 'frame' ? 1 : 2; // che mờ nằm dưới, rồi khung, rồi chữ, nhãn, nét vẽ
const PREF = { pen: { k: 'but', c: '#ff3b68', pw: .012, ew: .05 }, hide: { k: 'mosaic', hbw: .1, hb: .022, ew: .08 }, prop: 'style', cat: 0, frameC: {} }; // nhớ lựa chọn giữa các lần mở
const r5 = v => Math.round(v * 1e5) / 1e5, today = k => { const d = new Date(), z = n => String(n).padStart(2, '0'); return k === 'ngay' ? `'${z(d.getFullYear() % 100)} ${z(d.getMonth() + 1)} ${z(d.getDate())}` : k === 'ngaycham' ? `${z(d.getDate())}/${z(d.getMonth() + 1)}/${z(d.getFullYear() % 100)}` : `${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()}`; };

/* ngày chỉ nhận số và vài dấu; phông của ngaycham mới có dấu / */
const dateText = (v, k) => v.replace(/[^\d .:'\-/]/g, '').replace(/\//g, k === 'ngaycham' ? '/' : '.').trim().slice(0, 20);
let isOpen = false, live = null; // live: trạng thái màn đang mở, cho bản đang làm dở
function open({ view, items: given, tool, changed } = {}) {
  if (isOpen || !view || !view.width || !view.height) return Promise.resolve(null);
  isOpen = true;
  return new Promise(resolve => {
  const back = document.activeElement, off = new AbortController(), on = (t, ev, f, o) => t.addEventListener(ev, f, { signal: off.signal, ...o });
  const zoom0 = Math.min(1, 1440 / Math.max(view.width, view.height)), W = Math.max(1, Math.round(view.width * zoom0)), H = Math.max(1, Math.round(view.height * zoom0)), L = Math.max(W, H), ax = W / L, ay = H / L;
  let uid = 1, items = JSON.parse(JSON.stringify(given || [])).map(i => ({ ...i, id: uid++ })), hist = [items], hpos = 0, sel = 0, tab = TABS.some(t => t[0] === tool) ? tool : 'text';
  let sw = 0, sh = 0, fit = 1, V = { k: 1, x: 0, y: 0 }, raf = 0, active = 0, snap = [0, 0], editing = null, toastT = 0, leave = 0, busy = false, key = '';
  const pen = PREF.pen, hid = PREF.hide, get = id => items.find(i => i.id === id), cur = () => sel ? get(sel) : null, frameIt = () => items.find(i => i.t === 'frame'), brushing = () => tab === 'pen' || tab === 'hide', tool1 = () => tab === 'pen' ? pen : hid;

  /* ---------- Giao diện ---------- */
  const root = document.createElement('div'); root.className = 'ly'; for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', 'Trang trí ảnh']]) root.setAttribute(k, v);
  const ico = (a, t, d, c = 'ly-ico') => `<button type="button" class="${c}" data-a="${a}" aria-label="${t}" title="${t}">${svg(d)}</button>`;
  root.innerHTML = `
    <div class="ly-main">
      <div class="ly-top">${ico('undo', 'Hoàn tác', I.undo)}${ico('redo', 'Làm lại', I.redo)}<span></span><div class="ly-lay" hidden>${ico('flip', 'Lật ngang', I.flip)}${ico('down', 'Đưa xuống dưới', I.down)}${ico('up', 'Đưa lên trên', I.up)}</div></div>
      <div class="ly-stage" tabindex="0" role="application" aria-label="Ảnh đang trang trí" aria-describedby="lyHelp"><canvas aria-hidden="true"></canvas><i class="ly-ring" hidden></i>
        ${ico('del', 'Xoá', I.x, 'ly-h')}${ico('edit', 'Sửa chữ', I.edit, 'ly-h')}${ico('dup', 'Nhân đôi', I.copy, 'ly-h')}${ico('turn', 'Kéo để xoay và đổi cỡ', I.turn, 'ly-h')}</div>
      <p id="lyHelp" hidden>Page Up, Page Down chọn lớp; mũi tên dời; cộng, trừ đổi cỡ; ngoặc vuông xoay; Enter sửa chữ; Delete xoá.</p>
    </div>
    <div class="ly-panel"><div class="ly-rows"><div class="ly-r1" data-fade></div><div class="ly-r2" data-fade></div><div class="ly-r3" data-fade></div></div>
      <div class="ly-foot">${ico('close', 'Huỷ trang trí', I.x)}<div class="subs" role="tablist" aria-label="Loại trang trí">${TABS.map(([k, t]) => `<button type="button" role="tab" data-a="tab" data-v="${k}">${t}</button>`).join('')}</div>${ico('ok', 'Áp dụng', I.ok)}</div></div>
    <div class="ly-edit" hidden><textarea rows="1" aria-label="Nội dung chữ" placeholder="Nhập chữ" maxlength="400" autocomplete="off" autocapitalize="sentences" spellcheck="false"></textarea><button type="button" class="primary" data-a="done">Xong</button></div>
    <div class="ly-toast" role="status" hidden></div>`;
  const $ = s => root.querySelector(s), stage = $('.ly-stage'), canvas = $('canvas'), ctx = canvas.getContext('2d'), brush = $('.ly-ring'), area = $('textarea'), edit = $('.ly-edit'), rows = [1, 2, 3].map(i => $('.ly-r' + i)), hs = Object.fromEntries(['del', 'edit', 'dup', 'turn'].map(a => [a, $(`.ly-h[data-a=${a}]`)]));
  const peers = [...document.body.children].filter(e => !e.inert); peers.forEach(e => { e.inert = true; }); document.body.append(root);
  const toast = t => { const b = $('.ly-toast'); b.textContent = t; b.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { b.hidden = true; }, 3500); };

  /* ---------- Vẽ ---------- */
  const base = mk(W, H); { const g = base.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(view, 0, 0, W, H); }
  const pre = mk(W, H), comp = mk(W, H), pg = pre.getContext('2d'), cg = comp.getContext('2d'); let done = null;
  /* giữ sẵn phần nằm dưới lớp đang sửa, mỗi khung hình chỉ vẽ lại từ lớp đó trở lên */
  function compose() {
    let n = active ? items.findIndex(i => i.id === active) : -1; if (n < 0) n = items.length;
    if (!done || done.length > n || done.some((d, i) => d !== items[i])) { pg.globalCompositeOperation = 'copy'; pg.drawImage(base, 0, 0); pg.globalCompositeOperation = 'source-over'; done = []; }
    if (done.length < n) { draw(pg, W, H, items.slice(done.length, n)); done = items.slice(0, n); }
    if (n === items.length) return pre;
    cg.globalCompositeOperation = 'copy'; cg.drawImage(pre, 0, 0); cg.globalCompositeOperation = 'source-over';
    const it = items[n], wet = it.t === 'hide' && G && G.m === 'paint'; if (wet) smear(it); draw(cg, W, H, items.slice(n + (wet ? 1 : 0))); return comp;
  }
  /* đang tô che mờ: che sẵn cả ảnh một lần rồi chỉ lộ ra theo nét, khỏi tính lại ở mỗi khung hình */
  let veil = null, film = null, veilOf = null;
  function smear(it) {
    if (!veil) { veil = mk(W, H); film = mk(W, H); } const f = film.getContext('2d');
    if (veilOf !== it.id) { const g = veil.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(pre, 0, 0); g.globalCompositeOperation = 'source-over'; draw(g, W, H, [{ ...it, w: 4, p: [.5, .5] }]); veilOf = it.id; }
    f.globalCompositeOperation = 'copy'; f.lineCap = f.lineJoin = 'round'; f.lineWidth = it.w * L; trace(f, it.p, W, H); f.stroke(); f.globalCompositeOperation = 'source-in'; f.drawImage(veil, 0, 0); cg.drawImage(film, 0, 0);
  }
  const scr = (x, y) => [V.x + x * W * fit * V.k, V.y + y * H * fit * V.k], ph = p => [(p[0] - V.x) / (W * fit * V.k), (p[1] - V.y) / (H * fit * V.k)], unit = () => L * fit * V.k; // unit: cạnh dài ảnh bằng bao nhiêu px màn hình
  const render = () => { if (!raf) raf = requestAnimationFrame(paint); };
  function paint() {
    raf = 0; if (!sw || !sh) return; const d = canvas.width / sw, src = compose(), it = cur();
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, sw, sh); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, V.x, V.y, W * fit * V.k, H * fit * V.k);
    const show = it && !brushing() && !editing; for (const k in hs) hs[k].hidden = !show || (k === 'edit' && it.t !== 'text' && !isDate(it));
    if (!show) return;
    ctx.strokeStyle = '#ff3b68'; ctx.lineWidth = 1; const [cx, cy] = scr(it.x, it.y); ctx.beginPath(); if (snap[0]) { ctx.moveTo(cx, 0); ctx.lineTo(cx, sh); } if (snap[1]) { ctx.moveTo(0, cy); ctx.lineTo(sw, cy); } ctx.stroke();
    const [a, b] = half(it).map(v => v * unit()), hw = Math.max(a, 26) + 4, hh = Math.max(b, 26) + 4, C = Math.cos(it.r || 0), S = Math.sin(it.r || 0), q = (x, y) => [cx + x * C - y * S, cy + x * S + y * C], K = [q(-hw, -hh), q(hw, -hh), q(hw, hh), q(-hw, hh)];
    const box = () => { ctx.beginPath(); K.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath(); ctx.stroke(); }; ctx.strokeStyle = '#0006'; ctx.lineWidth = 3; box(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.500; box();
    ['del', 'edit', 'turn', 'dup'].forEach((k, i) => { hs[k].style.transform = `translate(${clamp(K[i][0], 16, sw - 16) - 22}px,${clamp(K[i][1], 16, sh - 16) - 22}px)`; });
  }
  function refit() { const m = 10; fit = Math.min((sw - 2 * m) / W, (sh - 2 * m) / H); if (fit <= 0) fit = .01; bound(); }
  function bound() { V.k = clamp(V.k, 1, 6); if (V.k < 1.020) V.k = 1; const w = W * fit * V.k, h = H * fit * V.k, m = 10, c = (v, s, z) => z <= s - 2 * m ? (s - z) / 2 : clamp(v, s - m - z, m); V.x = c(V.x, sw, w); V.y = c(V.y, sh, h); }

  /* ---------- Thay đổi, hoàn tác ---------- */
  const change = (id, o) => { items = items.map(i => i.id === id ? { ...i, ...o } : i); render(); };
  function commit() { active = 0; snap = [0, 0]; if (items !== hist[hpos]) { hist = hist.slice(0, hpos + 1); hist.push(items); if (hist.length > 80) hist.splice(1, 1); hpos = hist.length - 1; if (changed) changed(); } leave = 0; ui(); render(); }
  function step(d) { if (hpos + d < 0 || hpos + d >= hist.length) return; if (items !== hist[hpos]) commit(); hpos += d; items = hist[hpos]; if (sel && !cur()) sel = 0; leave = 0; if (changed) changed(); ui(); render(); }
  /* thêm vào đúng tầng */
  const insert = it => { let n = items.length; while (n && rank(items[n - 1]) > rank(it)) n--; items = [...items.slice(0, n), it, ...items.slice(n)]; return it; };
  function select(id) { sel = id; const it = cur(); if (it && it.t !== tab) tab = it.t; ui(); render(); }
  function remove(id) { items = items.filter(i => i.id !== id); if (sel === id) sel = 0; commit(); }
  function twin() { const it = cur(); if (!it) return; const c = insert({ ...it, id: uid++, x: clamp(it.x + (it.x > .85 ? -.05 : .05), 0, 1), y: clamp(it.y + (it.y > .85 ? -.05 : .05), 0, 1) }); sel = c.id; commit(); }
  /* đổi thứ tự lớp; cả dải nét bút liền nhau tính là một bậc */
  function neighbour(d) { const i = items.findIndex(q => q.id === sel); if (i < 0) return -1; let j = i + d; if (!items[j] || rank(items[j]) !== 2) return -1; while (items[j].t === 'pen' && items[j + d] && items[j + d].t === 'pen') j += d; return j; }
  function order(d) { const j = neighbour(d); if (j < 0) return; const it = cur(), i = items.indexOf(it), a = items.slice(); a.splice(i, 1); a.splice(j, 0, it); items = a; commit(); }
  const limit = (it, s) => clamp(s, it.t === 'text' ? .012 : .02, it.t === 'text' ? 1 : 1.200);
  function addSticker(k) {
    const s = STICK.get(k), at = visible(), n = items.filter(i => i.t === 'sticker').length % 5, m = [0, 1, -1, 2, -2][n], v = isDate({ t: 'sticker', k }) ? { v: today(k) } : {};
    let o = { x: clamp(at[0] + m * .05, 0, 1), y: clamp(at[1] + Math.abs(m) * .03, 0, 1) }; if (v.v) o = corner(s);
    const dates = v.v ? items.filter(isDate) : [], old = v.v && (cur() && isDate(cur()) ? cur() : dates.length === 1 && dates[0]);
    if (old) return redate(old, s, o, v.v);
    const it = insert({ t: 'sticker', id: uid++, k, ...o, s: Math.min(s[6] || .11, ax * .48, ay * .8), r: 0, c: s[2], ...v }); sel = it.id; commit();
  }
  const corner = s => ({ x: Math.max(.5, 1 - (s[6] + .03) / ax), y: 1 - .05 / ay }), dateS = s => Math.min(s[6] || .11, ax * .48, ay * .8);
  /* đang có ngày rồi thì chạm kiểu khác là đổi kiểu, giữ chỗ, cỡ, màu và chữ đã sửa; muốn thêm ngày thứ hai thì bấm Nhân đôi */
  function redate(it, s, o, now) {
    const p = STICK.get(it.k), q = corner(p), home = Math.abs(it.x - q.x) < .001 && Math.abs(it.y - q.y) < .001; sel = it.id; if (it.k === s[0]) { ui(); render(); return; }
    change(it.id, { k: s[0], c: it.c === p[2] ? s[2] : it.c, s: r5(limit(it, it.s * dateS(s) / dateS(p))), v: it.v === today(it.k) ? now : dateText(it.v, s[0]), ...(home ? o : {}) }); commit();
  }
  const visible = () => ph([sw / 2, sh / 2]).map(v => clamp(v, .05, .95)); // giữa phần ảnh đang thấy
  function setFrame(k) { const f = frameIt(), F = FRAME.get(k); if (!F) { if (f) { items = items.filter(i => i !== f); commit(); } return; } const o = { k, c: PREF.frameC[k] || F[2] }; if (f) change(f.id, o); else insert({ t: 'frame', id: uid++, w: .35, ...o }); commit(); }

  /* ---------- Bảng nút ---------- */
  const target = () => tab === 'frame' ? frameIt() : tab === 'pen' ? pen : tab === 'hide' ? hid : cur();
  const btn = (a, v, t, c = 'opt', d = '') => `<button type="button" class="${c}" data-a="${a}" data-v="${v}"${/^(add|style|st)$/.test(a) ? '' : ' aria-pressed="false"'}>${d ? svg(d) : ''}${t}</button>`;
  const swatches = (f, none) => (none ? `<button type="button" class="pill" data-a="set" data-f="${f}" data-v="" aria-pressed="false">Không</button>` : '') + COLORS.map(([c, n]) => `<button type="button" class="sw" style="--c:${c}" data-a="set" data-f="${f}" data-v="${c}" aria-label="${n}" title="${n}" aria-pressed="false"></button>`).join('') + `<input type="color" class="pick" data-f="${f}" aria-label="Màu khác" title="Màu khác">`;
  const slider = f => `<label class="ly-bar"><span>${SL[f][0]}</span><input type="range" min="0" max="100" step="1" data-f="${f}"><output></output></label>`;
  const tile = (a, v, t) => `<button type="button" class="ly-tile" data-a="${a}" data-v="${v}" title="${t}" aria-label="${t}"${a === 'frame' ? ' aria-pressed="false"' : ''}><canvas aria-hidden="true"></canvas>${a === 'st' ? '' : `<span>${t}</span>`}</button>`;
  const hint = t => `<p class="ly-hint">${t}</p>`;
  function build() {
    const it = cur(), have = it && it.t === tab, er = brushing() && tool1().k === 'tay';
    const k = [tab, have ? 1 : 0, tab === 'text' && have ? PREF.prop : '', tab === 'sticker' ? PREF.cat : '', tab === 'hide' ? hid.k : er, tab === 'frame' && !!frameIt()].join(); if (k === key) return;
    const f = document.activeElement, keep = root.contains(f) && f.dataset.a ? [f.dataset.a, f.dataset.v, f.dataset.f] : null, was = rows.map(r => r.scrollLeft), same = k.split(',')[0] === key.split(',')[0]; key = k; let h;
    if (tab === 'text') {
      const add = `<button type="button" class="ly-add" data-a="add">${svg(I.add)}Thêm chữ</button>`, styles = STYLES.map((s, i) => tile('style', i, s[0])).join('');
      if (!have) h = [add, styles, hint('Chạm một kiểu để thêm chữ')];
      else { const p = PREF.prop; h = [add + PROPS.map(([v, t]) => btn('prop', v, t)).join(''),
        p === 'style' ? styles : p === 'font' ? Object.entries(FONTS).map(([v, F]) => `<button type="button" class="pill ly-font" data-a="set" data-f="f" data-v="${v}" aria-pressed="false" style='font-family:${font(v).fam};font-weight:${F.w};font-style:${F.it ? 'italic' : 'normal'}'>${F.n}</button>`).join('')
        : p === 'a' ? [['l', 'Căn trái'], ['c', 'Căn giữa'], ['r', 'Căn phải']].map(([v, t]) => `<button type="button" class="opt" data-a="set" data-f="a" data-v="${v}" aria-pressed="false">${svg(I[v])}${t}</button>`).join('')
        : p === 'h' ? btn('shade', '', 'Không', 'pill') + btn('shade', '0', 'Bóng đổ', 'pill') + btn('shade', '1', 'Toả sáng', 'pill') + '<span class="sep"></span>' + swatches('h') : swatches(p, p !== 'c'),
        slider({ o: 'ow', h: 'hw', b: 'ba', a: 'ls' }[p] || 's')]; }
    } else if (tab === 'sticker') h = [GROUPS.map((g, i) => btn('cat', i, g[0])).join(''), GROUPS[PREF.cat][1].map(s => tile('st', s[0], s[1])).join(''), have ? swatches('c') : hint(GROUPS[PREF.cat][0] === 'Dấu ngày' ? 'Thêm ngày hôm nay, chạm vào ngày để sửa' : 'Chạm nhãn để thêm, hai ngón để phóng và xoay')];
    else if (tab === 'pen') h = [[['but', 'Bút'], ['marker', 'Dạ quang'], ['dash', 'Nét đứt'], ['neon', 'Neon'], ['tay', 'Tẩy']].map(([v, t]) => btn('set" data-f="k', v, t, 'opt', I[v])).join(''), er ? hint('Tô lên nét vẽ để tẩy') : swatches('c'), slider(er ? 'ew' : 'pw')];
    else if (tab === 'hide') h = [[['mosaic', 'Ô vuông'], ['blur', 'Làm mờ'], ['tay', 'Tẩy']].map(([v, t]) => btn('set" data-f="k', v, t, 'opt', I[v])).join(''), slider(er ? 'ew' : 'hbw'), er ? hint('Tô lên vùng che để hiện lại ảnh') : slider('hb').replace('Cỡ ô', hid.k === 'blur' ? 'Độ mờ' : 'Cỡ ô')];
    else h = [frameIt() ? swatches('c') : hint('Chọn một khung bên dưới'), tile('frame', '', 'Không khung') + FRAMES.map(f => tile('frame', f[0], f[1])).join(''), frameIt() ? slider('w') : ''];
    rows.forEach((r, i) => { r.innerHTML = h[i]; r.scrollLeft = same ? was[i] : 0; }); root.dataset.tab = tab;
    root.querySelectorAll('.ly-tile').forEach(thumb);
    if (keep) { const n = [...root.querySelectorAll('[data-a]')].find(b => b.dataset.a === keep[0] && b.dataset.v === keep[1] && b.dataset.f === keep[2]) || $('.subs [data-v=' + tab + ']'); n.focus({ preventScroll: true }); }
  }
  function thumb(b) {
    const c = b.firstChild, d = Math.min(3, devicePixelRatio || 1), n = Math.round(52 * d), g = c.getContext('2d'), { a, v } = b.dataset; c.width = c.height = n;
    if (a === 'frame') { const k = Math.min(n / W, n / H) * .92, w = Math.round(W * k), h = Math.round(H * k), t = mk(w, h), q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(base, 0, 0, w, h); if (v) draw(q, w, h, [{ t: 'frame', k: v, c: FRAME.get(v)[2], w: .5 }]); g.drawImage(t, (n - w) / 2, (n - h) / 2); }
    else if (a === 'style') draw(g, n, n, [{ t: 'text', ...PLAIN, ...STYLES[v][1], v: 'Ảnh', a: 'c', x: .5, y: .5, s: .36, r: 0 }]);
    else { const s = STICK.get(v); draw(g, n, n, [{ t: 'sticker', k: v, x: .5, y: .5, s: .43, r: 0, c: s[2], v: today(v) }]); }
  }
  /* cập nhật trạng thái nút mà không dựng lại bảng */
  function ui() {
    build(); const it = target(), sel1 = cur();
    root.querySelectorAll('.subs [data-v]').forEach(b => { const s = b.dataset.v === tab; if (s && b.getAttribute('aria-selected') !== 'true') b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; });
    root.querySelectorAll('.ly-rows [aria-pressed]').forEach(b => { const { a, f, v } = b.dataset; b.setAttribute('aria-pressed', a === 'set' ? !!it && String(it[f] ?? '') === v : a === 'prop' ? v === PREF.prop : a === 'cat' ? +v === PREF.cat : a === 'shade' ? !!it && (it.h ? String(+!!it.g) : '') === v : a === 'frame' && (it ? it.k : '') === v); });
    root.querySelectorAll('.pick').forEach(p => { const v = it && it[p.dataset.f]; if (v && p !== document.activeElement) p.value = v; });
    root.querySelectorAll('.ly-rows input[type=range]').forEach(s => { const [, a, b] = SL[s.dataset.f], v = it ? clamp((it[s.dataset.f] - a) / (b - a), 0, 1) : 0; s.value = Math.round(v * 100); level(s); });
    $('[data-a=undo]').disabled = !hpos; $('[data-a=redo]').disabled = hpos >= hist.length - 1; $('.ly-lay').hidden = !sel1 || brushing(); $('[data-a=flip]').hidden = !sel1 || sel1.t !== 'sticker' || isDate(sel1);
    $('[data-a=up]').disabled = neighbour(1) < 0; $('[data-a=down]').disabled = neighbour(-1) < 0; stage.classList.toggle('brush', brushing()); if (!brushing()) brush.hidden = true;
  }
  const level = s => { s.style.setProperty('--b', `calc(var(--thumb)/2 + (100% - var(--thumb))*${s.value / 100})`); s.nextElementSibling.textContent = s.value; };
  function put(f, v) {
    const it = target(); if (!it) return;
    if (brushing()) it[f] = v; else { if (tab === 'frame' && f === 'c') PREF.frameC[it.k] = v; active = it.id; change(it.id, { [f]: v }); }
  }

  /* ---------- Sửa chữ: ô nhập nằm trên phần màn hình chưa bị bàn phím che ---------- */
  const vv = window.visualViewport;
  function seat() { if (!editing) return; edit.style.top = (vv ? vv.offsetTop : 0) + 'px'; edit.style.height = (vv ? vv.height : innerHeight) + 'px'; area.style.height = 'auto'; area.style.height = Math.min(area.scrollHeight, (vv ? vv.height : innerHeight) - 90) + 'px'; }
  function write(it, fresh) {
    if (editing) return; editing = { it, fresh }; const date = isDate(it), F = font(date ? 'may' : it.f); area.value = it.v || ''; edit.hidden = false; area.setAttribute('aria-label', date ? 'Ngày' : 'Nội dung chữ');
    Object.assign(area.style, { fontFamily: F.fam, fontWeight: F.w, fontStyle: F.it ? 'italic' : 'normal', color: it.c, caretColor: it.c, textAlign: { l: 'left', r: 'right' }[it.a] || 'center', background: it.b || (lum(it.c) < .35 ? '#ffffffe0' : '#0008') });
    for (const e of [$('.ly-main'), $('.ly-panel')]) e.inert = true; area.focus({ preventScroll: true }); if (!date || fresh) area.setSelectionRange(area.value.length, area.value.length); seat(); render();
  }
  const typed = () => area.value.normalize('NFC').replace(/[‘’]/g, "'").replace(/\r/g, '').replace(/^\n+|\s+$/g, '');
  /* chữ dài tự xuống hàng, dài quá thì thu nhỏ cho vừa ảnh */
  function filled(it, v) { const n = { ...it, v }; if (!isDate(it) && v !== it.v) for (;;) { n.v = wrap({ ...n, v }, Math.max(EM, ax * .92 / n.s * EM - 2 * PADX)); if (n.s < .02 || half(n)[1] * 2 < ay * .9) break; n.s = r5(n.s * .88); } return n; }
  function written() {
    if (!editing) return; const { it, fresh } = editing, date = isDate(it); let v = typed(); if (date && v.trim()) { const d = dateText(v, it.k); if (d !== v.replace(/\//g, it.k === 'ngaycham' ? '/' : '.').trim().slice(0, 20)) toast('Dấu ngày chỉ nhận số và dấu . / - :'); v = /\d/.test(d) ? d : it.v; }
    editing = null; area.blur(); edit.hidden = true; for (const e of [$('.ly-main'), $('.ly-panel')]) e.inert = false; if (scrollX || scrollY) scrollTo(0, 0);
    if (!v.trim()) { if (!fresh) remove(it.id); else { ui(); render(); } }
    else {
      const n = filled(it, v);
      if (fresh) { const m = Math.min(.5, half(n)[1] / ay + .01); n.y = r5(clamp(n.y, m, 1 - m)); insert(n); sel = n.id; tab = 'text'; } else if (n.v !== it.v) items = items.map(i => i.id === it.id ? n : i); commit();
    }
    stage.focus({ preventScroll: true });
  }
  /* các lớp như thể vừa bấm Áp dụng, kể cả chữ đang gõ; null là chưa đổi gì */
  live = () => {
    let L = items, at = items; if (editing && !isDate(editing.it) && typed().trim() && typed() !== editing.it.v) { const n = filled(editing.it, typed()); L = editing.fresh ? [...L, n] : L.map(i => i.id === n.id ? n : i); at = {}; }
    return L === hist[0] ? null : { at, items: L.map(({ id, ...i }) => i) };
  };
  const addText = (style, v = '') => { const [x, y] = visible(); write({ t: 'text', id: uid++, v, x, y: V.k > 1 ? y : .72, s: Math.min(.075, ax * .13), r: 0, a: 'c', ...PLAIN, ...(style || STYLES[0][1]) }, true); };
  on(area, 'input', seat); if (vv) { on(vv, 'resize', seat); on(vv, 'scroll', seat); }

  /* ---------- Cử chỉ trên ảnh ---------- */
  const pts = new Map(); let G = null, tap = null, wheelT = 0, ringT = 0, pickT = 0;
  const pos = e => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const pair = () => { const [a, b] = [...pts.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(16, Math.hypot(a[0] - b[0], a[1] - b[1])), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const inBox = (it, p, m) => { const [cx, cy] = scr(it.x, it.y), a = -(it.r || 0), dx = p[0] - cx, dy = p[1] - cy, x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a), h = half(it).map(v => Math.max(m, v * unit())); return Math.abs(x) <= h[0] && Math.abs(y) <= h[1]; };
  const hit = p => { const c = cur(); if (c && inBox(c, p, 24)) { const up = items.slice(items.indexOf(c) + 1).reverse().find(i => (i.t === 'text' || i.t === 'sticker') && inBox(i, p, 10)); const area = i => half(i)[0] * half(i)[1]; return up && area(up) < area(c) ? up : c; } return items.slice().reverse().find(i => (i.t === 'text' || i.t === 'sticker') && inBox(i, p, 22)); };
  const straight = r => { r = ((r + Math.PI) % TAU + TAU) % TAU - Math.PI; const q = Math.round(r / (Math.PI / 2)) * Math.PI / 2; return Math.abs(r - q) < .05 ? q : r; };
  function place(it, x, y, o) { const u = unit(); let sx = 0, sy = 0; if (Math.abs(x - .5) * ax * u < 6) { x = .5; sx = 1; } if (Math.abs(y - .5) * ay * u < 6) { y = .5; sy = 1; } snap = [sx, sy]; active = it.id; change(it.id, { x: r5(clamp(x, 0, 1)), y: r5(clamp(y, 0, 1)), ...o }); }
  const ringAt = (p, show = true) => { if (!brushing()) return; const t = tool1(), w = (t.k === 'tay' ? t.ew : t.pw || t.hbw) * unit(); brush.hidden = !show; brush.style.width = brush.style.height = Math.max(4, w) + 'px'; brush.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-50%,-50%)`; };
  function startStroke(p) {
    const t = tool1(), q = ph(p).map(r5); if (t.k === 'tay') { G = { m: 'erase', p, before: items, t: performance.now() }; erase(p, p); return; }
    const it = insert(tab === 'pen' ? { t: 'pen', id: uid++, k: t.k, c: t.c, w: r5(t.pw / V.k), p: q } : { t: 'hide', id: uid++, k: t.k, w: r5(t.hbw / V.k), b: r5(t.hb), p: q }); // phóng ảnh to thì nét nhỏ lại, đúng cỡ vòng tròn
    G = { m: 'paint', id: it.id, p, before: items.filter(i => i !== it), t: performance.now(), len: 0 }; active = it.id; render();
  }
  /* tẩy phần nét nằm trong vòng tẩy, nét bị cắt thành các đoạn rời */
  function erase(a, b) {
    const R = hidR(), A = ph(a), B = ph(b), S = [A[0] * ax, A[1] * ay], E = [B[0] * ax, B[1] * ay], dx = E[0] - S[0], dy = E[1] - S[1], dd = dx * dx + dy * dy, far = (x, y) => { const t = dd ? clamp(((x - S[0]) * dx + (y - S[1]) * dy) / dd, 0, 1) : 0; return Math.hypot(x - S[0] - t * dx, y - S[1] - t * dy); }; let any = false;
    const out = items.flatMap(it => {
      if (it.t !== tab) return [it]; const r = R + it.w * .3, p = it.p, runs = []; let run = null, len = it.o || 0, cutAny = false;
      const add = (x, y) => { if (far(x * ax, y * ay) < r) { cutAny = true; run = null; return; } if (!run) runs.push(run = { p: [], o: len }); run.p.push(r5(x), r5(y)); };
      add(p[0], p[1]); for (let i = 2; i < p.length; i += 2) { const x0 = p[i - 2], y0 = p[i - 1], ex = p[i] - x0, ey = p[i + 1] - y0, l = Math.hypot(ex * ax, ey * ay), near = far((x0 + ex / 2) * ax, (y0 + ey / 2) * ay) < r + l / 2, n = near ? Math.max(1, Math.ceil(l / Math.max(.002, r / 4))) : 1; for (let j = 1; j <= n; j++) { len += l / n; add(x0 + ex * j / n, y0 + ey * j / n); } }
      if (!cutAny) return [it]; any = true; return runs.filter(q => q.p.length > 2).map(q => ({ ...it, id: uid++, p: q.p, ...(it.k === 'dash' ? { o: r5(q.o) } : {}) }));
    });
    if (any) { items = out; render(); }
  }
  const hidR = () => tool1().ew / 2 / V.k;
  function begin() { // bắt đầu cử chỉ theo số ngón đang chạm
    const it = cur();
    if (pts.size === 2) { const q = pair(); if (it && !brushing()) G = { m: 'pinch', q, it, id: it.id }; else G = { m: 'zoom', q }; tap = null; }
    else if (pts.size === 1) { const p = [...pts.values()][0]; if (it && !brushing() && G && G.m === 'pinch') G = { m: 'drag', p, it, id: it.id, go: true }; else G = { m: 'pan', p }; }
  }
  on(stage, 'pointerdown', e => {
    if (busy || editing || e.button > 0 || pts.size > 1 || (G && G.m === 'turn' && G.pid === e.pointerId)) return;
    // nút ở góc chỉ là nút với ngón đầu tiên; thêm ngón thứ hai ở bất cứ đâu là chụm
    if (G && G.m === 'turn') { pts.set(G.pid, G.p); G = null; } const h = !pts.size && e.target.closest('.ly-h');
    if (h && h !== hs.turn) { if (e.pointerType === 'touch') { const p = pos(e); pts.set(e.pointerId, p); G = { m: 'pan', p }; } return; }
    e.preventDefault(); stage.focus({ preventScroll: true }); try { stage.setPointerCapture(e.pointerId); } catch {} const p = pos(e); tap = null;
    if (h) { const it = cur(), c = scr(it.x, it.y); G = { m: 'turn', pid: e.pointerId, p, it, c, d: Math.max(12, Math.hypot(p[0] - c[0], p[1] - c[1])), a: Math.atan2(p[1] - c[1], p[0] - c[0]) }; return; }
    pts.set(e.pointerId, p);
    if (pts.size === 2) {
      if (G && (G.m === 'paint' || G.m === 'erase')) { if (performance.now() - G.t > 300 && (G.len || 0) > 24) { pts.delete(e.pointerId); return; } items = G.before; active = 0; brush.hidden = true; } // vừa chạm bút đã thêm ngón thứ hai: hiểu là muốn phóng ảnh
      return begin();
    }
    if (brushing()) { startStroke(p); ringAt(p); return; }
    const it = hit(p); if (it) { const was = sel === it.id; if (!was) select(it.id); G = { m: 'drag', p, it, id: it.id, was }; } else G = { m: 'pan', p, empty: true };
  });
  on(stage, 'pointermove', e => {
    const p = pos(e); if (e.pointerType === 'mouse' && brushing() && !e.target.closest('.ly-h')) ringAt(p);
    if (G && G.m === 'turn' && G.pid === e.pointerId) { G.p = p; const it = G.it, d = Math.hypot(p[0] - G.c[0], p[1] - G.c[1]), a = Math.atan2(p[1] - G.c[1], p[0] - G.c[0]); active = it.id; change(it.id, { s: r5(limit(it, it.s * d / G.d)), r: r5(straight((it.r || 0) + a - G.a)) }); return size(); }
    if (!pts.has(e.pointerId) || !G) return; const last = pts.get(e.pointerId); pts.set(e.pointerId, p);
    if (G.m === 'paint') {
      const it = get(G.id), add = []; let q = G.p; for (const c of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const n = pos(c), d = Math.hypot(n[0] - q[0], n[1] - q[1]); if (d < 2) continue; G.len += d; add.push(...ph(n).map(r5)); q = n; }
      G.p = q; if (add.length) change(it.id, { p: it.p.concat(add) }); ringAt(p);
    } else if (G.m === 'erase') { G.len = (G.len || 0) + Math.hypot(p[0] - last[0], p[1] - last[1]); erase(last, p); ringAt(p); }
    else if (G.m === 'drag') { const dx = p[0] - G.p[0], dy = p[1] - G.p[1]; if (!G.go && Math.hypot(dx, dy) < 5) return; G.go = true; place(G.it, G.it.x + dx / (ax * unit()), G.it.y + dy / (ay * unit())); }
    else if (G.m === 'pinch') { const q = pair(), a = G.q, it = G.it; place(it, it.x + (q.x - a.x) / (ax * unit()), it.y + (q.y - a.y) / (ay * unit()), { s: r5(limit(it, it.s * q.d / a.d)), r: r5(straight((it.r || 0) + q.a - a.a)) }); size(); }
    else if (G.m === 'zoom') { const q = pair(), a = G.q; zoomBy(q.d / a.d, a.x, a.y, q.x - a.x, q.y - a.y); G.q = q; }
    else if (G.m === 'pan') { if (Math.hypot(p[0] - G.p[0], p[1] - G.p[1]) > 6) G.go = true; if (G.go && V.k > 1) { V.x += p[0] - last[0]; V.y += p[1] - last[1]; bound(); render(); } }
  });
  const size = () => { const s = $('.ly-r3 input[data-f=s]'), it = cur(); if (s && it) { s.value = clamp((it.s - SL.s[1]) / (SL.s[2] - SL.s[1]), 0, 1) * 100; level(s); } };
  function zoomBy(z, x, y, dx = 0, dy = 0) { const k = clamp(V.k * z, 1, 6); z = k / V.k; V.k = k; V.x = x + dx + (V.x - x) * z; V.y = y + dy + (V.y - y) * z; bound(); render(); }
  const drop = e => {
    if (G && G.m === 'turn' && G.pid === e.pointerId) { G = null; return commit(); }
    if (!pts.delete(e.pointerId)) return;
    if (G && G.m === 'pinch') commit();
    if (pts.size) return begin();
    const g = G; G = null; if (!g) return; if (e.pointerType !== 'mouse') brush.hidden = true;
    if (e.type === 'pointercancel' && (g.m === 'paint' || g.m === 'erase')) { items = g.before; active = 0; return commit(); }
    if (g.m === 'drag' && !g.go) { if (g.was && e.type === 'pointerup') tap = g.id; } else if (g.m === 'pan') { if (g.empty && !g.go && sel) select(0); } else if (g.m !== 'zoom') commit();
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) on(stage, ev, drop);
  on(stage, 'pointerleave', () => { if (!pts.size) brush.hidden = true; });
  on(stage, 'click', e => { const it = tap && get(tap); tap = null; if (it && !e.target.closest('.ly-h') && (it.t === 'text' || isDate(it))) write(it); }); // iPhone chỉ mở bàn phím trong sự kiện click
  on(stage, 'wheel', e => {
    e.preventDefault(); if (busy || G || editing) return; const p = pos(e), z = Math.exp(-clamp(e.deltaY * (e.deltaMode ? 24 : 1), -120, 120) * (e.ctrlKey ? .008 : .0018)), it = cur();
    if (it && !brushing() && !e.ctrlKey && inBox(it, p, 24)) { active = it.id; change(it.id, { s: r5(limit(it, it.s * z)) }); size(); clearTimeout(wheelT); wheelT = setTimeout(() => { if (!G) commit(); }, 250); } else zoomBy(z, p[0], p[1]);
  }, { passive: false });
  for (const ev of ['gesturestart', 'gesturechange']) on(root, ev, e => e.preventDefault(), { passive: false });

  /* ---------- Nút, thanh kéo ---------- */
  function close(result) {
    off.abort(); ro.disconnect(); cancelAnimationFrame(raf); [toastT, wheelT, ringT, pickT].forEach(clearTimeout); for (const c of [base, pre, comp, canvas, veil, film]) if (c) c.width = c.height = 0;
    root.remove(); peers.forEach(e => { e.inert = false; }); isOpen = false; live = null; if (back && back.focus && document.contains(back)) back.focus({ preventScroll: true }); resolve(result);
  }
  /* bỏ khi đã có thay đổi: phải bấm hai lần, kẻo lỡ tay mất hết */
  function cancel() { if (editing) return written(); if (items === hist[0] || performance.now() - leave < 3500 && leave) return close(null); leave = performance.now(); toast('Bấm lần nữa để bỏ các trang trí vừa làm'); }
  function apply() { if (editing) written(); if (items === hist[0]) return close(null); close(items.map(({ id, ...i }) => JSON.parse(JSON.stringify(i)))); }
  on(root, 'click', e => {
    const b = e.target.closest('button'); if (!b || G || pts.size) return; const { a, v, f } = b.dataset, it = cur();
    if (a !== 'close') leave = 0;
    switch (a) {
      case 'close': return cancel(); case 'ok': return apply(); case 'undo': return step(-1); case 'redo': return step(1); case 'done': return written();
      case 'tab': tab = v; if (v === 'frame' && V.k > 1) { V.k = 1; bound(); } if (it && it.t !== v) sel = 0; ui(); return render();
      case 'add': return addText(); case 'del': if (it) remove(it.id); return stage.focus({ preventScroll: true }); case 'dup': return twin(); case 'edit': return it && write(it);
      case 'up': return order(1); case 'down': return order(-1); case 'flip': change(it.id, { m: it.m ? 0 : 1 }); return commit();
      case 'style': { const s = { ...PLAIN, ...STYLES[v][1] }; if (!it) return addText(s); change(it.id, s); return commit(); }
      case 'prop': PREF.prop = v; return ui(); case 'cat': PREF.cat = +v; rows[1].scrollTop = 0; ui(); rows[1].scrollLeft = 0; return;
      case 'st': return addSticker(v); case 'frame': return setFrame(v);
      case 'shade': change(it.id, v === '' ? { h: '' } : { h: it.h || (v === '1' ? '#ff2fb9' : '#000000'), g: +v, hw: it.hw || .5 }); return commit();
      case 'set': if (!target()) return; put(f, v); if (!brushing()) commit(); else ui(); return b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });
  on(root, 'input', e => {
    const s = e.target, f = s.dataset.f; if (!f) return;
    if (s.type === 'color') { put(f, s.value); return; }
    const [, a, b] = SL[f]; put(f, r5(a + (b - a) * s.value / 100)); level(s); if (brushing() && f !== 'hb') { ringAt([sw / 2, sh / 2]); clearTimeout(ringT); ringT = setTimeout(() => { if (!pts.size) brush.hidden = true; }, 700); }
  });
  on(root, 'change', e => { const t = e.target; if (!t.dataset.f) return; if (brushing()) ui(); else if (t.type === 'color' && window.App && App.IOS) { clearTimeout(pickT); pickT = setTimeout(commit, 400); } else commit(); }); // iPhone báo change liên tục khi bảng màu còn mở

  /* ---------- Bàn phím; chặn phím tắt, dán và thả ảnh của trang bên dưới ---------- */
  on(window, 'keydown', e => {
    e.stopImmediatePropagation(); const t = e.target, mod = e.ctrlKey || e.metaKey;
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); if (G || pts.size) return; return cancel(); }
    if (e.key === 'Tab') { const f = [...(editing ? edit : root).querySelectorAll('button:not(:disabled),input,textarea,[tabindex="0"]')].filter(q => q.tabIndex >= 0 && q.offsetParent && (editing || !edit.contains(q))), i = f.indexOf(document.activeElement); if (i < 0 || i === (e.shiftKey ? 0 : f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    if (editing) { if (mod && e.key === 'Enter' || e.key === 'Enter' && isDate(editing.it)) { e.preventDefault(); written(); } return; }
    if (mod && /^[zy]$/i.test(e.key)) { e.preventDefault(); if (!G) step(/y/i.test(e.key) || e.shiftKey ? 1 : -1); return; }
    if (mod && /^d$/i.test(e.key)) { e.preventDefault(); if (!G) twin(); return; }
    if (t.closest && t.closest('.subs') && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); const i = TABS.findIndex(q => q[0] === tab), n = TABS[(i + (e.key === 'ArrowLeft' ? 4 : 1)) % 5][0]; const b = $(`.subs [data-v=${n}]`); b.click(); return b.focus(); }
    if (mod || e.altKey || G || (t !== stage && t !== hs.turn)) return;
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); const l = items.filter(i => i.t === 'text' || i.t === 'sticker'); if (l.length) { const i = l.findIndex(q => q.id === sel); select(l[i < 0 ? (e.key === 'PageUp' ? l.length - 1 : 0) : (i + (e.key === 'PageUp' ? 1 : l.length - 1)) % l.length].id); } return; }
    const it = !brushing() && cur(); if (!it) { if ('+=-_'.includes(e.key)) { e.preventDefault(); zoomBy('+='.includes(e.key) ? 1.250 : .8, sw / 2, sh / 2); } return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], q = e.shiftKey ? .05 : .01; let o = null;
    if (d) o = { x: r5(clamp(it.x + d[0] * q, 0, 1)), y: r5(clamp(it.y + d[1] * q, 0, 1)) }; else if ('+=-_'.includes(e.key)) o = { s: r5(limit(it, it.s * ('+='.includes(e.key) ? 1.080 : 1 / 1.080))) }; else if (e.key === '[' || e.key === ']') o = { r: r5((it.r || 0) + (e.key === '[' ? -1 : 1) * Math.PI / 36) };
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return remove(it.id); } else if (e.key === 'Enter' && t === stage && (it.t === 'text' || isDate(it))) { e.preventDefault(); return write(it); }
    if (o) { e.preventDefault(); change(it.id, o); commit(); }
  }, { capture: true });
  on(window, 'paste', e => { e.stopImmediatePropagation(); }, { capture: true });
  for (const ev of ['dragenter', 'dragover', 'dragleave', 'drop']) on(window, ev, e => { e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true });

  const ro = new ResizeObserver(() => { // xoay máy: bỏ cử chỉ dở, đặt ảnh lại cho vừa
    const w = stage.clientWidth, h = stage.clientHeight; if (w === sw && h === sh) return; sw = w; sh = h; const d = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(sw * d); canvas.height = Math.round(sh * d);
    if (G) { if (G.before) items = G.before; else if (items !== hist[hpos]) items = hist[hpos]; } G = null; pts.clear(); active = 0; brush.hidden = true; if (sw && sh) { refit(); cancelAnimationFrame(raf); paint(); }
  });
  ro.observe(stage); ui(); stage.focus({ preventScroll: true });
  });
}
/* mang các lớp sang khung khác khi cắt xoay hoặc kéo dài chân: from, to là [rộng, cao] cũ và mới, pt đổi một điểm 0..1 cũ thành mới, k là cỡ mới trên cỡ cũ (theo cạnh dài), M có phần xoay lật a, b, c, d.
   Lớp nằm hẳn ngoài khung mới thì bỏ. */
function map(items, from, to, pt, k, M = { a: 1, b: 0, c: 0, d: 1 }) {
  const flip = M.a * M.d - M.b * M.c < 0, turn = flip ? Math.atan2(-M.b, -M.a) : Math.atan2(M.b, M.a), L0 = Math.max(...from), L = Math.max(...to), ax = to[0] / L, ay = to[1] / L, out = (x0, y0, x1, y1, r) => x1 * ax < -r || y1 * ay < -r || x0 * ax > ax + r || y0 * ay > ay + r;
  return items.flatMap(it => {
    if (it.t === 'frame') return [it];
    if (it.t === 'pen' || it.t === 'hide') {
      const p = [], n = { ...it, p, w: it.w * k }, e = it.w * L0 / 2 / from[1]; let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9, grow = 1;
      for (let i = 0; i < it.p.length; i += 2) { const x = it.p[i], y = it.p[i + 1], [X, Y] = pt(x, y); p.push(r5(X), r5(Y)); X0 = Math.min(X0, X); X1 = Math.max(X1, X); Y0 = Math.min(Y0, Y); Y1 = Math.max(Y1, Y);
        if (it.t === 'hide') { const a = pt(x, y - e), b = pt(x, y + e); grow = Math.max(grow, Math.hypot((b[0] - a[0]) * ax, (b[1] - a[1]) * ay) / n.w); } } // ảnh giãn ra thì nét che rộng thêm để vẫn che kín
      if (it.t === 'hide') { n.w *= grow; n.b = it.b * k; } if (it.o) n.o = it.o * k; return out(X0, Y0, X1, Y1, n.w / 2) ? [] : [n];
    }
    const [x, y] = pt(it.x, it.y), n = { ...it, x, y, s: it.s * k, r: flip ? turn - (it.r || 0) : (it.r || 0) + turn }; if (flip && it.t === 'sticker' && !isDate(it)) n.m = it.m ? 0 : 1; // chữ và ngày tháng không lật ngược
    return out(x, y, x, y, Math.hypot(...half(n))) ? [] : [n];
  });
}
window.Layers = { open, draw, map, current: () => live && live() };
})();
