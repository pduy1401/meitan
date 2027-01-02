/* Chạy được khi mất mạng. Tệp của app: luôn dùng trọn bộ đã lưu của một bản, không trộn tệp cũ với tệp mới.
   Bản mới chỉ đến khi OWN tăng: tải đủ mọi tệp rồi mới thay cả bộ. Quên tăng OWN thì máy đã cài không thấy thay đổi.
   Thư viện và mô hình có số phiên bản cố định: dùng bản đã lưu trước. Ngoài hai loại này không lưu gì. */
'use strict';
// đổi tệp của app thì phải tăng OWN; LIB chỉ tăng khi đổi thư viện, để máy khỏi tải lại mô hình
const OWN = 'meitan-app-v37', LIB = 'meitan-lib-v1', ROOT = new URL('./', self.location).href;
const FILES = ['', 'style.css', 'collage.css', 'crop.css', 'layers.css', 'manifest.webmanifest', 'icons/hero.webp', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  ...['engine', 'presets', 'shape', 'hands', 'lite', 'detect', 'erase', 'pick', 'spots', 'lines', 'hd', 'idphoto', 'idcheck', 'outfit', 'backdrop', 'collage', 'crop', 'layers', 'draft', 'batch', 'gallery', 'move', 'find', 'app', 'ui', 'install', 'update'].map(n => `js/${n}.js`)];
// giữ khớp với CDN, M trong js/detect.js và HEIC trong js/app.js
const LIBS = ['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/', 'https://cdn.jsdelivr.net/npm/heic-to@1.6.7/', 'https://storage.googleapis.com/mediapipe-models/', 'https://cdn.jsdelivr.net/npm/@litertjs/core@2.6.0/', 'https://cdn.jsdelivr.net/npm/@litertjs/wasm-utils@2.6.0/'];
// phần luôn cần để nhận diện khuôn mặt: trang tải lần đầu khi worker chưa chạy nên phải lưu riêng
const CORE = [...['vision_bundle.mjs', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm'].map(p => LIBS[0]+p),
  ...['face_landmarker/face_landmarker/float16/1/face_landmarker.task', 'pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task', 'image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite'].map(p => LIBS[2]+p)];

// nạp đủ tệp rồi mới lưu: lưu thẳng từ luồng tải thì tệp mô hình 16 MB báo lỗi mạng trên Chromium. Hết chỗ lưu thì bỏ qua
const keep = async (name, key, res) => { try { const b = await res.arrayBuffer(); await (await caches.open(name)).put(key, new Response(b, { headers:{ 'content-type':res.headers.get('content-type') || 'application/octet-stream' } })); } catch (e) { console.warn(e); } };
const ownKey = url => { const u = url.split(/[?#]/)[0]; if (!u.startsWith(ROOT)) return null; const p = u.slice(ROOT.length); return p === 'index.html' ? ROOT : FILES.includes(p) ? u : null; };

// thiếu một tệp thì thôi, giữ nguyên bản cũ đang đủ; lần mở sau tự thử lại
self.addEventListener('install', e => e.waitUntil(caches.open(OWN).then(c => Promise.all(FILES.map(async f => { const r = await fetch(ROOT+f, { cache:'no-cache' }); if (!r.ok) throw new Error(f); await c.put(ROOT+f, r); })))));
// tên miền github.io có thể chứa app khác nên chỉ dọn kho của Meitan
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('meitan-') && k !== OWN && k !== LIB) await caches.delete(k); await self.clients.claim(); })()));

async function own(e, key) { return await caches.match(key, { cacheName:OWN }) || fetch(e.request, { cache:'no-cache' }); }
async function lib(e, url) {
  const c = await caches.match(url, { cacheName:LIB }); if (c) return c;
  let r; try { r = await fetch(url, { mode:'cors', credentials:'omit' }); } catch { return fetch(e.request); }
  if (r.status === 200) e.waitUntil(keep(LIB, url, r.clone())); return r;
}
// 'stop': sắp đổi sang bản mới thì ngừng tải ngầm, vì bản mới phải đợi việc này xong mới thay được; bản mới tự tải phần còn thiếu
const halt = new AbortController();
self.addEventListener('message', e => { if (e.data === 'stop') return void halt.abort(); if (e.data === 'go') return void self.skipWaiting(); if (e.data === 'ver') return void (e.ports[0] && e.ports[0].postMessage(OWN)); if (e.data === 'core') e.waitUntil((async () => { for (const u of CORE) if (!halt.signal.aborted && !await caches.match(u, { cacheName:LIB })) try { const r = await fetch(u, { mode:'cors', credentials:'omit', signal:halt.signal }); if (r.status === 200) await keep(LIB, u, r); } catch {} })()); });
self.addEventListener('fetch', e => {
  const q = e.request, url = q.url; if (q.method !== 'GET' || q.headers.has('range')) return;
  if (LIBS.some(p => url.startsWith(p))) return e.respondWith(lib(e, url));
  const key = ownKey(url); if (key) e.respondWith(own(e, key));
});
