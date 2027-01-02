/* Biến điểm nhận diện (478 điểm mặt, 33 điểm người) thành: lệnh nắn hình, mặt nạ, lớp trang điểm. */
(function () {
'use strict';
const OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const LIP_OUT = [61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146];
const LIP_IN = [78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95];
const BROWS = [[70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276]];
/* mỗi mắt đi từ khoé ngoài vào khoé trong */
const EYES = [
  { up:[33,246,161,160,159,158,157,173,133], low:[33,7,163,144,145,153,154,155,133], ring:[130,247,30,29,27,28,56,190,243], bag:[226,31,228,229,230,231,232,233,244], top:159, bot:145, iris:468, irisE:[469,471], brow:105, bag0:33 },
  { up:[263,466,388,387,386,385,384,398,362], low:[263,249,390,373,374,380,381,382,362], ring:[359,467,260,259,257,258,286,414,463], bag:[446,261,448,449,450,451,452,453,464], top:386, bot:374, iris:473, irisE:[474,476], brow:334 },
];
const FOREHEAD = [54,103,67,109,10,338,297,332,284,300,293,334,296,336,9,107,66,105,63,70];
const TOP = [127,162,21,54,103,67,109,10,338,297,332,284,251];
const FOLDS = [[129,203,206,216,212],[358,423,426,436,432],[61,57,202],[291,287,422]];

const sub = (a, b) => [a[0]-b[0], a[1]-b[1]], add = (a, b, k = 1) => [a[0]+b[0]*k, a[1]+b[1]*k], mid = (a, b, t = .5) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
const len = a => Math.hypot(a[0], a[1]), dist = (a, b) => len(sub(a, b));

function frame(face, w, h) {
  const P = face.map(p => [p[0] * w, p[1] * h]);
  // trục mặt: trung bình của đường mắt và đường trán-cằm
  const e = sub(P[263], P[33]), a = sub(P[152], P[10]), d = [e[0]+a[1], e[1]-a[0]], L = len(d) || 1, u = [d[0]/L, d[1]/L], v = [-u[1], u[0]];
  const fh = dist(P[10], P[152]); return { P, u, v, fw: Math.max(dist(P[234], P[454]), fh*.7), fh };
}
/* [tâm x,y | bán kính x,y | cos, sin | co giãn kx,ky | dịch vx,vy] — kx>0 là thu nhỏ */
const pack = (c, rx, ry, u, kx, ky, vx, vy) => [c[0], c[1], rx, ry, u[0], u[1], 0, 0, kx, ky, vx, vy];
function collector(u) {
  const list = [];
  return { list,
    scale(c, rx, ry, kx, ky, ax = u) { if (kx || ky) list.push(pack(c, rx, ry, ax, kx, ky, 0, 0)); },
    move(c, rx, ry, vx, vy, ax = u) { if (vx || vy) list.push(pack(c, rx, ry, ax, 0, 0, vx, vy)); } };
}

/* ---------- nâng mũi ----------
   Sống mũi, cánh, đầu mũi thon nhẹ, đầu mũi hơi hất, thêm bóng hai bên và vệt sáng trên sống mũi.
   Kính che sống mũi thì tìm gọng ngay trên ảnh; chỗ đó đứng yên và không tô, phần mũi lộ ra vẫn đủ độ. */
const noseSeen = new WeakMap();
/* gọi khi ảnh đổi; việc tìm gọng chỉ chạy khi thanh được dùng */
function seeNose(src, faces, seg) { for (const f of faces) noseSeen.set(f, { src, seg }); }
function glassesOf(face) { const q = noseSeen.get(face); if (!q) return null; if (q.src) { let r = null; try { r = findGlasses(face, q.src, q.seg); } catch (e) { console.warn(e); } q.got = r; q.src = q.seg = null; } return q.got; }
/* hệ trục của mũi: gốc ở gốc mũi, dọc theo sống mũi thật; turn > 0 là bên phải ảnh bị khuất */
function noseAxis(P, u) {
  const d = sub(P[5], P[168]), l = len(d) || 1, a = [d[0]/l, d[1]/l], X = p => (p[0]-P[168][0])*u[0]+(p[1]-P[168][1])*u[1], xs = [-X(P[234]), X(P[454])].map(q => Math.max(0, q));
  return { a, b:[a[1], -a[0]], nl:dist(P[168], P[4]), nw:dist(P[129], P[358]), xs, turn:(xs[0]-xs[1])/(xs[0]+xs[1] || 1) };
}
function findGlasses(face, src, seg) {
  const W = src.width, H = src.height, F0 = frame(face, W, H), k = Math.min(1, 160/F0.fw), box = [0, 1].map(c => { const q = [70, 300, 105, 334, 234, 454, 212, 432, 2].map(i => F0.P[i][c]), m = F0.fw*.04; return [Math.floor(Math.min(...q)-m), Math.ceil(Math.max(...q)+m)]; });
  const X0 = box[0][0], Y0 = box[1][0], bw = box[0][1]-X0, bh = box[1][1]-Y0, w = Math.round(bw*k), h = Math.round(bh*k); if (w < 24 || h < 16) return null;
  const pix = im => { const c = mk(w, h), x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; const q = im.width/W, r = im.height/H; x.drawImage(im, X0*q, Y0*r, bw*q, bh*r, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; c.width = 0; return d; };
  const D = pix(src), G = seg && pix(seg), P = F0.P.map(p => [(p[0]-X0)*w/bw, (p[1]-Y0)*h/bh]), fw = F0.fw*w/bw, { a, b, nl, nw, turn } = noseAxis(P, F0.u), N = w*h;
  const L = new Float32Array(N), C = new Float32Array(N*3); for (let i = 0; i < N; i++) { const [r, g, q] = [D[i*4], D[i*4+1], D[i*4+2]], t = r+g+q+6; L[i] = (.299*r+.587*g+.114*q+2)/255; C[i*3] = r/t; C[i*3+1] = g/t; C[i*3+2] = q/t; }
  // màu da mẫu lấy riêng ở hai má, vì đèn có thể chỉ sáng một bên; mỗi bên thử ba chỗ, lấy chỗ sáng nhất vì mắt kính to che cả má
  const patch = p => { const V = [], r = fw*.035; for (let y = Math.ceil(p[1]-r); y <= p[1]+r; y++) for (let x = Math.ceil(p[0]-r); x <= p[0]+r; x++) if (x >= 0 && y >= 0 && x < w && y < h) V.push(y*w+x); if (!V.length) return null; V.sort((m, n) => L[m]-L[n]); const m = V[V.length>>1]; return { l:L[m], c:[C[m*3], C[m*3+1], C[m*3+2]], x:p[0] }; };
  // khẩu trang, khăn che mũi: mũi, má và môi đều nhạt màu hơn hẳn da trán thì để yên cả mũi
  const warm = i => { const [x, y] = [0, 1].map(c => Math.max(1, Math.min((c ? h : w)-2, Math.round(P[i][c])))); let r = 0, q = 0, t = 0; for (let n = -1; n < 2; n++) for (let m = -1; m < 2; m++) { const j = ((y+n)*w+x+m)*4; r += D[j]; q += D[j+2]; t += D[j]+D[j+1]+D[j+2]+6; } return (r-q)/t; };
  const fore = [151, 9, 108, 337].map(warm).sort((m, n) => m-n)[1], pale = L => L.filter(i => warm(i) < fore*.6).length > L.length*.6;
  if (fore > .02 && [[4, 5, 195, 45, 275], [205, 425, 50, 280], [0, 17, 37, 267, 84, 314]].every(pale)) return { off:true };
  const ref = [[205, 206, 212], [425, 426, 432]].map(q => q.map(i => patch(P[i])).reduce((m, n) => n && (!m || n.l > m.l) ? n : m, null));
  if (!ref[0] && !ref[1]) return null; const [A, B] = [ref[0] || ref[1], ref[1] || ref[0]], low = Math.min(A.l, B.l), S = new Float32Array(N), T = new Float32Array(N), raw = new Uint8Array(N), thin = new Uint8Array(N), near = new Uint8Array(N), px = (x, y) => (Math.max(0, Math.min(h-1, y))*w+Math.max(0, Math.min(w-1, x)))*4, at = (x, y) => L[px(x, y)/4];
  // mắt, mày để trần cũng tối: để riêng, chỉ tính khi đã chắc là có kính
  const E = mk(w, h), z = E.getContext('2d', { willReadFrequently:true }); z.lineWidth = fw*.035; z.lineJoin = 'round'; EYES.forEach((e, i) => [hull([...e.ring, ...e.up, ...e.low].map(j => P[j])), hull(BROWS[i].map(j => P[j]))].forEach(q => { poly(z, q); z.fill(); z.stroke(); })); const eye = z.getImageData(0, 0, w, h).data; E.width = 0;
  // độ rõ của vạch: màu khác da cùng một kiểu ở cả hai phía sát bên; bóng của mũi chuyển màu từ từ nên không tính
  const both = (i, A, B) => { let n = 0, m = 0, d = 0; for (let c = 0; c < 3; c++) { const f = D[i*4+c]-D[A+c], g = D[i*4+c]-D[B+c]; n += f*f; m += g*g; d += f*g; } return d > .6*Math.sqrt(n*m) ? Math.sqrt(Math.min(n, m)) : 0; };
  const e = Math.max(2, Math.round(fw*.024)), DIR = [[e, 0], [0, e], [Math.round(e*.7), Math.round(e*.7)], [Math.round(e*.7), -Math.round(e*.7)]];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const dx = x+.5-P[168][0], dy = y+.5-P[168][1], s = S[i] = (dx*a[0]+dy*a[1])/nl, t = T[i] = (dx*b[0]+dy*b[1])/nw; if (s > 1.25) continue; const wing = s > .6 && Math.abs(t) < .68; if (wing && s > 1 && Math.abs(t) > .42 && L[i] < low*.45) near[i] = 1; if (wing && (s > 1 || s > .85 && Math.abs(t) < .25)) continue; // cánh mũi, lỗ mũi
    const m = unit((x-A.x)/(B.x-A.x || 1)), l0 = A.l+(B.l-A.l)*m, l = L[i]; let dc = 0; for (let c = 0; c < 3; c++) dc += Math.abs(C[i*3+c]-A.c[c]-(B.c[c]-A.c[c])*m);
    const cool = C[i*3+2] > C[i*3]+.03 && A.c[0] > A.c[2]+.04 && B.c[0] > B.c[2]+.04; if (wing && s < 1 && (cool || dc > .11 && l < l0*1.05)) near[i] = 1;
    let on = l < low*.45 || !wing && ( l < l0*.6 || l < l0*.7 && dc > .06 || l < l0*1.05 && dc > .11 || s < .35 && dc > .13 || cool || G && G[i*4] < 80 && G[i*4+3] > 200);
    // gọng mảnh: vạch tối hơn hay khác màu da ở cả hai phía; mép bóng đổ thì chỉ sáng hơn một phía
    if (!on && !wing && s < .8) for (const [p, q] of DIR) if (l < .87*Math.min(at(x+p, y+q), at(x-p, y-q))) { on = true; break; } else { const A = px(x+p, y+q), B = px(x-p, y-q); let n = 0, m = 0, d = 0; for (let c = 0; c < 3; c++) { const f = D[i*4+c]-D[A+c], g = D[i*4+c]-D[B+c]; n += f*f; m += g*g; d += f*g; } if (d > .7*Math.sqrt(n*m) && Math.min(n, m) > (l0*255*.17)**2) { on = true; break; } }
    if (on) raw[i] = wing ? 3 : eye[i*4+3] > 60 ? 2 : 1; }
  const N0 = a, need = Math.max(7, low*255*.04); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (S[i] > -.6 && S[i] < 1.4 && (S[i] < .82 || Math.abs(T[i]) > (S[i] < 1.1 ? 0 : .62)) && eye[i*4+3] < 60) for (const [p, q] of [[2, 0], [0, 2], [2, 2], [2, -2]]) { const a = Math.sign(-q), b = Math.sign(p); if (S[i] < .82 && Math.abs(T[i]) < .22 && Math.abs(a*N0[0]+b*N0[1]) > .85*Math.hypot(a, b)) continue; const u = Math.sign(p), v = Math.sign(q), f = (n, m) => both(px(x+a*n+u*m, y+b*n+v*m)/4, px(x+a*n+p, y+b*n+q), px(x+a*n-p, y+b*n-q)), end = n => Math.max(f(n, 0), f(n, 1), f(n, -1)) > need*.6; if (f(0, 0) > need && end(3) && end(-3)) { thin[i] = S[i] > .82 && Math.abs(T[i]) < .62 ? 2 : 1; break; } }
  const grow = (M, r) => { let Q = M; for (let n = 0; n < r; n++) { const R = Q.slice(); for (let y = 1; y < h-1; y++) for (let x = 1; x < w-1; x++) { const i = y*w+x; if (!Q[i] && (Q[i-1] || Q[i+1] || Q[i-w] || Q[i+w])) R[i] = 1; } Q = R; } return Q; };
  const spread = (M, seeds) => { const R = new Uint8Array(N), st = []; for (const i of seeds) if (M[i] && !R[i]) { R[i] = 1; st.push(i); } while (st.length) { const i = st.pop(), x = i%w; for (const j of [x ? i-1 : -1, x < w-1 ? i+1 : -1, i-w, i+w]) if (j >= 0 && j < N && M[j] && !R[j]) { R[j] = 1; st.push(j); } } return R; };
  // gọng mảnh, sáng màu hay đeo trễ: vạch bắc ngang sống mũi, nối ra vành kính cao ở cả hai bên
  let line = null; { const q = [], Z = thin.slice(); let parts = 0, sum = 0; for (let i = 0; i < N; i++) if (Z[i] && i%w > w*.12 && i%w < w*.88) { const st = [i]; Z[i] = 0; parts++; while (st.length) { const j = st.pop(); sum++; for (const d of [1, w-1, w, w+1]) for (const n of [j-d, j+d]) if (Z[n]) { Z[n] = 0; st.push(n); } } }
    // tàn nhang cho ra rất nhiều mẩu vụn, gọng kính thì ít mẩu mà dài
    if (parts < fw*.5 && sum > parts*3) for (let i = 0; i < N; i++) if (thin[i] && Math.abs(T[i]) < .12 && S[i] > -.45) q.push(i);
    if (q.length) { const c = spread(grow(thin.map((v, i) => v || raw[i] === 1 ? 1 : 0), 3), q), z = [[9, -9, 0], [9, -9, 0]]; let mid0 = -9; for (let i = 0; i < N; i++) { if (c[i] && (thin[i] || raw[i]) && S[i] < .82 && Math.abs(T[i]) < .12) mid0 = Math.max(mid0, S[i]); if (c[i] && thin[i] === 1) { const t = Math.abs(T[i]), v = z[T[i] > 0 ? 1 : 0]; v[2] = Math.max(v[2], t); if (t > .25) { v[0] = Math.min(v[0], S[i]); v[1] = Math.max(v[1], S[i]); } } } if (mid0 > .24 && z.some(v => v[1]-v[0] > .35 && v[2] > .7) && z.every(v => v[2] > Math.max(.12, .3-Math.abs(turn)*.6))) line = c;
      // gọng rất nhạt nên đứt quãng: có cầu ngang sống mũi và đủ nhiều vạch ở cả hai má thì cũng là kính
      else if (mid0 > .24 && z.every(v => v[2] > .15)) { const m = [0, 0], side = i => thin[i] === 1 && Math.abs(T[i]) > .35 && Math.abs(T[i]) < 1.5 && S[i] > 0; for (let i = 0; i < N; i++) if (side(i)) m[T[i] > 0 ? 1 : 0]++; if (Math.min(...m) > fw*.12 && m[0]+m[1] > fw*.35) { line = c; for (let i = 0; i < N; i++) if (side(i)) c[i] = 1; } }
      if (line) { const s = []; for (let i = 0; i < N; i++) if (c[i] && thin[i] === 1) s.push(i); line = spread(grow(thin.map(v => v ? 1 : 0), 1), s); if (mid0 > .5) for (let i = 0; i < N; i++) if (thin[i] === 2 && S[i] < 1.02 && Math.abs(T[i]) < .5) line[i] = 1; /* đệm mũi của kính đeo trễ */ } } }
  // kính luôn có cầu bắc ngang sống mũi và vươn ra hai bên; nếp nhăn, nốt ruồi thì không. Không thấy cầu (gọng cùng màu da) thì xem chỗ dưới hai mắt có bị che không
  let seeds = [], l = 0, r = 0; for (let i = 0; i < N; i++) if (raw[i] === 1 && Math.abs(T[i]) < .12 && S[i] > -.45 && S[i] < .62) seeds.push(i);
  if (seeds.length) { const first = spread(grow(raw.map(v => v && v < 3 ? 1 : 0), 1), seeds); for (let i = 0; i < N; i++) if (first[i] && raw[i]) { l = Math.min(l, T[i]); r = Math.max(r, T[i]); } }
  if (l > -.33 || r < .33) { const n = [0, 0], m = [0, 0]; seeds = []; for (let i = 0; i < N; i++) { const t = Math.abs(T[i]), q = T[i] > 0 ? 1 : 0; if (S[i] > .2 && S[i] < .6 && t > .45 && t < 1) { n[q]++; if (raw[i]) { m[q]++; seeds.push(i); } } } if (m[0] < n[0]*.35 || m[1] < n[1]*.35 || !n[0] || !n[1]) { if (!line) return null; seeds = []; } }
  if (line) for (let i = 0; i < N; i++) if (line[i] && thin[i]) { raw[i] = raw[i] || 1; seeds.push(i); }
  // mắt kính nâu trên da nâu: chỗ cùng màu với chóp mũi là da, không phải kính
  const nose = patch(P[4]), skin = i => nose && !thin[i] && Math.abs(T[i]) < (S[i] > .75 ? .75 : .5) && L[i] > nose.l*.75 && L[i] > low*.45 && Math.abs(C[i*3]-nose.c[0])+Math.abs(C[i*3+1]-nose.c[1])+Math.abs(C[i*3+2]-nose.c[2]) < .05;
  for (let i = 0; i < N; i++) if (near[i] && !raw[i] && !skin(i)) raw[i] = 3;
  const all = spread(grow(raw.map(v => v ? 1 : 0), 2), seeds), M = new Uint8Array(N); let s0 = -.2; const side = turn > 0 ? -1 : 1; for (let i = 0; i < N; i++) if (all[i] && raw[i]) { M[i] = 1; if (T[i]*side > -.02 && T[i]*side < .1 && S[i] < (line ? .82 : .62)) s0 = Math.max(s0, S[i]); }
  s0 = Math.min(s0, line ? .7 : .45);
  // phần mắt kính trong nằm lọt giữa gọng
  const shut = grow(M, 1), open = shut.map(v => v ? 0 : 1), rim = []; for (let x = 0; x < w; x++) rim.push(x, N-w+x); for (let y = 0; y < h; y++) rim.push(y*w, y*w+w-1); const out = spread(open, rim); for (let i = 0; i < N; i++) if (!out[i]) M[i] = 1;
  // kính râm: lỗ mũi, mảng bóng nằm rời trên mũi không phải kính; vành dưới mắt kính tối thì lần theo cho đủ
  // tối: đen hẳn, hoặc xám đen trong khi da thì ngả vàng đỏ (kính đen trên da nâu)
  let shade = false; { const top = [], hole = [[98, 97], [327, 326]].map(q => mid(P[q[0]], P[q[1]])), dark = new Uint8Array(N), warmth = Math.min(A.c[0]-A.c[2], B.c[0]-B.c[2]), dim = i => L[i] < low*.45 || L[i] < low*1.15 && warmth > .06 && C[i*3]-C[i*3+2] < warmth*.45;
    let n = 0, m = 0; for (let i = 0; i < N; i++) if (S[i] > .1 && S[i] < .6 && Math.abs(T[i]) > .4 && Math.abs(T[i]) < 1) { n++; if (dim(i)) m++; }
    const black = shade = m > n*.6; for (let i = 0; i < N; i++) { const x = i%w+.5, y = (i/w|0)+.5, no = hole.some(p => Math.hypot(x-p[0], (y-p[1])*1.4) < nw*.24); dark[i] = !no && (dim(i) || M[i] && !(black && S[i] > .6)) ? 1 : 0; if (no) M[i] = 0; else if (M[i] && S[i] < .55 && S[i] > -.3) top.push(i); }
    const R = spread(dark, top), edge = black ? grow(R, 2) : R; for (let i = 0; i < N; i++) if (S[i] > .4 && S[i] < 1.7 && Math.abs(T[i]) < 1.5) M[i] = R[i] || M[i] && (edge[i] || line && !black) ? 1 : 0;
    // rãnh cánh mũi: một vệt hẹp, đứng rời ngay cạnh cánh mũi
    if (line && !black) { const Z = M.slice(); for (let i = 0; i < N; i++) if (Z[i]) { const st = [i], q = []; let ok = true, a = 9, b = -9; Z[i] = 0; while (st.length) { const j = st.pop(); q.push(j); if (S[j] < .75 || Math.abs(T[j]) < .25 || Math.abs(T[j]) > 1.2) ok = false; a = Math.min(a, T[j]); b = Math.max(b, T[j]); for (const d of [1, w-1, w, w+1]) for (const n of [j-d, j+d]) if (Z[n]) { Z[n] = 0; st.push(n); } } if (ok && b-a < .28) for (const j of q) M[j] = 0; } } }
  const wide = grow(M, 1), pts = []; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (wide[i] && (x+y)%2 === 0 && Math.abs(T[i]) < 1.5) pts.push([(X0+(x+.5)*bw/w)/W, (Y0+(y+.5)*bh/h)/H]);
  const c = mk(w, h), im = new ImageData(w, h), big = grow(M, 3), O = Float32Array.from(big); // nở ra rồi làm mềm mép để bóng tắt êm
  for (let n = 0; n < 2; n++) { const Q = O.slice(); for (let y = 1; y < h-1; y++) for (let x = 1; x < w-1; x++) { const i = y*w+x; let t = 0; for (const j of [-w, 0, w]) t += Q[i+j-1]+Q[i+j]+Q[i+j+1]; O[i] = t/9; } }
  for (let i = 0; i < N; i++) im.data[i*4+3] = O[i]*255; c.getContext('2d').putImageData(im, 0, 0);
  return { pts, s0, black:shade, mask:c, box:[X0/W, Y0/H, bw/W, bh/H] };
}
function liftOps(face, s, w, h, o) {
  const { P, u, v } = frame(face, w, h), { a, b, nl, nw, turn } = noseAxis(P, u), g = k => s[k] || 0, K = glassesOf(face), q = g('noseLift'), far = Math.max(-1, Math.min(1, turn*1.5))*.3;
  if (K && K.off) return;
  // các thanh mũi khác đã thu nhỏ rồi thì thu thêm ít lại
  const used = Math.max(0, -g('noseSize'))*.3+Math.max(0, -g('noseWing'))*.3+Math.max(0, -g('noseBridge'))*.3+Math.max(0, -g('noseTip'))*.25, z = q*(1.3-.3*q)*(1-.7*ease(used/.8));
  // mắt, môi, gọng kính đứng yên: vùng nắn co lại vừa đủ để không chạm tới
  const still = [...LIP_OUT, ...EYES.flatMap(E => [...E.up, ...E.low])].map(i => P[i]); if (K) for (const p of K.pts) still.push([p[0]*w, p[1]*h]);
  const fit = (c, rx, ry, ax, keep) => { const Q = [], w0 = x => (1-Math.min(1, x*x))**2; for (const p of still) { const d = sub(p, c), x = Math.abs(d[0]*ax[0]+d[1]*ax[1])/rx, y = (d[1]*ax[0]-d[0]*ax[1])/ry; if (x < 1 && Math.abs(y) < 1.6) Q.push([x, y]); }
    // keep: nửa bề ngang cần giữ tác dụng (cánh mũi); được dời tâm xuống chút để né mắt kính to
    let best = [0, 0, 0], m = 0; for (let n = 0; n < (keep ? 4 : 1); n++) for (let f = 1; f > .28; f -= .04) { let r = 1; for (const [x, y0] of Q) { const y = Math.abs(y0-n*.13); if (y < f) r = Math.min(r, x/Math.sqrt(1-y*y/f/f)); } const e = keep ? w0(Math.hypot(keep/(rx*r || 1), n*.13/f))*Math.sqrt(f) : r*f; if (e > m+1e-6) { m = e; best = [r, f, n*.13]; } }
    const q = Math.min(best[0], best[1]); return { c:add(c, [-ax[1], ax[0]], best[2]*ry), m, rx:rx*best[0], ry:ry*best[1], k:ease((q-.22)/.3), s:q }; };
  // thu ngang quanh một điểm lệch về bên khuất, nên bên khuất gần như đứng yên
  const slim = (c, rx, ry, kx, ky, ax, keep) => { const e = fit(c, rx, ry, ax, keep); kx *= Math.min(1.5, (rx/e.rx)**1.5); if (e.k > .01 && e.rx > 1 && e.ry > 1) o.list.push(pack(e.c, e.rx, e.ry, ax, kx*z*e.k, ky*z*e.k, far*nw*kx*z*e.k, 0)); return e.m*e.k; };
  const push = (c, rx, ry, x, y) => { const e = fit(c, rx, ry, u); if (e.k > .01 && e.rx > 1 && e.ry > 1) o.move(c, e.rx, e.ry, x*e.s*e.k, y*e.s*e.k); };
  const top = K ? unit(K.s0) : 0, t = (top+1)/2;
  slim(add(P[168], sub(P[4], P[168]), t), nw*.72, nl*.72*(1-top*.6), .2, 0, b);
  if (K) { lowNose(P, u, v, nw, turn, far, z, K, w, h, o, 1-.6*unit(g('noseLen'))); return; }
  slim(mid(P[129], P[358]), nw*.98, nw*.6, .24, 0, u, nw*.5);
  slim(P[4], nw*.55, nw*.5, .13, .03, u);
  // đầu mũi hất lên một chút, chân mũi xuống một chút nên mũi trông dài và cao hơn; mặt quay nghiêng thì đầu mũi nhô ra phía trước
  push(P[4], nw*.5, nw*.42, Math.max(-1, Math.min(1, turn*1.4))*nw*.045*z, -nw*.032*z);
  push(P[2], nw*.55, nw*.42, 0, nw*.05*z*(1-.6*unit(g('noseLen'))));
}
/* Đeo kính: phần mũi lộ ra chỉ là một dải hẹp giữa vành kính và môi, mặt quay nghiêng thì vành kính sát ngay cánh mũi.
   Thử nhiều cỡ vùng nắn, lấy vùng cho mũi đổi nhiều nhất mà kính, môi, má, viền mặt vẫn nằm trong mức xê dịch không thấy được. */
function lowNose(P, u, v, nw, turn, far, z, K, w, h, o, down) {
  const key = [w, h, P[98], P[327], P[4], P[0]].join(); if (!K.low || K.low.key !== key) K.low = { key, ops:findLow(P, u, v, nw, turn, far, K.pts.map(p => [p[0]*w, p[1]*h])) }; K.gain = K.low.ops.gain;
  K.low.ops.forEach((q, i, L) => { const k = z*(i === L.length-1 ? down : 1); o.list.push(q.map((e, n) => n > 7 ? e*k : e)); });
}
function findLow(P, u, v, nw, turn, far, glass) {
  const ops = [];
  const c0 = mid(P[98], P[327]), at = p => { const d = sub(p, c0); return [(d[0]*u[0]+d[1]*u[1])/nw, (d[0]*v[0]+d[1]*v[1])/nw]; }, still = [], tip = at(P[4]);
  const hold = (p, t) => { const q = at(p); if (Math.abs(q[0]) < 1.6 && q[1] > -1.4 && q[1] < .9) still.push([q[0], q[1], t]); };
  for (const p of glass) hold(p, .005); for (const i of LIP_OUT) hold(P[i], .002); for (const i of [50, 280, 205, 425]) hold(P[i], .008); for (const i of [203, 423]) hold(P[i], .04);
  // viền má bên khuất; mũi nhô ra khỏi viền thì bỏ qua đoạn đó
  OVAL.forEach((i, n) => { const j = OVAL[(n+1)%OVAL.length]; for (let t = 0; t < 1; t += .25) { const p = mid(P[i], P[j], t), q = at(p); if (Math.hypot(q[0]-tip[0], q[1]-tip[1]) > .3) hold(p, .004); } });
  // kx: thu ngang quanh điểm x0; mx, my: dời
  const put = (gain, C, RX, RY, kx, x0, mx, my) => { let best = null, top = 0;
    for (const cx of C[0]) for (const cy of C[1]) for (const rx of RX) for (const ry of RY) { const zx = x0-cx, D = (x, y) => { const X = x-cx, Y = y-cy, t = (X/rx)**2+(Y/ry)**2; return t < 1 ? (1-t)**2*Math.hypot((X-zx)*kx-mx, my) : 0; };
      const E = gain.map(p => D(p[0], p[1])); if (E.reduce((t, e) => t+Math.min(.085, e), 0) <= top) continue;
      // không dồn ảnh lại quá gắt, không kéo quá mức của mũi không đeo kính
      let a = 1, q = 0, m = 0; if (kx) for (let i = -12, l = 0; i <= 12; i++) { const X = i/12*rx, f = (1-(i/12)**2)**2*((X-zx)*kx-mx); if (i > -12) q = Math.max(q, (l-f)/rx*12); m = Math.max(m, Math.abs(f)); l = f; } if (q*a > .34) a = .34/q; if (m*a > .23*ry) a = .23*ry/m;
      const sum = () => E.reduce((t, e) => t+Math.min(.085, e*a), 0); if (sum() <= top) continue;
      for (const p of still) { const d = D(p[0], p[1]); if (d*a > p[2]) a = p[2]/d; } const e = sum(); if (e > top) { top = e; best = [cy, rx, ry, a, cx]; } }
    if (!best) return 0; const [cy, rx, ry, a, cx] = best, k = a; ops.push(pack(add(add(c0, u, cx*nw), v, cy*nw), rx*nw, ry*nw, u, kx*k, 0, ((x0-cx)*kx+mx)*nw*k, my*nw*k)); return top/gain.length; };
  const side = Math.sign(turn), wing = [129, 129, 64, 48, 98, 358, 358, 294, 278, 327].map(i => at(P[i]));
  const got = put(wing, [[0, -.12*side, -.24*side, -.36*side], [-.28, -.2, -.13, -.06, .02]], [.45, .6, .75, .9, 1.05], [.3, .34, .38, .43, .5, .6], .3, far, 0, 0);
  // vành kính trùm sát cánh mũi: chỉ còn kéo nhẹ từng bên lỗ mũi vào giữa
  if (got < .03) for (const i of [98, 327]) { const c = at(P[i]), d = sub(at(P[2]), c), k = .16*(1-got/.03); put([c], [[c[0]], [c[1], c[1]+.06]], [.28, .34], [.24, .3], 0, 0, d[0]*k, d[1]*k); }
  put([tip], [[tip[0]*.8, tip[0]*.5], [tip[1], tip[1]+.08, tip[1]+.16]], [.32, .42, .52], [.28, .36, .44], .12, tip[0], Math.max(-1, Math.min(1, turn*1.4))*.03, -.045);
  put([at(P[2])], [[at(P[2])[0]], [-.08, 0, .06]], [.45, .55], [.26, .34, .42], 0, 0, 0, .05);
  ops.gain = got; return ops;
}
/* bóng hai bên sống mũi và vệt sáng trên sống, đầu mũi; đã dùng "Sống mũi", "Bắt sáng mũi" của Tạo khối thì phần này nhẹ lại */
function liftLight(x, face, s) {
  const W = x.canvas.width, H = x.canvas.height, { P, u, v } = frame(face, W, H), { a, nl, nw, xs, turn } = noseAxis(P, u), g = k => Math.max(0, s[k] || 0), q = s.noseLift*(1.4-.4*s.noseLift), K = glassesOf(face), all = xs[0]+xs[1] || 1; if (K && K.off) return;
  const I = [168, 6, 197, 195, 5, 4, 2, 129, 358].map(i => P[i]), [bx, by] = [0, 1].map(c => [Math.floor(Math.min(...I.map(p => p[c]))-nw*.6), Math.ceil(Math.max(...I.map(p => p[c]))+nw*.6)]), X0 = Math.max(0, bx[0]), Y0 = Math.max(0, by[0]), w = Math.min(W, bx[1])-X0, h = Math.min(H, by[1])-Y0; if (w < 2 || h < 2) return;
  const c = mk(w, h), m = c.getContext('2d'); m.translate(-X0, -Y0); m.globalCompositeOperation = 'lighter';
  // đeo kính râm thì chỉ còn chóp và cánh mũi để thấy, nên ở đó rõ hơn; dáng mũi không đổi mấy thì giữ độ sáng thường, kẻo thành đốm
  if (K && K.gain == null) liftOps(face, { noseLift:1 }, W, H, collector(u));
  const more = K && K.black ? ease(unit((K.gain-.01)/.02)) : 0, lo = 1+.45*more*(K ? Math.max(unit(K.s0/.45), unit(Math.abs(turn)*1.6)) : 0), sh = q*.42*lo*(1-.85*g('cNose')), hi = q*.46*lo*(1-.85*g('hNose')), lay = (n, a, b, d) => a > .004 && soft(m, n ? `rgb(0,${Math.round(a*255)},0)` : `rgb(${Math.round(a*255)},0,0)`, b, d);
  [[193, 174, 236, 198], [417, 399, 456, 420]].forEach((Q, n) => { const k = ease((xs[n]/all-.1)/.3), L = [[168, .8], [195, .85], [5, .85], [4, .7]].map(([i, t], j) => mid(P[i], P[Q[j]], t));
    lay(0, sh*k, nw*.1, z => ribbon(z, L, [nw*.06, nw*.15, nw*.17, nw*.12, nw*.02]));
    if (more) lay(0, sh*k*.6*more, nw*.07, z => ribbon(z, [[198, .75], [64, .62], [98, .7]].map(([i, t]) => mid(P[4], P[n ? { 198:420, 64:294, 98:327 }[i] : i], t)), [nw*.05, nw*.1, nw*.03])); });
  lay(1, hi, nw*.06, z => ribbon(z, [mid(P[168], P[6], .4), P[6], P[197], P[195], P[5]], [nw*.02, nw*.09, nw*.11, nw*.11, nw*.06]));
  lay(1, hi*.8, nw*.06, z => { z.beginPath(); z.ellipse(...add(P[4], v, -nw*.03), nw*.085, nw*.075, 0, 0, 7); z.fill(); });
  if (K) { m.globalCompositeOperation = 'destination-out'; const p = add(P[168], a, nl*K.s0), e = add(p, a, nl*.2), G = m.createLinearGradient(...p, ...e); for (let i = 0; i <= 8; i++) G.addColorStop(i/8, `rgba(0,0,0,${1-ease(i/8)})`); m.fillStyle = G; m.fillRect(X0, Y0, w, h);
    m.imageSmoothingQuality = 'high'; m.drawImage(K.mask, K.box[0]*W, K.box[1]*H, K.box[2]*W, K.box[3]*H); }
  x.drawImage(c, X0, Y0); c.width = 0;
}
/* cười mỉm: cả đường môi uốn thành một cung theo trục miệng. Khoé lên và hơi ra ngoài, tắt dần về giữa môi, má cạnh khoé lên theo.
   Mỗi bên tính theo bề ngang nhìn thấy của nửa miệng đó, nên mặt quay nghiêng thì bên khuất tự nhẹ lại. Miệng mở thì làm ít để răng không lệch. */
function smileOps(P, s, mw, o, tilt = 0) {
  const d = sub(P[291], P[61]), l = len(d) || 1, ax = [d[0]/l, d[1]/l], n = [-ax[1], ax[0]], c = mid(P[13], P[14]), open = ease((dist(P[13], P[14])/mw-.03)/.11);
  const q = s*(.6+.4*Math.abs(s))*(s > 0 ? 1 : .6)*(1-.6*open), at = (x, y) => add(add(c, ax, x), n, y);
  for (const [i, z] of [[61, -1], [291, 1]]) { const e = sub(P[i], c), X = Math.max(0, z*(e[0]*ax[0]+e[1]*ax[1])), y = e[0]*n[0]+e[1]*n[1], h = Math.max(X, mw*.27), A = q*Math.min(X, mw*.55)*.16*(q > 0 ? 1-.5*unit(tilt*z) : 1); // khoé đã được nghiêng lên thì cười thêm ít lại, không thì môi gợn
    o.move(at(z*h*1.3, y), h*1.2, h*1.15, z*A*.42, -A, ax);
    o.move(at(z*h*1.5, y-h*.95), h*1.05, h*.95, 0, -A*.3, ax); }
  if (q > 0) o.scale(c, mw*.7, mw*.36, 0, q*.1*(1-open), ax);
}
function faceOps(face, s, w, h, faces = []) {
  const { P, u, v, fw, fh } = frame(face, w, h), o = collector(u), g = k => s[k] || 0;
  const c = mid(P[10], P[152]);
  // cỡ mặt: thu vùng nắn lại khi có mặt khác ở sát bên, để không làm méo người bên cạnh
  if (g('faceSize')) { let m = 1; for (const f of faces) if (f !== face) for (const i of OVAL) { const x = f[i][0]*w-c[0], y = f[i][1]*h-c[1]; m = Math.min(m, Math.hypot((x*u[0]+y*u[1])/(fw*1.15), (x*v[0]+y*v[1])/(fh*1.05))); }
    m = Math.max(.61, m); o.scale(c, fw*1.15*m, fh*1.05*m, -g('faceSize')*.24, -g('faceSize')*.24); }
  o.move(P[152], fw*.42, fh*.22, 0, g('chinLen')*fh*.07);
  // nọng cằm: kéo phần dưới cằm lên và gom vào, giữ nguyên đầu cằm; mặt quay nghiêng thì gom hai bên ít lại để viền cổ không bị gợn
  if (g('dchin')) { const q = g('dchin')*(1-chinMore(g('dchin'), face))*reach(face, w, h), z = .2+.8*facing(face, w, h); o.move(add(P[152], v, fh*.16), fw*.6, fh*.22, 0, -q*fh*.065); o.move(P[152], fw*.35, fh*.09, 0, q*fh*.0145);
    for (const [i, d] of [[150, 1], [379, -1]]) o.move(add(add(P[i], v, fh*.1), u, -d*fw*.14), fw*.24, fh*.11, d*q*z*fw*.05, 0); }
  o.move(P[10], fw*.6, fh*.26, 0, -g('forehead')*fh*.07);
  // mũi
  const nw = dist(P[129], P[358]);
  o.scale(mid(P[4], P[2]), nw*1.05, nw*.9, -g('noseSize')*.3, -g('noseSize')*.3);
  o.scale(mid(P[129], P[358]), nw*1.05, nw*.75, -g('noseWing')*.38, 0);
  o.scale(P[195], nw*.75, dist(P[168], P[4])*.75, -g('noseBridge')*.4, 0);
  o.move(P[2], nw*.95, nw*1.0, 0, g('noseLen')*nw*.2);
  o.scale(P[168], nw*.7, nw*.55, -g('noseRoot')*.36, 0);
  o.scale(P[4], nw*.62, nw*.55, -g('noseTip')*.34, -g('noseTip')*.22);
  if (g('noseLift') > 0) liftOps(face, s, w, h, o);
  // mắt
  EYES.forEach((E, i) => {
    const out = P[E.up[0]], inn = P[E.up[8]], ew = dist(out, inn), ec = mid(mid(out, inn), mid(P[E.top], P[E.bot])), side = i ? 1 : -1;
    o.scale(ec, ew*1.12, ew*.92, -g('eyeSize')*.32, -g('eyeSize')*.32);
    o.scale(ec, ew*1.05, ew*.72, 0, -g('eyeHeight')*.42);
    o.scale(ec, ew*1.12, ew*.8, -g('eyeWidth')*.3, 0);
    o.move(ec, ew*1.1, ew*.95, side*g('eyeDist')*ew*.13, 0);
    o.move(out, ew*.6, ew*.55, 0, -g('eyeTilt')*ew*.13);
    o.move(inn, ew*.35, ew*.35, -side*g('eyeInner')*ew*.09, g('eyeInner')*ew*.02);
    const ir = dist(P[E.irisE[0]], P[E.irisE[1]])/2;
    o.scale(P[E.iris], ir*2, ir*2, -g('iris')*.34, -g('iris')*.34);
    o.move(P[E.brow], ew*.95, ew*.42, 0, -g('brow')*ew*.13);
    o.move(P[E.brow], ew*.95, ew*.42, side*g('browDist')*ew*.1, 0);
    o.move(P[BROWS[i][0]], ew*.6, ew*.4, 0, -g('browTilt')*ew*.12);
  });
  // môi ("môi lật" = môi trên cong hất lên, môi dưới trề ra)
  const mw = Math.max(dist(P[61], P[291]), fw*.25), mc = mid(P[61], P[291]), roll = g('lipRoll');
  o.scale(mc, mw*1.0, mw*.8, -g('mouthSize')*.32, -g('mouthSize')*.32);
  o.scale(mc, mw*.95, mw*.5, -g('mouthWidth')*.32, 0);
  for (const [i, d, k] of [[0, -1, 'lipUpper'], [17, 1, 'lipLower']]) { o.move(P[i], mw*.62, mw*.18, 0, d*g(k)*mw*.06); o.move(P[i], mw*.62, mw*.18, 0, d*roll*mw*.05); }
  const bow = g('lipBow') + roll*.45;
  if (bow) { o.move(P[37], mw*.13, mw*.14, 0, -bow*mw*.034); o.move(P[267], mw*.13, mw*.14, 0, -bow*mw*.034); o.move(P[0], mw*.1, mw*.12, 0, bow*mw*.03); }
  if (g('balance')) balanceOps(face, g('balance'), w, h, o);
  // độ nghiêng: một khoé lên, một khoé xuống; giữa môi, mũi và cằm đứng yên. Kéo phải: khoé bên phải ảnh lên
  if (g('mouthTilt')) for (const [i, d] of [[61,1],[291,-1]]) { const q = d*g('mouthTilt')*mw*.085; o.move(P[i], mw*.62, mw*.5, 0, q); o.move(mid(P[i], mc), mw*.3, mw*.5, 0, -q*.2); } // lệnh sau giữ cho môi nghiêng thẳng, không uốn chữ S
  if (g('smile')) smileOps(P, g('smile'), mw, o, g('mouthTilt'));
  // cười thật thì mí dưới cũng nhấc nhẹ; mắt nhắm hay híp sẵn thì thôi
  if (g('smile') > 0) for (const [lo, up, a, b] of [[145,159,33,133], [374,386,362,263]]) { const e = dist(P[a], P[b]), open = dist(P[lo], P[up])/(e+1e-6), q = g('smile')**1.4*e*.05*Math.min(1, Math.max(0, (open-.14)/.12)); if (q) o.move(P[lo], e*.62, e*.26, 0, -q); }
  return o.list;
}

/* nọng cằm: nửa đầu thanh kéo làm như trước, nửa sau chuyển dần sang cách xoá hẳn (gom theo trường trơn và dựng lại sáng tối của cổ) */
const chinMore = (s, face) => s > 0 && !(fillCache.get(face) || {}).weak ? ease((s-.3)/.7) : 0; // mặt nào không dựng lại được sáng tối thì cả viền cũng giữ cách nhẹ
/* ---------- má, hàm, gò má, thái dương ----------
   Dời cả đường viền mặt theo một đường cong trơn thay vì đẩy từng điểm, nên không bị lõm hay gợn.
   Mỗi ô lưới chỉ nhớ nó thuộc đoạn viền nào và ở gần viền tới đâu; kéo thanh chỉ là cộng các thanh lại. */
const HALF = [[10,109,67,103,54,21,162,127,234,93,132,58,172,136,150,149,176,148,152], [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152]];
// [tâm, xuôi về trán, xuôi về cằm (theo thứ tự điểm trên viền) | độ dời vào trong]
const EDGE = { slim:[11.7, 6.2, 6, .09], jaw:[12.8, 6.2, 4.6, .082], vface:[13.8, 7.2, 4.2, .104], vline:[15, 4.4, 3, .078], cheek:[9.2, 6, 6, .05], temple:[5, 4.8, 5, -.046], chinSharp:[15.8, 3.6, 2.2, .062] };
/* "Tự nhiên" là một phần nhỏ của nhiều thanh cộng lại */
const NATURAL = { slim:.42, jaw:.3, vface:.4, vline:.12 };
const EK = Object.keys(EDGE), NE = EK.length, CELL = NE+4; let edgeCache = new WeakMap(), edgeLast = {};
// mức dời tối đa theo điểm trên viền: gò má ít, góc hàm nhiều nhất, về cằm lại giảm
const most = t => .045+.08*ease((t-5.5)/8.4)-.052*ease((t-13)/4);
const NOSE = [168, 129, 98, 2, 327, 358], unit = x => Math.max(0, Math.min(1, x)), ease = x => (x = unit(x), x*x*(3-2*x));
/* khoảng cách tới một đa giác, số âm khi ở trong */
function polyDist(Q, x, y) {
  let m = 1e18, c = false;
  for (let i = 0, j = Q.length-1; i < Q.length; j = i++) { const a = Q[j], b = Q[i], ex = b[0]-a[0], ey = b[1]-a[1], t = unit(((x-a[0])*ex+(y-a[1])*ey)/(ex*ex+ey*ey || 1)), dx = x-a[0]-ex*t, dy = y-a[1]-ey*t; m = Math.min(m, dx*dx+dy*dy);
    if ((a[1] > y) !== (b[1] > y) && x < a[0]+ex*(y-a[1])/ey) c = !c; }
  return c ? -Math.sqrt(m) : Math.sqrt(m);
}
/* mỡ dưới hàm: cả dải ngay dưới viền hàm được đẩy chéo lên theo hàm về phía tai; đậm nhất ở giữa hàm, tắt trước dái tai và đầu cằm */
const JOWL = [13.4, 3.4, 3.1, .074];
/* mức đẩy theo khoảng cách tới viền (phần bề ngang mặt): mạnh nhất ngay dưới viền, xuống cổ thì tắt êm và đủ xa để nếp gấp dưới mảng mỡ cũng lên theo, vào trong má thì tắt nhanh */
const tuck = (d, inside) => inside ? .62*(1-ease(d/.2)) : (.62+.38*ease(d/.1))*(1-ease((d-.12)/.36));
/* chỗ nào được đẩy, theo mặt nạ người: sát quần áo, cổ áo thì đứng yên rồi tăng dần khi ra xa, gần nền thì giảm bớt; tóc đi theo da để viền hàm không gãy */
let skinLast = {};
function freeSkin(seg, hair, fw, W, H) {
  if (seg && skinLast.seg === seg && skinLast.hair === hair && skinLast.fw === fw && skinLast.W === W) return skinLast.f;
  if (!seg) return () => .4; // không có mặt nạ thì không biết đâu là cổ áo: chỉ đẩy nhẹ, còn lại nhờ bóng
  const w = seg.width, h = seg.height, get = c => c.data || c.getContext('2d').getImageData(0, 0, w, h).data, d = get(seg), t = hair && hair.width === w && hair.height === h ? get(hair) : null;
  // khoảng cách tới chỗ có vải, quét hai lượt
  const D = new Float32Array(w*h), X = W/w, Y = H/h, Z = Math.hypot(X, Y); for (let i = 0; i < w*h; i++) D[i] = d[i*4+1]-d[i*4]-(t ? t[i*4] : 0) > 120 ? 0 : 1e9;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (x) D[i] = Math.min(D[i], D[i-1]+X); if (y) { D[i] = Math.min(D[i], D[i-w]+Y); if (x) D[i] = Math.min(D[i], D[i-w-1]+Z); if (x < w-1) D[i] = Math.min(D[i], D[i-w+1]+Z); } }
  for (let y = h-1, i = w*h-1; y >= 0; y--) for (let x = w-1; x >= 0; x--, i--) { if (x < w-1) D[i] = Math.min(D[i], D[i+1]+X); if (y < h-1) { D[i] = Math.min(D[i], D[i+w]+Y); if (x < w-1) D[i] = Math.min(D[i], D[i+w+1]+Z); if (x) D[i] = Math.min(D[i], D[i+w-1]+Z); } }
  const tap = (g, x, y) => { x = Math.max(0, Math.min(w-1.001, x/X-.5)); y = Math.max(0, Math.min(h-1.001, y/Y-.5)); const i = x|0, j = y|0, a = x-i, b = y-j, k = j*w+i; return (g(k)*(1-a)+g(Math.min(k+1, w*h-1))*a)*(1-b)+(g(Math.min(k+w, w*h-1))*(1-a)+g(Math.min(k+w+1, w*h-1))*a)*b; };
  const body = k => d[k*4+1]/255, bare = k => Math.max(0, d[k*4]-(t ? t[k*4] : 0))/255, cloth = k => Math.min(1, D[k]/fw/.2);
  const f = (x, y) => { let s = 0, c = 0; for (let n = 0; n < 24; n++) { const t = n*2.4, r = Math.sqrt((n+.5)/24)*fw; s += tap(body, x+Math.cos(t)*r*.11, y+Math.sin(t)*r*.11); c += tap(cloth, x+Math.cos(t)*r*.03, y+Math.sin(t)*r*.03); } return ease((s/24-.35)/.5)*ease(c/24); };
  f.bare = (x, y) => tap(bare, x, y); f.body = (x, y) => tap(body, x, y); f.hair = (x, y) => t ? tap(k => t[k*4]/255, x, y) : 0; f.cloth = (x, y) => tap(k => Math.min(D[k], fw), x, y)/fw; skinLast = { seg, hair, fw, W, f }; return f;
}
/* gom nọng cằm: đẩy cả mảng dưới cằm lên sau viền hàm, và thu phần nọng nhô ra khỏi đường nối cằm với cổ. Đầu cằm, môi, cổ áo đứng yên */
let chinCache = new WeakMap();
/* mặt đang quay sang bên bao nhiêu, theo dấu: 0 nhìn thẳng, .47 chừng 25 độ, .7 chừng 35, 1 chừng 45, 1.3 chừng 52; dương là bên phải ảnh bị khuất.
   Khác với facing: vẫn tăng đều khi mũi đã vượt qua mép má bên khuất */
function turnOf(face, w, h) {
  const { P, u } = balanceFrame(face, w, h), X = i => P[i][0]*u[0]+P[i][1]*u[1], m = (X(168)+X(2)+X(152))/3; return ((2*m-X(234)-X(454))/(X(454)-X(234) || 1)+1.65*(2*X(152)-X(136)-X(365))/(X(365)-X(136) || 1))/2;
}
/* quay quá chừng 45 độ thì điểm mốc bên khuất không còn đáng tin: nọng cằm nhẹ dần rồi thôi hẳn ở chừng 55 độ */
const reach = (face, w, h) => 1-ease((Math.abs(turnOf(face, w, h))-.9)/.5);
/* nọng ở bên khuất nhô ra rồi gập gần như nằm ngang vào cổ: dời ngang từng hàng thì tới chỗ gập bị hụt, để lại một mấu và một vết lõm.
   Nên đo và dời theo hướng chéo: E là viền thật, T là viền muốn có (theo hàng), đổi cả hai sang trục nghiêng rồi lấy hiệu */
const TILT = [Math.cos(.75), Math.sin(.75)], TB = [-.95, .012, 156];
function slant(E, T, keep, y0, dy, bare) {
  const [c, n] = TILT, [b0, db, M] = TB, on = Q => { const A = new Float64Array(M).fill(NaN), K = new Float64Array(M); let p = -9; for (let i = 0; i < E.length; i++) { if (!keep[i] || Q[i] !== Q[i]) continue;
      if (i-p <= 3) { const ya = y0+p*dy, yb = y0+i*dy, a0 = c*Q[p]+n*ya, a1 = c*Q[i]+n*yb, z0 = (-n*Q[p]+c*ya-b0)/db, z1 = (-n*Q[i]+c*yb-b0)/db; for (let j = Math.max(0, Math.ceil(Math.min(z0, z1))); j <= Math.min(M-1, Math.floor(Math.max(z0, z1))); j++) { const t = z1 === z0 ? 0 : (j-z0)/(z1-z0), a = a0+(a1-a0)*t; if (!(A[j] >= a)) { A[j] = a; K[j] = keep[p]+(keep[i]-keep[p])*t; } } }
      p = i; } return [A, K]; };
  const [S] = on(E), [F, K] = on(T), soft = (A, v) => A.map((_, i) => { let a = 0, w = 0; for (let j = Math.max(0, i-9); j <= Math.min(M-1, i+9); j++) if (A[j] === A[j]) { const e = Math.exp(-((i-j)**2)/v); a += e*A[j]; w += e; } return w ? a/w : 0; });
  // dò lại viền thật ngay trên trục nghiêng: đáy nọng võng thấp hơn chỗ gập thì các hàng ngang không thấy hết
  const at1 = F.map((f, i) => { if (f !== f) return NaN; const b = b0+i*db, on = a => bare(c*a-n*b, n*a+c*b); let a = f, k = 0; while (k < 8 && on(a) < .5) { a -= .01; k++; } if (k === 8) return NaN; k = 0; while (k < 45 && on(a+.01) >= .5) { a += .01; k++; } if (k === 45) return NaN; const p = on(a), q = on(a+.01); return a+.01*unit((p-.5)/(p-q || 1)); });
  S.forEach((a, i) => { if (Math.abs(at1[i]-a) < .06) S[i] = at1[i]; });
  const R = soft(F.map((f, i) => { const r = S[i]-f; return r === r ? r*K[i] : 0; }), 2); return { R, F:soft(F, 2) };
}
/* nhấc mép dưới hàm: [độ dời tối đa, vào trong mặt tới đâu], phần bề ngang mặt */
const TUCK = [.05, .08];
function* chinSteps(face, faces, w, h, gw, gh, seg, hair) {
  const { P, u, v, fw } = frame(face, w, h), O = P[152], X = p => ((p[0]-O[0])*u[0]+(p[1]-O[1])*u[1])/fw, Y = p => ((p[0]-O[0])*v[0]+(p[1]-O[1])*v[1])/fw, pt = (x, y) => [O[0]+(u[0]*x+v[0]*y)*fw, O[1]+(u[1]*x+v[1]*y)*fw];
  const Q = OVAL.map(i => P[i]), q = Q.map(p => [X(p), Y(p)]), J = JAW.map(i => P[i]), skin = freeSkin(seg, hair, fw, w, h), id = [], mv = [], others = faces.filter(f => f !== face).map(f => OVAL.map(i => [f[i][0]*w, f[i][1]*h]));
  // mỗi bên: viền da thật theo từng hàng (E), so với đường từ cằm xuôi về cổ (T); phần nhô ra là nọng. Z: chỗ áo gần nhất bên ngoài
  const y0 = -.3, dy = .012, N = 92, mid0 = (X(P[136])+X(P[365]))/2, turned = 1-facing(face, w, h), yaw = turnOf(face, w, h), aside = ease((Math.abs(yaw)-.27)/(.5-.27)), side = [-1, 1].map(s => { const E = new Float64Array(N).fill(NaN), T = new Float64Array(N).fill(NaN), Z = new Float64Array(N).fill(9), wall = new Uint8Array(N), G = new Float64Array(N).fill(.34), B = new Float64Array(N), tress = new Uint8Array(N); if (!seg) return null;
    // far: cổ thụt vào quá giữa hàm (đầu nghiêng, cổ mảnh) thì những hàng dưới nọng phải tìm cổ lùi vào trong; chỉ cách dời chéo dùng tới
    const far1 = aside > 0 && s*yaw > 0, E1 = far1 ? new Float64Array(N).fill(NaN) : null, tuft = new Uint8Array(N); for (let i = 0; i < N; i++) { const y = y0+i*dy; let x = mid0, k = 0; if (skin.bare(...pt(x, y)) < .5) { if (!far1 || y < 0) continue; while (k < 60 && skin.bare(...pt(x, y)) < .5) { x -= s*.01; k++; } if (k === 60) continue; } const back = k > 0; k = 0; while (k < 110 && skin.bare(...pt(x+s*.01, y)) >= .5) { x += s*.01; k++; } if (k >= 110) continue;
      const a = skin.bare(...pt(x, y)), b = skin.bare(...pt(x+s*.01, y)), o = pt(x+s*.035, y); x += s*.01*unit((a-.5)/(a-b || 1)); if (o[0] < 2 || o[1] < 2 || o[0] > w-2 || o[1] > h-2) continue; if (skin.hair(...o) > .3) { tress[i] = back ? 0 : 1; if (far1) { E1[i] = s*x; tuft[i] = 1; } continue; }
      if (back) { if (skin.body(...o)-skin.bare(...o) <= .3) E1[i] = s*x; continue; } E[i] = s*x; if (far1) E1[i] = s*x; if (skin.body(...o)-skin.bare(...o) > .3) { wall[i] = 1; continue; } let g = 0; while (g < .6 && skin.cloth(...pt(x+s*g, y)) > .025) g += .02; if (g < .6) Z[i] = E[i]+g; }
    let low = NaN, far = -9; for (let i = N-1; i >= 0; i--) { const e = E[i], y = y0+i*dy; if (e !== e) continue; if (wall[i]) { far = Math.max(far, e); continue; } low = low === low ? Math.min(low, e) : e;
      let env = -9; for (const [a, b] of q) env = Math.max(env, s*a-1.4*Math.max(0, y-b)); const m = env-low; let c = 9; for (let j = Math.max(0, i-3); j <= Math.min(N-1, i+3); j++) c = Math.min(c, Z[j]);
      // áo ở sát thì chỉ thu được một phần; hàng phía trên không thụt sâu hơn hàng dưới để viền không lõm
      let t = (env+low+Math.sqrt(m*m+.0006))/2, near = Math.max(e-.2, (e-.55*c)/.45); if (near > t+.002) far = Math.max(far, Math.min(e, near)); else far = Math.min(far, e); T[i] = Math.max(t, Math.min(e, far)); G[i] = c; }
    const U = far1 ? new Float64Array(N).fill(NaN) : null; if (U) { let far = -9, low = NaN; for (let i = N-1; i >= 0; i--) { const e = E1[i], y = y0+i*dy; if (e !== e) continue; if (wall[i]) { far = Math.max(far, e); continue; } low = low === low ? Math.min(low, e) : e; let env = -9; for (const [a, b] of q) env = Math.max(env, s*a-1.4*Math.max(0, y-b)); const m = env-low, c = T[i] === T[i] ? G[i] : 9, t = (env+low+Math.sqrt(m*m+.0015))/2, near = (e-.55*c)/.45; if (near > t+.002) far = Math.max(far, Math.min(e, near)); else far = Math.min(far, e); U[i] = Math.max(t, Math.min(e, far)); } }
    const F = T.map((_, i) => { let a = 0, n = 0; for (let j = Math.max(0, i-9); j <= Math.min(N-1, i+9); j++) if (T[j] === T[j]) { const e = Math.exp(-((i-j)**2)/4); a += e*T[j]; n += e; } return n ? a/n : 0; }); let big = 0;
    // chỗ nọng gập ngang vào cổ: viền chỉ được lùi dần qua từng hàng, để không xé thành vệt
    const lo = Float64Array.from(E), hi = Float64Array.from(E); for (let i = N-2; i >= 0; i--) if (lo[i] > lo[i+1]+.04) lo[i] = lo[i+1]+.04; for (let i = 1; i < N; i++) if (hi[i] < hi[i-1]-.04) hi[i] = hi[i-1]-.04; const C = lo.map((a, i) => (a+hi[i])/2);
    // bên gần của mặt quay nghiêng: viền đó là gáy chứ không phải nọng; ngay dưới chân tóc thì vào từ từ
    const own = (X(P[136])+X(P[365]))*s > 0 ? 1-turned : 1; let from = 9;
    for (let i = 0; i < N; i++) { from = tress[i] ? 0 : from+dy; if (!wall[i] && T[i] === T[i]) { const r = Math.max(0, C[i]-F[i])*own*ease(from/.14)*ease(i*dy/.16); big = Math.max(big, B[i] = r/(1+(r/.17)**4)**.25); } G[i] = Math.max(.03, Math.min(.34, G[i]-F[i])); }
    let S = null; if (U) { const keep = new Float64Array(N), V = U.map((_, i) => { let a = 0, n = 0; for (let j = Math.max(0, i-18); j <= Math.min(N-1, i+18); j++) if (U[j] === U[j]) { const e = Math.exp(-((i-j)**2)/40); a += e*U[j]; n += e; } return n ? a/n : NaN; });
      for (let i = 0; i < N; i++) { keep[i] = !wall[i] && U[i] === U[i] ? (tuft[i] ? .8 : 1)*ease(i*dy/.16)+1e-9 : 0; }
      S = slant(E1, V, keep, y0, dy, (x, y) => skin.bare(...pt(s*x, y))); const [c, n] = TILT, top = Math.max(...S.R), k = ease(top/.05)/(1+(top/.2)**4)**.25, fill = ease((top-.02)/.06); S.big = aside*k*top; S.R = S.R.map(r => k*(r > 0 ? r : fill*r/(1-r/.2)));
      // tầm tắt ra ngoài: tới áo thì dừng; sau cổ là tóc thì gói trong mảng tóc để mép tóc phía ngoài khỏi lượn theo
      const G1 = S.F.map((a, j) => { const b = TB[0]+j*TB[1], r = Math.max(0, S.R[j]), o = q => pt(s*(c*(a+q)-n*b), n*(a+q)+c*b); let g = 0; while (g < .34 && skin.cloth(...o(g)) > .025) g += .02; let m = r+.035; if (skin.hair(...o(m)) > .3) { while (m < g && skin.hair(...o(m)) > .3) m += .02; g = Math.min(g, Math.max(m, 2.2*r)); } return Math.max(.03, g); });
      S.G = G1.map((g, j) => { let a = 0, w = 0; for (let i = Math.max(0, j-4); i <= Math.min(G1.length-1, j+4); i++) { a += G1[i]; w++; } return Math.min(g, a/w); }); }
    return big > .004 || S ? { s, B, F, G, big, S } : null; }).filter(Boolean);
  // đã thu viền thì đẩy lên ít lại, hai hướng cộng dồn dễ làm da bị gập
  const big = Math.min(1, Math.max(0, ...side.map(q => Math.max(q.big, q.S ? q.S.big : 0)))/.07), rise = .05*(1-.85*big), lift = TUCK[0]*(1-.9*big)*(1-.6*aside);
  const C = [pt(-1.1, -.6), pt(1.1, -.6), pt(-1.1, .85), pt(1.1, .85)], cl = (a, m) => Math.max(0, Math.min(m, a)), x0 = cl(Math.floor(Math.min(...C.map(p => p[0]))/w*gw), gw), x1 = cl(Math.ceil(Math.max(...C.map(p => p[0]))/w*gw), gw), z0 = cl(Math.floor(Math.min(...C.map(p => p[1]))/h*gh), gh), z1 = cl(Math.ceil(Math.max(...C.map(p => p[1]))/h*gh), gh);
  for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) { if (i === x0) yield; const p = [(i+.5)/gw*w, (j+.5)/gh*h], x = X(p), y = Y(p); if (y < -.6 || y > .85) continue;
    const d = polyDist(Q, ...p)/fw; if (d <= -TUCK[1]) continue; let near = 1; for (const o of others) near = Math.min(near, ease(polyDist(o, ...p)/fw/.15)); if (!near) continue;
    let a = 0, b = 0, sa = 0, sz = 0, la = 0, lb = 0; // a: ngang, b: lên, sa, sz: phần dời chéo ở bên khuất
    // mảng đầy nằm ngay mép hàm, cổ thấp và cổ áo ôm sát thì không có viền nọng nhô ra để thu: nhấc cả mép dưới hàm lên và vào trong, vào tới trong mặt một chút để mảng đó gọn hẳn
    if (d < .36) { const g = ease((d+TUCK[1])/.12)*(1-ease((d-.04)/.32))*ease((y+.5)/.28)*(1-ease((Math.abs(x)-.34)/.2)); if (g > .001) { lb = lift*g*(seg ? ease((skin.cloth(...p)-.01)/.13)*(1-skin.hair(...p)) : .6); la = -Math.sign(x)*.6*ease(Math.abs(x)/.3)*lb; } }
    if (d > 0 && d < .52) { let best = 1e18, t = 0; J.forEach((c, n) => { const e = (c[0]-p[0])**2+(c[1]-p[1])**2; if (e < best) { best = e; t = n; } }); const e = ease(d/.16)*(1-ease((d-.16)/.36))*ease((y+.45)/.3)*Math.sin(Math.PI*(t+1.5)/(JAW.length+2)); if (e > .001) b = rise*e*(seg ? ease(skin.cloth(...p)/.22) : .4); }
    if (d > 0) for (const { s, B, F, G, S } of side) { if (S) { const [c, n] = TILT, X = s*x, A = c*X+n*(y+b), t = (-n*X+c*(y+b)-TB[0])/TB[1], k = t|0; if (t >= 0 && k < TB[2]-1) { const f = t-k, r = S.R[k]+(S.R[k+1]-S.R[k])*f, e = A-(S.F[k]+(S.F[k+1]-S.F[k])*f), g = e < 0 ? 1-ease(-e/.42) : 1-ease(e/Math.min(S.G[k], S.G[k+1])); if (Math.abs(r) > .001 && g > .001) { const m = aside*r*g*ease(d/.07)*ease(skin.cloth(...p)/.06); sa -= s*c*m; sz -= n*m; } } if (aside === 1) continue; }
      const n = (y+b-y0)/dy, k = n|0; if (n < 0 || k >= N-1) continue; const f = n-k, r = B[k]+(B[k+1]-B[k])*f, e = s*x-(F[k]+(F[k+1]-F[k])*f), g = e < 0 ? 1-ease(-e/.42) : 1-ease(e/Math.min(G[k], G[k+1])); if (r > .001 && g > .001) a -= (S ? 1-aside : 1)*s*r*g*ease(d/.07)*ease(skin.cloth(...p)/.06); }
    if (Math.abs(a)+b+lb+Math.abs(sa) > 1e-4) { id.push(j*gw+i); mv.push(near*(u[0]*la-v[0]*(b+lb)), near*(u[1]*la-v[1]*(b+lb)), near*u[0]*a, near*u[1]*a, near*(u[0]*sa+v[0]*sz), near*(u[1]*sa+v[1]*sz)); } }
  return { sx:fw/w, sy:fw/h, id:new Int32Array(id), mv:new Float32Array(mv), big:Math.max(0, ...side.map(q => q.big)) };
}
function* edgeSteps(face, faces, w, h, gw, gh, seg, hair) {
  const { P, u, v, fw } = frame(face, w, h), X = p => p[0]*u[0]+p[1]*u[1], Y = p => p[0]*v[0]+p[1]*v[1];
  // mặt quay nghiêng: bên khuất hẹp hơn nên dời ít hơn, tính theo khoảng cách tới đường giữa mặt
  const M = [10, 168, 2, 17, 152].map(i => P[i]), midX = y => { let i = 0; while (i < 3 && y > Y(M[i+1])) i++; const a = Y(M[i]), t = unit((y-a)/(Y(M[i+1])-a || 1)); return X(M[i])+(X(M[i+1])-X(M[i]))*t; };
  const half = HALF.map((L, s) => [10, 11, 12, 13].reduce((t, i) => t+Math.max(0, (s ? 1 : -1)*(X(P[L[i]])-midX(Y(P[L[i]])))), 0)), sum = (half[0]+half[1])/2 || 1;
  // bên gần của mặt quay nghiêng (0 là nhìn thẳng, 1 là quay chừng 40 độ): bề ngang đo trên ảnh hẹp hơn mặt thật và viền hàm nằm trước cổ, nên bù thêm độ dời và tầm với; mức tối đa bù ít hơn để kéo nhiều thanh cùng lúc không xé viền cổ
  const near34 = s => ease(((half[s]-half[1-s])/(sum*2)-.15)/.75);
  // môi, mũi, mắt đứng yên: càng tới gần độ dời càng tắt
  const keep = [LIP_OUT, NOSE, ...EYES.map(E => E.ring)].map(L => hull(L.map(i => P[i]))), core = (x, y) => { let q = 0; for (const K of keep) { const d = Math.max(1e-3, polyDist(K, x, y)/fw); q += 1/(d*d*d*d); } return fw/Math.sqrt(Math.sqrt(q)); };
  // mặt bên cạnh: không lấn sang, và chỗ hai má kề nhau thì dời ít lại để không xé ảnh
  const bx = p => [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))], me = bx(OVAL.map(i => P[i])), far = fw*.8;
  const near = faces.filter(f => f !== face && dist(P[1], [f[1][0]*w, f[1][1]*h]) > fw*.35).map(f => OVAL.map(i => [f[i][0]*w, f[i][1]*h])).filter(Q => { const b = bx(Q); return b[0] < me[1]+far && b[1] > me[0]-far && b[2] < me[3]+far && b[3] > me[2]-far; }), other = (x, y) => near.reduce((m, Q) => Math.min(m, polyDist(Q, x, y)), 1e9);
  const pts = [];
  HALF.forEach((L, s) => { const Q = L.map(i => P[i]), n = Q.length-1, k = Math.max(.2, Math.min(1.12, half[s]/sum)), z = near34(s), row = [];
    for (let i = 0; i <= n*2; i++) { const t = i/2, p = at(Q, t/n), q = Math.max(0, other(...p)/(fw*.5)), g = k*(1+.55*z)*q/Math.sqrt(Math.sqrt(1+q**4))*Math.min(1, core(...p)/(fw*.18));
      const t0 = at(Q, Math.max(0, t-1.5)/n), t1 = at(Q, Math.min(n, t+1.5)/n), tx = (X(t1)-X(t0))*(s ? -1 : 1), ty = Y(t1)-Y(t0), l = Math.hypot(tx, ty) || 1;
      // hướng dời: ở má là ngang vào trong; xuống hàm và cằm thì nâng dần lên dọc theo cổ, nên cổ không bị thắt
      const b = ease((t-9)/4), a = Math.max(0, tx/l), c = Math.max(0, ty/l), e = 3*ease((t-12)/3), dx = 1-b+b*c*c/(1+e*a), dy = -b*c*(a+e)/(1+e*a), d = s ? -1 : 1;
      row.push([p[0], p[1], s, .34-(.15-.1*z)*ease((t-11.5)/3.5), most(t)*g*(1+.2*z)/(1+.55*z)+1e-5, u[0]*d*dx+v[0]*dy, u[1]*d*dx+v[1]*dy, ...EK.map(e => { const [c, l, r] = EDGE[e], j = /^(jaw|v)/.test(e) ? z : 0, x = (t-c)/(t < c ? l+(e === 'vline' ? 1.8*j : 0) : r*(1+.3*j)); return Math.abs(x) >= 1 ? 0 : g*(.5+.5*Math.cos(Math.PI*x)); }),
        ...(() => { const [c, a, b] = JOWL, x = (t-c)/(t < c ? a : b), q = Math.abs(x) >= 1 ? 0 : g*(1.18-.18*z)/(1+.3*z)*(.5+.5*Math.cos(Math.PI*x)), i = (-.85*tx+.5*ty)/l, j = (-.85*ty-.5*tx)/l; return [q*(u[0]*d*i+v[0]*j), q*(u[1]*d*i+v[1]*j)]; })()]); }
    pts.push(...(s ? row.reverse().slice(1, -1) : row)); });
  const N = pts.length, xs = Float64Array.from(pts, p => p[0]), ys = Float64Array.from(pts, p => p[1]), W = NE+9, flat = Float64Array.from(pts.flat()), q2 = new Float64Array(N), pad = fw*.5, cl = (a, m) => Math.max(0, Math.min(m, a));
  const x0 = cl(Math.floor((Math.min(...xs)-pad)/w*gw), gw), x1 = cl(Math.ceil((Math.max(...xs)+pad)/w*gw), gw), y0 = cl(Math.floor((Math.min(...ys)-pad)/h*gh), gh), y1 = cl(Math.ceil((Math.max(...ys)+pad)/h*gh), gh);
  const bw = x1-x0, bh = y1-y0, S2 = 2*(fw*.1)**2, acc = [0, 1].map(() => new Float64Array(CELL)), cells = [], ids = [], sides = [], jid = [], jow = [], skin = freeSkin(seg, hair, fw, w, h);
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
    if (!i) yield; const x = (x0+i+.5)/gw*w, y = (y0+j+.5)/gh*h; let best = 1e18, bi = 0;
    for (let n = 0; n < N; n++) { const dx = x-xs[n], dy = y-ys[n], q = q2[n] = dx*dx+dy*dy; if (q < best) { best = q; bi = n; } }
    const low = best > (fw*.42)**2; if (low && (best > (fw*.52)**2 || !(flat[bi*W+NE+7] || flat[bi*W+NE+8]))) continue; // xa viền hơn nữa thì chỉ còn mỡ dưới hàm
    // khoảng cách thật tới viền và đang ở trong hay ngoài mặt (viền đi ngược chiều kim đồng hồ trên ảnh)
    let D = 1e18, side = 0; for (const a of [(bi+N-1)%N, bi]) { const b = (a+1)%N, ex = xs[b]-xs[a], ey = ys[b]-ys[a], t = unit(((x-xs[a])*ex+(y-ys[a])*ey)/(ex*ex+ey*ey || 1)), q = Math.hypot(x-xs[a]-ex*t, y-ys[a]-ey*t); if (q < D) { D = q; side = ex*(y-ys[a])-ey*(x-xs[a]); } }
    if (side < 0 ? low || D >= fw*.4 : D >= fw*.48) continue;
    let sw = 0, reach = 0, jx = 0, jy = 0; acc[0].fill(0); acc[1].fill(0);
    for (let n = 0; n < N; n++) { const q = q2[n]-best; if (q > S2*7) continue; const e = Math.exp(-q/S2), p = n*W, A = acc[flat[p+2]]; sw += e; reach += e*flat[p+3]; jx += e*flat[p+NE+7]; jy += e*flat[p+NE+8]; A[0] += e; for (let k = 1; k < CELL; k++) A[k] += e*flat[p+k+3]; }
    // trong mặt: tắt dần tới môi, mũi, mắt; ngoài mặt: tắt dần ra nền, dưới cằm tắt nhanh hơn
    const a = side < 0 ? D/(fw*.42) : D/(fw*reach/sw), o = near.length ? other(x, y) : 1e9, b = D/(D+Math.max(1e-6, side < 0 ? core(x, y) : o));
    const jq = tuck(D/fw, side < 0)*(1-ease(b*1.25))/sw; if (jq*Math.hypot(jx, jy) > 1e-4) { const q = jq*skin(x, y); if (q) { jid.push((j+y0)*gw+x0+i); jow.push(jx*q, jy*q); } }
    const t2 = Math.sqrt(a**4+b**4); if (t2 >= 1) continue;
    const g = (1-t2)**2*(near.length && side < 0 ? ease(o/(fw*.1)) : 1);
    acc.forEach((A, s) => { const sm = A[0]; if (sm < sw*1e-3) return; for (let k = 1; k < CELL; k++) A[k] /= sm; A[0] = g*sm/sw; ids.push((j+y0)*gw+x0+i); sides.push(s*NE); for (const q of A) cells.push(q); });
  }
  return { jid:new Int32Array(jid), jow:new Float32Array(jow), sx:fw/w, sy:fw/h, ids:new Int32Array(ids), sides:new Uint8Array(sides), cells:new Float32Array(cells) };
}
/* nhớ kết quả theo từng mặt; ms: xem drain, có ms thì giao luồng phụ và trả null khi chưa xong. now: để vẽ ngay, chưa xong thì làm trước các mặt khác, và dùng tạm số đo của mặt nạ trước (ghi old) */
const kept = (cache, steps, kind) => (face, faces, w, h, gw, gh, seg, hair, ms, now) => {
  let o = cache.get(face); if (!(o && o.faces === faces && o.seg === seg && o.gw === gw && o.gh === gh && Math.abs(o.ratio*h/w-1) < .005)) { const was = o && o.faces === faces ? o.ok ? o : o.was : null; if (now && was && was.gw !== gw) ms = 0; o = { faces, seg, gw, gh, ratio:w/h, was:was && was.gw === gw && was.gh === gh ? { ...was, was:null, old:true } : null }; cache.set(face, o); }
  if (o.ok) return o; const tmp = now ? o.was : null;
  if (ms && !o.job && away(o, 'rim', () => ({ kind, face:faces.indexOf(face), faces:faces.map(bare), w, h, gw, gh, seg:pixels(seg), hair:pixels(hair) }), v => { Object.assign(o, v); o.was = null; o.ok = true; }, now)) return tmp;
  const job = o.job || steps(face, faces, w, h, gw, gh, seg, hair); o.job = null; const r = drain(job, ms); if (!r) { o.job = job; return tmp; }
  Object.assign(o, r.value); o.was = null; o.ok = true; doneN++; return o;
};
/* ---------- luồng phụ cho phần viền và da dưới cằm ----------
   Mỗi loại việc một luồng (rim: viền, neck: da dưới cằm), làm lần lượt từng mặt, hết việc thì đóng. Mã lấy từ chính các hàm ở đây như wallSend, nên số ra y hệt tính tại chỗ.
   Không mở được, lỗi hay quá lâu thì wallHere bật và mọi việc quay về làm từng đoạn tại chỗ */
