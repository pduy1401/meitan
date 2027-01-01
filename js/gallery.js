/* Ảnh đã chỉnh: lưới các ảnh app đang giữ trong máy (Draft.gallery). Chạm một ảnh để mở ra chỉnh tiếp, chọn nhiều ảnh để xoá. App không tự xoá ảnh nào.
   Gallery.open({ list, drop, say }): list() trả [{ id, at, name, thumb, bytes }], drop(ids) xoá hẳn. Xong trả về ảnh được chạm, hoặc null */
(function () {
'use strict';
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, z = n => String(n).padStart(2, '0');
const when = at => { const t = new Date(at), n = new Date(), h = `${z(t.getHours())}:${z(t.getMinutes())}`; return t.toDateString() === n.toDateString() ? 'Hôm nay '+h : `${t.getDate()}/${t.getMonth()+1}${t.getFullYear() === n.getFullYear() ? '' : '/'+t.getFullYear()} ${h}`; };
const mb = n => n < 1e6 ? 'chưa tới 1 MB' : n < 1e9 ? `khoảng ${Math.round(n/1e6)} MB` : `khoảng ${(n/1e9).toFixed(1).replace('.', ',')} GB`;
let isOpen = false;
function open({ list, drop, say }) {
  if (isOpen) return Promise.resolve(null); isOpen = true;
  return new Promise(done => {
    let L = [], sel = null, alive = true, busy = false; const back = document.activeElement, r = el('div', 'bt gl'); for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'glTitle']]) r.setAttribute(k, v);
    r.innerHTML = `<div class="bt-top"><button type="button" class="ico" data-a="x" aria-label="Đóng" title="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2 id="glTitle">Ảnh đã chỉnh</h2><button type="button" data-a="sel" hidden></button></div><p class="bt-say" role="status"></p><div class="gl-in"></div><div class="bt-foot" hidden><button type="button" data-a="all"></button><button type="button" class="primary" data-a="del"></button></div>`;
    const $ = s => r.querySelector(s), A = n => $(`[data-a=${n}]`), grid = $('.gl-in'), note = $('.bt-say'), foot = $('.bt-foot');
    function ui() {
      const n = sel ? sel.size : 0, all = L.length > 0 && n === L.length; A('sel').hidden = !L.length; A('sel').textContent = sel ? 'Xong' : 'Chọn để xoá'; foot.hidden = !sel; A('all').textContent = all ? 'Bỏ chọn' : 'Chọn hết'; A('del').textContent = n ? `Xoá ${n} ảnh` : 'Xoá'; A('del').disabled = !n || busy;
      note.textContent = !L.length ? 'Chưa có ảnh nào. Ảnh bạn chỉnh sẽ tự nằm ở đây.' : sel ? 'Chạm các ảnh muốn xoá. Ảnh trong Thư viện của máy không bị ảnh hưởng.' : `${L.length} ảnh, ${mb(L.reduce((a, o) => a+(o.bytes || 0), 0))}. Chạm một ảnh để chỉnh tiếp, vẫn hoàn tác được. Chỉ nằm trên máy này, muốn có trong Thư viện thì mở ra rồi bấm Lưu ảnh.`;
      for (const b of grid.children) { const on = !!sel && sel.has(b.dataset.id); if (sel) b.setAttribute('aria-pressed', on); else b.removeAttribute('aria-pressed'); }
    }
    function fill() {
      grid.textContent = ''; for (const o of L) { const b = el('button', 'gl-i'), i = el('img'); b.type = 'button'; b.dataset.id = o.id; i.alt = o.name || 'Ảnh'; i.decoding = 'async'; if (o.thumb) i.src = o.thumb; b.append(i, el('span', '', when(o.at)));
        b.onclick = () => { if (busy) return; if (!sel) return close(o); if (!sel.delete(o.id)) sel.add(o.id); ui(); }; grid.append(b); } ui();
    }
    async function load() { try { L = await list(); } catch (e) { console.warn(e); if (alive) { L = []; fill(); note.textContent = 'Máy không cho đọc kho ảnh của app.'; } return; } if (alive) fill(); }
    A('sel').onclick = () => { sel = sel ? null : new Set(); ui(); };
    A('all').onclick = () => { sel = sel.size === L.length ? new Set() : new Set(L.map(o => o.id)); ui(); };
    A('del').onclick = async () => {
      const ids = [...sel]; if (!ids.length || busy || !confirm(`Xoá ${ids.length} ảnh khỏi app? Các bước chỉnh của ảnh cũng mất và không lấy lại được. Ảnh bạn đã lưu vào Thư viện vẫn còn.`)) return;
      busy = true; ui(); try { await drop(ids); say(`Đã xoá ${ids.length} ảnh.`); } catch (e) { console.warn(e); say('Chưa xoá được. Bạn thử lại nhé.'); } busy = false; sel = null; if (alive) { await load(); if (alive) (grid.firstChild || A('x')).focus({ preventScroll:true }); }
    };
    const peers = [...document.body.children].filter(e => !e.inert && e.id !== 'toast');
    function close(o) { if (!alive) return; alive = false; r.remove(); peers.forEach(e => { e.inert = false; }); isOpen = false; if (back && back.isConnected) back.focus({ preventScroll:true }); done(o || null); }
    A('x').onclick = () => close();
    r.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); if (sel) { sel = null; ui(); } else close(); } else if (e.key === 'Tab') { const B = [...r.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent), i = B.indexOf(document.activeElement); if (i < 0 || i === (e.shiftKey ? 0 : B.length-1)) { e.preventDefault(); B[e.shiftKey ? B.length-1 : 0].focus(); } } };
    peers.forEach(e => { e.inert = true; }); document.body.append(r); note.textContent = 'Đang mở…'; A('x').focus({ preventScroll:true }); load();
  });
}
window.Gallery = { open };
})();
