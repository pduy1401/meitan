/* Áp một công thức cho nhiều ảnh. Batch.open({ recs, at, run, canShare, deliver, ios }):
   run(tệp, công thức, đãDừng) trả { blob, thumb, note } hoặc null nếu bị dừng. Mỗi lúc chỉ có một ảnh nằm trong bộ nhớ; ảnh làm xong giữ ở dạng tệp JPG. */
(function () {
'use strict';
const MAX = 20, SHARE_N = 10, SHARE_B = 45e6; // bảng chia sẻ của Android nhận tối đa 10 tệp, tổng chừng 50 MB
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (t === 'button') e.type = 'button'; return e; };
const WHY = { 'heic-net':'Chưa tải được bộ đọc ảnh iPhone. Kiểm tra mạng rồi thử lại.', memory:'Máy thiếu bộ nhớ nên chưa làm được ảnh này.' }, NOREAD = 'Không đọc được tệp này. App nhận ảnh HEIC, JPG, PNG và WebP.';
let isOpen = false;
function open({ recs, at, run, canShare, deliver, ios }) {
  if (isOpen || !recs.length) return Promise.resolve(); isOpen = true;
  return new Promise(done => {
    let rec = recs.find(r => r.id === at) || recs[0], jobs = [], running = false, stop = false, alive = true, now = -1, tt;
    const back = document.activeElement, r = el('div', 'bt'); for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'btTitle']]) r.setAttribute(k, v);
    r.innerHTML = `<div class="bt-top"><button type="button" class="ico" data-a="x" aria-label="Đóng" title="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2 id="btTitle">Áp cho nhiều ảnh</h2></div>
      <div class="bt-recs" role="group" aria-label="Công thức" data-fade></div><p class="bt-say" role="status"></p><progress max="1" value="0" hidden aria-label="Tiến độ"></progress><ul class="bt-list"></ul><div class="bt-foot"></div>
      <div class="bt-toast" role="status" hidden></div><input type="file" accept="image/*,.heic,.heif" multiple hidden>`;
    const $ = s => r.querySelector(s), file = $('input'), foot = $('.bt-foot'), list = $('.bt-list'), say = $('.bt-say'), bar = $('progress');
    if (/iP(hone|ad|od).* OS 16_/.test(navigator.userAgent)) file.accept = 'image/*';
    const toast = t => { const b = $('.bt-toast'); b.textContent = t; b.hidden = false; clearTimeout(tt); tt = setTimeout(() => { b.hidden = true; }, 4500); };
    const ok = () => jobs.filter(j => j.out), wait = () => jobs.filter(j => j.st === 'wait'), left = () => ok().filter(j => !j.sent), bad = () => jobs.filter(j => j.st === 'bad');
    const names = () => { const used = new Set(ok().filter(j => j.sent).map(j => j.out.name.slice(0, -4).toLowerCase())); for (const j of left()) { const b = j.file.name.replace(/\.[^.]+$/, '') || 'anh'; let n = b+'-da-chinh', i = 2; while (used.has(n.toLowerCase())) n = `${b}-da-chinh-${i++}`; used.add(n.toLowerCase()); if (j.out.name !== n+'.jpg') j.out = new File([j.out], n+'.jpg', { type:'image/jpeg' }); } };
    /* phần chia sẻ kế tiếp: không vượt số tệp và dung lượng máy nhận một lần */
    const part = () => { const L = left(), out = []; let b = 0; for (const j of L) { if (!ios && out.length && (out.length >= SHARE_N || b+j.out.size > SHARE_B)) break; out.push(j); b += j.out.size; } return out; };
    const btn = (cls, t, go) => { const b = el('button', cls, t); b.onclick = go; foot.append(b); return b; };
    function row(j) {
      const li = j.li || (j.li = el('li')); li.className = j.st; li.textContent = ''; const pic = el('i'); if (j.thumb) pic.append(j.thumb); const t = el('div'); t.append(el('b', '', j.file.name), el('span', '', { wait:'Đang chờ', run:'Đang làm…', ok:'Xong'+(j.note ? '. '+j.note : ''), bad:j.why }[j.st])); li.append(pic, t);
    }
    function ui() {
      const n = jobs.length, k = ok().length, w = wait().length, e = bad().length, f = document.activeElement, had = foot.contains(f) || !r.contains(f); foot.textContent = '';
      $('.bt-recs').querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-pressed', recs[i] === rec); b.disabled = running || k+e > 0; });
      bar.hidden = !running; bar.value = n ? (k+e)/n : 0; r.classList.toggle('busy', running || left().length > 0);
      say.textContent = running ? (stop ? 'Đang dừng…' : `Đang làm ảnh ${now+1} trên ${n}. Hãy giữ app mở đến khi xong.`) : !n ? `Chọn công thức, rồi chọn tối đa ${MAX} ảnh. App làm lần lượt từng ảnh ngay trên máy này, ảnh gốc giữ nguyên.` : !(k+e) ? `Đã chọn ${n} ảnh. Bấm Bắt đầu để áp "${rec.name}".` : [`Xong ${k} trên ${n} ảnh.`, e ? `${e} ảnh chưa làm được, lý do ghi bên dưới.` : '', w ? `Còn ${w} ảnh chưa làm.` : ''].filter(Boolean).join(' ');
      if (running) { btn('', 'Dừng', () => { stop = true; ui(); }).disabled = stop; }
      else if (!n) btn('primary', 'Chọn ảnh', () => file.click());
      else if (!(k+e)) { btn('', 'Chọn lại', () => file.click()); btn('primary', 'Bắt đầu', go); }
      else {
        const p = part(), all = p.length === k, share = p.length && canShare(p.map(j => j.out));
        btn('', 'Chọn ảnh khác', () => { if (sure()) file.click(); }); if (w) btn('', 'Làm tiếp', go); else if (e) btn('', 'Thử lại ảnh lỗi', () => { for (const j of bad()) { j.st = 'wait'; row(j); } go(); });
        if (share) btn('primary', all ? `Lưu hoặc chia sẻ ${k} ảnh` : `Lưu hoặc chia sẻ ${p.length} ảnh ${p.length === left().length ? 'còn lại' : 'tiếp theo'}`, () => send(p));
        else if (!p.length && k && canShare([ok()[0].out])) btn('', 'Chia sẻ lại', () => { for (const j of ok()) j.sent = false; send(part()); ui(); });
        if (k && !(ios && canShare([ok()[0].out]))) btn(share || !left().length ? '' : 'primary', !left().length ? `Tải lại ${k} ảnh` : left().length < k ? `Tải ${left().length} ảnh còn lại` : `Tải ${k} ảnh về máy`, load);
      }
      if (had) { const b = foot.querySelector('.primary') || foot.querySelector('button:not(:disabled)'); if (b) b.focus({ preventScroll:true }); }
    }
    const sure = () => !left().length || confirm(`${left().length} ảnh vừa làm chưa lưu sẽ mất. Vẫn tiếp tục?`);
    const wipe = () => { for (const j of jobs) if (j.thumb) j.thumb.width = 0; jobs = []; list.textContent = ''; };
    file.onchange = () => { const L = [...file.files]; file.value = ''; if (!L.length || running) return; wipe(); jobs = L.slice(0, MAX).map(f => ({ file:f, st:'wait' })); for (const j of jobs) { row(j); list.append(j.li); } list.scrollTop = 0; if (L.length > MAX) toast(`Bạn chọn ${L.length} ảnh, app lấy ${MAX} ảnh đầu.`); ui(); };
    async function go() {
      if (running) return; running = true; stop = false;
      for (const j of jobs) {
        if (stop) break; if (j.st !== 'wait') continue; now = jobs.indexOf(j); j.st = 'run'; row(j); ui(); j.li.scrollIntoView({ block:'nearest' }); await new Promise(q => setTimeout(q, 40));
        try { const o = await run(j.file, rec, () => stop); if (!o) j.st = 'wait'; else { j.out = new File([o.blob], j.file.name, { type:'image/jpeg' }); j.thumb = o.thumb; j.note = o.note; j.st = 'ok'; } }
        catch (e) { console.warn(e); j.st = 'bad'; j.why = WHY[e.message] || NOREAD; }
        if (!alive) return; row(j);
      }
      running = false; stop = false; names(); ui();
    }
    async function send(p) {
      const a = await deliver(p.map(j => j.out)); if (!alive) return;
      if (a === 'shared') { p.forEach(j => { j.sent = true; }); toast(left().length ? `Đã chuyển ${p.length} ảnh. Bấm tiếp để gửi phần còn lại.` : 'Đã chuyển ảnh sang mục bạn chọn.'); ui(); }
      else toast(a === 'abort' ? 'Chưa lưu ảnh. Bấm lần nữa để thử lại.' : ios ? 'Máy chưa mở được bảng chia sẻ. Hãy bấm lần nữa.' : 'Máy không nhận chia sẻ nhiều ảnh cùng lúc. Hãy bấm Tải ảnh về máy.');
    }
    /* tải lần lượt, cách nhau một chút để trình duyệt không bỏ sót */
    let loading = false;
    async function load() {
      if (loading) return; loading = true; const L = left().length ? left() : ok(); toast(L.length > 1 ? 'Đang tải ảnh về. Trình duyệt có hỏi thì chọn Cho phép.' : 'Đã lưu ảnh vào thư mục tải về.');
      for (const j of L) { const a = el('a'), u = URL.createObjectURL(j.out); a.href = u; a.download = j.out.name; a.click(); j.sent = true; setTimeout(() => URL.revokeObjectURL(u), 60000); await new Promise(q => setTimeout(q, 350)); }
      loading = false; if (alive) ui();
    }
    const peers = [...document.body.children].filter(e => !e.inert);
    function close() { if ((running || left().length) && !confirm(running ? 'Dừng và đóng? Các ảnh vừa làm chưa lưu sẽ mất.' : `${left().length} ảnh vừa làm chưa lưu sẽ mất. Vẫn đóng?`)) return; stop = true; alive = false; clearTimeout(tt); wipe(); r.remove(); peers.forEach(e => { e.inert = false; }); isOpen = false; if (back && back.isConnected) back.focus({ preventScroll:true }); done(); }
    $('[data-a=x]').onclick = close;
    r.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const L = [...r.querySelectorAll('button:not(:disabled)')], i = L.indexOf(document.activeElement); if (i < 0 || i === (e.shiftKey ? 0 : L.length-1)) { e.preventDefault(); L[e.shiftKey ? L.length-1 : 0].focus(); } } };
    for (const q of recs) { const b = el('button', 'pill', q.name); b.onclick = () => { rec = q; ui(); }; $('.bt-recs').append(b); }
    peers.forEach(e => { e.inert = true; }); document.body.append(r); ui(); const p = $('.bt-recs [aria-pressed=true]'); if (p) p.scrollIntoView({ block:'nearest', inline:'center' });
  });
}
window.Batch = { open, MAX };
})();