const crew = {}, pixOf = new WeakMap(); let doneN = 0, pixN = 0; // doneN: đếm số phần đã tính xong, để màn hình biết lúc nào cần hiện dần
const bare = f => f.map(p => [p[0], p[1]]), pixels = c => { if (!c) return null; let o = pixOf.get(c); if (!o) pixOf.set(c, o = { id:++pixN, width:c.width, height:c.height, data:c.getContext('2d').getImageData(0, 0, c.width, c.height).data }); return o; };
/* luồng phụ có đang giữ việc của o không; first: đưa lên đầu hàng */
function held(o, lane, first) {
  const c = crew[lane]; if (c && c.on && performance.now() > c.due) crewBad(); if (!o.far || !o.far.live) return false;
  const i = first ? c.q.indexOf(o.far) : -1; if (i > 0) c.q.unshift(...c.q.splice(i, 1)); return true;
}
/* giao việc của o; false: không giao được, phải tính tại chỗ */
function away(o, lane, make, got, first) {
  if (held(o, lane, first)) return true; if (wallHere) return false; const c = crew[lane] || (crew[lane] = { q:[], on:null, w:null, due:0 }), msg = make(), j = o.far = { live:true, msg, got:v => { o.far = null; got(v); } }; if (first) c.q.unshift(j); else c.q.push(j); crewNext(c); return !!o.far && o.far.live;
}
/* iPhone thiếu bộ nhớ có thể mở luồng phụ mà nó đứng im, không báo lỗi. Luồng nào cũng phải chào ngay khi mở; không chào hay làm quá lâu thì bỏ, tính tại chỗ và vẽ lại, để thanh kéo không đứng im theo */
const HELLO = 2000, LONG = 7000, late2 = (ms, bad) => setTimeout(() => setTimeout(() => { if (bad() && window.Shape.wallDone) window.Shape.wallDone(); }, 300), ms); // thêm một nhịp: máy vừa bận nhận diện thì lời chào còn đang xếp hàng
function crewNext(c) {
  if (c.on) return; const j = c.on = c.q.shift() || null; if (!j) { if (c.w) c.w.terminate(); c.w = null; return; }
  try {
    if (!c.w) { const url = URL.createObjectURL(new Blob([crewCode()], { type:'text/javascript' })), w = c.w = new Worker(url); setTimeout(() => URL.revokeObjectURL(url), 5000);
      c.hi = false; late2(HELLO, () => c.w === w && !c.hi && (crewBad(), true));
      w.onmessage = e => { if (c.w === w && e.data === 'hi') { c.hi = true; return; } const j = c.on; if (c.w !== w || !j) return; c.on = null; j.live = false; j.got(e.data); doneN++; crewNext(c); if (window.Shape.wallDone) window.Shape.wallDone(); }; w.onerror = e => { e.preventDefault(); if (c.w === w) { crewBad(); if (window.Shape.wallDone) window.Shape.wallDone(); } }; }
    c.due = performance.now()+LONG; late2(LONG+50, () => c.on === j && (crewBad(), true)); c.w.postMessage(j.msg, j.msg.I ? [j.msg.I, j.msg.sg, j.msg.hr].filter(Boolean).map(a => a.buffer) : []); j.msg = null;
  } catch (e) { crewBad(); }
}
function crewStop() { for (const k in crew) { const c = crew[k]; for (const j of [c.on, ...c.q]) if (j) j.live = false; if (c.w) c.w.terminate(); c.w = c.on = null; c.q = []; } }
function crewBad() { wallHere = true; crewStop(); }
let crewText = ''; const crewCode = () => crewText || (crewText = `'use strict';postMessage('hi');const ${Object.entries({ sub, add, mid, len, dist, unit, ease, at, most, tuck, reach, facing }).map(([k, f]) => k+'='+f).join(',')};const ${Object.entries({ OVAL, LIP_OUT, EYES, HALF, EDGE, EK, NE, CELL, NOSE, JOWL, TILT, TB, JAW, FILL }).map(([k, v]) => k+'='+JSON.stringify(v)).join(',')};let skinLast={};
const TUCK = ${JSON.stringify(TUCK)};
${[frame, hull, polyDist, freeSkin, balanceFrame, turnOf, slant, chinSteps, edgeSteps, blur3, sideLight, neckCore].join('\n')}
const S={},same=(k,m)=>m&&(S[k]&&S[k].id===m.id?S[k]:S[k]=m),all=g=>{let r;do r=g.next();while(!r.done);return r.value};
onmessage=({data:d})=>{const r=d.kind==='neck'?all(neckCore(d)):all((d.kind==='chin'?chinSteps:edgeSteps)(d.faces[d.face],d.faces,d.w,d.h,d.gw,d.gh,same('seg',d.seg),same('hair',d.hair)));postMessage(r,r&&typeof r==='object'?Object.values(r).filter(v=>ArrayBuffer.isView(v)).map(v=>v.buffer):[])}`);
const chinBasis = kept(chinCache, chinSteps, 'chin'), edgeBasis = kept(edgeCache, edgeSteps, 'edge');
/* ---------- cân đối ----------
   Đo hai bên so với đường giữa mặt rồi đưa mỗi bên về mức trung bình của cả hai. Đầu nghiêng không tính là lệch;
   mặt quay sang bên thì hai bên vốn không bằng nhau nên tắt dần. */
