/* Mờ nhăn bằng cọ: chỉ làm việc trong một ô quanh chỗ vừa quét.
   Tìm các đường mảnh sẫm có hướng (nếp nhăn), đoán màu da ở đó từ da xung quanh, rồi cộng phần chênh lệch đã san dọc theo nếp.
   Phần cộng thêm mượt theo chiều dài nếp nên lỗ chân lông và hạt ảnh còn nguyên; da phẳng không có nếp thì phần cộng thêm bằng 0.
   Luôn tính từ ảnh chưa mờ nhăn (ref) nên chạm nhiều lần chỉ tiến dần tới một mức, không nhoè thêm. */
(function () {
'use strict';
const UNIT = 640, DIRS = 12, HALF = 5, MARGIN = 46, MOST = 420000; // bề ngang mặt ở cỡ tính; nửa chiều dài đoạn thẳng đem dò
const EYES = [[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7], [263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]];
const LIDS = [[130,247,30,29,27,28,56,190,243,133,173,157,158,159,160,161,246,33], [359,467,260,259,257,258,286,414,463,362,398,384,385,386,387,388,466,263]];
const BROWS = [[70,63,105,66,107,55,65,52,53,46], [300,293,334,296,336,285,295,282,283,276]], NOSE = [64,98,97,2,326,327,294], WINGS = [[129,64,98], [358,294,327]];
const BLOCK = [107,336,285,413,362,358,327,2,98,129,133,189,55], TIP = [129,98,97,2,326,327,358,4], SOCKET = [[107,105,70,130,159,133], [336,334,300,359,386,362]]; // khối mũi, đáy mũi, hốc mắt trên
const FAR = [[107,168,197,4,2,97,129,234,127,162,70], [336,168,197,4,2,326,358,454,356,389,300]]; // mũi và má bên khuất khi mặt quay nghiêng
const JAW = [58,172,136,150,149,176,148,152,377,400,378,379,365,397,288];
const ctxOf = c => c.getContext('2d', { willReadFrequently:true }), ramp = (a, b, v) => { v = (v-a)/(b-a); return v <= 0 ? 0 : v >= 1 ? 1 : v*v*(3-2*v); };

/* trung bình ô vuông chạy dọc rồi ngang, lặp n lần gần giống Gauss */
function box(v, w, h, r, n = 2) {
  r = Math.max(1, Math.round(r)); const t = new Float32Array(v.length), k = 1/(2*r+1); let a = v.slice(), b = t;
  for (; n > 0; n--) {
    for (let y = 0; y < h; y++) { const o = y*w; let s = a[o]*(r+1); for (let x = 1; x <= r; x++) s += a[o+Math.min(w-1, x)]; for (let x = 0; x < w; x++) { b[o+x] = s*k; s += a[o+Math.min(w-1, x+r+1)]-a[o+Math.max(0, x-r)]; } }
    const s = new Float32Array(w); for (let x = 0; x < w; x++) s[x] = b[x]*(r+1); for (let y = 1; y <= r; y++) { const o = Math.min(h-1, y)*w; for (let x = 0; x < w; x++) s[x] += b[o+x]; }
    for (let y = 0; y < h; y++) { const o = y*w, p = Math.min(h-1, y+r+1)*w, q = Math.max(0, y-r)*w; for (let x = 0; x < w; x++) { a[o+x] = s[x]*k; s[x] += b[p+x]-b[q+x]; } } }
  return a;
}
/* lan giá trị lớn nhất ra r điểm */
function spread(v, w, h, r) {
  const t = new Float32Array(v.length), o = new Float32Array(v.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let i = Math.max(0, x-r), e = Math.min(w-1, x+r); i <= e; i++) if (v[y*w+i] > m) m = v[y*w+i]; t[y*w+x] = m; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let j = Math.max(0, y-r), e = Math.min(h-1, y+r); j <= e; j++) if (t[j*w+x] > m) m = t[j*w+x]; o[y*w+x] = m; }
  return o;
}
const halfW = w => (w+1) >> 1;
function half(v, w, h) { const W = halfW(w), H = halfW(h), o = new Float32Array(W*H); for (let y = 0; y < H; y++) { const a = y*2*w, b = Math.min(h-1, y*2+1)*w; for (let x = 0; x < W; x++) { const p = x*2, q = Math.min(w-1, p+1); o[y*W+x] = (v[a+p]+v[a+q]+v[b+p]+v[b+q])*.25; } } return o; }
function twice(v, W, H, w, h) { const o = new Float32Array(w*h); for (let y = 0; y < h; y++) { const f = Math.max(0, Math.min(H-1, y*.5-.25)), j = Math.min(H-1, f|0), J = Math.min(H-1, j+1), b = f-j; for (let x = 0; x < w; x++) { const g = Math.max(0, Math.min(W-1, x*.5-.25)), i = Math.min(W-1, g|0), I = Math.min(W-1, i+1), a = g-i; o[y*w+x] = (v[j*W+i]*(1-a)+v[j*W+I]*a)*(1-b)+(v[J*W+i]*(1-a)+v[J*W+I]*a)*b; } } return o; }

