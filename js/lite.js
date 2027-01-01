/* Chạy mô hình bằng LiteRT thuần CPU, không đụng tới card đồ hoạ.
   Trên iPhone bộ tách người của MediaPipe có máy trả về mặt nạ trống, nên ở đó dùng bộ này trước; các máy khác dùng khi bộ kia hỏng.
   Xoá người phía sau và chạm để chọn vật (js/pick.js) cũng chạy bằng bộ này. Ảnh không rời khỏi máy. */
(function () {
'use strict';
const B = 'https://cdn.jsdelivr.net/npm/@litertjs/core@2.6.0/', M = 'https://storage.googleapis.com/mediapipe-models/', KEEP = 'meitan-lib-v1'; // khớp với LIBS, LIB trong sw.js
const URLS = { seg:'image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite', touch:'interactive_segmenter/magic_touch/float32/1/magic_touch.tflite', find:'object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite' };
let lib = null, line = Promise.resolve(); const mods = {};
const open = () => lib || (lib = import(B+'+esm').then(async L => { await L.loadLiteRt(B+'wasm/', { threads:false }); return L; }).catch(e => { lib = null; throw e; }));
async function file(k) {
  const u = M+URLS[k]; for (let n = 0;; n++) try { const r = await fetch(u); if (!r.ok) throw new Error('model '+r.status); const b = await r.arrayBuffer();
    if (location.protocol === 'https:' && 'serviceWorker' in navigator && !navigator.serviceWorker.controller) caches.open(KEEP).then(c => c.put(u, new Response(b, { headers:{ 'content-type':'application/octet-stream' } }))).catch(() => {});
    return b; } catch (e) { if (n > 1) throw e; await new Promise(q => setTimeout(q, 1200*(n+1))); }
}
/* blob: tệp đã tải sẵn, khỏi tải lần nữa */
const load = (k, blob) => mods[k] || (mods[k] = (async () => { const f = blob ? blob.arrayBuffer() : file(k); f.catch(() => {}); const L = await open(); return { L, m:await L.loadAndCompile(new Uint8Array(await f), { accelerator:'wasm' }) }; })().catch(e => { delete mods[k]; throw e; }));
const ready = (...K) => Promise.all(K.map(k => load(k)));
async function free(...K) { for (const k of K) { const p = mods[k]; delete mods[k]; if (p) try { await line; (await p).m.delete(); } catch {} } }
/* mỗi lúc chỉ chạy một phép */
const run = (k, arr, dims) => { const go = async () => { const { L, m } = await load(k), t = new L.Tensor(arr, dims); let r; try { r = await m.run([t]); return r.map(q => Float32Array.from(q.toTypedArray())); } finally { try { t.delete(); } catch {} for (const q of r || []) try { q.delete(); } catch {} } }; const p = line.then(go); line = p.catch(() => {}); return p; };
const pixels = (pic, w, h = w) => { const c = Shape.mk(w, h), x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.drawImage(pic, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; c.width = 0; return d; };

/* tách người: 6 lớp nền, tóc, da người, da mặt, quần áo, khác; mỗi lớp 256 x 256, từ 0 tới 1 */
async function seg(pic) {
  const d = pixels(pic, 256), n = 65536, a = new Float32Array(n*3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) a[i*3+j] = d[i*4+j]/127.5-1;
  const [y] = await run('seg', a, [1, 256, 256, 3]), P = Array.from({ length:6 }, () => new Float32Array(n));
  for (let i = 0; i < n; i++) { let m = -1e9, s = 0; for (let k = 0; k < 6; k++) m = Math.max(m, y[i*6+k]); for (let k = 0; k < 6; k++) s += P[k][i] = Math.exp(y[i*6+k]-m); for (let k = 0; k < 6; k++) P[k][i] /= s; }
  if (!P[0].every(v => v === v)) throw new Error('seg-nan'); return P;
}
/* vật nằm dưới điểm (px, py), toạ độ 0..1 của pic: 512 x 512, từ 0 tới 1 */
async function touch(pic, px, py) {
  const N = 512, d = pixels(pic, N), a = new Float32Array(N*N*4), X = px*N, Y = py*N;
  for (let i = 0; i < N*N; i++) { const o = i*4; a[o] = d[o]/255; a[o+1] = d[o+1]/255; a[o+2] = d[o+2]/255; a[o+3] = (i%N-X)**2+((i/N|0)-Y)**2 <= 9 ? 1 : 0; }
  return (await run('touch', a, [1, N, N, 4]))[0];
}
/* khung từng người, toạ độ 0..1 của pic */
const Q = 320; let anchors = null;
function grid() { if (anchors) return anchors; const A = []; for (let l = 3; l < 8; l++) { const s = 2**l, n = Math.ceil(Q/s); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let z = 0; z < 3; z++) for (const r of [1, 2, .5]) { const b = 3*s*2**(z/3), q = Math.sqrt(r); A.push((x+.5)*s, (y+.5)*s, b*q, b/q); } } return anchors = Float32Array.from(A); }
const over = (a, b) => { const w = Math.min(a.x+a.w, b.x+b.w)-Math.max(a.x, b.x), h = Math.min(a.y+a.h, b.y+b.h)-Math.max(a.y, b.y); return w > 0 && h > 0 ? w*h : 0; }, iou = (a, b) => { const i = over(a, b); return i/(a.w*a.h+b.w*b.h-i); };
async function people(pic, least = .3) {
  const n = Math.max(pic.width, pic.height), c = Shape.mk(Q, Q), x = c.getContext('2d', { willReadFrequently:true }), w = pic.width/n, h = pic.height/n; x.fillStyle = '#808080'; x.fillRect(0, 0, Q, Q); x.imageSmoothingQuality = 'high'; x.drawImage(pic, 0, 0, Q*w, Q*h);
  const d = x.getImageData(0, 0, Q, Q).data, a = new Uint8Array(Q*Q*3); c.width = 0; for (let i = 0; i < Q*Q; i++) { a[i*3] = d[i*4]; a[i*3+1] = d[i*4+1]; a[i*3+2] = d[i*4+2]; }
  const out = await run('find', a, [1, Q, Q, 3]), sc = out.find(q => q.length > 1e6), bx = out.find(q => q.length < 1e6), A = grid(), L = [];
  for (let i = 0; i < A.length/4; i++) { const s = sc[i*90]; if (s < least) continue; const o = i*4, W = Math.exp(bx[o+3])*A[o+2]/Q/w, H = Math.exp(bx[o+2])*A[o+3]/Q/h, X = (bx[o+1]*A[o+2]+A[o])/Q/w-W/2, Y = (bx[o]*A[o+3]+A[o+1])/Q/h-H/2, l = Math.max(0, X), t = Math.max(0, Y); L.push({ s, x:l, y:t, w:Math.min(1, X+W)-l, h:Math.min(1, Y+H)-t }); }
  L.sort((p, q) => q.s-p.s); const K = []; for (const p of L) if (p.w > 0 && p.h > 0 && !K.some(q => iou(p, q) > .5)) K.push(p); return K;
}
window.Lite = { load, ready, free, seg, touch, people, over, iou };
})();