const BROW3 = [[[70,46],[300,276]], [[105,52],[334,282]], [[107,55],[336,285]]], BAL = ['cheek', 'jaw', 'vline'];
function balanceFrame(face, w, h) {
  const { P, fw } = frame(face, w, h), d = [0, 0];
  // độ nghiêng của đầu lấy chủ yếu theo trục trán-mũi-cằm: mắt, mày, môi lệch thì bộ nhận diện hay xoay cả hai bên viền mặt theo
  for (const [a, b, k, q] of [[10,152,4,1],[168,2,1,1],[234,454,.5],[132,361,.5]]) { const e = sub(P[b], P[a]), l = (len(e) || 1)/k; d[0] += (q ? e[1] : e[0])/l; d[1] += (q ? -e[0] : e[1])/l; }
  const L = len(d) || 1, u = [d[0]/L, d[1]/L], v = [-u[1], u[0]], X = p => p[0]*u[0]+p[1]*u[1], Y = p => p[0]*v[0]+p[1]*v[1];
  // đường giữa: đường thẳng khớp nhất với trán, gốc mũi, chân mũi, môi, cằm
  const M = [10, 168, 2, 17, 152].map(i => P[i]), mx = M.reduce((t, p) => t+X(p), 0)/5, my = M.reduce((t, p) => t+Y(p), 0)/5, k = M.reduce((t, p) => t+(X(p)-mx)*(Y(p)-my), 0)/(M.reduce((t, p) => t+(Y(p)-my)**2, 0) || 1);
  const a = Math.abs(X(P[1])-X(P[234])), b = Math.abs(X(P[454])-X(P[1])), turn = Math.abs(a-b)/(a+b || 1);
  return { P, u, v, fw, Y, off:p => X(p)-mx-k*(Y(p)-my), on:1-ease((turn-.1)/.16) };
}
/* mức còn tác dụng theo độ quay của mặt: 1 là nhìn thẳng, 0 là quay hẳn sang bên */
const facing = (face, w, h) => balanceFrame(face, w, h).on;
function balanceOps(face, amt, w, h, o) {
  const B = balanceFrame(face, w, h), { P, u, v, fw, Y, off } = B, g = amt*B.on, T = []; if (g < .004) return;
  const pair = (l, r, rx, ry, kx) => { const dy = (Y(r)-Y(l))/2, dx = -(off(r)+off(l))/2*kx; T.push([l, rx, ry, dx, dy], [r, rx, ry, dx, -dy]); };
  const eye = EYES.map(E => { const a = P[E.up[0]], b = P[E.up[8]], ew = dist(a, b); return { c:mid(mid(a, b), mid(P[E.top], P[E.bot])), ew, open:dist(P[E.top], P[E.bot])/(ew || 1) }; }), ew = (eye[0].ew+eye[1].ew)/2;
  const brow = BROW3.map(q => q.map(([a, b]) => mid(P[a], P[b]))), bx = (dist(brow[0][0], brow[2][0])+dist(brow[0][1], brow[2][1]))/4; for (const [l, r] of brow) pair(l, r, bx, ew*.45, .5);
  pair(eye[0].c, eye[1].c, ew*1.1, ew*.62, .5);
  const mw = Math.max(dist(P[61], P[291]), fw*.25); pair(P[61], P[291], mw*.42, mw*.4, .5); T.push([mid(P[13], P[14]), mw*.42, mw*.4, -(off(P[61])+off(P[291]))/4, 0]);
  // bỏ chênh lệch li ti do nhận diện, chặn mức dời, rồi trừ phần các vùng chồng lên nhau để mỗi điểm tới đúng chỗ
  const cap = (x, y, m) => { const l = Math.hypot(x, y)/m; return 1/Math.sqrt(1+l*l); }, W = T.map(p => T.map(q => { const d = sub(p[0], q[0]), t = ((d[0]*u[0]+d[1]*u[1])/q[1])**2+((d[0]*v[0]+d[1]*v[1])/q[2])**2; return t >= 1 ? 0 : (1-t)**2; }));
  const want = T.map(q => { const l = q[3]**2+q[4]**2, k = cap(q[3], q[4], fw*.036)*l/(l+(fw*.003)**2); return [q[3]*k, q[4]*k]; }), A = want.map(q => [...q]);
  for (let n = 0; n < 8; n++) A.forEach((a, j) => { for (const c of [0, 1]) a[c] = want[j][c]-A.reduce((t, b, i) => i === j ? t : t+b[c]*W[j][i], 0); });
  T.forEach((q, i) => { const k = g*cap(...A[i], fw*.055); o.move(q[0], q[1], q[2], A[i][0]*k, A[i][1]*k, u); });
  // độ mở hai mắt; một mắt đang nhắm hay nháy thì để yên
  const lo = Math.min(eye[0].open, eye[1].open), hi = Math.max(eye[0].open, eye[1].open); if (lo > hi*.6) { const k = Math.min(.1, (hi/lo-1)*.5)*g; eye.forEach(e => o.scale(e.c, e.ew*1.05, e.ew*.6, 0, e.open === hi ? k : -k, u)); }
}
/* hàm: chênh lệch hai bên đổi thành mức của ba thanh dời viền, bên rộng thu vào, bên hẹp nở ra; nhờ vậy cổ và nền được giữ như các thanh khác */
function balanceEdge(face, amt, w, h) {
  const B = balanceFrame(face, w, h), g = amt*B.on; if (g < .004) return null;
  const Q = HALF.map(L => L.map(i => B.P[i])), diff = t => (B.off(at(Q[1], t/18))+B.off(at(Q[0], t/18)))/2/B.fw, turn = (diff(6)+diff(7)+diff(8))/3; // gò má ít khi lệch: chênh ở đó coi như do mặt hơi quay
  const N = BAL.map(() => [0, 0, 0]), z = [0, 0, 0];
  for (let t = 8.5; t <= 17; t += .5) { const e = diff(t)-turn*(1-.8*unit((t-8)/10)), d = e*e*e/(e*e+.004**2), r = BAL.map(k => { const [c, l, m, s] = EDGE[k], q = (t-c)/(t < c ? l : m); return Math.abs(q) >= 1 ? 0 : s*(.5+.5*Math.cos(Math.PI*q)); }); r.forEach((a, i) => { z[i] += a*d; r.forEach((b, j) => { N[i][j] += a*b; }); }); }
  const c = [0, 0, 0]; for (let n = 0; n < 60; n++) c.forEach((_, i) => { c[i] = (z[i]-N[i].reduce((t, a, j) => j === i ? t : t+a*c[j], 0))/(N[i][i]*1.08); });
  return Object.fromEntries(BAL.map((k, i) => [k, g*c[i]/Math.sqrt(1+(c[i]/.5)**2)]));
}
/* mức của từng thanh ở mỗi bên; tổng thể cộng riêng từng bên thì tăng chậm lại sau mức 1 */
const level = x => { const a = Math.abs(x); return a <= 1 ? x : Math.sign(x)*(1+.3*(1-Math.exp((1-a)/.3))); };
const levels = (s, b) => ['L', 'R'].flatMap(z => EK.map(k => (b && b[k] || 0)*(z === 'R' ? 1 : -1)+level((s[k] || 0)+(s[k+z] || 0)+((s.natural || 0)+(s['natural'+z] || 0))*(NATURAL[k] || 0))));
const gridOf = (faces, w, h) => { const big = Math.max(w, h), G = Math.max(192, Math.min(384, Math.ceil(100*big/Math.min(...faces.map(f => frame(f, w, h).fw))/64)*64)); return [w, h].map(v => Math.max(8, Math.round(G*v/big))); };
/* trường dịch chuyển (toạ độ 0..1, từ ảnh kết quả về ảnh gốc) của mọi khuôn mặt, null nếu không chỉnh; seg là mặt nạ người, hair là mặt nạ tóc, chỉ dùng cho mỡ dưới hàm.
   soon { ms, late }: bản vẽ trên màn hình, phần nào chưa tính xong thì tạm bỏ qua và đếm vào late */
function edgeField(faces, states, w, h, seg = null, hair = null, soon = null) {
  const C = faces.map((f, i) => { const s = states[i] || {}; return levels(s, s.balance ? balanceEdge(f, s.balance, w, h) : null); });
  // đã kéo nhiều thanh thu hàm thì phần mỡ dưới hàm nhường bớt, để viền không bị dồn gấp
  const J = states.map((s, i) => { if (!(s && s.jowl > 0) || !C[i]) return 0; const q = [0, NE].map(z => EK.reduce((t, k, n) => t+Math.max(0, C[i][z+n])*EDGE[k][3], 0)/.12), m = Math.max(...q); return s.jowl*JOWL[3]*(1-.78*m/Math.sqrt(1+m*m)); });
  // nọng cằm dùng chung chỗ với mỡ dưới hàm và các thanh thu hàm nên cũng nhường bớt
  const K = states.map((s, i) => { const a = s ? chinMore(s.dchin, faces[i]) : 0; if (!a || !C[i]) return 0; const m = Math.max(...[0, NE].map(z => EK.reduce((t, k, n) => t+Math.max(0, C[i][z+n])*EDGE[k][3], 0)/.12))+Math.max(0, s.jowl || 0)*.4; const e = reach(faces[i], w, h), f = 1-.55*m/Math.sqrt(1+m*m), t = 1-unit((s.dchin-.3)/.7); return [e*a*(1-.35*m/Math.sqrt(1+m*m)), e*a*f, e*f*(a+(1-t*t-a)*ease((Math.abs(turnOf(faces[i], w, h))-.47)/.19))]; }); // số thứ ba: phần dời chéo, mặt quay nhiều thì vào sớm hơn từ giữa thanh kéo
  if (!C.some(c => c.some(Boolean)) && !J.some(Boolean) && !K.some(Boolean)) return null;
  // lưới vừa đủ mịn cho khuôn mặt nhỏ nhất (khoảng 100 ô ngang mặt), ảnh cận mặt thì thưa hơn cho nhẹ máy
  const [gw, gh] = gridOf(faces, w, h), key = gw+'x'+gh+':'+C.join('|')+':'+J.join('|')+(K.some(Boolean) ? ':'+K.join('|') : ''); // không đổi gì thì trả lại đúng trường cũ
  if (edgeLast.faces === faces && edgeLast.seg === seg && edgeLast.key === key) return edgeLast.out;
  const data = new Float32Array(gw*gh*2); let any = false; const part = (get, f) => { const o = get(f, faces, w, h, gw, gh, seg, hair, soon ? soon.ms : 0, !!soon); if (soon && (!o || o.old)) soon.late++; if (o) any = true; return o; };
  faces.forEach((f, i) => { const c = C[i], B = K[i] && part(chinBasis, f), E = (c.some(Boolean) || J[i]) && part(edgeBasis, f);
    // có cả hai thì dời lần lượt: viền hàm dời trước, phần nọng cằm lấy theo chỗ thật sau khi dời. Cộng thẳng hai số đo ở cùng một điểm thì mép cổ áo bị kéo chỗ nhiều chỗ ít, lượn sóng
    const two = B && E, chin = two ? new Float32Array(gw*gh*2) : data, data0 = data;
    if (B) { const { id, mv, sx, sy } = B; for (let n = 0; n < id.length; n++) { const o = id[n]*2; const [a, b, q] = K[i], m = n*6; chin[o] -= (a*mv[m]+b*mv[m+2]+q*mv[m+4])*sx; chin[o+1] -= (a*mv[m+1]+b*mv[m+3]+q*mv[m+5])*sy; } }
    if (!E) return; { const data = two ? new Float32Array(gw*gh*2) : data0;
    const { sx, sy, ids, sides, cells, jid, jow } = E, m = c.map((q, k) => q*EDGE[EK[k%NE]][3]);
    // nén tổng độ dời tại từng điểm (không nén thanh kéo): thêm thanh nào viền cũng chỉ thon thêm, không phình lại
    for (let n = 0, a = 0; n < ids.length; n++, a += CELL) { let q = 0; for (let k = 0, z = sides[n]; k < NE; k++) q += m[z+k]*cells[a+k+4]; if (!q) continue;
      const l = q/cells[a+1], g = cells[a]*q/Math.sqrt(1+l*l), o = ids[n]*2; data[o] -= g*cells[a+2]*sx; data[o+1] -= g*cells[a+3]*sy; }
    if (J[i]) for (let n = 0; n < jid.length; n++) { const o = jid[n]*2; data[o] -= J[i]*jow[n*2]*sx; data[o+1] -= J[i]*jow[n*2+1]*sy; }
    if (two) for (let n = 0, o = 0; n < gw*gh; n++, o += 2) { const a = data[o], b = data[o+1]; if (!a && !b) { data0[o] += chin[o]; data0[o+1] += chin[o+1]; continue; }
      const x = Math.max(0, Math.min(gw-1.001, n%gw+a*gw)), y = Math.max(0, Math.min(gh-1.001, (n/gw|0)+b*gh)), e = x|0, g = y|0, p = x-e, q = y-g, k = (g*gw+e)*2, l = k+gw*2; for (let z = 0; z < 2; z++) data0[o+z] += data[o+z]+(chin[k+z]*(1-p)+chin[k+2+z]*p)*(1-q)+(chin[l+z]*(1-p)+chin[l+2+z]*p)*q; } } });
  if (!any) return null; const out = { w:gw, h:gh, data }; if (!soon || !soon.late) edgeLast = { faces, seg, key, out }; return out;
}
/* viền mặt nạ có trùng mép thật của ảnh không (0..1): ngay ngoài viền mà màu vẫn y như bên trong viền là mặt nạ thiếu hay khuyết, hoặc người lẫn vào nền. Mép tóc có sợi tơ bay ra cũng không tính là chắc, kẻo sợi tóc bị kéo dài */
function* trust(img, hair, far, W, H) {
  const out = new Float32Array(W*H); if (!img || !img.width) return out;
  // chỉ cần biết đại khái quanh từng đoạn viền nên mặt nạ lớn thì xét trên bản thu nhỏ. lo, hi: viền ngoài và lõi chắc chắn, cách xa nhau là mặt nạ mờ (tóc tơ, lẫn nền)
  const s = Math.ceil(Math.max(W, H)/400), w = W/s|0, h = H/s|0, F = far(110, s); yield; const lo = far(40, s), hi = far(215, s); yield;
  const read = (m, a, b) => { const c = mk(a, b), x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, a, b); const d = x.getImageData(0, 0, a, b).data; c.width = 0; return d; };
  const Z = Math.max(w, h) > 280 ? 3 : 4, hd = hair && hair.width ? read(hair, w, h) : null, fine = read(img, w*Z, h*Z), d = new Uint8ClampedArray(w*h*4);
  const u = Math.max(w, h)/256, R = Math.round(6*u), a = (1.5*u)**2, b = (4*u)**2, G = 8*u, gw = Math.ceil(w/G)+1, gh = Math.ceil(h/G)+1, st = Math.max(1, Math.round(u)), sum = new Map(), rim = new Uint8Array(w*h); yield;
  for (let y = 0, i = 0; y < h; y++, yield) for (let q = 0; q < w; q++, i++) if (hi[i] === 0) rim[i] = (q >= R && F[i-R] > 0) || (q < w-R && F[i+R] > 0) || (y >= R && F[i-R*w] > 0) || (y < h-R && F[i+R*w] > 0) ? 1 : 0;
  for (let y = 0, i = 0; y < h; y++, yield) for (let q = 0; q < w; q++, i++) if (rim[i] || F[i] >= a && F[i] <= b) for (let c = 0; c < 3; c++) { let t = 0; for (let Y = 0; Y < Z; Y++) for (let X = 0; X < Z; X++) t += fine[((y*Z+Y)*w*Z+q*Z+X)*4+c]; d[i*4+c] = t/Z/Z; }
  const same = (q, y, o) => { for (let Y = Math.max(0, y-R); Y <= Math.min(h-1, y+R); Y += st) for (let X = Math.max(0, q-R); X <= Math.min(w-1, q+R); X += st) { const j = Y*w+X, k = j*4; if (rim[j] && Math.max(Math.abs(d[o]-d[k]), Math.abs(d[o+1]-d[k+1]), Math.abs(d[o+2]-d[k+2])) < 26) return true; } return false; };
  const wisp = (q, y) => { let n = 0, r = 0, g = 0, b = 0; for (let Y = Math.max(0, y-R); Y <= Math.min(h-1, y+R); Y += st) for (let X = Math.max(0, q-R); X <= Math.min(w-1, q+R); X += st) { const j = Y*w+X, k = j*4; if (rim[j] && hd[k] > 128) { n++; r += d[k]; g += d[k+1]; b += d[k+2]; } }
    if (!n) return false; r /= n; g /= n; b /= n; const P = []; for (let Y = 0; Y < Z; Y++) for (let X = 0; X < Z; X++) { const k = ((y*Z+Y)*w*Z+q*Z+X)*4; P.push([Math.hypot(fine[k]-r, fine[k+1]-g, fine[k+2]-b), k]); }
    // điểm tối nhất trong ô có phải là nền ở đó pha với màu tóc không
    P.sort((A, B) => A[0]-B[0]); const [l, k] = P[0], [m, o] = P[P.length*.6|0], t = l/(m || 1); return m > 40 && t < .8 && Math.hypot(fine[k]-r-(fine[o]-r)*t, fine[k+1]-g-(fine[o+1]-g)*t, fine[k+2]-b-(fine[o+2]-b)*t) < 22; };
  // vật mảnh dính vào người mà nằm ngoài mặt nạ (vòng tai, sợi râu): khác màu cả hai bên, và xa người hơn một chút thì không thấy màu đó nữa
  const B = 16*u, bw = Math.ceil(w/B), n0 = bw*Math.ceil(h/B)*4096, fw = w*Z, fh = h*Z, seen = [0, 1].map(() => new Uint8Array(n0)), memo = [0, 1].map(() => new Uint8Array(n0)), zone = f => f >= a && f < (8*u)**2 ? 0 : f > (18*u)**2 && f < (36*u)**2 ? 1 : -1;
  const hue = k => (fine[k]>>4)<<8 | (fine[k+1]>>4)<<4 | fine[k+2]>>4, cell = (q, y) => ((y/B|0)*bw+(q/B|0))*4096;
  for (let y = 0, i = 0; y < h; y++, yield) for (let q = 0; q < w; q++, i++) { const n = zone(F[i]); if (n >= 0) { const c = cell(q, y); for (let Y = 0; Y < Z; Y++) for (let X = 0; X < Z; X++) seen[n][c+hue(((y*Z+Y)*fw+q*Z+X)*4)] = 1; } }
  const known = (n, q, y, k) => { const v = hue(k), c = cell(q, y), m = c+v, S = seen[n]; if (memo[n][m]) return memo[n][m] === 1; const r = v>>8, g = v>>4&15, b = v&15, X = q/B|0;
    const find = () => { for (let Y = -1; Y < 2; Y++) for (let l = -1; l < 2; l++) { const o = c+(Y*bw+l)*4096; if (o < 0 || o >= n0 || X+l < 0 || X+l >= bw) continue; for (let e = Math.max(0, r-1); e <= Math.min(15, r+1); e++) for (let f = Math.max(0, g-1); f <= Math.min(15, g+1); f++) for (let j = Math.max(0, b-1); j <= Math.min(15, b+1); j++) if (S[o+(e<<8|f<<4|j)]) return true; } return false; };
    const on = find(); memo[n][m] = on ? 1 : 2; return on; };
  const J = Math.round(2.2*u*Z), J2 = Math.round(J*.7), WAY = [[J, 0], [0, J], [J2, J2], [J2, -J2]];
  const stuck = (n, q, y) => { for (let Y = 0; Y < Z; Y++) for (let X = 0; X < Z; X++) { const x = q*Z+X, z = y*Z+Y, k = (z*fw+x)*4; if (known(n, q, y, k)) continue;
    for (const [e, f] of WAY) { if (x < e || x+e >= fw || z < Math.abs(f) || z+Math.abs(f) >= fh) continue; const o = (f*fw+e)*4; let n = 0, m = 0, t = 0; for (let c = 0; c < 3; c++) { const a = fine[k+c]-fine[k+o+c], b = fine[k+c]-fine[k-o+c]; n += a*a; m += b*b; t += a*b; } if (Math.min(n, m) > 1600 && t > .6*Math.sqrt(n*m)) return true; } } return false; };
  // nền vốn đã đầy vật nhỏ mỗi cái một màu (kệ sách) thì không phân biệt được, coi như của nền
  let away = 0, odd = 0; for (let y = 0; y < h; y += 2, yield) for (let q = y/2%2; q < w; q += 2) if (zone(F[y*w+q]) === 1) { away++; if (stuck(0, q, y)) odd++; }
  // khe hẹp có người ở cả hai bên (kẽ ngón tay): tắt nhanh thì đường kẻ dưới đầu ngón bị răng cưa
  const K = Math.round(9*u), gap = (q, y, i) => { const hit = (X, Y) => { for (let k = 1; k <= K; k++) { const x = q+X*k, z = y+Y*k; if (x < 0 || z < 0 || x >= w || z >= h) return false; if (F[i+(Y*w+X)*k] === 0) return true; } return false; }; return (hit(-1, 0) && hit(1, 0)) || (hit(0, -1) && hit(0, 1)) || (hit(-1, -1) && hit(1, 1)) || (hit(-1, 1) && hit(1, -1)); };
  for (let y = 0, i = 0; y < h; y++, yield) for (let q = 0; q < w; q++, i++) if (F[i] >= a && F[i] <= b) { const k = (y/G|0)*gw+(q/G|0); let s = sum.get(k); if (!s) sum.set(k, s = [0, 0, 0, 0, 0, 0, 0, 0]); s[0]++; s[1] += q; s[2] += y; const poor = Math.sqrt(hi[i])-Math.sqrt(lo[i]) > 4.5*u || same(q, y, i*4) || (hd && wisp(q, y)); if (poor) s[7]++; if (gap(q, y, i)) s[3] += 3; else if (poor) s[3]++; else if (stuck(1, q, y)) { s[4]++; s[5] += q; s[6] += y; } }
  if (!sum.size) return out;
  // tỉ lệ sai của các đoạn viền gần nhất, tính trên lưới thưa và chuyển thật êm: đổi gấp thì nền bị gãy
  const tied = odd > away*.11 ? [] : [...sum.values()].filter(s => s[4] > 2).map(s => [s[5]/s[4], s[6]/s[4]]), L = [...sum.values()].map(s => [s[0], s[1]/s[0], s[2]/s[0], s[3], s[7]]), g = new Float32Array(gw*gh), g2 = new Float32Array(gw*gh), z = (12*u)**2;
  for (let y = 0; y < gh; y++, yield) for (let q = 0; q < gw; q++) { let n = 0, m = 0, n2 = 0; for (const [k, X, Y, e, e2] of L) { const r = 1/((X-q*G)**2+(Y-y*G)**2+z)**3; n += e*r; n2 += e2*r; m += k*r; } g2[y*gw+q] = 1-ease((n2/m-.15)/.35); const t = Math.min(1, Math.max(0, n/m-.08)/.3); let c = 1; for (const [X, Y] of tied) c = Math.min(c, unit((Math.hypot(X-q*G, Y-y*G)/u-16)/24)); g[y*gw+q] = (1-t*t*(3-2*t))*ease(c); }
  for (let y = 0, i = 0; y < H; y++, yield) for (let q = 0; q < W; q++, i++) { const X = Math.min(q/s, w-1)/G, Y = Math.min(y/s, h-1)/G, k = X|0, l = Y|0, e = X-k, f = Y-l, o = l*gw+k; out[i] = (g[o]*(1-e)+g[o+1]*e)*(1-f)+(g[o+gw]*(1-e)+g[o+gw+1]*e)*f; }
  out.wall = (X, Y) => { X = Math.min(X/s, w-1)/G; Y = Math.min(Y/s, h-1)/G; const k = X|0, l = Y|0, e = X-k, f = Y-l, o = l*gw+k; return (g2[o]*(1-e)+g2[o+1]*e)*(1-f)+(g2[o+gw]*(1-e)+g2[o+gw+1]*e)*f; };
  return out;
}
/* khoảng cách (theo cạnh dài của ảnh) từ mỗi điểm tới người gần nhất, để giữ yên khung cảnh khi nắn; số thứ hai: mặt nạ quanh đó đáng tin tới đâu (0..1), không đưa ảnh vào thì là 0.
   Mỗi yield là một chỗ nghỉ được: distField làm một mạch, distSoon nhường màn hình vẽ giữa chừng, kết quả y như nhau */
