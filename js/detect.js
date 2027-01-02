/* Nhận diện mặt, dáng người, vùng da bằng MediaPipe. Mô hình tải về trình duyệt; ảnh không rời khỏi máy. */
(function () {
'use strict';
const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21', M = 'https://storage.googleapis.com/mediapipe-models/';
let mending = null, ready, ok = false, ever = false, off, used = false, runs = 0, idle;
/* Safari 16 có OffscreenCanvas nhưng không có WebGL trong đó, mà thư viện lại chọn nhầm khi app chạy từ màn hình chính: tự đưa canvas cho nó */
const board = () => { if (off == null) { off = false; try { const g = new OffscreenCanvas(1, 1).getContext('webgl2'); off = !!g; g.getExtension('WEBGL_lose_context').loseContext(); } catch {} } return off ? new OffscreenCanvas(1, 1) : document.createElement('canvas'); };
/* điện thoại: ba mô hình chiếm chừng 270 MB nên trả lại khi lưu, khi ghép ảnh hoặc khi rảnh; mất mạng thì giữ vì có thể không tải lại được */
const drop = t => { if (t.lite) { cpu = false; return void Lite.free('seg'); } const c = t.board; try { t.close(); } catch {} try { c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); } catch {} };
const close = o => o && o.then(D => { for (const k in D) drop(D[k]); }, () => {});
/* iPhone có thể thu lại card đồ hoạ của bộ nhận diện (app nằm nền, máy thiếu bộ nhớ) mà thư viện không báo lỗi: nó trả về mặt nạ trống hoặc của ảnh trước.
   Vì vậy trước và sau khi chạy đều hỏi xem còn không, mất thì dựng lại bộ đó */
const lost = t => { if (t.lite) return false; try { const g = t.board.getContext('webgl2'); return !g || g.isContextLost(); } catch { return true; } };
const refetch = async k => { for (let n = 0;; n++) try { const r = await fetch(M + PART[k][0]); if (!r.ok) throw new Error('model '+r.status); return await r.blob(); } catch (e) { if (n > 1) throw e; await new Promise(q => setTimeout(q, 800*(n+1))); } };
function free() { clearTimeout(idle); if (!used || runs || mending || !(navigator.maxTouchPoints > 1) || !navigator.onLine) return; const o = ready; ready = null; ok = false; close(o); const h = hand; hand = null; close(h); }
const rest = () => { clearTimeout(idle); if (used && !runs) idle = setTimeout(free, 20000); };
/* ba mô hình [địa chỉ, số byte]. App tự tải để đếm được phần đã về thật, rồi đưa cho thư viện dưới dạng tệp tạm trong máy (blob): thư viện vẫn đọc theo một lối như cũ, mỗi tệp chỉ tải một lần và đúng địa chỉ mà sw.js giữ.
   Lõi wasm vẫn để thư viện tự tải để vừa tải vừa dịch, nên chỉ tính vào tổng khi đã về hết. Đổi mô hình thì sửa cả số byte */
/* iPhone: bộ tách người của thư viện có máy trả về mặt nạ trống dù thử lại nhiều lần, nên ở đó chạy bằng js/lite.js */
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let cpu = false; const lite = async file => { await Lite.load('seg', file); cpu = true; return { lite:true, segment:async pic => { const P = await Lite.seg(pic); return { confidenceMasks:P.map(a => ({ width:256, height:256, getAsFloat32Array:() => a })) }; } }; };
const PART = { face:['face_landmarker/face_landmarker/float16/1/face_landmarker.task', 3758596], pose:['pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task', 9398198], seg:['image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite', 16371837] }, CORE = 2.1e6, MODELS = Object.values(PART).reduce((n, p) => n+p[1], 0);
const LIB = 'meitan-lib-v1'; // khớp với LIB trong sw.js
let saved = []; // tệp trang tự cất vào kho của worker
/* lần đầu mở app thì worker chưa đứng giữa: trang tự cất tệp vừa tải vào đúng kho của worker, để worker khỏi tải lại lần nữa */
const store = (u, b) => saved.push(caches.open(LIB).then(c => c.put(u, new Response(b, { headers:{ 'content-type':'application/octet-stream' } }))).catch(e => console.warn(e)));
let have = {}, job = null; // have: tệp đã về trọn mà lần tải bị ngắt, lần sau khỏi tải lại. job: lần tải đang chạy
async function part(k, J) {
  if (have[k]) { J.got[k] = PART[k][1]; return have[k]; }
  for (let n = 0;; n++) {
    J.got[k] = 0; const bare = location.protocol === 'https:' && 'serviceWorker' in navigator && !navigator.serviceWorker.controller; try {
      const r = await fetch(M + PART[k][0], { signal:J.ctl.signal }); if (!r.ok) throw new Error('model '+r.status); let b; J.beat++;
      if (r.body) { const rd = r.body.getReader(), L = []; for (;;) { const { done, value } = await rd.read(); if (done) break; L.push(value); J.got[k] += value.length; J.beat++; } b = new Blob(L); } else b = await r.blob();
      J.got[k] = PART[k][1]; if (bare) store(M + PART[k][0], b); return have[k] = b;
    } catch (e) { if (J.ctl.signal.aborted || n > 1) throw e; await new Promise(q => setTimeout(q, 1500*(n+1))); } // đổi từ Wi-Fi sang 4G: tự thử lại
  }
}
function load() {
  if (ready) return ready; const J = job = { got:{}, beat:0, ctl:new AbortController(), wasm:'' }, files = {}; for (const k in PART) (files[k] = part(k, J)).catch(() => {}); let t;
  const all = (async () => {
    const V = await import(CDN + '/vision_bundle.mjs'), fs = await V.FilesetResolver.forVisionTasks(CDN + '/wasm'); J.wasm = String(fs.wasmBinaryPath);
    const make = async (T, k, o, file, canvas = board()) => { const u = URL.createObjectURL(file || await files[k]); try { const t = await T.createFromOptions(fs, { baseOptions: { modelAssetPath: u, delegate: 'CPU' }, runningMode: 'IMAGE', canvas, ...o }); t.board = canvas; t.again = async other => { const f = await refetch(k), n = await make(T, k, o, f, other ? (canvas instanceof HTMLCanvasElement ? new OffscreenCanvas(1, 1) : document.createElement('canvas')) : undefined); drop(t); return n; }; if (!file) delete have[k]; return t; } finally { URL.revokeObjectURL(u); J.beat++; } };
    const [face, pose, seg] = await Promise.all([
      make(V.FaceLandmarker, 'face', { numFaces: 8, minFaceDetectionConfidence: .4, minFacePresenceConfidence: .4 }),
      make(V.PoseLandmarker, 'pose', { numPoses: 4 }),
      (async () => { const mp = f => make(V.ImageSegmenter, 'seg', { outputConfidenceMasks: true, outputCategoryMask: false }, f); if (!(window.Lite && (IOS || Detect.lite))) return mp(); const f = await files.seg; try { const t = await lite(f); t.again = async () => mp(await refetch('seg')); delete have.seg; return t; } catch (e) { console.warn(e); return mp(f); } })(),
    ]);
    return { face, pose, seg };
  })();
  // 45 giây không về thêm byte nào, hay về đủ rồi mà 5 phút chưa mở xong, thì coi như hỏng để bấm Thử lại được. Đếm theo nhịp nên lúc app nằm nền không bị tính
  const slow = new Promise((_, no) => { let was = -1, n = 0; t = setInterval(() => { if (J.beat !== was) { was = J.beat; n = 0; } else if (++n >= (sum(J) < MODELS ? 9 : 60)) no(new Error('models-slow')); }, 5000); });
  return ready = Promise.race([all, slow]).then(D => { clearInterval(t); ok = ever = true; have = {}; rest(); return D; }, e => { clearInterval(t); J.ctl.abort(); if (sum(J) >= MODELS) have = {}; ready = null; close(all); throw e; }); // tệp đã đủ mà vẫn hỏng thì lần sau tải mới
}
const sum = J => { let n = 0; for (const k in PART) n += Math.min(J.got[k] || 0, PART[k][1]); return n; };
/* đã tải được bao nhiêu trên bao nhiêu byte; all đủ rồi mà chưa xong là đang mở mô hình */
function step() { const J = job, n = J ? sum(J) : 0; let core = false; try { core = !!J && !!J.wasm && performance.getEntriesByName(J.wasm).length > 0; } catch {} return { n:n+(core ? CORE : 0), all:MODELS+CORE, full:n >= MODELS && core }; }
/* bàn tay: mô hình riêng (8 MB), chỉ tải khi mở thanh Cỡ bàn tay hoặc mở lại ảnh có chỉnh phần này */
let hand = null;
function loadHand() {
  if (hand) return hand; const all = (async () => {
    const V = await import(CDN + '/vision_bundle.mjs'), fs = await V.FilesetResolver.forVisionTasks(CDN + '/wasm'), canvas = board();
    const t = await V.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: M + 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'CPU' }, runningMode: 'IMAGE', canvas, numHands: 8, minHandDetectionConfidence: .4, minHandPresenceConfidence: .5 });
    t.board = canvas; return { hand: t };
  })();
  const p = hand = Promise.race([all, new Promise((_, no) => setTimeout(no, 300000, new Error('models-slow')))]).then(D => { rest(); return D; }, e => { if (hand === p) hand = null; close(all); throw e; }); return p;
}
/* 21 điểm mỗi bàn tay, theo 0..1 của ảnh, xếp từ trái sang phải. src: bản nhỏ để tìm cả ảnh; full: bản lớn để phóng to quanh cổ tay */
async function hands(src, full, poses) {
  used = true; runs++; clearTimeout(idle);
  try {
    const D = await loadHand(), W = src.width, H = src.height, d = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1]), out = [], px = L => L.map(p => [p[0]*W, p[1]*H]), size = P => Math.max(d(P[0], P[9]), d(P[5], P[17])*1.1), gap = (A, B) => A.reduce((s, p, i) => s+d(p, B[i]), 0)/A.length;
    // vùng vuông tâm (x, y), nửa cạnh r, đổi ra n điểm ảnh
    const look = (im, x, y, r, n) => { const k = im.width/W, t = Shape.mk(n, n), c = t.getContext('2d'); c.fillStyle = '#888'; c.fillRect(0, 0, n, n); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, im.width, im.height, (r-x)*n/(2*r), (r-y)*n/(2*r), im.width/k*n/(2*r), im.height/k*n/(2*r)); const L = D.hand.detect(t).landmarks.map(l => l.map(p => [x-r+p.x*2*r, y-r+p.y*2*r])); t.width = 0; return L; };
    const add = P => { const i = out.findIndex(Q => gap(P, Q) < Math.max(size(P), size(Q))*.45); if (i < 0) out.push(P); };
    const n = Math.max(W, H); look(src, n/2, n/2, n/2, Math.min(1280, n)).forEach(add);
    // tay nhỏ: đo lại trên bản phóng to cho chính xác
    for (let i = 0; i < out.length; i++) { const P = out[i], s = size(P); if (s > n*.09) continue; const X = P.map(p => p[0]), Y = P.map(p => p[1]), x = (Math.min(...X)+Math.max(...X))/2, y = (Math.min(...Y)+Math.max(...Y))/2, Q = look(full, x, y, s*1.9, 512).find(Q => gap(P, Q) < s*.4); if (Q) out[i] = Q; }
    for (const p of poses) { const P = px(p); for (const [e, w, L] of [[13, 15, [17, 19]], [14, 16, [18, 20]]]) {
      if (p[w][2] < .3 || p[w][0] < -.05 || p[w][0] > 1.05 || p[w][1] < -.05 || p[w][1] > 1.05) continue; const m = Shape.mid(P[L[0]], P[L[1]]), r = Math.max(d(P[e], P[w])*.6, d(P[11], P[12])*.3, d(P[w], m)*2, 20); if (out.some(Q => d(Q[0], P[w]) < r*.35)) continue;
      for (const k of [1, 1.7]) { const F = look(full, m[0], m[1], r*k, 512).filter(Q => d(Q[0], P[w]) < r*.9); F.forEach(add); if (F.length) break; } } }
    return out.map(P => P.map(p => [p[0]/W, p[1]/H].map(v => Math.round(v*1e5)/1e5))).sort((a, b) => avg(a, 0)-avg(b, 0));
  } catch (e) { const old = hand; hand = null; close(old); throw e; }
  finally { runs--; rest(); }
}
/* mặt nạ người có ôm ít nhất một khuôn mặt không (mũi, hai má, giữa mày, dưới môi). Không ôm mặt nào thì khoá nền sẽ giữ yên luôn khuôn mặt, kéo thanh nào cũng đứng im.
   Nhận canvas mặt nạ, hoặc { w, h, data } là khoảng cách tới người của Shape.distField */