/* các hướng dò: hướng dọc nếp (đoạn thẳng) và hướng ngang nếp (hai bên) */
const RAY = Array.from({ length:DIRS }, (_, i) => { const a = i*Math.PI/DIRS, c = Math.cos(a), s = Math.sin(a), at = j => [Math.round(c*j), Math.round(s*j)], L = []; for (let j = -HALF; j <= HALF; j++) L.push(at(j)); const m = Math.max(Math.abs(c), Math.abs(s)); return { c, s, L, one:at(1/m), hop:at(3/m), side:[Math.round(-s*3), Math.round(c*3)], far:[Math.round(-s*4.5), Math.round(c*4.5)] }; });
/* độ rõ của nếp ở từng điểm, hướng của nó, và độ rõ của đốm tròn (nốt ruồi, tàn nhang) */
function ridges(L, w, h, Z) {
  const n = w*h, best = new Float32Array(n), dir = new Uint8Array(n), blob = new Float32Array(n).fill(1e9), T = new Float32Array(n), A = new Float32Array(n), e = 11, xa = new Int32Array(h).fill(w), xb = new Int32Array(h).fill(-1);
  // mỗi hàng chỉ dò trong khoảng cần tới; A phải có thêm 5 điểm mỗi phía, T thêm 4 điểm nữa
  for (let y = e; y < h-e; y++) for (let x = e, i = y*w+x; x < w-e; x++, i++) if (Z[i] > 0) { if (x < xa[y]) xa[y] = x; xb[y] = x; }
  const wider = r => { const a = new Int32Array(h).fill(w), b = new Int32Array(h).fill(-1); for (let y = 0; y < h; y++) for (let j = Math.max(0, y-r); j <= Math.min(h-1, y+r); j++) if (xb[j] >= 0) { a[y] = Math.min(a[y], xa[j]-r); b[y] = Math.max(b[y], xb[j]+r); } return [a, b]; }, [a5, b5] = wider(5), [a9, b9] = wider(9);
  for (let d = 0; d < DIRS; d++) { const R = RAY[d], o = R.one[1]*w+R.one[0], p = R.hop[1]*w+R.hop[0], s = R.side[1]*w+R.side[0], f = R.far[1]*w+R.far[0], k = 1/9;
    for (let y = 1; y < h-1; y++) for (let i = y*w+a9[y], z = y*w+b9[y]; i <= z; i++) T[i] = L[i-o]+L[i]+L[i+o];
    for (let y = 1; y < h-1; y++) for (let i = y*w+a5[y], z = y*w+b5[y]; i <= z; i++) A[i] = (T[i-p]+T[i]+T[i+p])*k;
    for (let y = e; y < h-e; y++) for (let i = y*w+xa[y], z = y*w+xb[y]; i <= z; i++) { const a = A[i+s], b = A[i+f], c = A[i-s], g = A[i-f], u = a > b ? a : b, t = c > g ? c : g, v = (u < t ? u : t)-A[i]; if (v > best[i]) { best[i] = v; dir[i] = d; } if (v < blob[i]) blob[i] = v; } }
  for (let i = 0; i < n; i++) if (blob[i] > 1e8) blob[i] = 0; return { best, dir, blob };
}
/* chỉ giữ nét dài và mảnh: gom các điểm liền nhau cùng hướng thành từng nét; nét ngắn là tàn nhang, lỗ chân lông; nét bè rộng là bóng của khối mặt.
   lump: chỗ (0) là khối mũi nên đòi nét mảnh hơn; by: chỗ đã thấy nếp ở cỡ nhỏ hơn, nét có phần lớn chiều dài nằm đó được giữ luôn. Nét khác còn xét thêm: ra xa mà cứ sáng dần là bóng; dọc nét mà lúc đậm lúc mất là chuỗi tàn nhang */
