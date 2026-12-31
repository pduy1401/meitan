/* Cỡ bàn tay: từ 21 điểm của mỗi bàn tay thành một trường dịch chuyển liền mạch, cộng chung vào trường viền mặt (warp.edge)
   nên khoá nền, xoá vật, bản xem trước và bản lưu đều dùng lại đường nắn sẵn có.
   Tính theo từng hướng nhìn từ cổ tay: R là tầm với của bàn tay ở hướng đó. Trong R thì co giãn đều quanh cổ tay, ngoài R tắt dần;
   độ dời chỉ dọc theo tia nên chỉ cần giữ độ dốc dọc tia là không bao giờ gập. */
(function () {
'use strict';
const SMALL = .17, BIG = .15, N = 120, REACH = 2, PEAK = 4/3, STEEP = .66, TAU = Math.PI*2; // REACH: vùng tắt dần rộng tới mấy lần R
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[5,9],[9,10],[10,11],[11,12],[0,13],[9,13],[13,14],[14,15],[15,16],[0,17],[13,17],[17,18],[18,19],[19,20]];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), hyp = Math.hypot, smooth = (a, b, x) => { const t = clamp((x-a)/(b-a), 0, 1); return t*t*(3-2*t); };
const mean = L => [0, 1].map(k => L.reduce((s, p) => s+p[k], 0)/L.length);
/* từ mức thanh kéo (-1..1) ra hệ số lấy mẫu: ảnh kết quả ở p lấy màu tại p + K(p - cổ tay) */
const gain = v => 1/(1+(v < 0 ? SMALL : BIG)*clamp(v, -1, 1))-1;

/* tâm lòng bàn tay, theo 0..1 của ảnh: dùng để nhớ mức riêng của từng tay */
const center = H => mean([0, 5, 9, 13, 17].map(i => H[i]));
function box(H) { const X = H.map(p => p[0]), Y = H.map(p => p[1]), x = Math.min(...X), y = Math.min(...Y); return [x, y, Math.max(...X)-x, Math.max(...Y)-y]; }

function shape(H, w, h) {
  const P = H.map(p => [p[0]*w, p[1]*h]), m = mean([5, 9, 13, 17].map(i => P[i])), al = hyp(m[0]-P[0][0], m[1]-P[0][1]), pw = hyp(P[5][0]-P[17][0], P[5][1]-P[17][1]), sz = Math.max(al, pw*1.1, 1);
  const u = al > 1e-6 ? [(m[0]-P[0][0])/al, (m[1]-P[0][1])/al] : [0, 1], c = [P[0][0]-u[0]*sz*.08, P[0][1]-u[1]*sz*.08];
  const dots = []; for (const [a, b] of BONES) for (let i = 0; i <= 4; i++) { const t = i/4; dots.push([P[a][0]+(P[b][0]-P[a][0])*t, P[a][1]+(P[b][1]-P[a][1])*t, sz*.14]); }
  dots.push([P[0][0], P[0][1], sz*.3], [P[1][0], P[1][1], sz*.18]);
  return { c, u, sz, dots, point:smooth(.62, .32, al/Math.max(pw, 1e-6)) }; // point: tay chỉ thẳng vào ống kính, cẳng tay khuất sau bàn tay
}
/* xa nhất (far) hay gần nhất mà tia từ c gặp các chấm tròn, theo N hướng */
function rays(c, dots, far) {
  const R = new Float64Array(N).fill(far ? 0 : Infinity);
  for (const [x, y, q] of dots) { const X = x-c[0], Y = y-c[1], r = hyp(X, Y), a = Math.atan2(Y, X);
    for (let i = 0; i < N; i++) { const d = i/N*TAU-a, s = r*Math.sin(d), g = q*q-s*s; if (g < 0) continue; const e = r*Math.cos(d), t = e+Math.sqrt(g); if (t <= 0) continue; if (far) R[i] = Math.max(R[i], t); else R[i] = Math.min(R[i], Math.max(0, e-Math.sqrt(g))); } }
  return R;
}
function wall(c, Q) { // như trên, với đường viền khép kín; cổ tay nằm bên trong thì là 0
  const R = new Float64Array(N).fill(Infinity);
  for (let i = 0; i < N; i++) { const a = i/N*TAU, X = Math.cos(a), Y = Math.sin(a); let n = 0;
    for (let j = 0; j < Q.length; j++) { const p = Q[j], q = Q[(j+1)%Q.length], ax = p[0]-c[0], ay = p[1]-c[1], bx = q[0]-p[0], by = q[1]-p[1], z = X*by-Y*bx; if (Math.abs(z) < 1e-9) continue; const t = (ax*by-ay*bx)/z, s = (ax*Y-ay*X)/z; if (t > 0 && s >= 0 && s < 1) { n++; R[i] = Math.min(R[i], t); } }
    if (n%2) R[i] = 0; }
  return R;
}
const span = (A, k, f) => A.map((_, i) => { let v = A[i]; for (let j = -k; j <= k; j++) v = f(v, A[(i+j+N)%N]); return v; });
const blur = (A, sg) => { const k = Math.ceil(sg*2.5), W = []; let t = 0; for (let j = -k; j <= k; j++) { const g = Math.exp(-j*j/(2*sg*sg)); W.push(g); t += g; } return A.map((_, i) => { let v = 0; for (let j = -k; j <= k; j++) v += A[(i+j+N)%N]*W[j+k]; return v/t; }); };
const reach = S => { let R = rays(S.c, S.dots, true).map(r => Math.max(r, S.sz*.7)); R = span(span(R, 4, Math.max), 4, Math.min); return blur(span(R, 6, Math.max).map(Math.log), 5).map(Math.exp); }; // lấp kẽ giữa các ngón, nới ra hai bên rồi làm mềm rộng để đường may, hàng rào cạnh tay cong êm chứ không gãy

