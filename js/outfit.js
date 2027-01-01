/* Ghép áo cho ảnh thẻ: vẽ áo lịch sự bằng mã rồi mặc lên người, dưới cằm và tóc, trên thân.
   Hệ đo của áo: 1 đơn vị = bề ngang mặt, gốc (0,0) ở hõm cổ (chỗ hai lá cổ gặp nhau), x sang phải, y xuống dưới. */
(function () {
'use strict';
const { mk, frame } = Shape, FAR = 20000, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step = (a, b, v) => { const t = clamp((v-a)/(b-a), 0, 1); return t*t*(3-2*t); }, lerp = (a, b, t) => a+(b-a)*t;
const MAXTURN = .5, MAXROLL = 20; // lệch mũi so với hai bên mặt: .5 là quay chừng 22 độ
/* k: dáng áo; c: màu thân; lining: cổ trong */
const LIST = [
  { id:'somi-trang', name:'Sơ mi trắng', group:'Nam', sw:'#f4f6f9', k:'shirt', c:[240, 242, 246] },
  { id:'somi-xanh', name:'Sơ mi xanh nhạt', group:'Nam', sw:'#bcd3ee', k:'shirt', c:[186, 208, 236] },
  { id:'vest-den', name:'Vest đen, cà vạt xanh', group:'Nam', sw:'#1d1f24', k:'suit', c:[33, 34, 39], tie:[30, 46, 88] },
  { id:'vest-xanh', name:'Vest xanh than, cà vạt đỏ đô', group:'Nam', sw:'#23304d', k:'suit', c:[34, 46, 76], tie:[112, 24, 40] },
  { id:'vest-mo', name:'Vest đen, không cà vạt', group:'Nam', sw:'#2b2d33', k:'suit', c:[33, 34, 39], open:1 },
  { id:'somi-nu', name:'Sơ mi trắng cổ tròn', group:'Nữ', sw:'#fbf8f4', k:'shirt', c:[244, 243, 243], lady:1, round:1 },
  { id:'somi-nu-v', name:'Sơ mi trắng cổ nhọn', group:'Nữ', sw:'#f2f4f8', k:'shirt', c:[242, 243, 247], lady:1, open:1 },
  { id:'vest-nu', name:'Vest đen, áo trong trắng', group:'Nữ', sw:'#26272c', k:'suit', c:[35, 35, 40], lady:1, shell:1 },
  { id:'polo-trang', name:'Áo polo trắng', group:'Chung', sw:'#eef0ee', k:'polo', c:[238, 240, 240], open:1 }];
const styleOf = id => LIST.find(s => s.id === id);
const rgba = (c, a = 1) => `rgba(${c.map(v => Math.round(clamp(v, 0, 255))).join()},${a})`, tone = (c, f, b = 0) => c.map(v => v*f+b);
const rand = s => () => (s = s*16807%2147483647)/2147483647;

/* ---------- nét vẽ ---------- */
/* L: [x,y] điểm đầu hoặc đường thẳng, 4 số là cong bậc hai, 6 số là cong bậc ba; s = -1 lật trái phải */
function add(p, s, L, go) { L.forEach((q, i) => { const a = q.map((v, j) => j%2 ? v : v*s); if (!i) go ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1]); else if (a.length === 2) p.lineTo(a[0], a[1]); else if (a.length === 4) p.quadraticCurveTo(...a); else p.bezierCurveTo(...a); }); return p; }
const shape = (s, L) => { const p = add(new Path2D(), s, L); p.closePath(); return p; }, line = (s, L) => add(new Path2D(), s, L);
/* đi ngược một chuỗi nét, để nối hai nửa đối xứng thành một hình kín */
function back(L) { const pts = [], out = []; L.forEach(q => { for (let i = 0; i < q.length; i += 2) pts.push([q[i], q[i+1]]); }); const n = L.map(q => q.length/2); let e = pts.length-1; out.push(pts[e]); for (let i = L.length-1; i > 0; i--) { const t = []; for (let j = 1; j <= n[i]; j++) t.push(...pts[e-j]); e -= n[i]; out.push(t); } return out; }
function both(L) { const p = add(new Path2D(), -1, L); add(p, 1, back(L), true); p.closePath(); return p; }

/* bút vẽ có bóng mềm: chỉ dùng shadowBlur vì Safari không có ctx.filter */
function pen(x, U, ox, oy) {
  const base = () => x.setTransform(U, 0, 0, U, ox, oy), P = {
    x, U,
    fill(p, c) { base(); x.fillStyle = c; x.fill(p); },
    line(p, c, w, clip, dash) { x.save(); base(); if (clip) x.clip(clip); x.strokeStyle = c; x.lineWidth = w; x.lineCap = dash ? 'butt' : 'round'; x.lineJoin = 'round'; if (dash) x.setLineDash(dash); x.stroke(p); x.restore(); },
    soft(p, c, blur, clip, dx = 0, dy = 0, w = 0, rule) { x.save(); base(); if (clip) x.clip(clip); else x.globalCompositeOperation = 'source-atop'; x.shadowColor = c; x.shadowBlur = blur*U*2; x.shadowOffsetX = FAR+dx*U; x.shadowOffsetY = dy*U; x.setTransform(U, 0, 0, U, ox-FAR, oy); x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#000'; w ? x.stroke(p) : x.fill(p, rule || 'nonzero'); x.restore(); },
    /* bóng phía trong mép hình: âm bản của hình đổ bóng vào trong */
    rim(p, c, blur, dx = 0, dy = 0, clip = p) { const q = new Path2D(); q.rect(-9, -9, 18, 24); q.addPath(p); P.soft(q, c, blur, clip, dx, dy, 0, 'evenodd'); },
    grad(p, x0, y0, x1, y1, S) { base(); const g = x.createLinearGradient(x0, y0, x1, y1); S.forEach((c, i) => g.addColorStop(i/(S.length-1), c)); x.fillStyle = g; x.fill(p); } };
  return P;
}
/* nếp vải: dải hẹp hai đầu nhọn, một bên tối một bên sáng */
function fold(P, clip, s, q, dark, lite, lx) {
  const [x0, y0, cx, cy, x1, y1, w] = q, p = shape(s, [[x0, y0], [cx-w, cy, x1, y1], [cx+w, cy, x0, y0]]), d = (lx || -.5) > 0 ? -1 : 1;
  P.soft(p, dark, w*.75, clip, d*w*.35, w*.2); P.soft(p, lite, w*.7, clip, -d*w*.75, -w*.25);
}

/* ---------- chất vải ---------- */
const tiles = {};
function tile(kind) {
  if (tiles[kind]) return tiles[kind]; const n = kind === 'grain' ? 192 : 96, c = mk(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data, r = rand(kind.length*7919+13), R = Array.from({ length:n }, () => r()-.5), C = Array.from({ length:n }, () => r()-.5);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v; const g = r()+r()-1;
    if (kind === 'grain') v = (r()+r()+r()-1.5)*1.15; else if (kind === 'twill') v = ((i+j)%4 < 2 ? .42 : -.42)+g*.5+R[j]*.3; else if (kind === 'pique') v = ((i>>1)+(j>>1))%2 ? .45+g*.3 : -.45+g*.3; else v = ((i+j)%2 ? .25 : -.25)+R[j]*.45+C[i]*.45+g*.4;
    const o = (j*n+i)*4; d[o] = d[o+1] = d[o+2] = v > 0 ? 255 : 0; d[o+3] = Math.min(1, Math.abs(v))*255; }
  x.putImageData(im, 0, 0); return tiles[kind] = c;
}
/* mảng đậm nhạt lớn, để mặt vải không phẳng lì */
function cloud(seed) { const n = 14, c = mk(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), r = rand(seed); for (let i = 0; i < n*n; i++) { const v = r()*2-1; im.data[i*4] = im.data[i*4+1] = im.data[i*4+2] = v > 0 ? 255 : 0; im.data[i*4+3] = Math.abs(v)*255; } x.putImageData(im, 0, 0); return c; }
function weave(x, kind, a, size, w, h) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; const p = x.createPattern(tile(kind), 'repeat'); x.scale(size, size); x.fillStyle = p; x.fillRect(0, 0, w/size, h/size); x.restore(); }