const MIDFACE = [1, 50, 280, 9, 200];
function sees(m, faces) {
  if (!faces.length) return true; if (!m) return false; const w = m.w || m.width, h = m.h || m.height; if (!w || !h) return false; let d; try { d = m.data || m.getContext('2d').getImageData(0, 0, w, h).data; } catch { return false; }
  let any = false; for (const f of faces) { let n = 0, all = 0; for (const i of MIDFACE) { const x = f[i][0]*w|0, y = f[i][1]*h|0; if (x < 0 || y < 0 || x >= w || y >= h) continue; all++; const o = y*w+x; if (m.data ? d[o*2] < .006 : Math.max(d[o*4+1], d[o*4+2]) > 110) n++; } if (!all) continue; any = true; if (n*2 > all) return true; } return !any;
}
/* bản sao của mặt nạ người và tóc, để ngoài canvas: iPhone thiếu bộ nhớ có thể xoá trắng canvas mà không báo */
const spare = c => c ? { w:c.width, h:c.height, data:c.getContext('2d').getImageData(0, 0, c.width, c.height).data } : null;
const redo = s => { const c = Shape.mk(s.w, s.h); c.getContext('2d', { willReadFrequently:true }).putImageData(new ImageData(new Uint8ClampedArray(s.data), s.w, s.h), 0, 0); return c; };
const keep = (d, src) => { try { if (src) mendNeck(src, d); if (d.info.people) d.spare = { seg:spare(d.seg), hair:spare(d.hair) }; } catch (e) { console.warn(e); } return d; };
const avg = (f, i) => f.reduce((s, p) => s + p[i], 0) / f.length;