/* mỗi hướng chỉnh được tối đa bao nhiêu; cả bàn tay theo cùng một mức mà phần lớn các ngón chịu được, nên không bị méo.
   Mức đó quá nhỏ thì thôi cả bàn tay, kẻo ngón đứng yên mà nền bên cạnh lại xô lệch */
function room(S, k0, D) {
  const { R } = S, top = Math.abs(gain(k0 > 0 ? -1 : 1)), at = (i, k) => { const r = R[i]/(1+k0*k), q = Math.min(REACH, D[i]/r); return q > 1 && k*PEAK/Math.log(q) <= STEEP; };
  const cap = R.map((_, i) => { if (at(i, top)) return top; let lo = 0, hi = top; for (let n = 0; n < 12; n++) { const m = (lo+hi)/2; if (at(i, m)) lo = m; else hi = m; } return lo; });
  const f = [...cap].filter((_, i) => Math.cos(i/N*TAU)*S.u[0]+Math.sin(i/N*TAU)*S.u[1] > .5).sort((a, b) => a-b), c = f[f.length>>2];
  return { cap, hold:c*smooth(.15, .45, c/top), low:c < top*.6 };
}
/* K, a, b theo từng hướng; gặp mặt, tay khác hay mép ảnh thì vùng tắt dừng trước đó */
function plan(S, K, D, { cap, hold }, F) {
  const { R } = S, k0 = Math.sign(K), k1 = cap.map(c => Math.min(Math.abs(K), c, hold)), least = blur(span(k1, 4, Math.min), 1.8), k = least.map((v, i) => k0*Math.min(v, k1[i]));
  const a = R.map((r, i) => Math.min(r/(1+k[i]), D[i]*.6)), b = a.map((r, i) => Math.max(1e-3, Math.min(r*REACH, D[i])));
  if (F) for (let i = 0; i < N; i++) if (F.e[i] > .01) { const hi = Math.min(b[i]*(1+.35*F.e[i]), D[i], Math.max(b[i], F.far[i])); a[i] = Math.max(a[i], hi/REACH); b[i] = Math.max(b[i], hi); } return { k, a, b };
}
/* từ c theo từng hướng, tới đâu thì ra khỏi ảnh */
const border = (c, w, h) => Float64Array.from({ length:N }, (_, i) => { const X = Math.cos(i/N*TAU), Y = Math.sin(i/N*TAU), far = (p, d, n) => Math.abs(d) < 1e-9 ? Infinity : ((d > 0 ? n : 0)-p)/d; const t = Math.min(far(c[0], X, w), far(c[1], Y, h)); return t > 0 ? t : Infinity; });
/* chỗ không được đụng tới, nhìn từ bàn tay i */
function guard(L, i, vals, faces, w, h, edge = vals[i] < 0) {
  let D = new Float64Array(N).fill(Infinity); const c = L[i].c, low = (A, half) => { for (let n = 0; n < N; n++) { const r = L[i].R[n], v = half && A[n] > r ? r+(A[n]-r)*.5 : A[n]; D[n] = Math.min(D[n], v); } };
  for (const f of faces) low(wall(c, Shape.OVAL.map(j => [f[j][0]*w, f[j][1]*h]))); L.forEach((o, j) => { if (j !== i) low(rays(c, o.dots, false), vals[j] !== 0); }); // hai tay cùng chỉnh thì mỗi bên một nửa khoảng trống
  if (edge) low(border(c, w, h)); // thu nhỏ thì lấy màu ở phía ngoài: không được lấy quá mép ảnh, kẻo da và ngón bị kéo sọc
  // chỗ bị chặn chuyển dần sang chỗ trống, kẻo hai hướng kề nhau lệch hẳn nhau; vẫn không bao giờ vượt quá D
  const T = L[i].R.map(r => r*REACH), cap = blur(span(T.map((t, n) => Math.min(1, D[n]/t)), 7, Math.min), 2.6); return cap.map((q, n) => q > .999 ? Infinity : q*T[n]);
}
/* hướng nào ra tới khung cảnh mà nền đang khoá thì phần khoá nền tự tắt độ dời sát viền tay: giữ nguyên độ dời ở đó cho nó tắt một lần, hai lần chồng nhau sẽ kéo sọc.
   far: đi tiếp mà gặp lại người (thân, chân) thì phải tắt xong trước đó */
