/* Mụn: tìm các nốt nhỏ sẫm hoặc đỏ trên da mặt, và xoá một chỗ nhỏ cho nhanh (Erase chạy trên một ô quanh nốt). */
(function () {
'use strict';
const EYES = [[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7], [263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]];
const BROWS = [[70,63,105,66,107,55,65,52,53,46], [300,293,334,296,336,285,295,282,283,276]], NOSE = [64,98,97,2,326,327,294,250,19,20];
const FW = 640, MIN = 120, DARK = .012, RED = .035, MOST = 60; // cỡ nốt tính theo bề ngang mặt: nốt sẫm lớn hơn DARK coi là nốt ruồi, giữ lại
const rest = () => new Promise(r => setTimeout(r)), ctxOf = c => c.getContext('2d', { willReadFrequently:true });

/* thu nhỏ một ô của ảnh; thu từng nửa cho khỏi răng cưa */
function shrink(im, x, y, w, h, W, H) {
  let c = Shape.mk(w, h); ctxOf(c).drawImage(im, -x, -y);
  while (c.width > W*2) { const t = Shape.mk(c.width/2, c.height/2); ctxOf(t).drawImage(c, 0, 0, t.width, t.height); c.width = 0; c = t; }
  const o = Shape.mk(W, H), q = ctxOf(o); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, W, H); c.width = 0; return o;
}
/* trung bình quanh từng điểm, chỉ tính các điểm có trọng số */
function mean(v, on, w, h, r) {
  const s = new Float64Array((w+1)*(h+1)), n = new Float64Array((w+1)*(h+1)), out = new Float32Array(w*h).fill(-1), full = (2*r+1)**2;
  for (let y = 0; y < h; y++) { let a = 0, b = 0; for (let x = 0; x < w; x++) { const i = y*w+x; if (on[i]) { a += v[i]; b++; } const o = (y+1)*(w+1)+x+1; s[o] = s[o-w-1]+a; n[o] = n[o-w-1]+b; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x0 = Math.max(0, x-r), y0 = Math.max(0, y-r)*(w+1), x1 = Math.min(w, x+r+1), y1 = Math.min(h, y+r+1)*(w+1), k = n[y1+x1]-n[y0+x1]-n[y1+x0]+n[y0+x0]; if (k > full*.3) out[y*w+x] = (s[y1+x1]-s[y0+x1]-s[y1+x0]+s[y0+x0])/k; }
  return out;
}
/* chỗ được tìm: trong khuôn mặt, là da, cách xa mắt, mày, môi, lỗ mũi, tóc */
function area(P, fw, x0, y0, k, w, h, W, H, seg, hair) {
  const c = Shape.mk(w, h), x = ctxOf(c); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.setTransform(k, 0, 0, k, -x0*k, -y0*k); x.lineJoin = 'round';
  const path = L => { x.beginPath(); L.forEach((i, j) => j ? x.lineTo(...P[i]) : x.moveTo(...P[i])); x.closePath(); }, off = (L, r) => { x.fillStyle = x.strokeStyle = '#000'; path(L); x.fill(); x.lineWidth = fw*r*2; x.stroke(); };
  path(Shape.OVAL); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#000'; x.lineWidth = fw*.07; x.stroke();
  EYES.forEach(L => off(L, .05)); BROWS.forEach(L => off(L, .035)); off(Shape.LIP_OUT, .035); off(NOSE, .03);
  const d = x.getImageData(0, 0, w, h).data, on = new Uint8Array(w*h); let n = 0; for (let i = 0; i < on.length; i++) if (d[i*4] > 200) { on[i] = 1; n++; }
  const cut = (m, ok) => { const t = Shape.mk(w, h), y = ctxOf(t); y.drawImage(m, x0/W*m.width, y0/H*m.height, w/k/W*m.width, h/k/H*m.height, 0, 0, w, h); const q = y.getImageData(0, 0, w, h).data, o = on.slice(); let a = 0; for (let i = 0; i < o.length; i++) if (o[i]) { if (ok(q, i*4)) a++; else o[i] = 0; } t.width = 0; return [o, a]; };
  let r = on; if (seg && seg.width > 8) { const [o, a] = cut(seg, (q, i) => q[i] > 150); if (a > n*.4) r = o; } // tách da hỏng thì bỏ qua
  if (hair) { on.set(r); r = cut(hair, (q, i) => q[i] < 70)[0]; }
  c.width = 0; return r;
}
const mad = L => { L.sort((a, b) => a-b); const m = L[L.length>>1] || 0, q = L.map(v => Math.abs(v-m)).sort((a, b) => a-b); return (q[q.length>>1] || 0)*1.48; };

/* trả về { spots:[{x, y, r}] theo điểm ảnh của full, small: mặt quá nhỏ để tìm } */
async function find(full, faces, seg, hair) {
  const W = full.width, H = full.height, all = []; let small = faces.length > 0;
  for (const f of faces) {
    const { P, fw } = Shape.frame(f, W, H); if (fw < MIN) continue; small = false;
    const O = Shape.OVAL.map(i => P[i]), x0 = Math.max(0, Math.floor(Math.min(...O.map(p => p[0])))), y0 = Math.max(0, Math.floor(Math.min(...O.map(p => p[1])))), x1 = Math.min(W, Math.ceil(Math.max(...O.map(p => p[0])))), y1 = Math.min(H, Math.ceil(Math.max(...O.map(p => p[1])))); if (x1-x0 < 40 || y1-y0 < 40) continue;
    const k = Math.min(1, FW/fw), w = Math.round((x1-x0)*k), h = Math.round((y1-y0)*k), c = shrink(full, x0, y0, x1-x0, y1-y0, w, h), d = ctxOf(c).getImageData(0, 0, w, h).data, F = fw*k; c.width = 0;
    const on = area(P, fw, x0, y0, k, w, h, W, H, seg, hair); await rest();
    let L = new Float32Array(w*h), A = new Float32Array(w*h); for (let i = 0; i < L.length; i++) { const r = d[i*4]/255, g = d[i*4+1]/255; L[i] = .299*r+.587*g+.114*d[i*4+2]/255; A[i] = r-g; }
    const every = new Uint8Array(w*h).fill(1); L = mean(L, every, w, h, 1); A = mean(A, every, w, h, 1); for (let i = 0; i < L.length; i++) if (L[i] < 0 || A[i] === -1) on[i] = 0;
    // màu da quanh đó, tính lại lần hai sau khi bỏ các chỗ lệch
    const R = Math.max(5, Math.round(F*.05)), a1 = mean(L, on, w, h, R), b1 = mean(A, on, w, h, R), good = on.map((v, i) => v && a1[i] > 0 && Math.abs(a1[i]-L[i]) < .05 && Math.abs(A[i]-b1[i]) < .035 ? 1 : 0); await rest();
    const a2 = mean(L, good, w, h, R), b2 = mean(A, good, w, h, R), sl = [], sr = [], ok = new Uint8Array(w*h);
    for (let i = 0; i < L.length; i++) if (on[i] && a2[i] > 0 && b2[i] !== -1) { ok[i] = 1; if (i%7 === 0) { sl.push(a2[i]-L[i]); sr.push(A[i]-b2[i]); } }
    if (sl.length < 100) continue; const tl = Math.max(.05, mad(sl)*5), tr = Math.max(.035, mad(sr)*5), s = new Float32Array(w*h);
    for (let i = 0; i < s.length; i++) if (ok[i]) s[i] = Math.max((a2[i]-L[i])/tl, (A[i]-b2[i])/tr);
    // từng cụm điểm lệch màu: giữ cụm tròn, nhỏ, nằm trọn trong da
    const seen = new Uint8Array(w*h), C = [];
    for (let i = 0; i < s.length; i++) { if (seen[i] || s[i] <= 1) continue; const q = [i]; seen[i] = 1; let edge = false, top = 0, X = 0, Y = 0, dl = 0, dr = 0, l = w, e = 0, u = h, b = 0;
      for (let j = 0; j < q.length; j++) { const p = q[j], x = p%w, y = p/w|0; if (s[p] > top) top = s[p]; X += x; Y += y; dl += a2[p]-L[p]; dr += A[p]-b2[p]; l = Math.min(l, x); e = Math.max(e, x); u = Math.min(u, y); b = Math.max(b, y);
        for (let v = -1; v <= 1; v++) for (let g = -1; g <= 1; g++) { const x2 = x+g, y2 = y+v; if (x2 < 0 || y2 < 0 || x2 >= w || y2 >= h) { edge = true; continue; } const t = y2*w+x2; if (!ok[t]) edge = true; else if (!seen[t] && s[t] > 1) { seen[t] = 1; q.push(t); } } }
      const n = q.length; X /= n; Y /= n; let xx = 0, yy = 0, xy = 0, half = 0; for (const p of q) { const x = p%w-X, y = (p/w|0)-Y; xx += x*x; yy += y*y; xy += x*y; if (s[p] > top*.5) half++; }
      const T = xx+yy, D = Math.sqrt((xx-yy)**2+4*xy*xy), long = Math.sqrt((T+D+n*.17)/(T-D+n*.17)), size = 2*Math.sqrt(half/Math.PI)/F, red = dr/n > tr*.5 && dr > dl*.3, box = Math.max(e-l, b-u)+1;
      const bad = edge || n < 5 || (red ? top < 1.4 || size < .005 : top*tl < .11 || size < .003) || long > 2 || size > (red ? RED : DARK) || box > F*(red ? RED*1.7 : DARK*2);
      C.push({ x:X, y:Y, top, bad, px:bad && n > 4 ? q : null, r:Math.max(box/2, Math.sqrt(n/Math.PI)) }); }
    // chỗ dày đặc đốm nhỏ là tàn nhang, râu hoặc vân da: để yên
    const L2 = C.filter(a => !a.bad && C.filter(o => o.top > a.top*.5 && Math.hypot(o.x-a.x, o.y-a.y) < F*.08).length <= 7).sort((a, b) => b.top-a.top).slice(0, MOST);
    // vòng xoá dừng trước đốm được giữ lại ở sát bên, để đốm đó không bị cắt mất một phần
    for (const o of L2) { let m = 1e9; for (const c of C) if (c.px) for (const p of c.px) m = Math.min(m, (p%w-o.x)**2+((p/w|0)-o.y)**2); all.push({ x:x0+(o.x+.5)/k, y:y0+(o.y+.5)/k, r:Math.min(o.r/k*1.25+fw*.003, Math.max(o.r, Math.sqrt(m)-1.5)/k) }); } await rest();
  }
  return { spots:all, small };
}

/* lấp một chỗ nhỏ: box theo điểm ảnh của full, paint vẽ chỗ cần xoá theo cùng toạ độ */
async function heal(full, [x0, y0, x1, y1], paint) {
  const e = Math.max(x1-x0, y1-y0, 24)*.9+40, X = Math.max(0, Math.floor(x0-e)), Y = Math.max(0, Math.floor(y0-e)), w = Math.min(full.width, Math.ceil(x1+e))-X, h = Math.min(full.height, Math.ceil(y1+e))-Y; if (w < 8 || h < 8) return null;
  const im = Shape.mk(w, h), m = Shape.mk(w, h), q = ctxOf(m); ctxOf(im).drawImage(full, -X, -Y); q.translate(-X, -Y); paint(q);
  try { const p = await Erase.run(im, m, null, 5000); return p && { x:p.x+X, y:p.y+Y, c:p.c, bg:false, hole:null }; } finally { im.width = m.width = 0; }
}
/* các nốt sát nhau thì lấp chung, để mảnh vá này không chép lại nốt kia */
async function healAll(full, L, step) {
  const G = L.map(o => [o]), near = (A, B) => A.some(a => B.some(b => Math.hypot(a.x-b.x, a.y-b.y) < a.r+b.r+16)), out = [];
  for (let i = 0; i < G.length; i++) for (let j = i+1; j < G.length; j++) if (near(G[i], G[j])) { G[i].push(...G[j]); G.splice(j, 1); j = i; }
  for (const g of G) { step && step(); const p = await heal(full, [Math.min(...g.map(o => o.x-o.r)), Math.min(...g.map(o => o.y-o.r)), Math.max(...g.map(o => o.x+o.r)), Math.max(...g.map(o => o.y+o.r))], c => { c.beginPath(); for (const o of g) { c.moveTo(o.x+o.r, o.y); c.arc(o.x, o.y, o.r, 0, 7); } c.fill(); }); if (p) out.push(p); }
  return out;
}
window.Spots = { find, heal, healAll };
})();