/* ---------- hình áo ---------- */
/* n: nửa bề ngang cổ, sh: nửa bề ngang vai, e: vai độn cao thêm */
const sideLine = (n, sh, e) => [[-n-.02, -.2], [-n-.14, -.07-e, -sh*.74, .07-e*1.3, -sh+.13, .19-e*1.6], [-sh+.01, .225-e*1.3, -sh-.035, .33-e, -sh-.055, .56], [-sh-.1, .95, -sh-.13, 1.4, -sh-.15, 5], [0, 5]].map(q => q.map((v, i) => i%2 ? v : Math.abs(v)));
function torso(n, sh, e, neck) { const L = [...neck, ...sideLine(n, sh, e)]; return both(L); }
const NECK = { closed:n => [[0, .03], [n*.3, .02, n*.9, -.06, n+.01, -.24]], open:n => [[0, .24], [.03, .14, .1, .05, .15, -.01], [n*.8, -.06, n, -.14, n+.01, -.24]], shell:n => [[0, .1], [.17, .1, n+.01, .0, n+.085, -.17]] };
/* lá cổ áo: nếp gập ôm cổ, mép trước, đầu nhọn, mép dưới */
function leaf(st, n) {
  if (st.k === 'polo') return { all:[[n-.012, -.26], [n-.014, -.15, n*.7, -.06, .13, .015], [.16, .1, .22, .21, .27, .275], [.3, .295, .33, .27, .36, .24], [n+.1, .14, n+.17, .05, n+.155, -.06], [n+.145, -.16, n+.055, -.315, n-.012, -.26]], fold:[[n-.012, -.26], [n-.014, -.15, n*.7, -.06, .13, .015]], edge:[[.13, .015], [.16, .1, .22, .21, .27, .275], [.3, .295, .33, .27, .36, .24], [n+.1, .14, n+.17, .05, n+.155, -.06]] };
  if (st.round) return { all:[[n-.012, -.255], [n-.014, -.14, n*.6, -.04, .012, .01], [.02, .1, .07, .255, .22, .26], [.37, .255, n+.15, .13, n+.145, -.05], [n+.14, -.16, n+.055, -.31, n-.012, -.255]], fold:[[n-.012, -.255], [n-.014, -.14, n*.6, -.04, .012, .01]], edge:[[.012, .01], [.02, .1, .07, .255, .22, .26], [.37, .255, n+.15, .13, n+.145, -.05]] };
  const o = st.open ? 1 : 0, a = o ? .145 : .03, b = o ? -.01 : .01, tx = o ? .3 : .25, ty = st.lady ? .3 : o ? .35 : .37;
  const F = [[n-.012, -.278], [n-.014, -.16, n*(o ? .8 : .6), -.055, a, b]], E = [[a, b], [a+.03, b+.12, lerp(a, tx, .6), ty-.1, tx, ty], [tx+.075, ty-.11, n+.155, .11, n+.152, -.06]];
  return { all:[...F, ...E.slice(1), [n+.148, -.17, n+.055, -.34, n-.012, -.278]], fold:F, edge:E };
}
/* lớp áo sơ mi hoặc polo; under = mặc trong vest */
function shirt(P, st, n, sh, L, under) {
  const lady = st.lady, polo = st.k === 'polo', c = under ? [241, 243, 247] : st.c, cool = [52, 62, 92], body = torso(n, sh, 0, (st.open ? NECK.open : NECK.closed)(n)), A = polo ? .8 : 1;
  P.grad(body, 0, -.2, 0, 1.5, [rgba(tone(c, 1)), rgba(tone(c, .985)), rgba(tone(c, .955)), rgba(tone(c, .93))]);
  P.rim(body, rgba(cool, .36), .13, -L.x*.05, -.02); // thân tròn: hai mép áo tối dần
  if (!under) { const r = rand(97+st.id.length*31);
    for (const s of [-1, 1]) for (const q of [[n+.24, .0, n+.16, .42, n+.02, 1.05, .05, .8], [n+.42, .1, .84, .5, .62, 1.2, .07, .7], [sh-.2, .3, sh-.34, .62, .6, 1.02, .06, 1], [sh-.16, .48, sh-.42, .82, .5, 1.18, .05, .8], [.3, .34, .25, .66, .33, 1.1, .035, .5], [sh-.06, .4, sh-.0, .7, sh-.08, 1.3, .06, .8]]) {
      const j = q.map((v, i) => i < 6 ? v+(r()-.5)*.07 : v), a = j[7]*A*(.75+r()*.5); fold(P, body, s, j, rgba(cool, .2*a), `rgba(255,255,255,${(c[0] > 220 ? .5 : .2)*a})`, L.x*s); }
    // đường ráp vai và tay
    for (const s of [-1, 1]) { const arm = line(s, [[sh-.1, .2], [sh-.2, .5, sh-.25, .8, sh-.22, 1.3], [sh-.2, 2, sh-.2, 5]]); P.soft(arm, rgba(cool, .3), .018, body, 0, 0, .014); P.line(arm, rgba(cool, .28), .005, body);
      const yoke = line(s, [[n+.17, .02], [.7, .11, sh-.35, .2, sh-.12, .25]]); if (!lady && !polo) { P.soft(yoke, rgba(cool, .2), .012, body, 0, .008, .01); P.line(yoke, rgba(cool, .2), .004, body); } } }
  // nẹp áo và cúc
  const w = polo ? .075 : .062, yb = polo ? .78 : 5, pl = shape(1, [[-w, -.02], [w, -.02], [w, yb], [-w, yb]]);
  P.soft(pl, rgba(cool, .3), .016, body, -L.x*.012, .01); P.fill(body, 'rgba(0,0,0,0)'); P.x.save(); P.x.clip(body); P.grad(pl, -w, 0, w, 0, [rgba(tone(c, .965)), rgba(tone(c, 1.01)), rgba(tone(c, .985))]); P.x.restore();
  for (const s of [-1, 1]) { P.line(line(1, [[s*w, 0], [s*w, yb]]), rgba(cool, .3), .0045, body); P.line(line(1, [[s*(w-.014), 0], [s*(w-.014), yb]]), rgba(cool, .22), .004, body, [.014, .008]); }
  if (st.open) { const ed = NECK.open(n).slice(0, 2); for (const s of [-1, 1]) { P.soft(line(s, ed), rgba(cool, .32), .016, body, 0, .006, .02); P.line(line(s, ed), 'rgba(255,255,255,.75)', .007); P.line(line(s, ed.map(q => q.map((v, i) => i%2 ? v+.012 : v+.018))), rgba(cool, .2), .004, body, [.014, .008]); } }
  for (const y of polo ? [.33, .55] : st.open ? [.31, .66, 1.01, 1.36] : [.065, .4, .74, 1.08, 1.42]) button(P, 0, y, polo ? .021 : .02, [236, 236, 234], L);
  // hai lá cổ
  const f = leaf(st, n); for (const s of [-1, 1]) { const q = shape(s, f.all), e = line(s, f.edge);
    P.soft(q, rgba(cool, .42), .03, body, -L.x*.018, .022); P.soft(q, rgba(cool, .32), .008, body, -L.x*.004, .005);
    const near = s*L.x > 0; P.grad(q, s*(n+.16), -.05, s*.05, .2, near ? [rgba(tone(c, 1.0)), rgba(tone(c, 1.03)), rgba(tone(c, .995))] : [rgba(tone(c, .955)), rgba(tone(c, .99)), rgba(tone(c, 1.005))]);
    P.soft(line(s, f.fold), rgba(cool, .3), .035, q, 0, -.01, .03); P.soft(line(s, f.fold.map(v => v.map((t, i) => i%2 ? t+.045 : t+.03))), 'rgba(255,255,255,.55)', .022, q, 0, 0, .025); // nếp gập tròn: viền tối rồi sáng
    P.rim(q, rgba(cool, .2), .012); P.line(e, 'rgba(255,255,255,.5)', .006, q);
    if (!polo) { const k = .024, cx = .25, cy = .08, sc = v => v.map((t, i) => i%2 ? cy+(t-cy)*(1-k*3.2) : cx+(t-cx)*(1-k*3.2)); P.line(line(s, f.edge.map(sc)), rgba(cool, .24), .0042, q, [.015, .009]); P.soft(line(s, f.edge.map(sc)), rgba(cool, .12), .008, q, 0, 0, .008); }
    else for (const t of [.05, .085]) P.line(line(s, f.edge.map(v => v.map((a, i) => i%2 ? .05+(a-.05)*(1-t*2) : .24+(a-.24)*(1-t*2)))), rgba(cool, .16), .007, q);
  }
  return body;
}
function button(P, x, y, r, c, L) { const p = new Path2D(); p.arc(x, y, r, 0, 7); P.soft(p, 'rgba(30,36,60,.5)', .008, null, -L.x*.004, .006); P.grad(p, x-r, y-r, x+r, y+r, [rgba(tone(c, 1.06)), rgba(tone(c, .9))]); P.line(p, rgba(tone(c, .68), .8), .003); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = new Path2D(); h.arc(x+a*r*.28, y+b*r*.28, r*.13, 0, 7); P.fill(h, rgba(tone(c, .45))); } }