function* distSteps(seg, img, hair) {
  const w = seg.width, h = seg.height, d = seg.getContext('2d').getImageData(0, 0, w, h).data, INF = 1e9;
  const n = Math.max(w, h), f = new Float64Array(n), V = new Int32Array(n), Z = new Float64Array(n+1);
  const line = (F, o, st, m) => { for (let i = 0; i < m; i++) f[i] = F[o+i*st]; let k = 0; V[0] = 0; Z[0] = -INF; Z[1] = INF;
    for (let q = 1; q < m; q++) { let s; do { s = ((f[q]+q*q)-(f[V[k]]+V[k]*V[k]))/(2*(q-V[k])); } while (s <= Z[k] && --k > -1); k++; V[k] = q; Z[k] = s; Z[k+1] = INF*10; }
    k = 0; for (let q = 0; q < m; q++) { while (Z[k+1] < q) k++; F[o+q*st] = (q-V[k])**2+f[V[k]]; } };
  const far = (th, s = 1) => { const a = w/s|0, b = h/s|0, o = s>>1, F = new Float32Array(a*b); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { const i = ((y*s+o)*w+x*s+o)*4; F[y*a+x] = Math.max(d[i+1], d[i+2]) > th ? 0 : INF; } for (let x = 0; x < a; x++) line(F, x, a, b); for (let y = 0; y < b; y++) line(F, y*a, 1, a); return F; };
  const F = far(110); yield; const T = yield* trust(img, hair, far, w, h), out = new Float32Array(w*h*2), S = (x, y) => Math.min(4, Math.sqrt(F[Math.max(0, Math.min(h-1, y))*w+Math.max(0, Math.min(w-1, x))])/n);
  for (let y = 0; y < h; y++, yield) for (let x = 0; x < w; x++) { let a = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) a += S(x+i, y+j)*(2-Math.abs(i))*(2-Math.abs(j)); out[(y*w+x)*2] = a/16; out[(y*w+x)*2+1] = T[y*w+x]; }
  return { w, h, data:out, wall:T.wall };
}
const distField = (...a) => { const g = distSteps(...a); let r; do r = g.next(); while (!r.done); return r.value; };
/* rest: nhường một lượt; trả về true là thôi, khỏi làm nữa */
async function distSoon(rest, ...a) { const g = distSteps(...a); let r, t = performance.now(); while (!(r = g.next()).done) if (performance.now()-t > 50) { if (await rest()) return null; t = performance.now(); } return r.value; }

/* ---------- nền sau viền hàm và cổ ----------
   Người thu lại thì lộ ra một dải nền trước đó bị che. Kéo giãn nền ra lấp thì vạch thẳng bị cong, nên tìm sẵn cho từng điểm trong dải ấy một chỗ nền giống nhất
   ở gần đó (PatchMatch, từ cỡ nhỏ tới cỡ lớn). Chỉ nhớ độ dời tới chỗ ấy, không nhớ màu, nên nền đang làm mờ hay đổi màu vẫn khớp.
   Mỗi ô bốn số: dời ngang, dời dọc, mức tin được (16 nấc)*2 + dải sát viền, chênh sáng */
const WALL = 200, DEEP = .24; // bề ngang mặt trên lưới; dải nền sâu vào sau viền người
const wallCache = new WeakMap(); let wallRun = null, wallHere = !window.Worker; // luồng phụ đang chạy; máy không mở được luồng phụ thì tính tại chỗ từng đoạn
/* giao số liệu cho luồng phụ (mã lấy ngay từ các hàm dưới đây nên không cần tải thêm tệp, mất mạng vẫn chạy); chỉ giữ một luồng, việc mới tới thì bỏ việc cũ */
function wallSend(o, inp) {
  wallStop(); let url = '', w = null; const end = () => { if (wallRun === w) wallRun = null; if (w) w.terminate(); w = null; }, bad = () => { wallHere = true; end(); };
  try { url = URL.createObjectURL(new Blob([`postMessage('hi');const unit=${unit},ease=${ease};${[spread, wallBeat, wallSolve, wallCore].join('\n')}
onmessage=e=>{const g=wallCore(e.data);let r;do r=g.next();while(!r.done);postMessage(r.value,r.value?[r.value.data.buffer]:[])}`], { type:'text/javascript' })); const k = w = wallRun = new Worker(url); let hi = false; const gone = () => o.far === k && wallRun === k && (o.far = null, bad(), true); w.due = performance.now()+2e4; late2(HELLO, () => !hi && gone()); late2(2e4+50, gone);
    w.onmessage = e => { if (e.data === 'hi') { hi = true; return; } if (o.far === w) { o.far = o.was = null; o.out = e.data || { none:true }; } end(); if (window.Shape.wallDone) window.Shape.wallDone(); }; w.onerror = e => { e.preventDefault(); bad(); };
    w.postMessage(inp, [inp.px, inp.need, inp.sp, inp.sure, inp.co].map(a => a.buffer)); o.far = w; return true; }
  catch (e) { bad(); return false; } finally { if (url) setTimeout(() => URL.revokeObjectURL(url), 5000); }
}
/* mở ảnh khác hay cần làm xong ngay thì thôi luồng phụ */
function wallStop() { if (wallRun) { wallRun.terminate(); wallRun = null; } }
/* ms 0: chỉ hỏi; có ms mà trả false: luồng phụ đang tính, khỏi chờ; chưa xong thì trả undefined (hoặc bản cũ có ghi old), không dựng được thì null. Bỏ ms: làm cho xong luôn */
function wallFill(faces, from, ms) {
  let o = wallCache.get(faces); if (!o || o.dist !== from.dist || !neckKept(o, from)) wallCache.set(faces, o = { dist:from.dist, img:from.img, seg:from.seg, tag:from.tag, base:from.base, was:o && (o.dist === from.dist || o.seg === from.seg) ? o.out || o.was : null }); // làm nét thì hình dáng y nguyên: dùng tạm nền cũ tới khi dựng xong
  if (!o.out && ms !== 0) {
    if (o.far) { if (ms && o.far === wallRun && performance.now() < wallRun.due) return false; if (o.far === wallRun) { if (ms) wallHere = true; wallStop(); } o.far = null; } // luồng phụ hỏng, quá lâu hoặc cần ngay: tính lại tại chỗ
    if (ms && !o.job && faces.map((_, i) => prime(faces, i, from.img.width, from.img.height, from, ms, true)).includes(false)) return wallHere ? null : false; // dải nền tính theo số đo viền nên chờ phần ấy xong
    if (!o.job) { o.job = wallPrep(faces, from); o.prep = true; }
    let r = drain(o.job, ms); if (r && o.prep) { o.prep = false; const v = r.value; o.job = null; if (v) { o.box = v.box; if (ms && !wallHere && wallSend(o, v)) return false; o.job = wallCore(v); r = ms ? null : drain(o.job); } }
    if (r) { o.job = o.was = null; o.out = r.value || { none:true }; } }
  if (ms === 0) return o.out ? o.out.none ? null : o.out : o.was && !o.was.none ? { ...o.was, old:true } : undefined; return o.out || null;
}
/* lan khoảng cách ra cả lưới, quét hai lượt */
function* spread(D, w, h) {
  for (let j = 0, i = 0; j < h; j++) { if (!(j & 63)) yield; for (let q = 0; q < w; q++, i++) { if (q) D[i] = Math.min(D[i], D[i-1]+1); if (j) { D[i] = Math.min(D[i], D[i-w]+1); if (q) D[i] = Math.min(D[i], D[i-w-1]+1.4); if (q < w-1) D[i] = Math.min(D[i], D[i-w+1]+1.4); } } }
  for (let j = h-1, i = w*h-1; j >= 0; j--) { if (!(j & 63)) yield; for (let q = w-1; q >= 0; q--, i--) { if (q < w-1) D[i] = Math.min(D[i], D[i+1]+1); if (j < h-1) { D[i] = Math.min(D[i], D[i+w]+1); if (q < w-1) D[i] = Math.min(D[i], D[i+w+1]+1.4); if (q) D[i] = Math.min(D[i], D[i+w-1]+1.4); } } }
}
/* phần cần tới canvas và số đo khuôn mặt: gom hết thành mảng số, còn lại wallCore chỉ tính trên số nên chạy được ở luồng phụ */
function* wallPrep(faces, { img, seg, hair, dist }) {
  const W = img.width, H = img.height, big = Math.max(W, H), F = faces.map(f => frame(f, W, H)), top = Math.max(...F.map(f => f.fw)), use = F.filter(f => f.fw > top*.4), k = Math.min(1, WALL/Math.min(...use.map(f => f.fw)), 900/big), gw = Math.round(W*k), gh = Math.round(H*k), d0 = .0055*unit(Math.max(.15, top/big/.25));
  const boxes = []; for (const { P, u, v, fw } of use) { if (fw*k < 60) continue; const C = [[-1.35, -1.1], [1.35, -1.1], [-1.35, 1.1], [1.35, 1.1]].map(([a, b]) => add(add(P[152], u, a*fw), v, b*fw)), r = c => C.map(p => p[c]*k), cl = (a, m) => Math.max(0, Math.min(m, Math.round(a))); boxes.push({ P, u, v, fw, x0:cl(Math.min(...r(0)), gw), x1:cl(Math.max(...r(0)), gw), y0:cl(Math.min(...r(1)), gh), y1:cl(Math.max(...r(1)), gh) }); }
  const A = boxes.filter(b => b.x1-b.x0 > 24 && b.y1-b.y0 > 24); if (!A.length) return null;
  const X0 = Math.min(...A.map(b => b.x0)), Y0 = Math.min(...A.map(b => b.y0)), w = Math.max(...A.map(b => b.x1))-X0, h = Math.max(...A.map(b => b.y1))-Y0, c = mk(w, h), x = c.getContext('2d', { willReadFrequently:true }), px = new Uint8ClampedArray(w*h*4);
  // thu nhỏ từng băng một cho khỏi khựng, màu vẫn y như vẽ một lần
  x.imageSmoothingQuality = 'high'; for (let y = 0, m = Math.ceil(h/6); y < h; y += m) { yield; const e = Math.min(m, h-y); x.save(); x.beginPath(); x.rect(0, y, w, e); x.clip(); x.drawImage(img, X0/gw*W, Y0/gh*H, w/gw*W, h/gh*H, 0, 0, w, h); x.restore(); px.set(x.getImageData(0, y, w, e).data, y*w*4); } c.width = 0; yield;
  // dải chỉ cần sâu bằng mức các thanh dời được viền ở chỗ đó: thử kéo hết các thanh rồi đo, nơi khác thì khỏi tìm, riêng quanh cổ luôn có một dải nông cho các thanh cỡ mặt, cổ
  const was = edgeLast, need = new Float32Array(w*h); for (const s of [{ dchin:1 }, { jaw:1, slim:1, jowl:1 }]) { const e = edgeField(faces, faces.map(() => s), W, H, seg, hair); edgeLast = was; yield; if (e) for (let j = 0, i = 0; j < h; j++) { if (!(j & 31)) yield; const b = Math.min(e.h-1, (j+Y0+.5)/gh*e.h|0)*e.w; for (let q = 0; q < w; q++, i++) { const o = (b+Math.min(e.w-1, (q+X0+.5)/gw*e.w|0))*2, l = Math.hypot(e.data[o]*gw, e.data[o+1]*gh); if (l > need[i]) need[i] = l; } } }
  const n = w*h, sp = new Float32Array(n), sure = new Float32Array(n), co = new Uint8Array(n), { w:dw, h:dh, data:dd } = dist; for (let j = 0, i = 0; j < h; j++) for (let q = 0; q < w; q++, i++) { if (!q && !(j & 31)) yield; const a = Math.max(0, Math.min(dw-1.001, (q+X0+.5)/gw*dw-.5)), b = Math.max(0, Math.min(dh-1.001, (j+Y0+.5)/gh*dh-.5)), e = a|0, f = b|0, r = a-e, t = b-f, o = (f*dw+e)*2; sp[i] = (dd[o]*(1-r)+dd[o+2]*r)*(1-t)+(dd[o+dw*2]*(1-r)+dd[o+dw*2+2]*r)*t; }
  for (let j = 0, i = 0; j < h; j++) for (let q = 0; q < w; q++, i++) { if (!q && !(j & 15)) yield; let s = 0; for (const { P, u, v, fw } of A) { const a = (q+X0+.5)/k-P[152][0], b = (j+Y0+.5)/k-P[152][1], X = Math.abs(a*u[0]+b*u[1])/fw, Y = (a*v[0]+b*v[1])/fw; if (X < .7 && Y > -.4 && Y < .55) co[i] = 1; s = Math.max(s, (1-ease((X-1)/.15))*ease((Y+.95)/.15)*(1-ease((Y-.75)/.15))); } sure[i] = s && dist.wall ? s*dist.wall((q+X0+.5)/gw*dw, (j+Y0+.5)/gh*dh) : 0; }
  return { w, h, gw, gh, k, big, top, d0, deep:DEEP*top*k, box:[X0/gw, Y0/gh, w/gw, h/gh], px, need, sp, sure, co };
}
function* wallCore({ w, h, gw, gh, k, big, top, d0, deep, box, px, need, sp, sure, co }) {
  const n = w*h, data = new Float32Array(n*4), D = new Float32Array(n); for (let i = 0; i < n; i++) { need[i] *= -3; D[i] = sp[i] > 1e-4 ? 0 : 1e6; } yield* spread(need, w, h); for (let i = 0; i < n; i++) need[i] /= -3;
  // cls: 0 nền thấy được, 1 dải cần tìm, 2 phần người ở sâu hơn; D: vào sâu sau viền bao nhiêu ô
  yield* spread(D, w, h);
  yield; const cls = new Uint8Array(n), far = new Float32Array(n); for (let i = 0; i < n; i++) far[i] = need[i] > top*k*.004 ? Math.min(deep, need[i]*1.35+top*k*.03) : 0;
  for (let i = 0; i < n; i++) { if (!(i & 32767)) yield; if (co[i]) far[i] = Math.max(far[i], top*k*.09); cls[i] = sp[i] >= d0 ? 0 : sure[i] > .05 && D[i] < far[i] ? 1 : 2; }
  const rgb = new Float32Array(n*3); for (let i = 0; i < n; i++) { if (!(i & 32767)) yield; for (let j = 0; j < 3; j++) rgb[i*3+j] = px[i*4+j]/255; }
  // mặt nạ thô nên dải sát viền có cả nền thật: ô nào cùng màu với nền gần đó, khác hẳn màu da phía trong, và quanh nó cũng vậy thì coi là nền thấy được
  yield; const like = new Uint8Array(n), hue = (i, o) => Math.max(Math.abs(px[i*4]-px[o*4]), Math.abs(px[i*4+1]-px[o*4+1]), Math.abs(px[i*4+2]-px[o*4+2])), rim = []; for (let i = 0; i < n; i++) if (!cls[i]) like[i] = 1; else if (cls[i] === 1 && D[i]/k/big < .0065) rim.push(i);
  const in9 = .009*k*big, in3 = .003*k*big; let c0 = 0; for (const i of rim) { if (!(++c0 & 63)) yield; let a = 255, b = 255; const x = i%w, y = i/w|0; ring: for (let v = Math.max(0, y-13); v <= Math.min(h-1, y+13); v++) for (let u = Math.max(0, x-13); u <= Math.min(w-1, x+13); u++) { const o = v*w+u; if (!cls[o]) { if (a > 6) a = Math.min(a, hue(i, o)); } else if (D[o] > in9 && (b = Math.min(b, hue(i, o))) <= 36) break ring; } if (a < 16 && b > 36 && b > a*4) like[i] = 1; }
  yield; for (const i of rim) { const x = i%w, y = i/w|0; if (!like[i] || !x || !y || x > w-2 || y > h-2) continue; let all = true; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (!like[i+v*w+u]) all = false; if (all) cls[i] = 0; }
  // ngược lại, mặt nạ hụt: ô ngoài viền khác nền phía xa (lạ) mà giống da phía trong, hay dính liền với ô như thế, thì vẫn là người; hụt quá nhiều thì chỗ đó thôi, để cách cũ làm
  yield; const odd = new Uint8Array(n), body = [], bad = new Float32Array(n).fill(1e6); for (let i = 0, c = 0; i < n; i++) { if (cls[i] || sp[i] < d0*.6 || sp[i] > .0135 || !sure[i]) continue; if (!(++c & 63)) yield; let a = 255, b = 255; const x = i%w, y = i/w|0; ring: for (let v = Math.max(0, y-16); v <= Math.min(h-1, y+16); v++) for (let u = Math.max(0, x-16); u <= Math.min(w-1, x+16); u++) { const o = v*w+u; if (sp[o] > .0165) { if ((a = Math.min(a, hue(i, o))) <= 16) break ring; } else if (b > 4 && D[o] > in3) b = Math.min(b, hue(i, o)); } if (a > 16) { odd[i] = 1; if (b < Math.min(20, a*.5)) { odd[i] = 2; body.push(i); } } }
  let lost = false; for (let z = 0; z < body.length; z++) { const i = body[z]; if (sp[i] > .011) { bad[i] = 0; lost = true; } for (const o of [1, -1, w, -w, w+1, w-1, 1-w, -w-1]) if (odd[i+o] === 1) { odd[i+o] = 2; body.push(i+o); } }
  yield; for (const i of body) for (const o of [0, 1, -1, w, -w, w+1, w-1, 1-w, -w-1]) if (i+o >= 0 && i+o < n && !cls[i+o]) cls[i+o] = 1;
  if (lost) { yield* spread(bad, w, h); const u = top*k; for (let i = 0; i < n; i++) sure[i] *= ease((bad[i]/u-.05)/.08); }
  const R = 3, L = [{ w, h, rgb, cls }], seed = Int32Array.of(7), rnd = () => { let a = seed[0]; a ^= a << 13; a ^= a >>> 17; a ^= a << 5; seed[0] = a; return (a >>> 0)/4294967296; };
  while (L.length < 5 && Math.min(L[0].w, L[0].h) > 40) { yield; const a = L[0], w = a.w >> 1, h = a.h >> 1, b = { w, h, rgb:new Float32Array(w*h*3), cls:new Uint8Array(w*h) }; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (!x && !(y & 15)) yield; let m = 0, t = 0, r = 0, g = 0, e = 0; for (let j = 0, q = (y*a.w+x)*2; j < 4; j++, q += j === 2 ? a.w-1 : 1) { const c = a.cls[q]; if (c) { t |= c; continue; } m++; r += a.rgb[q*3]; g += a.rgb[q*3+1]; e += a.rgb[q*3+2]; } b.cls[i] = t & 1 || t; if (m) { b.rgb[i*3] = r/m; b.rgb[i*3+1] = g/m; b.rgb[i*3+2] = e/m; } } L.unshift(b); }
  const beat = L.length > 1 ? yield* wallBeat(L[L.length-1], L[L.length-2]) : [];
  let up = null; for (const [j, l] of L.entries()) { const last = j === L.length-1; up = yield* wallSolve(l, up, last ? 2 : l.w*l.h < 6000 ? 8 : 4, rnd, R, last, beat, 2**(j+1-L.length)); } if (!up) return null; // tầng nhỏ quá không còn mảng nền nào thì bỏ, bắt đầu từ tầng sau
  // chênh sáng ở mép dải được san dần vào trong, để tường sáng dần không lộ mép
  const { nn, T } = up, lum = new Float64Array(n), gain = new Float32Array(n), inn = Int32Array.from(T.filter(t => cls[t] === 1)), by = new Uint8Array(n); for (let i = 0; i < n; i++) { lum[i] = rgb[i*3]*.3+rgb[i*3+1]*.59+rgb[i*3+2]*.11; by[i] = cls[i] === 1 || nn[i] >= 0 ? 1 : 0; } yield;
  let c8 = 0; for (const t of T) if (!cls[t]) { if (!(++c8 & 255)) yield; let a = 0, b = 0, z = 0; for (let v = -2; v <= 2; v++) for (let q = -2; q <= 2; q++) { const i = t+v*w+q, s = nn[t]+v*w+q; if (i < 0 || i >= n || cls[i]) continue; a += lum[i]; b += lum[s]; z++; } const g = z > 8 ? (a+.02*z)/(b+.02*z)-1 : 0; gain[t] = Math.abs(g) < .1 ? g : 0; }
  for (let it = 0; it < 50; it++) { if (!(it & 1)) yield; for (let i = 0; i < inn.length; i++) { const t = inn[it & 1 ? i : inn.length-1-i]; let a = 0, z = 0; if (t > 0 && by[t-1]) { a += gain[t-1]; z++; } if (t+1 < n && by[t+1]) { a += gain[t+1]; z++; } if (t >= w && by[t-w]) { a += gain[t-w]; z++; } if (t+w < n && by[t+w]) { a += gain[t+w]; z++; } if (z) gain[t] += (a/z-gain[t])*1.6; } }
  const part = new Map(); for (const e of [1, -1]) for (const [u, v, a, b] of beat) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const k = (v*e+y)*4096+u*e+x, f = [a*e-x, b*e-y], o = part.get(k); if (!o || Math.hypot(...f) < Math.hypot(...o)) part.set(k, f); } const none = [0, 0]; // lệch nhịp dưới một ô thì đưa về đúng nhịp
  for (let i = 0; i < n; i++) { if (!(i & 32767)) yield; const o = i*4, t = cls[i], s = nn[i], z = sp[i] > 1e-4 ? (sp[i] < d0 || t === 1 ? 1 : 0) : 1-ease((D[i]/k/big-.004)/.004); if (t === 1) { const X = s%w-i%w, Y = (s/w|0)-(i/w|0), f = part.get(Y*4096+X) || none; data[o] = (X+f[0])/gw; data[o+1] = (Y+f[1])/gh; data[o+3] = gain[i]; } data[o+2] = t === 2 ? 0 : Math.round(sure[i]*(t === 1 && D[i] ? 1-ease((D[i]/far[i]-.85)/.15) : 1)*15)*2+z*.99; }
  return { w, h, data, box, T:T.length };
}
/* nhịp của nền (gạch, ô lưới, song cửa): dời cả nền đi bao nhiêu ô thì trùng lại chính nó. Lấy mẫu ở nền thấy được quanh dải, dò mọi độ dời tới 64 ô trên tầng nhỏ b rồi soi kỹ trên tầng lớn a.
   Trả [ngang, dọc, phần lẻ ngang, phần lẻ dọc]; nền không có nhịp thì rỗng, mọi thứ như cũ */