const shape = (run, thin, lie, more) => { run.sort((a, b) => a-b); const a = .38-(more ? .1 : .14)*lie; return ramp(a, a+.08, thin)*ramp(.25, .45, run[run.length*.2|0]); };
function strokes(M, best, dir, w, h, long, near, noise, lump, by) {
  const n = w*h, tag = new Uint8Array(n), keep = new Float32Array(n), st = [], q = []; let any = false;
  for (let s = 0; s < n; s++) if (M[s] > .25 && !tag[s]) {
    st.push(s); tag[s] = 1; q.length = 0; let l = w, r = 0, t = h, b = 0, mid = 0, thin = 0, lie = 0, on = 0; const run = [];
    while (st.length) { const i = st.pop(), x = i%w, y = i/w|0, R = RAY[dir[i]], o = Math.round(R.c)*w-Math.round(R.s); q.push(i); if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; if (best[i] >= best[i+o] && best[i] > best[i-o]) { mid++; if (by) on += by[i];
        if (lump) { const s = R.side[1]*w+R.side[0], f = R.far[1]*w+R.far[0], g = Math.round(R.c*10)*w-Math.round(R.s*10), a = near[i], z = j => j >= 0 && j < n ? near[j] : a; run.push((Math.min(Math.max(near[i+s], near[i+f]), Math.max(near[i-s], near[i-f]))-a+noise*.4)/best[i]); thin += best[i]/Math.max(best[i], Math.min(z(i+g), z(i-g))-a); lie += lump[i]; } }
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const j = i+v*w+u; if (j < 0 || j >= n || tag[j] || M[j] <= .25) continue; const d = Math.abs(dir[j]-dir[i]); if (Math.min(d, DIRS-d) < 3) { tag[j] = 1; st.push(j); } } }
    const len = Math.min(Math.hypot(r-l, b-t), mid*1.3), k = 1-ramp(8, 11, q.length/(mid || 1)), a = ramp(long, long*1.4, len)*k, e = lump && mid ? (by ? ramp(long*2.6, long*3.2, len)*ramp(.6, .85, lie/mid)*k : a)*shape(run, thin/mid, lie/mid, by) : 0; const c = by && mid ? a*ramp(.35, .65, on/mid) : 0; if (a > .02) for (const i of q) { const v = Math.max(e, c && c*by[i]); if (v > .02) { any = true; keep[i] = v; } } }
  if (!any) return false; const K = spread(keep, w, h, 2); for (let i = 0; i < n; i++) M[i] *= K[i]; return true;
}
/* chỉ tính trong khung vừa đủ quanh nét quét cho nhanh; xa hơn 34 điểm thì không ảnh hưởng tới kết quả */
function tight(I, W, F, Z, w, h, q, long, lump, by) {
  let l = w, r = -1, t = h, b = -1; for (let y = 0; y < h; y++) for (let x = 0, o = y*w; x < w; x++) if (Z[o+x] > 1) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; b = y; } if (r < 0) return null;
  l = Math.max(0, l-34); t = Math.max(0, t-34); r = Math.min(w, r+35); b = Math.min(h, b+35); const W2 = r-l, H2 = b-t; if (W2*H2 > w*h*.85) return level(I, W, F, Z, w, h, q, long, lump, by);
  const cut = v => { const o = new Float32Array(W2*H2); for (let y = 0; y < H2; y++) o.set(v.subarray((y+t)*w+l, (y+t)*w+r), y*W2); return o; }, D = level(I.map(cut), cut(W), cut(F), cut(Z), W2, H2, q, long, lump && cut(lump), by && cut(by));
  if (!D) return null; const back = v => { const o = new Float32Array(w*h); for (let y = 0; y < H2; y++) o.set(v.subarray(y*W2, (y+1)*W2), (y+t)*w+l); return o; }, R = D.map(back); R.seen = back(D.seen); return R;
}
/* một cỡ nếp: trả về phần cần cộng cho ba kênh. I: ba kênh, W: chỗ được sửa (0..1), F: chỗ được lấy màu, Z: chỗ cần dò, q: mức sửa, long: nét ngắn nhất được coi là nếp */
function level(I, W, F, Z, w, h, q, long, lump, by) {
  const n = w*h, L = new Float32Array(n); for (let i = 0; i < n; i++) L[i] = .299*I[0][i]+.587*I[1][i]+.114*I[2][i];
  const near = box(L, w, h, 1, 1), { best, dir, blob } = ridges(near, w, h, Z);
  // độ sần của da ở đây: nếp phải rõ hơn hẳn mức này
  const S = []; for (let i = 0, z = Math.max(5, n/4000|0); i < n; i += z) if (W[i] > .5 && Z[i] > 0) S.push(Math.abs(L[i]-near[i])); S.sort((a, b) => a-b); const noise = S.length ? S[S.length>>1]*1.6 : .01;
  const base = box(L, w, h, 9, 1), M = new Float32Array(n); let any = false;
  // đốm tròn (nốt ruồi, lỗ chân lông): sẫm hơn xung quanh ở mọi hướng. Quanh đốm thì để yên, trừ khi có nếp rõ hơn hẳn đốm đó
  const dots = new Float32Array(n); let some = false; for (let i = 0; i < n; i++) if (blob[i] > 0) dots[i] = blob[i]*ramp(.3, .55, blob[i]/(best[i]+1e-4))*ramp(.002, .006, blob[i]/(base[i]+.02)); for (let i = 0; i < n && !some; i++) some = dots[i] > 0; const spot = some ? spread(dots, w, h, 5) : dots;
  for (let i = 0; i < n; i++) { if (W[i] < .02) continue; const t = Math.max(.007*(base[i]+.05), noise*.55), v = best[i] > t ? ramp(t, t*2.4, best[i])*(1-ramp(.25, .6, spot[i]/best[i])) : 0; if (v > .01) { M[i] = v; any = true; } }
  if (!any) return null;
  // chỗ dày đặc nét theo đủ hướng là râu, tóc, vải: để yên
  const busy = box(M, w, h, 13, 1); for (let i = 0; i < n; i++) if (M[i]) M[i] *= 1-ramp(.42, .6, busy[i]);
  if (!strokes(M, best, dir, w, h, long, near, noise, lump, by)) return null;
  // nới mặt nạ ra hai bên nếp, mang theo hướng của nếp gần nhất
  const m2 = new Float32Array(n), d2 = new Uint8Array(n), fall = [1, 1, 1, 1, .92, .75, .48, .2], E = 7;
  for (let y = E; y < h-E; y++) for (let x = E, i = y*w+x; x < w-E; x++, i++) { const v = M[i]; if (v < .02) continue; const R = RAY[dir[i]]; for (let j = -E; j <= E; j++) { const o = i+Math.round(R.c*j)*w-Math.round(R.s*j), t = v*fall[Math.abs(j)]; if (t > m2[o]) { m2[o] = t; d2[o] = dir[i]; } } }
  const m = box(m2, w, h, 1, 1), free = new Float32Array(n); for (let i = 0; i < n; i++) free[i] = F[i]*Math.max(0, 1-m2[i]*1.25)+1e-6;
  // màu da đoán từ quanh đó: bán kính nhỏ trước, thiếu da thì lấy xa hơn
  const seen = m2.slice(), f1 = box(free, w, h, 6), out = [], idx = []; let far = false; for (let i = 0; i < n; i++) if (Z[i] > 1 && m2[i] > .02 && W[i] > .02) { idx.push(i); if (f1[i] < .3) far = true; }
  const f2 = far && box(free, w, h, 14), G = Array.from({ length:HALF*2+1 }, (_, j) => Math.exp(-(((j-HALF)/3.6)**2)));
  const Ds = I.map(v => { const g = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = v[i]*free[i]; const a = box(g, w, h, 6), b = far && box(g, w, h, 14), D = new Float32Array(n);
    for (let i = 0; i < n; i++) { const k = far ? ramp(.04, .22, f1[i]) : 1, z = far && f2[i] > .015 ? b[i]/f2[i] : v[i]; D[i] = (f1[i] > 1e-4 ? a[i]/f1[i]*k : 0)+z*(1-k)-v[i]; } out.push(new Float32Array(n)); return D; }), [D0, D1, D2] = Ds, [o0, o1, o2] = out;
  // không chỗ nào được sáng hơn da quanh đó
  const cap = new Float32Array(n); for (let i = 0; i < n; i++) cap[i] = .299*D0[i]+.587*D1[i]+.114*D2[i]; cap.set(box(cap, w, h, 2, 1));
  for (let i = 0; i < n; i++) m2[i] = W[i]*(.15+m2[i]);
  for (const i of idx) { const x = i%w, y = i/w|0, R = RAY[d2[i]].L; let s0 = 0, s1 = 0, s2 = 0, t = 0; for (let j = 0; j < R.length; j++) { const X = x+R[j][0], Y = y+R[j][1]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const p = Y*w+X, u = G[j]*m2[p]; s0 += D0[p]*u; s1 += D1[p]*u; s2 += D2[p]*u; t += u; } if (t > 0) { const g = Math.min(1, m[i])*W[i]*q/t; const top = Math.max(0, cap[i])+noise*.6, v = (.299*s0+.587*s1+.114*s2)*g, c = v > top ? g*top/v : g; o0[i] = s0*c; o1[i] = s1*c; o2[i] = s2*c; } }
  out.seen = seen;
  return out;
}

/* vành của mắt kính trong: tìm một đường khép kín quanh mỗi mắt, chỗ gọng nhạt gần bằng màu da thì nối theo phần còn lại.
   K: kính đã tìm thấy; không có K (gọng hồng, trong, gần trùng màu da) thì phải thấy gần trọn cả hai vành mới tin.
   Trả về hai vành theo điểm ảnh, null nếu không chắc; nhớ theo từng khuôn mặt */
