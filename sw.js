/* Chạy được khi mất mạng. Tệp của app: lấy bản mới trên mạng trước, mất mạng mới dùng bản đã lưu.
   Thư viện và mô hình có số phiên bản cố định: dùng bản đã lưu trước. Ngoài hai loại này không lưu gì. */
'use strict';
const V = 'v1', OWN = 'meitan-app-'+V, LIB = 'meitan-lib-'+V, ROOT = new URL('./', self.location).href;
const FILES = ['', 'style.css', 'collage.css', 'crop.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  ...['engine', 'presets', 'shape', 'detect', 'erase', 'collage', 'crop', 'app', 'ui'].map(n => `js/${n}.js`)];
// giữ khớp với CDN, M trong js/detect.js và HEIC trong js/app.js
const LIBS = ['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/', 'https://cdn.jsdelivr.net/npm/heic-to@1.6.7/', 'https://storage.googleapis.com/mediapipe-models/'];
// phần luôn cần để nhận diện khuôn mặt: trang tải lần đầu khi worker chưa chạy nên phải lưu riêng
const CORE = [...['vision_bundle.mjs', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm'].map(p => LIBS[0]+p),
  ...['face_landmarker/face_landmarker/float16/1/face_landmarker.task', 'pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task', 'image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite'].map(p => LIBS[2]+p)];

const keep = async (name, key, res) => { try { await (await caches.open(name)).put(key, res); } catch (e) { console.warn(e); } }; // hết chỗ lưu thì bỏ qua
const ownKey = url => { const u = url.split(/[?#]/)[0]; if (!u.startsWith(ROOT)) return null; const p = u.slice(ROOT.length); return p === 'index.html' ? ROOT : FILES.includes(p) ? u : null; };

self.addEventListener('install', e => { self.skipWaiting();
  e.waitUntil(Promise.all(FILES.map(async f => { try { const r = await fetch(ROOT+f, { cache:'no-cache' }); if (r.ok) await keep(OWN, ROOT+f, r); } catch {} }))); });
// tên miền github.io có thể chứa app khác nên chỉ dọn kho của Meitan
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('meitan-') && k !== OWN && k !== LIB) await caches.delete(k); await self.clients.claim(); })()));

/* mạng quá chậm thì dùng bản đã lưu, bản mới tải xong ngầm để lần sau dùng; vừa gặp mạng chậm thì khỏi chờ thêm */
let slow = 0;
async function own(e, key) {
  let done = false; const net = fetch(e.request, { cache:'no-cache' }).finally(() => { done = true; });
  e.waitUntil(net.then(r => { if (r.ok) return keep(OWN, key, r.clone()); }).catch(() => {}));
  const c = await caches.match(key, { cacheName:OWN }); if (!c) return net;
  return Promise.race([net.catch(() => c), new Promise(ok => setTimeout(() => { if (!done) slow = Date.now(); ok(c); }, Date.now()-slow < 15000 ? 0 : 2500))]);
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
