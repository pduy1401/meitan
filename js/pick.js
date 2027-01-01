/* Tìm người đi đường phía sau và chọn vật bằng một lần chạm, để xoá bằng js/erase.js. Mô hình chạy trong js/lite.js, ảnh không rời khỏi máy.
   Mỗi người hay vật là một món { box:{x,y,w,h}, keep, X, Y, S, c }: box theo 0..1 của ảnh; c là mặt nạ vuông 512 điểm (alpha), phủ ô vuông cạnh S đặt ở (X, Y) tính bằng điểm ảnh của ảnh lớn */
(function () {
'use strict';
const N = 512, MAX = 24, { over, iou } = Lite;
const mk2 = (w, h) => { const c = Shape.mk(w, h); return [c, c.getContext('2d', { willReadFrequently:true })]; };
const crop = (full, X, Y, W, H, n, m = n) => { const [c, x] = mk2(n, m); x.fillStyle = '#808080'; x.fillRect(0, 0, n, m); x.imageSmoothingQuality = 'high'; const l = Math.max(0, X), t = Math.max(0, Y), r = Math.min(full.width, X+W), b = Math.min(full.height, Y+H); if (r > l && b > t) x.drawImage(full, l, t, r-l, b-t, (l-X)*n/W, (t-Y)*m/H, (r-l)*n/W, (b-t)*m/H); return c; };
/* ---------- tìm khung từng người: cả ảnh, rồi từng ô phóng to để thấy người nhỏ ở xa ---------- */
async function find(full, go) {
  const W = full.width, H = full.height, all = [];
  const look = async (x, y, w, h, least) => { const n = 480/Math.max(w, h), c = crop(full, x*1, y, w, h, Math.max(1, Math.round(w*n)), Math.max(1, Math.round(h*n))), L = await Lite.people(c, least); c.width = 0; go(); const e = .012;
    for (const p of L) { const q = { s:p.s, x:(x+p.x*w)/W, y:(y+p.y*h)/H, w:p.w*w/W, h:p.h*h/H };
      // chạm mép trong của ô là người bị cắt đôi, ô bên cạnh hoặc cả ảnh sẽ thấy trọn
      q.cut = (p.x < e && x > 1) || (p.y < e && y > 1) || (p.x+p.w > 1-e && x+w < W-1) || (p.y+p.h > 1-e && y+h < H-1); all.push(q); } };
  await look(0, 0, W, H, .3); const S = Math.max(W, H)*.45, tiles = async (s, y0, y1, least) => { const along = (a, b) => { const n = Math.max(1, Math.ceil((b-a-s)/(s*.72))+1), d = n > 1 ? Math.max(0, b-a-s)/(n-1) : 0; return Array.from({ length:n }, (_, i) => a+d*i); }; for (const y of along(y0, y1)) for (const x of along(0, W)) await look(x, Math.max(0, y), Math.min(s, W-x), Math.min(s, H-Math.max(0, y)), least); };
  await tiles(S, 0, H, .36);
  // có người nhỏ thì dò kỹ thêm dọc theo dải đó, vì người ở xa thường đứng ngang nhau
  const far = all.filter(p => !p.cut && p.h < .16); if (far.length) { const s = Math.max(W, H)*.2, y = far.reduce((a, p) => a+(p.y+p.h*.5)*H, 0)/far.length; await tiles(s, Math.max(0, y-s/2), Math.min(H, Math.max(0, y-s/2)+s), .42); }
  // gộp các khung trùng nhau; khung trọn người được ưu tiên hơn khung bị cắt
  all.sort((a, b) => (b.s-(b.cut ? .5 : 0))-(a.s-(a.cut ? .5 : 0))); const K = [];
  for (const p of all) { const a = p.w*p.h; if (K.some(q => { const o = over(p, q); return iou(p, q) > .42 || o > a*.72 || (o > q.w*q.h*.8 && p.cut); })) continue; if (p.cut && p.s < .5) continue; K.push(p); }
  return K.filter(p => p.h*H > 14 && p.w*W > 5);
}
/* người chính: ai to nhất và những người to gần bằng. Còn lại là người phía sau. Cả ảnh chỉ có người nhỏ xíu thì coi như ai cũng ở phía sau */
function sort(L, faces, W, H) {
  const size = p => Math.sqrt(p.w*W*p.h*H), big = Math.max(0, ...L.map(size)), F = faces.map(f => { const X = f.slice(0, 468).map(p => p[0]), Y = f.slice(0, 468).map(p => p[1]), x = Math.min(...X), y = Math.min(...Y); return { x, y, w:Math.max(...X)-x, h:Math.max(...Y)-y }; }), top = Math.max(0, ...F.map(size));
  const tiny = big < Math.sqrt(W*H)*.16 && top < Math.sqrt(W*H)*.05;
  for (const p of L) { const f = F.filter(q => over(p, q) > q.w*q.h*.7 && q.y-p.y < p.h*.35).sort((a, b) => size(b)-size(a))[0]; p.face = !!f; p.keep = !tiny && (size(p) >= big*.6 || (!!f && size(f) >= top*.6)); }
  return L;
}
/* ---------- khoanh sát viền ---------- */
const inner = (v, on) => { let l = N, t = N, r = -1, b = -1, n = 0; for (let i = 0; i < N*N; i++) if (on(v[i], i)) { const x = i%N, y = i/N|0; n++; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } return { l, t, r, b, n }; };
/* giữ mảng chính và các mảng đủ lớn dính theo; bỏ vụn. box: ô cho phép [l, t, r, b] theo điểm mặt nạ */
function clean(v, box, seed) {
  const on = new Uint8Array(N*N), id = new Int32Array(N*N), A = [0]; for (let i = 0; i < N*N; i++) { const x = i%N, y = i/N|0; on[i] = v[i] > .5 && (!box || (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3])) ? 1 : 0; }
  const Q = new Int32Array(N*N); for (let s = 0; s < N*N; s++) { if (!on[s] || id[s]) continue; const k = A.length; let h = 0, t = 0; Q[t++] = s; id[s] = k; while (h < t) { const i = Q[h++], x = i%N; if (x && on[i-1] && !id[i-1]) { id[i-1] = k; Q[t++] = i-1; } if (x < N-1 && on[i+1] && !id[i+1]) { id[i+1] = k; Q[t++] = i+1; } if (i >= N && on[i-N] && !id[i-N]) { id[i-N] = k; Q[t++] = i-N; } if (i < N*N-N && on[i+N] && !id[i+N]) { id[i+N] = k; Q[t++] = i+N; } } A.push(t); }
  const best = Math.max(...A), only = seed != null && id[seed]; let n = 0; for (let i = 0; i < N*N; i++) { const k = id[i]; on[i] = k && (only ? k === only : A[k] >= best*.05) ? 1 : 0; n += on[i]; } return { on, n };
}
/* mép nằm ngoài vùng chắc chắn một chút cũng tính vào, để không chừa viền màu của vật */
const toCanvas = (v, on) => { const [c, x] = mk2(N, N), D = x.createImageData(N, N), near = new Uint8Array(N*N); for (let i = 0; i < N*N; i++) if (on[i]) { const X = i%N, Y = i/N|0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (X+a >= 0 && X+a < N && Y+b >= 0 && Y+b < N) near[i+b*N+a] = 1; } for (let i = 0; i < N*N; i++) { const o = i*4; D.data[o] = D.data[o+1] = D.data[o+2] = 255; D.data[o+3] = on[i] ? 255 : near[i] ? Math.min(255, v[i]*510) : 0; } x.putImageData(D, 0, 0); return c; };
const gone0 = e => e.message === 'gone';
/* bịt khe hẹp giữa tay và thân: lấp liền một khối đẹp hơn là chừa lại dải nền mỏng */
function close(on, r) { const pass = (a, v) => { let t = a; for (const st of [1, N]) { const o = new Uint8Array(N*N); for (let u = 0; u < N; u++) { const b = st === 1 ? u*N : u; let run = -1e9; for (let i = 0; i < N; i++) { if (t[b+i*st] === v) run = i; if (i-run <= r) o[b+i*st] = 1; } run = 1e9; for (let i = N-1; i >= 0; i--) { if (t[b+i*st] === v) run = i; if (run-i <= r) o[b+i*st] = 1; } } t = o.map(q => q ? v : 1-v); } return t; }; on.set(pass(pass(on, 1), 0)); }
async function outline(full, p, go) {
  const W = full.width, H = full.height, w = p.w*W, h = p.h*H, S = Math.max(w, h)*1.3, X = (p.x+p.w/2)*W-S/2, Y = (p.y+p.h/2)*H-S/2, c = crop(full, X, Y, S, S, N), k = N/S, l = (p.x*W-X)*k, t = (p.y*H-Y)*k, bw = w*k, bh = h*k; let best = null;
  const room = [l-bw*.14, t-bh*.07, l+bw*1.14, t+bh*1.07];
  for (const [a, b] of [[.5, .4], [.5, .28], [.5, .62], [.38, .4], [.62, .4], [.5, .12]]) { const v = await Lite.touch(c, (l+bw*a)/N, (t+bh*b)/N); go(); const q = inner(v, u => u > .5); if (!q.n) continue; let into = 0; for (let y = Math.max(0, room[1]|0); y < Math.min(N, room[3]); y++) for (let x = Math.max(0, room[0]|0); x < Math.min(N, room[2]); x++) if (v[y*N+x] > .5) into++;
    const fit = iou({ x:Math.max(q.l, room[0]), y:Math.max(q.t, room[1]), w:Math.min(q.r, room[2])-Math.max(q.l, room[0]), h:Math.min(q.b, room[3])-Math.max(q.t, room[1]) }, { x:l, y:t, w:bw, h:bh }), fill = into/(bw*bh), s = fit*(into/q.n)*Math.min(1, fill/.25); if (!best || s > best.s) best = { s, v, fill }; if (s > .72) break; }
  if (best && best.s > .3 && !p.keep) { // người sẽ xoá: gom thêm tay chân mà lượt chạm đầu bỏ sót, từ lượt chạm khác và từ bộ tách người
    const V = best.v = best.v.slice(), take = (v, k) => { let n = 0, out = 0, hit = 0; for (let i = 0; i < N*N; i++) if (v(i) > .5) { n++; const x = i%N, y = i/N|0; if (x < room[0] || x > room[2] || y < room[1] || y > room[3]) out++; if (V[i] > .5) hit++; } if (n && out < n*k && hit > n*.3) for (let i = 0; i < N*N; i++) { const q = v(i); if (q > V[i]) V[i] = q; } };
    let sure = false;
    if (h > 60) try { const P = await Lite.seg(c); go(); const z = Shape.mk(256, 256), zx = z.getContext('2d'), D = zx.createImageData(256, 256); for (let i = 0; i < 65536; i++) { D.data[i*4+3] = 255; D.data[i*4] = (1-P[0][i])*255; } zx.putImageData(D, 0, 0); const [g, gx] = mk2(N, N); gx.imageSmoothingQuality = 'high'; gx.drawImage(z, 0, 0, N, N); const d = gx.getImageData(0, 0, N, N).data; z.width = g.width = 0;
      let all = 0, hit = 0; const near = [l-bw*.04, t-bh*.03, l+bw*1.04, t+bh*1.03]; for (let i = 0; i < N*N; i++) { const x = i%N, y = i/N|0; if (x >= near[0] && x <= near[2] && y >= near[1] && y <= near[3]) { if (V[i] > .5) { all++; if (d[i*4] > 127) hit++; } V[i] = Math.max(V[i], d[i*4]/255*.98); } } sure = hit > all*.85; } catch (e) { if (gone0(e)) throw e; console.warn(e); }
    if (!sure && h > 60) for (const [a, b] of [[.14, .5], [.86, .5]]) { const v = await Lite.touch(c, (l+bw*a)/N, (t+bh*b)/N); go(); take(i => v[i], .1); } } // bộ tách người không chắc thì chạm thêm hai bên tay
  let out = null; if (best && best.s > .3 && best.fill > .1) { const { on, n } = clean(best.v, room); if (!p.keep) close(on, Math.max(2, Math.round(bw*.05))); if (n > 40) { const sh = shade(c, on, { l, t, w:bw, h:bh }); out = { box:{ x:p.x, y:p.y, w:p.w, h:p.h }, keep:p.keep, fit:best.s, X, Y, S, c:toCanvas(best.v, on), sh }; } }
  c.width = 0; return out;
}
/* bóng đổ sát chân: tối hơn nền cùng hàng, cùng sắc màu, dính với chân. Xoá người mà chừa bóng thì vẫn lộ */
function shade(c, on, b) {
  const d = c.getContext('2d').getImageData(0, 0, N, N).data, L = new Float32Array(N*N), y0 = Math.max(0, b.t+b.h*.84|0), y1 = Math.min(N-1, b.t+b.h*1.1|0), x0 = Math.max(0, b.l-b.w*.9|0), x1 = Math.min(N-1, b.l+b.w*1.9|0), R = new Uint8Array(N*N); let area = 0; for (const q of on) area += q;
  const med = a => { a.sort((p, q) => p-q); return a[a.length >> 1]; }, ref = []; for (let y = y0; y <= y1; y++) { const A = [[], [], []]; for (let x = 0; x < N; x += 2) { const i = y*N+x; if (!on[i] && (x < x0 || x > x1 || x%6 === 0)) for (let j = 0; j < 3; j++) A[j].push(d[i*4+j]); } ref[y] = A[0].length > 12 ? A.map(med) : null; }
  for (let y = y0; y <= y1; y++) { const r = ref[y]; if (!r) continue; for (let x = x0; x <= x1; x++) { const i = y*N+x; if (on[i]) continue; const k = [0, 1, 2].map(j => d[i*4+j]/Math.max(8, r[j])), m = (k[0]+k[1]+k[2])/3; if (m < .87 && m > .25 && Math.max(...k)-Math.min(...k) < .2) R[i] = 1; } }
  // bỏ nét mảnh (kẽ gạch), rồi chỉ giữ phần dính vào chân
  const T = new Uint8Array(N*N), fat = 3; for (let y = y0+fat; y <= y1-fat; y++) for (let x = x0+fat; x <= x1-fat; x++) { let n = 0; for (let v = -fat; v <= fat; v++) for (let u = -fat; u <= fat; u++) { const i = (y+v)*N+x+u; n += R[i] | on[i]; } if (n > 40) T[y*N+x] = 1; }
  const Q = [], S = new Uint8Array(N*N); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y*N+x; if (!on[i] && T[i]) for (let v = -5; v <= 5 && !S[i]; v++) for (let u = -5; u <= 5; u++) { const q = i+v*N+u; if (q >= 0 && q < N*N && on[q]) { S[i] = 1; Q.push(i); break; } } }
  for (let k = 0; k < Q.length; k++) { const i = Q[k]; for (const q of [i-1, i+1, i-N, i+N]) if (q >= 0 && q < N*N && T[q] && !on[q] && !S[q]) { S[q] = 1; Q.push(q); } } if (Q.length < 30 || Q.length > area*.45) return null;
  const [o, x] = mk2(N, N), D = x.createImageData(N, N); for (const i of Q) { const X = i%N, Y = i/N|0; for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) if (X+u >= 0 && X+u < N && Y+v >= 0 && Y+v < N) D.data[(i+v*N+u)*4+3] = 255; } x.putImageData(D, 0, 0); return o;
}
/* step(a, b): đang khoanh người thứ a trên b. gone(): ảnh đã đổi thì thôi */
async function people(full, faces, step, gone) {
  const go = () => { if (gone()) throw new Error('gone'); }; await Lite.ready('find', 'touch', 'seg'); go(); step(0, 0); const L = sort(await find(full, go), faces, full.width, full.height), boxes = L.map(p => ({ x:p.x, y:p.y, w:p.w, h:p.h }));
  L.sort((a, b) => b.keep-a.keep || b.w*b.h-a.w*a.h); const far = L.filter(p => !p.keep), P = [...L.filter(p => p.keep).slice(0, 12), ...far.slice(0, MAX)], out = []; for (let i = 0; i < P.length; i++) { step(i+1, P.length); const o = await outline(full, P[i], go); if (o) out.push(o); }
  return { items:tidy(out), boxes, more:Math.max(0, far.length-MAX) };
}
/* hai khung ra cùng một người thì giữ một */
function tidy(L) { const K = []; for (const o of L.sort((a, b) => b.keep-a.keep || b.fit-a.fit)) if (!K.some(q => same(o, q) > .6)) K.push(o); return K; }
const same = (a, b) => { const l = Math.min(a.X, b.X), t = Math.min(a.Y, b.Y), s = Math.max(a.X+a.S, b.X+b.S, a.Y+a.S-t+l, b.Y+b.S-t+l)-l, n = 128, m = [a, b].map(o => { const [c, x] = mk2(n, n); x.drawImage(o.c, (o.X-l)*n/s, (o.Y-t)*n/s, o.S*n/s, o.S*n/s); const d = x.getImageData(0, 0, n, n).data; c.width = 0; return d; }); let i2 = 0, p = 0, q = 0; for (let i = 3; i < m[0].length; i += 4) { const A = m[0][i] > 127, B = m[1][i] > 127; p += A; q += B; i2 += A && B; } return i2/Math.max(1, Math.min(p, q)); };
/* chạm vào điểm (px, py) 0..1: xem cả ảnh trước, vật nhỏ thì phóng to xem lại cho viền khít */
async function at(full, px, py, gone) {
  const W = full.width, H = full.height; await Lite.ready('touch'); let best = null;
  const look = async (X, Y, S) => { const c = crop(full, X, Y, S, S, N), a = Math.min(N-1, Math.max(0, (px*W-X)/S*N|0)), b = Math.min(N-1, Math.max(0, (py*H-Y)/S*N|0)), v = await Lite.touch(c, (a+.5)/N, (b+.5)/N); c.width = 0; if (gone()) throw new Error('gone');
    let seed = null, d = 200; for (let y = Math.max(0, b-14); y < Math.min(N, b+15); y++) for (let x = Math.max(0, a-14); x < Math.min(N, a+15); x++) { const e = (x-a)**2+(y-b)**2; if (v[y*N+x] > .5 && e < d) { d = e; seed = y*N+x; } } if (seed == null) return null;
    const { on, n } = clean(v, null, seed), q = inner(v, (_, i) => on[i]); return { X, Y, S, v, on, n, q, span:Math.max(q.r-q.l, q.b-q.t)/N, edge:q.l < 2 || q.t < 2 || q.r > N-3 || q.b > N-3 }; };
  const S0 = Math.max(W, H), first = await look((W-S0)/2, (H-S0)/2, S0); best = first; let S = first ? 0 : S0*.35, cx = px*W, cy = py*H;
  for (let k = 0; k < 2; k++) { if (best) { if (best.span > .5) break; const { X, Y, S:s, q } = best; cx = X+(q.l+q.r)/2/N*s; cy = Y+(q.t+q.b)/2/N*s; S = Math.max(best.span*s*1.5, 64, 2.3*Math.abs(px*W-cx), 2.3*Math.abs(py*H-cy)); if (S > s*.8) break; }
    const r = await look(cx-S/2, cy-S/2, S); if (!r) break; if (best && r.edge && r.n > N*N*.5) break; best = r; } // phóng to quá mà chỉ còn thấy một phần vật thì giữ lượt trước
  if (!best) return null; const { X, Y, S:s, v, on, n, q } = best; if (n*(s/N)**2 > W*H*.42) return { big:true };
  const c = crop(full, X, Y, s, s, N), sh = shade(c, on, { l:q.l, t:q.t, w:q.r-q.l, h:q.b-q.t }); c.width = 0; // bóng của vật in dưới nền cũng xoá theo
  return { box:{ x:(X+q.l/N*s)/W, y:(Y+q.t/N*s)/H, w:(q.r-q.l)/N*s/W, h:(q.b-q.t)/N*s/H }, keep:false, tap:true, X, Y, S:s, c:toCanvas(v, on), sh };
}
/* khung của mọi người trong ảnh, để khi lấp nền không chép nhầm một người vào chỗ trống */
async function others(full, gone) { const go = () => { if (gone()) throw new Error('gone'); }; await Lite.ready('find'); return find(full, go); }
const free = L => { for (const o of L || []) { o.c.width = 0; if (o.sh) o.sh.width = 0; } };
/* vẽ món o lên x, với k là tỉ lệ từ ảnh lớn sang x; grow: nới mép thêm bao nhiêu điểm của x */
function draw(x, o, kx, ky, grow = 0, sh = false) { const a = [o.X*kx, o.Y*ky, o.S*kx, o.S*ky], M = sh && o.sh ? [o.c, o.sh] : [o.c]; x.imageSmoothingQuality = 'high'; for (const c of M) { x.drawImage(c, ...a); if (grow) for (let i = 0; i < 12; i++) { const t = i*Math.PI/6; x.drawImage(c, a[0]+Math.cos(t)*grow, a[1]+Math.sin(t)*grow, a[2], a[3]); } } }
/* những người đứng sát nhau thì xoá chung một lượt */
function groups(L) { const G = []; for (const o of L) { const b = o.box, near = G.filter(g => g.some(q => { const c = q.box, m = .25*Math.min(b.w, c.w); return b.x-m < c.x+c.w && c.x-m < b.x+b.w && b.y-m < c.y+c.h && c.y-m < b.y+b.h; })); for (const g of near) G.splice(G.indexOf(g), 1); G.push([o, ...near.flat()]); } return G.sort((a, b) => Math.max(...a.map(o => o.box.h))-Math.max(...b.map(o => o.box.h))); }
window.Pick = { others, people, at, free, draw, groups, find, sort };
})();
