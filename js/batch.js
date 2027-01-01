/* Áp một công thức cho nhiều ảnh. Batch.open({ recs, at, run, canShare, deliver, ios, say, again }):
   run(tệp, công thức, đãDừng) trả { blob, thumb, note } hoặc null nếu bị dừng. Mỗi lúc chỉ có một ảnh nằm trong bộ nhớ; ảnh làm xong giữ ở dạng tệp JPG.
   Xong ảnh nào ghi ngay ảnh đó vào kho của máy (Draft.batch), điện thoại có đóng app thì lần sau lấy lại được; lưu hay gửi rồi thì xoá khỏi kho. Kho hỏng hay hết chỗ thì vẫn làm như thường.
   again: lượt cần lấy lại, mở từ màn hình đầu; khi đó recs rỗng và chỉ để lưu ảnh, không làm ảnh mới. */
(function () {
'use strict';
const MAX = 20, SHARE_N = 10, SHARE_B = 45e6; // bảng chia sẻ của Android nhận tối đa 10 tệp, tổng chừng 50 MB
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (t === 'button') e.type = 'button'; return e; };
const WHY = { 'heic-net':'Chưa tải được bộ đọc ảnh iPhone. Kiểm tra mạng rồi thử lại.', memory:'Máy thiếu bộ nhớ nên chưa làm được ảnh này.' }, NOREAD = 'Không đọc được tệp này. App nhận ảnh HEIC, JPG, PNG và WebP.';
const newId = () => 'lo'+Date.now().toString(36)+Math.random().toString(36).slice(2, 8), cap = (p, ms, v) => Promise.race([p, new Promise(q => setTimeout(q, ms, v))]);
let isOpen = false;
function open({ recs, at, run, canShare, deliver, ios, say:tell, again }) {
  if (isOpen || !(recs.length || again)) return Promise.resolve(); isOpen = true;
  return new Promise(done => {
    let rec = recs.find(r => r.id === at) || recs[0], jobs = [], running = false, stop = false, alive = true, now = -1, tt;
    const Keep = window.Draft && Draft.batch; let box = null, old = null, got = null, told = false, slow = false, line = Promise.resolve(); // box: lượt này trong kho; old: lượt trước còn ảnh chưa lưu; got: vừa lấy lại
    const back = document.activeElement, r = el('div', 'bt'); for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'btTitle']]) r.setAttribute(k, v);
    r.innerHTML = `<div class="bt-top"><button type="button" class="ico" data-a="x" aria-label="Đóng" title="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2 id="btTitle">Áp cho nhiều ảnh</h2></div>
      <div class="bt-recs" role="group" aria-label="Công thức" data-fade></div><p class="bt-say" role="status"></p><progress max="1" value="0" hidden aria-label="Tiến độ"></progress><ul class="bt-list"></ul><div class="bt-foot"></div>
      <div class="bt-toast" role="status" hidden></div><input type="file" accept="image/*,.heic,.heif" multiple hidden>`;
    const $ = s => r.querySelector(s), file = $('input'), foot = $('.bt-foot'), list = $('.bt-list'), say = $('.bt-say'), bar = $('progress');
    if (/iP(hone|ad|od).* OS 16_/.test(navigator.userAgent)) file.accept = 'image/*';
    const toast = t => { const b = $('.bt-toast'); b.textContent = t; b.hidden = false; clearTimeout(tt); tt = setTimeout(() => { b.hidden = true; }, 4500); };
    const ok = () => jobs.filter(j => j.out), wait = () => jobs.filter(j => j.st === 'wait'), left = () => ok().filter(j => !j.sent), need = () => left().filter(j => !j.was), bad = () => jobs.filter(j => j.st === 'bad');
    /* đặt tên một lần rồi giữ, để tệp trong kho trùng tên với tệp đang có */
    const names = () => { const used = new Set(ok().filter(j => j.named).map(j => j.out.name.slice(0, -4).toLowerCase())); for (const j of ok()) if (!j.named) { const b = j.file.name.replace(/\.[^.]+$/, '') || 'anh'; let n = b+'-da-chinh', i = 2; while (used.has(n.toLowerCase())) n = `${b}-da-chinh-${i++}`; used.add(n.toLowerCase()); j.named = true; j.out = new File([j.out], n+'.jpg', { type:'image/jpeg' }); } };

    /* ---------- giữ ảnh đã xong trong máy ---------- */
    /* mọi việc với kho xếp hàng lần lượt; lỗi thì bỏ qua, không bao giờ làm dừng việc chính */
    const next = f => { line = line.then(f).catch(e => { console.warn(e); }); return line; };
    const miss = (L, b) => L.filter(j => !j.was && !j.key).length+(b.miss || 0); // số ảnh của lượt này không có trong kho; b.miss: phần thiếu từ trước khi lấy lại
    async function store(L, b) {
      for (const j of L) for (let i = 0; !b.end && j.out && !j.was && !j.key; i++) {
        try {
          await Draft.hold(b.id); const k = String(b.n), t = j.thumb;
          if (await Keep.add({ id:b.id, had:b.n > 0, at:Date.now(), rec:b.rec, miss:miss(L, b)-1 }, { k, name:j.out.name, from:j.file.name, note:j.note || '', thumb:t && t.toDataURL ? t.toDataURL('image/jpeg', .8) : '' }, j.out)) { j.key = k; b.n++; if (window.App) App.stay(); }
          else { Draft.free(b.id); b.id = newId(); b.n = 0; for (const q of L) q.key = ''; return store(L, b); } // kho vừa bị xoá: ghi lại từ đầu
        } catch (e) {
          console.warn('Chưa giữ được ảnh đã làm', e); const full = e.message === 'full' || e.name === 'QuotaExceededError'; if (!full && !i && !told) { await new Promise(q => setTimeout(q, 800)); continue; }
          if (!told && alive) { told = true; toast(full ? 'Máy sắp hết chỗ nên app không giữ hộ được. Làm xong bạn lưu ảnh ngay nhé.' : 'Máy không cho app giữ hộ ảnh. Làm xong bạn lưu ảnh ngay nhé.'); } return;
        }
      }
    }
    /* đã lưu hoặc đã gửi. b, L: lượt của các ảnh này, lấy từ trước vì có thể xong khi màn đã đóng */
    const sent = (p, b, L) => { for (const j of p) j.sent = j.was = true; if (b) next(async () => { const keys = p.map(j => j.key).filter(Boolean); if (keys.length) await Keep.mark(b.id, keys, miss(L, b)); if (b.end) await Keep.tidy(b.id); }); };
    /* rời lượt này. all: bỏ hết; không thì chỉ bỏ ảnh đã lưu, phần còn lại để lần sau lấy */
    const leave = all => { const b = box; box = null; if (!b) return; b.end = true; next(() => Keep[all ? 'drop' : 'tidy'](b.id)); next(() => Draft.free(b.id)); };
    const look = async () => { if (!Keep) return; const o = await next(() => Keep.list()); if (alive && !jobs.length && !running) { old = o && o.m ? o : null; offer(); } };
    function offer() {
      list.textContent = ''; if (old) { const { m } = old, t = new Date(m.at), z = n => String(n).padStart(2, '0'), li = el('li', 'ok'), i = el('i'), d = el('div'); i.append(pic(m.items[0].thumb)); d.append(el('b', '', `${m.items.length} ảnh đã làm, chưa lưu`), el('span', '', `Lúc ${z(t.getHours())}:${z(t.getMinutes())} ngày ${t.getDate()}/${t.getMonth()+1}.${m.miss > 0 ? ` Còn ${m.miss} ảnh chưa làm xong.` : ''}`)); li.append(i, d); list.append(li); } ui();
    }
    const pic = u => { const i = el('img'); i.alt = ''; if (u) i.src = u; return i; };
    async function recover(id) {
      if (running || jobs.length || !Keep) return; running = 'back'; ui(); const to = newId(), L = [], gone = []; let m = null, lost = 0;
      try {
        await Draft.hold(to); m = await Keep.take(id, to);
        for (const o of m ? m.items : []) { // mỗi lần một ảnh; chỉ cầm tệp, chưa đọc cả ảnh vào bộ nhớ
          if (!alive) break; let b = null; try { b = await Keep.blob(m.box, o.k); if (b) await b.slice(0, 4).arrayBuffer(); else gone.push(o.k); } catch (e) { console.warn(e); b = null; }
          if (b) L.push({ file:{ name:o.from || o.name }, st:'ok', out:new File([b], o.name, { type:'image/jpeg' }), named:true, thumb:pic(o.thumb), note:o.note, key:o.k }); else lost++;
        }
        if (gone.length) await Keep.tidy(to, gone);
      } catch (e) { console.warn(e); }
      running = false; if (!alive || !L.length) Draft.free(to); if (!alive) return;
      if (!L.length) { const t = m ? 'Không mở lại được các ảnh này.' : 'Chưa lấy lại được ảnh. Có thể bạn đã lấy ở thẻ khác.'; if (again) { close(); if (tell) tell(t); } else { toast(t); old = null; ui(); look(); } return; }
      old = null; got = { miss:m.miss > 0 ? m.miss : 0 }; box = { id:to, rec:m.rec, n:L.length, miss:got.miss }; rec = recs.find(r => r.id === m.rec) || rec; list.textContent = ''; jobs = L; for (const j of jobs) { row(j); list.append(j.li); } if (lost) toast(`Không mở lại được ${lost} ảnh.`); ui();
    }
    /* phần chia sẻ kế tiếp: không vượt số tệp và dung lượng máy nhận một lần */
    const part = () => { const L = left(), out = []; let b = 0; for (const j of L) { if (!ios && out.length && (out.length >= SHARE_N || b+j.out.size > SHARE_B)) break; out.push(j); b += j.out.size; } return out; };
    const btn = (cls, t, go) => { const b = el('button', cls, t); b.onclick = go; foot.append(b); return b; };
    function row(j) {
      const li = j.li || (j.li = el('li')); li.className = j.st; li.textContent = ''; const pic = el('i'); if (j.thumb) pic.append(j.thumb); const t = el('div'); t.append(el('b', '', j.file.name), el('span', '', { wait:'Đang chờ', run:'Đang làm…', ok:'Xong'+(j.note ? '. '+j.note : ''), bad:j.why }[j.st])); li.append(pic, t);
    }
    function ui() {
      const n = jobs.length, k = ok().length, w = wait().length, e = bad().length, f = document.activeElement, had = foot.contains(f) || !r.contains(f); foot.textContent = '';
      $('.bt-recs').querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-pressed', recs[i] === rec); b.disabled = running || k+e > 0; });
      bar.hidden = !running || running === 'back'; bar.value = n ? (k+e)/n : 0; r.classList.toggle('busy', !!running || need().length > 0);
      say.textContent = running === 'back' ? 'Đang lấy lại ảnh…' : !n && old ? 'Lần trước có ảnh làm xong mà chưa lưu. Ảnh vẫn nằm trên máy này.' : running ? (stop ? 'Đang dừng…' : `Đang làm ảnh ${now+1} trên ${n}. Hãy giữ app mở đến khi xong.`) : !n ? `Chọn công thức, rồi chọn tối đa ${MAX} ảnh. App làm lần lượt từng ảnh ngay trên máy này, ảnh gốc giữ nguyên. Làm xong, ảnh cũng nằm trong Ảnh đã chỉnh để mở ra sửa tiếp.` : !(k+e) ? `Đã chọn ${n} ảnh. Bấm Bắt đầu để áp "${rec.name}".` : got ? `Đã lấy lại ${k} ảnh.${got.miss ? ` Còn ${got.miss} ảnh chưa làm xong${recs.length ? ', bạn chọn lại để làm tiếp' : ''}.` : ''}` : [`Xong ${k} trên ${n} ảnh.`, e ? `${e} ảnh chưa làm được, lý do ghi bên dưới.` : '', w ? `Còn ${w} ảnh chưa làm.` : ''].filter(Boolean).join(' ');
      if (running === 'back') {}
      else if (!n && old) {
        const q = old.m; btn('', 'Chọn ảnh mới', () => file.click()); btn('', 'Xoá', () => { if (!confirm(`Xoá ${q.items.length} ảnh đã làm? Ảnh gốc trong máy vẫn còn.`)) return; next(() => Keep.drop(q.id)); old = null; offer(); toast('Đã xoá.'); look(); });
        btn('primary', `Lấy lại ${q.items.length} ảnh đã làm`, () => recover(q.id));
      }
      else if (running) { btn('', 'Dừng', () => { stop = true; ui(); }).disabled = stop; }
      else if (!n) btn('primary', 'Chọn ảnh', () => file.click());
      else if (!(k+e)) { btn('', 'Chọn lại', () => file.click()); btn('primary', 'Bắt đầu', go); }
      else {
        const p = part(), all = p.length === k, share = p.length && canShare(p.map(j => j.out));
        if (recs.length) btn('', 'Chọn ảnh khác', () => { if (sure()) file.click(); }); if (w) btn('', 'Làm tiếp', go); else if (e) btn('', 'Thử lại ảnh lỗi', () => { for (const j of bad()) { j.st = 'wait'; row(j); } go(); });
        if (share) btn('primary', all ? `Lưu hoặc chia sẻ ${k} ảnh` : `Lưu hoặc chia sẻ ${p.length} ảnh ${p.length === left().length ? 'còn lại' : 'tiếp theo'}`, () => send(p));
        else if (!p.length && k && canShare([ok()[0].out])) btn('', 'Chia sẻ lại', () => { for (const j of ok()) j.sent = false; send(part()); ui(); });
        if (k && !(ios && canShare([ok()[0].out]))) btn(share || !left().length ? '' : 'primary', !left().length ? `Tải lại ${k} ảnh` : left().length < k ? `Tải ${left().length} ảnh còn lại` : `Tải ${k} ảnh về máy`, load);
        if (!recs.length && !left().length) btn('primary', 'Xong', close);
      }
      if (had) { const b = foot.querySelector('.primary') || foot.querySelector('button:not(:disabled)'); if (b) b.focus({ preventScroll:true }); }
    }
    const sure = () => !need().length || confirm(`${need().length} ảnh vừa làm chưa lưu sẽ mất. Vẫn tiếp tục?`);
    const wipe = () => { for (const j of jobs) if (j.thumb) j.thumb.width = 0; jobs = []; list.textContent = ''; };
    file.onchange = () => { const L = [...file.files]; file.value = ''; if (!L.length || running) return; wipe(); leave(true); got = null; jobs = L.slice(0, MAX).map(f => ({ file:f, st:'wait' })); for (const j of jobs) { row(j); list.append(j.li); } list.scrollTop = 0; if (L.length > MAX) toast(`Bạn chọn ${L.length} ảnh, app lấy ${MAX} ảnh đầu.`); ui(); };
    async function go() {
      if (running) return; running = true; stop = false;
      if (Keep && !box) { // lượt mới: ảnh lần trước còn đó thì hỏi rồi mới bỏ
        const o = await cap(next(() => Keep.list()), 2000, null); if (!alive) return;
        if (o && o.m) { if (!confirm(`Còn ${o.n} ảnh làm lần trước chưa lưu. Làm lượt mới thì các ảnh đó bị xoá. Vẫn làm?\n\nBấm Huỷ để lấy lại ảnh đó trước.`)) { running = false; wipe(); old = o; offer(); return; } for (const id of o.ids) next(() => Keep.drop(id)); }
        old = null; box = { id:newId(), rec:rec.id, n:0, end:false };
      }
      for (const j of jobs) {
        if (stop) break; if (j.st !== 'wait') continue; now = jobs.indexOf(j); j.st = 'run'; row(j); ui(); j.li.scrollIntoView({ block:'nearest' }); await new Promise(q => setTimeout(q, 40));
        try { const o = await run(j.file, rec, () => stop); if (!o) j.st = 'wait'; else { j.out = new File([o.blob], j.file.name, { type:'image/jpeg' }); j.thumb = o.thumb; j.note = o.note; j.st = 'ok'; } }
        catch (e) { console.warn(e); j.st = 'bad'; j.why = WHY[e.message] || NOREAD; }
        if (!alive) return; row(j); if (j.out) names(); if (!j.out || !Keep) continue;
        const L = jobs, b = box, p = next(() => store(L, b)); if (!slow) slow = await cap(p.then(() => false), 5000, true); if (!alive) return; // kho treo thì thôi chờ
      }
      running = false; stop = false; ui();
    }
    async function send(p) {
      const b = box, J = jobs, a = await deliver(p.map(j => j.out)); if (a === 'shared') sent(p, b, J); if (!alive || J !== jobs) return;
      if (a === 'shared') { toast(left().length ? `Đã chuyển ${p.length} ảnh. Bấm tiếp để gửi phần còn lại.` : 'Đã chuyển ảnh sang mục bạn chọn.'); ui(); }
      else toast(a === 'abort' ? 'Chưa lưu ảnh. Bấm lần nữa để thử lại.' : ios ? 'Máy chưa mở được bảng chia sẻ. Hãy bấm lần nữa.' : 'Máy không nhận chia sẻ nhiều ảnh cùng lúc. Hãy bấm Tải ảnh về máy.');
    }
    /* tải lần lượt, cách nhau một chút để trình duyệt không bỏ sót */
    let loading = false;
    async function load() {
      if (loading) return; loading = true; const b = box, J = jobs, L = left().length ? left() : ok(); toast(L.length > 1 ? 'Đang tải ảnh về. Trình duyệt có hỏi thì chọn Cho phép.' : 'Đã lưu ảnh vào thư mục tải về.');
      for (const j of L) { const a = el('a'), u = URL.createObjectURL(j.out); a.href = u; a.download = j.out.name; a.click(); sent([j], b, J); setTimeout(() => URL.revokeObjectURL(u), 60000); await new Promise(q => setTimeout(q, 350)); }
      loading = false; if (alive) ui();
    }
    const peers = [...document.body.children].filter(e => !e.inert);
    /* ảnh đã nằm trong kho thì đóng không mất, chỉ hỏi khi có ảnh mất thật */
    function close() {
      const L = need(), n = L.length, m = L.filter(j => !j.key).length, on = running && running !== 'back';
      if ((on || m) && !confirm(on ? 'Dừng và đóng?'+(m ? ` ${m} ảnh vừa làm chưa lưu sẽ mất.` : n ? ` ${n} ảnh đã xong vẫn được giữ, lần sau lấy lại được.` : '') : `${m} ảnh vừa làm chưa lưu sẽ mất. Vẫn đóng?`)) return;
      stop = true; alive = false; clearTimeout(tt); wipe(); leave(false); if (n > m && recs.length && tell) tell(`App giữ ${n-m} ảnh chưa lưu trong 7 ngày. Vào lại Áp cho nhiều ảnh để lấy.`);
      r.remove(); peers.forEach(e => { e.inert = false; }); isOpen = false; if (back && back.isConnected) back.focus({ preventScroll:true }); cap(line, 1500).then(done);
    }
    $('[data-a=x]').onclick = close;
    r.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const L = [...r.querySelectorAll('button:not(:disabled)')], i = L.indexOf(document.activeElement); if (i < 0 || i === (e.shiftKey ? 0 : L.length-1)) { e.preventDefault(); L[e.shiftKey ? L.length-1 : 0].focus(); } } };
    for (const q of recs) { const b = el('button', 'pill', q.name); b.onclick = () => { rec = q; ui(); }; $('.bt-recs').append(b); }
    peers.forEach(e => { e.inert = true; }); document.body.append(r); ui(); const p = $('.bt-recs [aria-pressed=true]'); if (p) p.scrollIntoView({ block:'nearest', inline:'center' });
    if (!recs.length) $('.bt-recs').hidden = true; if (again) recover(again); else look();
  });
}
window.Batch = { open, MAX };
})();