let dull = 0;
/* dựng lại bộ nào đã mất card đồ hoạ; gọi nhiều lần cùng lúc thì chỉ làm một lần */
const mend = D => mending || (mending = (async () => { for (const k in D) if (lost(D[k])) D[k] = await D[k].again(); })().finally(() => { mending = null; }));
/* vừa quay lại app hoặc sắp chọn ảnh: dựng sẵn để mở ảnh khỏi chờ. Lỗi thì thôi, lúc mở ảnh sẽ làm lại. only: chỉ sửa bộ đang có, không tải bộ đã trả */
async function warm(only) { if (!ever || runs || (!ready && only)) return false; clearTimeout(idle); try { await mend(await load()); return true; } catch (e) { console.warn(e); return false; } finally { if (!runs) { clearTimeout(idle); if (used) idle = setTimeout(free, 60000); } } }
async function run(src) {
  const D = await load(), W = src.width, H = src.height; await mend(D);
  const k = Math.min(1, 1280 / Math.max(W, H)), im = Shape.mk(W*k, H*k); im.getContext('2d').drawImage(src, 0, 0, im.width, im.height);
  // đệm thành ảnh vuông: mô hình đo lệch khi ảnh không vuông
  const n = Math.max(im.width, im.height), sq = Shape.mk(n, n), sx = sq.getContext('2d'), kx = n/im.width, ky = n/im.height;
  sx.fillStyle = '#888'; sx.fillRect(0, 0, n, n); sx.drawImage(im, 0, 0);
  const see = async (k, f) => { const r = f(D[k].detect(sq)); if (!lost(D[k])) return r; D[k] = await D[k].again(); return f(D[k].detect(sq)); };
  const faces = await see('face', r => r.faceLandmarks.map(l => l.map(p => [p.x*kx, p.y*ky])));
  const poses = await see('pose', r => r.landmarks.map(l => l.map(p => [p.x*kx, p.y*ky, p.visibility ?? 1])));
  // người lớn nhất trong ảnh đứng đầu: dùng làm chuẩn cho mức tự động và vùng chân
  const size = p => { const q = i => [p[i][0]*W, p[i][1]*H]; return Math.max(Shape.dist(q(11), q(12)), Shape.dist(Shape.mid(q(11), q(12)), Shape.mid(q(23), q(24)))); };
  poses.sort((a, b) => size(b)-size(a));
  // mặt nhỏ trong ảnh toàn thân: cắt vùng đầu, phóng to rồi nhận diện lại
  for (const p of poses) {
    const px = i => [p[i][0]*W, p[i][1]*H], c = px(0), r = Math.max(Shape.dist(px(7), px(8))*1.9, Shape.dist(px(11), px(12))*.62, 24);
    if (faces.some(f => Math.hypot(avg(f, 0)*W-c[0], avg(f, 1)*H-c[1]) < r*.8)) continue;
    const t = Shape.mk(512, 512), x = t.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, 512, 512); x.drawImage(src, c[0]-r, c[1]-r, 2*r, 2*r, 0, 0, 512, 512);
    const f = D.face.detect(t).faceLandmarks[0]; t.width = 0;
    if (f) faces.push(f.map(q => [(c[0]-r+q.x*2*r)/W, (c[1]-r+q.y*2*r)/H]));
  }
  faces.sort((a, b) => avg(a, 0)-avg(b, 0));
  // mặt nạ da = da mặt + da người
  let seg = null, hair = null, people = false, raw = true; const split = async pic => { const res = await D.seg.segment(pic), ms = res.confidenceMasks; seg = hair = null; people = false; flat = true;
  if (ms && ms.length >= 4) {
    let bg = ms[0].getAsFloat32Array(), a = ms[2].getAsFloat32Array(), b = ms[3].getAsFloat32Array(), up = null; const w = ms[2].width, h = ms[2].height, c = Shape.mk(w, h), x = c.getContext('2d'), d = x.createImageData(w, h);
    { let lo = 2, hi = -1; for (let i = 0; i < bg.length; i += 7) { const q = bg[i]; if (q < lo) lo = q; if (q > hi) hi = q; } flat = !(hi-lo > .2);
      // bản nhạt: không chỗ nào chắc là người, mọi lớp dồn về giữa. Kéo giãn lại, không thì áo bị coi là da hoặc nền rồi bị kéo theo
      if (!flat && lo > .12 && hi-lo < .8) { const k = 1/(hi-lo); up = t => Float32Array.from(t, v => Math.max(0, Math.min(1, (v-lo)*k))); bg = up(bg); a = up(a); b = up(b); } } // cả tấm một mức: bộ tách hỏng chứ không phải ảnh không có người
    for (let i = 0; i < a.length; i++) { d.data[i*4] = Math.min(1, a[i]+b[i])*255; d.data[i*4+1] = d.data[i*4+2] = (1-bg[i])*255; d.data[i*4+3] = 255; }
    x.putImageData(d, 0, 0);
    const small = faces.length && Math.max(...faces.map(f => Shape.frame(f, W, H).fw)) < .16*Math.max(W, H), s = Math.min(1, (small ? 512 : 256)/Math.max(w, h)); // mặt nhỏ (ảnh toàn thân) cần viền người mịn hơn
    seg = Shape.mk(w*s, h*s); seg.getContext('2d').drawImage(c, 0, 0, seg.width, seg.height);
    // tóc giữ ở một ảnh riêng, cùng cỡ, mép mềm
    { let t = ms[1].getAsFloat32Array(); if (up) t = up(t); for (let i = 0; i < t.length; i++) d.data[i*4] = d.data[i*4+1] = d.data[i*4+2] = Math.min(1, t[i])*255; x.putImageData(d, 0, 0); hair = Shape.mk(seg.width, seg.height); hair.getContext('2d').drawImage(c, 0, 0, hair.width, hair.height); }
    // đồ đội đầu, và cả búi tóc nhiều khi, bị xếp vào nhóm "khác" (ms[5]): kênh G của ảnh phụ
    const top = Shape.mk(seg.width, seg.height); { let t = ms[1].getAsFloat32Array(), u = ms[5] ? ms[5].getAsFloat32Array() : t; if (up) { t = up(t); u = up(u); } for (let i = 0; i < t.length; i++) { d.data[i*4] = Math.min(1, t[i])*255; d.data[i*4+1] = Math.min(1, u[i]+t[i])*255; } x.putImageData(d, 0, 0); top.getContext('2d').drawImage(c, 0, 0, top.width, top.height); }
    raw = sees(seg, faces) || faces.some(f => under(seg, f, W, H, 1, .1, .45) > .45); // xét trước khi keepPeople tô kín lòng khuôn mặt, không thì bản hỏng cũng trông như đúng
    const found = keepPeople(seg, faces, poses, top); top.width = 0;
    { const q = seg.getContext('2d').getImageData(0, 0, seg.width, seg.height).data; let m = 0; for (let i = 1; i < q.length; i += 4) if (q[i] > 128) m++; people = found && m > q.length/4*.004; }
  }
  res.close && res.close(); };
  // thấy mặt hoặc thân rõ mà mặt nạ lại trống: thử lại với bộ dựng mới, rồi với kiểu canvas kia và ảnh nhỏ cho đỡ tốn bộ nhớ, cuối cùng mới tự vẽ mặt nạ theo mốc mặt và dáng người
  const some = faces.length || poses.length; let hurt, flat = true; const go = async pic => { hurt = null; try { await split(pic); } catch (e) { hurt = e; seg = hair = null; people = false; } return people && !lost(D.seg); };
  let way = 0; if (!await go(im) && (hurt || lost(D.seg) || flat && some && dull < 2)) for (way = 1; way < 3; way++) {
    try { D.seg = await D.seg.again(way > 1); } catch (e) { hurt = e; continue; }
    const z = way > 1 ? Math.min(1, 512/Math.max(im.width, im.height)) : 1, t = z < 1 ? Shape.mk(im.width*z, im.height*z) : im; if (t !== im) t.getContext('2d').drawImage(im, 0, 0, t.width, t.height);
    const ok = await go(t); if (t !== im) t.width = 0; if (ok || !hurt && !flat || !some && !hurt) break; }
  // thư viện chịu thua: thử bộ chạy thuần CPU rồi mới phải đoán
  if (!people && some && window.Lite && !D.seg.lite) try { const t = await lite(); const old = D.seg; D.seg = t; if (await go(im)) { way = 5; t.again = async () => t; drop(old); } else { D.seg = old; Lite.free('seg'); } } catch (e) { console.warn(e); }
  if (people) dull = 0; else if (flat && some) dull++; // dựng lại hai ảnh liền vẫn trống thì thôi, khỏi bắt chờ ở mỗi ảnh
  // vẫn chưa được: khoanh từng người bằng một lần chạm vào thân hoặc mặt, sát viền hơn hẳn cách đoán
  if (!people && some && window.Lite) try { const g = await touched(src, faces, poses); if (g) { seg = g; hair = null; people = true; way = 6; } } catch (e) { console.warn(e); }
  if (!people && some) { const g = guess(src, faces, poses); if (g) { seg = g; hair = null; people = true; way = 9; } } if (!people && hurt && !some) throw hurt;
  // có vùng người mà hụt cả mặt lẫn cổ: đắp thêm bản đoán theo mốc mặt vào, nhanh hơn hẳn dựng lại bộ tách
  let patch = way === 6 || way === 9; if (people && !raw) { const g = guess(src, faces, poses); if (g) { patch = true; const x = seg.getContext('2d'); x.save(); x.globalCompositeOperation = 'lighten'; x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, seg.width, seg.height); x.restore(); g.width = 0; } }
  im.width = sq.width = 0; // trả bộ nhớ canvas ngay, không đợi trình duyệt dọn
  const more = analyse(src, faces, seg), feet = poses.flatMap(p => [p[27], p[28]].filter(k => k[2] > .5 && k[1] < 1));
  more.info.people = people; more.info.patch = patch; more.info.way = way; more.info.why = way ? way+(D.seg.lite ? 'L' : 'M')+(hurt ? 'x' : flat ? '0' : '') : ''; more.info.weak = people && (way === 9 || thin(seg, faces, W, H)); more.info.focus = faces.length ? [more.info.flash[0], Math.min(.6, more.info.flash[1]+.2)] : [.5, .5]; more.info.ground = feet.length ? Math.min(1, Math.max(...feet.map(k => k[1]))+.02) : 0;
  return keep({ faces, poses, ...more, ...hairOf(src, hair, more.info, faces) }, src);
}

/* bộ nhận diện hỏng giữa chừng thì bỏ đi, lần mở ảnh sau dựng lại từ đầu */
async function safeRun(src) {
  used = true; runs++; clearTimeout(idle);
  try { return await run(src); }
  catch (e) { const old = ready; ready = null; ok = false; close(old); throw e; }
  finally { runs--; rest(); }
}

