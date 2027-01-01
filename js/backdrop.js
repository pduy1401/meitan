/* Phông nền để ghép sau người: phông studio và cảnh đã xoá phông. Vẽ hết bằng mã, không dùng tệp ảnh, không dùng ctx.filter (Safari thiếu).
   Cách làm: dựng ở cỡ nhỏ bằng số thực trong không gian sáng tuyến tính, làm nhoè kiểu ống kính (đĩa tròn), rồi phóng mượt lên cỡ thật kèm nhiễu rất nhẹ để không bị sọc màu. */
(function () {
'use strict';
const COLORS = [['Trắng','#ffffff'],['Xanh ảnh thẻ','#3d8bd4'],['Xanh nhạt','#a9d0f0'],['Xanh đậm','#1f4e96'],['Đỏ','#c8202d'],['Xám nhạt','#dfe1e4'],['Xám','#9da0a6'],['Kem','#f4ead9'],['Hồng nhạt','#f6d5da'],['Xanh bạc hà','#cfe6dc']];
const PAD = 26, TAU = Math.PI*2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a+(b-a)*t, step = (a, b, v) => { const t = clamp((v-a)/(b-a), 0, 1); return t*t*(3-2*t); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const LIN = new Float32Array(256).map((_, i) => { const v = i/255; return v <= .04045 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); }), lin = h => [1,3,5].map(i => LIN[parseInt(h.slice(i, i+2), 16)]);
/* sáng tuyến tính → 0..255, vùng quá sáng uốn nhẹ thay vì cháy bệt; bảng tra cho nhanh */
const TN = 4096, TONE = new Float32Array(TN+2).map((_, i) => { let v = i/TN*4; if (v > .72) v = .72+.28*(1-Math.exp(-(v-.72)/.28)); return clamp(255*(v <= .0031308 ? v*12.92 : 1.055*Math.pow(v, 1/2.4)-.055), 2.5, 252.5); });
const tone = v => { const q = clamp(v, 0, 3.999)*TN/4, i = q|0; return TONE[i]+(TONE[i+1]-TONE[i])*(q-i); };
/* số ngẫu nhiên có hạt giống: gọi lại lúc nào cũng ra đúng một hình */
const rnd = s => () => { s = s+0x6D2B79F5|0; let t = Math.imul(s^s>>>15, 1|s); t = t+Math.imul(t^t>>>7, 61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const PERM = (() => { const r = rnd(77), p = new Float32Array(65536); for (let i = 0; i < 65536; i++) p[i] = r()*2-1; return p; })();
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x-i, v = y-j; u = u*u*u*(u*(u*6-15)+10); v = v*v*v*(v*(v*6-15)+10); const a = (i&255)+(j&255)*256, b = (i+1&255)+(j&255)*256, c = (i&255)+(j+1&255)*256, d = (i+1&255)+(j+1&255)*256; return mix(mix(PERM[a], PERM[b], u), mix(PERM[c], PERM[d], u), v); };
const fbm = (x, y, n) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a*noise(x, y); const X = x*1.6+y*1.2+17.3; y = y*1.6-x*1.2+9.1; x = X; a *= .5; } return s; };

/* ---------- khung vẽ nhỏ: gốc ở giữa, 1 đơn vị = cạnh ngắn, nên khung dài ra thì cảnh rộng thêm chứ không méo ---------- */
function frame(w, h, short) { const u = Math.max(Math.min(w, h), Math.max(w, h)/3), s = short/u; return { W:Math.max(8, Math.round(w*s)), H:Math.max(8, Math.round(h*s)), S:short, w, h }; }
/* một lớp vẽ bằng canvas rồi đổi sang số thực; f.W, f.H chưa kể lề */
function layer(f, paint, back) {
  const W = f.W+2*PAD, H = f.H+2*PAD, c = mk(W, H), x = c.getContext('2d', { willReadFrequently:true }), X = W/2/f.S, Y = H/2/f.S;
  if (back) { x.fillStyle = back; x.fillRect(0, 0, W, H); } x.setTransform(f.S, 0, 0, f.S, W/2, H/2); paint(x, X, Y);
  const D = x.getImageData(0, 0, W, H).data, F = new Float32Array(W*H*4); c.width = 0;
  for (let i = 0; i < F.length; i += 4) { const a = D[i+3]/255; F[i] = LIN[D[i]]*a; F[i+1] = LIN[D[i+1]]*a; F[i+2] = LIN[D[i+2]]*a; F[i+3] = a; }
  return F;
}
/* chỗ gần trắng thành nguồn sáng thật, nhoè ra mới thành đốm như ống kính */
function glow(F, k, from = .8) { for (let i = 0; i < F.length; i += 4) { const l = Math.max(F[i], F[i+1]*.95); if (l > from) { const g = 1+k*Math.pow((l-from)/(1-from), 2); F[i] *= g; F[i+1] *= g; F[i+2] *= g; } } return F; }
/* nhoè đĩa tròn bán kính r (điểm ảnh nhỏ): cộng dồn theo hàng nên không phụ thuộc r bình phương */
function lens(f, F, r) {
  const W = f.W+2*PAD, H = f.H+2*PAD;
  if (r < 7.5) return disc(F, W, H, r);
  // nhoè nhiều thì làm ở nửa cỡ, nhanh gấp mấy lần mà mắt không thấy khác
  const w = W+1>>1, h = H+1>>1, S = new Float32Array(w*h*4), O = new Float32Array(F.length);
  for (let y = 0; y < h; y++) { const a = Math.min(H-1, 2*y)*W, b = Math.min(H-1, 2*y+1)*W; for (let x = 0, o = y*w*4; x < w; x++) { const u = Math.min(W-1, 2*x), v = Math.min(W-1, 2*x+1); for (let k = 0; k < 4; k++) S[o++] = (F[(a+u)*4+k]+F[(a+v)*4+k]+F[(b+u)*4+k]+F[(b+v)*4+k])/4; } }
  const B = disc(S, w, h, r/2);
  for (let y = 0, o = 0; y < H; y++) { const q = clamp(y/2-.25, 0, h-1), j = q|0, t = q-j, a = j*w, b = Math.min(h-1, j+1)*w; for (let x = 0; x < W; x++) { const p = clamp(x/2-.25, 0, w-1), i = p|0, u = p-i, e = Math.min(w-1, i+1), A = (a+i)*4, C = (a+e)*4, D = (b+i)*4, E = (b+e)*4; for (let k = 0; k < 4; k++) O[o++] = (B[A+k]*(1-u)+B[C+k]*u)*(1-t)+(B[D+k]*(1-u)+B[E+k]*u)*t; } }
  return O;
}
function disc(F, W, H, r) {
  const R = Math.ceil(r), n = W+2*R+3, P = new Float64Array(n*4*H), O = new Float32Array(F.length);
  for (let y = 0; y < H; y++) { let a = 0, b = 0, c = 0, d = 0, o = y*n*4; for (let i = 0; i < n-1; i++) { const q = (y*W+clamp(i-R-1, 0, W-1))*4; a += F[q]; b += F[q+1]; c += F[q+2]; d += F[q+3]; o += 4; P[o] = a; P[o+1] = b; P[o+2] = c; P[o+3] = d; } }
  let A = 0; const L = []; for (let k = -R; k <= R; k++) { const q = r*r-k*k; if (q <= 0) continue; const m = Math.sqrt(q)+.5; L.push([k, m]); A += 2*m; } A = 1/A;
  for (let y = 0; y < H; y++) for (const [k, m] of L) {
    // mép phải: x+.5+m, mép trái: x+.5-m, có phần lẻ cho đĩa tròn đều
    const row = clamp(y+k, 0, H-1)*n*4, e = R+1+.5+m, g = R+1+.5-m, ei = Math.floor(e), gi = Math.floor(g), ef = (e-ei)*A, gf = (g-gi)*A, e0 = A-ef, g0 = A-gf; let p = row+ei*4, q = row+gi*4, o = y*W*4;
    for (let x = 0; x < W*4; x++, p++, q++, o++) O[o] += P[p]*e0+P[p+4]*ef-P[q]*g0-P[q+4]*gf;
  }
  return O;
}
/* đặt lớp gần (đã nhân độ đục) lên lớp xa */
function over(A, B) { for (let i = 0; i < A.length; i += 4) { const t = 1-B[i+3]; A[i] = A[i]*t+B[i]; A[i+1] = A[i+1]*t+B[i+1]; A[i+2] = A[i+2]*t+B[i+2]; } return A; }
/* đốm sáng cộng thẳng vào lớp: tâm, bán kính theo đơn vị, màu tuyến tính, viền hơi sáng như ống kính thật */
function spot(f, F, x, y, r, c, rim = .35, sq = 1) {
  const W = f.W+2*PAD, H = f.H+2*PAD, X = W/2+x*f.S, Y = H/2+y*f.S, R = r*f.S, x0 = Math.max(0, Math.floor(X-R-2)), x1 = Math.min(W-1, Math.ceil(X+R+2)), y0 = Math.max(0, Math.floor(Y-R*sq-2)), y1 = Math.min(H-1, Math.ceil(Y+R*sq+2));
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = Math.hypot(i+.5-X, (j+.5-Y)/sq), a = sq > 1 ? step(R, 0, d) : clamp((R-d)/1.8+.5, 0, 1); if (!a) continue; const t = d/R, g = a*(1-rim+rim*t*t*t*t), o = (j*W+i)*4; F[o] += c[0]*g; F[o+1] += c[1]*g; F[o+2] += c[2]*g; }
}
/* bỏ lề, nhân ánh sáng chung, đổi sang 0..255 */
function develop(f, F, light) {
  const W = f.W+2*PAD, O = new Float32Array(f.W*f.H*3), S = f.S;
  for (let y = 0, o = 0; y < f.H; y++) for (let x = 0; x < f.W; x++, o += 3) { const i = ((y+PAD)*W+x+PAD)*4, l = light ? light((x+.5-f.W/2)/S, (y+.5-f.H/2)/S) : 1; O[o] = tone(F[i]*l); O[o+1] = tone(F[i+1]*l); O[o+2] = tone(F[i+2]*l); }
  return O;
}
/* phông tính thẳng từng điểm: fn(x, y, out) trả màu tuyến tính */
function solid(f, fn) { const O = new Float32Array(f.W*f.H*3), c = [0, 0, 0]; for (let y = 0, o = 0; y < f.H; y++) for (let x = 0; x < f.W; x++, o += 3) { fn((x+.5-f.W/2)/f.S, (y+.5-f.H/2)/f.S, c); O[o] = tone(c[0]); O[o+1] = tone(c[1]); O[o+2] = tone(c[2]); } return O; }