const rims = new WeakMap();
function lenses(K, f, full) {
  const old = rims.get(f); if (old && old.K === K) return old.R;
  const W = full.width, H = full.height, { P, fw } = Shape.frame(f, W, H), k = Math.min(1, 400/fw), E0 = [...EYES[0], ...EYES[1]].map(i => P[i]), lo = [0, 1].map(q => Math.min(...E0.map(p => p[q]))-fw*.36), hi = [0, 1].map(q => Math.max(...E0.map(p => p[q]))+fw*.36), X = Math.floor(lo[0]), Y = Math.floor(lo[1]), w = Math.ceil((hi[0]-lo[0])*k), h = Math.ceil((hi[1]-lo[1])*k), c = Shape.mk(w, h), x = ctxOf(c); x.imageSmoothingQuality = 'high'; x.drawImage(full, X, Y, w/k, h/k, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data; x.clearRect(0, 0, w, h); if (K) x.drawImage(K.mask, (K.box[0]*W-X)*k, (K.box[1]*H-Y)*k, K.box[2]*W*k, K.box[3]*H*k); const hint = x.getImageData(0, 0, w, h).data; c.width = 0;
  const N = 96, S = 56, u = fw*k, r0 = u*.06, r1 = u*.31, step = (r1-r0)/(S-1), g = u*.016, V = [0, 1, 2].map(q => { const v = new Float32Array(w*h); for (let i = 0; i < v.length; i++) v[i] = d[i*4+q]; return box(v, w, h, 1, 1); }), out = [];
  for (const L of EYES) { const E = L.map(i => P[i]), cx = (E.reduce((a, p) => a+p[0], 0)/E.length-X)*k, cy = (E.reduce((a, p) => a+p[1], 0)/E.length-Y)*k+u*.03, C = new Float32Array(N*S), at = (a, r) => { const px = Math.round(cx+Math.cos(a)*r), py = Math.round(cy+Math.sin(a)*r); return px < 0 || py < 0 || px >= w || py >= h ? -1 : py*w+px; };
    for (let n = 0; n < N; n++) { const a = n*2*Math.PI/N; for (let s = 0; s < S; s++) { const r = r0+s*step, i = at(a, r), p = at(a, r-g), q = at(a, r+g); if (i < 0 || p < 0 || q < 0) continue; let A = 0, B2 = 0, D = 0; for (const v of V) { const m = v[i]-v[p], z = v[i]-v[q]; A += m*m; B2 += z*z; D += m*z; } if (D > .4*Math.sqrt(A*B2)) C[n*S+s] = Math.min(12, Math.sqrt(Math.min(A, B2)))+(hint[i*4+3] > 120 ? 3 : 0); } }
    // đường khép kín có tổng độ rõ lớn nhất, bán kính đổi từ từ; chạy hai vòng để đầu và cuối khớp nhau
    const trace = () => { const T = N*3, sc = new Float32Array(T*S), from = new Int8Array(T*S); for (let n = 0; n < T; n++) for (let s = 0; s < S; s++) { let best = n ? -1e9 : 0, bj = 0; if (n) for (let j = -3; j <= 3; j++) { const z = s+j; if (z < 0 || z >= S) continue; const v = sc[(n-1)*S+z]-Math.abs(j)*1.6; if (v > best) { best = v; bj = j; } } sc[n*S+s] = best+C[(n%N)*S+s]; from[n*S+s] = bj; }
    let s = 0; for (let z = 0; z < S; z++) if (sc[(T-1)*S+z] > sc[(T-1)*S+s]) s = z; const R = new Array(N); for (let n = T-1; n >= N; n--) { if (n < N*2) R[n-N] = s; s += from[n*S+s]; } return R; };
    const mids = R => { const J = R.map((s, n) => Math.max(0, at(n*2*Math.PI/N, r0+s*step))); return V.map(v => J.map(i => v[i]).sort((a, b) => a-b)[N>>1]); }, off = (i, md) => V.reduce((t, v, q) => t+Math.abs(v[i]-md[q]), 0);
    // lượt hai ưu tiên chỗ cùng màu với gọng vừa thấy, để không lạc sang nếp nhăn hay mí mắt
    const C0 = C.slice(); let R = trace(); { const md = mids(R); for (let n = 0; n < N; n++) for (let s = 0; s < S; s++) { const i = at(n*2*Math.PI/N, r0+s*step); if (i >= 0 && C[n*S+s] > 2) C[n*S+s] += 10*(1-ramp(20, 50, off(i, md))); } R = trace(); C.set(C0); }
    const hit = R.filter((s, n) => C[n*S+s] > 5).length/N;
    // gọng thì cùng một độ chênh với da suốt vòng; mí mắt, mày và bóng thì chỗ đậm chỗ nhạt
    const Q = R.map((s, n) => { const a = n*2*Math.PI/N, r = r0+s*step, i = at(a, r), p = at(a, r-g), q = at(a, r+g); return i < 0 || p < 0 || q < 0 ? 0 : V.reduce((t, v) => t+Math.abs(v[i]-(v[p]+v[q])/2), 0); }).sort((a, b) => a-b), even = Q[N*.2|0]/(Q[N*.8|0]+1); const J = R.map((s, n) => Math.max(0, at(n*2*Math.PI/N, r0+s*step))), md = mids(R), same = J.filter(i => off(i, md) < 40).length/N; out.push({ hit, even, same, P:R.map((s, n) => { const a = n*2*Math.PI/N, r = r0+s*step; return [X+(cx+Math.cos(a)*r)/k, Y+(cy+Math.sin(a)*r)/k]; }) }); }
  const R = out.every(o => K ? o.hit > .7 : o.hit > .78 && o.even > .21 && o.same > .8) ? out.map(o => o.P) : null; rims.set(f, { K, R }); return R;
}
/* chỗ không được đụng tới theo các điểm trên mặt; jaw, wing: viền hàm và cánh mũi, để khối mặt còn nguyên */
function guard(faces, W, H, x0, y0, k, w, h, seg, hair, full) {
  const lens = new Float32Array(w*h); let glass = false, soft = 2; // lens: chỗ bị gọng hay mắt kính che
  const c = Shape.mk(w, h), x = ctxOf(c); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.lineJoin = x.lineCap = 'round';
  for (const f of faces) { const { P, fw } = Shape.frame(f, W, H); x.setTransform(k, 0, 0, k, -x0*k, -y0*k);
    const path = (L, shut) => { x.beginPath(); L.forEach((i, j) => j ? x.lineTo(...P[i]) : x.moveTo(...P[i])); if (shut) x.closePath(); }, off = (L, r, shut = true) => { x.fillStyle = x.strokeStyle = '#000'; path(L, shut); if (shut) x.fill(); x.lineWidth = fw*r*2; x.stroke(); };
    x.globalCompositeOperation = 'multiply'; x.strokeStyle = '#ff0'; path(JAW); x.lineWidth = fw*.11; x.stroke(); x.strokeStyle = '#f0f'; x.lineWidth = fw*.1; for (const L of WINGS) { path(L); x.stroke(); }
    x.fillStyle = '#f0f'; x.lineWidth = fw*.05; for (const L of [BLOCK, ...SOCKET]) { path(L, true); x.fill(); x.stroke(); } x.fillStyle = x.strokeStyle = '#ff0'; x.lineWidth = fw*.05; path(TIP, true); x.fill(); x.stroke(); soft = Math.max(soft, fw*k*.012);
    { const a = Shape.dist(P[1], P[234]), b = Shape.dist(P[1], P[454]), t = ramp(.4, .6, Math.abs(a-b)/(a+b || 1)); if (t > 0) { x.globalAlpha = t; path(FAR[a > b ? 1 : 0], true); x.fill(); x.stroke(); x.globalAlpha = 1; } } x.globalCompositeOperation = 'source-over'; // kênh B: viền hàm; kênh G: mũi và hốc mắt, chỉ cấm với cỡ nếp rộng; đáy mũi thì cấm mọi cỡ
    for (const L of EYES) off(L, .024); for (const L of LIDS) off(L, .008); for (const L of BROWS) off(L, .018); off(Shape.LIP_OUT, .014); off(NOSE, .02, false); for (const L of WINGS) off(L, .012, false);
    const K0 = Shape.glassesOf && Shape.glassesOf(f), K = K0 && K0.mask && K0.box ? K0 : null, R = K0 && (K0.off || K0.black) ? null : lenses(K, f, full); if (K || R) { glass = true; const c2 = Shape.mk(w, h), z = ctxOf(c2); z.setTransform(k, 0, 0, k, -x0*k, -y0*k); z.lineJoin = 'round';
      const ring = L => { z.beginPath(); L.forEach((p, j) => j ? z.lineTo(...p) : z.moveTo(...p)); z.closePath(); }; z.imageSmoothingQuality = 'high'; if (K) z.drawImage(K.mask, K.box[0]*W, K.box[1]*H, K.box[2]*W, K.box[3]*H);
      // mắt kính trong: da nhìn qua kính vẫn sửa được, chỉ giữ gọng
      if (R) { z.globalCompositeOperation = 'destination-out'; for (const L of R) { ring(L); z.fill(); }
        // phía ngoài vành chỉ còn càng kính, đã có phần xét màu giữ; vùng tìm kính ở đó hay lẫn cả nếp đuôi mắt
        const m = [[33, 133], [362, 263]].map(([a, b]) => [0, 1].map(q => (P[a][q]+P[b][q])/2)), v = [0, 1].map(q => (P[152][q]-P[10][q])*.6); z.globalCompositeOperation = 'destination-in'; ring([[m[0][0]-v[0], m[0][1]-v[1]], [m[1][0]-v[0], m[1][1]-v[1]], [m[1][0]+v[0], m[1][1]+v[1]], [m[0][0]+v[0], m[0][1]+v[1]]]); z.fill(); }
      const a = z.getImageData(0, 0, w, h).data; if (R) { z.globalCompositeOperation = 'source-over'; z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, w, h); z.setTransform(k, 0, 0, k, -x0*k, -y0*k); z.lineWidth = fw*.036; for (const L of R) { ring(L); z.stroke(); } }
      const b = R && z.getImageData(0, 0, w, h).data; for (let i = 0; i < w*h; i++) lens[i] = Math.max(lens[i], ramp(.72, .98, a[i*4+3]/255), b ? b[i*4+3]/255 : 0); c2.width = 0; } }
  const d = x.getImageData(0, 0, w, h).data, n = w*h, on = new Float32Array(n), jaw = new Float32Array(n), wing = new Float32Array(n); for (let i = 0; i < n; i++) { on[i] = d[i*4]/255*(1-lens[i]); jaw[i] = d[i*4+2]/255; wing[i] = d[i*4+1]/255; }
  // rìa mặt: bóng ở đây là khối mặt quay đi, nét rộng đứng riêng ở đây không phải nếp
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.setTransform(k, 0, 0, k, -x0*k, -y0*k); x.strokeStyle = '#000'; for (const f of faces) { const { P, fw } = Shape.frame(f, W, H); x.beginPath(); Shape.OVAL.forEach((i, j) => j ? x.lineTo(...P[i]) : x.moveTo(...P[i])); x.closePath(); x.lineWidth = fw*.17; x.stroke(); }
  const e = x.getImageData(0, 0, w, h).data, edge = new Float32Array(n); for (let i = 0; i < n; i++) edge[i] = e[i*4]/255;
  const cut = (m, fn) => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; const a = m.width/W, b = m.height/H; x.drawImage(m, x0*a, y0*b, w/k*a, h/k*b, 0, 0, w, h); const q = x.getImageData(0, 0, w, h).data; for (let i = 0; i < n; i++) on[i] *= fn(q, i*4); };
  if (hair && hair.width > 8) cut(hair, (q, i) => 1-ramp(60, 130, q[i])); if (seg && seg.width > 8) cut(seg, (q, i) => ramp(90, 170, q[i]));
  c.width = 0; return { on:box(on, w, h, 1, 1), jaw:box(jaw, w, h, soft), wing:box(wing, w, h, soft), lens, glass, edge };
}

