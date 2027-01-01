/* Hướng dẫn cài lên màn hình chính cho iPhone, iPad. Chỉ mở khi người dùng bấm (màn hình đầu, bảng Lưu ảnh). Máy khác vẫn theo js/ui.js.
   kind(ua, platform, touch) và open(nút, loại) tách riêng để thử được mà không cần đúng máy. */
(function () {
'use strict';
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  share:svg('M12 14.500V3.500M8.500 7L12 3.500 15.500 7M8 10.500H6.500a1.500 1.500 0 0 0-1.500 1.500v7a1.500 1.500 0 0 0 1.500 1.500h11a1.500 1.500 0 0 0 1.500-1.500v-7a1.500 1.500 0 0 0-1.500-1.500H16'),
  plus:svg('M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM12 8.500v7M8.500 12h7'),
  dots:svg('M5 12v.01M12 12v.01M19 12v.01').replace('<svg', '<svg class="in-dots"'),
  web:svg('M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM15.500 8.500l-2 5-5 2 2-5z'),
  add:'<em>Thêm</em>', app:'<i class="in-app"></i>',
};
/* '' là không phải iPhone, iPad; iPad tự nhận là máy Mac nên xem thêm số điểm chạm */
function kind(ua, plat = '', touch = 0) {
  if (!/iP(hone|ad|od)/.test(ua) && !(plat === 'MacIntel' && touch > 1)) return '';
  if (/FBA[NV]|FB_IAB|FBIOS|Instagram|Barcelona|Zalo|Messenger|musical_ly|trill|Bytedance|TikTok|Snapchat|Twitter for iP|\bLine\/|\bGSA\//i.test(ua)) return 'inapp';
  if (/CriOS/.test(ua)) return 'chrome';
  if (/FxiOS|EdgiOS|OPiOS|OP[TX]\/|YaBrowser|DuckDuckGo|Ddg\/|coc_?coc/i.test(ua)) return 'other';
  return /Safari\//.test(ua) ? 'safari' : 'inapp'; // khung web trong app khác thường không ghi Safari
}
const host = ua => /Zalo/i.test(ua) ? 'Zalo' : /Messenger/i.test(ua) ? 'Messenger' : /Instagram/i.test(ua) ? 'Instagram' : /musical_ly|trill|Bytedance|TikTok/i.test(ua) ? 'TikTok' : /Snapchat/i.test(ua) ? 'Snapchat' : /Twitter for iP/i.test(ua) ? 'X' : /FBA[NV]|FB_IAB|FBIOS/i.test(ua) ? 'Facebook' : 'một app khác';

const LOSE = 'Bộ lọc yêu thích và công thức đã lưu ở đây không tự sang app đã cài. Muốn mang theo, bấm Sao lưu và khôi phục ở màn hình đầu để lưu ra tệp, rồi vào app mới chọn lại tệp đó nhé.', NOADD = 'Không thấy mục Thêm vào MH chính? Mở link này bằng Safari.';
const rest = [[I.plus, 'Kéo xuống, chọn Thêm vào MH chính', 'Không thấy thì bấm Xem thêm hoặc Sửa tác vụ.'], [I.add, 'Bấm Thêm ở góc trên', 'Có công tắc mở như ứng dụng web thì cứ để bật.'], [I.app, 'Mở Meitan từ biểu tượng mới', 'Biểu tượng nằm ngoài màn hình chính, như mọi app khác.']];
const GUIDE = {
  safari:() => ({ steps:[[I.share, 'Bấm nút Chia sẻ của Safari', 'Không thấy thì bấm nút ba chấm trước.'], ...rest] }),
  chrome:() => ({ steps:[[I.share, 'Bấm nút Chia sẻ của Chrome', 'Nút nằm cạnh thanh địa chỉ.'], ...rest], link:NOADD }),
  other:() => ({ steps:[[I.share, 'Bấm nút Chia sẻ của trình duyệt', 'Không thấy thì tìm trong menu.'], ...rest], link:NOADD }),
  inapp:ua => ({ lead:`Bạn đang mở trong ${host(ua)} nên chưa cài được. Hãy mở link này bằng Safari.`, link:'Hoặc sao chép link, rồi dán vào Safari:',
    steps:[[I.dots, 'Bấm nút ba chấm ở góc màn hình', 'Có app dùng nút Chia sẻ.'], [I.web, 'Chọn Mở bằng Safari', 'Có app ghi là Mở bằng trình duyệt.'], [I.plus, 'Sang Safari, bấm lại Thêm vào màn hình chính', 'Meitan sẽ chỉ tiếp từng bước.']] }),
};
let shown = false;

function open(back, k = kind(navigator.userAgent, navigator.platform, navigator.maxTouchPoints)) {
  if (shown || !GUIDE[k]) return; shown = true;
  const g = GUIDE[k](navigator.userAgent), r = document.createElement('div'), $ = s => r.querySelector(s); r.className = 'in';
  for (const [a, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'inTitle']]) r.setAttribute(a, v);
  r.innerHTML = `<div class="in-card"><div class="in-top"><h2 id="inTitle">Thêm vào màn hình chính</h2><button type="button" class="ico" data-a="x" aria-label="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    ${g.lead ? `<p>${g.lead}</p>` : ''}<ol role="list">${g.steps.map(([i, t, s]) => `<li><span class="in-pic" aria-hidden="true">${i}</span><div><b>${t}</b>${s}</div></li>`).join('')}</ol>
    ${g.link ? `<p>${g.link}</p><div class="in-link"><input type="text" readonly aria-label="Link của Meitan"><button type="button" data-a="copy">Sao chép link</button></div><p class="in-say" role="status"></p>` : ''}<p class="in-note">${LOSE}</p></div>`;
  if (g.link) $('input').value = location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
  const peers = [...document.body.children].filter(e => !e.inert);
  const close = () => { r.remove(); shown = false; peers.forEach(e => { e.inert = false; }); const b = back && back.offsetParent ? back : document.querySelector('#save:not(:disabled)') || document.querySelector('#open'); b.focus({ preventScroll:true }); };
  const copy = async () => { const i = $('input'), say = t => { $('.in-say').textContent = t; }; let done = false; say('');
    // app khác có thể chặn hoặc treo Clipboard API: hết 1 giây thì dùng cách cũ, vẫn không được thì để người dùng tự chép
    try { await Promise.race([navigator.clipboard.writeText(i.value), new Promise((_, no) => setTimeout(no, 1000))]); done = true; } catch {}
    if (!r.isConnected) return; if (!done) { i.focus({ preventScroll:true }); i.setSelectionRange(0, i.value.length); try { done = document.execCommand('copy'); } catch {} }
    if (done) $('[data-a=copy]').focus({ preventScroll:true }); say(done ? 'Đã sao chép. Mở Safari rồi dán vào thanh địa chỉ.' : 'Máy không cho chép tự động. Nhấn giữ vào link rồi chọn Sao chép.'); };
  r.onclick = e => { const a = e.target === r ? 'x' : e.target.closest('[data-a]')?.dataset.a; if (a === 'x') close(); else if (a === 'copy') copy(); };
  r.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const L = [...r.querySelectorAll('button,input')], i = L.indexOf(document.activeElement); if (i < 0 || i === (e.shiftKey ? 0 : L.length-1)) { e.preventDefault(); L[e.shiftKey ? L.length-1 : 0].focus(); } } };
  peers.forEach(e => { e.inert = true; }); document.body.append(r); $('[data-a=x]').focus({ preventScroll:true });
}

/* nút ở màn hình đầu do js/ui.js lo; nút trong bảng Lưu ảnh chỉ hiện trên iPhone, iPad khi mở trong trình duyệt */
const m = document.getElementById('installMenu');
if (m && window.App && App.IOS && location.protocol === 'https:' && !matchMedia('(display-mode:standalone)').matches && !navigator.standalone) { m.hidden = false; m.onclick = () => { App.menu(false); open(m); }; }
window.Install = { kind, open };
})();
