/* Xoá vật thể: lấp vùng đã quét bằng các mảng giống nhất ở quanh đó (PatchMatch nhiều tầng).
   Chạy hoàn toàn trên máy, không tạo chi tiết mới mà chỉ chép từ chính bức ảnh. */
(function () {
'use strict';
const R = 3, WORK = 520, CELLS = 45000, SLICE = 24;
let seed = 1; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0)/4294967296; };
/* nhường máy cho giao diện sau mỗi SLICE mili giây tính toán */
let last = 0; const due = () => performance.now()-last > SLICE, ch = new MessageChannel(), wait = [], rest = () => new Promise(r => { wait.push(r); ch.port2.postMessage(0); });
ch.port1.onmessage = () => { last = performance.now(); const r = wait.shift(); r && r(); }; // không dùng setTimeout: trang bị ẩn thì trình duyệt hãm lại còn mỗi giây một lần

/* một tầng: ảnh RGB dạng số thực, lỗ thủng (hole), điểm cấm lấy mẫu (ban) */
function half(L) {
  const w = Math.max(1, L.w >> 1), h = Math.max(1, L.h >> 1), rgb = new Float32Array(w*h*3), hole = new Uint8Array(w*h), ban = new Uint8Array(w*h), cls = L.cls && new Float32Array(w*h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0, a = 0, b = 0, c = 0, H = 0, B = 0; const o = y*w+x;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const q = Math.min(L.h-1, y*2+j)*L.w+Math.min(L.w-1, x*2+i); if (L.hole[q]) { H++; continue; } if (L.ban[q]) B++; a += L.rgb[q*3]; b += L.rgb[q*3+1]; c += L.rgb[q*3+2]; n++; }
    if (n) { rgb[o*3] = a/n; rgb[o*3+1] = b/n; rgb[o*3+2] = c/n; } if (cls) cls[o] = L.cls[Math.min(L.h-1, y*2)*L.w+Math.min(L.w-1, x*2)]; hole[o] = H > 0 ? 1 : 0; ban[o] = B > 0 ? 1 : 0; }
  return { w, h, rgb, hole, ban, cls, level:L.level };
}
/* lan màu từ viền vào trong để có bản lấp đầu tiên */
function flood(L) {
  const { w, h, rgb, hole } = L, known = new Uint8Array(w*h), wait = new Uint8Array(w*h); let todo = [];
  const near = (i, f) => { const x = i%w, y = i/w|0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x+u, Y = y+v; if (X >= 0 && Y >= 0 && X < w && Y < h) f(Y*w+X); } };
  for (let i = 0; i < w*h; i++) known[i] = hole[i] ? 0 : 1;
  for (let i = 0; i < w*h; i++) if (hole[i]) { let e = 0; near(i, q => { e |= known[q]; }); if (e) { todo.push(i); wait[i] = 1; } }
  while (todo.length) { const next = [];
    for (const i of todo) { let n = 0, a = 0, b = 0, c = 0; near(i, q => { if (known[q]) { a += rgb[q*3]; b += rgb[q*3+1]; c += rgb[q*3+2]; n++; } }); rgb[i*3] = a/n; rgb[i*3+1] = b/n; rgb[i*3+2] = c/n; }
    for (const i of todo) known[i] = 1;
    for (const i of todo) near(i, q => { if (!known[q] && !wait[q]) { wait[q] = 1; next.push(q); } });
    todo = next; }
}
/* bản lấp đầu tiên theo từng hàng ngang: nối màu bên trái với bên phải, nên chân trời và mép đường đi thẳng qua chỗ trống */
function sweep(L) {
  flood(L); const { w, h, rgb, hole, ban } = L, out = rgb.slice(), ok = i => !hole[i] && !ban[i];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!hole[y*w+x]) continue; let l = x, r = x; while (l >= 0 && !ok(y*w+l)) l--; while (r < w && !ok(y*w+r)) r++; if (l < 0 && r >= w) continue; const t = l < 0 ? 1 : r >= w ? 0 : (x-l)/(r-l); for (let j = 0; j < 3; j++) out[(y*w+x)*3+j] = (l < 0 ? 0 : rgb[(y*w+l)*3+j]*(1-t))+(r >= w ? 0 : rgb[(y*w+r)*3+j]*t); }
  L.rgb.set(out);
}
/* màu đoán cho từng điểm trong lỗ theo hàng ngang: trung bình dọc hàng ở hai bên lỗ. Hai bên giống nhau thì tin nhiều (trời, biển, bãi cát, mặt đường), khác nhau thì bỏ qua */
function rows(L) {
  const { w, h, rgb, hole, ban } = L, B = new Float32Array(w*h*3), G = new Float32Array(w*h*3), C = new Float32Array(w*h), r = Math.max(2, Math.round(w*.03)), m = Math.max(3, r*2);
  for (let y = 0; y < h; y++) { const o = y*w; for (let x = 0; x < w; x++) { let a = 0, b = 0, c = 0, n = 0; for (let u = -r; u <= r; u++) { const q = o+x+u; if (x+u < 0 || x+u >= w || hole[q]) continue; a += rgb[q*3]; b += rgb[q*3+1]; c += rgb[q*3+2]; n++; } if (n) { B[(o+x)*3] = a/n; B[(o+x)*3+1] = b/n; B[(o+x)*3+2] = c/n; } }
    const side = (x, st) => { let a = 0, b = 0, c = 0, n = 0; for (let k = 0; n < m && k < w; k++, x += st) { if (x < 0 || x >= w) break; const q = o+x; if (hole[q] || ban[q]) continue; a += rgb[q*3]; b += rgb[q*3+1]; c += rgb[q*3+2]; n++; } return n > 1 ? [a/n, b/n, c/n] : null; };
    for (let x = 0; x < w; x++) if (hole[o+x]) { let e = x; while (e < w && hole[o+e]) e++; const l = side(x-1, -1), q = side(e, 1); if (l && q) { const d = (l[0]-q[0])**2+(l[1]-q[1])**2+(l[2]-q[2])**2, k = Math.exp(-d/.006); for (let i = x; i < e; i++) { const t = (i-x+.5)/(e-x); C[o+i] = k; for (let j = 0; j < 3; j++) G[(o+i)*3+j] = l[j]*(1-t)+q[j]*t; } } x = e; } }
  return { B, G, C };
}
/* danh sách điểm cần tìm mảng (lỗ + viền rộng R) và điểm được phép làm nguồn */
function prep(L) {
  const { w, h, hole, ban } = L, sum = new Int32Array((w+1)*(h+1)), sb = new Int32Array((w+1)*(h+1));
  for (let y = 0; y < h; y++) { let a = 0, b = 0; for (let x = 0; x < w; x++) { a += hole[y*w+x]; b += hole[y*w+x] | ban[y*w+x]; sum[(y+1)*(w+1)+x+1] = sum[y*(w+1)+x+1]+a; sb[(y+1)*(w+1)+x+1] = sb[y*(w+1)+x+1]+b; } }
  const box = (S, x, y) => { const x0 = Math.max(0, x-R), y0 = Math.max(0, y-R), x1 = Math.min(w, x+R+1), y1 = Math.min(h, y+R+1); return S[y1*(w+1)+x1]-S[y0*(w+1)+x1]-S[y1*(w+1)+x0]+S[y0*(w+1)+x0]; };
  const T = [], ok = new Uint8Array(w*h), src = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y*w+x; if (box(sum, x, y)) T.push(i); if (x >= R && y >= R && x < w-R && y < h-R && !box(sb, x, y)) { ok[i] = 1; src.push(i); } }
  return { T: Int32Array.from(T), ok, src: Int32Array.from(src) };
}
/* sharp: tầng cuối, trả thêm nguồn của từng điểm và màu dựng lại ở viền */
async function solve(L, up, iters, sharp) {
  const { w, h, rgb, hole, cls } = L, { T, ok, src } = prep(L); if (!src.length) return null; if (due()) await rest();
  const nn = new Int32Array(w*h).fill(-1), cost = new Float32Array(w*h).fill(1e9), wt = new Float32Array(w*h), diag = 1/Math.hypot(w, h)**2, lv = L.level ? 1/h*10 : 0, rw = L.level ? rows(L) : null, inn = T.filter(t => hole[t]);
  const dist = (t, s, lim) => { const tx = t%w, ty = t/w|0, sx = s%w, sy = s/w|0; let d = 0, n = 0;
    for (let v = -R; v <= R; v++) { const Y = ty+v; if (Y < 0 || Y >= h) continue;
      for (let u = -R; u <= R; u++) { const X = tx+u; if (X < 0 || X >= w) continue; const a = (Y*w+X)*3, b = ((sy+v)*w+sx+u)*3, r = rgb[a]-rgb[b], g = rgb[a+1]-rgb[b+1], q = rgb[a+2]-rgb[b+2], k = hole[Y*w+X] ? 1 : 1.6; d += (r*r+g*g+q*q)*k; n += k; }
      if (d > lim*n && v > 0) return 1e9; }
    // ưu tiên nhẹ các mảng ở gần, và mảng cùng loại (người hay nền) với chỗ cần lấp
    if (rw && rw.C[t] > .05) { const a = t*3, b = s*3; d += n*rw.C[t]*1.2*((rw.G[a]-rw.B[b])**2+(rw.G[a+1]-rw.B[b+1])**2+(rw.G[a+2]-rw.B[b+2])**2); }
    return d/n+(cls && hole[t] ? Math.max(0, Math.abs(cls[t]-cls[s])-.65)*.3 : 0)+((tx-sx)**2+(ty-sy)**2)*diag*.004+(lv ? ((ty-sy)*lv)**2*.03 : 0); };
  for (const t of T) { let s = -1; if (up) { const x = t%w, y = t/w|0, q = up.nn[Math.min(up.h-1, y >> 1)*up.w+Math.min(up.w-1, x >> 1)]; if (q >= 0) { const X = (q%up.w)*2+(x&1), Y = (q/up.w|0)*2+(y&1); if (X < w && Y < h && ok[Y*w+X]) s = Y*w+X; } } nn[t] = s >= 0 ? s : src[rnd()*src.length|0]; }
  const vote = async (V, e) => { const out = new Float32Array(V.length*3); for (const t of T) wt[t] = Math.exp(-cost[t]*e)+1e-5;
    for (let i = 0; i < V.length; i++) { if (!(i & 255) && due()) await rest(); const t = V[i], x = t%w, y = t/w|0; let a = 0, b = 0, c = 0, n = 0;
      for (let v = -R; v <= R; v++) { const Y = y+v; if (Y < 0 || Y >= h) continue; for (let u = -R; u <= R; u++) { const X = x+u; if (X < 0 || X >= w) continue; const o = Y*w+X, p = nn[o]; if (p < 0) continue; const q = (p-v*w-u)*3, k = wt[o]; a += rgb[q]*k; b += rgb[q+1]*k; c += rgb[q+2]*k; n += k; } }
      out[i*3] = a/n; out[i*3+1] = b/n; out[i*3+2] = c/n; }
    return out; };
  const fill = async e => { const o = await vote(inn, e); for (let i = 0; i < inn.length; i++) for (let j = 0; j < 3; j++) rgb[inn[i]*3+j] = o[i*3+j]; };
  // tầng trên đã có vị trí tốt: dựng màu theo vị trí đó trước khi so tiếp
  if (up) await fill(90);
  for (let it = 0; it < iters; it++) {
    for (let j = 0; j < T.length; j++) { if (!(j & 255) && due()) await rest(); cost[T[j]] = dist(T[j], nn[T[j]], 1e9); }
    for (let k = 0; k < 2; k++) { const back = k & 1, n = T.length, st = back ? 1 : -1;
      for (let j = 0; j < n; j++) { if (!(j & 127) && due()) await rest(); const t = T[back ? n-1-j : j], x = t%w; let best = cost[t], bs = nn[t];
        for (const o of [st, st*w]) { const q = t+o; if (q < 0 || q >= w*h || (o === st && (x+st < 0 || x+st >= w)) || nn[q] < 0) continue; const s = nn[q]-o; if (s < 0 || s >= w*h || !ok[s] || s === bs) continue; const d = dist(t, s, best); if (d < best) { best = d; bs = s; } }
        for (let r = Math.max(w, h); r >= 1; r *= .45) { const X = Math.round(bs%w+(rnd()*2-1)*r), Y = Math.round((bs/w|0)+(rnd()*2-1)*r); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const s = Y*w+X; if (!ok[s]) continue; const d = dist(t, s, best); if (d < best) { best = d; bs = s; } }
        cost[t] = best; nn[t] = bs; } }
    await fill(sharp && it === iters-1 ? 600 : 90);
  }
  if (!sharp) return { w, h, nn, T };
  // các mảng chồng nhau mà lệch hẳn nhau thì lấy một mảng khớp nhất, trung bình cộng sẽ làm nhoè hoạ tiết
  const from = nn.slice(); for (const t of inn) { const x = t%w, y = t/w|0; let m = 1e9, q = -1; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const X = x+u, Y = y+v, o = Y*w+X; if (X < 0 || Y < 0 || X >= w || Y >= h || nn[o] < 0 || cost[o] >= m) continue; m = cost[o]; q = nn[o]-v*w-u; }
    let e = 0; for (let j = 0; j < 3; j++) e = Math.max(e, Math.abs(rgb[t*3+j]-rgb[q*3+j])); const k = Math.max(0, Math.min(1, (e-.02)/.05)); from[t] = k > .5 ? q : nn[t]; for (let j = 0; j < 3; j++) rgb[t*3+j] += (rgb[q*3+j]-rgb[t*3+j])*k; }
  return { w, h, nn:from, T, inn, ring:await vote(T.filter(t => !hole[t]), 600) };
}
/* nới lỗ thêm r điểm: nét quét sát mép vật thường còn sót viền màu của vật */
function grow(L, r) { const { w, h } = L; for (; r > 0; r--) { const H = L.hole.slice(); for (let i = 0; i < w*h; i++) if (!H[i]) { const x = i%w; if ((x && H[i-1]) || (x < w-1 && H[i+1]) || (i >= w && H[i-w]) || (i < w*h-w && H[i+w])) L.hole[i] = 1; } } }
/* mẩu mặt nạ người còn sót cạnh lỗ (nhỏ, dính lỗ, không dính ai khác): thuộc về vật vừa xoá, không phải người ở lại */
function scraps(d, cut, w, h) {
  const seen = cut.slice(), out = []; let n = 0; for (const c of cut) n += c; const max = Math.max(12, n*.15), at = i => Math.max(d[i*4], d[i*4+1], d[i*4+2]) > 16;
  for (let i = 0; i < w*h; i++) { if (seen[i] || !at(i)) continue; const C = [i]; let hit = false; seen[i] = 1;
    for (let k = 0; k < C.length; k++) { const c = C[k], x = c%w; for (const q of [x ? c-1 : -1, x < w-1 ? c+1 : -1, c-w, c+w < w*h ? c+w : -1]) { if (q < 0) continue; if (cut[q]) hit = true; else if (!seen[q] && at(q)) { seen[q] = 1; C.push(q); } } }
    if (hit && C.length <= max) for (const c of C) out.push(c); }
  return out;
}
/* vẽ các điểm được chọn thành canvas trắng trên nền trong suốt */
const stamp = (w, h, on) => { const c = Shape.mk(w, h), x = c.getContext('2d', { willReadFrequently:true }), I = x.createImageData(w, h); for (let i = 0; i < w*h; i++) if (on(i)) I.data.fill(255, i*4, i*4+4); x.putImageData(I, 0, 0); return c; };
/* đọc ảnh gốc theo ô 512 điểm, chỉ giữ một số ô gần nhất để điện thoại không hết bộ nhớ */
function reader(cv) {
  const x = cv.getContext('2d', { willReadFrequently:true }), M = new Map();
  return () => { let tx = -1, ty = -1; const c = { d:null, at(X, Y) { const a = X >> 9, b = Y >> 9; if (a !== tx || b !== ty) { tx = a; ty = b; const k = b*4096+a; let d = M.get(k); if (d) M.delete(k); else { d = x.getImageData(a*512, b*512, 512, 512).data; if (M.size >= 32) M.delete(M.keys().next().value); } M.set(k, d); c.d = d; } return ((Y & 511)*512+(X & 511))*4; } }; return c; };
}