/* full: ảnh đang có; ref: canvas chép ảnh khi chưa mờ nhăn, theo ô [x, y, w, h] => canvas; mask: nét quét (canvas phủ cả ảnh, alpha);
   area: khung của nét theo điểm ảnh full; r: bán kính cọ; amt: 0..1; back: trả lại; wipe: xoá hẳn nếp.
   Trả về { x, y, c, wr:true, sight } với c đặc ở chỗ có đổi, hoặc { none:lý do } */
/* xoá hẳn: bỏ cả nếp lẫn chênh lệch sáng tối hai bên nếp (ngấn cằm, nọng), thay bằng màu da chuyển đều từ mép này sang mép kia của nét quét.
   Hạt da giữ lại, riêng chỗ có nếp thì bỏ vì hạt ở đó chính là nếp. Trả về phần chênh lệch theo từng màu */
async function wipeOut(I, on, brush, w, h, unit, rest) {
  const n = w*h, hole = new Uint8Array(n), out = [], V = []; for (let i = 0; i < n; i++) if (brush[i] > .3 && on[i] > .45) { hole[i] = 1; V.push(i); } if (V.length < 12) return null;
  const wt = new Float32Array(n), off = spread(on.map(v => v > .85 ? 0 : 1), w, h, Math.max(3, Math.round(unit*.02))); let side = 0; // chỉ lấy màu ở da nằm hẳn bên trong, kẻo màu nền hay cổ áo lẫn vào
  for (let i = 0; i < n; i++) if (!hole[i] && off[i] < .05) { wt[i] = on[i]; if (brush[i] > .03) side++; } if (side < 12) return null; // quanh nét không có da để lấy màu
  const r = Math.max(2, Math.round(unit*.012)), sw = box(wt, w, h, r), near = new Uint8Array(n); for (const i of V) for (const q of [i-1, i+1, i-w, i+w]) if (q >= 0 && q < n && !hole[q] && off[q] < .05 && sw[q] > .02) near[q] = 1;
  const low = [], fine = new Float32Array(n);
  for (let c = 0; c < 3; c++) { const v = I[c], m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = v[i]*wt[i]; const e = box(m, w, h, r), u = new Float32Array(n), have = new Float32Array(n); for (let i = 0; i < n; i++) if (near[i]) { u[i] = e[i]/sw[i]; have[i] = 1; }
    // đoán trước bằng cách loang từ mép vào qua các bản nhỏ dần, rồi giải cho mượt hẳn
    const P = [[u, have, w, h]]; while (Math.min(P[P.length-1][2], P[P.length-1][3]) > 6) { const [a, b, x, y] = P[P.length-1], g = a.map((q, i) => q*b[i]), B = half(b, x, y), A = half(g, x, y); for (let i = 0; i < A.length; i++) if (B[i] > 0) { A[i] /= B[i]; B[i] = Math.min(1, B[i]*4); } P.push([A, B, halfW(x), halfW(y)]); }
    { const [a, b] = P[P.length-1]; let t = 0, k = 0; for (let i = 0; i < a.length; i++) { t += a[i]*b[i]; k += b[i]; } for (let i = 0; i < a.length; i++) a[i] = a[i]*b[i]+t/(k || 1)*(1-b[i]); }
    for (let j = P.length-2; j >= 0; j--) { const [a, b, x, y] = P[j], q = P[j+1], t = twice(q[0], q[2], q[3], x, y); for (let i = 0; i < a.length; i++) a[i] = a[i]*b[i]+t[i]*(1-b[i]); } const f = P[0][0];
    for (let t = 0; t < 140; t++) { if (rest && !(t & 15)) await rest(); for (let j = 0; j < V.length; j++) { const i = V[t & 1 ? V.length-1-j : j], x = i%w; let a = 0, k = 0; if (x && (hole[i-1] || near[i-1])) { a += f[i-1]; k++; } if (x < w-1 && (hole[i+1] || near[i+1])) { a += f[i+1]; k++; } if (i >= w && (hole[i-w] || near[i-w])) { a += f[i-w]; k++; } if (i < n-w && (hole[i+w] || near[i+w])) { a += f[i+w]; k++; } if (k) f[i] += (a/k-f[i])*1.85; } }
    const s = box(v, w, h, 2); low.push(s); out.push(f); for (let i = 0; i < n; i++) fine[i] += Math.abs(v[i]-s[i])/3; if (rest) await rest(); }
  // độ thô bình thường của da quanh đó; chỗ nào thô hơn hẳn là nếp
  const e = box(fine, w, h, 3), T = []; for (let i = 0; i < n; i += 2) if (wt[i] > .6 && sw[i] > .5) T.push(e[i]); T.sort((a, b) => a-b); const usual = Math.max(.002, T.length ? T[T.length*.4|0] : .004);
  return out.map((f, c) => { const o = new Float32Array(n); for (const i of V) { const g = Math.min(1, (usual*1.25/(e[i]+1e-5))**1.6); o[i] = (f[i]-low[c][i]-(1-g)*(I[c][i]-low[c][i]))*Math.min(1, (on[i]-.45)*4); } return box(o, w, h, 1, 1); });
}
async function run({ full, ref, mask, area, r, amt, back, wipe, faces, people, seg, hair, rest }) {
  const W = full.width, H = full.height, pad0 = r*.5, B = [Math.max(0, Math.floor(area[0]-pad0)), Math.max(0, Math.floor(area[1]-pad0)), Math.min(W, Math.ceil(area[2]+pad0)), Math.min(H, Math.ceil(area[3]+pad0))], bw = B[2]-B[0], bh = B[3]-B[1]; if (bw < 4 || bh < 4) return { none:'out' };
  // mặt gần nhất cho biết nếp to cỡ nào; không có mặt thì đoán theo cọ và cỡ ảnh
  let fw = 0, near = 1e9; for (const f of faces) { const q = Shape.frame(f, W, H), e = Math.hypot(q.P[1][0]-(B[0]+B[2])/2, q.P[1][1]-(B[1]+B[3])/2)/q.fw; if (e < near) { near = e; fw = q.fw; } }
  const m0 = Math.min(W, H); if (!fw || near > 3) fw = Math.max(m0*.3, Math.min(m0*.9, r*9));
  let k = Math.min(1, UNIT/fw); k = Math.min(k, Math.sqrt(MOST/((bw+2*MARGIN/k)*(bh+2*MARGIN/k)))); const e = MARGIN/k, x0 = Math.max(0, Math.floor(B[0]-e)), y0 = Math.max(0, Math.floor(B[1]-e)), x1 = Math.min(W, Math.ceil(B[2]+e)), y1 = Math.min(H, Math.ceil(B[3]+e)), w = Math.max(16, Math.round((x1-x0)*k)), h = Math.max(16, Math.round((y1-y0)*k)), n = w*h, kx = w/(x1-x0), ky = h/(y1-y0);
  const orig = ref([x0, y0, x1-x0, y1-y0]); // xoá hẳn thì ref là ảnh đang có, để các nét nối nhau liền lạc
  try {
    const shrink = (im, sx, sy, sw, sh) => { const c = Shape.mk(w, h), x = ctxOf(c); x.imageSmoothingQuality = 'high'; x.drawImage(im, sx, sy, sw, sh, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; c.width = 0; return d; };
    const mx = mask.width/W, my = mask.height/H, md = shrink(mask, x0*mx, y0*my, (x1-x0)*mx, (y1-y0)*my); let brush = new Float32Array(n); for (let i = 0; i < n; i++) brush[i] = md[i*4+3]/255; brush = box(brush, w, h, Math.max(1, r*k*.17));
    let C = null, why = '', sight = false; // sight: phần lớn nét quét bị kính che
    if (!back) {
      const d = shrink(orig, 0, 0, orig.width, orig.height); let I = [0, 1, 2].map(c => { const v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = d[i*4+c]/255; return v; });
      const seen = people && seg ? seg : null, g = guard(faces, W, H, x0, y0, k, w, h, seen, hair, full), on = g.on; if (rest) await rest();
      { let a = 0, b = 0; for (let i = 0; i < n; i++) { a += brush[i]; b += brush[i]*g.lens[i]; } sight = b > a*.5; }
      // màu da mẫu: giữa các điểm trong nét quét; điểm khác hẳn màu này không phải da
      const L = new Float32Array(n), T = []; for (let i = 0; i < n; i++) L[i] = .299*I[0][i]+.587*I[1][i]+.114*I[2][i]; for (let i = 0; i < n; i += 3) if (brush[i] > .4 && on[i] > .5) T.push(i); if (T.length < 12) { const cx = (B[0]+B[2])/2/W, cy = (B[1]+B[3])/2/H; return { none:sight ? 'glass' : 'skin' }; }
      const mid = fn => { const v = T.map(fn).sort((a, b) => a-b); return v[v.length>>1]; }, sum = i => I[0][i]+I[1][i]+I[2][i]+.04, cr = mid(i => (I[0][i]+.013)/sum(i)), cb = mid(i => (I[2][i]+.013)/sum(i)), gray = Math.abs(cr-1/3) < .012 && Math.abs(cb-1/3) < .012;
      const sure = seen || faces.length; // không thấy mặt thì khắt khe hơn, kẻo sửa nhầm lòng trắng mắt hay vải
      // không tách được người thì phải đúng tông da mới làm; ảnh đen trắng thì bỏ qua bước này
      if (!seen && !faces.length && !gray && !(cr > .345 && cr < .56 && cb < .335 && cb > .12)) return { none:'skin' };
      for (let i = 0; i < n; i++) if (on[i] > 0) { const s = sum(i), a = Math.hypot((I[0][i]+.013)/s-cr, (I[2][i]+.013)/s-cb); on[i] *= 1-ramp(sure ? wipe ? .05 : .07 : .045, sure ? wipe ? .085 : .13 : .08, a); }
      if (wipe) C = await wipeOut(I, on, brush, w, h, fw*k, rest); if (wipe && !C) return { none:sight ? 'glass' : 'skin' }; if (!wipe) {
      // mức sáng của da quanh từng điểm, tính hai lượt để tóc, lông mi, gọng kính không kéo xuống
      const hw = halfW(w), hh = halfW(h), Lh = half(L, w, h), wt = half(on, w, h); let lit = Lh; for (let t = 0; t < 2; t++) { const v = new Float32Array(hw*hh), u = new Float32Array(hw*hh); for (let i = 0; i < u.length; i++) { const z = wt[i]*(t ? ramp(.6, .8, Lh[i]/(lit[i]+.001)) : 1)+1e-5; u[i] = z; v[i] = Lh[i]*z; } const a = box(v, hw, hh, 8), b = box(u, hw, hh, 8); for (let i = 0; i < u.length; i++) a[i] /= b[i]; lit = a; } lit = twice(lit, hw, hh, w, h);
      const dark = new Float32Array(n); for (let i = 0; i < n; i++) dark[i] = on[i] > .02 ? 1-ramp(.42, .56, L[i]/(lit[i]+.001)) : 0; const wide = spread(dark, w, h, 2), much = box(dark, w, h, 9, 1);
      // gọng kim loại nhạt màu: ngả vàng hoặc xám hơn da ngay bên cạnh, còn nếp nhăn chỉ sẫm và ngả đỏ
      if (g.glass) { const V = I.map(v => box(v, w, h, 1, 1)), U = I.map(v => box(v, w, h, 9)), m = new Float32Array(n); for (let i = 0; i < n; i++) { const a = V[0][i]+V[1][i]+V[2][i]+.04, b = U[0][i]+U[1][i]+U[2][i]+.04; m[i] = Math.max(ramp(.01, .018, V[1][i]/a-U[1][i]/b), ramp(.014, .026, U[0][i]/b-V[0][i]/a)); } const t = spread(m, w, h, 2); for (let i = 0; i < n; i++) wide[i] = Math.max(wide[i], t[i]); }
      let ok = new Float32Array(n), src = new Float32Array(n); for (let i = 0; i < n; i++) { ok[i] = on[i]*(1-wide[i])*(1-ramp(.05, .14, much[i])); src[i] = ok[i]*ok[i]; }
      if (g.glass && !sight) { let a = 0, b = 0; for (let i = 0; i < n; i++) { a += brush[i]; b += brush[i]*Math.max(g.lens[i], on[i] > .02 ? Math.max(wide[i], ramp(.05, .14, much[i])) : 0); } sight = b > a*.5; }
      if (rest) await rest();
      // ba cỡ nếp: mảnh, vừa, rồi bóng của rãnh rộng (chỉ một phần)
      let Z = spread(brush.map(v => v > .02 ? 1 : 0), w, h, 1); { const o = box(Z, w, h, 20, 1); for (let i = 0; i < n; i++) Z[i] = Z[i] ? 2 : o[i] > 1e-4 ? 1 : 0; }
      if (rest) await rest(); let lw = w, lh = h; const sizes = [], sum3 = [0, 1, 2].map(() => new Float32Array(n)); let jaw = g.jaw, side = null, some = true; const long = Math.max(16, fw*k*.042); let fold = new Float32Array(n); // fold: chỗ đã thấy nếp ở cỡ nhỏ hơn
      for (let l = 0; l < 3 && some && Math.min(lw, lh) > 24; l++) { const rel = 3*2**l/(fw*k), q = [1, .95, .55][l]*(1-ramp(.02, .05, rel)); if (q > .02) { const by = l ? fold.map(v => ramp(.3, .8, v)) : null, okl = ok.map((v, i) => v*jaw[i]*(l > 1 ? by[i] : 1)), // cỡ rộng nhất chỉ sửa sát bên nếp đã thấy, để khối mặt và sáng tối tự nhiên còn nguyên
          D = tight(I, okl, src, Z, lw, lh, q, Math.max(8, long/2**l), [g.wing, side, null][l], by);
          if (l && !D) some = false;
          if (D && l > 1) for (let i = 0; i < fold.length; i++) { const v = .299*D[0][i]+.587*D[1][i]+.114*D[2][i]; if (v > .03) for (const c of D) c[i] *= .03/v; } // bóng rộng chỉ được sáng thêm một chút
          if (D) { for (let i = 0; i < fold.length; i++) fold[i] = Math.max(fold[i], D.seen[i]*okl[i]); I = I.map((v, c) => { const o = new Float32Array(v.length); for (let i = 0; i < v.length; i++) o[i] = v[i]+D[c][i]; return o; }); let U = D; for (let j = l-1; j >= 0; j--) { const [a, b] = sizes[j], [p, s] = j === l-1 ? [lw, lh] : sizes[j+1]; U = U.map(v => twice(v, p, s, a, b)); } for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) sum3[c][i] += U[c][i]; } }
        sizes.push([lw, lh]); if (rest) await rest(); I = I.map(v => half(v, lw, lh)); ok = half(ok, lw, lh); src = half(src, lw, lh); if (!l) side = half(g.wing.map((v, i) => v*g.edge[i]), lw, lh); jaw = half(l ? jaw : jaw.map((v, i) => v*g.wing[i]), lw, lh); fold = spread(half(fold, lw, lh), halfW(lw), halfW(lh), 2); { const W2 = halfW(lw), H2 = halfW(lh), o = new Float32Array(W2*H2); for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const p = (y >> 1)*W2+(x >> 1); if (Z[y*lw+x] > o[p]) o[p] = Z[y*lw+x]; } Z = spread(o, W2, H2, 4); } lw = halfW(lw); lh = halfW(lh); if (rest) await rest(); }
      C = sum3; } else for (const v of C) for (let i = 0; i < n; i++) v[i] *= 255;
      if (!wipe) for (let i = 0; i < n; i++) { const t = Math.min(1, on[i]*1.5)*.95; for (let c = 0; c < 3; c++) C[c][i] *= t*255; }
      why = sight ? 'glass' : 'smooth';
    }
    // cỡ thật: cộng phần chênh lệch vào ảnh gốc rồi trộn theo cọ; chỉ ghi điểm có đổi
    if (rest) await rest(); const cur = Shape.mk(bw, bh), cx = ctxOf(cur); cx.drawImage(full, -B[0], -B[1]); const a = cx.getImageData(0, 0, bw, bh), A = a.data, O = ctxOf(orig).getImageData(B[0]-x0, B[1]-y0, bw, bh).data; let l = bw, u = bh, rr = -1, b = -1, more = 0; // more: chỗ đổi nhiều nhất
    for (let y = 0; y < bh; y++) { if (rest && !(y & 127)) await rest(); const fy = Math.max(0, Math.min(h-1.001, (y+B[1]-y0+.5)*ky-.5)), j = fy|0, v = fy-j;
      for (let x = 0; x < bw; x++) { const o = (y*bw+x)*4, fx = Math.max(0, Math.min(w-1.001, (x+B[0]-x0+.5)*kx-.5)), i = fx|0, t = fx-i, p = j*w+i, w3 = t*v, w1 = t-w3, w2 = v-w3, w0 = 1-t-w2; let s = (brush[p]*w0+brush[p+1]*w1+brush[p+w]*w2+brush[p+w+1]*w3); s = ramp(.04, .8, s); if (s <= 0) { A[o+3] = 0; continue; }
        let hit = false; for (let c = 0; c < 3; c++) { const D = C && C[c], to = O[o+c]+(D ? D[p]*w0+D[p+1]*w1+D[p+w]*w2+D[p+w+1]*w3 : 0), now = A[o+c]; if (C && Math.abs(to-O[o+c]) < .5) continue; const z = Math.max(0, Math.min(255, Math.round(now+(to-now)*s*(C ? amt : 1)))); if (z !== now) { more = Math.max(more, Math.abs(z-now)); A[o+c] = z; hit = true; } }
        if (hit) { A[o+3] = 255; if (x < l) l = x; if (x > rr) rr = x; if (y < u) u = y; if (y > b) b = y; } else A[o+3] = 0; } }
    if (rr < 0 || (!back && more < 2)) { cur.width = 0; return { none:back ? 'back' : why }; }
    const c = Shape.mk(rr-l+1, b-u+1); ctxOf(c).putImageData(a, -l, -u); cur.width = 0; return { x:B[0]+l, y:B[1]+u, c, bg:false, hole:null, wr:true, wipe:!!wipe, sight };
  } finally { orig.width = 0; }
}
/* chạy thử trên một ô nhỏ để lần chạm đầu tiên khỏi khựng; gọi lúc mở mục */
let ready = 0;
function warm() {
  if (ready) return; ready = 1; const w = 128, n = w*w, I = [0, 1, 2].map(() => Float32Array.from({ length:n }, (_, i) => .6+.02*Math.sin(i*7.3)-(Math.abs((i/w|0)-64) < 2 ? .15 : 0))), one = new Float32Array(n).fill(1), Z = one.map((_, i) => Math.hypot(i%w-64, (i/w|0)-64) < 44 ? 2 : 0);
  const go = k => { try { level(I, one, one, Z, w, w, 1, 24, one); } catch { return; } if (k) setTimeout(go, 30, k-1); }; setTimeout(go, 200, 4);
}
window.Lines = { run, warm };
})();