/* khoanh người bằng mô hình chạm (js/lite.js): chạm giữa mặt và giữa thân rồi gộp lại. Màu da lấy từ bản đoán. Không tin được thì trả về null */
async function touched(src, faces, poses) {
  const W = src.width, H = src.height, n = Math.max(W, H), N = 512, sq = Shape.mk(N, N), x = sq.getContext('2d', { willReadFrequently:true }), k = N/n, ox = (n-W)/2, oy = (n-H)/2; x.fillStyle = '#808080'; x.fillRect(0, 0, N, N); x.imageSmoothingQuality = 'high'; x.drawImage(src, ox*k, oy*k, W*k, H*k);
  const P = [], put = (X, Y) => { if (X > .01 && Y > .01 && X < .99 && Y < .99) P.push([(X*W+ox)/n, (Y*H+oy)/n]); }, face = f => { const a = f[10], b = f[152], up = q => [b[0]+(a[0]-b[0])*q, b[1]+(a[1]-b[1])*q]; put(f[1][0], f[1][1]); put(...up(1.14)); put(...up(-.55)); };
  const size = p => Math.hypot((p[11][0]-p[23][0])*W, (p[11][1]-p[23][1])*H), big = Math.max(0, ...poses.map(size)); for (const p of poses.filter(p => size(p) > big*.45).slice(0, 3)) { const q = (i, j) => [0, 1].map(c => (p[i][c]+p[j][c])/2), a = q(11, 12), b = q(23, 24); put(a[0]*.6+b[0]*.4, a[1]*.6+b[1]*.4); put(p[0][0], p[0][1]); put(...q(25, 26)); }
  const w0 = f => Shape.frame(f, W, H).fw, top = Math.max(0, ...faces.map(w0)); for (const f of faces.filter(f => w0(f) > top*.55).slice(0, 4)) face(f);
  const M = new Float32Array(N*N); let hit = 0; for (const [a, b] of P) { const v = await Lite.touch(sq, a, b); let c = 0; for (let i = 0; i < v.length; i++) if (v[i] > .5) c++; if (c < 60 || c > W*H*k*k*.85) continue; hit++; for (let i = 0; i < v.length; i++) if (v[i] > M[i]) M[i] = v[i]; } Lite.free('touch'); sq.width = 0; if (!hit) return null;
  // mọi khuôn mặt chính và phần thân phải nằm trong vùng vừa khoanh
  const inside = ([a, b]) => M[Math.min(N-1, b*N|0)*N+Math.min(N-1, a*N|0)] > .4; if (!P.length || P.filter(inside).length < P.length*.6) return null;
  const g = guess(src, faces, poses), s = Math.min(1, 512/n), c = Shape.mk(W*s, H*s), y = c.getContext('2d', { willReadFrequently:true }), t = Shape.mk(N, N), z = t.getContext('2d'), D = z.createImageData(N, N); for (let i = 0; i < N*N; i++) { const q = M[i]*255; D.data[i*4] = D.data[i*4+1] = D.data[i*4+2] = q; D.data[i*4+3] = 255; } z.putImageData(D, 0, 0); y.imageSmoothingQuality = 'high'; y.drawImage(t, ox*k, oy*k, W*k, H*k, 0, 0, c.width, c.height); t.width = 0;
  const I = y.getImageData(0, 0, c.width, c.height), e = Shape.mk(c.width, c.height), ex = e.getContext('2d'); if (g) { ex.drawImage(g, 0, 0, e.width, e.height); g.width = 0; } const S = ex.getImageData(0, 0, e.width, e.height).data; e.width = 0; for (let i = 0; i < S.length; i += 4) I.data[i] = Math.min(I.data[i], S[i]); y.putImageData(I, 0, 0); return c;
}

/* mặt nạ dự phòng khi bộ tách nền không chạy được: vẽ mặt, đầu, cổ, vai, tay chân theo mốc đã nhận ra rồi cho mép bám theo màu ảnh.
   Kênh như mặt nạ thường: R da, G và B là người */
