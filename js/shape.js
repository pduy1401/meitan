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

function faceOps(face, s, w, h, faces = []) {
  const { P, u, v, fw, fh } = frame(face, w, h), o = collector(u), g = k => s[k] || 0;
  const c = mid(P[10], P[152]);
  // cỡ mặt: thu vùng nắn lại khi có mặt khác ở sát bên, để không làm méo người bên cạnh
  if (g('faceSize')) { let m = 1; for (const f of faces) if (f !== face) for (const i of OVAL) { const x = f[i][0]*w-c[0], y = f[i][1]*h-c[1]; m = Math.min(m, Math.hypot((x*u[0]+y*u[1])/(fw*1.15), (x*v[0]+y*v[1])/(fh*1.05))); }
    m = Math.max(.61, m); o.scale(c, fw*1.15*m, fh*1.05*m, -g('faceSize')*.24, -g('faceSize')*.24); }
  o.move(P[152], fw*.42, fh*.22, 0, g('chinLen')*fh*.07);
  // nọng cằm: kéo phần dưới cằm lên và gom vào, giữ nguyên đầu cằm; mặt quay nghiêng thì gom hai bên ít lại để viền cổ không bị gợn
  if (g('dchin')) { const q = g('dchin'), z = .2+.8*facing(face, w, h); o.move(add(P[152], v, fh*.16), fw*.6, fh*.22, 0, -q*fh*.065); o.move(P[152], fw*.35, fh*.09, 0, q*fh*.0145);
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
  if (g('smile')) for (const [i, d] of [[61,-1],[291,1]]) o.move(P[i], mw*.4, mw*.38, d*g('smile')*mw*.03, -g('smile')*mw*.1);
  return o.list;
}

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
function freeSkin(seg, hair, fw, W, H) {
  if (!seg) return () => .4; // không có mặt nạ thì không biết đâu là cổ áo: chỉ đẩy nhẹ, còn lại nhờ bóng
  const w = seg.width, h = seg.height, get = c => c.getContext('2d').getImageData(0, 0, w, h).data, d = get(seg), t = hair && hair.width === w && hair.height === h ? get(hair) : null;
  // khoảng cách tới chỗ có vải, quét hai lượt
  const D = new Float32Array(w*h), X = W/w, Y = H/h, Z = Math.hypot(X, Y); for (let i = 0; i < w*h; i++) D[i] = d[i*4+1]-d[i*4]-(t ? t[i*4] : 0) > 120 ? 0 : 1e9;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (x) D[i] = Math.min(D[i], D[i-1]+X); if (y) { D[i] = Math.min(D[i], D[i-w]+Y); if (x) D[i] = Math.min(D[i], D[i-w-1]+Z); if (x < w-1) D[i] = Math.min(D[i], D[i-w+1]+Z); } }
  for (let y = h-1, i = w*h-1; y >= 0; y--) for (let x = w-1; x >= 0; x--, i--) { if (x < w-1) D[i] = Math.min(D[i], D[i+1]+X); if (y < h-1) { D[i] = Math.min(D[i], D[i+w]+Y); if (x < w-1) D[i] = Math.min(D[i], D[i+w+1]+Z); if (x) D[i] = Math.min(D[i], D[i+w-1]+Z); } }
  const tap = (g, x, y) => { x = Math.max(0, Math.min(w-1.001, x/X-.5)); y = Math.max(0, Math.min(h-1.001, y/Y-.5)); const i = x|0, j = y|0, a = x-i, b = y-j, k = j*w+i; return (g(k)*(1-a)+g(Math.min(k+1, w*h-1))*a)*(1-b)+(g(Math.min(k+w, w*h-1))*(1-a)+g(Math.min(k+w+1, w*h-1))*a)*b; };
  const body = k => d[k*4+1]/255, cloth = k => Math.min(1, D[k]/fw/.28);
  return (x, y) => { let s = 0, c = 0; for (let n = 0; n < 24; n++) { const t = n*2.4, r = Math.sqrt((n+.5)/24)*fw; s += tap(body, x+Math.cos(t)*r*.11, y+Math.sin(t)*r*.11); c += tap(cloth, x+Math.cos(t)*r*.03, y+Math.sin(t)*r*.03); } return ease((s/24-.35)/.5)*ease(c/24); };
}
function edgeBasis(face, faces, w, h, gw, gh, seg, hair) {
  const old = edgeCache.get(face); if (old && old.faces === faces && old.seg === seg && old.gw === gw && old.gh === gh && Math.abs(old.ratio*h/w-1) < .005) return old;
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
    const x = (x0+i+.5)/gw*w, y = (y0+j+.5)/gh*h; let best = 1e18, bi = 0;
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
  const out = { faces, seg, jid:new Int32Array(jid), jow:new Float32Array(jow), ratio:w/h, gw, gh, sx:fw/w, sy:fw/h, ids:new Int32Array(ids), sides:new Uint8Array(sides), cells:new Float32Array(cells) }; edgeCache.set(face, out); return out;
}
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
/* trường dịch chuyển (toạ độ 0..1, từ ảnh kết quả về ảnh gốc) của mọi khuôn mặt, null nếu không chỉnh; seg là mặt nạ người, hair là mặt nạ tóc, chỉ dùng cho mỡ dưới hàm */
function edgeField(faces, states, w, h, seg = null, hair = null) {
  const C = faces.map((f, i) => { const s = states[i] || {}; return levels(s, s.balance ? balanceEdge(f, s.balance, w, h) : null); });
  // đã kéo nhiều thanh thu hàm thì phần mỡ dưới hàm nhường bớt, để viền không bị dồn gấp
  const J = states.map((s, i) => { if (!(s && s.jowl > 0) || !C[i]) return 0; const q = [0, NE].map(z => EK.reduce((t, k, n) => t+Math.max(0, C[i][z+n])*EDGE[k][3], 0)/.12), m = Math.max(...q); return s.jowl*JOWL[3]*(1-.78*m/Math.sqrt(1+m*m)); });
  if (!C.some(c => c.some(Boolean)) && !J.some(Boolean)) return null;
  // lưới vừa đủ mịn cho khuôn mặt nhỏ nhất (khoảng 100 ô ngang mặt), ảnh cận mặt thì thưa hơn cho nhẹ máy
  const big = Math.max(w, h), G = Math.max(192, Math.min(384, Math.ceil(100*big/Math.min(...faces.map(f => frame(f, w, h).fw))/64)*64));
  const gw = Math.max(8, Math.round(G*w/big)), gh = Math.max(8, Math.round(G*h/big)), key = gw+'x'+gh+':'+C.join('|')+':'+J.join('|'); // không đổi gì thì trả lại đúng trường cũ
  if (edgeLast.faces === faces && edgeLast.seg === seg && edgeLast.key === key) return edgeLast.out;
  const data = new Float32Array(gw*gh*2);
  faces.forEach((f, i) => { const c = C[i]; if (!c.some(Boolean) && !J[i]) return;
    const { sx, sy, ids, sides, cells, jid, jow } = edgeBasis(f, faces, w, h, gw, gh, seg, hair), m = c.map((q, k) => q*EDGE[EK[k%NE]][3]);
    // nén tổng độ dời tại từng điểm (không nén thanh kéo): thêm thanh nào viền cũng chỉ thon thêm, không phình lại
    for (let n = 0, a = 0; n < ids.length; n++, a += CELL) { let q = 0; for (let k = 0, z = sides[n]; k < NE; k++) q += m[z+k]*cells[a+k+4]; if (!q) continue;
      const l = q/cells[a+1], g = cells[a]*q/Math.sqrt(1+l*l), o = ids[n]*2; data[o] -= g*cells[a+2]*sx; data[o+1] -= g*cells[a+3]*sy; }
    if (J[i]) for (let n = 0; n < jid.length; n++) { const o = jid[n]*2; data[o] -= J[i]*jow[n*2]*sx; data[o+1] -= J[i]*jow[n*2+1]*sy; } });
  const out = { w:gw, h:gh, data }; edgeLast = { faces, seg, key, out }; return out;
}
/* khoảng cách (theo cạnh dài của ảnh) từ mỗi điểm tới người gần nhất, để giữ yên khung cảnh khi nắn */
function distField(seg) {
  const w = seg.width, h = seg.height, d = seg.getContext('2d').getImageData(0, 0, w, h).data, F = new Float32Array(w*h), INF = 1e9;
  for (let i = 0; i < w*h; i++) F[i] = Math.max(d[i*4+1], d[i*4+2]) > 110 ? 0 : INF;
  const n = Math.max(w, h), f = new Float64Array(n), V = new Int32Array(n), Z = new Float64Array(n+1);
  const line = (o, st, m) => { for (let i = 0; i < m; i++) f[i] = F[o+i*st]; let k = 0; V[0] = 0; Z[0] = -INF; Z[1] = INF;
    for (let q = 1; q < m; q++) { let s; do { s = ((f[q]+q*q)-(f[V[k]]+V[k]*V[k]))/(2*(q-V[k])); } while (s <= Z[k] && --k > -1); k++; V[k] = q; Z[k] = s; Z[k+1] = INF*10; }
    k = 0; for (let q = 0; q < m; q++) { while (Z[k+1] < q) k++; F[o+q*st] = (q-V[k])**2+f[V[k]]; } };
  for (let x = 0; x < w; x++) line(x, w, h); for (let y = 0; y < h; y++) line(y*w, 1, w);
  const out = new Float32Array(w*h*2), S = (x, y) => Math.min(4, Math.sqrt(F[Math.max(0, Math.min(h-1, y))*w+Math.max(0, Math.min(w-1, x))])/n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) a += S(x+i, y+j)*(2-Math.abs(i))*(2-Math.abs(j)); out[(y*w+x)*2] = a/16; }
  return { w, h, data:out };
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
function buildNeck(faces, states, w, h) {
  if (!states.some(s => s.dchin > 0)) return mk(1, 1);
  const k = Math.min(1, 1024/Math.max(w, h)), c = mk(w*k, h*k), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  faces.forEach((f, i) => { const q = states[i].dchin; if (!(q > 0)) return;
    const { P, v, fw, fh } = frame(f, c.width, c.height), J = JAW.map(j => P[j]), n = Math.round(q*255), t = j => Math.sin(Math.PI*(j+.5)/JAW.length);
    const band = d => [...J, ...J.map((p, j) => add(p, v, fh*d*(.55+.45*t(j)))).reverse()];
    x.globalCompositeOperation = 'lighter';
    soft(x, `rgb(${n},0,0)`, fw*.03, m => { poly(m, band(.27)); m.fill(); });
    soft(x, `rgb(0,${n},0)`, fw*.028, m => { poly(m, band(.085)); m.fill(); });
    x.globalCompositeOperation = 'source-over'; soft(x, '#000', fw*.008, m => { poly(m, OVAL.map(j => P[j])); m.fill(); }); });
  return c;
}
/* ---------- tạo khối ----------
   R: vùng tối, G: vùng bắt sáng, B: bóng dưới viền hàm của "Mỡ dưới hàm", độ trong suốt: chỗ nếp gấp phía dưới cần làm dịu; độ đậm theo từng thanh, bên mặt khuất thì nhẹ và hẹp lại */