function tie(P, c, L, clip) {
  const hi = tone(c, 1.35, 14), lo = tone(c, .55), blade = shape(1, [[-.058, .2], [.058, .2], [.085, .5, .15, .95, .17, 1.5], [.19, 2.4], [-.19, 2.4], [-.17, 1.5], [-.15, .95, -.085, .5, -.058, .2]]), knot = shape(1, [[-.112, -.012], [-.06, -.034, .06, -.034, .112, -.012], [.118, .03, .085, .15, .064, .222], [.03, .24, -.03, .24, -.064, .222], [-.085, .15, -.118, .03, -.112, -.012]]);
  const silk = (p, x0, x1) => { P.soft(p, 'rgba(20,24,44,.5)', .03, clip, -L.x*.02, .02); const S = [lo, tone(c, .95), hi, c, lo]; if (L.x > 0) S.reverse(); P.grad(p, x0, 0, x1, .06, S.map(v => rgba(v)));
    P.x.save(); P.x.setTransform(P.U, 0, 0, P.U, P.ox, P.oy); P.x.clip(p); P.x.lineWidth = .0045; for (let i = -30; i < 60; i++) { P.x.strokeStyle = i%2 ? rgba(hi, .22) : rgba(lo, .28); P.x.beginPath(); P.x.moveTo(-.25, i*.02+.25); P.x.lineTo(.25, i*.02-.1); P.x.stroke(); } P.x.restore(); };
  silk(blade, -.13, .13); P.soft(shape(1, [[-.02, .2], [.03, .45, .0, .95], [-.035, .5, -.02, .2]]), rgba(lo, .9), .02, blade); P.soft(knot, 'rgba(0,0,0,.6)', .025, blade, 0, .02);
  silk(knot, -.115, .115); P.rim(knot, 'rgba(0,0,0,.45)', .018, 0, -.012); P.soft(line(1, [[-.075, .01], [-.045, .1, -.03, .2]]), rgba(lo, .7), .012, knot, 0, 0, .008); P.soft(line(1, [[-.06, .035], [0, .055, .07, .03]]), rgba(hi, .55), .018, knot, 0, 0, .012);
}