/* phông có bề mặt gồ ghề: tính độ cao một lần rồi lấy độ dốc; fn(x, y, cao, dốc ngang, dốc dọc, màu ra) */
function relief(f, hgt, fn) {
  const { W, H, S } = f, n = W+2, M = new Float32Array(n*(H+2)); for (let y = 0, o = 0; y < H+2; y++) for (let x = 0; x < n; x++) M[o++] = hgt((x-.5-W/2)/S, (y-.5-H/2)/S);
  let o = n+1, i = 0; return solid(f, (x, y, c) => { fn(x, y, M[o], (M[o+1]-M[o-1])*S/2, (M[o+n]-M[o-n])*S/2, c); o++; if (++i === W) { i = 0; o += 2; } });
}

/* ---------- phóng lên cỡ thật ---------- */
const GRAIN = (() => { const r = rnd(5), g = new Float32Array(65536); for (let i = 0; i < 65536; i++) g[i] = (r()+r()-1)*1.45+.5; return g; })();
function enlarge(f, F) {
  const { W, H, w, h } = f, c = mk(w, h), x = c.getContext('2d'), B = Math.min(h, Math.max(16, Math.floor(1.5e6/w))), im = x.createImageData(w, B), D = new Uint32Array(im.data.buffer), r = rnd(11), n = W*3, L = new Float64Array(n), at = new Int32Array(W+1), dt = W/w;
  for (let i = 0; i <= W; i++) at[i] = clamp(Math.ceil(i*w/W-.5), 0, w); at[W] = w;
  for (let y = 0; y < h; y++) {
    // nội suy bậc hai trơn: cả dọc lẫn ngang, không lộ ô vuông
    const sy = (y+.5)*H/h, j = Math.min(H-1, sy|0), t = sy-j-.5, a = .5*(.5-t)*(.5-t), b = .75-t*t, e = .5*(.5+t)*(.5+t), r0 = Math.max(0, j-1)*n, r1 = j*n, r2 = Math.min(H-1, j+1)*n; for (let i = 0; i < n; i++) L[i] = F[r0+i]*a+F[r1+i]*b+F[r2+i]*e;
    let o = (y%B)*w, k = r()*65536|0;
    for (let i = 0; i < W; i++) {
      const s = at[i], z = at[i+1]; if (s === z) continue; const p = Math.max(0, i-1)*3, q = i*3, m = Math.min(W-1, i+1)*3, u = (s+.5)*dt-i-.5, d2 = dt*dt;
      let c0 = .5*(L[p]+L[m])-L[q], b0 = .5*(L[m]-L[p]), v0 = .125*(L[p]+L[m])+.75*L[q]+b0*u+c0*u*u, s0 = b0*dt+c0*(2*u*dt+d2); c0 *= 2*d2;
      let c1 = .5*(L[p+1]+L[m+1])-L[q+1], b1 = .5*(L[m+1]-L[p+1]), v1 = .125*(L[p+1]+L[m+1])+.75*L[q+1]+b1*u+c1*u*u, s1 = b1*dt+c1*(2*u*dt+d2); c1 *= 2*d2;
      let c2 = .5*(L[p+2]+L[m+2])-L[q+2], b2 = .5*(L[m+2]-L[p+2]), v2 = .125*(L[p+2]+L[m+2])+.75*L[q+2]+b2*u+c2*u*u, s2 = b2*dt+c2*(2*u*dt+d2); c2 *= 2*d2;
      for (let g = s; g < z; g++) { const N = GRAIN[k++&65535]; D[o++] = 0xff000000|(v2+N)<<16|(v1+N)<<8|(v0+N); v0 += s0; s0 += c0; v1 += s1; s1 += c1; v2 += s2; s2 += c2; }
    }
    if (y%B === B-1 || y === h-1) x.putImageData(im, 0, y-y%B, 0, 0, w, y%B+1);
  }
  return c;
}