function* wallBeat(a, b) {
  let seed = 9; const rnd = () => (seed = seed*16807%2147483647)/2147483647;
  const prep = ({ w, h, rgb, cls }, N) => { const n = w*h, lum = new Float32Array(n), D = new Float32Array(n), A = [], B = [], P = new Int32Array(N); for (let i = 0; i < n; i++) { lum[i] = cls[i] ? -9 : rgb[i*3]*.3+rgb[i*3+1]*.59+rgb[i*3+2]*.11; D[i] = cls[i] === 1 ? 0 : 1e6; } for (const _ of spread(D, w, h)); const far = Math.max(w, h)*.12;
    for (let y = 2; y < h-2; y++) for (let i = y*w+2, e = i+w-4; i < e; i++) if (D[i] < far && lum[i] >= 0 && lum[i-1] >= 0 && lum[i+1] >= 0 && lum[i-w] >= 0 && lum[i+w] >= 0) (Math.abs(lum[i+1]-lum[i-1])+Math.abs(lum[i+w]-lum[i-w]) > .06 ? A : B).push(i);
    if (A.length > 60) for (let i = 0; i < N; i++) { const L = i < N*.7 || !B.length ? A : B; P[i] = L[rnd()*L.length|0]; } const diff = (u, v) => { let e = 0, m = 0; for (let i = 0; i < N; i++) { const t = P[i], x = t%w+u, q = t+v*w+u; if (x < 0 || x >= w || q < 0 || q >= n || lum[q] < 0) continue; const d = lum[t]-lum[q]; e += Math.min(d*d, .03); m++; } return m > N*.35 ? e/m : 9; };
    return { w, n, lum, A, diff }; };
  const s = prep(b, 500); yield; if (s.A.length <= 60) return []; const G = 32, S = 2*G+1, E = new Float32Array(S*(G+1)).fill(9), all = []; for (let v = 0; v <= G; v++) { yield; for (let u = v ? -G : 0; u <= G; u++) if ((E[v*S+u+G] = s.diff(u, v)) < 9) all.push(E[v*S+u+G]); }
  if (all.length < 200) return []; const mid = all.sort((x, y) => x-y)[all.length >> 1], at = (u, v) => v < 0 ? E[-v*S-u+G] : E[v*S+u+G], C = [], out = []; for (let u = -G; u < 0; u++) E[u+G] = E[G-u];
  for (let v = 0; v < G; v++) for (let u = -G+1; u < G; u++) { const e = at(u, v); if (u*u+v*v < 16 || (!v && u < 0) || e > mid*.6) continue; let low = true; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (at(u+x, v+y) < e) low = false; if (low) C.push([e, u, v]); }
  yield; const { w, n, lum, A, diff } = prep(a, 700); yield; if (A.length < 200) return [];
  for (const [, x0, y0] of C.sort((x, y) => x[0]-y[0]).slice(0, 20)) { yield; let e = 9, u = 0, v = 0; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const d = diff(x0*2+x, y0*2+y); if (d < e) { e = d; u = x0*2+x; v = y0*2+y; } } if (e > mid*.3) continue;
    // phần lẻ: nền trượt thêm bao nhiêu thì khớp nhất, suy từ độ dốc màu ở cả hai chỗ
    let fx = 0, fy = 0; for (let it = 0; it < 2; it++) { let a = 1e-3, b = 0, c = 1e-3, p = 0, q = 0; for (const t of A) { const s = t+v*w+u, x = t%w+u; if (x < 1 || x >= w-1 || s < w || s >= n-w) continue; const l = lum[s-1], r = lum[s+1], o = lum[s-w], k = lum[s+w], m = lum[s]; if (Math.min(l, r, o, k, m) < 0) continue;
        const X = (r-l+lum[t+1]-lum[t-1])/4, Y = (k-o+lum[t+w]-lum[t-w])/4, d = lum[t]-m-(fx > 0 ? r-m : m-l)*fx-(fy > 0 ? k-m : m-o)*fy; if (Math.abs(d) > .2) continue; a += X*X; b += X*Y; c += Y*Y; p += X*d; q += Y*d; }
      const z = (a*c-b*b)/.65, cl = x => Math.max(-.6, Math.min(.6, x)); fx = cl(fx+(p*c-q*b)/z); fy = cl(fy+(q*a-p*b)/z); } out.push([u, v, fx, fy, e]); }
  return out.sort((x, y) => x[4]-y[4]).slice(0, 12);
}
/* một tầng: tìm cho mỗi ô trong dải (và viền rộng R quanh dải) mảng nền giống nhất rồi dựng màu theo các mảng ấy */
function* wallSolve({ w, h, rgb, cls }, up, turns, rnd, R, last, beat, sh) {
  const n = w*h, M = (2*R+1)**2, ok = new Uint8Array(n), src = [], T = [], nn = new Int32Array(n).fill(-1), cost = new Float32Array(n).fill(1e9), far = 1/(w*w+h*h);
  // quanh mỗi ô trong bán kính R có gì: bit 1 dải cần tìm, bit 2 người. Gộp theo hàng rồi theo cột
  const row = new Uint8Array(n); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { let m = 0; for (let u = Math.max(0, x-R), e = Math.min(w-1, x+R); u <= e; u++) m |= cls[y*w+u]; row[i] = m; } yield;
  for (let y = 0, i = 0; y < h; y++) { if (!(y & 31)) yield; for (let x = 0; x < w; x++, i++) { if (cls[i] === 2) continue; let m = 0; for (let v = Math.max(0, y-R), e = Math.min(h-1, y+R); v <= e; v++) m |= row[v*w+x]; if (!m && x >= R && y >= R && x < w-R && y < h-R) { ok[i] = 1; src.push(i); } if (m & 1) T.push(i); } }
  if (src.length < 30 || !T.length) return null;
  const rim = T.filter(t => !cls[t]), inn = Int32Array.from(T.filter(t => cls[t] === 1)), L = inn.length, TT = Int32Array.from(T);
  // tin: điểm trong dải càng xa nền thật càng ít được tin; lop: các lớp từ mép vào trong
  const tin = new Float32Array(n).fill(1.8), lop = []; { const at = new Int32Array(n); for (const t of inn) at[t] = -1; const open = (o, z) => cls[o] < 2 && at[o] >= 0 && at[o] < z; let left = L, now = inn;
    for (let g = .8, z = 1; left; g *= .8, z++) { let out = []; for (const t of now) { if (at[t] >= 0) continue; const x = t%w; if ((x && open(t-1, z)) || (x < w-1 && open(t+1, z)) || (t >= w && open(t-w, z)) || (t+w < n && open(t+w, z))) { at[t] = z; out.push(t); } }
      if (!out.length) out = Array.from(inn).filter(t => at[t] < 0); for (const t of out) { at[t] = z; tin[t] = Math.max(.05, g); } left -= out.length; lop.push(out);
      const next = []; for (const t of out) { const x = t%w; for (const o of [x ? t-1 : t, x < w-1 ? t+1 : t, t >= w ? t-w : t, t+w < n ? t+w : t]) if (at[o] === -1) { at[o] = -2; next.push(o); } } for (const o of next) at[o] = -1; now = next.sort((a, b) => a-b); yield; } }
  // hướng của các vạch ở nền sát dải: thử dời dọc theo vạch trước, nhờ vậy vạch nối thẳng
  const ways = []; { const B = 24, H = new Float64Array(B), C = new Float64Array(B), lum = i => rgb[i*3]*.3+rgb[i*3+1]*.59+rgb[i*3+2]*.11, N = Math.max(6, Math.round(Math.min(w, h)*.04)), by = new Set(); for (const t of rim) for (const o of [t, t-N, t+N, t-N*w, t+N*w]) if (o >= w && o < n-w && !cls[o] && o%w && o%w < w-1) by.add(o);
    for (const i of by) { if (cls[i-1] || cls[i+1] || cls[i-w] || cls[i+w]) continue; const a = lum(i+1)-lum(i-1), b = lum(i+w)-lum(i-w), m = a*a+b*b; if (m < .0016) continue; const q = (Math.atan2(b, a)/Math.PI+2)%1*B, j = Math.round(q)%B; H[j] += m; C[j] += m*(q-Math.round(q)); }
    for (let z = 0, top = Math.max(...H); z < 3; z++) { const j = H.indexOf(Math.max(...H)); if (!(H[j] > top*.12)) break; let m = 0, c = 0; for (const e of [-1, 0, 1]) { const k = (j+e+B)%B; m += H[k]; c += C[k]+e*H[k]; } const a = (j+c/m)/B*Math.PI, ux = -Math.sin(a), uy = Math.cos(a); for (const e of [-1, 0, 1]) H[(j+e+B)%B] = 0;
      for (const r of [[5, 9], [10, 16], [17, 26], [27, 42]]) { let best = 9, q = null; for (let l = r[0]; l <= r[1]; l++) { const X = Math.round(ux*l), Y = Math.round(uy*l), e = Math.abs(X*uy-Y*ux); if (e < best-.01) { best = e; q = [X, Y]; } } ways.push(q, [-q[0], -q[1]]); } } }
  yield; // take: gom mảng quanh ô t một lần; gap: mảng ấy khác mảng quanh s bao nhiêu, quá lim thì thôi sớm
  const pO = new Int32Array(M), pR = new Float64Array(M), pG = new Float64Array(M), pB = new Float64Array(M), pT = new Float64Array(M); const Q = 68, tune = new Float64Array((2*Q+1)**2).fill(beat.length ? 5e-4 : 0), pm = new Float64Array(1); let pn = 0, tx = 0, ty = 0;
  const take = t => { const x = t%w, y = t/w|0, u0 = Math.max(-R, -x), u1 = Math.min(R, w-1-x), v1 = Math.min(R, h-1-y); let c = 0, m = 0; for (let v = Math.max(-R, -y); v <= v1; v++) for (let u = u0; u <= u1; u++) { const o = v*w+u, q = t+o; if (cls[q] === 2) continue; pO[c] = o; pR[c] = rgb[q*3]; pG[c] = rgb[q*3+1]; pB[c] = rgb[q*3+2]; m += pT[c] = tin[q]; c++; } tx = x; ty = y; pn = c; pm[0] = m; };
  const gap = (s, lim) => { const sy = s/w|0, X = tx-(s-sy*w), Y = ty-sy, p = (X*X+Y*Y)*far*.004+(X > Q || X < -Q || Y > Q || Y < -Q ? tune[0] : tune[(Y+Q)*(2*Q+1)+X+Q]), k = pm[0], top = (lim-p)*k*1.000001, m = pn; if (top <= 0) return 1e9; let d = 0; for (let i = 0; i < m; i++) { const b = (s+pO[i])*3, r = pR[i]-rgb[b], g = pG[i]-rgb[b+1], e = pB[i]-rgb[b+2]; d += (r*r+g*g+e*e)*pT[i]; if (d > top) return 1e9; } return d/k+p; };
  const fill = function* (e) { const o = new Float32Array(L*3), G = new Float64Array(n); for (const t of TT) G[t] = (Math.exp(-cost[t]*e)+1e-5)*tin[t];
    const some = (i, to) => { for (; i < to; i++) { const t = inn[i], x = t%w, y = t/w|0, u0 = Math.max(-R, -x), u1 = Math.min(R, w-1-x), v1 = Math.min(R, h-1-y); let a = 0, b = 0, c = 0, m = 0; for (let v = Math.max(-R, -y); v <= v1; v++) for (let u = u0; u <= u1; u++) { const k = v*w+u, p = nn[t+k]; if (p < 0) continue; const z = (p-k)*3, g = G[t+k]; a += rgb[z]*g; b += rgb[z+1]*g; c += rgb[z+2]*g; m += g; } o[i*3] = a/m; o[i*3+1] = b/m; o[i*3+2] = c/m; } };
    for (let i = 0; i < L; i += 256) { yield; some(i, Math.min(L, i+256)); } for (let i = 0; i < L; i++) { const t = inn[i]*3; rgb[t] = o[i*3]; rgb[t+1] = o[i*3+1]; rgb[t+2] = o[i*3+2]; } };
  for (const t of T) { let s = -1; if (up) { const x = t%w, y = t/w|0, q = up.nn[Math.min(up.h-1, y >> 1)*up.w+Math.min(up.w-1, x >> 1)]; if (q >= 0) { const X = (q%up.w)*2+(x&1), Y = (q/up.w|0)*2+(y&1); if (X < w && Y < h && ok[Y*w+X]) s = Y*w+X; } } nn[t] = s >= 0 ? s : src[rnd()*src.length|0]; }
  if (up) { for (const t of T) cost[t] = 0; yield* fill(0); }
  else { const on = Uint8Array.from(cls, c => c ? 0 : 1); let todo = inn; while (todo.length) { const rest = [], now = []; for (const t of todo) { const x = t%w; let m = 0, s = [0, 0, 0]; for (const o of [x ? t-1 : -1, x < w-1 ? t+1 : -1, t-w, t+w]) if (o >= 0 && o < n && on[o]) { m++; for (let j = 0; j < 3; j++) s[j] += rgb[o*3+j]; } if (m) { for (let j = 0; j < 3; j++) rgb[t*3+j] = s[j]/m; now.push(t); } else rest.push(t); } if (!now.length) break; for (const t of now) on[t] = 1; todo = rest; } } // tầng nhỏ nhất: lan màu nền ở mép vào trong
  // dựng lần đầu theo từng lớp từ nền thật đi vào, chỉ so với phần đã có: vạch nào chạm mép dải thì nối tiếp được tới cùng
  const keep = tin.slice(); for (const t of inn) tin[t] *= beat.length ? .02 : .15; // nền có nhịp: chưa dựng lại thì coi như chưa biết, khỏi bị vạch đoán ở tầng nhỏ kéo lệch
  // nền có nhịp thì thử dời đúng nhịp trước và chuộng nhịp hơn một chút: chỗ nào nhìn quanh không đoán được vạch nằm đâu thì vẫn thẳng hàng với phần còn lại
  for (const [u, v] of beat) for (const e of [sh, -sh]) { const X = Math.round(u*e), Y = Math.round(v*e); if (Math.abs(X)+Math.abs(Y) > 2) { ways.push([X, Y]); tune[(Y+Q)*(2*Q+1)+X+Q] = 0; } }
  const way = Int32Array.from(ways.flat()), at4 = [-1, 1, -w, w], grow = t => { take(t); const x = tx, y = ty; let bs = nn[t], best = gap(bs, 1e9);
    for (let i = 0; i < 4+way.length/2; i++) { let s = -1; if (i < 4) { const q = t+at4[i]; if (q >= 0 && q < n && nn[q] >= 0) s = nn[q]-at4[i]; } else { const X = x+way[i*2-8], Y = y+way[i*2-7]; if (X >= 0 && Y >= 0 && X < w && Y < h) s = Y*w+X; }
      if (s < 0 || s >= n || !ok[s] || s === bs) continue; const d = gap(s, best); if (d < best) { best = d; bs = s; } } nn[t] = bs; cost[t] = best; };
  for (const A of [rim, ...lop]) { let c = 0; for (const t of A) { if (!(++c & 127)) yield; grow(t); }
    for (const t of A) if (cls[t]) { const p = nn[t]*3, o = t*3; rgb[o] = rgb[p]; rgb[o+1] = rgb[p+1]; rgb[o+2] = rgb[p+2]; tin[t] = keep[t]; } }
  const big = Math.max(w, h)*.6, m = TT.length, sweep = (st, j, to) => { for (; j < to; j++) { const t = TT[st > 0 ? m-1-j : j]; take(t); const x = tx; let bs = nn[t]; if (st < 0) cost[t] = gap(bs, 1e9); let best = cost[t];
    for (let z = 0; z < 2; z++) { const o = z ? st*w : st, q = t+o; if (q < 0 || q >= n || (!z && (x+st < 0 || x+st >= w)) || nn[q] < 0) continue; const s = nn[q]-o; if (s < 0 || s >= n || !ok[s] || s === bs) continue; const d = gap(s, best); if (d < best) { best = d; bs = s; } }
    for (let r = big; r >= 1; r *= .45) { const Y0 = bs/w|0, X = Math.round(bs-Y0*w+(rnd()*2-1)*r), Y = Math.round(Y0+(rnd()*2-1)*r), s = Y*w+X; if (X < 0 || Y < 0 || X >= w || Y >= h || !ok[s]) continue; const d = gap(s, best); if (d < best) { best = d; bs = s; } }
    cost[t] = best; nn[t] = bs; } };
  for (let it = 0; it < turns; it++) { for (const st of [-1, 1]) for (let j = 0; j < m; j += 128) { yield; sweep(st, j, Math.min(m, j+128)); } yield* fill(last ? 400 : 90); }
  // tầng cuối: mỗi ô theo mảng khớp nhất trong các mảng phủ lên nó, để chỗ dời liền thành từng mảng lớn
  if (last) { const a = nn.slice(); let c = 0; for (const t of T) { if (!(++c & 511)) yield; const x = t%w, y = t/w|0; let m = 1e9; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const q = t+v*w+u; if (x+u < 0 || x+u >= w || y+v < 0 || y+v >= h || a[q] < 0 || cost[q] >= m) continue; m = cost[q]; nn[t] = a[q]-v*w-u; } } }
  return { w, h, nn, T };
}
/* điểm i của dáng người có thấy rõ và nằm trong (hoặc sát) ảnh không */
const clear = (pose, i) => pose[i][2] > .45 && pose[i][0] > -.08 && pose[i][0] < 1.08 && pose[i][1] > -.08 && pose[i][1] < 1.08;
/* cỡ đầu tính theo khuôn mặt, chỉ dùng khi người đó không thấy hai vai; thấy vai thì bodyOps đã lo nên không cộng hai lần */
function headOps(face, poses, s, w, h, faces = []) {
  const k = -(s.headSize || 0)*.24; if (!k) return [];
  const { P, u, v, fw, fh } = frame(face, w, h), n = Math.max(fw, fh*.8), c = add(mid(P[10], P[152]), v, -fh*.08);
  if (poses.some(p => clear(p, 11) && clear(p, 12) && dist(P[1], [p[0][0]*w, p[0][1]*h]) < n*.6)) return [];
  // hai đầu sát nhau: chỉ rút tầm với về phía mặt bên cạnh, phía trống và đỉnh đầu giữ nguyên để tóc vẫn đi theo mặt
  const near = faces.filter(f => f !== face).map(f => OVAL.map(i => sub([f[i][0]*w, f[i][1]*h], c))).map(Q => ({ Q, m:mid(Q[0], Q[18]) })).sort((a, b) => len(a.m)-len(b.m));
  const l = near.length && len(near[0].m), a = l ? [near[0].m[0]/l, near[0].m[1]/l] : u, X = p => p[0]*a[0]+p[1]*a[1], Y = p => p[1]*a[0]-p[0]*a[1], r = [1.75, 1.75, 1.75, 1.75].map(q => q*n);
  for (const { Q, m } of near) { const x = X(m), y = Y(m), F = Math.abs(x) >= Math.abs(y) ? X : Y, s = F(m) < 0 ? -1 : 1, i = (F === X ? 0 : 2)+(s < 0); r[i] = Math.min(r[i], Math.max(n*.875, Math.min(...Q.map(p => s*F(p))))); }
  // hai phía đối nhau không lệch quá nhiều, để hai bên mặt thu đều; tâm vùng dời đi nhưng điểm đứng yên vẫn là giữa mặt
  const [e, f, g, q] = r.map((x, i) => Math.min(x, r[i^1]+n*.35)), dx = (e-f)/2, dy = (g-q)/2;
  return [pack([c[0]+a[0]*dx-a[1]*dy, c[1]+a[1]*dx+a[0]*dy], (e+f)/2, (g+q)/2, a, k, k, -dx*k, -dy*k)];
}

function bodyOps(pose, s, w, h) {
  const g = k => s[k] || 0, P = pose.map(p => [p[0]*w, p[1]*h]), ok = i => clear(pose, i);
  const X = [1, 0], o = collector(X);
  const S = mid(P[11], P[12]), sw = dist(P[11], P[12]), hs = dist(P[0], S), hips = ok(23) && ok(24), seen = ok(11) && ok(12);
  const H = hips ? mid(P[23], P[24]) : add(S, [0, Math.max(sw, hs)*1.5]), tl = dist(S, H), bw = seen ? Math.max(sw, tl*.5, hs*.9) : Math.max(sw, dist(P[23], P[24])*1.5);
  const ax = sub(H, S), al = len(ax) || 1, down = [ax[0]/al, ax[1]/al], across = [down[1], -down[0]];
  const head = ok(7) && ok(8) ? mid(P[7], P[8]) : P[0];
  const A = hips && tl > sw*.5 ? across : X, D = [-A[1], A[0]];
  if (seen) {
    o.scale(mid(S, H, .55), bw*1.55, tl*.95, -g('weight')*.26, 0, across);
    o.scale(mid(S, H, .66), bw*1.15, tl*.42, -g('waist')*.34, 0, across);
    for (const d of [-1, 1]) o.scale(add(mid(S, H, .34), across, d*bw*.23), bw*.42, tl*.3, -g('bust')*.26, -g('bust')*.2, across);
    o.scale(mid(S, H, .9), bw*1.1, tl*.32, -g('belly')*.34, 0, across);
    o.scale(mid(S, H, 1.08), bw*1.25, tl*.42, -g('hip')*.28, 0, across);
  }
  const pr = p => p[0]*A[0]+p[1]*A[1], L = pr(P[11]) > pr(P[12]) ? P[11] : P[12], R = L === P[11] ? P[12] : P[11]; // L: phía phải theo trục người
  if (seen) {
  o.move(L, bw*.6, bw*.6, g('shoulderW')*bw*.1, 0, A); o.move(R, bw*.6, bw*.6, -g('shoulderW')*bw*.1, 0, A);
  if (g('shoulderSq')) { const q = g('shoulderSq');
    for (const [p, d] of [[L, 1], [R, -1]]) { o.move(add(add(p, A, d*bw*.1), D, -bw*.04), bw*.36, bw*.36, 0, -q*bw*.075, A); o.move(add(mid(p, S, .55), D, -bw*.12), bw*.26, bw*.24, 0, q*bw*.028, A); } }
  if (g('shoulderLv')) { const dy = (P[11][1]-P[12][1])/2*g('shoulderLv'), cap = bw*.14, t = Math.max(-cap, Math.min(cap, dy));
    o.move(P[11], bw*.55, bw*.6, 0, -t); o.move(P[12], bw*.55, bw*.6, 0, t); }
  o.move(head, bw*.95, bw*1.05, 0, -g('neck')*bw*.09, A);
  o.scale(head, bw*.95, bw*1.0, -g('headSize')*.24, -g('headSize')*.24);
  }
  // đầu gối nằm ngoài khung: ước lượng để vẫn chỉnh được đùi
  const est = new Set(); if (seen) for (const [a, b] of [[23, 25], [24, 26]]) if (ok(a) && !ok(b) && pose[b][1] > .97) { P[b] = add(P[a], down, tl*.85); est.add(b); }
  const limb = (a, b, k, rr) => { if (!k || !ok(a) || (!ok(b) && !est.has(b))) return; const d = sub(P[b], P[a]), l = len(d); if (l < bw*.12) return;
    o.scale(mid(P[a], P[b]), Math.max(l*rr, bw*.22), l*.78, k, 0, [d[1]/l, -d[0]/l]); };
  const wt = -g('weight'), arm = -g('arm')*.36 + wt*.16, leg = wt*.18;
  for (const [a, b] of [[11,13],[12,14],[13,15],[14,16]]) limb(a, b, arm, .45);
  for (const [a, b] of [[23,25],[24,26]]) limb(a, b, -g('thigh')*.34 + leg, .4);
  for (const [a, b] of [[25,27],[26,28]]) limb(a, b, -g('calf')*.34 + leg, .34);
  return o.list;
}

/* Kéo dài theo chiều dọc: chân và toàn thân. Trả về mốc y nguồn / y kết quả. */
function stretch(g, zones, h) {
  const B = zones.body, L = zones.leg, q = [0, B[0], B[1], L[0], L[1], 1].sort((a, b) => a-b), ys = q.map(y => y*h), yo = [0];
  for (let i = 0; i < 5; i++) { const m = (q[i]+q[i+1])/2; let k = 1;
    if (m > B[0] && m < B[1]) k *= 1 + (g.height || 0)*.22; if (m > L[0] && m < L[1]) k *= 1 + (g.legLen || 0)*.35;
    yo.push(yo[i] + (ys[i+1]-ys[i])*k); }
  return { ys, yo };
}

/* ---------- mặt nạ ---------- */
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
const FAR = 20000;
/* vẽ hình nhoè bằng bóng đổ (chạy được trên mọi trình duyệt) */
function soft(ctx, color, blur, draw) {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = Math.max(.01, blur*2); ctx.shadowOffsetX = FAR; ctx.fillStyle = ctx.strokeStyle = '#000'; ctx.translate(-FAR, 0); draw(ctx); ctx.restore();
}
function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }
function curve(ctx, pts, move = true) {
  if (move) ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length-1; i++) { const a = pts[i-1] || pts[i], b = pts[i], c = pts[i+1], d = pts[i+2] || c;
    ctx.bezierCurveTo(b[0]+(c[0]-a[0])/6, b[1]+(c[1]-a[1])/6, c[0]-(d[0]-b[0])/6, c[1]-(d[1]-b[1])/6, c[0], c[1]); }
}
function closed(ctx, pts) { ctx.beginPath(); curve(ctx, [...pts, pts[0]]); ctx.closePath(); }
function lipPath(ctx, P) { const O = LIP_OUT.map(i => P[i]), I = LIP_IN.map(i => P[i]); ctx.beginPath();
  for (const R of [O, I]) { curve(ctx, R.slice(0, 11)); curve(ctx, [...R.slice(10), R[0]], false); ctx.closePath(); } }

function buildMasks(faces, w, h) {
  const k = Math.min(1, 2048/Math.max(w, h)), W = Math.round(w*k), H = Math.round(h*k), a = mk(W, H), b = mk(W, H);
  const A = a.getContext('2d'), B = b.getContext('2d');
  for (const c of [A, B]) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round'; }
  for (const f of faces) {
    const { P, u, v, fw, fh } = frame(f, W, H), lift = (j, n) => Math.sin(Math.PI*(j+1)/(n+1)); // trán thật cao hơn điểm nhận diện trên cùng
    // B: vùng nếp nhăn (vẽ riêng để các vùng chồng nhau không vượt mức)
    const wr = '#0000ff'; A.globalCompositeOperation = 'lighten';
    soft(A, wr, fw*.02, c => { poly(c, FOREHEAD.map((i, j) => j < 9 ? add(P[i], v, -fh*.17*lift(j, 9)) : P[i])); c.fill(); });
    soft(A, wr, fw*.018, c => { for (const F of FOLDS) { c.beginPath(); curve(c, F.map(i => P[i])); c.lineWidth = fw*(F.length > 3 ? .085 : .05); c.stroke(); } });
    EYES.forEach((E, i) => {
      const ew = dist(P[E.up[0]], P[E.up[8]]), d = i ? 1 : -1, cf = add(P[E.up[0]], u, d*ew*.42);
      soft(A, wr, fw*.02, c => { c.beginPath(); c.arc(cf[0], cf[1], ew*.34, 0, 7); c.fill(); });
      const bag = [...E.low.map(j => P[j]), ...E.bag.map(j => P[j]).reverse()];
      soft(A, wr, fw*.014, c => { poly(c, bag); c.fill(); });
      soft(B, '#0000ff', fw*.016, c => { poly(c, bag); c.fill(); });
      soft(B, '#00ff00', fw*.004, c => { closed(c, [...E.up, ...E.low.slice(1, 8).reverse()].map(j => P[j])); c.fill(); });
      // R: vùng phải giữ nét
      soft(A, '#ff0000', fw*.008, c => { poly(c, [...E.up, ...E.low.slice(1, 8).reverse()].map(j => P[j])); c.fill(); c.lineWidth = fw*.012; c.stroke(); });
      soft(A, '#800000', fw*.012, c => { poly(c, BROWS[i].map(j => P[j])); c.fill(); });
    });
    soft(A, '#ff0000', fw*.008, c => { poly(c, LIP_OUT.map(i => P[i])); c.fill(); });
    A.globalCompositeOperation = 'lighter';
    if (dist(P[13], P[14]) > fw*.012) soft(A, '#00ff00', fw*.004, c => { poly(c, LIP_IN.map(i => P[i])); c.fill(); });
    soft(B, '#ff0000', fw*.03, c => { poly(c, OVAL.map(i => { const j = TOP.indexOf(i); return j < 0 ? P[i] : add(P[i], v, -fh*.2*lift(j, 13)); })); c.fill(); });
  }
  return [a, b];
}

/* ---------- trang điểm ---------- */
const at = (pts, t) => { const x = Math.max(0, Math.min(.9999, t))*(pts.length-1), i = Math.floor(x), f = x-i, a = pts[i-1] || pts[i], b = pts[i], c = pts[i+1], d = pts[i+2] || c;
  return [0, 1].map(k => .5*(2*b[k] + (c[k]-a[k])*f + (2*a[k]-5*b[k]+4*c[k]-d[k])*f*f + (3*b[k]-a[k]-3*c[k]+d[k])*f*f*f)); };
