/* Chạy được khi mất mạng. Tệp của app: lấy bản mới trên mạng trước, mất mạng mới dùng bản đã lưu.
   Thư viện và mô hình có số phiên bản cố định: dùng bản đã lưu trước. Ngoài hai loại này không lưu gì. */
'use strict';
// đổi tệp của app thì tăng OWN; LIB chỉ tăng khi đổi thư viện, để máy khỏi tải lại mô hình
const OWN = 'meitan-app-v7', LIB = 'meitan-lib-v1', ROOT = new URL('./', self.location).href;
const FILES = ['', 'style.css', 'collage.css', 'crop.css', 'layers.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  ...['engine', 'presets', 'shape', 'detect', 'erase', 'spots', 'idphoto', 'collage', 'crop', 'layers', 'app', 'ui'].map(n => `js/${n}.js`)];
// giữ khớp với CDN, M trong js/detect.js và HEIC trong js/app.js
const LIBS = ['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/', 'https://cdn.jsdelivr.net/npm/heic-to@1.6.7/', 'https://storage.googleapis.com/mediapipe-models/'];
// phần luôn cần để nhận diện khuôn mặt: trang tải lần đầu khi worker chưa chạy nên phải lưu riêng
const CORE = [...['vision_bundle.mjs', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm'].map(p => LIBS[0]+p),
  ...['face_landmarker/face_landmarker/float16/1/face_landmarker.task', 'pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task', 'image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite'].map(p => LIBS[2]+p)];

// nạp đủ tệp rồi mới lưu: lưu thẳng từ luồng tải thì tệp mô hình 16 MB báo lỗi mạng trên Chromium. Hết chỗ lưu thì bỏ qua
const keep = async (name, key, res) => { try { const b = await res.arrayBuffer(); await (await caches.open(name)).put(key, new Response(b, { headers:{ 'content-type':res.headers.get('content-type') || 'application/octet-stream' } })); } catch (e) { console.warn(e); } };
const ownKey = url => { const u = url.split(/[?#]/)[0]; if (!u.startsWith(ROOT)) return null; const p = u.slice(ROOT.length); return p === 'index.html' ? ROOT : FILES.includes(p) ? u : null; };

// thiếu một tệp thì thôi, giữ nguyên bản cũ đang đủ; lần mở sau tự thử lại
self.addEventListener('install', e => e.waitUntil(caches.open(OWN).then(c => Promise.all(FILES.map(async f => { const r = await fetch(ROOT+f, { cache:'no-cache' }); if (!r.ok) throw new Error(f); await c.put(ROOT+f, r); }))).then(() => self.skipWaiting())));
// tên miền github.io có thể chứa app khác nên chỉ dọn kho của Meitan
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('meitan-') && k !== OWN && k !== LIB) await caches.delete(k); await self.clients.claim(); })()));

/* mạng quá chậm thì dùng bản đã lưu, bản mới tải xong ngầm để lần sau dùng; vừa gặp mạng chậm thì khỏi chờ thêm */
let slow = 0;
async function own(e, key) {
  let done = false; const net = fetch(e.request, { cache:'no-cache' }).finally(() => { done = true; });
  e.waitUntil(net.then(r => { if (r.ok) return keep(OWN, key, r.clone()); }).catch(() => {}));
  const c = await caches.match(key, { cacheName:OWN }); if (!c) return net;
  return Promise.race([net.catch(() => { slow = Date.now(); return c; }), new Promise(ok => setTimeout(() => { if (!done) slow = Date.now(); ok(c); }, Date.now()-slow < 15000 ? 0 : 2500))]);
}
async function lib(e, url) {
  const c = await caches.match(url, { cacheName:LIB }); if (c) return c;
  let r; try { r = await fetch(url, { mode:'cors', credentials:'omit' }); } catch { return fetch(e.request); }
  if (r.status === 200) e.waitUntil(keep(LIB, url, r.clone())); return r;
}
self.addEventListener('message', e => { if (e.data === 'core') e.waitUntil((async () => { for (const u of CORE) if (!await caches.match(u, { cacheName:LIB })) try { const r = await fetch(u, { mode:'cors', credentials:'omit' }); if (r.status === 200) await keep(LIB, u, r); } catch {} })()); });
self.addEventListener('fetch', e => {
  const q = e.request, url = q.url; if (q.method !== 'GET' || q.headers.has('range')) return;
  if (LIBS.some(p => url.startsWith(p))) return e.respondWith(lib(e, url));
  const key = ownKey(url); if (key) e.respondWith(own(e, key));
});