/* ---------- phông studio ---------- */
/* vệt đèn sau vai, khung nào cũng tối dần ra mép */
const lamp = (f, o = {}) => { const k = Math.min(f.W, f.H)/f.S, ax = Math.pow(f.W/f.S/k, .62)*k*(o.r || .62), ay = Math.pow(f.H/f.S/k, .62)*k*(o.r || .62)*1.06, cy = -.07*f.H/f.S, lo = o.lo ?? .2, cx = o.cx || 0; return (x, y) => { const d = Math.hypot((x-cx)/ax, (y-cy)/ay); return lo+(1-lo)*Math.exp(-Math.pow(d, 2.1)*.85); }; };
function muslin(hex, edge, o = {}) { const A = lin(hex), E = lin(edge), s = o.seed || 0; return f => { const L = lamp(f, o); return solid(f, (x, y, c) => { const n = fbm(x*2.1+s, y*1.9+s, 4)*.085+fbm(x*.9+s+40, y*.9, 2)*.07, l = L(x+n*.25, y), t = clamp((l-(o.lo ?? .2))/(1-(o.lo ?? .2)), 0, 1), g = (1+n)*(o.up || 1); for (let i = 0; i < 3; i++) c[i] = (E[i]+(A[i]-E[i])*t)*g; }); }; }
/* vải loang màu kiểu tiệm ảnh: mảng màu lớn nhỏ chồng nhau, xoắn nhẹ */
function dyed(a, b, d, s) { const A = lin(a), B = lin(b), D = lin(d); return f => { const L = lamp(f, { r:.62, lo:.17 }); return solid(f, (x, y, c) => {
  const wx = fbm(x*1.5+s, y*1.5, 2), wy = fbm(x*1.5, y*1.5+s, 2), n = fbm(x*2+wx*.5+s, y*1.8+wy*.5, 4), m = fbm(x*4.4+wy*.7, y*3.8-wx*.7+s, 4), t = step(-.75, .7, n*1.05+m*.8), q = step(-.1, .8, m*1.1-n*.5)*.5, b = fbm(x*9+wx*2, y*8, 4), l = L(x+n*.15, y)*(1+.14*b+.06*noise(x*70+b*3, y*24)*noise(x*5, y*5+3)); for (let i = 0; i < 3; i++) c[i] = mix(mix(A[i], B[i], t), D[i], q)*l; }); }; }