const rnd = i => { const x = Math.sin(i*127.1+3.7)*43758.5453; return x-Math.floor(x); };
const LASH = {
  natural: t => .72 + .28*Math.sin(Math.PI*Math.min(1, (1-t)*.75+.2)),
  thick: t => .86 + .14*Math.sin(Math.PI*(1-t)),
  doll: t => .55 + .55*Math.pow(Math.sin(Math.PI*(1-t)), 1.4),
  fox: t => .35 + .95*Math.pow(1-t, 1.7),
  cluster: t => .8,
};
function hair(c, base, dir, bend, L, thick) {
  // sợi mi: cong dần theo hướng bend, thon về ngọn
  const m = add(add(base, dir, L*.5), bend, -L*.1), tip = add(add(base, dir, L*.93), bend, L*.24), n = [-dir[1]*thick/2, dir[0]*thick/2];
  c.beginPath(); c.moveTo(base[0]+n[0], base[1]+n[1]); c.quadraticCurveTo(m[0]+n[0]*.8, m[1]+n[1]*.8, tip[0], tip[1]); c.quadraticCurveTo(m[0]-n[0]*.8, m[1]-n[1]*.8, base[0]-n[0], base[1]-n[1]); c.closePath(); c.fill();
}
function drawEye(c, P, u, v, E, side, s, px = 1) {
  const g = k => Math.max(0, s[k] || 0), up = E.up.map(i => P[i]), ring = E.ring.map(i => P[i]), low = E.low.map(i => P[i]), ew = dist(up[0], up[8]);
  const open = dist(P[E.top], P[E.bot])/ew, upv = [-v[0], -v[1]], outv = [u[0]*side, u[1]*side];
  // ---- mí mắt ----
  if (g('lid')) {
    const a = g('lid'), hh = .06 + .125*(s.lidHeight ?? .4), style = s.lidStyle || 'open', N = 24, line = [];
    for (let i = 0; i <= N; i++) { const t = i/N; // 0 khoé ngoài, 1 khoé trong
      const prof = style === 'parallel' ? .82 + .3*Math.sin(Math.PI*t) : style === 'round' ? .35 + .85*Math.pow(Math.sin(Math.PI*(.08+t*.88)), .8) : Math.pow(1-t, .55)*.75 + .42*Math.sin(Math.PI*t);
      const b = at(up, t), r = at(ring, t), n0 = sub(r, b), nl = len(n0) || 1, n = [n0[0]/nl*.35+upv[0]*.65, n0[1]/nl*.35+upv[1]*.65];
      line.push(add(b, n, ew*hh*prof)); }
    line[0] = add(line[0], outv, ew*.05);
    const band = [...line, ...up.slice().reverse()];
    // nền mí sáng nhẹ, bóng ngay dưới nếp gấp, đường nếp thon hai đầu
    soft(c, `rgba(255,226,206,${.2*a})`, ew*.02, x => { poly(x, band); x.fill(); });
    soft(c, `rgba(74,38,26,${.3*a})`, ew*.028, x => { x.beginPath(); curve(x, line.map(p => add(p, upv, ew*.014))); x.lineWidth = ew*.035; x.stroke(); });
    c.fillStyle = `rgba(66,34,25,${.78*a})`; c.beginPath();
    const top = [], bot = []; line.forEach((p, i) => { const t = i/N, q = ew*.0165*Math.pow(Math.sin(Math.PI*(.06+t*.9)), .6)*(1.25-t*.5); top.push(add(p, upv, q)); bot.push(add(p, upv, -q)); });
    curve(c, top); bot.reverse(); c.lineTo(bot[0][0], bot[0][1]); curve(c, bot, false); c.closePath(); c.fill();
    soft(c, `rgba(255,238,224,${.2*a})`, ew*.02, x => { x.beginPath(); curve(x, line.slice(3, -3).map(p => add(p, upv, ew*.055))); x.lineWidth = ew*.022; x.stroke(); });
  }
  // ---- kẻ mắt ----
  if (g('liner')) { const a = g('liner'), N = 20, A = [], B = [];
    for (let i = 0; i <= N; i++) { const t = i/N, p = at(up, t); A.push(add(p, upv, ew*(.012+.035*a)*Math.pow(1-t, .6)+ew*.004)); B.push(add(p, upv, -ew*.006)); }
    const tip = add(add(up[0], outv, ew*.17*a), upv, ew*.075*a);
    c.fillStyle = `rgba(24,15,14,${.45+.5*a})`; c.beginPath(); c.moveTo(tip[0], tip[1]); c.lineTo(A[0][0], A[0][1]); curve(c, A, false); const r = B.reverse(); c.lineTo(r[0][0], r[0][1]); curve(c, r, false); c.closePath(); c.fill(); }
  // ---- lông mi ----
  const col = `rgba(20,13,12,${.94})`;
  if (g('lash')) {
    const style = s.lashStyle || 'natural', dens = s.lashDense ?? .5, curl = s.lashCurl ?? .5, prof = LASH[style], N = Math.round((style === 'thick' ? 34 : 24)*(.55+.9*dens)), L0 = ew*(.09+.22*g('lash'));
    c.fillStyle = col; const lift = Math.min(1, open/.28)*.35+.65;
    // mắt nhắm: mi cụp xuống theo mí
    const shut = Math.max(0, Math.min(1, (.13-open)/.06)), ld = 1-2*shut, ly = Math.abs(ld) < .35 ? (ld < 0 ? -.35 : .35) : ld;
    for (let i = 0; i < N; i++) { const t = .015 + .93*(i+.5)/N + (rnd(i)-.5)*.35/N, b = at(up, t), x = (1-t)*2-1; // x: -1 khoé trong, 1 khoé ngoài
      const lean = x*.85 + .16 + (rnd(i+40)-.5)*.16 + (style === 'fox' ? .22 : 0), cl = style === 'cluster' ? ((i%4)-1.5)*.17 : 0, ang = lean*.95+cl;
      const dir = [upv[0]*Math.cos(ang)*ly+outv[0]*Math.sin(ang), upv[1]*Math.cos(ang)*ly+outv[1]*Math.sin(ang)];
      const L = L0*prof(t)*(.82+.32*rnd(i+9))*lift*(t > .85 ? .7 : 1);
      hair(c, add(b, upv, -ew*.008), dir, add([upv[0]*curl, upv[1]*curl], outv, x*.25), L, Math.max(.7*px, ew*(style === 'thick' ? .021 : .0165))); }
    c.beginPath(); curve(c, up.slice(0, 8)); c.lineWidth = Math.max(.6*px, ew*.014); c.strokeStyle = `rgba(20,13,12,${.35+.4*dens})`; c.stroke();
  }
  if (g('lashLow')) { c.fillStyle = `rgba(28,18,16,.75)`; const N = 16, L0 = ew*(.04+.1*g('lashLow'));
    for (let i = 0; i < N; i++) { const t = .06+.7*(i+.5)/N, b = at(low, t), x = (1-t)*2-1, ang = x*.7+.1+(rnd(i+70)-.5)*.2;
      const dir = [v[0]*Math.cos(ang)+outv[0]*Math.sin(ang), v[1]*Math.cos(ang)+outv[1]*Math.sin(ang)]; hair(c, b, dir, outv, L0*(.75+.4*rnd(i+5)), Math.max(.5*px, ew*.0105)); } }
}
function hull(pts) { const q = [...pts].sort((a, b) => a[0]-b[0] || a[1]-b[1]), cr = (o, a, b) => (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const half = L => { const h = []; for (const p of L) { while (h.length > 1 && cr(h[h.length-2], h[h.length-1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(q), ...half(q.reverse())]; }
/* vùng dưới hàm, R: san phẳng nếp nọng, G: bóng dưới xương hàm. Độ đậm theo từng khuôn mặt */
const JAW = [172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397];
/* sáng tối mới cho vùng dưới cằm: lấy da sạch ở cổ phía dưới và dải da ngay trên viền hàm, nội suy trơn qua chỗ nọng, thêm bóng nhẹ sát viền hàm.
   Trả về mức nhân màu (thang log) và vùng áp dụng, ở lưới thô nên vân da, hạt ảnh vẫn nguyên. Tính một lần cho mỗi mặt; kéo thanh chỉ đổi độ đậm */
const FILL = .8; let fillCache = new WeakMap();
/* làm mờ rộng: ba lượt trung bình trượt, gần như Gauss mà thời gian không tăng theo bán kính */
function blur3(a, r, n, m) {
  const w = Math.sqrt(4*r*r+1), b = (w-1)/2 | 0, e = (w-1)/2-b, line = (len, cnt, st, sk) => { const t = new Float32Array(len+2*b+2), u = new Float32Array(len);
    for (let l = 0; l < cnt; l++) { const o = l*sk; let on = false; for (let x = 0; x < len; x++) if ((u[x] = a[o+x*st]) !== 0) on = true; if (!on) continue; // hàng toàn số 0 thì vẫn là 0
      for (let k = 0; k < 3; k++) { t.fill(u[0], 0, b+1); t.set(u, b+1); t.fill(u[len-1], b+1+len); let q = 0; for (let x = 1; x <= 2*b+1; x++) q += t[x]; for (let x = 0; x < len; x++) { u[x] = (q+e*(t[x]+t[x+2*b+2]))/w; q += t[x+2*b+2]-t[x+1]; } }
      for (let x = 0; x < len; x++) a[o+x*st] = u[x]; } };
  a = Float32Array.from(a); line(n, m, 1, n); line(m, n, n, 1); return a;
}
/* đèn hắt một bên làm nửa cổ tối hẳn: mức sáng (thang log) của cổ theo từng cột dọc, lấy trung vị nên nọng vắt ngang không ảnh hưởng.
   Tách phần này ra trước khi dựng lại thì ranh sáng tối còn nguyên. Sáng đều hay lệch nhẹ thì trả về null */
function sideLight(F, on, n, m, v) {
  const id = [], bin = Math.max(1, n/80), N = Math.ceil(Math.hypot(n, m)/bin)*2+4, sorted = a => Float64Array.from(a).sort(), med = a => sorted(a)[a.length >> 1]; for (let i = 0; i < n*m; i += 2) if (on(i)) id.push(i); if (id.length < 300) return null;
  const col = t => { const c = Math.cos(t), s = Math.sin(t), x = v[0]*c-v[1]*s, y = v[0]*s+v[1]*c; return i => (y*((i%n)-n/2)-x*((i/n|0)-m/2))/bin+N/2; }, split = (f, a) => { const B = Array.from({ length:N }, () => []); for (const i of id) B[Math.round(f(i))].push(a[i]); return B; };
  // cổ có thể nghiêng khác đầu: chọn hướng cột khớp nhất
  let best = 1e18, at = null; for (const t of [0, -.2, .2, -.4, .4]) { const f = col(t); let e = 0; for (const b of split(f, F[1])) if (b.length) { const q = sorted(b), c = q[q.length >> 1]; for (const z of q) e += Math.abs(z-c); } if (e < best*.97) { best = e; at = f; } }
  const mid = F.map(a => med(id.map(i => a[i]))), P = F.map(a => split(at, a).map(b => [b.length, b.length ? med(b) : 0])), lit = P[1].flatMap(([k, z]) => k > 5 ? Array(k).fill(z) : []).sort((a, b) => a-b), on1 = ease((lit[lit.length*.92|0]-lit[lit.length*.08|0]-.2)/.25); if (!(on1 > 0)) return null;
  const S = P.map((p, c) => p.map((_, j) => { let a = 0, w = 0; p.forEach(([k, z], i) => { if (k < 6) return; const d = Math.abs(i-j), e = Math.min(k, 30)*(Math.exp(-d*d/4)+1e-5*Math.exp(-d/3)); a += e*(z-mid[c]); w += e; }); return w ? a/w*on1 : 0; }));
  // giữa tối mà hai bên đều sáng thì là râu, bóng cằm hay đồ vật chứ không phải đèn hắt
  const use = P[1].flatMap(([k], j) => k > 5 ? [S[1][j]] : []), e = Math.max(1, use.length*.15|0), avg = a => a.reduce((x, y) => x+y, 0)/a.length; if (Math.min(avg(use.slice(0, e)), avg(use.slice(-e)))-Math.min(...use) > .25) return null;
  return (c, i) => { const x = Math.max(0, Math.min(N-1.001, at(i))), j = x|0; return S[c][j]+(S[c][j+1]-S[c][j])*(x-j); };
}
/* việc nặng viết thành nhiều đoạn (yield). ms: chỉ làm chừng ấy mili giây rồi trả null, lần gọi sau làm tiếp; không có ms thì làm xong ngay. Hai cách ra cùng một kết quả */
function drain(job, ms) { const t = performance.now(); for (;;) { const r = job.next(); if (r.done) return r; if (ms && performance.now()-t > ms) return null; } }
/* chỉ vá thêm hay bỏ mảnh vá ở xa cổ thì kết quả cũ vẫn đúng từng điểm */
function neckKept(o, { img, seg, tag, base }) {
  if (o.seg !== seg) return false; if (o.img === img && o.tag === tag) return true; if (!base || o.base !== base || !o.box) return false;
  const W = base.full0.width, H = base.full0.height, m = .01, [x, y, w, h] = o.box, far = p => p.x > (x+w+m)*W || p.y > (y+h+m)*H || p.x+p.c.width < (x-m)*W || p.y+p.c.height < (y-m)*H;
  if (![...o.tag.filter(p => !tag.includes(p)), ...tag.filter(p => !o.tag.includes(p))].every(far)) return false; o.img = img; o.tag = tag; return true;
}
function neckFill(face, faces, from, ms, now) {
  let o = fillCache.get(face); if (!o || !neckKept(o, from)) { const was = o && !o.ok ? o.was : o; fillCache.set(face, o = { img:from.img, seg:from.seg, tag:from.tag, base:from.base, was, weak:!!was && was.weak }); }
  if (!o.ok) { const got = r => { o.weak = r === true; if (r && r.im) { const c = mk(r.n, r.m), b = mk(r.n, r.m); c.getContext('2d').putImageData(new ImageData(r.im, r.n, r.m), 0, 0); b.getContext('2d').putImageData(new ImageData(r.bm, r.n, r.m), 0, 0); o.c = c; o.b = b; } o.was = null; o.ok = true; };
    if (!o.job) { if (ms && held(o, 'neck', now)) return null; let inp = neckPrep(o, face, faces, from); if (!inp) { got(); return o; }
      if (ms && away(o, 'neck', () => inp, got, now)) return null; if (!inp.I.length) inp = neckPrep(o, face, faces, from); o.job = neckCore(inp); } // giao hụt thì mảng đã chuyển đi mất, phải cắt lại
    const job = o.job; o.job = null; const r = drain(job, ms); if (!r) { o.job = job; return null; } got(r.value); doneN++; } return o;
}
/* phần cần tới canvas: cắt vùng dưới cằm ra mảng số; còn lại neckCore chỉ tính trên số nên chạy được ở luồng phụ. Vùng quá nhỏ thì trả null */
function neckPrep(out, face, faces, { img, seg, hair }) {
  const W = img.width, H = img.height, { P, v, fw } = frame(face, W, H), k = Math.min(1, 270/fw), L = HALF.map(l => l.slice(8).map(i => P[i]));
  const bx = [...L.flat().filter(p => (p[0]-P[152][0])*v[0]+(p[1]-P[152][1])*v[1] > -fw*.52), add(P[152], v, fw*.62)], lo = c => Math.max(0, Math.floor(Math.min(...bx.map(p => p[c]))-fw*.12)), X0 = lo(0), Y0 = lo(1), X1 = Math.min(W, Math.ceil(Math.max(...bx.map(p => p[0]))+fw*.12)), Y1 = Math.min(H, Math.ceil(Math.max(...bx.map(p => p[1]))+fw*.12)), n = Math.round((X1-X0)*k), m = Math.round((Y1-Y0)*k); out.box = [X0/W, Y0/H, (X1-X0)/W, (Y1-Y0)/H]; if (n < 12 || m < 12) return null;
  const grab = s => { const c = mk(n, m), x = c.getContext('2d', { willReadFrequently:true }), q = s.width/W, r = s.height/H; x.imageSmoothingQuality = 'high'; x.drawImage(s, X0*q, Y0*r, (X1-X0)*q, (Y1-Y0)*r, 0, 0, n, m); const d = x.getImageData(0, 0, n, m).data; c.width = 0; return d; };
  return { kind:'neck', face:faces.indexOf(face), faces:faces.map(bare), W, H, X0, Y0, n, m, I:grab(img), sg:seg && grab(seg), hr:hair && grab(hair) };
}
function* neckCore({ face:at0, faces, W, H, X0, Y0, n, m, I, sg, hr }) {
  const face = faces[at0], { P, v, fw } = frame(face, W, H), k = Math.min(1, 270/fw), z1 = Math.max(.4, k*fw/128), Q = OVAL.map(i => P[i]), L = HALF.map(l => l.slice(8).map(i => P[i])), M = n*m, C3 = [0, 1, 2];
  const ln = Float32Array.from({ length:256 }, (_, i) => Math.log((i+4)/259)), F0 = C3.map(c => { const a = new Float32Array(M); for (let i = 0; i < M; i++) a[i] = ln[I[i*4+c]]; return a; }), each = f => { const a = new Float32Array(M); for (let i = 0; i < M; i++) a[i] = f(i); return a; };
  const blur = (a, r) => { if (r > 3.5) return blur3(a, r, n, m); const R = Math.ceil(r*2.3), K = Float32Array.from({ length:2*R+1 }, (_, i) => Math.exp(-((i-R)**2)/2/r/r)), s = K.reduce((x, y) => x+y, 0), pass = (a, len, cnt, st, sk) => { const o = new Float32Array(M), t = new Float32Array(len+2*R); for (let l = 0; l < cnt; l++) { const b = l*sk; let on = false, x = 0; for (let j = 0; j < len; j++) if ((t[j+R] = a[b+j*st]) !== 0) on = true; if (!on) continue; t.fill(t[R], 0, R); t.fill(t[R+len-1], R+len);
    // bốn điểm một lượt cho nhanh; mỗi điểm vẫn cộng đúng thứ tự cũ nên số ra y hệt
    for (; x+3 < len; x += 4) { let q0 = 0, q1 = 0, q2 = 0, q3 = 0; for (let i = 0, j = x; i <= 2*R; i++, j++) { const c = K[i]; q0 += c*t[j]; q1 += c*t[j+1]; q2 += c*t[j+2]; q3 += c*t[j+3]; } const e = b+x*st; o[e] = q0/s; o[e+st] = q1/s; o[e+2*st] = q2/s; o[e+3*st] = q3/s; }
    for (; x < len; x++) { let q = 0; for (let i = 0; i <= 2*R; i++) q += K[i]*t[x+i]; o[b+x*st] = q/s; } } return o; }; return pass(pass(a, n, m, 1, n), m, n, n, 1); };
  yield; // D: khoảng cách dưới viền hàm, A: đang ở đoạn hàm nào (tắt dần về dái tai); đo ở lưới thưa gấp ba rồi nội suy
  const g3 = 3, dn = Math.ceil(n/g3)+1, dm = Math.ceil(m/g3)+1, d0 = new Float32Array(dn*dm), a0 = new Float32Array(dn*dm), others = faces.filter(f => f !== face).map(f => OVAL.map(j => [f[j][0]*W, f[j][1]*H]));
  for (let y = 0, i = 0; y < dm; y++) for (let x = 0; x < dn; x++, i++) { const px = (x*g3+.5)/k+X0, py = (y*g3+.5)/k+Y0, d = d0[i] = polyDist(Q, px, py)/fw; if (d > .75 || d < -.25) continue; let e = 1e18, a = 0; for (const l of L) l.forEach((q, j) => { const d = (q[0]-px)**2+(q[1]-py)**2; if (d < e) { e = d; a = j; } });
    a = ease((a-.5)/2)*ease((((px-P[152][0])*v[0]+(py-P[152][1])*v[1])/fw+.5)/.2); for (const o of others) a *= ease(polyDist(o, px, py)/fw/.06); a0[i] = a; if (x === dn-1 && !(y & 15)) yield; }
  const up = f => each(i => { const X = (i%n)/g3, Y = (i/n|0)/g3, x = X|0, y = Y|0, a = X-x, b = Y-y, j = y*dn+x; return (f[j]*(1-a)+f[j+1]*a)*(1-b)+(f[j+dn]*(1-a)+f[j+dn+1]*a)*b; }); yield; const D = up(d0), A = up(a0);
  // da: theo mặt nạ người, bỏ tóc; màu so với dải da ngay trên viền hàm
  const base = each(i => sg ? unit((sg[i*4]-(hr ? hr[i*4] : 0)-110)/70) : .8); yield; const lap = near => { const d = each(i => near(i) ? 0 : 1e3); for (let i = 0; i < M; i++) { const x = i%n; let q = d[i]; if (x) q = Math.min(q, d[i-1]+1); if (i >= n) { q = Math.min(q, d[i-n]+1); if (x) q = Math.min(q, d[i-n-1]+1.414); if (x < n-1) q = Math.min(q, d[i-n+1]+1.414); } d[i] = q; } for (let i = M-1; i >= 0; i--) { const x = i%n; let q = d[i]; if (x < n-1) q = Math.min(q, d[i+1]+1); if (i < M-n) { q = Math.min(q, d[i+n]+1); if (x) q = Math.min(q, d[i+n-1]+1.414); if (x < n-1) q = Math.min(q, d[i+n+1]+1.414); } d[i] = q; } return d; },
    neck = i => D[i] > .04 && D[i] < .6 && A[i] > .3 && base[i] > .5; let lum0 = 0, n9 = 0, n8 = 0; for (let i = 0; i < M; i++) if (D[i] < -.03 && base[i] > .5) { lum0 += F0[1][i]; n9++; } lum0 = n9 ? lum0/n9 : 0;
  // sát cổ áo sáng thì tối là do bóng áo, không tính vào hướng đèn
  yield; const d9 = sg ? lap(i => D[i] > 0 && sg[i*4] < 90 && sg[i*4+1] > 120 && F0[1][i] > lum0-.25) : null; n9 = 0; if (d9) for (let i = 0; i < M; i++) if (neck(i)) { n9++; if (d9[i] > 12*z1) n8++; } const open9 = d9 && n8 > Math.max(60, n9*.12);
  yield; const side = sideLight(F0, open9 ? i => neck(i) && d9[i] > 12*z1 : neck, n, m, v); yield; const F = side ? F0.map((a, c) => each(i => a[i]-side(c, i))) : F0;
  yield; const strip = each(i => D[i] < -.03 && D[i] > -.16 && A[i] > .3 && base[i] > .5 ? 1 : 0), mid1 = (on, q) => F.map(f => { const a = []; for (let i = 0; i < M; i += 2) if (on(i)) a.push(f[i]); return a.length > 20 ? Float64Array.from(a).sort()[a.length*q|0] : null; }); yield; const neckT = mid1(i => D[i] > .06 && D[i] < .6 && A[i] > .3 && base[i] > .5, .6); if (neckT[0] == null) return;
  // cả cổ tối hơn hẳn da mặt mà không phải do đèn hắt: râu hay vải phủ kín, không có da để dựa
  const faceT = mid1(i => D[i] < -.03 && base[i] > .5, .75); if (!side && faceT[1]-neckT[1] > .75) return true;
  // dải trên hàm phải giống da cổ mới tin được; râu (mặt nạ tóc có khi bỏ sót) thì tối hoặc khác màu hẳn, khi đó chỉ lấy da cổ làm chuẩn
  const n0 = neckT[0]-neckT[1], n1 = neckT[1]-neckT[2], nt = Math.min(.25, Math.hypot(n0, n1)*.45+.05); let all = 0, fine = 0; for (let i = 0; i < M; i++) if (strip[i]) { all++; if (F[1][i] < neckT[1]-.2 || Math.hypot(F[0][i]-F[1][i]-n0, F[1][i]-F[2][i]-n1) > nt) strip[i] = 0; else fine++; }
  yield; const jawT = mid1(i => strip[i], .6), hid = jawT[0] == null || fine < all*.6, ref = hid ? neckT : jawT;
  yield; const h0 = ref[0]-ref[1], h1 = ref[1]-ref[2], tol = Math.min(.3, Math.hypot(h0, h1)*.55+.06), off = (G, i) => Math.hypot(G[0][i]-G[1][i]-h0, G[1][i]-G[2][i]-h1);
  // G: mức sáng tối cỡ vừa của riêng da; nếp gấp mảnh mà rõ thì tính thêm vào để xoá luôn, vân da nhạt thì để yên
  // edge: mép cổ giáp nền, mặt nạ thô nên hay hụt; tính cả vào để đầu nếp gấp ở viền cũng được xoá; sát tóc, râu mà vẫn sáng như da thì cũng là da
  const edge = i => sg && D[i] > 0 && sg[i*4] > 40 && sg[i*4+1]-sg[i*4] < 40 && !(hr && hr[i*4] > 60) || hr && D[i] > 0 && hr[i*4] > 30 && sg && sg[i*4]+hr[i*4] > 120 && F[1][i] > ref[1]-.25, own = each(i => (base[i] > .25 || edge(i)) && off(F, i) < tol*1.2+.4*Math.max(0, ref[1]-F[1][i]) && F[1][i] > ref[1]-1.3 && F[1][i] < ref[1]+.45 && (F[1][i] < ref[1]+.24 || off(F, i) < tol*.8) ? 1 : .001); yield; const r1 = 1.4*z1, r2 = Math.max(.45, .32*z1), o1 = blur(own, r1); yield; const o2 = blur(own, r2);
  yield; const o3 = blur(own, 3.2*z1), cut = (a, r, o) => { const g = blur(each(i => a[i]*own[i]), r); for (let i = 0; i < M; i++) g[i] /= o[i]; return g; }; yield; const fine2 = cut(F[1], r2, o2); yield; const wide = []; for (const a of F) { yield; wide.push(cut(a, 3.2*z1, o3)); } const g1 = cut(F[1], r1, o1); yield; const flat = each(i => fine2[i]-g1[i] < -.035 ? .02*own[i] : own[i]), o4 = blur(flat, 3.2*z1);
  // cross: nét mảnh cùng màu da chạy ngang qua hướng nếp nọng (viền ngón tay) thì chừa nguyên nét đó; nét rất tối là sợi tóc, đã có chỗ khác chừa
  yield; const strand = blur(each(i => sg && base[i] > .25 && F[1][i] < wide[1][i]-.55 ? 1 : 0), 1.5*z1); yield; const rim = blur(each(i => own[i] < .5 ? 1 : 0), 1.5*z1), se = new Float32Array(M), sc = new Float32Array(M);
  for (let y = 1, i; y < m-1; y++) for (let x = 1; x < n-1; x++) { i = y*n+x; if (strand[i] > .04 || rim[i] > .04 || D[i] <= 0) continue; const a = D[i+1]-D[i-1], b = D[i+n]-D[i-n], l = Math.hypot(a, b) || 1, p = fine2[i+1]-fine2[i-1], q = fine2[i+n]-fine2[i-n]; se[i] = ((p*a+q*b)/l)**2; sc[i] = ((q*a-p*b)/l)**2; }
  yield; const e1 = blur(se, z1), c1 = blur(sc, z1); yield; const e2 = blur(se, 5*z1), c2 = blur(sc, 5*z1); yield; const near = each(i => ease((c2[i]-1.2*e2[i]-.00015)/.0004)), hand = blur(near, 7*z1); yield; const cross = near.map((a, i) => Math.max(a*ease((c1[i]/(c1[i]+e1[i]+1e-6)-.12)/.2), ease((hand[i]-.3)/.25))); // nhiều nét cạnh nhau là bàn tay: chừa cả nét nằm xiên
  // sát sợi tóc, râu thì lấy số đo từ da cách ra một chút, không thì da ở đó bị làm sáng thành quầng
  yield; const clear = each(i => own[i]*(1-.999*ease(strand[i]/.08))); yield; const p1 = blur(clear, r1), p2 = blur(clear, r2);
  const G = []; for (const a of F) { yield; const cut = (r, o) => { const g = blur(each(i => a[i]*clear[i]), r); for (let i = 0; i < M; i++) g[i] /= o[i]; return g; }; yield; const g = cut(r1, p1); yield; const f = cut(r2, p2); yield; const r = each(i => { const d = f[i]-g[i]; return d*d*d/(d*d+.00014)*(1-ease(strand[i]/.15)); }); yield; const s = blur(r, Math.max(.8, r2*1.2)); // lưới thô làm nhoè nét nên bù trước đúng phần bị nhoè
    yield; const w = blur(each(i => a[i]*flat[i]), 3.2*z1); for (let i = 0; i < M; i++) { g[i] += 2.5*r[i]-1.5*s[i]; g[i] += (w[i]/o4[i]-g[i])*cross[i]; } G.push(g); }
  // giải trường trơn trên lưới thưa: chỗ có trọng số thì bám theo số đo, còn lại nội suy
  const st = Math.max(1, Math.round(4*z1)), cn = Math.ceil(n/st), cm = Math.ceil(m/st), sf = 2.4*st*st;
  const solve = function* (wt, val) { const wc = new Float32Array(cn*cm), b = C3.map(() => new Float32Array(cn*cm)), sum = [0, 0, 0]; let all = 0;
    for (let i = 0; i < M; i++) { const w = wt[i]; if (!w) continue; const c = ((i/n|0)/st|0)*cn+((i%n)/st|0); wc[c] += w; all += w; for (let q = 0; q < 3; q++) { const z = w*val[q][i]; b[q][c] += z; sum[q] += z; } } if (!all) return null;
    const R = []; for (let q = 0; q < 3; q++) { yield; const b1 = b[q], x = new Float32Array(cn*cm).fill(sum[q]/all); for (let z = 0; z < 160; z++) for (let y = 0, y1 = cm-1, x1 = cn-1; y < cm; y++) for (let e = 0, i = y*cn; e < cn; e++, i++) { let a = b1[i], w = wc[i]; if (e) { a += sf*x[i-1]; w += sf; } if (e < x1) { a += sf*x[i+1]; w += sf; } if (y) { a += sf*x[i-cn]; w += sf; } if (y < y1) { a += sf*x[i+cn]; w += sf; } x[i] += 1.8*(a/w-x[i]); }
      R.push(each(i => { const X = Math.max(0, Math.min(cn-1.001, ((i%n)+.5)/st-.5)), Y = Math.max(0, Math.min(cm-1.001, ((i/n|0)+.5)/st-.5)), e = X|0, y = Y|0, a = X-e, c = Y-y, j = y*cn+e; return (x[j]*(1-a)+x[j+1]*a)*(1-c)+(x[j+cn]*(1-a)+x[j+cn+1]*a)*c; })); } return R; };
  yield; const W1 = each(i => !hid && strip[i] && own[i] > .5 ? 1 : 0), B0 = (yield* solve(W1, G)) || ref.map(a => new Float32Array(M).fill(a));
  // chỗ dùng được làm da sạch: cùng sắc da, không quá tối hay quá sáng; chi tiết nhỏ tương phản gắt (dây chuyền, sợi râu, nốt) thì chừa ra
  yield; const G2 = wide[1], beard = i => hid && D[i] < .16 && G2[i] < ref[1]-.25, ok = each(i => { const l = G[1][i]-B0[1][i]; return D[i] > 0 && own[i] > .5 && (base[i] > .3 || edge(i)) && !beard(i) && off(G, i) < tol+.4*Math.max(0, -l) && l > -.75 && l < .42 && Math.abs(G[1][i]-G2[i]) < .5 ? 1 : 0; });
  // quá ít da sạch để dựa vào thì thôi, để cách nhẹ cũ làm
  let area = 0, sure = 0; for (let i = 0; i < M; i++) if (D[i] > .02 && D[i] < .4 && A[i] > .4 && base[i] > .5) { area++; sure += ok[i]; } if (sure < area*.45) return true;
  yield; const by = blur(ok, 1.2*z1), good = each(i => ok[i] && by[i] > .4 ? 1 : 0), reach = i => D[i] <= 0 ? 0 : 1-ease((D[i]-.4)/.17), tone = [-.05, -.065, -.075], shade = [.17, .205, .225];
  // dc: cách cổ áo sáng bao xa (ô lưới). Bóng cổ áo hắt lên cổ không được kéo tối màu da chuẩn
  yield; const cloth = each(i => D[i] > -.03 && own[i] < .5 && (!sg || sg[i*4+1] > 90) && F[1][i] > ref[1]-.3 && (off(F, i) > tol*.7 || F[1][i] > ref[1]+.35) ? 1 : 0), cw = blur(cloth, 1.5*z1); yield; const far = 16*z1, dc = lap(i => cloth[i] && cw[i] > .35);
  yield; const V = G.map((a, c) => each(i => a[i]+(W1[i] ? tone[c] : 0))); yield; const T = yield* solve(each(i => W1[i] ? W1[i]*.25 : good[i] ? ((1-reach(i)*A[i])**2+.004)*(.03+.97*ease(dc[i]/far)) : 0), V); yield; const gw = blur(good, 1.6*z1);
  // san hết về một mức thì cổ phẳng như tô màu: chỗ vốn tối thì chừa lại một phần sáng tối rộng của ảnh, cổ tối dần về phía hàm và cổ áo. Chỉ đổi thật êm nên nếp nọng không hiện lại
  yield; const lack = blur(each(i => good[i] ? T[1][i]-G[1][i]-shade[1]*Math.exp(-Math.max(0, D[i])/.1) : 0), 9*z1); yield; const g9 = blur(good, 9*z1), T0 = T[1].slice(), fc = k*fw; for (let i = 0; i < M; i++) lack[i] = Math.max(0, lack[i]/Math.max(.05, g9[i]));
  yield; const hug = blur(each(i => Math.exp(-Math.max(0, dc[i])/(.085*fc))), 3*z1); yield; for (let i = 0; i < M; i++) { const q = ease(lack[i]/.28), z = .2*Math.min(.7, lack[i])+q*(.075*Math.exp(-Math.max(0, D[i])/.3)+.13*hug[i]), e = D[i] < .06 ? ease((D[i]+.02)/.08) : 1; for (let c = 0; c < 3; c++) T[c][i] -= z*e*(.84+.16*c); }
  const gain = []; for (let c = 0; c < 3; c++) { yield; const a = G[c], q = each(i => good[i] ? T[c][i]-a[i]-shade[c]*Math.exp(-Math.max(0, D[i])/.1) : 0); yield; const b = blur(q, 1.6*z1); for (let i = 0; i < M; i++) if (!good[i]) q[i] = b[i]/Math.max(.02, gw[i]); gain.push(q); }
  // vệt mờ còn sót đúng chỗ nếp gấp: phần lệch chạy dài theo hướng nếp thì bù nốt, vân da lấy trung bình dọc nếp là hết nên còn nguyên
  yield; const gx = new Float32Array(M), gy = new Float32Array(M), gz = new Float32Array(M); for (let y = 1, i; y < m-1; y++) for (let x = 1; x < n-1; x++) { i = y*n+x; if (!good[i] || strand[i] > .04) continue; const a = fine2[i+1]-fine2[i-1], b = fine2[i+n]-fine2[i-n]; gx[i] = a*a; gy[i] = b*b; gz[i] = a*b; }
  yield; const xx = blur(gx, 2.5*z1); yield; const yy = blur(gy, 2.5*z1); yield; const xy = blur(gz, 2.5*z1); yield; const fold = each(i => { const a = xx[i]-yy[i], b = 2*xy[i], s = xx[i]+yy[i], l = Math.hypot(a, b); return good[i] && s > .00002 ? ease((s-.00002)/.0001)*ease((l/s-.35)/.3)*(1-ease(strand[i]/.08))*(1-Math.min(1, cross[i]))*(1-ease((c1[i]/(c1[i]+e1[i]+1e-6)-.3)/.2)) : 0; }); yield; const amt = blur(fold, z1), gain0 = gain.map(q => q.slice());
  const R3 = Math.round(5*z1), soften = Math.max(.2, .8*Math.min(1, 8/Math.min(k, 1024/Math.max(W, H))-8)), at2 = [], line = [0, 1, 2].map(() => new Float32Array(R3+2)), midOf = (q, w) => { for (let i = 1; i < w; i++) { const v = q[i]; let j = i; for (; j && q[j-1] > v; j--) q[j] = q[j-1]; q[j] = v; } return w & 1 ? q[w >> 1] : (q[w/2-1]+q[w/2])/2; }; for (let i = 0; i < M; i++) if (good[i] && amt[i] > .05) { const t = Math.atan2(2*xy[i], xx[i]-yy[i])/2+Math.PI/2; at2.push(i, Math.cos(t), Math.sin(t)); }
  // phần bù bị nhoè khi phóng lên cỡ ảnh nên tính luôn độ nhoè ấy, làm hai lượt
  for (let z = 0; z < 2; z++) { yield; const rest = G.map((g, c) => { const q = blur(gain[c], soften); return each(i => good[i] ? F[c][i]-g[i]+q[i]-gain0[c][i] : 0); });
    for (let p = 0; p < at2.length; p += 3) { if (p%6000 === 0) yield; const i = at2[p], X = i%n, Y = i/n|0; let w = 0; // lấy trung vị dọc nếp: nốt ruồi nằm trên nếp không kéo sáng vùng bên cạnh
      for (let j = -R3; j <= R3; j += 2) { const x = X+at2[p+1]*j, y = Y+at2[p+2]*j, e = Math.floor(x), f = Math.floor(y); if (e < 0 || f < 0 || e >= n-1 || f >= m-1) continue; const a = x-e, b = y-f, o = f*n+e; if (!(good[o] && good[o+1] && good[o+n] && good[o+n+1])) continue; for (let c = 0; c < 3; c++) { const r = rest[c]; line[c][w] = (r[o]*(1-a)+r[o+1]*a)*(1-b)+(r[o+n]*(1-a)+r[o+n+1]*a)*b; } w++; }
      if (w) for (let c = 0; c < 3; c++) gain[c][i] -= Math.max(-.15, Math.min(.15, midOf(line[c], w)))*amt[i]; } }
  // cổ áo sáng áp sát cổ thường có viền tối rất gắt: tô lem nhem lên viền đó sẽ thành đốm, nên lùi đều khỏi cả đoạn viền, chừa nguyên nó
  yield; const c0 = blur(cloth, 2.5*z1); yield; const by2 = each(i => cloth[i] ? 1 : ease((c0[i]-.015)/.12)), gap = each(i => cloth[i] ? 0 : by2[i]), deep = each(i => gap[i] > .05 && F[1][i] < T0[i]-.3 ? gap[i] : 0);
  yield; const g5 = blur(gap, 5*z1), d5 = blur(deep, 5*z1); yield; const hem = each(i => by2[i]*ease((d5[i]/(g5[i]+1e-3)-.05)/.15));
  // bóng cổ áo đổ lên da cổ: làm sáng bằng đúng phần còn thiếu, chỉ chừa một đường tối mảnh đều sát mép áo. Chỉ tính chỗ tối mà vẫn ấm màu da; tóc, vải đen thì để yên
  yield; const dusk = each(i => { if (!(dc[i] < far) || cloth[i] || D[i] <= 0 || sg && base[i] < .3 && !edge(i) && sg[i*4] < 40 && dc[i] > 5*z1 || hr && hr[i*4] > 90) return 0; const l = T0[i]-F[1][i]; return ease((F[0][i]-F[1][i]-h0*.55)/(h0*.25+.02))*ease((F[1][i]-F[2][i]-h1*.3)/(h1*.3+.02))*(1-ease((l-1.05)/.35))*(1-ease(strand[i]/.3-.6)*(dc[i] > 5*z1 ? 1 : 0)); });
  yield; const seen = each(i => dusk[i] > .5 && dc[i] > 1.6 ? 1 : .0005), s0 = blur(seen, .5*z1), calm = blur(dusk, 1.3*z1); yield; const lit = []; for (const a of F) { yield; const g = blur(each(i => a[i]*seen[i]), .5*z1); for (let i = 0; i < M; i++) g[i] /= s0[i]; lit.push(g); }
  const s2 = blur(seen, 2.5*z1), broad = blur(each(i => F[1][i]*seen[i]), 2.5*z1); for (let i = 0; i < M; i++) broad[i] /= s2[i];
  const rimW = each(i => dc[i] < far && D[i] > 0 && s0[i] > .05 ? ease((calm[i]-.25)/.5)*ease((T0[i]-broad[i]-.14)/.14) : 0), crease = blur(each(i => { const x = i%n; if (!(amt[i] > .03) || !(dc[i] < far) || !x || x > n-2 || i < n || i >= M-n) return 0; // nếp nọng chạy dọc viền hàm, mép bóng chạy dọc cổ áo
      const e = f => { const a = f[i+1]-f[i-1], b = f[i+n]-f[i-n]; return (a*a*xx[i]+2*a*b*xy[i]+b*b*yy[i])/((a*a+b*b)*(xx[i]+yy[i])+1e-12); }; return amt[i]*ease((e(D)-e(dc)-.05)/.25); }), z1),
    rw = blur(rimW, 2.2*z1).map((a, i) => cloth[i] ? 0 : ease(a*2.2)*(1-ease(dc[i]/far*2.5-1.5))) , zone = each(i => cloth[i] || D[i] <= 0 || !(dc[i] < far) ? 0 : ease((calm[i]-.3)/.5)*(1-ease(dc[i]/far*2.5-1.5))), keepOut = each(i => ease((dc[i]-.8)/(1.1*z1)));
  yield; for (let c = 0; c < 3; c++) for (let i = 0; i < M; i++) if ((rw[i] > .002 || zone[i] > .002) && s0[i] > .02) { const q = T[c][i]-lit[c][i]-shade[c]*Math.exp(-Math.max(0, D[i])/.1)-.12*Math.exp(-dc[i]/(1.6*z1))+(good[i] ? gain[c][i]-gain0[c][i] : 0); gain[c][i] += (q-gain[c][i])*(good[i] ? rw[i]*(1-ease(crease[i]*4)) : Math.max(rw[i], zone[i])); }
  // da sáng kẹt giữa nếp tối mảnh và phần cổ: số đo bị nếp kéo tối nên đừng bù quá tay
  for (let i = 0; i < M; i++) if (good[i] && dc[i] < far) { const e = (gain[1][i]-(T[1][i]-fine2[i]-shade[1]*Math.exp(-Math.max(0, D[i])/.1)+.01))*(1-ease(dc[i]/far*4-3))*(1-ease(crease[i]*6)); if (e > 0) for (const g of gain) g[i] -= e; }
  // quá sức bù thì cả ba màu cùng dừng lại, không thì chỗ tối ngả vàng
  for (let i = 0; i < M; i++) if (dc[i] < far) { const e = Math.max(gain[0][i], gain[1][i], gain[2][i])-FILL; if (e > 0) for (const g of gain) g[i] -= e*Math.max(rw[i], zone[i]); }
  // sát nền thì phủ ra tận mép cổ (phần ngoài người đã có mặt nạ chừa), chỉ lùi khỏi áo và chỗ khác màu da
  yield; const mask = blur(each(i => ok[i] || D[i] <= 0 || (sg && sg[i*4] < 90 && (sg[i*4+1] < 90 || (hr && hr[i*4] > 90))) ? 1 : 0), 1.2*z1); yield; const im = new Uint8ClampedArray(M*4), bm = new Uint8ClampedArray(M*4); let seed = 1; const rn = () => (seed = seed*16807%2147483647)/2147483647-.5;
  yield; for (let i = 0; i < M; i++) { const z = D[i] < -.05 ? 0 : D[i] < 0 ? A[i] : reach(i)*A[i]*(ease(mask[i]/.7)*(1-hem[i])*(1-Math.max(rw[i], zone[i]))+keepOut[i]*Math.max(rw[i], zone[i])), o = i*4; for (let q = 0; q < 3; q++) im[o+q] = Math.round(128+Math.max(-1, Math.min(1, gain[q][i]/FILL))*127+rn()*.9); im[o+3] = z > .002 ? 255 : 0; bm[o+2] = 255; bm[o+3] = Math.round(z*255); }
  return { n, m, im, bm };
}
/* da cổ nằm trong bóng nên máy ảnh đã khử gần hết vân; làm sáng lên là trông lì như nhựa. Chọn một mảng da sạch trên má hay cằm làm mẫu, đo vân ở cổ còn thiếu bao nhiêu (0..1).
   Trả về [tâm mẫu x, y, độ thiếu], toạ độ theo phần của ảnh; không có mảng nào sạch (râu, tay che) thì độ thiếu là 0. Việc rải mẫu lên cổ do js/engine.js làm */
const poreOf = new WeakMap();
function pores(face, { img, seg, hair, tag }) {
  const was = poreOf.get(face); if (was && was.img === img && was.seg === seg && was.tag === tag) return was.v; const W = img.width, H = img.height, { P, u, v, fw } = frame(face, W, H), none = [.5, .5, 0]; let out = none; if (fw < 90) return none;
  // đọc ảnh một lần cho cả mặt lẫn cổ, từng mảng nhỏ lấy từ bản chép này
  const all = [...OVAL.map(i => P[i]), ...[-.3, .3].map(x => add(add(P[152], u, x*fw), v, .37*fw))], lim = (c, f) => f(...all.map(p => p[c])), X0 = Math.max(0, Math.floor(lim(0, Math.min))), Y0 = Math.max(0, Math.floor(lim(1, Math.min))), X1 = Math.min(W, Math.ceil(lim(0, Math.max))), Y1 = Math.min(H, Math.ceil(lim(1, Math.max))); if (X1-X0 < 20 || Y1-Y0 < 20) return none; const box = mk(X1-X0, Y1-Y0), bx = box.getContext('2d', { willReadFrequently:true }); bx.drawImage(img, X0, Y0, X1-X0, Y1-Y0, 0, 0, X1-X0, Y1-Y0);
  const look = (p, R) => { const r = Math.max(5, Math.round(R*fw)), x = Math.round(p[0]-r), y = Math.round(p[1]-r), n = 2*r+1; if (x < X0 || y < Y0 || x+n > X1 || y+n > Y1) return null; const d = bx.getImageData(x-X0, y-Y0, n, n).data;
    let L = new Float32Array(n*n); for (let i = 0; i < n*n; i++) L[i] = Math.log(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11+4); const B = blur3(L, Math.max(1.2, .011*fw), n, n), q = [], Q = blur3(L, .0027*fw, n, n), e = Math.max(1, Math.min(r/3|0, Math.round(fw*.009))), g = []; let lo = 9, hi = -9; for (let j = 2; j < n-2; j++) for (let i = 2; i < n-2; i++) { const k = j*n+i; q.push(Math.abs(L[k]-B[k])); if (B[k] < lo) lo = B[k]; if (B[k] > hi) hi = B[k]; }
    q.sort((a, b) => a-b);
    // sai phân bậc hai cả hai chiều: nếp gấp, mép bóng, da chuyển sáng tối đều ra gần 0 nên chỉ còn vân
    for (let j = e; j < n-e; j++) for (let i = e; i < n-e; i++) { const k = j*n+i, f = e*n; g.push(Math.abs(Q[k-f-e]+Q[k-f+e]+Q[k+f-e]+Q[k+f+e]-2*(Q[k-f]+Q[k+f]+Q[k-e]+Q[k+e])+4*Q[k])); } g.sort((a, b) => a-b);
    return { s:q[q.length >> 1]*1.48, g:g[g.length >> 1]*.247, top:q[q.length*.995|0], span:hi-lo }; };
  const S = seg && seg.getContext('2d').getImageData(0, 0, seg.width, seg.height).data, Z = hair && seg && hair.width === seg.width && hair.height === seg.height ? hair.getContext('2d').getImageData(0, 0, hair.width, hair.height).data : null, bare = p => { if (!S) return true; const i = (Math.min(seg.height-1, Math.max(0, p[1]/H*seg.height|0))*seg.width+Math.min(seg.width-1, Math.max(0, p[0]/W*seg.width|0)))*4; return S[i] > 170 && !(Z && Z[i] > 50); };
  try { const C = [[205, 207], [425, 427], [50, 205], [280, 425], [207, 187], [427, 411], [212, 202], [432, 422], [214, 212], [434, 432], [151, 9], [199, 200], [208, 32], [428, 262], [36, 205], [266, 425]].map(([a, b]) => mid(P[a], P[b])).map(p => ({ p, ...look(p, .07) })).filter(a => a.s && a.top < a.s*7.5 && a.span < .5).sort((a, b) => a.s-b.s);
    const N = []; for (const y of [.05, .09, .13, .17, .21, .26, .31]) for (const x of [-.24, -.18, -.12, -.06, 0, .06, .12, .18, .24]) { const p = add(add(P[152], u, x*fw), v, y*fw), R = .036; if ([[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => bare([p[0]+a*R*fw, p[1]+b*R*fw]))) { const a = look(p, R); if (a) N.push(a.g); } }
    if (C.length) { const c = C[C.length*.5|0], n = N.length > 3 ? N.sort((a, b) => a-b)[N.length*.3|0] : c.g, a = Math.max(.6, Math.sqrt(Math.max(0, c.g*c.g-n*n))/(c.g+1e-6)); /* cổ vừa được làm phẳng nên luôn rải thêm một ít, cộng kiểu này thì cổ vốn đã có vân chỉ đậm lên chừng một phần sáu */ /* lấy mảng êm nhất của cổ: mảng có nếp gấp thì số đo bị đội lên */ out = [c.p[0]/W, c.p[1]/H, Math.min(1, a)]; } } catch (e) { console.warn(e); } box.width = 0;
  poreOf.set(face, { img, seg, tag, v:out }); return out;
}
/* chưa dựng xong: báo để vẽ lại, tạm dùng bản trước đó nếu có; fresh: chưa có bản nào, lúc xong thì hiện dần (from.k: 0..1) */
const late = (f, from) => { const w = fillCache.get(f).was; from.late = true; if (!w) from.fresh = true; return w; };
function buildNeck(faces, states, w, h, from) {
  if (!states.some(s => s.dchin > 0)) return mk(1, 1);
  const k = Math.min(1, 1024/Math.max(w, h)), c = mk(w*k, h*k), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  faces.forEach((f, i) => { const q = states[i].dchin; if (!(q > 0)) return;
    const { P, v, fw, fh } = frame(f, c.width, c.height), J = JAW.map(j => P[j]), Z = q > .3 && from && from.img ? neckFill(f, faces, from, from.ms, !!from.ms) || late(f, from) : null, K = from && from.k !== undefined ? from.k : 1, see = reach(f, c.width, c.height), more = chinMore(q, f), n = Math.round(see*q*(Z && Z.c ? 1-more*K : Z && Z.weak ? 1-.5*K : 1)*255), t = j => Math.sin(Math.PI*(j+.5)/JAW.length);
    const band = d => [...J, ...J.map((p, j) => add(p, v, fh*d*(.55+.45*t(j)))).reverse()];
    x.globalCompositeOperation = 'lighter';
    soft(x, `rgb(${n},0,0)`, fw*.03, m => { poly(m, band(.27)); m.fill(); });
    soft(x, `rgb(0,${n},0)`, fw*.028, m => { poly(m, band(.085)); m.fill(); });
    // cách cũ (hai mảng trên) nhường dần cho cách dựng lại sáng tối
    if (Z && Z.c) { const [a, b, d, e] = Z.box, box = [a*c.width, b*c.height, d*c.width, e*c.height]; if (!c.fill) { c.fill = mk(c.width, c.height); const z = c.fill.getContext('2d'); z.fillStyle = 'rgb(128,128,128)'; z.fillRect(0, 0, c.width, c.height); }
      c.fill.getContext('2d').drawImage(Z.c, ...box); x.globalAlpha = more*see*K; x.drawImage(Z.b, ...box); x.globalAlpha = 1;
      const p = pores(f, from); if (p[2] > .05) (c.pore || (c.pore = [])).push([P[152][0]/c.width, P[152][1]/c.height, fw/c.width, fw/c.height, ...p.slice(0, 3)]); }
    x.globalCompositeOperation = 'source-over'; soft(x, '#000', fw*.008, m => { poly(m, OVAL.map(j => P[j])); m.fill(); }); });
  return c;
}
/* ---------- tạo khối ----------
   R: vùng tối, G: vùng bắt sáng, B: bóng dưới viền hàm của "Mỡ dưới hàm", độ trong suốt: chỗ nếp gấp phía dưới cần làm dịu; độ đậm theo từng thanh, bên mặt khuất thì nhẹ và hẹp lại */
const CONTOUR = ['cCheek','cJaw','cFore','cNose','hCheek','hNose','hFore'], CT_KEYS = [...CONTOUR, 'jowl', 'noseLift'];
/* dải thon theo đường cong, bề rộng đổi dần theo W */
function ribbon(c, pts, W) {
  const N = 20, A = [], B = []; for (let i = 0; i <= N; i++) { const t = i/N, p = at(pts, t), d = sub(at(pts, Math.min(1, t+.04)), at(pts, Math.max(0, t-.04))), l = len(d) || 1, x = t*(W.length-1), j = Math.min(W.length-2, x|0), r = (W[j]+(W[j+1]-W[j])*(x-j))/2; A.push([p[0]-d[1]/l*r, p[1]+d[0]/l*r]); B.push([p[0]+d[1]/l*r, p[1]-d[0]/l*r]); }
  poly(c, [...A, ...B.reverse()]); c.fill();
}
/* bóng mềm men theo mặt dưới của viền hàm: đậm sát viền, nhạt dần xuống cổ, về phía tai và phía cằm */
function jawShade(x, faces, face, amt, fold) {
  // gần hết thanh thì bóng tăng chậm lại và lùi khỏi tai, để không giống nét vẽ tạo khối; phần còn lại do đẩy mỡ lên
  const top = ease((amt-.6)/.4); if (amt > .7) amt = .7+(amt-.7)*.27;
  const W = x.canvas.width, H = x.canvas.height, { P, u, v, fw } = frame(face, W, H), X = p => (p[0]-P[168][0])*u[0]+(p[1]-P[168][1])*u[1], xs = [-X(P[234]), X(P[454])].map(q => Math.max(0, q)), all = xs[0]+xs[1] || 1;
  HALF.forEach((L, s) => { const a = amt*ease((xs[s]/all-.12)/.26); if (a < .004) return;
    const Q = L.map(i => P[i]), J = Array.from({ length:19 }, (_, i) => at(Q, (9+i*.48)/18)), box = [0, 1].map(k => [Math.floor(Math.min(...J.map(p => p[k]))-fw*.45), Math.ceil(Math.max(...J.map(p => p[k]))+fw*.45)]);
    // chỉ vẽ phần quanh hàm cho nhẹ máy
    const X0 = Math.max(0, box[0][0]), Y0 = Math.max(0, box[1][0]), bw = Math.min(W, box[0][1])-X0, bh = Math.min(H, box[1][1])-Y0; if (bw < 1 || bh < 1) return;
    const c = mk(bw, bh), m = c.getContext('2d'); m.translate(-X0, -Y0);
    // hướng xuống cổ: nửa vuông góc với hàm, nửa thẳng xuống
    const down = J.map((p, i) => { const d = sub(J[Math.min(18, i+1)], J[Math.max(0, i-1)]), l = len(d) || 1, k = s ? 1 : -1, n = [d[1]/l*k, -d[0]/l*k], q = add(n, v, 1), r = len(q) || 1; return [q[0]/r, q[1]/r]; }), band = (q0, q1) => [...J.map((p, i) => add(p, down[i], q0*fw)), ...J.map((p, i) => add(p, down[i], q1*fw)).reverse()];
    for (const [d, b, k] of [[.05, .024, .36], [.11, .05, .34], [.22, .07, .3]]) { m.globalCompositeOperation = 'lighter'; soft(m, `rgba(0,0,255,${k})`, fw*b, z => { poly(z, band(-.05, d)); z.fill(); }); }
    m.globalCompositeOperation = 'destination-out'; for (const f of faces) soft(m, '#000', fw*.011, z => { closed(z, f === face ? OVAL.map(i => P[i]) : OVAL.map(i => [f[i][0]*W, f[i][1]*H])); z.fill(); });
    const e = at(Q, 9.6/18), g = at(Q, 17.5/18), G = m.createLinearGradient(...e, ...g); for (let i = 0; i <= 16; i++) { const t = i/16; G.addColorStop(t, `rgba(0,0,0,${a*ease(t/(.4+.14*top))*ease((1-t)/.48)})`); }
    m.globalCompositeOperation = 'destination-in'; m.fillStyle = G; m.fillRect(X0, Y0, bw, bh);
    x.drawImage(c, X0, Y0);
    // nếp gấp dưới mảng mỡ: đánh dấu riêng, tắt dần về tai, cằm
    m.globalCompositeOperation = 'copy'; m.fillStyle = 'transparent'; m.fillRect(X0, Y0, bw, bh); m.globalCompositeOperation = 'source-over'; soft(m, '#000', fw*.045, z => { poly(z, band(.13, .36)); z.fill(); });
    const F = m.createLinearGradient(...e, ...g); for (let i = 0; i <= 16; i++) { const t = i/16; F.addColorStop(t, `rgba(0,0,0,${.5*fold*a/amt*ease((t+.12)/.2)*ease((1-t)/.45)})`); }
    m.globalCompositeOperation = 'destination-in'; m.fillStyle = F; m.fillRect(X0, Y0, bw, bh); x.folds.push([c, X0, Y0]); });
}
function buildContour(faces, states, w, h) {
  if (!states.some(s => CT_KEYS.some(k => s[k] > 0))) return null;
  const k = Math.min(1, 1024/Math.max(w, h)), c = mk(w*k, h*k), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; x.folds = [];
  faces.forEach((f, i) => { const s = states[i], g = k => Math.max(0, s[k] || 0), dark = (a, b, d) => a > .004 && soft(x, `rgb(${Math.round(a*255)},0,0)`, b, d), lite = (a, b, d) => a > .004 && soft(x, `rgb(0,${Math.round(a*255)},0)`, b, d);
    if (s.jowl > 0) jawShade(x, faces, f, s.jowl*(1-.5*g('cJaw')), Math.min(1, s.jowl*1.2)); if (s.noseLift > 0) liftLight(x, f, s); if (!CONTOUR.some(k => s[k] > 0)) return;
    const { P, u, v, fw, fh } = frame(f, c.width, c.height), X = p => (p[0]-P[168][0])*u[0]+(p[1]-P[168][1])*u[1], xs = [-X(P[234]), X(P[454])].map(q => Math.max(0, q)), all = xs[0]+xs[1] || 1, lift = (p, q) => add(p, v, -fh*q);
    const L = (I, t) => I.map((j, n) => t ? mid(P[j], P[t[n]]) : P[j]);
    // [bên trái ảnh, bên phải ảnh]
    [[[234,227],[93,137],[147,147],[187,205]], [[454,447],[323,366],[376,376],[411,425]]].forEach((Q, n) => { const z = xs[n]/all, a = ease((z-.12)/.26), r = fw*Math.min(1, z*2);
      if (!a) return; const M = Q.map(([a, b]) => mid(P[a], P[b]));
      dark(g('cCheek')*a, r*.042, m => ribbon(m, [mid(M[0], M[1], .6), mid(M[1], M[2], .35), M[3], add(M[3], sub(M[3], M[2]), .55)], [r*.13, r*.12, r*.075, r*.015]));
      const J = L(n ? [361,288,397,365,379,378,400] : [132,58,172,136,150,149,176]).map(p => add(p, sub(mid(P[17], P[2]), p), .05));
      dark(g('cJaw')*a, r*.042, m => ribbon(m, J, [r*.03, r*.12, r*.13, r*.1, r*.07, r*.02]));
      const T = L(n ? [389,251,284,332,297,338] : [162,21,54,103,67,109]).map((p, j) => lift(p, [0,.02,.06,.1,.13,.145][j]));
      dark(g('cFore')*a*.85, r*.06, m => ribbon(m, T, [r*.02, r*.1, r*.14, r*.12, r*.08, r*.04]));
      const B = L(n ? [417,412,399,456] : [193,188,174,236], n ? [168,6,197,195] : [168,6,197,195]), nw = dist(P[129], P[358]);
      dark(g('cNose')*a*.75, nw*.055, m => ribbon(m, [add(B[0], v, -nw*.12), ...B, mid(P[n ? 420 : 198], P[5], .35)], [nw*.2, nw*.13, nw*.12, nw*.13, nw*.05]));
      const C = n ? [mid(P[372], P[345], .5), P[346], mid(P[347], P[330], .3)] : [mid(P[143], P[116], .5), P[117], mid(P[118], P[101], .3)];
      lite(g('hCheek')*a, r*.036, m => ribbon(m, C, [r*.03, r*.085, r*.02])); });
    const nw = dist(P[129], P[358]), an = Math.atan2(u[1], u[0]);
    lite(g('hNose')*.9, nw*.05, m => ribbon(m, L([168,6,197,195,5]), [nw*.07, nw*.13, nw*.11, nw*.12, nw*.06]));
    lite(g('hNose')*.75, nw*.06, m => { m.beginPath(); m.ellipse(P[4][0], P[4][1], nw*.12, nw*.1, an, 0, 7); m.fill(); });
    const turn = Math.min(1, Math.min(...xs)/all*2), e = (p, a, b) => m => { m.beginPath(); m.ellipse(p[0], p[1], a, b, an, 0, 7); m.fill(); };
    lite(g('hFore')*.85, fw*.05, e(lift(mid(P[151], P[9], .25), .03), fw*.13*(.5+.5*turn), fh*.055)); lite(g('hFore')*.75, fw*.028, e(mid(P[200], P[199], .5), fw*.055, fh*.028));
  });
  x.globalCompositeOperation = 'destination-out'; for (const [k, a, b] of x.folds) { x.drawImage(k, a, b); k.width = 0; }
  return c;
}
/* tính sẵn cho mặt thứ i trong chừng ms mili giây; true là đã xong. rim: chỉ phần viền, đủ để bắt đầu dựng nền sau cổ */
function prime(faces, i, w, h, from, ms, rim) {
  const f = faces[i], g = gridOf(faces, w, h); if (rim) { const a = chinBasis(f, faces, w, h, ...g, from.seg, from.hair, ms); return (!!a || !wallHere) && !!edgeBasis(f, faces, w, h, ...g, from.seg, from.hair, ms) && !!a; }
  if (!edgeBasis(f, faces, w, h, ...g, from.seg, from.hair, ms)) return false;
  const Z = neckFill(f, faces, from, ms); return !!Z && (Z.weak || !!chinBasis(f, faces, w, h, ...g, from.seg, from.hair, ms));
}
/* ---------- kẻ mày, kính áp tròng ----------
   Đọc ảnh quanh mày và mắt một lần rồi nhớ theo ảnh, nhờ vậy màu bám đúng mày thật, chừa tóc mái, gọng kính, con ngươi và đốm sáng trong mắt.
   BROW_TONE: màu kẻ; LENS_TONE: [màu chính, vòng trong sát con ngươi, viền ngoài]. Khoá ở đây cũng là giá trị ghi trong công thức */
const BROW_TONE = { dark:'#35271f', brown:'#5e3b2a', light:'#875c40', red:'#6c3c2e', ash:'#534a44' };
const LENS_TONE = { chestnut:['#7d4b2c','#9a6238','#2c190f'], honey:['#a0703a','#c08f4c','#3a2412'], smoke:['#7a6a5e','#94806b','#2b2420'], gray:['#838a8f','#9b9384','#2b3035'], blue:['#6c859b','#94968a','#232f3c'], moss:['#747f58','#9c8c58','#2a3020'] };
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i+2), 16)), lumOf = c => (.299*c[0]+.587*c[1]+.114*c[2])/255, pct = (L, q) => L.length ? L.sort((a, b) => a-b)[Math.min(L.length-1, L.length*q|0)] : null;
/* sees: kết quả đọc ảnh của từng mặt; đổi ảnh, đổi mảnh vá thì đọc lại */
const sees = new WeakMap();
function seeOf(face, from, kind, i) {
  if (!from || !from.img || !from.img.width) return null; let o = sees.get(face);
  if (!o || ['img', 'tag', 'base', 'seg', 'hair'].some(k => o[k] !== from[k])) sees.set(face, o = { img:from.img, tag:from.tag, base:from.base, seg:from.seg, hair:from.hair, brow:[], iris:[], lid:[] });
  if (o[kind][i] === undefined) { o[kind][i] = null; try { o[kind][i] = (kind === 'brow' ? scanBrow : kind === 'lid' ? scanLid : scanIris)(face, i, from); } catch (e) { console.warn(e); } } return o[kind][i];
}
/* mảnh ảnh quanh các điểm Q; at(mảng, cách, kênh) đọc mượt tại một điểm của ảnh nguồn */
function cutOf(from, Q, pad, max) {
  const W = from.img.width, H = from.img.height, e = (f, c) => f(...Q.map(p => p[c])), X0 = Math.max(0, Math.floor(e(Math.min, 0)-pad)), Y0 = Math.max(0, Math.floor(e(Math.min, 1)-pad)), bw = Math.min(W, Math.ceil(e(Math.max, 0)+pad))-X0, bh = Math.min(H, Math.ceil(e(Math.max, 1)+pad))-Y0; if (bw < 4 || bh < 4) return null;
  const k = Math.min(1, max/Math.max(bw, bh)), n = Math.max(2, Math.round(bw*k)), m = Math.max(2, Math.round(bh*k)), kx = n/bw, ky = m/bh;
  const grab = (s, at = [0, 0, W, H]) => { const c = mk(n, m), x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.drawImage(s, (at[0]-X0)*kx, (at[1]-Y0)*ky, at[2]*kx, at[3]*ky); const d = x.getImageData(0, 0, n, m).data; c.width = 0; return d; };
  const get = (a, p, st = 1, ch = 0) => { const x = Math.max(0, Math.min(n-1.01, (p[0]-X0)*kx-.5)), y = Math.max(0, Math.min(m-1.01, (p[1]-Y0)*ky-.5)), e = x|0, f = y|0, g = x-e, h = y-f, j = f*n+e, q = z => a[z*st+ch]; return (q(j)*(1-g)+q(j+1)*g)*(1-h)+(q(j+n)*(1-g)+q(j+n+1)*g)*h; };
  return { W, H, n, m, k:kx, box:[X0/W, Y0/H, bw/W, bh/H], grab, get, spot:(x, y) => [X0+(x+.5)/kx, Y0+(y+.5)/ky], has:p => p[0] >= 0 && p[1] >= 0 && p[0] < W && p[1] < H };
}
/* độ sáng của má cùng bên: mốc da để biết chỗ quanh mày, quanh mắt có bị tóc hay kính râm che hết không */
function cheekOf(P, fw, i, from) { const Q = (i ? [280, 425, 330] : [50, 205, 101]).map(j => P[j]), Z = cutOf(from, Q, fw*.03, 48); if (!Z) return null; const D = Z.grab(from.img), L = []; for (const p of Q) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const q = [p[0]+a*fw*.02, p[1]+b*fw*.02]; if (Z.has(q)) L.push(.299*Z.get(D, q, 4)+.587*Z.get(D, q, 4, 1)+.114*Z.get(D, q, 4, 2)); } return L.length ? pct(L, .6)/255 : null; }
/* trục mày: s từ đầu mày (0) tới đuôi (1), t đi lên trán, tính theo nửa bề dày hm */
const NS = 64, T0 = -2.6, TD = .15, NT = 37;
function browAxis(P, i) {
  const B = BROWS[i], up = [4, 3, 2, 1, 0].map(j => P[B[j]]), lo = [5, 6, 7, 8, 9].map(j => P[B[j]]), C = [], V = [], h = []; let L = 0;
  for (let j = 0; j < NS; j++) { const a = at(up, j/(NS-1)), b = at(lo, j/(NS-1)); C.push(mid(a, b)); h.push(dist(a, b)/2); if (j) L += dist(C[j], C[j-1]); }
  for (let j = 0; j < NS; j++) { const d = sub(C[Math.min(NS-1, j+3)], C[Math.max(0, j-3)]), l = len(d) || 1; V.push([d[0]/l, d[1]/l]); }
  const e = sub(up[2], lo[2]), s = e[0]*V[32][1]-e[1]*V[32][0] > 0 ? 1 : -1, hm = Math.max(h.slice(8, 44).reduce((a, b) => a+b, 0)/36, L*.05); return { C, V, N:V.map(d => [d[1]*s, -d[0]*s]), h:h.map(x => x/hm), hm, L };
}
const slide = (a, r) => a.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i-r); j <= Math.min(a.length-1, i+r); j++) { const w = r+1-Math.abs(i-j); s += a[j]*w; n += w; } return s/n; });
function scanBrow(face, i, from) {
  const { P, fw } = frame(face, from.img.width, from.img.height), A = browAxis(P, i), { C, V, N, hm } = A, Z = cutOf(from, C.flatMap((c, j) => [add(c, N[j], hm*3), add(c, N[j], -hm*2.8)]), 3, 240); if (!Z || A.L*Z.k < 8) return null;
  const { n, m } = Z, D = Z.grab(from.img), l = new Float32Array(n*m), hr = from.hair && from.hair.width ? Z.grab(from.hair) : null, sg = from.seg && from.seg.width ? Z.grab(from.seg) : null, K = glassesOf(face), gl = K && K.mask ? Z.grab(K.mask, K.box.map((v, j) => v*(j & 1 ? Z.H : Z.W))) : null;
  for (let j = 0; j < n*m; j++) l[j] = Math.log((.299*D[j*4]+.587*D[j*4+1]+.114*D[j*4+2])/255+.025);
  const T = j => T0+j*TD, J = t => Math.max(0, Math.min(NT-1, Math.round((t-T0)/TD))), spot = (s, t) => { const x = Math.max(0, Math.min(NS-1, s)), a = x|0; return add(add(C[a], V[a], (s-a)*A.L/(NS-1)), N[a], t*hm); };
  const g = new Float32Array(NS*NT).fill(NaN), d = new Float32Array(NS*NT), rows = f => { for (let s = 0; s < NS; s++) for (let j = 0; j < NT; j++) f(s, j, s*NT+j); }; rows((s, j, q) => { const p = spot(s, T(j)); if (Z.has(p)) g[q] = Z.get(l, p); });
  // độ sáng của da quanh mày, tính riêng từng đoạn vì đèn có thể chỉ sáng một bên
  const rim = (a, b) => { const q = []; for (let s = a; s <= b; s++) for (let j = 0; j < NT; j++) if (Math.abs(T(j)) > 1.3 && g[s*NT+j] === g[s*NT+j]) q.push(g[s*NT+j]); return q; }, all = pct(rim(0, NS-1), .6), floor = Math.log((cheekOf(P, fw, i, from) || 0)+.025)-.55; if (all == null) return null;
  const skin = slide(Array.from({ length:NS }, (_, s) => Math.max(pct(rim(Math.max(0, s-7), Math.min(NS-1, s+7)), .68) ?? all, all-.5, floor)), 6); rows((s, j, q) => { d[q] = g[q] === g[q] ? unit((skin[s]-g[q]-.07)/.75) : 0; });
  // tóc mái: phía trên mày cũng tối như tóc, mặt nạ tóc trùm tới, hoặc có sợi chạy từ trán xuống qua mày thì chừa
  const mark = new Float32Array(NS*NT), dx = A.L/(NS-1)/hm, over = []; for (let s = 0; s < NS; s++) { let c = 0, e = 0, h = 0, k = 0; for (let j = J(1.6); j < NT; j++) { e++; if (d[s*NT+j] > .45) c++; } if (hr) for (let j = J(-.9); j <= J(1.2); j++) { h += Z.get(hr, spot(s, T(j)), 4)/255; k++; } over.push(Math.max(c/e, k ? h/k : 0)); }
  for (let s = -12; s < NS+12; s++) { let best = null, dark = 0; for (let z = -6; z <= 6; z++) { const sl = z*.28/dx; let a = 0, an = 0, b = 0, bn = 0, v0 = 0; for (let j = 0; j < NT; j++) { const t = T(j), x = Math.round(s+sl*(t-1.5)); if (x < 0 || x >= NS) continue; const v = d[x*NT+j] > .4 ? 1 : 0; if (t > 1.5) { a += v; an++; v0 += d[x*NT+j]; } else if (t < -1.5) { b += v; bn++; } }
    if (an > 4 && a > an*.85 && v0/an+(b > bn*.6 ? .3 : 0) > dark) { dark = v0/an+(b > bn*.6 ? .3 : 0); best = [sl, bn > 3 && b > bn*.6 ? 0 : J(.2)]; } }
    if (best) for (let j = best[1]; j < NT; j++) { const x = Math.round(s+best[0]*(T(j)-1.5)); for (let q = x-1; q <= x+1; q++) if (q >= 0 && q < NS) mark[q*NT+j] = 1; } }
  const fade = slide(over.map(v => 1-ease((v-.22)/.33)), 3), own = d.map((v, q) => v*(1-mark[q])*fade[q/NT|0]);
  // mày thật có thể lệch khỏi điểm nhận diện: dời trục lên xuống (hai đầu riêng) tới chỗ đậm nhất
  let best = 0, off = [0, 0]; for (let a = -.8; a < .81; a += .2) for (let b = -.8; b < .81; b += .2) { let v = 0; for (let s = 3; s < NS-3; s += 3) { const o = a+(b-a)*s/(NS-1); for (let j = J(o-1); j <= J(o+1); j++) v += own[s*NT+j]*(1-Math.abs(T(j)-o)/1.25); } v *= 1-.07*(a*a+b*b); if (v > best+1e-6) { best = v; off = [a, b]; } }
  const mean = []; for (let s = 5; s < NS-10; s++) { const o = off[0]+(off[1]-off[0])*s/(NS-1); let v = 0; for (let j = J(o-.7); j <= J(o+.7); j++) v = Math.max(v, own[s*NT+j]); if (fade[s] > .5) mean.push(v); }
  const sure = mean.length ? ease((mean.reduce((a, b) => a+b, 0)/mean.length-.18)/.3) : 0, mv = Array.from({ length:NS }, (_, s) => (off[0]+(off[1]-off[0])*s/(NS-1))*sure);
  // mép trên, mép dưới của mày thật ở từng đoạn; mày nhạt thì theo dáng chuẩn của điểm nhận diện
  const edge = dir => slide(mv.map((o, s) => { const base = Math.min(A.h[s]*1.02, browHalf(s/(NS-1))*1.1); let top = 0, e = 0; for (let j = J(o-.5); j <= J(o+.5); j++) top = Math.max(top, own[s*NT+j]); for (let r = 0, miss = 0; r < 2.1 && miss < 3; r += TD) { const v = own[s*NT+J(o+dir*r)]; if (v > top*.42 && v > .1) { e = r; miss = 0; } else miss++; } const q = sure*ease((top-.15)/.25)*fade[s]; return base+(Math.max(base*.55, Math.min(base*1.45, e+TD*.5))-base)*q; }), 3), up = edge(1), lo = edge(-1);
  // trải ra từng điểm của mảnh ảnh
  const S = new Float32Array(n*m), Y = new Float32Array(n*m), dk = new Float32Array(n*m), ok = new Float32Array(n*m);
  for (let y = 0, q = 0; y < m; y++) for (let x = 0; x < n; x++, q++) { const p = Z.spot(x, y); let b = 1e18, j = 0; for (let s = 0; s < NS; s += 3) { const v = (p[0]-C[s][0])**2+(p[1]-C[s][1])**2; if (v < b) { b = v; j = s; } } for (let s = Math.max(0, j-2), e = Math.min(NS-1, j+2); s <= e; s++) { const v = (p[0]-C[s][0])**2+(p[1]-C[s][1])**2; if (v < b) { b = v; j = s; } }
    const r = sub(p, C[j]), a = (r[0]*V[j][0]+r[1]*V[j][1])/(A.L/(NS-1)), t = (r[0]*N[j][0]+r[1]*N[j][1])/hm, e = t-mv[j]; S[q] = (j+a)/(NS-1); Y[q] = e/(e > 0 ? up[j] : lo[j]); if (Math.abs(Y[q]) > 2 || S[q] < -.1 || S[q] > 1.15) continue;
    const jt = J(t); let hid = 0; for (let u = Math.max(0, j-1); u <= Math.min(NS-1, j+1); u++) hid += mark[u*NT+jt]/3; dk[q] = unit((skin[j]-l[q]-.07)/.75); ok[q] = fade[j]*(1-hid)*(hr ? 1-ease((hr[q*4]/255-.3)/.4) : 1)*(gl ? 1-gl[q*4+3]/255 : 1)*(sg ? ease((sg[q*4]/255-.15)/.35) : 1); }
  return { A, Z:{ n, m, box:Z.box, W:Z.W }, S, Y, dk, ok, mv, up, lo, skin:skin.map(v => Math.exp(v)-.025), sure, show:fade.reduce((v, f, s) => v+f*(1-mark[s*NT+J(mv[s])]), 0)/NS, at:(p, a) => Z.has(p) ? Z.get(a, p) : 0 };
}
/* bề dày khi không đo được từ ảnh: thon dần từ đỉnh tới đuôi */
function browHalf(s) { return s < .55 ? .84+.18*Math.sin(Math.PI*Math.min(1, s/.55)*.5) : .12+.9*Math.pow(Math.max(0, 1-(s-.55)/.45), .7); }
/* lớp phấn mềm theo dáng mày rồi từng sợi mảnh theo chiều mọc; da trống tô nhiều, sợi thật chỉ nhuốm màu */
function drawBrow(c, face, i, s, from, w, far) {
  const a = Math.min(1, s.browFill), o = far > .01 && seeOf(face, from, 'brow', i); if (!o) return; const { A, Z, S, Y, dk, ok } = o, { n, m } = Z, q = w/Z.W, tone = rgbOf(BROW_TONE[s.browTone] || BROW_TONE.dark), tl = lumOf(tone), th = Math.max(-1, Math.min(1, s.browW || 0)), W = 1+th*(th > 0 ? .5 : .32);
  const shade = o.skin.map(v => Math.min(1.08, Math.max(.02, v)*.5/tl)), front = x => .16+.84*ease((x+.05)/.42), im = new ImageData(n, m), tmp = mk(n, m);
  for (let j = 0; j < n*m; j++) { const x = S[j]; if (!ok[j] || x < -.08 || x > 1.12) continue; const y = Math.abs(Y[j])/W, r = x < .09 ? Math.hypot(y, (.09-x)/.14) : x > .96 ? y+(x-.96)/.1 : y, e = 1-ease((r-.38)/.84); if (e <= 0) continue;
    const z = shade[Math.max(0, Math.min(NS-1, Math.round(x*(NS-1))))], k = a*far*e*ok[j]*front(x)*(.62-.14*dk[j]); for (let b = 0; b < 3; b++) im.data[j*4+b] = tone[b]*z*(1-.12*dk[j]); im.data[j*4+3] = Math.round(k*255); }
  tmp.getContext('2d').putImageData(im, 0, 0); c.save(); c.imageSmoothingQuality = 'high'; const h = w/Z.W*from.img.height; c.drawImage(tmp, Z.box[0]*w, Z.box[1]*h, Z.box[2]*w, Z.box[3]*h); tmp.width = 0;
  const hm = A.hm*q; if (hm > 2.2) { const cnt = 120, p0 = (x, t) => { const f = Math.max(0, Math.min(NS-1.001, x*(NS-1))), j = f|0, b = o.mv[j]+t*(t > 0 ? o.up[j] : o.lo[j])*W; return add(mid(A.C[j], A.C[j+1], f-j), A.N[j], b*A.hm); };
    for (let j = 0; j < cnt; j++) { const x = .01+.97*(Math.max(0, Math.min(1, (j+rnd(j+300)*5-2)/cnt))), row = (j*.618034)%1, y = -.9+1.45*row+(rnd(j+220)-.5)*.3, J = Math.min(NS-1, Math.round(x*(NS-1))), half = (o.up[J]+o.lo[J])/2*W, v = A.V[J], N = A.N[J];
      // đầu mày mọc hướng lên, giữa ngả ra ngoài, hàng trên và đuôi nằm xuôi theo mày
      const t = (1-x)**1.3*1.25+.16-Math.max(0, y)*x*.75+(rnd(j+90)-.5)*.5, dir = [v[0]*Math.cos(t)+N[0]*Math.sin(t), v[1]*Math.cos(t)+N[1]*Math.sin(t)], L = Math.min(hm*(.7+.95*rnd(j+17))*(.6+.4*half), A.L*q*.16), b = p0(x, y), e = add(b, dir, L/q*.8), k = Math.min(o.at(b, ok), o.at(e, ok)); if (k < .25) continue;
      const al = a*far*k*front(x)*(.8-.42*o.at(mid(b, e), dk))*(.35+.65*rnd(j+5)), z = shade[J]*.8; c.fillStyle = `rgba(${tone.map(r => Math.round(r*z)).join()},${al.toFixed(3)})`; hair(c, [b[0]*q, b[1]*q], dir, [v[0]-N[0]*.35, v[1]-N[1]*.35], L, Math.max(.55, hm*(.09+.08*rnd(j+41)))); } }
  c.restore();
}
/* ---- mống mắt: tìm đúng chỗ, đo sáng tối để chỉ tô phần đang lộ ra ---- */
const irisAt = (P, i) => { const a = i ? 473 : 468; return { c:P[a], rx:dist(P[a+1], P[a+3])/2, ry:dist(P[a+2], P[a+4])/2 }; };
function scanIris(face, i, from) {
  if (!face[477]) return null; const { P, fw } = frame(face, from.img.width, from.img.height), E = EYES[i], up = E.up.map(j => P[j]), low = E.low.map(j => P[j]), ew = dist(up[0], up[8]), I = irisAt(P, i); let { c, rx, ry } = I; if (ry < 2.5 || rx < 1.5) return { on:0 };
  const open = dist(P[E.top], P[E.bot]), Z = cutOf(from, [...up, ...low], ry*.9, 260), A = [...up, ...low.slice(1, 8).reverse()]; if (!Z) return { on:0 }; const { n, m } = Z, M = n*m, D = Z.grab(from.img), l = new Float32Array(M);
  for (let j = 0; j < M; j++) l[j] = (.299*D[j*4]+.587*D[j*4+1]+.114*D[j*4+2])/255;
  const t = mk(n, m), x = t.getContext('2d', { willReadFrequently:true }), o0 = [Z.box[0]*Z.W, Z.box[1]*Z.H], loc = p => [(p[0]-o0[0])*Z.k, (p[1]-o0[1])*Z.k]; closed(x, A.map(loc)); x.fill(); const op = x.getImageData(0, 0, n, m).data; t.width = 0; const inO = p => Z.has(p) ? Z.get(op, p, 4, 3)/255 : 0;
  // điểm nhận diện hay lệch vài điểm ảnh: dò quanh đó chỗ viền trái, viền phải rõ nhất
  const AN = [-.6, -.3, 0, .3, .6], score = (cx, cy, k) => { let v = 0, w = 0; for (const s of [-1, 1]) for (const b of AN) { const q = r => [cx+s*Math.cos(b)*rx*r*k, cy+Math.sin(b)*ry*r*k], e = Math.min(inO(q(1.18)), inO(q(.82))); if (e > .6) { v += Math.max(-.1, Math.min(.35, Z.get(l, q(1.18))-Z.get(l, q(.82))))*e; w += e; } } return w > 2.5 ? v/w : -1; };
  let best = score(c[0], c[1], 1)+.012, at0 = [c[0], c[1], 1]; for (let a = -4; a <= 4; a++) for (let b = -3; b <= 3; b++) for (const k of [.86, .93, 1, 1.07, 1.14]) { const X = c[0]+a*.07*rx, Y = c[1]+b*.07*ry, v = score(X, Y, k)-.0016*(a*a+b*b)-.5*(k-1)**2; if (v > best) { best = v; at0 = [X, Y, k]; } }
  c = [at0[0], at0[1]]; rx *= at0[2]; ry *= at0[2];
  const ring = new Float32Array(M), dark = [], white = [], cast = [0, 0, 0], hide = irisHair(Z, l, from, E, P, c, rx, ry, fw), prof = Array.from({ length:12 }, () => []); let seen = 0, full = 0;
  for (let j = 0; j < M; j++) { const p = Z.spot(j%n, j/n|0), r = ring[j] = Math.hypot((p[0]-c[0])/rx, (p[1]-c[1])/ry), e = op[j*4+3]/255*(1-hide[j]); if (r < 1) { full++; seen += e; if (e > .8) { prof[Math.min(11, r*12|0)].push(l[j]); if (r > .5 && r < .88) dark.push(l[j]); } } else if (r > 1.15 && r < 2.6 && e > .9) white.push(j); }
  const lit = pct(white.map(j => l[j]), .75), mid0 = pct(dark, .4); if (mid0 == null || !full) return { on:0 }; const few = white.length < full*.06, hi = few ? Math.max(mid0*2, .5) : lit;
  for (const j of white) if (l[j] > hi*.85) for (let b = 0; b < 3; b++) cast[b] += D[j*4+b]; const cl = lumOf(cast)*255 || 1, warm = cast.map(v => cast[0] ? Math.max(.8, Math.min(1.2, .5+.5*v/cl)) : 1);
  // mắt nhắm, hé ít, nhìn nghiêng, quá nhỏ, kính râm (không thấy tròng trắng): không tô
  const vis = seen/full, ratio = open/ew, other = EYES[1-i], e2 = dist(P[other.up[0]], P[other.up[8]]), on = ease((vis-.18)/.2)*ease((ratio-.09)/.06)*ease((ry-3)/2.5)*ease((rx/ry-.5)/.22)*ease((ew/Math.max(ew, e2)-.4)/.2)*ease((hi/Math.max(mid0, .02)-1.2)/.35)*ease((hi/(cheekOf(P, fw, i, from) || hi)-.35)/.2); if (on < .02) return { on:0 };
  // con ngươi thật to hay nhỏ: mắt sáng màu thì đo được, mắt đen thì lấy cỡ thường gặp
  const pr = prof.map(a => pct(a, .4)), deep = Math.min(...pr.slice(0, 3).filter(v => v != null), mid0); let pupil = .4; if (mid0-deep > .05) { const k = pr.findIndex((v, j) => j > 1 && v != null && v > deep+(mid0-deep)*.55); if (k > 0) pupil = Math.max(.28, Math.min(.58, k/12)); }
  // mép mềm theo mí, chừa điểm sáng hơn hẳn mống mắt: đốm sáng, tròng trắng, da
  const a0 = mid0+(hi-mid0)*.3, a1 = mid0+(hi-mid0)*.62, k = mk(n, m), im = new ImageData(n, m), raw = new Float32Array(M); for (let j = 0; j < M; j++) raw[j] = ring[j] < 1.15 ? (1-ease((l[j]-a0)/(a1-a0)))*(1-hide[j]) : 0;
  for (let y = 1; y < m-1; y++) for (let z = 1; z < n-1; z++) { const j = y*n+z; if (ring[j] > 1.15) continue; let v = raw[j]*4, e = op[j*4+3]*4; for (const d of [1, -1, n, -n]) { v += raw[j+d]; e += op[(j+d)*4+3]; } im.data[j*4+3] = Math.round(255*Math.min(raw[j]*.5+.5, v/8)*ease((e/8/255-.45)/.55)); }
  k.getContext('2d').putImageData(im, 0, 0); return { on, c, rx, ry, pupil, keep:k, box:Z.box, W:Z.W, H:Z.H, light:Math.max(.3, Math.min(1.08, hi/.74)), warm, base:mid0 };
}
/* sợi tóc vắt ngang mắt cũng tối như mống mắt: nhận ra nhờ nó chạy tiếp lên phần mí phía trên; mặt nạ tóc trùm tới thì cũng chừa */
function irisHair(Z, l, from, E, P, c, rx, ry, fw) {
  const { n, m } = Z, out = new Float32Array(n*m), hr = from.hair && from.hair.width ? Z.grab(from.hair) : null, up = E.up.map(j => P[j]), a = sub(up[8], up[0]), L = len(a) || 1, s = a[0] < 0 ? -1 : 1, u = [a[0]/L*s, a[1]/L*s], v = [-u[1], u[0]], top = x => { let b = 1e9, y = 0; for (let t = 0; t <= 1; t += .05) { const q = sub(at(up, t), c), d = Math.abs(q[0]*u[0]+q[1]*u[1]-x); if (d < b) { b = d; y = q[0]*v[0]+q[1]*v[1]; } } return y; };
  const spot = (x, y) => add(add(c, u, x), v, y), lum = (x, y) => { const p = spot(x, y); return Z.has(p) ? Z.get(l, p) : 1; }, step = rx/9, hit = [], lids = []; for (let x = -1.1; x <= 1.1; x += .2) for (let r = .45; r < .85; r += .1) lids.push(lum(x*rx, top(x*rx)-r*ry)); const skin = Math.max(pct(lids, .7), (cheekOf(P, fw, E === EYES[1] ? 1 : 0, from) || 0)*.4);
  for (let x = -rx*1.5; x <= rx*1.5; x += step) { const y0 = top(x); let low = skin*.62, best = null; for (let z = -5; z <= 5; z++) { let s = 0, k = 0, e = 0; for (let r = .42; r < .86; r += .07) { const v = lum(x-z*.16*r*ry, y0-r*ry); e++; s += v; if (v < skin*.62) k++; } if (k > e*.8 && s/e < low) { low = s/e; best = [x, y0, z*.16]; } } if (best) hit.push(best); }
  if (hit.length || hr) for (let j = 0; j < n*m; j++) { const q = sub(Z.spot(j%n, j/n|0), c), x = q[0]*u[0]+q[1]*u[1], y = q[0]*v[0]+q[1]*v[1]; if (Math.abs(x) > rx*1.2 || Math.abs(y) > ry*1.2) continue; let d = 9; for (const [a, b, z] of hit) d = Math.min(d, Math.abs(x-a-z*(y-b))/step); out[j] = Math.max(1-ease((d-.5)/.8), hr ? ease((hr[j*4]/255-.35)/.4) : 0); }
  return out;
}
/* kính áp tròng: viền ngoài sậm, thân màu có vân tia, vòng trong ấm, hở con ngươi; phần sát mí trên tối hơn như mắt thật */
function drawLens(c, face, i, s, from, w, h, u) {
  const a = Math.min(1, s.lens), o = seeOf(face, from, 'iris', i); if (!o || !o.on) return; const q = w/o.W, rx = o.rx*q, ry = o.ry*q, R = Math.ceil(Math.max(rx, ry)*1.12), C = [o.c[0]*q, o.c[1]*q], X0 = Math.floor(C[0]-R), Y0 = Math.floor(C[1]-R), t = mk(2*R+1, 2*R+1), x = t.getContext('2d');
  const [main, inner, rim] = (LENS_TONE[s.lensTone] || LENS_TONE.chestnut).map(z => rgbOf(z).map((v, b) => Math.min(255, v*o.light*o.warm[b]))), col = (z, k, g = 1) => `rgba(${z.map(v => Math.round(Math.min(255, v*g))).join()},${k})`, p = o.pupil;
  x.translate(C[0]-X0, C[1]-Y0); x.rotate(Math.atan2(u[1], u[0])); x.scale(rx, ry);
  const G = x.createRadialGradient(0, 0, 0, 0, 0, 1.04); for (const [r, z, k] of [[0, inner, 0], [p*.8, inner, 0], [p*1.12, inner, .42], [p*1.12+.13, inner, .62], [.68, main, .68], [.84, main, .62], [.93, rim, .6], [.985, rim, .42], [1.04, rim, 0]]) G.addColorStop(Math.min(1, r/1.04), col(z, k)); x.fillStyle = G; x.beginPath(); x.arc(0, 0, 1.04, 0, 7); x.fill();
  if (ry > 5) { const N = ry > 14 ? 74 : 40; for (let j = 0; j < N; j++) { const b = (j+rnd(j+i*50))/N*Math.PI*2, r0 = p*1.05+.1*rnd(j+7), r1 = .66+.24*rnd(j+19), lite = rnd(j+33) > .45; x.strokeStyle = lite ? col(inner, .26, 1.3) : col(rim, .2); x.lineWidth = .018+.02*rnd(j+3); x.beginPath(); x.moveTo(Math.cos(b)*r0, Math.sin(b)*r0); x.lineTo(Math.cos(b+.05)*r1, Math.sin(b+.05)*r1); x.stroke(); } }
  // bóng của mí trên, phần dưới được hắt sáng
  x.globalCompositeOperation = 'source-atop'; const Y = x.createLinearGradient(0, -1, 0, 1); Y.addColorStop(0, 'rgba(10,6,5,.5)'); Y.addColorStop(.42, 'rgba(10,6,5,.1)'); Y.addColorStop(.6, 'rgba(255,255,255,0)'); Y.addColorStop(1, 'rgba(255,250,240,.1)'); x.fillStyle = Y; x.fillRect(-1.2, -1.2, 2.4, 2.4);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-in'; x.imageSmoothingQuality = 'high'; x.drawImage(o.keep, o.box[0]*w-X0, o.box[1]*h-Y0, o.box[2]*w, o.box[3]*h);
  c.save(); c.globalAlpha = o.on*a; c.drawImage(t, X0, Y0); c.restore(); t.width = 0;
}
/* ---------- phấn mắt, bọng mắt cười ----------
   SHADOW_TONE: [màu tán, màu sát mi, độ nhũ đi kèm]. Màu tính theo da nền sáng SKIN1 rồi nhân vào da thật, da ngăm thì pha thêm chút màu đặc cho thấy được */
