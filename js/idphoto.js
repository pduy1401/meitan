/* Ảnh thẻ: khung cắt theo khuôn mặt và tờ in 10x15 cm. Cỡ đầu là mức thường gặp, không phải quy định chính thức. */
(function () {
'use strict';
const RAD = Math.PI/180, DPI = 300, PX = DPI/2.54, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* w, h: cm; head: chiều cao đầu (đỉnh tóc tới cằm) so với chiều cao ảnh; top: khoảng trống trên đầu */
const SIZES = [
  { id:'2x3', name:'2x3 cm', w:2, h:3, head:.62, top:.1 }, { id:'3x4', name:'3x4 cm', w:3, h:4, head:.64, top:.1 }, { id:'4x6', name:'4x6 cm', w:4, h:6, head:.62, top:.1 },
  { id:'35x45', name:'Hộ chiếu 3,5x4,5 cm', w:3.5, h:4.5, head:.74, top:.08 }, { id:'5x5', name:'Visa Mỹ 5x5 cm', w:5, h:5, head:.6, top:.12 }];
const sizeOf = id => SIZES.find(s => s.id === id);

/* dời và thu khung cho nằm trọn trong ảnh */
function fit(W, H, r) {
  const a = Math.abs(r.t)*RAD, C = Math.cos(a), N = Math.sin(a), ex = (r.w*C+r.h*N)/2, ey = (r.w*N+r.h*C)/2, s = Math.min(1, W/2/ex, H/2/ey);
  return { cx:clamp(r.cx, ex*s, W-ex*s), cy:clamp(r.cy, ey*s, H-ey*s), w:r.w*s, h:r.h*s, t:r.t, tight:s < .97 };
}
/* khung cắt theo điểm ảnh: tâm, cỡ và góc xoay t (độ) để hai mắt nằm ngang; không có mặt thì lấy khung lớn nhất ở giữa */
function rect(f, W, H, seg, z) {
  const k = z.w/z.h; if (!f) return fit(W, H, { cx:W/2, cy:H/2, w:Math.min(W, H*k), h:Math.min(H, W/k), t:0 });
  const { P, u, v, fh } = Shape.frame(f, W, H); let t = -Math.atan2(u[1], u[0])/RAD; t = Math.abs(t) < .7 ? 0 : clamp(Math.round(t*10)/10, -15, 15);
  let d = fh*.27; // đỉnh tóc: dò mặt nạ người từ trán lên, không có thì ước chừng
  if (seg && seg.width > 8) { const D = seg.getContext('2d').getImageData(0, 0, seg.width, seg.height).data, on = m => { const x = (P[10][0]-v[0]*m)/W*seg.width|0, y = (P[10][1]-v[1]*m)/H*seg.height|0; return x >= 0 && y >= 0 && x < seg.width && y < seg.height && D[(y*seg.width+x)*4+1] > 110; };
    if (on(0)) { let m = 0; while (m < fh*.6 && on(m)) m += fh*.01; d = clamp(m, fh*.12, fh*.45); } }
  const h = (fh+d)/z.head, C = Math.cos(t*RAD), N = Math.sin(t*RAD), top = [P[10][0]-v[0]*d, P[10][1]-v[1]*d], m = Shape.mid(P[234], P[454]);
  // trục khung trong ảnh: ngang (C, -N), dọc (N, C)
  const X = m[0]*C-m[1]*N, Y = top[0]*N+top[1]*C+h*(.5-z.top);
  return fit(W, H, { cx:X*C+Y*N, cy:Y*C-X*N, w:h*k, h, t });
}
function cut(im, r) {
  const w = Math.max(1, Math.round(r.w)), h = Math.max(1, Math.round(r.h)), c = Shape.mk(w, h), g = c.getContext('2d', { willReadFrequently:true }); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  if (r.t) { g.imageSmoothingQuality = 'high'; g.translate(w/2, h/2); g.rotate(r.t*RAD); g.translate(-r.cx, -r.cy); } else { g.imageSmoothingEnabled = false; g.translate(-clamp(Math.round(r.cx-w/2), 0, Math.max(0, im.width-w)), -clamp(Math.round(r.cy-h/2), 0, Math.max(0, im.height-h))); }
  g.drawImage(im, 0, 0); return { canvas:c, map:g.getTransform() };
}
/* đọc lại khung từ phép cắt của Crop; có lật thì không giữ */
function rectOf(M, w, h) { const t = Math.atan2(M.b, M.a)/RAD; if (M.a*M.d-M.b*M.c < 0 || Math.abs(t) > 45) return null; const N = M.inverse(); return { cx:N.a*w/2+N.c*h/2+N.e, cy:N.b*w/2+N.d*h/2+N.f, w, h, t:Math.round(t*10)/10 }; }

/* ---------- tờ in ---------- */
/* chừa lề 3 mm vì máy in tràn viền hay xén mép; chọn chiều giấy xếp được nhiều ảnh hơn */
function plan(z) { const L = [[10, 15], [15, 10]].map(([W, H]) => ({ W, H, nx:Math.floor((W-.6)/z.w+1e-6) || 1, ny:Math.floor((H-.6)/z.h+1e-6) || 1 })); return L[1].nx*L[1].ny > L[0].nx*L[0].ny ? L[1] : L[0]; }
function sheet(photo, z) {
  const { W, H, nx, ny } = plan(z), c = Shape.mk(W*PX, H*PX), x = c.getContext('2d'), w = z.w*PX, h = z.h*PX, X = (c.width-w*nx)/2, Y = (c.height-h*ny)/2, at = (o, s, i) => Math.round(o+s*i);
  let p = photo; while (p.width > w*2) { const t = Shape.mk(p.width/2, p.height/2); t.getContext('2d').drawImage(p, 0, 0, t.width, t.height); if (p !== photo) p.width = 0; p = t; }
  const k = z.w/z.h, sw = Math.min(p.width, p.height*k), sh = sw/k; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = at(X, w, i), b = at(Y, h, j); x.drawImage(p, (p.width-sw)/2, (p.height-sh)/2, sw, sh, a, b, at(X, w, i+1)-a, at(Y, h, j+1)-b); }
  if (p !== photo) p.width = 0; x.fillStyle = '#8f8f8f'; // đường cắt mảnh, chung cho hai ảnh kề nhau
  for (let i = 0; i <= nx; i++) x.fillRect(at(X, w, i)-1, at(Y, h, 0), 2, at(Y, h, ny)-at(Y, h, 0)); for (let j = 0; j <= ny; j++) x.fillRect(at(X, w, 0)-1, at(Y, h, j)-1, at(X, w, nx)-at(X, w, 0)+2, 2);
  return { canvas:c, n:nx*ny };
}
/* ghi số dpi vào tệp JPG để tiệm in ra đúng cỡ */
async function dpi(blob, d = DPI) {
  let b = new Uint8Array(await blob.arrayBuffer()); if (b[0] !== 255 || b[1] !== 216) return blob;
  if (!(b[2] === 255 && b[3] === 224 && b[6] === 74 && b[7] === 70)) { const t = new Uint8Array(b.length+18); t.set([255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]); t.set(b.subarray(2), 20); b = t; }
  b[13] = 1; b[14] = b[16] = d >> 8; b[15] = b[17] = d & 255; return new Blob([b], { type:'image/jpeg' });
}
/* xem tờ in trước khi lưu; onSave chạy ngay trong lần chạm để điện thoại cho mở bảng chia sẻ; có onFile thì thêm nút tải tệp */
function show(blob, text, onSave, onFile) {
  return new Promise(done => {
    const url = URL.createObjectURL(blob), back = document.activeElement, r = document.createElement('div'); r.className = 'ids'; for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', 'Tờ in 10x15 cm']]) r.setAttribute(k, v);
    r.innerHTML = `<div class="ids-view"><img alt="Tờ in 10x15 cm" src="${url}"></div><p></p><div class="ids-foot"><button type="button" data-a="x">Đóng</button>${onFile ? '<button type="button" data-a="file">Tải tệp</button>' : ''}<button type="button" class="primary" data-a="ok">Lưu tờ in</button></div>`; r.querySelector('p').textContent = text;
    const peers = [...document.body.children].filter(e => !e.inert); peers.forEach(e => { e.inert = true; }); document.body.append(r);
    const close = () => { r.remove(); peers.forEach(e => { e.inert = false; }); setTimeout(() => URL.revokeObjectURL(url), 1000); if (back && back.isConnected) back.focus({ preventScroll:true }); done(); };
    r.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'ok') onSave(); else if (b.dataset.a === 'file') onFile(); close(); };
    r.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { e.preventDefault(); const L = [...r.querySelectorAll('button')]; L[(L.indexOf(document.activeElement)+(e.shiftKey ? L.length-1 : 1))%L.length].focus(); } };
    r.querySelector('.primary').focus({ preventScroll:true });
  });
}
window.IdPhoto = { SIZES, sizeOf, rect, rectOf, cut, plan, sheet, dpi, show };
})();