function curtain(hex) { const A = lin(hex); return f => { const L = lamp(f, { r:.95, lo:.45 }); 
  // biên dạng nếp: sống tròn, khe hẹp; mỗi nếp rộng và sâu khác nhau
  const H = (x, y) => { const u = x+.011*noise(x*1.1+7, y*1.1+2)+.02*noise(x*2.2+3, y*.7)+.007*noise(x*7, y*1.6+8), p = u*8+1.15*noise(u*2.7+5, .5)+.34*noise(u*8+1, 2.5), q = p-Math.floor(p), i = Math.floor(p), d = .7+.3*noise(i*.73+.4, 7.5), k = Math.sin(Math.PI*q); return d*Math.pow(k, .8)+.16*noise(u*26, y*.5+4)*k+.05*noise(u*58, y*.8)*k; };
  return relief(f, H, (x, y, h, gx, gy, c) => { const s = gx*.05, n = 1/Math.sqrt(1+s*s), d = Math.max(0, (s*.5+.86)*n), ao = .5+.5*step(-.1, .85, h), l = (.34+.74*d)*ao*L(x, y); for (let i = 0; i < 3; i++) c[i] = A[i]*l*(i === 0 ? 1.07-.07*ao : i === 2 ? .9+.1*ao : 1); }); }; }