const SHADOW_TONE = { milk:['#c0937a','#855741',0], peach:['#e39a74','#aa5f41',0], rose:['#d28d8b','#93504f',0], red:['#bd7260','#742f27',0], smoke:['#a08575','#503b32',0], mauve:['#ae8798','#644552',0], gold:['#e3a968','#985f36',.5], pink:['#e7a9ab','#a9626b',.5] }, SKIN1 = [236, 196, 168];
/* toạ độ quanh mắt: t từ khoé trong (0) ra khoé ngoài (1), y lên trán. Bảng ghi sẵn theo t: bờ mi trên, bờ mi dưới, độ cao được tán phấn */
const LN = 90, LT = j => -.25+j*.02, LJ = t => Math.max(0, Math.min(LN-1, (t+.25)/.02));
function lidAxis(P, u, v, i) {
  const E = EYES[i], O = P[E.up[8]], a = sub(P[E.up[0]], O), ew = len(a) || 1, X = [a[0]/ew, a[1]/ew], s = X[1]*v[0]-X[0]*v[1] > 0 ? 1 : -1, Y = [-X[1]*s, X[0]*s], em = Math.max(ew, dist(P[EYES[1-i].up[0]], P[EYES[1-i].up[8]]));
  const line = (I, ext) => { const q = Array.from({ length:41 }, (_, j) => { const d = sub(at(I.map(k => P[k]), j/40), O); return [(d[0]*X[0]+d[1]*X[1])/ew, d[0]*Y[0]+d[1]*Y[1]]; }).sort((a, b) => a[0]-b[0]); return Array.from({ length:LN }, (_, j) => { const t = LT(j); if (t <= q[0][0]) return q[0][1]; if (t >= q[40][0]) return q[40][1]+(t-q[40][0])*ew*ext; const k = q.findIndex(p => p[0] >= t), b = q[k-1], c = q[k]; return b[1]+(c[1]-b[1])*((t-b[0])/((c[0]-b[0]) || 1)); }); };
  const top = line(E.up, .3), low = line(E.low, .3), ring = line(E.ring, 0), brow = line(BROWS[i].slice(5), 0), H = slide(top.map((y, j) => { const t = LT(j); return Math.max(em*.05, Math.min(Math.max((ring[j]-y)*1.9, em*(.13+.13*ease((t+.05)/.5))), (brow[j]-y)*.74)); }), 4);
  return { O, X, Y, ew, em, top, low, H, shut:1-ease((dist(P[E.top], P[E.bot])/em-.05)/.13) };
}
function scanLid(face, i, from) {
  const { P, u, v, fw } = frame(face, from.img.width, from.img.height), A = lidAxis(P, u, v, i), { O, X, Y, ew, em, top, low, H } = A, spot = (t, y) => add(add(O, X, t*ew), Y, y), far = ease((ew/em-.42)/.3); if (em < 9 || !far) return { on:0 };
  const Z = cutOf(from, [0, 15, 30, 45, 62, 76].flatMap(j => [spot(LT(j), top[j]+H[j]*1.1), spot(LT(j), low[j]-em*.24)]), 3, 240); if (!Z || em*Z.k < 8) return { on:0 };
  const { n, m } = Z, N = n*m, D = Z.grab(from.img), mask = c => c && c.width ? Z.grab(c) : null, hr = mask(from.hair), sg = mask(from.seg), K = glassesOf(face), gl = K && K.mask ? Z.grab(K.mask, K.box.map((v, j) => v*(j & 1 ? Z.H : Z.W))) : null;
  const t0 = mk(n, m), x0 = t0.getContext('2d', { willReadFrequently:true }), loc = p => [(p[0]-Z.box[0]*Z.W)*Z.k, (p[1]-Z.box[1]*Z.H)*Z.k]; closed(x0, [...EYES[i].up.map(j => P[j]), ...EYES[i].low.slice(1, 8).reverse().map(j => P[j])].map(loc)); x0.fill(); const op = x0.getImageData(0, 0, n, m).data; t0.width = 0;
  const l = new Float32Array(N), T = new Float32Array(N), up = new Float32Array(N), dn = new Float32Array(N), L = [], tab = (a, t) => { const x = LJ(t), j = Math.min(LN-2, x|0); return a[j]+(a[j+1]-a[j])*(x-j); };
  for (let j = 0; j < N; j++) { const p = sub(Z.spot(j%n, j/n|0), O), t = T[j] = (p[0]*X[0]+p[1]*X[1])/ew, y = p[0]*Y[0]+p[1]*Y[1]; l[j] = (.299*D[j*4]+.587*D[j*4+1]+.114*D[j*4+2])/255; up[j] = (y-tab(top, t))/tab(H, t); dn[j] = (tab(low, t)-y)/em; if (t > 0 && t < 1 && !op[j*4+3] && (up[j] > .25 && up[j] < 1 || dn[j] > .05 && dn[j] < .2)) L.push(j); }
  // da làm mốc: vùng mí, đối chiếu với má để kính râm hay tóc che kín không bị coi là da
  const ref = Math.max(pct(L.map(j => l[j]), .6) || 0, (cheekOf(P, fw, i, from) || 0)*.5) || .5, vivid = j => { const a = Math.max(D[j*4], D[j*4+1], D[j*4+2]); return a ? 1-Math.min(D[j*4], D[j*4+1], D[j*4+2])/a : 0; }, vr = pct(L.filter(j => l[j] > ref*.8).map(vivid), .5) || .3;
  // chừa nhãn cầu, lông mi, lông mày, sợi tóc, gọng kính (mặt nạ kính phủ rộng hơn gọng nên chỉ chừa chỗ khác màu da); lòng trắng lộ ra ngoài điểm nhận diện nhận ra nhờ sáng mà nhạt màu
  const raw = new Float32Array(N), ok = new Float32Array(N); for (let j = 0; j < N; j++) { let k = (1-op[j*4+3]/255)*ease((l[j]/ref-.4)/.24); if (!k) continue; if (Math.min(Math.abs(up[j])*.2, Math.abs(dn[j])) < .05 && l[j] > ref*.8) k *= ease((vivid(j)/vr-.3)/.3); if (hr) k *= 1-ease((hr[j*4]/255-.3)/.35); if (gl && gl[j*4+3]) { const e = l[j]/ref; k *= 1-gl[j*4+3]/255*Math.max(ease((.9-e)/.16), ease((e-1.18)/.2), ease((Math.abs(vivid(j)/vr-1)-.35)/.3)); } if (sg) k *= ease((sg[j*4]/255-.4)/.4); raw[j] = k; }
  for (let y = 0, j = 0; y < m; y++) for (let x = 0; x < n; x++, j++) ok[j] = y && x && y < m-1 && x < n-1 ? Math.min(raw[j]*1.15, (raw[j]*4+raw[j-1]+raw[j+1]+raw[j-n]+raw[j+n])/8) : raw[j];
  // màu da tại chỗ: làm mờ nhưng chỉ lấy từ chỗ là da
  const B = [0, 1, 2, 3].map(b => { const a = new Float32Array(N); for (let j = 0; j < N; j++) a[j] = raw[j]*(b < 3 ? D[j*4+b] : 1); return boxed(a, n, m, Math.max(1, Math.round(em*.07*Z.k))); }), all = [0, 1, 2].map(b => { let v = 0, w = 1e-6; for (const j of L) { v += D[j*4+b]*raw[j]; w += raw[j]; } return v/w; }), base = new Float32Array(N*3); for (let j = 0; j < N; j++) for (let b = 0; b < 3; b++) base[j*3+b] = (B[b][j]+all[b]*.02)/(B[3][j]+.02);
  return { A, Z:{ n, m, box:Z.box, W:Z.W }, T, up, dn, ok, base, spot, on:far*ease((L.length ? L.reduce((s, j) => s+raw[j], 0)/L.length : 0)/.3), tab, at:p => Z.has(p) ? Z.get(ok, p) : 0 };
}
/* làm mờ hộp hai lượt */
function boxed(a, n, m, r) { let b = new Float32Array(a.length); const run = (s, d, len, cnt, st, sl) => { for (let y = 0; y < cnt; y++) { let v = 0; const o = y*sl; for (let x = -r; x < len; x++) { if (x+r < len) v += s[o+(x+r)*st]; if (x-r-1 >= 0) v -= s[o+(x-r-1)*st]; if (x >= 0) d[o+x*st] = v/(2*r+1); } } }; for (let k = 0; k < 2; k++) { run(a, b, n, m, 1, n); run(b, a, m, n, n, 1); } return a; }
/* tính màu muốn có rồi phủ bằng lớp mỏng nhất đủ ra màu đó, nhờ vậy lỗ chân lông, nếp mí bên dưới còn nguyên */
function drawLid(c, face, i, s, from, w) {
  const o = seeOf(face, from, 'lid', i); if (!o || !o.on) return; const a = Math.max(0, Math.min(1, s.shade || 0)), pad = Math.max(0, Math.min(1, s.aegyo || 0)), g = a ? Math.max(0, Math.min(1, s.glit || 0)) : 0, { A, Z, T, up, dn, ok, base } = o, { n, m } = Z, im = new ImageData(n, m), tone = SHADOW_TONE[s.shadeTone] || SHADOW_TONE.milk, C1 = rgbOf(tone[0]), C2 = rgbOf(tone[1]), l1 = lumOf(SKIN1), ga = g*Math.sqrt(a), x = [0, 0, 0], shine = C1.map(v => v+(255-v)*.42);
  for (let j = 0; j < n*m; j++) { if (ok[j] < .004) continue; const t = T[j], U = up[j], d = dn[j], sk = [base[j*3], base[j*3+1], base[j*3+2]], ls = lumOf(sk), end = ease((t+.1)/.3)*(1-ease((t-.95)/.3)); let k1 = 0, k2 = 0, q = 0, hi = 0, lo = 0; // mắt nhắm: bờ mi võng xuống nên hai khoé nhạt sớm hơn cho khỏi thành vòng cung
    const curb = 1-A.shut*.75*(1-ease((t+.02)/.34)*(1-ease((t-.7)/.34)))*ease((U+.1)/.5);
    if (a) { if (U > -.02 && d < 0 || t > .5 && d < 0) { k1 = curb*end*(1-ease((U-.02)/.98)); k2 = curb*end*(1-ease(U/.5))*(.35+.55*ease((t-.3)/.6)-.35*ease((t-.92)/.16)); q = end*Math.exp(-(((t-.5)/.27)**2)-((U-.34)/.3)**2); } else { const e = end*(1-ease(d/.085)), wing = ease((t-.9)/.14); k1 = e*(.62*ease((t-.4)/.45)*(1-wing)+wing); k2 = k1*.55; } }
    if (pad && d > 0) { const f = ease((t-.04)/.3)*(1-ease((t-.68)/.3)), h = .05+.045*f; hi = f*ease((d-.004)/.03)*(1-ease((d-h*.72)/(h*.62))); lo = f*Math.exp(-(((d-h*1.36)/.027)**2)); }
    if (k1+k2+hi+lo < .004) continue; const dusk = Math.max(0, 1-ls/l1), f = Math.pow(Math.max(.05, ls/l1), .55); let al = 0;
    for (let b = 0; b < 3; b++) { let z = sk[b]; if (k1) { const r = z*C1[b]/SKIN1[b]; z += (r+(C1[b]*f*(b === 1 ? 1-dusk*.07 : 1)-r)*Math.min(1, dusk*1.1)-z)*Math.min(1, k1*a*.95); z *= 1+(C2[b]/C1[b]-1)*k2*a*.72; if (ga) z += (shine[b]*Math.pow(f, .75)*(b === 1 ? 1-dusk*.06 : 1)-z)*q*ga*.42; }
      if (pad) { z += (([255, 236, 222][b]*Math.pow(f, .5)*(1-dusk*.6)+sk[b]*1.28*(1+dusk*.6))/2-z)*hi*pad*.5; z *= 1-[.11, .17, .19][b]*lo*pad; } x[b] = z = Math.max(0, Math.min(255, z)); al = Math.max(al, z < sk[b] ? 1-z/sk[b] : (z-sk[b])/Math.max(1, 255-sk[b])); }
    if (al < .002) continue; for (let b = 0; b < 3; b++) im.data[j*4+b] = Math.round((x[b]-sk[b]*(1-al))/al); im.data[j*4+3] = Math.round(255*al*ok[j]*o.on); }
  const tmp = mk(n, m), q = w/Z.W, h = q*from.img.height; tmp.getContext('2d').putImageData(im, 0, 0); c.save(); c.imageSmoothingQuality = 'high'; c.drawImage(tmp, Z.box[0]*w, Z.box[1]*h, Z.box[2]*w, Z.box[3]*h); tmp.width = 0;
  // hạt nhũ li ti, chỉ rải giữa bầu mí
  if (ga > .01) for (let j = 0; j < 70; j++) { const t = .1+.84*rnd(j+i*90+11), r = .04+.8*rnd(j+i*90+201), p = o.spot(t, o.tab(A.top, t)+r*o.tab(A.H, t)), k = o.at(p)*o.on*ga*(.2+.8*rnd(j+401)**2)*Math.exp(-(((t-.5)/.4)**2)-((r-.3)/.42)**2), R = Math.max(.45, A.em*q*(.0035+.0045*rnd(j+301))); if (k < .04) continue; c.fillStyle = `rgba(${shine.map(v => Math.round(v+(255-v)*.6)).join()},${(k*.85).toFixed(3)})`; c.beginPath(); c.arc(p[0]*q, p[1]*q, R, 0, 7); c.fill(); }
  c.restore();
}
/* má hồng bên khuất chạm mép người thì cắt theo mặt nạ người; null: cả vùng nằm trong người, khỏi cắt */
function bodyCut(from, p, r, w, hull) {
  if (!from || !from.seg || !from.seg.width || !from.img) return null; const k = from.img.width/w, c = [p[0]*k, p[1]*k], R = r*k, Z = cutOf(from, [[c[0]-R, c[1]-R], [c[0]+R, c[1]+R]], 0, 128); if (!Z) return null;
  const { n, m } = Z, D = Z.grab(from.seg), im = new ImageData(n, m), t = mk(n, m), x = t.getContext('2d', { willReadFrequently:true }); let out = 0;
  // chỉ xét chỗ thật sự có má hồng: trong khuôn mặt, trong vòng má
  poly(x, hull.map(q => [(q[0]*k-Z.box[0]*Z.W)*Z.k, (q[1]*k-Z.box[1]*Z.H)*Z.k])); x.fill(); const F = x.getImageData(0, 0, n, m).data; for (let j = 0; j < n*m; j++) { const v = ease((D[j*4]/255-.45)/.45); im.data[j*4+3] = Math.round(v*255); const q = Z.spot(j%n, j/n|0); if (v < .97 && F[j*4+3] > 200 && dist(q, c) < R*.76) out++; } if (out < n*m*.002) { t.width = 0; return null; }
  x.putImageData(im, 0, 0); return { t, box:[Z.box[0]*w, Z.box[1]*Z.H/k, Z.box[2]*w, Z.box[3]*Z.H/k] };
}
/* phần kẻ mày, kính áp tròng, phấn mắt thấy được tới đâu (0 đến 1), để app ghi chú */
const eyeSeen = (face, from, kind) => Math.max(...[0, 1].map(i => { const o = seeOf(face, from, kind, i); return o ? kind === 'brow' ? o.show : o.on : 0; }));
/* from: { img, seg, hair, tag, base } để dựng lại sáng tối dưới cằm; ảnh xem trước và bản lưu dùng chung một nguồn nên giống nhau */
function buildMakeup(faces, states, w, h, from) {
  // chỉ vẽ và nạp phần quanh các khuôn mặt, nhẹ hơn nhiều so với cả ảnh
  let X0 = w, Y0 = h, X1 = 0, Y1 = 0; for (const f of faces) { const { P, fw } = frame(f, w, h), m = fw*.35; for (const p of P) { X0 = Math.min(X0, p[0]-m); Y0 = Math.min(Y0, p[1]-m); X1 = Math.max(X1, p[0]+m); Y1 = Math.max(Y1, p[1]+m); } }
  X0 = Math.max(0, Math.floor(X0)); Y0 = Math.max(0, Math.floor(Y0)); X1 = Math.min(w, Math.ceil(X1)); Y1 = Math.min(h, Math.ceil(Y1)); if (X1 <= X0 || Y1 <= Y0) { X0 = Y0 = 0; X1 = Y1 = 1; }
  const tint = mk(X1-X0, Y1-Y0), mu = mk(X1-X0, Y1-Y0), T = tint.getContext('2d'), M = mu.getContext('2d'); tint.at = mu.at = [X0, Y0, Math.round(w), Math.round(h)]; T.translate(-X0, -Y0); M.translate(-X0, -Y0);
  for (const c of [T, M]) c.lineCap = c.lineJoin = 'round';
  faces.forEach((f, i) => {
    const s = states[i], { P, u, v, fw } = frame(f, w, h), mw = Math.max(dist(P[61], P[291]), fw*.25), px = Math.max(1, Math.max(w, h)/1600);
    if (s.lipTint) { const hex = s.lipColor || '#c2445a', n = parseInt(hex.slice(1), 16);
      soft(T, `rgba(${n>>16},${n>>8&255},${n&255},${s.lipTint*.88})`, fw*.006, c => { lipPath(c, P); c.fill('evenodd'); }); }
    if (s.blush) { const hex = s.blushColor || '#ee7f86', n = parseInt(hex.slice(1), 16), H = hull(P);
      // mặt quay nghiêng: má bên khuất hẹp lại và nhạt bớt, không lem ra nền
      const side = j => Math.abs((P[j][0]-P[4][0])*u[0]+(P[j][1]-P[4][1])*u[1]), far = Math.max(side(50), side(280)) || 1;
      for (const j of [50, 280]) { const p = P[j], r = fw*.17, z = Math.min(1, side(j)/far/.85), on = ease((z-.45)/.4); if (!on) continue; const cut = z < 1 && bodyCut(from, p, r*1.25, w, H), q0 = [Math.floor(p[0]-r*1.25), Math.floor(p[1]-r*1.25)]; let M1 = M; if (cut) { M1 = mk(Math.ceil(r*2.5)+1, Math.ceil(r*2.5)+1).getContext('2d'); M1.translate(-q0[0], -q0[1]); }
        { const M = M1; M.save(); poly(M, H); M.clip(); M.translate(p[0], p[1]); M.transform(u[0], u[1], v[0], v[1], 0, 0); M.rotate(j === 50 ? .35 : -.35); M.scale(1.2*z, .8);
        const G = M.createRadialGradient(0, 0, 0, 0, 0, r), q = a => `rgba(${n>>16},${n>>8&255},${n&255},${a*s.blush*.5*on})`; G.addColorStop(0, q(1)); G.addColorStop(.45, q(.62)); G.addColorStop(.8, q(.12)); G.addColorStop(1, q(0));
        M.fillStyle = G; M.fillRect(-r, -r, 2*r, 2*r); M.restore(); }
        if (cut) { M1.globalCompositeOperation = 'destination-in'; M1.imageSmoothingQuality = 'high'; M1.drawImage(cut.t, ...cut.box); M.drawImage(M1.canvas, ...q0); M1.canvas.width = cut.t.width = 0; } } }
    // mặt quay nghiêng: mày bên khuất nhạt dần rồi thôi
    if (s.browFill > 0) { const L = [0, 1].map(j => dist(P[BROWS[j][0]], P[BROWS[j][4]])), H = hull(P); M.save(); poly(M, H); M.clip(); for (const j of [0, 1]) drawBrow(M, f, j, s, from, w, ease((L[j]/Math.max(...L)-.3)/.3)); M.restore(); }
    if (s.shade > 0 || s.aegyo > 0) for (const j of [0, 1]) drawLid(M, f, j, s, from, w);
    // độ căng bóng môi: môi lật cũng cần điểm sáng để trông đầy
    const gl = Math.min(1, (s.lipGloss || 0) + Math.max(0, s.lipRoll || 0)*.35);
    if (gl) { const lo = mid(P[14], P[17], .5), hi = mid(P[13], P[0], .55), th = dist(P[14], P[17]);
      soft(M, `rgba(255,246,244,${.62*gl})`, th*.13, c => { c.beginPath(); c.ellipse(lo[0], lo[1], mw*.13, th*.1, Math.atan2(u[1], u[0]), 0, 7); c.fill(); });
      for (const d of [-1, 1]) { const p = add(hi, u, d*mw*.085); soft(M, `rgba(255,246,244,${.42*gl})`, th*.09, c => { c.beginPath(); c.ellipse(p[0], p[1], mw*.045, th*.055, Math.atan2(u[1], u[0])-d*.25, 0, 7); c.fill(); }); } }
    if (s.lens > 0) for (const j of [0, 1]) drawLens(M, f, j, s, from, w, h, u);
    // mặt quay nghiêng: không vẽ lên mắt bị khuất
    const e0 = dist(P[33], P[133]), e1 = dist(P[263], P[362]), em = Math.max(e0, e1)*.33;
    if (e0 > em) drawEye(M, P, u, v, EYES[0], -1, s, px); if (e1 > em) drawEye(M, P, u, v, EYES[1], 1, s, px);
  });
  const neck = buildNeck(faces, states, w, h, from); return [tint, mu, neck, ...(neck.fill ? [neck.fill] : [])];
}
/* mặt này có nọng cằm không, 0 tới 1: đo da dưới cằm theo từng khoảng cách tới viền hàm. Cổ thường thì tối ngay sát hàm rồi sáng dần;
   có nọng thì còn một mảng sáng bằng da mặt nằm dưới viền, hết mảng đó mới tối. Cộng thêm phần viền nọng nhô ra hai bên */
