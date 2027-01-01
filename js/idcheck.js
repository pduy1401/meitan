/* Ảnh thẻ: cân hai vai cho ngang và nhắc những chỗ nên xem lại. Mức so sánh là mức thường gặp, không phải quy định chính thức. */
(function () {
'use strict';
const RAD = Math.PI/180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { const t = clamp((v-a)/(b-a || 1e-6), 0, 1); return t*t*(3-2*t); };
const med = (L, q = .5) => { if (!L.length) return 0; const a = Float32Array.from(L).sort(); return a[Math.min(a.length-1, a.length*q|0)]; };
const LOW = 1.2, TOP = 8; // lệch dưới LOW thì để yên; nhiều hơn TOP thì chỉ kéo lại TOP độ cho khỏi méo áo

/* đọc mặt nạ một lần rồi hỏi theo toạ độ 0..1, ngoài khung trả 0 */
function mask(c, ch) {
  if (!c || !c.width || c.width < 9) return null; const w = c.width, h = c.height, D = c.getContext('2d').getImageData(0, 0, w, h).data;
  const at = (x, y) => D[(clamp(y, 0, h-1)*w+clamp(x, 0, w-1))*4+ch];
  return { w, h, at, get:(u, v) => u < 0 || v < 0 || u >= 1 || v >= 1 ? 0 : at(u*w|0, v*h|0) };
}

/* ---------- đo vai ----------
   deg > 0: vai bên phải ảnh thấp hơn. xm, ym: giữa hai vai; top: mép trên vai (điểm ảnh) */
function fromPose(pose, F, W, H) {
  if (!pose || !pose[11] || !pose[12]) return null; let [a, b] = [pose[11], pose[12]]; if (Math.min(a[2] ?? 1, b[2] ?? 1) < .65) return null; if (a[0] > b[0]) [a, b] = [b, a];
  const A = [a[0]*W, a[1]*H], B = [b[0]*W, b[1]*H], dx = B[0]-A[0], xm = (A[0]+B[0])/2, ym = (A[1]+B[1])/2, C = F.P[152];
  if (dx < F.fw*1.05 || dx > F.fw*3.6 || Math.abs(xm-C[0]) > F.fw*.45 || Math.min(A[1], B[1]) < C[1]-F.fh*.05 || Math.max(A[1], B[1]) > H*1.12 || ym > C[1]+F.fh*1.1) return null;
  return { deg:Math.atan2(B[1]-A[1], dx)/RAD, xm, ym, top:Math.min(A[1], B[1])-dx*.1 };
}
/* mép trên vai trong mặt nạ người: dò từ đáy ảnh lên, so từng cặp cột cách đều cổ; cột có tóc xoã thì bỏ */
function fromMask(G, hr, F, W, H, mid) {
  if (!G) return null; const { P, fw, fh } = F, C = P[152], kx = G.w/W, ky = G.h/H, y0 = (C[1]-fh*.05)*ky, last = G.h-1;
  const edge = px => { const x = Math.round(px*kx); if (x < 1 || x > G.w-2 || G.at(x, last) < 110) return null; let y = last; while (y > 0 && G.at(x, y) >= 110) y--; if (y <= y0) return null; if (y > last-3) return null;
    if (hr && (hr.get(px/W, (y+2)/G.h) > 90 || hr.get(px/W, (y+5)/G.h) > 90)) return null; const a = G.at(x, y), b = G.at(x, y+1); return (y+(110-a)/(b-a || 1))/ky; };
  // giữa hai vai theo dáng người; không có dáng thì lấy giữa cổ ở hàng thấp nhất trước khi cổ xoè ra vai
  let xc = mid ?? C[0], wd = fw*.95; if (mid == null) for (let y = C[1]+fh*.06; y < C[1]+fh*.34; y += 1/ky) { const q = Math.round(y*ky); if (q > last) break; const run = d => { let x = Math.round(C[0]*kx); while (x > 0 && x < G.w-1 && G.at(x, q) >= 110) x += d; return x/kx; }, l = run(-1), r = run(1); if (hr && (hr.get((l+2/kx)/W, y/H) > 90 || hr.get((r-2/kx)/W, y/H) > 90)) continue; if (r-l < wd*1.15 && r-l > fw*.3 && Math.abs((l+r)/2-C[0]) < fw*.2) { wd = Math.min(wd, r-l); xc = (l+r)/2; } }
  const L = [], Y = []; for (let s = fw*.5; s < fw*1.2; s += Math.max(1/kx, fw*.02)) { const a = edge(xc-s), b = edge(xc+s); if (a == null || b == null) continue; L.push([s, Math.atan2(b-a, 2*s)/RAD]); Y.push([a, b]); }
  if (L.length < 6 || L[L.length-1][0]-L[0][0] < fw*.16) return null; const far = L.slice(L.length/3|0).map(q => q[1]); if (med(far, .85)-med(far, .15) > 3.5) return null;
  const e = Y.slice(Y.length/2|0), a = med(e.map(q => q[0])), b = med(e.map(q => q[1])); return { deg:med(far), xm:xc, ym:(a+b)/2, top:Math.min(a, b) };
}
function shoulders(F, pose, G, hr, W, H) {
  const p = fromPose(pose, F, W, H), m = fromMask(G, hr, F, W, H, p ? p.xm : null); if (!p) return m && { ...m, deg:m.deg*.85 }; if (!m) return p; // chỉ có mặt nạ thì kéo bớt tay, vì thân nghiêng làm số đo nhỉnh lên
  if (Math.abs(p.deg-m.deg) > 3) return null; // hai cách đo cãi nhau thì coi như không chắc
  return { deg:(p.deg+m.deg)/2, xm:(p.xm+m.xm)/2, ym:(p.ym+m.ym)/2, top:m.top };
}

/* ---------- uốn ----------
   Phép ngược: điểm (x, y) của ảnh mới lấy màu ở (x+vx, y+vy) của ảnh cũ. Trên cằm bằng 0. */
function bend(F, s, deg, G, W, H) {
  const { P, fw, fh } = F, C = P[152], t = Math.tan(deg*RAD), cx = C[0], R = fw*1.7, y0 = C[1]-fh*.31;
  // cả thân nghiêng theo (giữa vai lệch khỏi cằm đúng chiều) thì kéo cả trục áo về thẳng
  const g = clamp((cx-s.xm)/(t*Math.max(fh*.2, s.ym-C[1]+fh*.1)), 0, 1);
  // bên vai được nâng hụt một ít áo ở đáy: lấy soi gương theo hướng mép vai, nên mép vai vẫn chạy thẳng ra; phía trong thì soi thẳng đứng cho hoạ tiết áo liền nhau
  const side = t > 0 ? 1 : -1; let cot = 0, out = 0; if (G) { const end = r => { const y = Math.round((G.h-1)*r); let x = clamp(Math.round(cx/W*G.w), 0, G.w-1); while (x > 0 && x < G.w-1 && G.at(x, y) > 110) x += side; return x > 0 && x < G.w-1 ? x/G.w*W : null; }, a = end(1), b = end(.95); if (a != null && b != null) { cot = clamp((a-b)*side/(H*.05), 0, 3); out = (a-cx)*side; } }
  return { from:Math.max(0, Math.floor(y0)), max:Math.ceil(Math.abs(t)*W)+3, shift:x => side*cot*ease(out*.5, out*.92, (x-cx)*side), at(x, y, o) {
    o[0] = o[1] = 0; if (y <= y0) return; const k = ease(fw*.55, fw*.85, Math.abs(x-cx)), a0 = C[1]+fh*(.03-.33*k), a = ease(a0, Math.max(a0+fh*.25, Math.min(s.top, C[1]+fh*.5)), y); if (!a) return;
    const vx = -t*g*(y-C[1])*a*ease(0, W*.22, Math.min(x, W-x)); o[0] = vx; o[1] = t*R*Math.tanh((x+vx-s.xm)/R)*a; } };
}
/* vẽ lại từng dải ngang cho nhẹ bộ nhớ; độ dời tính ở lưới 8 điểm rồi nội suy. Dọc nội suy bậc ba để vải còn nét, ngang nội suy thẳng */
function warp(src, B, W, H) {
  const w = src.width, h = src.height, kx = w/W, ky = h/H, c = Shape.mk(w, h), g = c.getContext('2d', { willReadFrequently:true }), o = [0, 0], from = Math.floor(B.from*ky), pad = Math.ceil(B.max*ky)+3, step = Math.max(32, Math.min(256, Math.floor(1.5e6/w)));
  g.drawImage(src, 0, 0); const S = src.getContext('2d'), N = Math.ceil(w/8)+2, sh = Float32Array.from({ length:N }, (_, i) => B.shift(i*8/kx)*2*kx/ky), line = y => { const a = new Float32Array(N), b = new Float32Array(N); for (let i = 0; i < N; i++) { B.at(Math.min(W, (i*8+.5)/kx), (y+.5)/ky, o); a[i] = o[0]*kx; b[i] = o[1]*ky; } return [a, b]; };
  for (let a = from; a < h; a += step) {
    const b = Math.min(h, a+step), s0 = Math.max(0, a-pad), s1 = Math.min(h, b+pad), D = S.getImageData(0, s0, w, s1-s0).data, out = g.createImageData(w, b-a), O = out.data, hi = (s1-s0-1)*w*4, w4 = w*4;
    O.set(D.subarray((a-s0)*w4, (b-s0)*w4)); let L0 = null, L1 = null, yy = -1;
    for (let y = a; y < b; y++) {
      if (yy < 0 || y >= yy+8) { yy = y; L0 = L1 && L1.y === y ? L1 : line(y); L1 = line(y+8); L1.y = y+8; } const t = (y-yy)/8;
      for (let i = 0; i*8 < w; i++) {
        const x0 = L0[0][i]+(L1[0][i]-L0[0][i])*t, x1 = L0[0][i+1]+(L1[0][i+1]-L0[0][i+1])*t, v0 = L0[1][i]+(L1[1][i]-L0[1][i])*t, v1 = L0[1][i+1]+(L1[1][i+1]-L0[1][i+1])*t;
        if (Math.abs(v0) < .02 && Math.abs(v1) < .02 && Math.abs(x0) < .02 && Math.abs(x1) < .02) continue;
        for (let m = 0, x = i*8, j = ((y-a)*w+x)*4; m < 8 && x < w; m++, x++, j += 4) {
          let v = y+v0+(v1-v0)*m/8, u = x+x0+(x1-x0)*m/8; if (v > h-1) { u -= (sh[i]+(sh[i+1]-sh[i])*m/8)*(v-h+1); v = 2*(h-1)-v; } u = u < 0 ? 0 : u > w-1 ? w-1 : u; v -= s0;
          const q = Math.floor(v), f = v-q, n = u|0, e = u-n, r = n < w-1 ? 4 : 0, f2 = f*f, f3 = f2*f, k0 = (-f3+2*f2-f)/2, k1 = (3*f3-5*f2+2)/2, k2 = (-3*f3+4*f2+f)/2, k3 = (f3-f2)/2, n4 = n*4; let p1 = q*w4; p1 = p1 < 0 ? 0 : p1 > hi ? hi : p1;
          const a1 = p1+n4, a0 = p1 ? a1-w4 : a1, a2 = p1 < hi ? a1+w4 : a1, a3 = p1+w4 < hi ? a2+w4 : a2;
          if (e < .004) { O[j] = D[a0]*k0+D[a1]*k1+D[a2]*k2+D[a3]*k3; O[j+1] = D[a0+1]*k0+D[a1+1]*k1+D[a2+1]*k2+D[a3+1]*k3; O[j+2] = D[a0+2]*k0+D[a1+2]*k1+D[a2+2]*k2+D[a3+2]*k3; }
          else { const d = 1-e; for (let z = 0; z < 3; z++) O[j+z] = (D[a0+z]*k0+D[a1+z]*k1+D[a2+z]*k2+D[a3+z]*k3)*d+(D[a0+r+z]*k0+D[a1+r+z]*k1+D[a2+r+z]*k2+D[a3+r+z]*k3)*e; }
        }
      }
    }
    g.putImageData(out, 0, a);
  }
  return c;
}
/* cân vai: trả null khi vai đã ngang hoặc không đo được chắc. deg: số độ đã kéo lại; was: số độ đo được lúc đầu */
function level({ image, face, pose, seg, hair }) {
  if (!image || !image.width || !face || !face[454]) return null; const W = image.width, H = image.height, F = Shape.frame(face, W, H), G = mask(seg, 1), hr = mask(hair, 0), s = shoulders(F, pose, G, hr, W, H);
  if (!s || Math.abs(s.deg) < LOW || Math.abs(s.deg) > 22 || F.P[152][1] > H*.95) return null;
  const deg = clamp(s.deg, -TOP, TOP), B = bend(F, s, deg, G, W, H), all = [], put = c => { const r = warp(c, B, W, H); all.push(r); return r; };
  try {
    const canvas = put(image), o = [0, 0]; return { canvas, seg:G ? put(seg) : seg, hair:hr ? put(hair) : hair, face, deg, was:s.deg,
      pose:pose && pose.map(p => { let x = p[0]*W, y = p[1]*H; for (let n = 0; n < 6; n++) { B.at(x, y, o); x = p[0]*W-o[0]; y = p[1]*H-o[1]; } const q = [...p]; q[0] = x/W; q[1] = y/H; return q; }) };
  } catch (e) { all.forEach(c => { c.width = 0; }); throw e; }
}

/* ---------- nhắc chỗ chưa đạt ---------- */
const EYE = [[33, 133, [246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7, 33]], [263, 362, [466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249, 263]]];
const LIPS = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
const inside = (L, x, y) => { let c = false; for (let i = 0, j = L.length-1; i < L.length; j = i++) { const a = L[i], b = L[j]; if (a[1] > y !== b[1] > y && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) c = !c; } return c; };
/* cắt một mảnh ảnh ở cỡ nhỏ; get(x, y) hỏi theo điểm ảnh của ảnh lớn */
function grab(im, x0, y0, x1, y1, k) {
  x0 = clamp(Math.floor(x0), 0, im.width-1); y0 = clamp(Math.floor(y0), 0, im.height-1); x1 = clamp(Math.ceil(x1), x0+1, im.width); y1 = clamp(Math.ceil(y1), y0+1, im.height);
  const w = Math.max(1, Math.round((x1-x0)*k)), h = Math.max(1, Math.round((y1-y0)*k)), c = Shape.mk(w, h), g = c.getContext('2d', { willReadFrequently:true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, x0, y0, x1-x0, y1-y0, 0, 0, w, h);
  const D = g.getImageData(0, 0, w, h).data, L = new Float32Array(w*h); c.width = 0; for (let i = 0; i < L.length; i++) L[i] = (.299*D[i*4]+.587*D[i*4+1]+.114*D[i*4+2])/255;
  const sx = (x1-x0)/w, sy = (y1-y0)/h; return { w, h, D, L, X:i => x0+(i+.5)*sx, Y:j => y0+(j+.5)*sy, idx:(x, y) => { const a = Math.floor((x-x0)/sx), b = Math.floor((y-y0)/sy); return a < 0 || b < 0 || a >= w || b >= h ? -1 : b*w+a; } };
}
/* ước góc quay và cúi từ tỉ lệ các mốc mặt (độ). yaw > 0: mũi lệch về bên phải ảnh; pitch > 0: cúi */
function angles(F) {
  const { P, u, v, fh } = F, X = p => p[0]*u[0]+p[1]*u[1], Y = p => p[0]*v[0]+p[1]*v[1], l = X(P[234]), r = X(P[454]), w = r-l || 1, ey = (Y(P[33])+Y(P[263])+Y(P[133])+Y(P[362]))/4;
  const nr = (Y(P[4])-ey)/(Y(P[152])-ey || 1), er = ((Y(P[234])+Y(P[454]))/2-ey)/fh, a = (nr-.262)/.0067, b = (.118-er)/.0058;
  return { yaw:((2*X(P[168])-l-r)/w/.0177+(2*X(P[4])-l-r)/w/.0235)/2, pitch:a*b > 0 && Math.min(Math.abs(a), Math.abs(b)) > 5 ? (a+b)/2 : 0, roll:Math.atan2(P[263][1]-P[33][1], P[263][0]-P[33][0])/RAD };
}

function check({ image, face, pose, seg, hair, size, box, W, H, people }) {
  const out = [], add = (w, k, level, text, fix, act = '') => out.push({ w:w+(level === 'bad' ? 100 : 0), k, level, text, fix, act });
  if (!image || !image.width) return []; W = W || image.width; H = H || image.height; const IW = image.width, IH = image.height;
  if (!face || !face[454]) return [{ k:'face', level:'bad', text:'Chưa thấy rõ khuôn mặt.', fix:'Chụp lại nhìn thẳng vào máy, không đeo khẩu trang hay kính râm.', act:'' }];
  const F = Shape.frame(face, IW, IH), { P, u, v, fw, fh } = F, G = people === false ? null : mask(seg, 1), sk = G && mask(seg, 0), hr = mask(hair, 0), q = (M, p) => M ? M.get(p[0]/IW, p[1]/IH) : 0, off = (p, a, b) => [p[0]+u[0]*a+v[0]*b, p[1]+u[1]*a+v[1]*b];
  const A = angles(F), ya = Math.abs(A.yaw), T = grab(image, 0, 0, IW, IH, Math.min(1, 380/Math.max(IW, IH))), chin = P[152];
  // khung đã sát mép ảnh gốc thì chỉnh khung cũng không thêm được chỗ
  const tight = !!(box && box.tight);
  if (typeof people === 'number' && people > 1) add(60, 'people', 'bad', 'Trong khung còn người khác.', 'Chọn ảnh chụp một mình, hoặc chỉnh khung chỉ còn một người.', 'frame');

  /* góc đầu */
  const turned = ya >= 9; if (turned) add(80, 'yaw', ya >= 16 ? 'bad' : 'warn', ya >= 16 ? 'Mặt đang quay ngang.' : 'Mặt hơi quay sang một bên.', 'Nhìn thẳng vào ống kính, thấy đều hai bên mặt rồi chụp lại.');
  if (Math.abs(A.roll) > 3) add(62, 'roll', Math.abs(A.roll) > 7 ? 'bad' : 'warn', `Đầu đang nghiêng khoảng ${Math.round(Math.abs(A.roll))} độ.`, 'Bấm Chỉnh khung rồi xoay cho hai mắt ngang nhau.', 'frame');
  if (!turned && Math.abs(A.pitch) >= 12) add(58, 'pitch', Math.abs(A.pitch) >= 19 ? 'bad' : 'warn', A.pitch > 0 ? 'Đầu đang cúi xuống.' : 'Đầu đang ngửa lên.', 'Để máy ngang tầm mắt, giữ cằm thẳng rồi chụp lại.');

  /* khung: cỡ đầu, khoảng trống, giữa */
  let d = fh*.27; if (G && q(G, P[10]) > 110) { let m = 0; while (m < fh*.6 && q(G, off(P[10], 0, -m)) > 110) m += fh*.01; d = clamp(m, fh*.12, fh*.45); }
  const head = (fh+d)*Math.abs(v[1])/IH, want = size && size.head || .64, big = head/want, gap = (IH-chin[1])/fh, pc = t => Math.round(t*100)+'%';
  let y0 = P[10][1]-d; if (G) { const n = Math.round(fw*.9/IW*G.w), x0 = Math.round(chin[0]/IW*G.w-n/2); for (let y = 0, e = Math.min(G.h, y0/IH*G.h); y < e; y++) { let m = 0; for (let x = Math.max(0, x0); x < Math.min(G.w, x0+n); x++) if (G.at(x, y) > 128) m++; if (m > n*.06) { y0 = y/G.h*IH; break; } } }
  const over = y0/IH, touch = over < .012; if (chin[1] > IH*1.005 || P[10][1] < -IH*.01) add(95, 'cut', 'bad', 'Khuôn mặt bị cắt mất một phần.', tight ? 'Chụp lại xa hơn để thấy trọn đầu và vai.' : 'Bấm Chỉnh khung và lùi ra cho thấy trọn khuôn mặt.', tight ? '' : 'frame');
  if (touch) add(70, 'top', 'bad', 'Tóc chạm mép trên của ảnh.', tight ? 'Chụp lại xa hơn, chừa khoảng trống trên đầu.' : 'Bấm Chỉnh khung, kéo ảnh xuống một chút.', tight ? '' : 'frame');
  else if (over < .035) add(44, 'top', 'warn', 'Trên đầu còn ít khoảng trống.', tight ? 'Chụp lại xa hơn một chút.' : 'Bấm Chỉnh khung, kéo ảnh xuống một chút.', tight ? '' : 'frame');
  if (big > 1.13) add(56, 'big', big > 1.3 ? 'bad' : 'warn', `Đầu cao ${pc(head)} khung, thường chỉ khoảng ${pc(want)}.`, tight ? 'Ảnh chụp sát quá. Chụp lại lùi xa thêm nửa bước.' : 'Bấm Chỉnh khung và thu ảnh nhỏ lại.', tight ? '' : 'frame');
  else if (big < .87) add(54, 'small', big < .7 ? 'bad' : 'warn', `Đầu chỉ cao ${pc(head)} khung, thường khoảng ${pc(want)}.`, 'Bấm Chỉnh khung và phóng ảnh to lên.', 'frame');
  const mx = (P[234][0]+P[454][0])/2/IW-.5; if (Math.abs(mx) > .05 && !turned) { const edge = box && box.tight; add(50, 'center', Math.abs(mx) > .11 ? 'bad' : 'warn', `Đầu lệch về bên ${mx < 0 ? 'trái' : 'phải'} ảnh.`, edge ? 'Đứng giữa khung hình rồi chụp lại.' : 'Bấm Chỉnh khung, kéo cho mặt vào giữa.', edge ? '' : 'frame'); }

  /* vai */
  const room = (1-(size && size.top || .1)-want)*(1+d/fh)/want; if (chin[1] < IH && gap < Math.min(.34, room*.62)) add(52, 'noshoulder', 'bad', 'Ảnh chưa thấy hai vai.', tight || big <= 1.13 ? 'Chụp lại lấy từ ngực trở lên, thấy đủ hai vai.' : 'Bấm Chỉnh khung và lùi ra cho thấy hai vai.', tight || big <= 1.13 ? '' : 'frame');
  else if (G && !turned && !A.pitch && gap > (want > .7 ? .5 : .33)) { // sát đáy khung mà người vẫn chỉ rộng bằng cổ
    const y = Math.min(.985, (chin[1]+fh*.62)/IH), run = s => { let x = chin[0]; while (x > 0 && x < IW && G.get(x/IW, y) > 110) x += s*IW/G.w; return x; }, l = run(-1), r = run(1);
    if (l > 0 && r < IW && r-l > fw*.3 && r-l < fw*.95) add(52, 'noshoulder', 'warn', 'Ảnh chưa thấy rõ hai vai.', 'Chụp lại lấy từ ngực trở lên, thấy đủ hai vai.'); }
  const sh = shoulders(F, pose, G, hr, IW, IH); if (sh && Math.abs(sh.deg) >= 2.5 && Math.abs(sh.deg) < 30) { const a = Math.abs(sh.deg), t = `Vai bên ${sh.deg > 0 ? 'phải' : 'trái'} ảnh thấp hơn khoảng ${Math.round(a)} độ.`; a <= TOP ? add(40, 'shoulder', 'warn', t, 'Bấm Cân vai để app kéo cho ngang.', 'level') : add(55, 'shoulder', 'warn', t, 'Đứng thẳng, thả lỏng hai vai rồi chụp lại.'); }

  /* màu da lấy ở trán và hai má, chia hai bên */
  const S = [[], []], RGB = [0, 0, 0]; let burn = 0, all = 0; const xs = [Math.max(1, (P[168][0]-P[234][0])*u[0]+(P[168][1]-P[234][1])*u[1]), Math.max(1, (P[454][0]-P[168][0])*u[0]+(P[454][1]-P[168][1])*u[1])];
  for (let j = 0; j < T.h; j++) { const y = T.Y(j); if (y < P[10][1]-fh*.2 || y > chin[1]+fh*.1) continue; for (let i = 0; i < T.w; i++) { const x = T.X(i), dx = x-P[168][0], dy = y-P[168][1], b = dx*u[0]+dy*u[1], t = b/xs[b < 0 ? 0 : 1], s = ((x-P[10][0])*v[0]+(y-P[10][1])*v[1])/fh; if (Math.abs(t) > .72 || Math.abs(t) < .2 || !(s > .1 && s < .2 || s > .43 && s < .64)) continue;
    if (sk && q(sk, [x, y]) < 130 || q(hr, [x, y]) > 90) continue; const n = j*T.w+i, l = T.L[n]; S[b < 0 ? 0 : 1].push(l); all++; if (Math.min(T.D[n*4], T.D[n*4+1]) > 249) burn++; RGB[0] += T.D[n*4]; RGB[1] += T.D[n*4+1]; RGB[2] += T.D[n*4+2]; } }
  const sl = med(S[0]), sr = med(S[1]), skin = med([...S[0], ...S[1]]), sum = RGB[0]+RGB[1]+RGB[2] || 1, rg = [RGB[0]/sum, RGB[1]/sum];
  const like = p => { const n = T.idx(p[0], p[1]); if (n < 0) return false; const D = T.D, t = D[n*4]+D[n*4+1]+D[n*4+2]+1; return T.L[n] > skin*.55 && T.L[n] < skin*1.5 && Math.hypot(D[n*4]/t-rg[0], D[n*4+1]/t-rg[1]) < .04; };

  /* tai: dải ngay ngoài viền mặt, từ ngang mày tới ngang miệng. Chỉ báo khi tóc hay khăn che gần kín */
  const lost = [], cov = [], clothy = []; if (ya < 13) [[127, 234, 93, -1], [356, 454, 323, 1]].forEach(([a, b, c, dir], i) => {
    const at = t => t < .5 ? Shape.mid(P[a], P[b], t*2) : Shape.mid(P[b], P[c], t*2-1); if ((P[b][0]+dir*u[0]*fw*.06)*dir > (dir > 0 ? IW : 0)) { lost.push(i); return; } if (!G || !sk) return;
    let see = 0, hid = 0, other = 0, n = 0, tone = 0; for (let t = .1; t <= 1.3; t += .1) { const p = t <= 1 ? at(t) : off(P[c], 0, fh*.06*(t-1)/.3); let s = 0, h = 0, o = 0, m = 0, k = 0; for (let e = .025; e < .095; e += .01) { const z = off(p, dir*fw*e, 0), g = q(G, z) > 128; m++; if (g && q(sk, z) > 120 && q(hr, z) < 140) s++; else if (q(hr, z) > 130) h++; else if (g) o++; if (g && like(z)) k++; } n++; if (s >= 2) see++; if (k >= 3) tone++; if (h > m*.6) hid++; if (o+h > m*.7) other++; }
    const z = off(P[c], dir*fw*.1, fh*.22), blend = q(hr, z) > 130 && like(z), skinny = see > n*.28 || !blend && tone > n*(hid > n*.85 ? .5 : .3); // mặt nạ hay nhầm tai là tóc nên xem cả màu; tóc trùng màu da thì chỉ tin mặt nạ
    if (skinny) return; if (hid > n*.62) cov.push(i); else if (other > n*.8) clothy.push(i); });
  const SIDE = ['trái', 'phải'], earLv = size && size.id === '5x5' ? 'warn' : 'bad', say = (L, k, lv, one, two, fix, act) => { if (L.length) add(75, k, lv, L.length > 1 ? two : one(SIDE[L[0]]), fix, act); };
  say(lost, 'earcut', 'bad', s => `Tai bên ${s} ảnh nằm ngoài khung.`, 'Hai tai nằm ngoài khung.', tight ? 'Chụp lại xa hơn để thấy đủ hai tai.' : 'Bấm Chỉnh khung cho thấy đủ hai tai.', tight ? '' : 'frame');
  say(cov, 'ear', earLv, s => `Tai bên ${s} ảnh bị tóc che.`, 'Hai tai đang bị tóc che.', 'Vén tóc ra sau tai rồi chụp lại.'); say(clothy, 'earhid', 'warn', s => `Tai bên ${s} ảnh đang bị che.`, 'Hai tai đang bị che.', 'Bỏ mũ, khăn hay tai nghe rồi chụp lại.');

  /* mắt, miệng, tóc mái */
  const open = EYE.map(([a, b]) => { const e = a === 33 ? [[159, 145], [160, 144], [158, 153]] : [[386, 374], [387, 373], [385, 380]]; return e.reduce((s, [m, n]) => s+Shape.dist(P[m], P[n]), 0)/3/(Shape.dist(P[a], P[b]) || 1); }), shut = open.map(e => e < .11);
  if (shut[0] && shut[1]) add(85, 'eyes', 'bad', 'Hai mắt đang nhắm.', 'Mở mắt tự nhiên, nhìn vào ống kính rồi chụp lại.'); else if (shut[0] !== shut[1] && Math.max(...open) > .17 && !turned) add(84, 'eyes', 'bad', `Mắt bên ${SIDE[shut[0] ? 0 : 1]} ảnh đang nhắm.`, 'Mở đều hai mắt rồi chụp lại.');
  if (hr) { const eye = EYE.map(([, , L]) => { const Q = L.map(i => P[i]), m = [0, 1].map(c => Q.reduce((s, p) => s+p[c], 0)/Q.length); let n = 0; for (const p of Q) if (q(hr, Shape.mid(m, p, .6)) > 150) n++; return n/Q.length; }), brow = [[70, 63, 105, 66, 107], [300, 293, 334, 296, 336]].map(L => L.filter(i => q(hr, P[i]) > 150 && q(hr, off(P[i], 0, -fh*.05)) > 150 && q(hr, off(P[i], 0, fh*.02)) > 120).length);
    if (Math.max(...eye) > .45) add(78, 'hairEye', 'bad', 'Tóc đang che mắt.', 'Vén hoặc kẹp tóc lên rồi chụp lại.'); else if (brow[0]+brow[1] >= 6) add(48, 'hairBrow', 'warn', 'Tóc mái đang che lông mày.', 'Vén tóc mái cho thấy rõ lông mày rồi chụp lại.'); }
  { const mw = Shape.dist(P[78], P[308]) || 1, go = [[13, 14], [81, 178], [311, 402]].reduce((s, [a, b]) => s+Shape.dist(P[a], P[b]), 0)/3/mw; if (go > .055) {
    // giữa hai môi: thấy răng thì sáng và nhạt màu, há miệng thì tối
    const Q = LIPS.map(i => P[i]), X = Q.map(p => p[0]), Y = Q.map(p => p[1]), M = grab(image, Math.min(...X), Math.min(...Y), Math.max(...X)+1, Math.max(...Y)+1, Math.min(1, 90/mw)); let n = 0, t = 0, b = 0;
    for (let j = 0; j < M.h; j++) for (let i = 0; i < M.w; i++) if (inside(Q, M.X(i), M.Y(j))) { const k = j*M.w+i, D = M.D, hi = Math.max(D[k*4], D[k*4+1], D[k*4+2]), lo = Math.min(D[k*4], D[k*4+1], D[k*4+2]); n++; if (M.L[k] > Math.max(.35, skin*.72) && hi-lo < hi*.27) t++; else if (M.L[k] < skin*.38) b++; }
    if (n > 5 && t > n*.3) add(46, 'mouth', 'warn', 'Đang cười hở răng.', 'Khép miệng, để mặt tự nhiên rồi chụp lại.'); else if (go > .16 || go > .09 && n > 5 && b > n*.4) add(46, 'mouth', 'warn', 'Miệng đang mở.', 'Khép miệng, để mặt tự nhiên rồi chụp lại.'); } }

  /* sáng tối: xem lòng trắng mắt nên da nâu hay da sáng đều so được */
  const E = grab(image, Math.min(P[70][0], P[33][0]), Math.min(P[105][1], P[334][1])-fh*.02, Math.max(P[300][0], P[263][0]), Math.max(P[145][1], P[374][1])+fh*.04, Math.min(1, 300/fw)), white = []; for (const [, , L] of EYE) { const Q = L.map(i => P[i]); for (let j = 0; j < E.h; j++) for (let i = 0; i < E.w; i++) if (inside(Q, E.X(i), E.Y(j))) white.push(E.L[j*E.w+i]); }
  const wh = med(white, .85), lit = med(T.L, .95), dark = skin < .36 && all > 20 && (Math.min(...open) > .17 && white.length > 30 ? wh < .42 : lit < .42);
  if (dark) add(57, 'dark', skin < .17 ? 'bad' : 'warn', 'Mặt đang bị tối.', 'Bấm Cân sáng, hoặc quay mặt về phía cửa sổ rồi chụp lại.', 'light'); else if (all > 20 && (burn > all*.12 || skin > .95)) add(57, 'bright', burn > all*.4 ? 'bad' : 'warn', 'Mặt bị sáng quá, mất chi tiết da.', 'Bấm Cân sáng, hoặc lùi xa đèn rồi chụp lại.', 'light');
  if (S[0].length > 12 && S[1].length > 12 && !turned) { const a = Math.abs(sl-sr)/Math.max(sl, sr, .05); if (a > .24) add(47, 'side', a > .45 ? 'bad' : 'warn', `Nửa mặt bên ${SIDE[sl < sr ? 0 : 1]} ảnh bị tối hơn.`, 'Bấm Cân sáng, hoặc quay mặt thẳng về phía đèn rồi chụp lại.', 'light'); }

  /* nét: mép mắt và mày đổi sáng tối gọn trong mấy điểm ảnh; ít điểm ảnh */
  if (fw > 110) { const g = [], z = Math.max(1, Math.round(Math.min(300, fw)*.01)), zw = z*E.w; for (let j = z; j < E.h-z; j++) for (let i = z; i < E.w-z; i++) { const n = j*E.w+i; g.push(Math.hypot(E.L[n+z]-E.L[n-z], E.L[n+zw]-E.L[n-zw])); } const c = med(E.L, .97)-med(E.L, .03), r = med(g, .985)/c; if (c > .1 && r < .62) add(53, 'blur', r < .45 ? 'bad' : 'warn', 'Ảnh bị mờ, mắt chưa rõ nét.', 'Lau ống kính, chạm vào mặt để lấy nét rồi chụp lại.'); }
  if (size && size.w) { const dpi = Math.round(W/size.w*2.54); if (dpi < 292) add(42, 'dpi', dpi < 180 ? 'bad' : 'warn', `Ảnh hơi ít điểm ảnh, khoảng ${dpi} dpi.`, 'In ra có thể mờ. Dùng ảnh gốc, hoặc chụp lại gần hơn.'); }

  /* phông nền: bỏ qua dải sát người */
  if (G) { const R = [[], [], []], id = [], e = .028, free = (x, y) => G.at(clamp(x*G.w|0, 0, G.w-1), clamp(y*G.h|0, 0, G.h-1)) < 40; for (let j = 0; j < T.h; j += 2) for (let i = 0; i < T.w-2; i += 2) { const x = (i+.5)/T.w, y = (j+.5)/T.h; if (!free(x, y) || !free(x-e, y) || !free(x+e, y) || !free(x, y-e) || !free(x, y+e) || !free(x+.02, y+.02) || !free(x-.02, y+.02)) continue; const n = (j*T.w+i)*4; id.push(n); for (let c = 0; c < 3; c++) R[c].push(T.D[n+c]/255); }
    if (id.length > T.w*T.h/4*.04) { const m = R.map(a => med(a)); let far = 0, rough = 0; id.forEach((n, i) => { if (Math.hypot(R[0][i]-m[0], R[1][i]-m[1], R[2][i]-m[2]) > .2) far++; if (Math.abs(T.L[n/4+2]-T.L[n/4]) > .055) rough++; }); far /= id.length; rough /= id.length; if (far > .12 || rough > .07) add(45, 'back', 'warn', 'Phông nền chưa đều một màu.', 'Sang Nền ảnh, chọn nền trắng hoặc xanh.', 'back'); } }

  /* kính loá: chỉ khi chắc là có kính; lòng trắng mắt không tính */
  if (Shape.glassesOf) { let K = null; try { K = Shape.glassesOf(face); } catch (e) { K = null; } if (K && K.mask && K.black) add(76, 'shades', 'bad', 'Đang đeo kính râm.', 'Tháo kính râm rồi chụp lại.'); else if (K && K.mask && !K.off) { let n = 0, m = 0; [[130, 247, 30, 29, 27, 28, 56, 190, 243, 112, 26, 22, 23, 24, 110, 25], [359, 467, 260, 259, 257, 258, 286, 414, 463, 341, 256, 252, 253, 254, 339, 255]].forEach((L, z) => { const Q = L.map(i => P[i]), I = EYE[z][2].map(i => P[i]); for (let j = 0; j < E.h; j++) for (let i = 0; i < E.w; i++) { const x = E.X(i), y = E.Y(j); if (inside(Q, x, y) && !inside(I, x, y)) { n++; if (E.L[j*E.w+i] > .95) m++; } } }); if (n > 40 && m > n*.08 && skin < .88) add(49, 'glare', 'warn', 'Kính đang bị loá.', 'Cúi nhẹ gọng kính hoặc tháo kính rồi chụp lại.'); } }

  return out.sort((a, b) => b.w-a.w).slice(0, 6).map(({ k, level, text, fix, act }) => ({ k, level, text, fix, act }));
}
window.IdCheck = { level, check };
})();