function suit(P, st, n, sh, L) {
  const c = st.c, lady = st.lady, hi = tone(c, 1.45, 16), lo = tone(c, .45), e = lady ? .02 : .035, Y = lady ? 1.3 : 1.42, white = [255, 255, 255];
  if (st.shell) { const q = both([...NECK.shell(n), [n+.2, -.06], [sh-.2, .3], [sh-.2, 5], [0, 5]]), cool = [58, 62, 84]; P.grad(q, 0, 0, 0, 1.3, [rgba([243, 242, 243]), rgba([236, 236, 240])]); const ed = NECK.shell(n); for (const s of [-1, 1]) { P.soft(line(s, ed), rgba(cool, .3), .014, q, 0, .03, .008); P.line(line(s, ed), 'rgba(255,255,255,.9)', .01); P.line(line(s, ed.map(v => v.map((t, i) => i%2 ? t+.032 : t+.006))), rgba(cool, .25), .004, q); for (const f of [[.1, .16, .16, .4, .06, .8, .03], [.22, .1, .2, .4, .2, .9, .035]]) fold(P, q, s, f, rgba(cool, .16), 'rgba(255,255,255,.5)', L.x*s); } P.soft(line(1, [[0, .12], [.01, .6]]), rgba(cool, .05), .05, q, 0, 0, .05); }
  else { shirt(P, st, n, sh-.14, L, true); if (st.tie) tie(P, st.tie, L, null); }
  // hai thân vest: thân phải (trái ảnh) nằm dưới
  const f = lady ? .03 : 0, gx = .335+f, gy = .25, inner = [[n+.05+f, -.19], [n+.07+f, -.04, gx+.03, .12, gx, gy], [gx-.012, .36, .305, .44, .285, .5], [.19, .86, .07, 1.2, -.05, Y]], jacket = [...inner, [-.07, 5], ...back(sideLine(n+.05+f, sh+(lady ? .0 : .04), e)).slice(1)];
  const nt = lady ? [.52, .335] : [.535, .365], ct = lady ? [.615, .215] : [.645, .23], lt = lady ? [.705, .39] : [.765, .425], out = [ct, [ct[0]-.005, ct[1]-.13, n+.28, .0, n+.17, -.11]], collar = [inner[0], inner[1], nt, ...out, [n+.13, -.17, n+.1+f, -.235, n+.05+f, -.19]];
  const belly = [lt[0]-.07, .78, lt[0]-.43, 1.16, -.05, Y], lapel = [[gx, gy], nt, [nt[0]+.07, nt[1]+.045, lt[0]-.06, lt[1]-.0, ...lt], belly, [.07, 1.2, .19, .86, .285, .5], [.305, .44, gx-.012, .36, gx, gy]];
  for (const s of [-1, 1]) {
    const q = shape(s, jacket), near = s*L.x > 0; P.soft(q, 'rgba(22,26,44,.55)', .035, null, -s*.012, .01);
    P.grad(q, s*sh, .2, 0, .5, near ? [rgba(tone(c, .95)), rgba(tone(c, 1.16, 5)), rgba(tone(c, .96))] : [rgba(tone(c, .72)), rgba(tone(c, .98)), rgba(tone(c, .9))]);
    P.soft(line(s, [[n+.3, .06], [.8, .13, sh-.3, .16, sh-.1, .2]]), rgba(hi, .5), .05, q, 0, 0, .05); P.rim(q, rgba(lo, .75), .05); // mặt vai bắt sáng
    const arm = line(s, [[sh-.07, .13], [sh-.15, .38, sh-.24, .75, sh-.2, 1.3], [sh-.18, 2, sh-.18, 5]]); P.soft(arm, rgba(lo, .9), .025, q, -s*.012, 0, .02); P.soft(arm, rgba(hi, .42), .03, q, s*.045, 0, .03); P.line(arm, rgba(lo, .8), .006, q);
    for (const g of [[sh-.3, .35, .72, .6, .62, 1.05, .05], [sh-.28, .62, .7, .8, .5, 1.15, .04], [sh, .5, sh-.02, .8, sh-.07, 1.3, .05]]) fold(P, q, s, g, rgba(lo, .5), rgba(hi, .28), L.x*s);
    // ve áo rồi cổ áo
    const v = shape(s, lapel), k = shape(s, collar); P.soft(v, 'rgba(0,0,0,.6)', .03, q, s*.014, .016); P.grad(v, s*lt[0], .4, s*.2, .6, near ? [rgba(tone(c, 1.16, 6)), rgba(tone(c, 1.02)), rgba(tone(c, 1.28, 8))] : [rgba(tone(c, 1.0, 2)), rgba(tone(c, .9)), rgba(tone(c, 1.1, 4))]);
    P.rim(v, rgba(lo, .5), .014); P.line(line(s, [nt, lapel[2], belly]), rgba(hi, .5), .008, v); P.line(line(s, [[lt[0]-.035, lt[1]+.022], belly.map((a, i) => i%2 ? a-.015 : a-.03)]), rgba(lo, .5), .004, v, [.014, .009]);
    P.soft(k, 'rgba(0,0,0,.6)', .024, q, s*.01, .014); P.grad(k, s*(n+.02), -.2, s*nt[0], nt[1], near ? [rgba(tone(c, 1.0)), rgba(tone(c, 1.22, 8)), rgba(tone(c, 1.06, 3))] : [rgba(tone(c, .82)), rgba(tone(c, 1.06, 3)), rgba(tone(c, .96))]);
    P.rim(k, rgba(lo, .5), .014); P.line(line(s, [[gx, gy], nt]), rgba(lo, .95), .007); P.line(line(s, [nt, ...out]), rgba(hi, .5), .008, k);
    P.soft(line(s, inner), rgba(lo, .7), .012, q, 0, 0, .01); P.soft(line(s, inner.map(t => t.map((a, i) => i%2 ? a : a+.022))), rgba(hi, .34), .012, q, 0, 0, .012); // mép gập của ve
  }
  button(P, .02, Y+.06, .034, tone(c, .9, 12), L);
}
/* vẽ cả áo ra một canvas trong; G: { U, ox, oy } theo điểm của canvas đó */
function draw(st, w, h, G, n, sh, L) {
  const c = mk(w, h), x = c.getContext('2d'), P = pen(x, G.U, G.ox, G.oy); P.ox = G.ox; P.oy = G.oy;
  (st.k === 'suit' ? suit : shirt)(P, st, n, sh, L);
  const dark = st.k === 'suit', z = G.U/620; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = dark ? .05 : .04; x.imageSmoothingQuality = 'high'; const q = cloud(41+st.id.length); x.drawImage(q, G.ox-2.2*G.U, G.oy-.6*G.U, 4.4*G.U, 4.4*G.U); x.restore();
  weave(x, st.k === 'polo' ? 'pique' : dark ? 'twill' : 'plain', dark ? .05 : st.k === 'polo' ? .035 : .03, Math.max(.8, z*1.15), w, h);
  // sáng tối hai bên theo hướng đèn trên mặt, và độ sáng chung của ảnh
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(G.ox-1.5*G.U, 0, G.ox+1.5*G.U, 0), r = L.r, top = 1+Math.abs(r)*1.5; for (let i = 0; i <= 10; i++) { const t = (i/10*2-1)*1.5, m = L.gain*(1+r*1.5*Math.tanh(t/.55))/top; g.addColorStop(i/10, `rgba(${dark ? '4,4,7' : '24,20,30'},${clamp(1-m, 0, .8)})`); } x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
  return c;
}
/* cột cổ; áo cổ thuyền thì thấy thêm chân cổ loe ra vai */
const column = (st, n) => both(st.shell ? [[0, -1.1], [n-.035, -1.1], [n-.035, -.5], [n-.02, -.34, n+.03, -.24, n+.13, -.175], [n+.13, .3], [0, .3]] : [[0, -1.1], [n, -1.1], [n, .3], [0, .3]]);
/* vòng cổ phía sau gáy, chỉ thấy khi cổ người nhỏ hơn cổ áo */
function inside(st, n) { const d = st.shell ? [0, 0] : [.014, .03]; return st.shell ? null : both([[0, .12], [n+d[0], .08], [n+.002, -.262], [n*.7, -.24-d[1], n*.3, -.2, 0, -.2]]); }

/* ---------- xử lý mặt nạ (cỡ nhỏ) ---------- */
function blur(a, w, h, r, times = 2) { r = Math.max(1, Math.round(r)); let s = a, d = new Float32Array(a.length); const t = new Float32Array(a.length), k = 1/(2*r+1);
  for (let n = 0; n < times; n++) { for (let y = 0; y < h; y++) { const o = y*w; let m = s[o]*(r+1); for (let i = 1; i <= r; i++) m += s[o+Math.min(w-1, i)]; for (let x = 0; x < w; x++) { t[o+x] = m*k; m += s[o+Math.min(w-1, x+r+1)]-s[o+Math.max(0, x-r)]; } }
    for (let x = 0; x < w; x++) { let m = t[x]*(r+1); for (let i = 1; i <= r; i++) m += t[x+Math.min(h-1, i)*w]; for (let y = 0; y < h; y++) { d[y*w+x] = m*k; m += t[x+Math.min(h-1, y+r+1)*w]-t[x+Math.max(0, y-r)*w]; } } s = d; }
  return d; }