function doubleChin(face, faces, w, h, { img, seg, hair }) {
  const { P, v, u, fw } = frame(face, w, h); if (Math.abs(turnOf(face, w, h)) > .6) return 0; const W = img.width, H = img.height, kx = W/w, ky = H/h;
  const C = P[152], x0 = Math.max(0, Math.floor((C[0]-fw*.55)*kx)), y0 = Math.max(0, Math.floor((C[1]-fw*.55)*ky)), n = Math.min(W, Math.ceil((C[0]+fw*.55)*kx))-x0, m = Math.min(H, Math.ceil((C[1]+fw*.55)*ky))-y0; if (n < 24 || m < 24) return 0;
  const grab = c => { const t = mk(n, m), x = t.getContext('2d', { willReadFrequently:true }); x.drawImage(c, x0*c.width/W, y0*c.height/H, n*c.width/W, m*c.height/H, 0, 0, n, m); const d = x.getImageData(0, 0, n, m).data; t.width = 0; return d; }, I = grab(img), S = seg && grab(seg), T = hair && grab(hair);
  const N = 40, d0 = -.12, dd = .0115, rows = Array.from({ length:N }, () => []), L = (px, py) => { const a = Math.round(px*kx)-x0, b = Math.round(py*ky)-y0; if (a < 0 || b < 0 || a >= n || b >= m) return null; const i = (b*n+a)*4; if (S && S[i] < 150 || T && T[i] > 70) return null; return Math.log((.299*I[i]+.587*I[i+1]+.114*I[i+2]+6)/261); };
  // tia xuôi theo cổ từ giữa cằm ra hai bên; mỗi tia trừ độ sáng của chính nó trên viền hàm để đèn lệch một bên không tính
  const J = JAW.slice(3, 10).map(i => P[i]); let ok = 0; for (let j = 0; j < J.length-1; j++) for (const t of [0, .5]) { const p = mid(J[j], J[j+1], t), c = mid(C, mid(P[234], P[454]), .5), e = sub(p, c), l = len(e) || 1, q = [e[0]/l*.45+v[0]*.55, e[1]/l*.45+v[1]*.55], z = len(q), V = []; for (let k = 0; k < N; k++) { const f = (d0+k*dd)*fw; V.push(L(p[0]+q[0]/z*f, p[1]+q[1]/z*f)); }
    const top = V.slice(0, 8).filter(x => x != null).sort((a, b) => a-b); if (top.length < 5) continue; ok++; const r = top[top.length>>1]; V.forEach((x, k) => { if (x != null) rows[k].push(x-r); }); }
  let fold = 0; if (ok >= 6) { const R = rows.map(r => r.length >= ok*.5 ? r.sort((a, b) => a-b)[r.length>>1] : null), M = R.map((_, k) => { let a = 0, c = 0; for (let j = Math.max(0, k-1); j <= Math.min(N-1, k+1); j++) if (R[j] != null) { a += R[j]; c++; } return c ? a/c : null; }), i0 = Math.round((.012-d0)/dd);
    // đỉnh sáng của mảng nọng, rồi nếp tối ngay dưới nó; qua nếp mà sáng lại thì càng chắc. Nếp phải cách viền hàm một đoạn, sát quá chỉ là bóng cằm bình thường
    let top = -9; for (let k = i0; k < N; k++) { if (M[k] == null) continue; if (M[k] > top) { top = M[k]; continue; } if (top < -.14) continue; let low = M[k], back = -9; for (let j = k; j < Math.min(N, k+12); j++) if (M[j] != null) { low = Math.min(low, M[j]); } for (let j = k+4; j < N; j++) if (M[j] != null) back = Math.max(back, M[j]);
      if (top-M[k] < .5*(top-low)) continue; const d = d0+k*dd; fold = Math.max(fold, ease((top-low-.085)/.1)*ease((d-.055)/.05)*(.55+.45*ease((back-low-.05)/.1))); } }
  let side = 0; if (seg) { const B = chinBasis(face, faces, w, h, ...gridOf(faces, w, h), seg, hair); side = B ? ease((B.big-.045)/.04) : 0; }
  return Math.min(1, Math.max(.75*fold, .55*side)+.45*Math.min(fold, side));
}
window.Shape = { BOX:true, doubleChin, seeNose, glassesOf, EK:EK.filter(k => k !== 'chinSharp'), edgeField, distField, distSoon, facing, faceOps, headOps, bodyOps, stretch, buildMasks, buildMakeup, BROW_TONE, LENS_TONE, SHADOW_TONE, eyeSeen, neckFill, prime, wallFill, wallStop:() => { wallStop(); crewStop(); }, get doneN() { return doneN; }, get wallHere() { return wallHere; }, buildContour, CONTOUR, CT_KEYS, frame, dist, mid, mk, LIP_OUT, LIP_IN, OVAL };
})();