/* ---------- cảnh ---------- */
const box = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, poly = (x, c, L) => { x.fillStyle = c; x.beginPath(); L.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.fill(); };
const oval = (x, c, a, b, r, q, t = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, q, t, 0, TAU); x.fill(); };
const fall = (x, a, b, L) => { const g = x.createLinearGradient(0, a, 0, b); L.forEach(([t, c]) => g.addColorStop(t, c)); return g; };
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
/* chậu cây: bó lá toả từ gốc */
function plant(x, r, a, b, s, hue = 110, pot = '#e9e4da') {
  for (let i = 0; i < 46; i++) { const t = -Math.PI/2+(r()-.5)*2.5, l = s*(.45+.75*r()), X = a+Math.cos(t)*l*.72, Y = b+Math.sin(t)*l, k = r(); x.strokeStyle = hsl(hue-8, 30, 24); x.lineWidth = s*.02; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a+Math.cos(t)*l*.2, b+Math.sin(t)*l*.7, X, Y); x.stroke(); oval(x, hsl(hue-24+22*k, 22+14*r(), 22+28*k*r()+8), X, Y, s*(.13+.09*r()), s*(.045+.035*r()), t+(r()-.5)*1.3); }
  if (pot) poly(x, pot, [[a-s*.27, b-s*.04], [a+s*.27, b-s*.04], [a+s*.2, b+s*.45], [a-s*.2, b+s*.45]]);
}
function office(f) {
  const r = rnd(31), fo = 1.5, vx = .1, vy = -.03, p = (X, Y, Z) => [vx+fo*X/Z, vy+fo*Y/Z], quad = (x, c, L) => poly(x, c, L.map(q => p(...q))), Z0 = 1.1, Z1 = 11, XL = -2.3, XR = 2.5, T = -1.5, G = 1.25;
  const F = layer(f, (x, X, Y) => {
    x.fillStyle = fall(x, -Y, vy, [[0, '#d9dcdd'], [1, '#f0f1ef']]); x.fillRect(-X, -Y, 2*X, Y+vy); x.fillStyle = fall(x, vy, Y, [[0, '#cdc7bd'], [.35, '#b3aa9d'], [1, '#8d8478']]); x.fillRect(-X, vy, 2*X, Y-vy);
    // trần: ô và dải đèn
    for (let z = 2; z < Z1; z += 1.2) quad(x, '#c3c7c9', [[XL, T, z], [XR, T, z], [XR, T, z+.06], [XL, T, z+.06]]);
    for (const a of [-1.25, .25, 1.6]) for (let z = 1.9; z < Z1-.5; z += 2.1) quad(x, '#ffffff', [[a-.11, T, z], [a+.11, T, z], [a+.11, T, z+1.5], [a-.11, T, z+1.5]]);
    // tường cuối: vách gỗ sáng, cửa kính
    quad(x, '#dfe2e1', [[XL, T, Z1], [XR, T, Z1], [XR, G, Z1], [XL, G, Z1]]); quad(x, '#b89a78', [[-.9, T, Z1], [.7, T, Z1], [.7, G, Z1], [-.9, G, Z1]]); quad(x, '#8fa6b0', [[1, -1.1, Z1], [2.2, -1.1, Z1], [2.2, G, Z1], [1, G, Z1]]);
    // bên trái: cửa sổ lớn, trời và nhà xa
    for (let z = Z0; z < Z1; z += 1.5) { const a = z+.07, b = z+1.43; quad(x, '#eef6fc', [[XL, T+.12, a], [XL, T+.12, b], [XL, .62, b], [XL, .62, a]]); for (let i = 0; i < 3; i++) { const c = a+.42*i+.1*r(), h = -.1-.5*r(); quad(x, ['#c4d4df', '#b6c8d5', '#cfdbe3'][i], [[XL, h, c], [XL, h, c+.34], [XL, .62, c+.34], [XL, .62, c]]); } quad(x, '#a9bda0', [[XL, .36, a], [XL, .36, b], [XL, .62, b], [XL, .62, a]]); quad(x, '#8f979b', [[XL, T, z-.05], [XL, T, z+.07], [XL, G, z+.07], [XL, G, z-.05]]); }
    quad(x, '#c9c8c3', [[XL, .62, Z0], [XL, .62, Z1], [XL, G, Z1], [XL, G, Z0]]);
    // nắng đổ trên sàn
    for (let z = 2; z < Z1; z += 1.5) quad(x, '#e6dccb', [[XL, G, z], [XL, G, z+1.1], [XL+1.5, G, z+1.5], [XL+1.5, G, z+.4]]);
    // bên phải: vách kính phòng họp và vách gỗ
    quad(x, '#e4e3de', [[XR, T, Z0], [XR, T, Z1], [XR, G, Z1], [XR, G, Z0]]);
    for (let z = 1.3, i = 0; z < Z1-.4; z += 1.6, i++) { if (i%3 === 1) { quad(x, '#a98a68', [[XR, T, z], [XR, T, z+1.5], [XR, G, z+1.5], [XR, G, z]]); for (let k = 0; k < 9; k++) quad(x, '#8c6f50', [[XR, T, z+k*.17], [XR, T, z+k*.17+.04], [XR, G, z+k*.17+.04], [XR, G, z+k*.17]]); } else { quad(x, '#b9cdd3', [[XR, -1.2, z], [XR, -1.2, z+1.45], [XR, G-.1, z+1.45], [XR, G-.1, z]]); quad(x, '#dfeaec', [[XR, -1.2, z+.2], [XR, -1.2, z+.6], [XR, G-.1, z+1], [XR, G-.1, z+.6]]); quad(x, '#7c8890', [[XR, .1, z+.3], [XR, .1, z+1.2], [XR, .6, z+1.2], [XR, .6, z+.3]]); } quad(x, '#5d6468', [[XR, T, z-.03], [XR, T, z+.03], [XR, G, z+.03], [XR, G, z-.03]]); }
    // dãy bàn từ xa tới gần
    for (const z of [9.4, 7.6, 6, 4.7, 3.7]) for (const s of [-1, 1]) { const i2 = z > 5, a = s < 0 ? -1.95 : .75, b = s < 0 ? -.5 : 2.15;
      quad(x, '#cbbba3', [[a, .42, z], [b, .42, z], [b, .42, z+.75], [a, .42, z+.75]]); quad(x, '#ece9e3', [[a, .42, z], [b, .42, z], [b, .5, z], [a, .5, z]]); { const e = s < 0 ? b : a; quad(x, '#a39b8f', [[e, .46, z], [e, .46, z+2], [e, 1.12, z+2], [e, 1.12, z]]); } quad(x, '#8b8378', [[a+.05, .5, z], [b-.05, .5, z], [b-.05, 1.12, z], [a+.05, 1.12, z]]);
      for (const m of [.12, .82]) { const c = a+m; quad(x, '#30363c', [[c, -.02, z+.4], [c+.5, -.02, z+.4], [c+.5, .32, z+.4], [c, .32, z+.4]]); quad(x, r() > .5 ? '#7fa0b8' : '#aebfca', [[c+.03, .01, z+.4], [c+.47, .01, z+.4], [c+.47, .28, z+.4], [c+.03, .28, z+.4]]); { const [q, e] = p(c+.25, .26, z-.3), k = fo/(z-.3); x.fillStyle = i2 ? '#59636a' : '#6d6a66'; x.beginPath(); x.moveTo(q-.2*k, e+.5*k); x.lineTo(q-.21*k, e+.1*k); x.quadraticCurveTo(q-.2*k, e, q, e); x.quadraticCurveTo(q+.2*k, e, q+.21*k, e+.1*k); x.lineTo(q+.2*k, e+.5*k); x.fill(); box(x, '#4a4f53', q-.02*k, e+.5*k, .04*k, .3*k); } }
      if (r() > .5) { const q = p(s < 0 ? b-.12 : a+.1, .36, z+.2); plant(x, r, q[0], q[1], .42*fo/z, 105); } }
    for (const [a, z] of [[-2, 3.1], [2.15, 5.3], [.45, 10]]) { const q = p(a, .8, z); plant(x, r, q[0], q[1], 1.05*fo/z, 108, '#d8d2c6'); }
  }, '#ddd');
  return develop(f, lens(f, glow(F, 1.1, .82), f.S*.024), (x, y) => 1.02+.14*step(.5, -.9, x)-.1*step(.2, .8, y));
}
function books(f) {
  const r = rnd(58), C = ['#7a2f2a', '#2f4858', '#c9b48d', '#3f5a46', '#8a6a3f', '#d9d2c3', '#27313c', '#a4553a', '#5b6e7d', '#b99a5b', '#4b3a3f', '#e6e0d2', '#6d7f6a', '#94434a', '#38506e', '#cfa15c'];
  const F = layer(f, (x, X, Y) => {
    box(x, '#3a281b', -X, -Y, 2*X, 2*Y); const sh = .262, t = .02, bay = .6;
    for (let j = -7; j <= 7; j++) for (let i = -4; i <= 4; i++) {
      const x0 = i*bay-.19, y0 = j*sh+.05, w = bay-.03, by = y0+sh-t; x.fillStyle = fall(x, y0, by, [[0, '#1d130c'], [.4, '#38261a'], [1, '#4b3423']]); x.fillRect(x0, y0, w, sh-t);
      let a = x0+.006; const end = x0+w-.008, kind = r();
      while (a < end-.02) { const q = r();
        if (q < .07 && a < end-.13) { // chồng sách nằm
          let h = 0; const n = 2+(r()*3|0), bw = .12+.03*r(); for (let k = 0; k < n; k++) { const d = .02+.014*r(); box(x, C[r()*16|0], a+.004*r(), by-h-d, bw-.012*r(), d-.002); h += d; } if (r() > .4) { oval(x, '#e8dfcf', a+bw/2, by-h-.022, .026, .022); } a += bw+.012; continue; }
        if (q < .12 && a < end-.12) { if (kind > .5) { plant(x, r, a+.055, by-.05, .1, 100, '#efe8dc'); } else { oval(x, '#b9876a', a+.05, by-.045, .034, .045); box(x, '#b9876a', a+.038, by-.115, .024, .05); } a += .115; continue; }
        if (q < .17) { a += .03+.04*r(); continue; }
        const c = C[r()*16|0], bw = .015+.022*r()*r()+.006, h = .135+.085*r(), lean = q > .95 ? .14 : 0, n = r() > .55 ? 1+(r()*4|0) : 1; // bộ sách cùng màu
        for (let k = 0; k < n && a+bw < end; k++) { x.save(); x.translate(a, by); x.rotate(-lean); x.fillStyle = c; x.fillRect(0, -h, bw-.0012, h); x.fillStyle = '#0003'; x.fillRect(bw*.72, -h, bw*.28, h); x.fillStyle = '#fff2'; x.fillRect(bw*.12, -h, bw*.2, h); x.fillStyle = r() > .5 ? '#e9d9a8aa' : '#1118'; x.fillRect(0, -h*.84, bw, h*.05); x.fillRect(0, -h*.2, bw, h*.035); x.restore(); a += bw+lean*.1; }
      }
      x.fillStyle = fall(x, y0, y0+.06, [[0, '#0009'], [1, '#0000']]); x.fillRect(x0, y0, w, .06);
    }
    for (let j = -7; j <= 7; j++) { box(x, '#8a6242', -X, j*sh+.05-t, 2*X, t); box(x, '#a97c56', -X, j*sh+.05-t, 2*X, .006); } for (let i = -4; i <= 5; i++) { box(x, '#7c5739', i*bay-.22, -Y, .03, 2*Y); box(x, '#99704d', i*bay-.22, -Y, .007, 2*Y); }
  });
  return develop(f, lens(f, F, f.S*.019), (x, y) => .62+1.35*Math.exp(-(Math.pow((x+.38)/.75, 2)+Math.pow((y+.34)/.72, 2))));
}
/* tán lá: nhiều chiếc lá nhỏ, chỗ thưa để lọt trời */
function leaves(x, r, n, X, Y, o) { for (let i = 0; i < n; i++) { const a = (r()*2-1)*1.75, b = (r()*2-1)*1.75; const s = fbm(a*2.3+o.s, b*2.3, 3), k = r(); if (b > o.to+s*.3 || s < o.cut) continue; const l = clamp(o.l+s*46+(k-.5)*20, 7, 78); if (Math.abs(a) > X+.1 || Math.abs(b) > Y+.1) { r(); r(); r(); r(); continue; } oval(x, hsl(o.h+(r()-.5)*26, o.sat+(r()-.5)*16, l), a, b, o.r*(.6+.8*r()), o.r*.55, r()*3); } }
function daylight(f) {
  const r = rnd(91), far = lens(f, glow(layer(f, (x, X, Y) => { x.fillStyle = fall(x, -.8, .7, [[0, '#e6f1fa'], [.5, '#d9e8d6'], [1, '#9dbb80']]); x.fillRect(-X, -Y, 2*X, 2*Y); leaves(x, r, 3600, X, Y, { s:3, to:.42, cut:-.2, l:46, h:92, sat:34, r:.03 }); }), .5, .8), f.S*.05);
  const wx = .42, top = -.86, sill = .33, near = lens(f, layer(f, (x, X, Y) => {
    const W = '#e9e5de', hole = [[-wx, 0], [0, wx]]; x.fillStyle = W; x.fillRect(-X, -Y, 2*X, top+Y); x.fillRect(-X, sill, 2*X, Y-sill); x.fillRect(-X, -Y, X-wx, 2*Y); x.fillRect(wx, -Y, X-wx, 2*Y);
    // khung cửa
    const bar = (a, b, w, h) => { box(x, '#f3f2ee', a, b, w, h); box(x, '#c9c8c2', a+w*.78, b, w*.22, h); }; bar(-wx-.045, top, .065, sill-top); bar(wx-.02, top, .065, sill-top); bar(-.024, top, .048, sill-top); box(x, '#f0efea', -wx, top, 2*wx, .04); for (const b of [-.4, .02]) { box(x, '#efeee9', -wx, b, 2*wx, .026); box(x, '#c6c5be', -wx, b+.02, 2*wx, .008); }
    box(x, '#fbfaf6', -wx-.09, sill-.01, 2*wx+.18, .045); x.fillStyle = fall(x, sill+.035, sill+.13, [[0, '#a8a298'], [1, '#a8a29800']]); x.fillRect(-wx-.08, sill+.035, 2*wx+.16, .1);
    plant(x, r, .29, sill-.085, .17, 104, '#cf9f80'); plant(x, r, -.33, sill-.06, .12, 92, '#dcd8cf');
  }), f.S*.0175);
  // rèm voan hai bên: trong hơn ở giữa nếp
  const veil = lens(f, layer(f, (x, X) => { for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const a = .33+i*.0125, t = i/46, k = .5+.5*Math.sin(i*1.05+Math.sin(i*.37)*2.2), c = Math.round(212+40*k); if (a > .9) break; const y1 = .98+.01*Math.sin(i); x.fillStyle = `rgba(${c},${c-2},${c-7},${.34+.5*(1-k)*(1-t*.3)})`; poly2(x, [[s*a, -1.7], [s*(a+.0135), -1.7], [s*(a+.0135+.018*Math.sin(i*.6)), y1], [s*(a+.018*Math.sin(i*.6-.6)), y1]]); } }), f.S*.012);
  return develop(f, over(over(far, near), veil), (x, y) => 1+.1*Math.exp(-(x*x+(y+.25)*(y+.25))/.3)-.16*step(.45, 1, Math.abs(x))-.1*step(.4, .9, y));
}
const poly2 = (x, L) => { x.beginPath(); L.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.fill(); };
function brick(f) {
  const A = lin('#eceae6'), bw = .238, bh = .078, m = .0052;
  // mặt tường là một bản đồ cao thấp, đổ sáng từ trên trái
  const hgt = (x, y) => { const v = y/bh+.35, j = Math.floor(v), u = x/bw+(j&1)*.5+.12+.02*PERM[j&255], i = Math.floor(u), id = PERM[(i*37+j*101)&65535&0xffff], w = .0022*noise(x*34, y*34), dx = Math.min(u-i, 1-u+i)*bw-m-w, dy = Math.min(v-j, 1-v+j)*bh-m-w, e = Math.min(dx, dy, dx < .006 && dy < .006 ? .006-Math.hypot(.006-dx, .006-dy) : 9), q = step(-.005, .0085, e); return q*(1+.16*id)+.1*q*fbm(x*26, y*30, 3)+.07*(1-q)*noise(x*60, y*60); };
  return relief(f, hgt, (x, y, h, gx, gy, c) => { const s = clamp((gx*.55+gy*.84)*.0021, -.3, .16), j = Math.floor(y/bh+.35), i = Math.floor(x/bw+(j&1)*.5+.12+.02*PERM[j&255]), id = PERM[(i*53+j*197)&65535], l = (.8+.1*step(.1, .9, h)+s+.028*id+.05*fbm(x*3, y*3+9, 3))*(1.04-.3*step(-.5, 1.15, x*.8+y*.5)); c[0] = A[0]*l; c[1] = A[1]*l*(1+.004*id); c[2] = A[2]*l*(1.01-.012*id); });
}
function garden(f) {
  const r = rnd(12), F = layer(f, (x, X, Y) => {
    x.fillStyle = fall(x, -.8, .8, [[0, '#e6efcc'], [.35, '#b4cd8c'], [.62, '#7d9f5a'], [.72, '#9dbb66'], [1, '#6f9146']]); x.fillRect(-X, -Y, 2*X, 2*Y);
    for (const [a, w, k] of [[-.62, .05, 24], [-.27, .03, 34], [.36, .036, 30], [.74, .065, 20], [-1.1, .06, 22], [1.2, .05, 26]]) poly(x, hsl(38, 22, k), [[a-w/2, -1.7], [a+w/2, -1.7], [a+w*.75, .34], [a-w*.75, .34]]);
    leaves(x, r, 5200, X, Y, { s:11, to:.2, cut:-.14, l:31, h:90, sat:40, r:.03 }); leaves(x, r, 1900, X, Y, { s:29, to:.02, cut:.03, l:50, h:74, sat:52, r:.026 });
    for (let i = 0; i < 240; i++) { const a = (r()*2-1)*1.7, b = .24+.2*r(); oval(x, hsl(95+20*r(), 34, 18+22*r()), a, b, .05+.05*r(), .03+.02*r()); }
    for (let i = 0; i < 70; i++) { const a = (r()*2-1)*1.7, b = .42+.5*r()*r(); oval(x, hsl(72, 52, 60+12*r(), .5), a, b, .1+.12*r(), .012+.01*r()); }
  });
  // nắng lọt qua kẽ lá
  const O = lens(f, glow(F, .5, .7), f.S*.04); for (let i = 0; i < 230; i++) { const a = (r()*2-1)*1.6, b = -1.5+1.75*Math.pow(r(), .75), q = r(), n = fbm(a*1.5+4.6, b*1.5, 2), R = .016+.036*r(), p = .09+.42*q*q*q, w = r(); if (n < -.02) continue; spot(f, O, a, b, R, [p*mix(.84, 1.08, w), p, p*mix(.4, .72, 1-w)], .4); }
  return develop(f, O, (x, y) => .92+.34*Math.exp(-((x-.3)*(x-.3)+(y+.5)*(y+.5))/.35)-.16*step(.4, 1, Math.hypot(x, y)));
}
function night(f) {
  const r = rnd(44), hz = .1, F = layer(f, (x, X, Y) => {
    x.fillStyle = fall(x, -1, hz, [[0, '#0b1224'], [.5, '#17203a'], [1, '#4a3a44']]); x.fillRect(-X, -Y, 2*X, Y+hz);
    // nhà hai bên phố, ô cửa sáng
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = s*(1.62-i*.24-.02*r()), w = .25, h = .95-i*.115+.12*r(), q = 9+i*1.9; box(x, hsl(224+20*r(), 26, q), Math.min(a, a-s*w), hz-h, w, h+.03); const n = 5+i, m = Math.round(h/(w/n)*.62); for (let k = 0; k < n; k++) for (let j = 1; j < m; j++) { const on = r(), cw = w/n; if (on < .58) continue; const c = r(); x.fillStyle = c < .7 ? hsl(34+10*r(), 78, 34+28*r()) : c < .9 ? hsl(205, 34, 46+18*r()) : hsl(20, 80, 44); x.fillRect(Math.min(a, a-s*w)+k*cw+cw*.2, hz-h+j*h/m, cw*.55, h/m*.5); } }
    // tầng trệt cửa hàng
    for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const a = s*(.2+i*.095), q = .018+i*.0085; box(x, hsl([32, 38, 26, 190, 44, 340][r()*6|0], 76, 42+20*r()), a-.036, hz-q, .066, q*1.25); }
    x.fillStyle = fall(x, hz, Y, [[0, '#5a4038'], [.16, '#2a2530'], [1, '#0e111c']]); x.fillRect(-X, hz+.015, 2*X, Y); for (let i = 0; i < 60; i++) { const a = (r()*2-1)*1.5, b = hz+.03+.5*r()*r(); oval(x, hsl(30+12*r(), 70, 46, .2), a, b, .015+.02*r(), .05+.11*r()); }
  });
  const O = lens(f, glow(F, .8, .45), f.S*.034), W = [[1, .55, .2], [1, .7, .36], [1, .86, .62], [1, .42, .14], [.72, .86, 1], [1, .05, .035], [.18, .8, .72], [1, .3, .42]], put = (a, b, R, k, p, sq) => { const c = W[k]; spot(f, O, a, b, R, [c[0]*p, c[1]*p, c[2]*p], sq ? 0 : .42, sq); };
  // đèn đường chạy xa dần, đèn xe, đèn nhỏ rải rác
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 1+i*.62, a = s*(1.18/z+.03), b = hz-.92/z, R = .018+.05/z; put(a+.02*r(), b, R, i%4 === 3 ? 2 : 1, .95); put(a, hz+.34/z+.02, R*.8, 1, .09, 3); }
  for (let i = 0; i < 8; i++) { const z = 1+(i+r())*.5, a = -(.1+.42*r())/Math.sqrt(z)-.02, b = hz+.24/z, g = .07/z, R = .014+.034/z; for (const q of [-g, g]) { put(a+q, b, R, 2, .8); put(a+q, b+.17/z, R*.9, 2, .13, 3); } }
  for (let i = 0; i < 8; i++) { const z = 1+(i+r())*.5, a = (.1+.44*r())/Math.sqrt(z)+.03, b = hz+.22/z, g = .07/z, R = .014+.032/z; for (const q of [-g, g]) { put(a+q, b, R, 5, .8); put(a+q, b+.16/z, R*.9, 5, .16, 3); } }
  for (let i = 0; i < 130; i++) { const a = (r()*2-1)*1.55, e = Math.pow(r(), 1.5), b = hz-.03-e*(.12+.62*Math.min(1, Math.abs(a)*1.25)), R = .012+.03*r(), k = [0, 1, 1, 2, 3, 0, 4, 6, 7, 2][r()*10|0], p = .1+.55*r()*r(); put(a, b, R, k, p); }
  return develop(f, O, (x, y) => 1.05-.3*step(.5, 1.1, Math.hypot(x, y)));
}