function open(S, dist, w, h) {
  const e = new Float64Array(N), far = new Float64Array(N).fill(Infinity); if (!dist) return { e, far };
  const out = (x, y) => { const i = clamp(x/w*dist.w|0, 0, dist.w-1), j = clamp(y/h*dist.h|0, 0, dist.h-1); return dist.data[(j*dist.w+i)*2] > .004; };
  for (let i = 0; i < N; i++) { const X = Math.cos(i/N*TAU), Y = Math.sin(i/N*TAU), r = S.R[i]; let n = 0, m = 0; for (let t = 1.05; t < 3.6; t += .05) { const o = out(S.c[0]+X*r*t, S.c[1]+Y*r*t); if (t < 1.65) { n++; if (o) m++; } else if (!o) { far[i] = r*t; break; } } e[i] = smooth(.6, .95, m/n); }
  return { e:blur(e, 3), far:span(far, 3, Math.min) };
}
const ready = (hands, w, h) => hands.map(H => { const S = shape(H, w, h); S.R = reach(S); return S; });
/* tay nào phần lớn không thu nhỏ được: 'near' là sát mặt hay sát tay kia, 'edge' là sát mép ảnh, '' là chỉnh được */
function tight(hands, faces, w, h) {
  const L = ready(hands, w, h), Z = hands.map(() => 0);
  return L.map((S, i) => room(S, 1, guard(L, i, Z, faces, w, h)).low ? 'near' : room(S, 1, guard(L, i, Z, faces, w, h, true)).low ? 'edge' : '');
}
/* ảnh tách người bỏ sót bàn tay này: phần lớn các điểm trong khung nằm ngoài người */
function lost(H, D) { let n = 0, m = 0; for (const [x, y] of H) if (x >= 0 && y >= 0 && x < 1 && y < 1) { n++; if (D.data[((y*D.h|0)*D.w+(x*D.w|0))*2] > .008) m++; } return n > 0 && m > n*.3; }
/* tô hình bàn tay lên ảnh tách người */
function stamp(x, H, w, h) { for (const [a, b, r] of shape(H, w, h).dots) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } }

const LEAD = 1/4; // đoạn vào và ra của dốc tắt dần
const fall = u => { if (u <= 0) return 1; if (u >= 1) return 0; const m = 1/(1-LEAD); return u < LEAD ? 1-m*u*u/(2*LEAD) : u > 1-LEAD ? m*(1-u)*(1-u)/(2*LEAD) : 1-m*(u-LEAD/2); };
let last = {}, prep = {};
const same = (A, B) => A.length === B.length && A.every((f, i) => f === B[i]);
/* phần không phụ thuộc mức kéo: hình bàn tay, vật cản, lưới, góc và khoảng cách của từng ô. Giữ lại để kéo thanh cho nhẹ */
function setup(hands, vals, faces, edge, w, h, dist) {
  const key = JSON.stringify([vals.map(Math.sign), (w/h).toFixed(3)]); if (prep.hands === hands && prep.dist === dist && prep.edge === edge && prep.key === key && same(prep.faces, faces)) return prep;
  // tính trên khung cạnh dài 1000 để bản xem trước và bản lưu ra cùng một trường
  const z = 1000/Math.max(w, h), W = w*z, H = h*z, L = ready(hands, W, H), least = Math.min(...L.filter((_, i) => vals[i]).map(S => S.sz)), G = clamp(Math.ceil(18*1000/least/64)*64, 256, 512);
  let gw = Math.max(8, Math.round(G*W/1000)), gh = Math.max(8, Math.round(G*H/1000)), base;
  if (edge && edge.w >= gw) { gw = edge.w; gh = edge.h; base = edge.data; }
  else { base = new Float32Array(gw*gh*2); if (edge) { const E = edge.data, ew = edge.w, eh = edge.h; for (let y = 0, o = 0; y < gh; y++) for (let x = 0; x < gw; x++, o += 2) { const X = clamp((x+.5)/gw*ew-.5, 0, ew-1), Y = clamp((y+.5)/gh*eh-.5, 0, eh-1), i = X|0, j = Y|0, a = X-i, b = Y-j, p = (j*ew+i)*2, r = i+1 < ew ? 2 : 0, d = j+1 < eh ? ew*2 : 0; for (let k = 0; k < 2; k++) base[o+k] = (E[p+k]*(1-a)+E[p+r+k]*a)*(1-b)+(E[p+d+k]*(1-a)+E[p+d+r+k]*a)*b; } } }
  L.forEach((S, i) => { if (!vals[i]) return; const { c } = S; S.D = guard(L, i, vals, faces, W, H); S.room = room(S, -Math.sign(vals[i]), S.D); S.F = open(S, dist, W, H);
    const pad = Math.max(...S.R)*REACH*1.35+80, x0 = Math.max(0, Math.floor((c[0]-pad)/W*gw)), x1 = Math.min(gw-1, Math.ceil((c[0]+pad)/W*gw)), y0 = Math.max(0, Math.floor((c[1]-pad)/H*gh)), y1 = Math.min(gh-1, Math.ceil((c[1]+pad)/H*gh)), n = Math.max(0, x1-x0+1)*Math.max(0, y1-y0+1), T = new Float32Array(n), Q = new Float32Array(n);
    for (let y = y0, j = 0; y <= y1; y++) for (let x = x0; x <= x1; x++, j++) { const o = (y*gw+x)*2, X = ((x+.5)/gw+base[o])*W-c[0], Y = ((y+.5)/gh+base[o+1])*H-c[1]; Q[j] = Math.log(Math.max(1e-6, hyp(X, Y))); T[j] = (Math.atan2(Y, X)/TAU+1)*N; }
    S.cells = { x0, x1, y0, y1, T, Q }; });
  return prep = { hands, dist, edge, key, faces, L, W, H, gw, gh, base };
}
/* edge: trường viền mặt hiện có (có thể null). dist: khoảng cách tới người, chỉ đưa vào khi nền đang khoá. Không tay nào chỉnh thì trả lại đúng trường đó */
function field(hands, vals, faces, edge, w, h, dist = null) {
  if (!hands.length || !vals.some(Boolean)) return edge;
  const key = JSON.stringify([vals, (w/h).toFixed(3)]); if (last.hands === hands && last.dist === dist && last.edge === edge && last.key === key && same(last.faces, faces)) return last.out;
  const { L, W, H, gw, gh, base } = setup(hands, vals, faces, edge, w, h, dist), data = base.slice();
  // nối tiếp từng phép nắn chứ không cộng dồn, nên hai tay sát nhau hay tay gần mặt cũng không gập
  L.forEach((S, i) => { if (!vals[i] || !S.room.hold) return; const { c, u, sz } = S, { x0, x1, y0, y1, T, Q } = S.cells, { k, a, b } = plan(S, gain(vals[i]), S.D, S.room, S.F), far = Math.log(Math.max(...b));
    for (let y = y0, j = 0; y <= y1; y++) for (let x = x0; x <= x1; x++, j++) { const o = (y*gw+x)*2, moved = data[o] !== base[o] || data[o+1] !== base[o+1]; if (!moved && Q[j] >= far) continue;
      const X = ((x+.5)/gw+data[o])*W-c[0], Y = ((y+.5)/gh+data[o+1])*H-c[1], g = moved ? Math.log(Math.max(1e-6, hyp(X, Y))) : Q[j]; if (g >= far) continue;
      const t = moved ? (Math.atan2(Y, X)/TAU+1)*N : T[j], n = Math.floor(t), f = t-n, p = n%N, q = (n+1)%N, lo = Math.log(a[p]*(1-f)+a[q]*f), hi = Math.log(b[p]*(1-f)+b[q]*f); if (g >= hi) continue;
      // thu dần từ cẳng tay vào lòng bàn tay để cổ tay không bị thắt lại
      const s = (X*u[0]+Y*u[1])/sz, m = (k[p]*(1-f)+k[q]*f)*(g <= lo ? 1 : fall((g-lo)/(hi-lo)))*(S.point+(1-S.point)*smooth(-.6, .7, s)); data[o] += X*m/W; data[o+1] += Y*m/H; } });
  const out = { w:gw, h:gh, data }; last = { hands, dist, edge, key, faces, out }; return out;
}
window.Hands = { field, tight, lost, stamp, center, box, gain };
})();