/* mép mặt nạ bám theo ảnh (guided filter); ảnh dẫn là hướng màu tách rõ nhất trong và ngoài */
function snap(m, C, w, h, r, eps) {
  const N = w*h, a = [0, 0, 0, 0], b = [0, 0, 0, 0], near = blur(m, w, h, r*2, 1); let p = 0;
  for (let i = 0; i < N; i++) { const q = near[i]; if (q < .02 || q > .98) continue; const t = m[i] > .85 ? a : m[i] < .15 ? b : null; if (!t) continue; t[0] += C[i*4]; t[1] += C[i*4+1]; t[2] += C[i*4+2]; t[3]++; }
  if (a[3] < 20 || b[3] < 20) return m; const v = [0, 1, 2].map(c => a[c]/a[3]-b[c]/b[3]), l = Math.hypot(...v)+12; const I = new Float32Array(N), II = new Float32Array(N), Ip = new Float32Array(N);
  for (let i = 0; i < N; i++) { const g = (C[i*4]*v[0]+C[i*4+1]*v[1]+C[i*4+2]*v[2])/l/255; I[i] = g; II[i] = g*g; Ip[i] = g*m[i]; }
  const mI = blur(I, w, h, r, 1), mp = blur(m, w, h, r, 1), mII = blur(II, w, h, r, 1), mIp = blur(Ip, w, h, r, 1), A = II, B = Ip;
  for (let i = 0; i < N; i++) { const q = (mIp[i]-mI[i]*mp[i])/(mII[i]-mI[i]*mI[i]+eps); A[i] = q; B[i] = mp[i]-q*mI[i]; }
  const mA = blur(A, w, h, r, 1), mB = blur(B, w, h, r, 1), o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = step(.12, .88, mA[i]*I[i]+mB[i])*step(.1, .42, near[i]); return o;
}
/* lan màu từ chỗ tin được sang chỗ trống (kim tự tháp): D rgb, W độ tin */
function spread(C, W, w, h) {
  const top = { w, h, d:new Float32Array(w*h*4) }; for (let i = 0; i < w*h; i++) { const q = W[i]; top.d[i*4] = C[i*4]*q; top.d[i*4+1] = C[i*4+1]*q; top.d[i*4+2] = C[i*4+2]*q; top.d[i*4+3] = q; }
  const L = [top]; while (L[L.length-1].w > 1 || L[L.length-1].h > 1) { const a = L[L.length-1], W2 = Math.ceil(a.w/2), H2 = Math.ceil(a.h/2), d = new Float32Array(W2*H2*4); for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const o = (y*a.w+x)*4, p = ((y>>1)*W2+(x>>1))*4; for (let c = 0; c < 4; c++) d[p+c] += a.d[o+c]; } L.push({ w:W2, h:H2, d }); }
  let up = null; for (let n = L.length-1; n >= 0; n--) { const a = L[n], o = new Float32Array(a.w*a.h*3); for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = y*a.w+x, q = a.d[i*4+3], k = Math.min(1, q); let r = [0, 0, 0];
      if (up && k < 1) { const fx = clamp((x+.5)/2-.5, 0, up.w-1), fy = clamp((y+.5)/2-.5, 0, up.h-1), x0 = fx|0, y0 = fy|0, x1 = Math.min(up.w-1, x0+1), y1 = Math.min(up.h-1, y0+1), tx = fx-x0, ty = fy-y0; for (let c = 0; c < 3; c++) r[c] = lerp(lerp(up.o[(y0*up.w+x0)*3+c], up.o[(y0*up.w+x1)*3+c], tx), lerp(up.o[(y1*up.w+x0)*3+c], up.o[(y1*up.w+x1)*3+c], tx), ty); }
      for (let c = 0; c < 3; c++) o[i*3+c] = q > 1e-7 ? lerp(r[c], a.d[i*4+c]/q, up ? k : 1) : r[c]; } up = { w:a.w, h:a.h, o }; }
  return up.o;
}
function paint(w, h, f) { const c = mk(w, h), x = c.getContext('2d', { willReadFrequently:true }), im = x.createImageData(w, h); f(im.data, w*h); x.putImageData(im, 0, 0); return c; }
const alphaOf = (a, w, h) => paint(w, h, (d, N) => { for (let i = 0; i < N; i++) d[i*4+3] = clamp(a[i], 0, 1)*255; }), colorOf = (o, w, h) => paint(w, h, (d, N) => { for (let i = 0; i < N; i++) { d[i*4] = o[i*3]; d[i*4+1] = o[i*3+1]; d[i*4+2] = o[i*3+2]; d[i*4+3] = 255; } });
/* mặt nạ từ một hình vẽ */
function mask(w, h, go) { const c = mk(w, h), x = c.getContext('2d', { willReadFrequently:true }); go(x); const d = x.getImageData(0, 0, w, h).data, o = new Float32Array(w*h); for (let i = 0; i < o.length; i++) o[i] = d[i*4+3]/255; c.width = 0; return o; }
const dot = (x, y, a, r) => { const q = a.getImageData(clamp(Math.round(x-r), 0, a.canvas.width-1), clamp(Math.round(y-r), 0, a.canvas.height-1), Math.max(1, Math.round(r*2)), Math.max(1, Math.round(r*2))).data, s = [0, 0, 0]; for (let i = 0; i < q.length; i += 4) { s[0] += q[i]; s[1] += q[i+1]; s[2] += q[i+2]; } return s.map(v => v/(q.length/4)); }, lum = c => c[0]*.3+c[1]*.59+c[2]*.11;

/* không có mặt nạ tóc: lấy màu tóc trên trán rồi dò các chỗ cùng màu chảy liền từ trên xuống */
function guessHair(image, P, v, fw, C, G, S, Hm, w, h) {
  const x = image.getContext('2d'), c = dot(P[10][0]-v[0]*fw*.16, P[10][1]-v[1]*fw*.16, x, fw*.05), like = i => G[i] > .5 && S[i] < .5 && Math.hypot(C[i*4]-c[0], C[i*4+1]-c[1], C[i*4+2]-c[2]) < 34; let n = 0, was = new Uint8Array(w);
  for (let i = 0; i < w; i++) if (like(i)) { was[i] = 1; n++; } if (n < fw/image.width*w*.06) return false;
  for (let y = 0; y < h; y++) { const row = new Uint8Array(w); for (let i = 0; i < w; i++) if (like(y*w+i) && (was[i] || i && was[i-1] || i < w-1 && was[i+1])) { row[i] = 1; Hm[y*w+i] = 1; } was = row; } return true;
}

/* mặt có đủ thẳng để mặc áo không; trả lý do để app nói cho rõ */
function check(face, W, H) {
  if (!face || face.length < 455) return { ok:false, why:'face' }; const { P, u } = frame(face, W, H), X = p => (p[0]-P[1][0])*u[0]+(p[1]-P[1][1])*u[1], l = -X(P[234]), r = X(P[454]), turn = (r-l)/(Math.abs(r)+Math.abs(l) || 1), roll = Math.atan2(u[1], u[0])*180/Math.PI;
  return { ok:Math.abs(turn) <= MAXTURN && Math.abs(roll) <= MAXROLL, why:Math.abs(turn) > MAXTURN ? 'turn' : Math.abs(roll) > MAXROLL ? 'roll' : '', turn, roll };
}
const pause = () => new Promise(r => setTimeout(r, 0));