/* cells: số điểm tối đa phải tìm, ít thì nhanh. full: canvas ảnh gốc cỡ lớn; mask: canvas (alpha > 0 là chỗ cần xoá) phủ cả ảnh; seg: mặt nạ người (kênh G).
   avoid: canvas như mask, chỗ không được chép sang (người khác). level: ưu tiên chép từ cùng độ cao, để chân trời và mép nhà khỏi trôi lên xuống.
   mark: canvas mặt nạ người, chỉ để biết cỡ của hole khi không truyền seg.
   Trả về null nếu không có gì để xoá, hoặc { x, y, c, bg, hole }: c là mảnh vá đã cắt sát chỗ đổi, theo toạ độ của full;
   bg: có lấp bằng nền; hole: canvas cỡ seg, trắng ở chỗ nay đã là nền (null nếu không có). */
async function run(full, mask, seg, cells = CELLS, { avoid, level, mark } = {}) {
  seed = 7; last = performance.now(); const mw = mask.width, mh = mask.height; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, area = 0;
  { const md = mask.getContext('2d').getImageData(0, 0, mw, mh).data; if (due()) await rest(); for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) if (md[(y*mw+x)*4+3] > 60) { area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 < 0) return null;
  const F = full.width/mw, G = full.height/mh, m = Math.max(x1-x0, y1-y0, 24)*.9+24;
  const X0 = Math.max(0, Math.floor((x0-m)*F)), Y0 = Math.max(0, Math.floor((y0-m)*G)), X1 = Math.min(full.width, Math.ceil((x1+m)*F)), Y1 = Math.min(full.height, Math.ceil((y1+m)*G)), FW = X1-X0, FH = Y1-Y0;
  // vùng xoá càng rộng thì bản tính càng nhỏ, để số điểm phải tìm không vượt CELLS
  const k = Math.min(1, WORK/Math.max(FW, FH), Math.sqrt(cells/(area*F*G))), w = Math.max(8, Math.round(FW*k)), h = Math.max(8, Math.round(FH*k));
  const get = (img, sx, sy, sw, sh) => { const c = Shape.mk(w, h), q = c.getContext('2d', { willReadFrequently:true }); q.imageSmoothingQuality = 'high'; q.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); return q.getImageData(0, 0, w, h).data; };
  if (due()) await rest(); const im = get(full, X0, Y0, FW, FH); if (due()) await rest(); const M = get(mask, X0/F, Y0/G, FW/F, FH/G);
  const L = { w, h, rgb:new Float32Array(w*h*3), hole:new Uint8Array(w*h), ban:new Uint8Array(w*h) }; let n = 0;
  for (let i = 0; i < w*h; i++) { for (let j = 0; j < 3; j++) L.rgb[i*3+j] = im[i*4+j]/255; if (M[i*4+3] > 40) { L.hole[i] = 1; n++; } }
  if (!n) return null; if (n > w*h*.8) throw new Error('erase-big');
  if (level) L.level = 1; if (avoid) { const A = get(avoid, X0/F, Y0/G, FW/F, FH/G); L.no = Uint8Array.from({ length:w*h }, (_, i) => A[i*4+3] > 30 ? 1 : 0); }
  grow(L, Math.max(3, Math.min(5, Math.round(2*F*k))));
  // hỏi vành ảnh quanh lỗ: toàn nền thì cấm chép từ người, toàn người thì cấm chép từ nền, lẫn cả hai thì để tự do
  const like = seg || mark, sw = like ? like.width : 0, sh = like ? like.height : 0, box = like && [X0/full.width*sw, Y0/full.height*sh, FW/full.width*sw, FH/full.height*sh]; let sg = null, crumbs = null, side = -1;
  const onSeg = on => { const c = Shape.mk(sw, sh), x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.drawImage(stamp(w, h, on), ...box); const d = x.getImageData(0, 0, sw, sh).data; return Uint8Array.from({ length:sw*sh }, (_, i) => d[i*4+3] > 100 ? 1 : 0); };
  if (seg) { sg = get(seg, ...box); crumbs = scraps(seg.getContext('2d').getImageData(0, 0, sw, sh).data, onSeg(i => L.hole[i]), sw, sh);
    const on = new Set(crumbs), bit = crumbs.length ? get(stamp(sw, sh, i => on.has(i)), ...box) : null; let rn = 0, rp = 0;
    for (const t of prep(L).T) if (!L.hole[t] && !(bit && bit[t*4+3] > 60)) { rn++; if (sg[t*4+1] > 128) rp++; }
    side = !rn || rp <= rn*.12 ? 0 : rp >= rn*.88 ? 1 : 2;
    for (let i = 0; i < w*h; i++) L.ban[i] = (bit && bit[i*4+3] > 60) || (side === 0 && sg[i*4+1] > 60) || (side === 1 && sg[i*4+1] <= 150) ? 1 : 0;
    // phần sót của người vừa xoá cũng phải lấp
    if (bit && side !== 1) { for (let i = 0; i < w*h; i++) if (bit[i*4+3] > 60) L.hole[i] = 1; grow(L, 1); }
    if (!prep(L).src.length) { L.ban.fill(0); side = 2; }
    // vành lẫn cả người lẫn nền: lan loại từ vành vào để đoán chỗ nào trong lỗ là người, chỗ nào là nền
    if (side === 2) { const c = new Float32Array(w*h*3); for (let i = 0; i < w*h; i++) c[i*3] = sg[i*4+1]/255; flood({ w, h, rgb:c, hole:L.hole }); const V = []; for (let i = 0; i < w*h; i++) if (L.hole[i]) V.push(i);
      for (let it = 0; it < 80; it++) { if (due()) await rest(); for (let j = 0; j < V.length; j++) { const t = V[it & 1 ? j : V.length-1-j], x = t%w, l = x ? t-1 : t, r = x < w-1 ? t+1 : t, u = t >= w ? t-w : t, b = t < w*h-w ? t+w : t; c[t*3] += ((c[l*3]+c[r*3]+c[u*3]+c[b*3])/4-c[t*3])*1.7; } }
      L.cls = Float32Array.from({ length:w*h }, (_, i) => Math.max(0, Math.min(1, c[i*3]))); } }
  if (L.no) { const was = L.ban.slice(); for (let i = 0; i < w*h; i++) if (L.no[i]) L.ban[i] = 1; if (!prep(L).src.length) L.ban = was; }
  if (due()) await rest();
  const P = [L]; while (Math.min(P[P.length-1].w, P[P.length-1].h) > 28 && P.length < 7) { const q = half(P[P.length-1]); if (!prep(q).src.length) break; P.push(q); }
  (level ? sweep : flood)(P[P.length-1]); let up = null;
  for (let i = P.length-1; i >= 0; i--) { if (up) { const a = P[i], b = P[i+1]; for (let q = 0; q < a.w*a.h; q++) if (a.hole[q]) { const o = Math.min(b.h-1, (q/a.w|0) >> 1)*b.w+Math.min(b.w-1, (q%a.w) >> 1); for (let j = 0; j < 3; j++) a.rgb[q*3+j] = b.rgb[o*3+j]; } }
    up = await solve(P[i], up, i === 0 ? 2 : i === 1 ? 5 : 12, i === 0); if (!up) throw new Error('erase-big'); P.length = i+1; if (due()) await rest(); }
  // chênh lệch sáng ở viền được san dần vào trong để không lộ mép vá; chỗ lệch quá nhiều là viền của vật nên bỏ qua
  const { nn, T, inn } = up, dif = new Float32Array(w*h*3), bad = new Uint8Array(w*h), E = up.ring, V = T.filter(t => !L.hole[t]);
  V.forEach((t, i) => { let m = 0; for (let j = 0; j < 3; j++) m = Math.max(m, Math.abs(dif[t*3+j] = im[t*4+j]/255-E[i*3+j])); if (m > .12) bad[t] = 1; });
  for (const t of V) { const x = t%w; if (bad[t] || (x && bad[t-1]) || (x < w-1 && bad[t+1]) || bad[t-w] || bad[t+w]) dif[t*3] = dif[t*3+1] = dif[t*3+2] = 0; }
  flood({ w, h, rgb:dif, hole:L.hole });
  for (let it = 0; it < 60; it++) { if (due()) await rest(); for (let i = 0; i < inn.length; i++) { const t = inn[it & 1 ? i : inn.length-1-i], x = t%w, y = t/w|0; for (let j = 0; j < 3; j++) { const o = t*3+j; let a = 0, c = 0; if (x) { a += dif[o-3]; c++; } if (x < w-1) { a += dif[o+3]; c++; } if (y) { a += dif[o-w*3]; c++; } if (y < h-1) { a += dif[o+w*3]; c++; } dif[o] += (a/c-dif[o])*1.6; } } }
  // bản cỡ thật: nền mờ lấy từ bản nhỏ, chi tiết li ti chép từ đúng mảng nguồn trong ảnh gốc
  const fill = new Float32Array(w*h*3); for (let i = 0; i < w*h; i++) for (let j = 0; j < 3; j++) fill[i*3+j] = L.hole[i] ? (L.rgb[i*3+j]+Math.max(-.12, Math.min(.12, dif[i*3+j])))*255 : im[i*4+j];
  const kx = w/FW, ky = h/FH, cut = (N, K, E) => Int32Array.from({ length:N+1 }, (_, i) => i === 0 ? 0 : i === N ? E : Math.max(0, Math.min(E, Math.ceil(i/K-.5)))), cx = cut(w, kx, FW), cy = cut(h, ky, FH);
  let l = w, u = h, e = 0, b = 0; for (const t of inn) { const x = t%w, y = t/w|0; if (x < l) l = x; if (x > e) e = x; if (y < u) u = y; if (y > b) b = y; }
  const bx = Math.max(0, Math.floor((l-.5)/kx)), by = Math.max(0, Math.floor((u-.5)/ky)), BW = Math.min(FW, Math.ceil((e+1.5)/kx))-bx, BH = Math.min(FH, Math.ceil((b+1.5)/ky))-by;
  const out = Shape.mk(BW, BH), ox = out.getContext('2d', { willReadFrequently:true }), open = reader(full), A = open(), B = open(), near = new Uint8Array(w*h), rows = new Int32Array(h+1);
  for (const t of inn) { const x = t%w, y = t/w|0; for (let v = -1; v <= 1; v++) for (let q = -1; q <= 1; q++) if (x+q >= 0 && x+q < w && y+v >= 0 && y+v < h) near[t+v*w+q] = 1; }
  for (const t of T) rows[(t/w|0)+1]++; for (let i = 0; i < h; i++) rows[i+1] += rows[i];
  for (let y0 = by; y0 < by+BH; y0 += 128) { const y1 = Math.min(by+BH, y0+128), O = ox.createImageData(BW, y1-y0), od = O.data;
    for (let ty = 0; ty < h; ty++) { const ya = Math.max(y0, cy[ty]), yb = Math.min(y1, cy[ty+1]); if (ya >= yb) continue; if (due()) await rest();
      for (let i = rows[ty]; i < rows[ty+1]; i++) { const t = T[i]; if (!near[t]) continue; const tx = t-ty*w, s = nn[t], mx = Math.round((s%w-tx)/kx), my = Math.round(((s/w|0)-ty)/ky), xa = Math.max(bx, cx[tx]), xb = Math.min(bx+BW, cx[tx+1]);
        for (let y = ya; y < yb; y++) { const wy = Math.max(0, Math.min(h-1.001, (y+.5)*ky-.5)), q0 = wy|0, f = wy-q0, sy = Math.max(0, Math.min(FH-1, y+my)), vy = Math.max(0, Math.min(h-1.001, (sy+.5)*ky-.5)), s0 = vy|0, sf = vy-s0;
          for (let x = xa; x < xb; x++) { const wx = Math.max(0, Math.min(w-1.001, (x+.5)*kx-.5)), p0 = wx|0, g = wx-p0, i0 = q0*w+p0, w1 = g*(1-f), w2 = (1-g)*f, w3 = g*f, w0 = 1-w1-w2-w3, H = L.hole;
            const al = Math.min(1, (H[i0]*w0+H[i0+1]*w1+H[i0+w]*w2+H[i0+w+1]*w3)*1.6); if (al <= 0) continue;
            const sx = Math.max(0, Math.min(FW-1, x+mx)), vx = Math.max(0, Math.min(w-1.001, (sx+.5)*kx-.5)), r0 = vx|0, sgx = vx-r0, j0 = (s0*w+r0)*4, u1 = sgx*(1-sf), u2 = (1-sgx)*sf, u3 = sgx*sf, u0 = 1-u1-u2-u3, q = A.at(X0+sx, Y0+sy), o = ((y-y0)*BW+x-bx)*4, z = al < 1 ? B.at(X0+x, Y0+y) : 0;
            for (let j = 0; j < 3; j++) { const a = i0*3+j, d = j0+j, c = fill[a]*w0+fill[a+3]*w1+fill[a+w*3]*w2+fill[a+w*3+3]*w3+A.d[q+j]-(im[d]*u0+im[d+4]*u1+im[d+w*4]*u2+im[d+w*4+4]*u3); od[o+j] = al < 1 ? B.d[z+j]*(1-al)+Math.max(0, Math.min(255, c))*al : c; }
            od[o+3] = 255; } } } }
    ox.putImageData(O, 0, y0-by); }
  // chỗ nào nay lấy từ nền thì không còn là người
  let bg = side === 0 || !seg, hole = null, is = L.hole;
  if (side === 2) { const c = Float32Array.from(is, (v, i) => v && sg[nn[i]*4+1] <= 100 ? 1 : 0); let sum = 0; is = new Uint8Array(w*h);
    for (const t of inn) { const x = t%w, y = t/w|0; let a = 0, q = 0; for (let v = -2; v <= 2; v++) for (let g = -2; g <= 2; g++) if (x+g >= 0 && x+g < w && y+v >= 0 && y+v < h && L.hole[t+v*w+g]) { q++; a += c[t+v*w+g]; } if (a > q*.5) { is[t] = 1; sum++; } }
    bg = sum > inn.length*.05; }
  if (bg && like) { const H = onSeg(i => is[i]); for (const i of crumbs || []) H[i] = 1; hole = stamp(sw, sh, i => H[i]); }
  return { x:X0+bx, y:Y0+by, c:out, bg, hole };
}
window.Erase = { run };
})();