function guess(src, faces, poses) {
  const W = src.width, H = src.height, k = 256/Math.max(W, H), w = Math.max(1, Math.round(W*k)), h = Math.max(1, Math.round(H*k)), c = Shape.mk(w, h), x = c.getContext('2d', { willReadFrequently:true }), N = w*h; x.drawImage(src, 0, 0, w, h); const I = x.getImageData(0, 0, w, h).data;
  const draw = f => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; f(); const d = x.getImageData(0, 0, w, h).data, o = new Uint8Array(N); for (let i = 0; i < N; i++) o[i] = d[i*4] > 127 ? 1 : 0; return o; };
  const poly = L => { x.beginPath(); L.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fill(); };
  // tóc tối hơn da rõ rệt thì lần theo màu tóc từ ngay trên trán lên tới đỉnh và ra hai bên
  const lum = (X, Y) => { const i = ((Y|0)*w+(X|0))*4; return X < 0 || Y < 0 || X >= w || Y >= h ? -1 : I[i]*.3+I[i+1]*.59+I[i+2]*.11; }, tops = faces.map(f => { const F = Shape.frame(f, w, h), { P, u, v, fw, fh } = F, at = (a, b) => [P[10][0]+u[0]*a*fw+v[0]*b*fh, P[10][1]+u[1]*a*fw+v[1]*b*fh];
    const nth = (L, t) => { const q = L.filter(v => v >= 0).sort((a, b) => a-b); return q.length ? q[q.length*t|0] : -1; }, row = (A, B) => A.flatMap(a => B.map(b => lum(...at(a, b)))), skin = nth(row([-.3, -.15, 0, .15, .3], [.1, .35, .5, .65]), .65), hair = nth(row([-.25, -.12, 0, .12, .25], [-.06, -.1, -.14, -.18]), .35); if (hair < 0 || hair > skin*.5) return null;
    const S = new Uint8Array(N), T = [], ok = (X, Y) => { const l = lum(X, Y), dx = X-P[10][0], dy = Y-P[10][1], a = (dx*u[0]+dy*u[1])/fw, b = (dx*v[0]+dy*v[1])/fh; return l >= 0 && l < Math.max(hair+26, hair*1.5) && l < skin*.62 && (a/.82)**2+((b-.14)/(b < .14 ? .72 : .5))**2 < 1; };
    for (const a of [-.25, -.12, 0, .12, .25]) for (const b of [-.06, -.1, -.14, -.18]) { const q = at(a, b), i = (q[1]|0)*w+(q[0]|0); if (ok(...q) && !S[i]) { S[i] = 1; T.push(i); } }
    for (let k = 0; k < T.length; k++) { const i = T[k], X = i%w, Y = i/w|0; for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const q = (Y+b)*w+X+a; if (X+a >= 0 && X+a < w && Y+b >= 0 && Y+b < h && !S[q] && ok(X+a, Y+b)) { S[q] = 1; T.push(q); } } }
    return S; }).filter(Boolean);
  // g: to ra hay thu vào bao nhiêu; lõi chắc chắn là người thì thu vào, vùng có thể là người thì nới ra
  const body = g => () => {
    for (const f of faces) { const F = Shape.frame(f, w, h), { P, u, v, fw, fh } = F, at = (p, a, b) => [p[0]+u[0]*a*fw+v[0]*b*fh, p[1]+u[1]*a*fw+v[1]*b*fh], c0 = Shape.mid(P[10], P[152]);
      poly(Shape.OVAL.map(i => [c0[0]+(P[i][0]-c0[0])*(1+g*.16), c0[1]+(P[i][1]-c0[1])*(1+g*.1)]));
      if (g > 0) { const t = at(c0, 0, -.22); x.beginPath(); x.ellipse(t[0], t[1], fw*.66, fh*.68, Math.atan2(u[1], u[0]), 0, 7); x.fill(); } else { poly([at(P[109], .06, 0), at(P[338], -.06, 0), at(P[338], -.1, -.1), at(P[109], .1, -.1)]); }
      const n = .34+g*.1; poly([at(P[152], -n, -.3), at(P[152], n, -.3), at(P[152], n, .2+g*.14), at(P[152], -n, .2+g*.14)]);
      if (!poses.some(p => { const a = Shape.mid(p[11], p[12]); return Math.hypot(a[0]*w-P[152][0], a[1]*h-P[152][1]) < fh*1.6; })) poly([at(P[152], -.4-g*.1, .2), at(P[152], .4+g*.1, .2), at(P[152], 1.1+g*.25, .55-g*.1), at(P[152], 1.2+g*.3, 3), at(P[152], -1.2-g*.3, 3), at(P[152], -1.1-g*.25, .55-g*.1)]); }
    for (const p of poses) { const q = i => [p[i][0]*w, p[i][1]*h], sw = Shape.dist(q(11), q(12)) || 1, hw = Shape.dist(q(23), q(24)), t = Math.max(sw, hw), e = t*(.16+g*.1); x.lineWidth = e*2;
      const L = [q(11), q(12), q(24), q(23)]; poly(L); x.beginPath(); L.forEach((a, i) => x[i ? 'lineTo' : 'moveTo'](...a)); x.closePath(); x.stroke();
      for (const [a, b, r] of [[11,13,.2],[13,15,.15],[12,14,.2],[14,16,.15],[15,19,.14],[16,20,.14],[23,25,.3],[25,27,.2],[24,26,.3],[26,28,.2],[27,31,.13],[28,32,.13]]) if (p[a][2] > .4 && p[b][2] > .4) { x.lineWidth = t*(r+g*.1)*2*.75; x.beginPath(); x.moveTo(...q(a)); x.lineTo(...q(b)); x.stroke(); } } };
  const sure = draw(body(-.6)), may = draw(body(1)); for (const S of tops) for (let i = 0; i < N; i++) if (S[i]) sure[i] = may[i] = 1; let n = 0; for (let i = 0; i < N; i++) n += sure[i]; if (n < N*.004) { c.width = 0; return null; }
  // giữa hai vùng: so màu quanh đó với màu người và màu nền gần nhất, vài lượt cho mép khít
  const A = new Float32Array(N); for (let i = 0; i < N; i++) A[i] = sure[i] ? 1 : may[i] ? .5 : 0;
  const box = (a, r) => { const o = new Float32Array(N), t = new Float32Array(N); for (let y = 0; y < h; y++) { let s = 0, q = y*w; for (let i = -r; i < w; i++) { if (i+r < w) s += a[q+i+r]; if (i-r-1 >= 0) s -= a[q+i-r-1]; if (i >= 0) t[q+i] = s; } } for (let i = 0; i < w; i++) { let s = 0; for (let y = -r; y < h; y++) { if (y+r < h) s += t[(y+r)*w+i]; if (y-r-1 >= 0) s -= t[(y-r-1)*w+i]; if (y >= 0) o[y*w+i] = s; } } return o; };
  // bảng màu: màu này gặp ở phần chắc là người nhiều hơn hay ở phần chắc là nền nhiều hơn
  const B3 = 14, bin = Uint16Array.from({ length:N }, (_, i) => (I[i*4]*B3>>8)*B3*B3+(I[i*4+1]*B3>>8)*B3+(I[i*4+2]*B3>>8)), hist = on => { const a = new Float32Array(B3**3); let all = 0; for (let i = 0; i < N; i++) if (on(i)) { a[bin[i]]++; all++; } const o = new Float32Array(B3**3); for (let i = 0; i < o.length; i++) { const r = i/B3/B3|0, g = (i/B3|0)%B3, b = i%B3; let t = a[i]*4; if (r) t += a[i-B3*B3]; if (r < B3-1) t += a[i+B3*B3]; if (g) t += a[i-B3]; if (g < B3-1) t += a[i+B3]; if (b) t += a[i-1]; if (b < B3-1) t += a[i+1]; o[i] = t/(all || 1); } return o; };
  for (let z = 0; z < 6; z++) { const hf = hist(i => A[i] > .7), hb = hist(i => A[i] < .3), like = i => (hf[bin[i]]+2e-4)/(hf[bin[i]]+hb[bin[i]]+4e-4); const r = [20, 16, 12, 9, 7, 5][z], fg = new Float32Array(N), bg = new Float32Array(N); for (let i = 0; i < N; i++) { fg[i] = A[i] > .7 ? 1 : 0; bg[i] = A[i] < .3 ? 1 : 0; } const nf = box(fg, r), nb = box(bg, r), mf = [], mb = []; for (let q = 0; q < 3; q++) { const t = new Float32Array(N), s = new Float32Array(N); for (let i = 0; i < N; i++) { t[i] = fg[i]*I[i*4+q]; s[i] = bg[i]*I[i*4+q]; } mf.push(box(t, r)); mb.push(box(s, r)); }
    for (let i = 0; i < N; i++) { if (sure[i] || !may[i]) continue; if (!nf[i] || !nb[i]) { A[i] = nf[i] ? .8 : nb[i] ? .2 : .5; continue; } let a = 0, b = 0; for (let q = 0; q < 3; q++) { a += (I[i*4+q]-mf[q][i]/nf[i])**2; b += (I[i*4+q]-mb[q][i]/nb[i])**2; } a = Math.sqrt(a)+6; b = Math.sqrt(b)+6; A[i] = .45*b/(a+b)+.55*like(i); }
    const s = box(A, 1), m = box(new Float32Array(N).fill(1), 1); for (let i = 0; i < N; i++) if (!sure[i] && may[i]) A[i] = s[i]/m[i]; }
  // làm mịn rồi chỉ giữ mảng liền với lõi
  { const t = box(A, 2), m = box(new Float32Array(N).fill(1), 2), on = new Uint8Array(N), L = []; for (let i = 0; i < N; i++) { A[i] = may[i] ? Math.max(sure[i], t[i]/m[i]) : 0; if (sure[i]) { on[i] = 1; L.push(i); } }
    while (L.length) { const i = L.pop(), a = i%w; for (const [j, ok] of [[i-1, a > 0], [i+1, a < w-1], [i-w, i >= w], [i+w, i+w < N]]) if (ok && !on[j] && A[j] > .42) { on[j] = 1; L.push(j); } } for (let i = 0; i < N; i++) if (!on[i]) A[i] = Math.min(A[i], .35); }
  // da: trong vùng người, màu gần với má và trán
  const S = faces.map(f => { const P = Shape.frame(f, w, h).P, r = [0, 0, 0]; let n = 0; for (const j of [50, 280, 205, 425, 151]) { const a = P[j][0]|0, b = P[j][1]|0; if (a < 0 || b < 0 || a >= w || b >= h) continue; n++; for (let q = 0; q < 3; q++) r[q] += Math.log(I[(b*w+a)*4+q]+8); } return n ? r.map(v => v/n) : null; }).filter(Boolean);
  const d = x.createImageData(w, h), lim = (a, b, t) => Math.max(0, Math.min(1, (t-a)/(b-a)));
  for (let i = 0; i < N; i++) { const a = lim(.35, .65, A[i]); let sk = 0; for (const r of S) { const l = [0, 1, 2].map(q => Math.log(I[i*4+q]+8)-r[q]), e = Math.hypot(l[0]-l[1], l[1]-l[2]); sk = Math.max(sk, (1-lim(.13, .26, e))*(1-lim(1, 1.5, -l[1]))*(1-lim(.3, .5, l[1]))); } d.data[i*4] = a*sk*255; d.data[i*4+1] = d.data[i*4+2] = a*255; d.data[i*4+3] = 255; }
  for (const f of faces) { const P = Shape.frame(f, w, h).P; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; poly(Shape.OVAL.map(i => P[i])); const m = x.getImageData(0, 0, w, h).data; for (let i = 0; i < N; i++) if (m[i*4] > 127) d.data[i*4] = Math.max(d.data[i*4], m[i*4]); }
  x.putImageData(d, 0, 0); return c;
}
/* mặt nạ người chỉ giữ phần dính với mặt/thân đã nhận diện, bỏ tượng hay hình người ở nền */
function keepPeople(seg, faces, poses, extra) {
  const seeds = [...faces.flatMap(f => [...[1, 10, 152, 50, 280].map(i => f[i]), ...[.6, 1, 1.6, 2.4].map(k => [f[152][0]+(f[152][0]-f[10][0])*k*.5, f[152][1]+(f[152][1]-f[10][1])*k])]), ...poses.flatMap(p => [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].filter(i => p[i][2] > .5).map(i => p[i]))]; if (!seeds.length) return true;
  const w = seg.width, h = seg.height, x = seg.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data, on = new Uint8Array(w*h), st = [];
  const push = (a, b) => { if (a < 0 || b < 0 || a >= w || b >= h) return; const i = b*w+a; if (!on[i] && d[i*4+1] > 140) { on[i] = 1; st.push(i); } };
  for (const q of seeds) push(q[0]*w|0, q[1]*h|0);
  while (st.length) { const i = st.pop(), a = i%w, b = i/w|0; push(a+1, b); push(a-1, b); push(a, b+1); push(a, b-1); }
  const any = on.includes(1); if (!any) return false;
  // phía trên vai chỉ nhận vùng quanh đầu và cánh tay, để vật ngay sau đầu không bị tính là người.
  // Kênh B giữ bản chưa cắt (búi tóc, mũ) cho việc khoá nền
  const heads = faces.map(f => { const y0 = f[10][1]*h, y1 = f[152][1]*h, x0 = f[10][0]*w, x1 = f[152][0]*w, r = Math.hypot(x1-x0, y1-y0)/2; return [(x0+x1)/2, (y0+y1)/2, r]; });
  const bones = [], tops = heads.map(q => q[1]+q[2]*1.5);
  for (const p of poses) { const q = i => [p[i][0]*w, p[i][1]*h], sw = Math.hypot(q(11)[0]-q(12)[0], q(11)[1]-q(12)[1]); tops.push(Math.min(q(11)[1], q(12)[1])-sw*.22);
    for (const [i, j] of [[11,12],[11,13],[12,14],[13,15],[14,16],[15,19],[16,20]]) if (p[i][2] > .4 && p[j][2] > .4) bones.push([...q(i), ...q(j), Math.max(sw*.24, 3)]); }
  const top = Math.min(...tops), tie = new Uint8Array(w*h);
  // tóc, mũ dính liền với đầu (búi cao, tóc phồng) thì không cắt; lan từ vùng quanh mặt, chừa thêm 2 điểm cho mép mềm.
  // Tóc được đi tới 3 lần nửa mặt. Nhóm "khác" mà vươn quá 2,6 lần hay ra tận mép ảnh thì là đồ vật phía sau, bỏ cả mảng
  if (extra && heads.length) { const m = extra.getContext('2d').getImageData(0, 0, w, h).data, far = (a, b) => Math.min(...heads.map(([cx, cy, r]) => Math.hypot(a-cx, b-cy)/r));
    const spread = (ch, lim) => { const T = new Uint8Array(w*h), L = []; let out = false; const add = (a, b, k) => { const i = b*w+a; if (a < 0 || b < 0 || a >= w || b >= h || T[i] || m[i*4+ch] < 90 || d[i*4+1] < 90) return; if (far(a, b) > k) { if (k === lim) out = true; return; } if ((!a || !b || a === w-1) && far(a, b) > 1.75) out = true; T[i] = 1; L.push(i); };
      for (let b = 0; b < Math.min(h, top); b++) for (let a = 0; a < w; a++) add(a, b, 1.35);
      while (L.length) { const i = L.pop(), a = i%w, b = i/w|0; add(a+1, b, lim); add(a-1, b, lim); if (b+1 < top) add(a, b+1, lim); add(a, b-1, lim); } return out && ch ? null : T; };
    for (const T of [spread(0, 3), spread(1, 2.6)]) if (T) for (let i = 0; i < T.length; i++) if (T[i]) tie[i] = 1;
    for (let n = 0; n < 2; n++) { const o = tie.slice(); for (let i = 0; i < o.length; i++) if (o[i]) { const a = i%w; if (a) tie[i-1] = 1; if (a < w-1) tie[i+1] = 1; if (i >= w) tie[i-w] = 1; if (i+w < o.length) tie[i+w] = 1; } } }
  if (heads.length) for (let b = 0; b < Math.min(h, top); b++) for (let a = 0; a < w; a++) { const i = (b*w+a)*4+1; if (!d[i] || tie[b*w+a]) continue; let k = 0;
    for (const [cx, cy, r] of heads) k = Math.max(k, 1-(Math.hypot(a-cx, (b-cy)*(b < cy ? .95 : .7))/r-1.4)/.3);
    for (const [x0, y0, x1, y1, r] of bones) { const X = x1-x0, Y = y1-y0, t = Math.max(0, Math.min(1, ((a-x0)*X+(b-y0)*Y)/(X*X+Y*Y || 1))); k = Math.max(k, 2-Math.hypot(a-x0-X*t, b-y0-Y*t)/r); }
    d[i] *= Math.max(0, Math.min(1, k)); }
  // chừa thêm một viền nhỏ quanh phần đã giữ: nở theo hàng rồi theo cột
  const R = Math.max(2, Math.round(Math.max(w, h)/128)), row = new Uint8Array(w*h), grow = (A, B, n, st, m, ln) => { for (let l = 0; l < n; l++) { let left = -1e9; const o = l*ln; for (let i = 0; i < m; i++) { if (A[o+i*st]) left = i; if (i-left <= R) B[o+i*st] = 1; } left = 1e9; for (let i = m-1; i >= 0; i--) { if (A[o+i*st]) left = i; if (left-i <= R) B[o+i*st] = 1; } } }, keep = new Uint8Array(w*h);
  grow(on, row, h, 1, w, w); grow(row, keep, w, w, h, 1);
  for (let i = 0; i < w*h; i++) if (!keep[i]) d[i*4+1] = d[i*4+2] = 0;
  // lòng khuôn mặt luôn tính là người, kể cả khi đeo kính hay bộ tách nền bị thủng
  for (const [cx, cy, r] of heads) for (let b = Math.max(0, cy-r|0); b < Math.min(h, cy+r); b++) for (let a = Math.max(0, cx-r|0); a < Math.min(w, cx+r); a++) if (Math.hypot((a-cx)/.62, b-cy) < r*.92) d[(b*w+a)*4+1] = d[(b*w+a)*4+2] = 255;
  x.putImageData(im, 0, 0);
  return true;
}
/* phần diện tích ngay dưới cằm (từ t0 tới t1 lần chiều cao mặt) mà kênh ch của mặt nạ nhận; ảnh cắt sát cằm thì trả null */
function under(seg, f, W, H, ch, t0, t1) {
  const w = seg.width, h = seg.height, d = seg.getContext('2d').getImageData(0, 0, w, h).data, c = [f[152][0]*W, f[152][1]*H], v = [c[0]-f[10][0]*W, c[1]-f[10][1]*H]; let n = 0, m = 0;
  for (let j = 0; j < 8; j++) for (let i = -3; i <= 3; i++) { const t = t0+(t1-t0)*j/7, s = i*.07, x = (c[0]+v[0]*t-v[1]*s)/W, y = (c[1]+v[1]*t+v[0]*s)/H; if (x < 0 || y < 0 || x >= 1 || y >= 1) continue; n++; if (d[((y*h|0)*w+(x*w|0))*4+ch] > 128) m++; }
  return n > 27 ? m/n : null;
}
/* bộ tách người bỏ sót cổ, hoặc xếp da cổ vào quần áo: khoá nền sẽ giữ yên cả vùng dưới cằm, kéo Nọng cằm hay Mỡ dưới hàm mà hình đứng im.
   Lấy phần cổ từ bản đoán theo mốc mặt và màu da đắp vào. Trả về true nếu có sửa */