async function compose({ image, face, pose, seg, hair, id, tune }) {
  const st = styleOf(id); if (!st || !image || !seg || !seg.width) return null; const W = image.width, H = image.height; if (!check(face, W, H).ok) return null;
  const F = frame(face, W, H), P = F.P, fw = F.fw, T = { dx:0, dy:0, k:1, ...(tune || {}) }, chin = P[152], sm = seg.width/W;
  /* vùng làm việc: từ ngang miệng xuống đáy ảnh */
  const Y0 = Math.floor(clamp(Math.min(P[58][1], P[288][1])-fw*.06, 0, H-2)), RH = H-Y0, z = Math.min(1, 560/W, 560/RH*1.2), w = Math.max(8, Math.round(W*z)), h = Math.max(8, Math.round(RH*z)), N = w*h, zx = w/W, zy = h/RH, fz = fw*zx;
  const small = (src, sx, sy, sw, sh, fill) => { const c = mk(w, h), x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; if (fill) { x.fillStyle = fill; x.fillRect(0, 0, w, h); } x.drawImage(src, sx, sy, sw, sh, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; c.width = 0; return d; };
  const C = small(image, 0, Y0, W, RH), sy = seg.height/H, M = small(seg, 0, Y0*sy, seg.width, RH*sy, '#000'), Hq = hair && hair.width ? small(hair, 0, Y0*hair.height/H, hair.width, RH*hair.height/H, '#000') : null;
  let S = new Float32Array(N), G = new Float32Array(N), Hm = new Float32Array(N); for (let i = 0; i < N; i++) { S[i] = M[i*4]/255; G[i] = M[i*4+1]/255; if (Hq) Hm[i] = Hq[i*4]/255; }
  const gr = Math.max(2, 1.6*zx/sm), v0 = F.v; let hairOn = Hq && Hm.some(v => v > .6); if (!hairOn && guessHair(image, P, v0, fw, C, G, S, Hm, w, h)) hairOn = true; if (hairOn) Hm = snap(Hm, C, w, h, gr*1.3, .0006); const Sk = snap(S, C, w, h, gr, .0008); await pause();

  /* ---- đo cổ và vai ---- */
  const at = (a, x, y) => a[clamp(Math.round(y), 0, h-1)*w+clamp(Math.round(x), 0, w-1)], cx = chin[0]*zx, cy = (chin[1]-Y0)*zy, pv = pose && pose[11] && pose[12] && (pose[11][2] ?? 1) > .4 && (pose[12][2] ?? 1) > .4 ? [pose[11], pose[12]].map(p => [p[0]*w, (p[1]*H-Y0)*zy]).sort((a, b) => a[0]-b[0]) : null;
  // vai cũ: đỉnh của thân (không tính tóc) ở hai bên
  const tops = []; for (const s of [-1, 1]) for (const q of [.58, .66]) { const x = cx+s*q*fz; if (x < 1 || x > w-2) continue; let y = h-1; if (at(G, x, y) < .5 || at(Hm, x, y) > .5) continue; while (y > 0 && at(G, x, y) > .5 && at(Hm, x, y) < .5) y--; if (at(Hm, x, y-2) < .5) tops.push(y-(.05+(q-.5)*.35)*fz); }
  let ny = cy+.38*fz, got = tops.length ? tops.sort((a, b) => a-b)[tops.length>>1] : pv ? (pv[0][1]+pv[1][1])/2-.36*fz : null; if (got != null) ny = clamp(got, cy+.3*fz, cy+.5*fz);
  const rows = []; let mx = 0, mn = 0; for (let y = Math.round(Math.max(cy-.07*fz, ny-.46*fz)); y < Math.min(h, ny); y++) { let a = cx, b = cx; if (at(Sk, cx, y) < .5) continue; while (a > 0 && at(Sk, a-1, y) > .5) a--; while (b < w-1 && at(Sk, b+1, y) > .5) b++; const cov = x => at(Hm, x, y) > .4 || at(G, x, y) > .55 && at(Sk, x, y) < .45, e = Math.max(3, gr*1.3), ha = cov(a-e), hb = cov(b+e); rows.push([a, b, ha, hb]); }
  const med = L => L.sort((a, b) => a-b)[L.length>>1], clean = rows.filter(r => !r[2] && !r[3] && r[1]-r[0] > .5*fz && r[1]-r[0] < 1.0*fz); let half = (st.lady ? .345 : .365)*fz;
  if (clean.length > 2) { mn = med(clean.map(r => (r[1]-r[0])/2)); half = clamp(mn, .285*fz, .47*fz); mx = med(clean.map(r => (r[0]+r[1])/2)); }
  else { const L = rows.filter(r => !r[2]).map(r => r[0]), R = rows.filter(r => !r[3]).map(r => r[1]); if (L.length > 2 && R.length > 2) half = clamp((med(R)-med(L))/2, .285*fz, .47*fz); else if (rows.length > 4) { const v = rows.map(r => (r[1]-r[0])/2).sort((a, b) => a-b)[rows.length*.85|0]; half = clamp(half, v, Math.max(v, .285*fz)*1.06); } mx = L.length > 2 ? med(L)+half : R.length > 2 ? med(R)-half : pv ? lerp(cx, (pv[0][0]+pv[1][0])/2, .5) : cx; }
  mx = clamp(mx, cx-.16*fz, cx+.16*fz); const U0 = fw*clamp(T.k || 1, .6, 1.6), n = half/zx/U0;
  // bề ngang vai theo người cũ nếu đo được trọn, không thì theo mức thường
  let sh = st.lady ? 1.3 : 1.42; { const y = Math.min(h-2, Math.round(ny+.42*fz)); let a = mx, b = mx; while (a > 0 && at(G, a, y) > .5) a--; while (b < w-1 && at(G, b, y) > .5) b++; const sides = [a > 2 ? mx-a : 0, b < w-3 ? b-mx : 0].filter(Boolean); if (y > ny+.3*fz && sides.length) sh = clamp(Math.max(...sides)/fz+.03, st.lady ? 1.08 : 1.14, 1.62); else if (pv) sh = clamp((pv[1][0]-pv[0][0])/2/fz+.2, sh-.15, 1.62); }
  const O = [mx/zx+T.dx*fw, ny/zy+Y0+T.dy*fw]; sh = Math.max(sh, n+.72);

  /* ---- đèn, độ sáng, độ nhiễu ---- */
  const ic = image.getContext('2d'), ck = [dot(...P[50], ic, fw*.05), dot(...P[280], ic, fw*.05)]; let lr = clamp((lum(ck[1])-lum(ck[0]))/(lum(ck[1])+lum(ck[0])+1), -.42, .42); if (Math.abs(lr) < .025) lr = 0; else lr -= Math.sign(lr)*.02;
  let hi = 0; { const c = mk(48, 48), x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(image, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data, L = []; for (let i = 0; i < d.length; i += 4) L.push(lum([d[i], d[i+1], d[i+2]])); L.sort((a, b) => a-b); hi = L[L.length*.97|0]; c.width = 0; }
  const light = { x:lr ? Math.sign(lr)*Math.min(1, .4+Math.abs(lr)*3) : -.3, r:lr, gain:clamp(.92+(hi-150)/70*.08, .82, 1) };
  let noise = 0; { const m = [], r = Math.max(12, fw*.05|0); for (const p of [P[50], P[280], P[151]]) { const d = ic.getImageData(clamp(p[0]-r/2|0, 0, Math.max(0, W-r)), clamp(p[1]-r/2|0, 0, Math.max(0, H-r)), Math.min(r, W), Math.min(r, H)).data, R = Math.min(r, W); let s = 0, k = 0; for (let i = R*4+4; i < d.length-R*4-4; i += 4) { const g = d[i+1]*4-d[i-3]-d[i+5]-d[i+1-R*4]-d[i+1+R*4]; s += Math.abs(g); k++; } if (k) m.push(s/k/3.57); } noise = m.length ? clamp(med(m), 0, 12) : 1; }

  /* ---- vẽ áo ---- */
  const gs = Math.min(1, Math.max(.5, 1000/W)), gw = Math.round(W*gs), gh = Math.round(RH*gs), g = { U:U0*gs, ox:O[0]*gs, oy:(O[1]-Y0)*gs }, coat = draw(st, gw, gh, g, n, sh, light); await pause();
  const unit = (x, k = zx) => x.setTransform(U0*k, 0, 0, U0*k, O[0]*k, (O[1]-Y0)*k), gar = mask(w, h, x => x.drawImage(coat, 0, 0, w, h));

  /* ---- các mặt nạ ---- */
  const OV = Shape.OVAL, oval = (x, k, e = 0) => { const c = [0, 1].map(j => OV.reduce((s, i) => s+P[i][j], 0)/OV.length); x.beginPath(); OV.forEach((i, j) => { const d = Math.hypot(P[i][0]-c[0], P[i][1]-c[1]) || 1, q = [P[i][0]+(P[i][0]-c[0])/d*e*fw, P[i][1]+(P[i][1]-c[1])/d*e*fw]; x[j ? 'lineTo' : 'moveTo'](q[0]*k, (q[1]-Y0)*k); }); x.closePath(); };
  const fc = blur(mask(w, h, x => { oval(x, zx, .004); x.fill(); }), w, h, 1, 1);
  const neck = blur(mask(w, h, x => { unit(x); x.fill(column(st, n-.006)); }), w, h, 1, 1);
  if (st.shell) { const m = mask(w, h, x => { unit(x); x.fill(both([[0, -.48], [n-.03, -.48], [n-.012, -.35, n+.034, -.255, n+.13, -.19], [n+.13, .3], [0, .3]])); }); for (let i = 0; i < N; i++) neck[i] = Math.max(neck[i], m[i]*step(.3, .7, G[i])*(1-step(.2, .6, Hm[i]))); } // vai trần của áo cũ nối liền với chân cổ
  { const a = ny-(st.shell ? .46 : .36)*fz, b = ny-(st.shell ? .36 : .27)*fz; for (let y = 0; y < Math.min(h, b); y++) for (let x = 0; x < w; x++) { const i = y*w+x; neck[i] *= lerp(step(.3, .7, Math.max(G[i], Hm[i])), 1, step(a, b, y)); } } // chỗ thật là nền thì cổ không nở ra
  const skin = new Float32Array(N), rel = new Float32Array(N), gone = new Float32Array(N), es = blur(Sk, w, h, Math.max(1, gr*.9), 2), chk = ck.map(c => (c[0]-c[2])/(c[0]+c[1]+c[2]+1)), sat = (chk[0]+chk[1])/2, lev = (cy-.1*fz), ct = ny-.28*fz;
  for (let y = 0; y < h; y++) { const wide = lerp(.95*fz, half+.035*fz+(st.shell ? .09*fz : 0), step(lev, Math.max(lev+2, ct), y)), ax = lerp(cx, mx, step(lev, ct, y)); for (let x = 0; x < w; x++) { const i = y*w+x, in1 = 1-step(wide-1.5, wide+1.5, Math.abs(x-ax)), s = (C[i*4]-C[i*4+2])/(C[i*4]+C[i*4+1]+C[i*4+2]+1);
      skin[i] = Math.max(fc[i], Sk[i]*in1, neck[i]); rel[i] = Math.max(step(.9, 1, fc[i]), step(.88, .99, es[i])*(1-step(.05, .3, Hm[i]))*(sat > .06 ? step(.25, .5, s/sat) : 1)*in1);
      gone[i] = step(.22, .6, G[i]*(1-Math.max(fc[i], Sk[i]*in1))); } }
  /* thân cũ nới ra một chút, tính cả quầng quanh mép */
  let bg = blur(gone.map((v, i) => v*(1-step(.1, .6, Hm[i]))), w, h, gr*1.2, 2); { const e = step; for (let y = 0; y < h; y++) { const t = e(.02*fz, .1*fz, y); for (let x = 0; x < w; x++) bg[y*w+x] = e(.02, .14, bg[y*w+x])*t; } }
  const zone = blur(mask(w, h, x => { x.drawImage(coat, 0, 0, w, h); unit(x); const p = inside(st, n); if (p) x.fill(p); }), w, h, Math.max(2, fz*.02), 2).map((v, i) => step(.01, .2, Math.max(v, bg[i], neck[i]*(1-step(.15,.5,Sk[i])))));
  const wide2 = blur(zone, w, h, Math.max(2, fz*.022), 2).map(v => step(.01, .22, v)); // da và tóc vẽ rộng hơn một chút để che hết mép các lớp dưới
  /* nền: chỉ lấy màu ở chỗ chắc chắn là nền */
  const far = blur(G.map((v, i) => Math.max(v, Hm[i])), w, h, gr*1.5, 2), known = far.map(v => 1-step(.005, .05, v)); let sum = 0; for (const v of known) sum += v; const bgOn = sum > 12; const Bc = bgOn ? spread(C, known, w, h) : null;
  await pause();
  /* da: chỗ bị áo cũ hay tóc che lấy màu từ phần cổ còn thấy, kèm một chút màu hai má */
  const pr = new Float32Array(N*4), wt = new Float32Array(N), sure = new Float32Array(N), cu = Float32Array.from(C); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y*w+x, t = step(-.4, .4, (x-cx)/fz), below = 1-step(.02, .4, fc[i]), q = rel[i]*below, e = 1e-5; wt[i] = q+e; for (let c = 0; c < 3; c++) pr[i*4+c] = (cu[i*4+c]*q+lerp(ck[0][c], ck[1][c], t)*[.9, .855, .84][c]*e)/(q+e); sure[i] = q; }
  const Sc = spread(pr, wt, w, h), fix = [0, 1, 2].map(c => { let a = 0, b = 0; for (let i = 0; i < N; i++) if (sure[i] > .9 && i >= cy*w) { a += C[i*4+c]; b += lerp(ck[0][c], ck[1][c], step(-.4, .4, (i%w-cx)/fz))*[.95, .92, .91][c]; } return b > 5000 ? clamp(a/b, .6, 1.25) : 1; }), trust = blur(sure, w, h, Math.max(2, fz*.09), 2), jaw = blur(mask(w, h, x => { x.translate(-light.x*fz*.03, fz*.07); oval(x, zx, -.01); x.fill(); }), w, h, Math.max(2, fz*.07), 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y*w+x, q = step(.004, .09, trust[i]); if (q > .99) continue; const t = step(-.4, .4, (x-cx)/fz), d = 1-jaw[i]*.17, e = 1-.1*Math.pow(clamp(Math.abs(x-mx)/half, 0, 1), 3); for (let c = 0; c < 3; c++) Sc[i*3+c] = lerp(lerp(ck[0][c], ck[1][c], t)*[.95, .92, .91][c]*fix[c]*e*(d+(1-d)*[.12, 0, -.04][c]), Sc[i*3+c], q); }
  /* tóc sau lưng: cột tóc dừng ngay ở vai cũ thì cho chui xuống dưới áo mới và kéo dài tới mép áo */
  const Hf = Float32Array.from(Hm), Hb = new Float32Array(N); let hasB = false, Hc = null; if (hairOn) {
    const line = x => ny+(.05+(Math.abs(x-mx)/fz-.5)*.35+.2)*fz, seed = new Uint8Array(w), vote = [[0, 0], [0, 0]], yh = new Int32Array(w).fill(-1);
    for (let x = 0; x < w; x++) { let y = h-1; while (y >= 0 && Hm[y*w+x] < .5) y--; if (y < cy-.25*fz) continue; yh[x] = y; seed[x] = y >= h-3 || y > line(x) ? 1 : 0; vote[x < mx ? 0 : 1][seed[x]]++; }
    for (let x = 0; x < w; x++) { const v = vote[x < mx ? 0 : 1]; if (v[1] < v[0]*.5) seed[x] = 0; } // bên nào phần lớn nằm sau vai thì cả bên đó là tóc sau lưng
    // tóc trước vai: đi từ dưới lên theo lọn, nới nghiêng dần vì lọn tóc không thẳng đứng
    let fr = new Float32Array(N), row = new Uint8Array(w); for (let y = h-1; y >= 0; y--) { const was = row; row = new Uint8Array(w); for (let x = 0; x < w; x++) { const i = y*w+x; if (Hm[i] < .25) continue; if (seed[x] && y <= yh[x] && y >= Math.min(yh[x], line(x))-2 || was[x] || y%3 === 0 && (x && was[x-1] || x < w-1 && was[x+1])) { row[x] = 1; fr[i] = 1; } } }
    fr = blur(fr, w, h, Math.max(1, fz*.008), 2); const dn = Math.max(2, Math.round(.02*fz));
    for (let x = 0; x < w; x++) { const y1 = yh[x]-dn; let on = yh[x] > 0; for (let y = 0; y < h; y++) { const i = y*w+x, fv = step(.1, .6, fr[i]); let v = Hm[i]; if (on && y > y1 && y > 0) { if (y > yh[x] && G[i] < .5 && gar[i] < .5 || y > yh[x]+.45*fz) on = false; else v = Math.max(v, Hm[Math.max(0, y1)*w+x]); } Hb[i] = v; if (v > .3 && !fv && gar[i] > .3) hasB = true; Hf[i] = Hm[i]*(1-(1-fv)*gar[i]); } }
    const core = blur(Hm, w, h, 1, 1).map(v => step(.86, .99, v)+1e-5); Hc = spread(C, core, w, h); }
  await pause();

  /* ---- ghép lớp ở cỡ thật ---- */
  const out = mk(W, H), x = out.getContext('2d'); x.drawImage(image, 0, 0); const lay = mk(W, RH), q = lay.getContext('2d'), A = (a, inv) => { const c = alphaOf(a, w, h); q.globalCompositeOperation = inv ? 'destination-out' : 'destination-in'; q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, W, RH); q.globalCompositeOperation = 'source-over'; c.width = 0; }, clear = () => { q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, RH); }, put = () => x.drawImage(lay, 0, Y0);
  const flat = o => { const c = colorOf(o, w, h); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, W, RH); c.width = 0; }, grain = a => { if (a < .6) return; q.save(); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = Math.min(.2, a/255*2.1); q.fillStyle = q.createPattern(tile('grain'), 'repeat'); q.fillRect(0, 0, W, RH); q.restore(); };
  /* ảnh gốc đè lên màu lan, chỉ ở phần tin được */
  const real = a => { const c = mk(W, RH), y = c.getContext('2d'); const m = alphaOf(a, w, h); y.imageSmoothingQuality = 'high'; y.drawImage(m, 0, 0, W, RH); y.globalCompositeOperation = 'source-in'; y.drawImage(image, 0, -Y0); q.drawImage(c, 0, 0); c.width = m.width = 0; };
  if (bgOn) { flat(Bc); grain(noise); A(bg); put(); }
  if (hasB) { clear(); flat(Hc); real(Hm.map(v => step(.9, 1, v))); grain(noise*.7); A(Hb.map((v, i) => v*zone[i])); put(); }
  { const p = inside(st, n); if (p) { clear(); unit(q, 1); const c = st.k === 'suit' ? [225, 228, 236] : st.c; q.fillStyle = rgba(tone(c, .62*light.gain)); q.fill(p); q.setTransform(1, 0, 0, 1, 0, 0); grain(noise); put(); } }
  // da cổ, có bóng cằm ở phần dựng thêm và bóng cổ áo ở mép
  { clear(); flat(Sc); grain(noise); real(rel);
    const shade = (p, c, b, dy) => { q.save(); q.shadowColor = c; q.shadowBlur = b*U0*2; q.shadowOffsetX = FAR-light.x*.012*U0; q.shadowOffsetY = dy*U0; q.setTransform(U0, 0, 0, U0, O[0]-FAR, O[1]-Y0); q.fillStyle = '#000'; q.fill(p); q.restore(); }, f = st.shell ? null : leaf(st, n);
    if (f) for (const s of [-1, 1]) { shade(shape(s, f.all), 'rgba(58,26,20,.42)', .03, -.008); shade(shape(s, f.all), 'rgba(58,26,20,.3)', .009, -.003); } else shade(both([...NECK.shell(n), [n+.2, -.06], [n+.2, .6], [0, .6]]), 'rgba(58,26,20,.3)', .014, -.006);
    if (st.open) { const v = NECK.open(n); shade(torso(n, sh, 0, v), 'rgba(58,26,20,.3)', .018, .01); }
    A(skin.map((v, i) => v*wide2[i])); put(); }
  // áo: thêm bóng cằm, bóng tóc, nhiễu của ảnh
  { clear(); q.imageSmoothingQuality = 'high'; q.drawImage(coat, 0, 0, W, RH); coat.width = 0; q.globalCompositeOperation = 'source-atop'; q.save(); q.shadowColor = st.k === 'suit' ? 'rgba(20,18,30,.42)' : 'rgba(44,40,66,.36)'; q.shadowBlur = fw*.2; q.shadowOffsetX = FAR-light.x*fw*.05; q.shadowOffsetY = fw*.1; q.translate(-FAR, 0); q.fillStyle = '#000'; oval(q, 1, 0); q.fill(); q.restore();
    if (hairOn) { const c = alphaOf(Hf, w, h); q.save(); q.shadowColor = 'rgba(16,14,26,.5)'; q.shadowBlur = fw*.05; q.shadowOffsetX = FAR-light.x*fw*.02; q.shadowOffsetY = fw*.018; q.drawImage(c, -FAR, 0, W, RH); q.restore(); c.width = 0; } q.globalCompositeOperation = 'source-over'; grain(noise*.9); put(); }
  // mặt luôn ở trên áo (cúi đầu, cằm chạm cổ áo)
  clear(); q.drawImage(image, 0, -Y0); A(fc.map((v, i) => v*gar[i])); put();
  if (hairOn) { clear(); flat(Hc); real(Hf.map(v => step(.9, 1, v))); A(Hf.map((v, i) => v*wide2[i])); put(); }
  lay.width = 0; await pause();

  /* ---- mặt nạ trả về, cùng cỡ và cùng kiểu kênh với mặt nạ vào ---- */
  const sw = seg.width, sh2 = seg.height, seg2 = mk(sw, sh2), s2 = seg2.getContext('2d'); s2.drawImage(seg, 0, 0); let hair2 = null; const top = Math.ceil(Y0*sy)+1, rh = sh2-top;
  if (rh > 0) { const im = s2.getImageData(0, top, sw, rh), d = im.data; const pull = a => { const c = alphaOf(a, w, h), r = mask(sw, rh, x => { x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, Y0*sy-top, sw, RH*sy); }); c.width = 0; return r; }, hv = Hf.map((v, i) => Math.max(v, Hb[i]*(1-gar[i])*(1-skin[i]))), b = pull(bg), g2 = pull(gar), k = pull(skin), v = pull(hv), f = pull(fc);
    for (let i = 0; i < sw*rh; i++) { const R = d[i*4]/255, G1 = d[i*4+1]/255, sk = Math.max(Math.max(R*(1-b[i]), k[i])*(1-g2[i]), f[i])*(1-v[i]), al = Math.max(G1*(1-Math.min(1, b[i]*3)), g2[i], k[i], v[i]); d[i*4] = sk*255; d[i*4+1] = d[i*4+2] = al*255; d[i*4+3] = 255; } s2.putImageData(im, 0, top);
    if (hair && hair.width) { hair2 = mk(hair.width, hair.height); const c = hair2.getContext('2d'); c.drawImage(hair, 0, 0); if (hair.width === sw && hair.height === sh2) { const q2 = c.getImageData(0, top, sw, rh); for (let i = 0; i < sw*rh; i++) q2.data[i*4] = q2.data[i*4+2] = v[i]*255; c.putImageData(q2, 0, top); } } }
  return { canvas:out, seg:seg2, hair:hair2, info:{ n, sh, noise, light, hairBack:hasB, origin:O } };
}