const CONTOUR = ['cCheek','cJaw','cFore','cNose','hCheek','hNose','hFore'], CT_KEYS = [...CONTOUR, 'jowl'];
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
    if (s.jowl > 0) jawShade(x, faces, f, s.jowl*(1-.5*g('cJaw')), Math.min(1, s.jowl*1.2)); if (!CONTOUR.some(k => s[k] > 0)) return;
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
function buildMakeup(faces, states, w, h) {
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
      for (const j of [50, 280]) { const p = P[j], r = fw*.17; M.save(); poly(M, H); M.clip(); M.translate(p[0], p[1]); M.transform(u[0], u[1], v[0], v[1], 0, 0); M.rotate(j === 50 ? .35 : -.35); M.scale(1.2, .8);
        const G = M.createRadialGradient(0, 0, 0, 0, 0, r), q = a => `rgba(${n>>16},${n>>8&255},${n&255},${a*s.blush*.5})`; G.addColorStop(0, q(1)); G.addColorStop(.45, q(.62)); G.addColorStop(.8, q(.12)); G.addColorStop(1, q(0));
        M.fillStyle = G; M.fillRect(-r, -r, 2*r, 2*r); M.restore(); } }
    // độ căng bóng môi: môi lật cũng cần điểm sáng để trông đầy
    const gl = Math.min(1, (s.lipGloss || 0) + Math.max(0, s.lipRoll || 0)*.35);
    if (gl) { const lo = mid(P[14], P[17], .5), hi = mid(P[13], P[0], .55), th = dist(P[14], P[17]);
      soft(M, `rgba(255,246,244,${.62*gl})`, th*.13, c => { c.beginPath(); c.ellipse(lo[0], lo[1], mw*.13, th*.1, Math.atan2(u[1], u[0]), 0, 7); c.fill(); });
      for (const d of [-1, 1]) { const p = add(hi, u, d*mw*.085); soft(M, `rgba(255,246,244,${.42*gl})`, th*.09, c => { c.beginPath(); c.ellipse(p[0], p[1], mw*.045, th*.055, Math.atan2(u[1], u[0])-d*.25, 0, 7); c.fill(); }); } }
    // mặt quay nghiêng: không vẽ lên mắt bị khuất
    const e0 = dist(P[33], P[133]), e1 = dist(P[263], P[362]), em = Math.max(e0, e1)*.33;
    if (e0 > em) drawEye(M, P, u, v, EYES[0], -1, s, px); if (e1 > em) drawEye(M, P, u, v, EYES[1], 1, s, px);
  });
  return [tint, mu, buildNeck(faces, states, w, h)];
}
window.Shape = { BOX:true, EK:EK.filter(k => k !== 'chinSharp'), edgeField, distField, facing, faceOps, headOps, bodyOps, stretch, buildMasks, buildMakeup, buildContour, CONTOUR, CT_KEYS, frame, dist, mid, mk, LIP_OUT, LIP_IN, OVAL };
})();