function neckIn(src, d) {
  const { seg, faces, poses } = d; if (!seg || !d.info.people || !faces.length) return false; const W = src.width, H = src.height, w = seg.width, h = seg.height, big = Math.max(...faces.map(f => Shape.frame(f, W, H).fw));
  const need = faces.map(f => { if (Shape.frame(f, W, H).fw < big*.4) return 0; const a = under(seg, f, W, H, 1, .06, .34); if (a === null) return 0; if (a < .45) return 2; const b = under(seg, f, W, H, 0, .04, .18); return b !== null && b < .25 ? 1 : 0; }); if (!need.some(Boolean)) return false;
  const g = guess(src, faces, poses); if (!g) return false; const c = Shape.mk(w, h), x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(seg, 0, 0); const I = x.getImageData(0, 0, w, h), D = I.data, t = Shape.mk(w, h), y = t.getContext('2d', { willReadFrequently:true }); y.imageSmoothingQuality = 'high'; y.drawImage(g, 0, 0, w, h); const G = y.getImageData(0, 0, w, h).data; let any = false; const e = q => (q = Math.max(0, Math.min(1, q)), q*q*(3-2*q));
  faces.forEach((f, n) => { if (!need[n]) return; if (need[n] < 2 && !(under(g, f, W, H, 0, .04, .18) > .12)) return; any = true; // bản đoán cũng không thấy da dưới cằm (khăn, râu kín) thì để nguyên; cổ áo ôm sát thì chỉ hở một dải hẹp
    const a = f[152][0]*W, b = f[152][1]*H, X = a-f[10][0]*W, Y = b-f[10][1]*H, l = X*X+Y*Y; for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const p = (i+.5)/w*W-a, q = (j+.5)/h*H-b, u = (p*X+q*Y)/l, s = Math.abs(q*X-p*Y)/l; if (u < -.45 || u > .7 || s > .55) continue; const z = e((u+.45)/.12)*e((.7-u)/.15)*e((.55-s)/.1); D[k] = Math.max(D[k], G[k]*z); for (const c of [1, 2]) D[k+c] = Math.max(D[k+c], G[k]*z); if (need[n] > 1) { D[k+1] = Math.max(D[k+1], G[k+1]*z); D[k+2] = Math.max(D[k+2], G[k+2]*z); } } });
  g.width = t.width = 0; if (!any) return false; x.putImageData(I, 0, 0); d.seg = c; d.info.neck = 'C'; return true;
}
/* mặt nạ thô nên ranh giới da cổ với cổ áo hay lem: chỗ áo bị tính là da thì bị kéo theo, mép áo gợn rách; chỗ da bị tính là áo thì sót lại thành đốm tối.
   Quanh ranh giới đó thì xét lại từng điểm theo màu thật: bóng chỉ làm da tối đi chứ vẫn ấm màu, còn vải thì khác sắc. Vải gần giống màu da thì không phân biệt được, để nguyên. Trả về true nếu có sửa */