/* hình nhỏ để bày nút: nền nhạt, cổ người giả và áo */
function thumb(id, px = 96) {
  const st = styleOf(id) || LIST[0], k = 2, s = px*k, c = mk(s, s), x = c.getContext('2d'), U = s*.44, ox = s/2, oy = s*.33, n = st.lady ? .34 : .37; x.fillStyle = '#e3e9f0'; x.fillRect(0, 0, s, s);
  x.setTransform(U, 0, 0, U, ox, oy); const p = inside(st, n); if (p) { x.fillStyle = '#a9afba'; x.fill(p); } const g = x.createLinearGradient(0, -.8, 0, .2); g.addColorStop(0, '#c99c80'); g.addColorStop(.5, '#dfb196'); g.addColorStop(1, '#d3a488'); x.fillStyle = g; x.fill(column(st, n)); x.setTransform(1, 0, 0, 1, 0, 0);
  const a = draw(st, s, s, { U, ox, oy }, n, st.lady ? 1.06 : 1.1, { x:-.4, r:0, gain:1 }); x.drawImage(a, 0, 0); a.width = 0; const o = mk(px, px), y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, px, px); c.width = 0; return o;
}
window.Outfit = { LIST:LIST.map(({ id, name, group, sw }) => ({ id, name, group, sw })), thumb, compose, check, MAXTURN, MAXROLL };
})();
