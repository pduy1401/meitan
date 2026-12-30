/* Phần phụ của giao diện: mờ mép khi hàng nút còn cuộn được, chặn phóng to và kéo giãn trang trên điện thoại. */
(function () {
'use strict';
const ROWS = '.strip,#tabs,.subs,.opts,.cg-opts,.cg-row,.cg-tray,[data-fade]';
let raf = 0;
function fade() {
  raf = 0;
  const L = [...document.querySelectorAll(ROWS)].map(e => { const m = e.scrollWidth-e.clientWidth, x = Math.abs(e.scrollLeft); return [e, m > 2 && x > 2, m > 2 && x < m-2]; }); // đo hết rồi mới đổi lớp
  for (const [e, l, r] of L) { e.classList.toggle('more-l', l); e.classList.toggle('more-r', r); }
}
const ask = () => { raf = raf || requestAnimationFrame(fade); };
new MutationObserver(L => {
  const P = document.getElementById('panel');
  for (const m of L) if (m.target === P && m.attributeName === 'data-key' && m.oldValue !== P.dataset.key) P.scrollTop = 0; // sang mục khác thì về đầu (bảng dọc khi xoay ngang)
  if (L.some(m => m.target.nodeName !== 'OUTPUT')) ask();
}).observe(document.body, { childList:true, subtree:true, attributes:true, attributeOldValue:true, attributeFilter:['hidden', 'data-key'] });
addEventListener('scroll', ask, { capture:true, passive:true });
addEventListener('resize', ask); addEventListener('load', ask); ask();

/* Safari bỏ qua user-scalable=no, nên chặn cử chỉ phóng trang ở đây; chụm trên ảnh vẫn do app xử lý bằng pointer */
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive:false });
let free = false; // chạm vào thanh kéo hoặc vùng cuộn được thì để yên
const scrolls = e => { for (; e && e !== document.body && e.nodeType === 1; e = e.parentElement) { if (e.scrollWidth <= e.clientWidth+1 && e.scrollHeight <= e.clientHeight+1) continue; const s = getComputedStyle(e); if (/auto|scroll/.test(s.overflowX+s.overflowY)) return true; } return false; };
document.addEventListener('touchstart', e => { free = !!e.target.closest?.('input') || scrolls(e.target); }, { passive:true });
document.addEventListener('touchmove', e => { if (e.cancelable && (e.touches.length > 1 || !free)) e.preventDefault(); }, { passive:false });
})();