function mendEdge(src, d) {
  const { seg, hair, faces } = d; if (!seg || !d.info.people || !faces.length) return false; const W = src.width, H = src.height, w = seg.width, h = seg.height; if (w < 32 || h < 32) return false;
  const big = Math.max(...faces.map(f => Shape.frame(f, W, H).fw)), e = q => (q = Math.max(0, Math.min(1, q)), q*q*(3-2*q)), mid = a => Float64Array.from(a).sort()[a.length >> 1]; let I = null, D, hr = null, any = false;
  for (const f of faces) { const { P, u, v, fw } = Shape.frame(f, W, H); if (fw < big*.4) continue; const c = P[152], Q = Shape.OVAL.map(i => P[i]);
    // vùng xét: từ ngang dái tai xuống dưới cằm chừng nửa bề ngang mặt
    const R = [[-.75, -.6], [.75, -.6], [-.75, .75], [.75, .75]].map(([a, b]) => [c[0]+(u[0]*a+v[0]*b)*fw, c[1]+(u[1]*a+v[1]*b)*fw]), lo = (k, n, N) => Math.max(0, Math.floor(Math.min(...R.map(p => p[k]))/N*n)), hi = (k, n, N) => Math.min(n, Math.ceil(Math.max(...R.map(p => p[k]))/N*n)), x0 = lo(0, w, W), y0 = lo(1, h, H), n = hi(0, w, W)-x0, m = hi(1, h, H)-y0, M = n*m; if (n < 12 || m < 12) continue;
    if (!I) { I = seg.getContext('2d').getImageData(0, 0, w, h); D = I.data; if (hair && hair.width === w && hair.height === h) hr = hair.getContext('2d').getImageData(0, 0, w, h).data; }
    const t = Shape.mk(n, m), y = t.getContext('2d', { willReadFrequently:true }); y.imageSmoothingQuality = 'high'; y.drawImage(src, x0/w*W, y0/h*H, n/w*W, m/h*H, 0, 0, n, m); const px = y.getImageData(0, 0, n, m).data; t.width = 0;
    const inn = new Uint8Array(M), at = i => ((y0+(i/n|0))*w+x0+i%n)*4, A = new Float32Array(M), B = new Float32Array(M), L = new Float32Array(M), cell = fw/(W/w), pad = Math.max(1, cell*.012), skin = [], cloth = [];
    for (let i = 0; i < M; i++) { const a = Math.log(px[i*4]+6), b = Math.log(px[i*4+1]+6), g = Math.log(px[i*4+2]+6); A[i] = a-b; B[i] = b-g; L[i] = b; }
    // trong khuôn mặt: chắc chắn là da, lấy luôn làm mẫu màu (nửa dưới mặt, bỏ môi)
    for (let i = 0; i < M; i++) { let on = false; const X = (x0+i%n+.5)/w*W, Y = (y0+(i/n|0)+.5)/h*H; for (let a = 0, b = Q.length-1; a < Q.length; b = a++) { const p = Q[a], q = Q[b]; if (p[1] > Y !== q[1] > Y && X < (q[0]-p[0])*(Y-p[1])/(q[1]-p[1])+p[0]) on = !on; } if (on) { inn[i] = 1; const s = Math.abs((X-c[0])*u[0]+(Y-c[1])*u[1])/fw; if (s > .16 && !(hr && hr[at(i)] > 60)) skin.push(i); } }
    if (skin.length < 30) continue; const sa = mid(skin.map(i => A[i])), sb = mid(skin.map(i => B[i])), sl = mid(skin.map(i => L[i]));
    const isC = k => D[k+1] > 128 && D[k] < 100 && !(hr && hr[k] > 60), isS = k => D[k] > 150; for (let i = 0; i < M; i++) if (!inn[i] && isC(at(i)) && L[i] > sl-1.1) cloth.push(i);
    // quanh ranh giới da/áo trong mặt nạ: gần cả hai phía
    const reach = Math.max(2, cell*.085), far = on => { const q = new Float32Array(M).fill(1e6); for (let i = 0; i < M; i++) { const x = i%n; let a = on(i) ? 0 : 1e6; if (x) a = Math.min(a, q[i-1]+1); if (i >= n) { a = Math.min(a, q[i-n]+1); if (x) a = Math.min(a, q[i-n-1]+1.414); if (x < n-1) a = Math.min(a, q[i-n+1]+1.414); } q[i] = a; } for (let i = M-1; i >= 0; i--) { const x = i%n; let a = q[i]; if (x < n-1) a = Math.min(a, q[i+1]+1); if (i < M-n) { a = Math.min(a, q[i+n]+1); if (x) a = Math.min(a, q[i+n-1]+1.414); if (x < n-1) a = Math.min(a, q[i+n+1]+1.414); } q[i] = a; } return q; };
    if (cloth.length < 20) continue; const dS = far(i => inn[i] || isS(at(i)));
    // bản đoán theo mốc mặt hay coi ve áo cạnh cổ là nền, áo ở đó bị kéo rách. So màu từng chỗ với áo đã biết và với nền phía trên, mỗi bên mặt một bảng màu;
    // không chắc là nền thì tính là áo, miễn liền với áo ở dưới. Coi nhầm nền là áo chỉ làm viền hàm ở đó thu ít lại, coi nhầm áo là nền thì rách cổ áo
    if (d.info.weak || d.info.neck || d.info.patch) { const X = j => (((x0+j%n+.5)/w*W-c[0])*u[0]+((y0+(j/n|0)+.5)/h*H-c[1])*u[1])/fw, Y = j => (((x0+j%n+.5)/w*W-c[0])*v[0]+((y0+(j/n|0)+.5)/h*H-c[1])*v[1])/fw, B2 = .07, box = j => [A[j]/B2, B[j]/B2, L[j]*.3/B2].map(Math.round), key = (a, b, g) => (a+40)*6400+(b+40)*80+g+20;
      const pal = pick => [-1, 1].map(s => { const m = new Map(); let t = 0; for (let j = 0; j < M; j++) if (X(j)*s > -.1 && pick(j)) { const q = key(...box(j)); m.set(q, (m.get(q) || 0)+1); t++; } for (const [q, z] of m) if (z < Math.max(2, t*.004)) m.delete(q); return m; });
      const isB = j => !inn[j] && D[at(j)+1] < 60 && D[at(j)] < 60, C0 = pal(j => !inn[j] && isC(at(j)) && Y(j) > .04), B0 = pal(j => isB(j) && Y(j) < -.34 && dS[j] > cell*.05);
      // màu gần nhất trong bảng cách bao nhiêu nấc (0..4)
      const gap = (m, j) => { const [a, b, g] = box(j); let r = 4; for (let p = -3; p < 4; p++) for (let q = -3; q < 4; q++) for (let z = -3; z < 4; z++) { const l = Math.sqrt(p*p+q*q+z*z); if (l < r && m.has(key(a+p, b+q, g+z))) r = l; } return r; };
      const S = cloth.filter(i => Y(i) > .04 && Math.abs(X(i)) < .85), on = new Uint8Array(M), got = []; for (const i of S) on[i] = 1;
      const top = j => -.34+Math.max(0, Math.abs(X(j))-.5)*1.1; // cổ áo cao nhất ở sát hàm rồi dốc dần ra vai
      for (let z = 0; z < S.length; z++) { const i = S[z], x = i%n; for (const [j, ok] of [[i-1, x > 0], [i+1, x < n-1], [i-n, i >= n], [i+n, i < M-n]]) { if (!ok || on[j] || inn[j] || dS[j] > cell*.45 || Y(j) < top(j)) continue; const k = at(j); if (D[k] > 100 || hr && hr[k] > 60) continue; if (D[k+1] > 200) { on[j] = 1; S.push(j); continue; }
        const t = X(j) < 0 ? 0 : 1, a = gap(C0[t], j), b = gap(B0[t], j); if (a > 1.5 && b < a*.75 || a > 1 && b < a && dS[j] > cell*.18 || a >= 4) continue; on[j] = 1; S.push(j); got.push(j); } }
      // đường viền, nếp gấp tối lọt giữa áo: lấp kín
      for (let z = 0; z < 3; z++) for (let j = n+1; j < M-n-1; j++) if (!on[j] && !inn[j] && D[at(j)] <= 100 && D[at(j)+1] <= 200 && !(hr && hr[at(j)] > 60) && Y(j) > top(j) && on[j-1]+on[j+1]+on[j-n]+on[j+n] > 2) { on[j] = 1; got.push(j); }
      for (const j of got) { const k = at(j); D[k] = 0; D[k+1] = D[k+2] = 255; cloth.push(j); any = true; }
      for (const j of got) for (const q of [j-1, j+1, j-n, j+n]) { const k = at(q); if (q >= 0 && q < M && !inn[q] && D[k] < 100 && D[k+1] > 40 && D[k+1] < 255) D[k+1] = D[k+2] = 255; } }
    const dC = far(i => !inn[i] && isC(at(i))), near = cloth.filter(i => dS[i] > 1.5 && dS[i] < reach*2.2); if (near.length < 12) continue;
    // màu vải lấy tại chỗ: mỗi đoạn mép áo một màu (ve trắng, cà vạt đỏ)
    const G = Math.max(4, Math.round(cell*.12)), gn = Math.ceil(n/G), gm = Math.ceil(m/G), bag = Array.from({ length:gn*gm }, () => []); for (const i of near) bag[(i/n/G|0)*gn+(i%n/G|0)].push(i);
    const tone = bag.map((_, j) => { const a = [], X = j%gn, Y = j/gn|0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) if (X+p >= 0 && X+p < gn && Y+q >= 0 && Y+q < gm) a.push(...bag[(Y+q)*gn+X+p]); if (a.length < 6) return null; const k = a.filter(i => Math.hypot(A[i]-sa, B[i]-sb) > .16); if (k.length < a.length*.45) return null; return [mid(k.map(i => A[i])), mid(k.map(i => B[i])), mid(k.map(i => L[i]))]; });
    const val = new Float32Array(M).fill(-1); let hit = 0;
    for (let i = 0; i < M; i++) { const k = at(i); if (inn[i] ? D[k] > 200 : dS[i] > reach || dC[i] > reach) continue; if (D[k+1] < 100 || hr && hr[k] > 90) continue; const q = tone[(i/n/G|0)*gn+(i%n/G|0)]; if (!q) continue;
      // đứng đâu trên đường từ màu vải tới màu da; lệch hẳn khỏi đường đó thì là thứ khác, để nguyên
      const a = sa-q[0], b = sb-q[1], l = a*a+b*b, p = ((A[i]-q[0])*a+(B[i]-q[1])*b)/l, o = Math.abs((A[i]-q[0])*b-(B[i]-q[1])*a)/Math.sqrt(l), dark = Math.max(0, sl-L[i]); if (o > .16+.14*dark) continue;
      // tối gần như đen thì sắc màu không còn tin được: khe tối giữa cổ và áo, tính là da
      let s = e((p-.3)/.35); if (q[2] > sl-.9) s = Math.max(s, e((q[2]-L[i]-1.15)/.4)); if (inn[i] && s*255 < D[k]) continue; val[i] = s; hit++; }
    if (hit < 8) continue;
    // bỏ đốm lẻ: lấy trung bình có trọng số quanh đó
    for (let i = 0; i < M; i++) { if (val[i] < 0) continue; let a = 0, z = 0; const X = i%n, Y = i/n|0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const x = X+p, y = Y+q; if (x < 0 || y < 0 || x >= n || y >= m) continue; const j = y*n+x, g = (p ? 1 : 2)*(q ? 1 : 2); a += g*(inn[j] ? 1 : val[j] >= 0 ? val[j] : D[at(j)]/255); z += g; }
      const k = at(i), s = val[i]*.5+a/z*.5, edge = inn[i] ? 1 : e(Math.min(1, (reach-Math.max(dS[i], dC[i]))/(reach*.25))); D[k] += (s*255-D[k])*edge; if (s > .5) D[k+1] = Math.max(D[k+1], D[k]); any = true; }
    // vụn vải lọt trong da (và ngược lại) nhỏ hơn cúc áo: xoá, kẻo viền hàm bị lõm ở đó
    for (const [hole, to] of [[k => D[k] < 205, 255], [k => D[k] > 50, 0]]) { const seen = new Uint8Array(M), most = cell*cell*.003; for (let i = 0; i < M; i++) { const on = j => !seen[j] && D[at(j)+1] > 100 && !(hr && hr[at(j)] > 60) && hole(at(j)); if (!on(i)) continue; const S = [i]; let edge = false, ca = 0, cb = 0; seen[i] = 1;
      for (let z = 0; z < S.length; z++) { const j = S[z], X = j%n, Y = j/n|0; ca += A[j]; cb += B[j]; if (!X || !Y || X === n-1 || Y === m-1) { edge = true; continue; } for (const q of [j-1, j+1, j-n, j+n]) { if (D[at(q)+1] <= 100) edge = true; else if (on(q)) { seen[q] = 1; S.push(q); } } }
      if (!edge && to && S.length < most*14 && Math.hypot(ca/S.length-sa, cb/S.length-sb) < .15) for (const j of S) D[at(j)] = 255;
      else if (!edge && S.length <= most && S.some(j => val[j] >= 0 || dS[j] < reach && dC[j] < reach)) for (const j of S) D[at(j)] = to; } } }
  if (!any) return false; const c = Shape.mk(w, h); c.getContext('2d', { willReadFrequently:true }).putImageData(I, 0, 0); d.seg = c; return true;
}
const mendNeck = (src, d) => { const a = neckIn(src, d), b = mendEdge(src, d); return a || b; };
/* bộ tách nền bỏ sót: ngay dưới cằm gần như không có người. Ảnh cắt sát cằm thì không xét */
function thin(seg, faces, W, H) {
  const w = seg.width, h = seg.height, d = seg.getContext('2d').getImageData(0, 0, w, h).data;
  return faces.some(f => { const c = [f[152][0]*W, f[152][1]*H], v = [c[0]-f[10][0]*W, c[1]-f[10][1]*H]; let n = 0, m = 0;
    for (let j = 0; j < 8; j++) for (let i = -3; i <= 3; i++) { const t = .1+j*.05, s = i*.07, x = (c[0]+v[0]*t-v[1]*s)/W, y = (c[1]+v[1]*t+v[0]*s)/H; if (x < 0 || y < 0 || x >= 1 || y >= 1) continue; n++; if (d[((y*h|0)*w+(x*w|0))*4+1] > 128) m++; }
    return n > 27 && m < n*.45; });
}
/* có đủ tóc để nhuộm không, và tóc sáng tối cỡ nào */
function hairOf(src, hair, info, faces = []) {
  if (!hair) return {}; const w = hair.width, h = hair.height, c = Shape.mk(w, h), x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data; c.width = 0; const m = hair.getContext('2d').getImageData(0, 0, w, h).data, L = [];
  for (let i = 0; i < d.length; i += 4) if (m[i] > 200) L.push((.299*d[i]+.587*d[i+1]+.114*d[i+2])/255);
  if (L.length < w*h*.0015) return {}; L.sort((a, b) => a-b); info.hairLum = L[L.length>>1];
  // kênh G: độ sáng tóc của người gần nhất, để hai người khác màu tóc không dùng chung một mức
  const x2 = hair.getContext('2d'), im = x2.getImageData(0, 0, w, h), C = faces.map(f => [f[168][0]*w, f[168][1]*h, Math.max(1, Math.hypot((f[454][0]-f[234][0])*w, (f[454][1]-f[234][1])*h))]), G = C.map(() => []), at = i => { const a = i/4%w, b = i/4/w|0; let k = 0, m = 1e9; C.forEach((c, j) => { const e = Math.hypot(a-c[0], b-c[1])/c[2]; if (e < m) { m = e; k = j; } }); return k; };
  if (C.length > 1) for (let i = 0; i < d.length; i += 4) if (m[i] > 200) G[at(i)].push((.299*d[i]+.587*d[i+1]+.114*d[i+2])/255);
  const V = C.map((_, j) => { const q = G[j].sort((a, b) => a-b); return q.length > 20 ? q[q.length>>1] : info.hairLum; });
  for (let i = 0; i < d.length; i += 4) im.data[i+1] = Math.max(6, Math.round((C.length > 1 ? V[at(i)] : info.hairLum)*255)); x2.putImageData(im, 0, 0); return { hair };
}
/* đo màu da, độ sần, độ sáng ảnh để đặt mức tự động */
function analyse(src, faces, seg) {
  const k = Math.min(1, 900/Math.max(src.width, src.height)), c = Shape.mk(src.width*k, src.height*k), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, 0, 0, c.width, c.height);
  const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H).data; c.width = 0; const L = i => (.299*d[i]+.587*d[i+1]+.114*d[i+2])/255;
  let mean = 0, n = 0; for (let i = 0; i < d.length; i += 64) { mean += L(i); n++; } mean /= n;
  let sd; const S = seg && { d: seg.getContext('2d').getImageData(0, 0, seg.width, seg.height).data, w: seg.width, h: seg.height };
  const segAt = (u, v) => { if (!S) return 0; const a = Math.min(S.w-1, Math.max(0, u*S.w|0)), b = Math.min(S.h-1, Math.max(0, v*S.h|0)); return S.d[(b*S.w+a)*4]/255; };
  const px = [], lips = []; let rough = 0, rn = 0;
  for (const f of faces) {
    const { fw } = Shape.frame(f, W, H), r = Math.max(1, Math.round(fw*.06));
    for (const j of [50, 280, 205, 425, 151]) {
      const cx = Math.round(f[j][0]*W), cy = Math.round(f[j][1]*H);
      for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const X = cx+xx, Y = cy+yy; if (X < 1 || Y < 1 || X >= W-1 || Y >= H-1) continue;
        const i = (Y*W+X)*4; px.push([d[i]/255, d[i+1]/255, d[i+2]/255]); rough += Math.abs(L(i)*4-L(i-4)-L(i+4)-L(i-W*4)-L(i+W*4)); rn++; }
    }
    for (const [a, b] of [[13, 0], [14, 17]]) for (let t = .2; t < .9; t += .1) { const q = Shape.mid(f[a], f[b], t), X = q[0]*W|0, Y = q[1]*H|0; if (X >= 0 && Y >= 0 && X < W && Y < H) lips.push(L((Y*W+X)*4)); }
  }
  if (!px.length && S) for (let y = 0; y < H; y += 4) for (let q = 0; q < W; q += 4) if (segAt(q/W, y/H) > .8) { const i = (y*W+q)*4; px.push([d[i]/255, d[i+1]/255, d[i+2]/255]); }
  if (px.length) { px.sort((a, b) => (a[0]+a[1]+a[2])-(b[0]+b[1]+b[2])); const m = px.slice(px.length*.3|0, Math.ceil(px.length*.8)); sd = [0, 1, 2].map(i => m.reduce((s, p) => s+p[i], 0)/m.length); }
  lips.sort((a, b) => a-b);
  const blank = Shape.mk(4, 4); blank.getContext('2d').fillRect(0, 0, 4, 4);
  // tâm đèn: giữa các khuôn mặt; tầm chiếu theo cỡ mặt (tính theo bề ngang ảnh)
  let flash = [.5, .4, .75];
  if (faces.length) { const m = i => faces.reduce((t, f) => t+avg(f, i), 0)/faces.length, big = Math.max(...faces.map(f => Shape.frame(f, W, H).fw))/W; flash = [m(0), m(1), Math.min(1.6, Math.max(.6, big*4.5))]; }
  return { seg: seg || blank, info: { flash, skinRef: sd || [.85, .68, .58], lipMean: lips.length ? lips[lips.length>>1] : .45, mean, rough: rn ? rough/rn : .03 } };
}
window.Detect = { guess, touched, sees, redo, keep, mendNeck, mendEdge, get cpu() { return cpu; }, warm, loadHand, hands, get loaded() { return ok; }, get ever() { return ever; }, get pending() { return !!ready && !ok; }, get step() { return step(); }, get saved() { return Promise.all(saved); }, load, free, run: safeRun, analyse, hairOf };
})();