const DEF = [
  ['xam', 'Xám studio', 'Studio', muslin('#c3c6ca', '#4b4e54', { seed:1 })], ['xanh', 'Xanh studio', 'Studio', muslin('#8fb6da', '#27486f', { seed:7 })], ['be', 'Be sáng', 'Studio', muslin('#eadfce', '#a8947b', { seed:13, lo:.25, r:.7 })], ['nau', 'Nâu ấm', 'Studio', muslin('#a67c5b', '#2f1f17', { seed:19 })],
  ['hong', 'Hồng phấn', 'Studio', muslin('#f4d3d3', '#bd8a90', { seed:23, lo:.25, r:.7 })], ['reu', 'Xanh rêu', 'Studio', muslin('#8d9a7c', '#2b3528', { seed:29 })], ['loangxam', 'Vải loang xám', 'Studio', dyed('#83888d', '#a3a7aa', '#bcbdbb', 3)], ['loangnau', 'Vải loang nâu', 'Studio', dyed('#85674f', '#a98a6d', '#c0a686', 8)], ['rem', 'Rèm vải', 'Studio', curtain('#d9d0c4')],
  ['vanphong', 'Văn phòng sáng', 'Cảnh', office], ['kesach', 'Kệ sách', 'Cảnh', books], ['cuaso', 'Cửa sổ ban ngày', 'Cảnh', daylight], ['gach', 'Tường gạch trắng', 'Cảnh', brick, 440], ['vuon', 'Vườn cây', 'Cảnh', garden], ['phodem', 'Phố đêm', 'Cảnh', night]];
const LIST = DEF.map(([id, name, group]) => ({ id, name, group })), find = id => DEF.find(d => d[0] === id) || DEF[0];
function make(d, w, h, short) { const f = frame(w, h, short); return enlarge(f, d[3](f)); }
function draw(id, w, h) { const d = find(id); w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (Math.min(w, h) >= 200) return make(d, w, h, d[4] || 320);
  const k = Math.max(1, Math.min(200/Math.min(w, h), 1600/Math.max(w, h))), b = make(d, Math.round(w*k), Math.round(h*k), 200), c = mk(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, w, h); b.width = 0; return c; }
const thumb = (id, px) => draw(id, px, px);
window.Backdrop = { COLORS, LIST, draw, thumb };
})();
