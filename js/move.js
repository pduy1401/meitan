/* Sao lưu, khôi phục bộ lọc yêu thích và công thức bằng tệp .json, hoặc chuyển sang máy khác bằng mã chữ. Không kèm ảnh, app không tự gửi lên mạng.
   Move.start({ data, take, canShare, deliver, touch, changed, say }) gọi một lần lúc mở trang, rồi Move.open() mở bảng; changed() khi phần nhắc cần vẽ lại.
   Tự sao lưu: máy tính dùng Chrome, Edge thì ghi vào thư mục đã chọn mỗi khi có thay đổi (Move.touched); máy khác không có quyền ấy nên chỉ nhắc (Move.due), chạm là lưu (Move.now).
   data() trả { fav, recs } của máy này; take(o) gộp vào máy rồi trả câu báo kết quả.
   Mã: MEITAN1z:<base64 của JSON đã nén>; hoặc MEITAN1p:<base64 chưa nén>; cho máy cũ. Dấu ; ở cuối để biết mã có bị cắt không.
   Ở đây chỉ mở gói và chặn cỡ; từng giá trị bên trong do app.js kiểm tra lại (takeIn, cleanLook). */
(function () {
'use strict';
const V = 1, CAP = 300e3, WHY = {
  empty:'Bạn dán mã vào ô trước nhé.', none:'Không thấy mã Meitan trong đoạn này. Hãy sao chép lại cả đoạn từ máy kia.', cut:'Mã bị thiếu một đoạn. Hãy sao chép lại cả đoạn, hoặc chuyển bằng tệp.',
  bad:'Mã hoặc tệp này bị hỏng, hoặc không phải của Meitan.', big:'Mã hoặc tệp này lớn quá, không phải của Meitan.', newer:'Mã này từ bản Meitan mới hơn. Hãy cập nhật app trên máy này rồi thử lại.', zip:'Máy này chưa mở được mã đã nén. Hãy chuyển bằng tệp.' };
const fail = k => { throw Object.assign(new Error(k), { why:WHY[k] }); };
/* đọc hết luồng, quá cỡ thì dừng ngay: mã nhỏ có thể bung ra rất lớn */
async function pipe(bytes, z) {
  const rd = new Blob([bytes]).stream().pipeThrough(z).getReader(), L = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > CAP) { rd.cancel().catch(() => {}); fail('big'); } L.push(value); }
  return new Uint8Array(await new Blob(L).arrayBuffer());
}
const json = o => JSON.stringify({ app:'meitan', v:V, ...o });
async function encode(o) {
  let b = new TextEncoder().encode(json(o)), k = 'p'; try { b = await pipe(b, new CompressionStream('deflate')); k = 'z'; } catch {}
  let s = ''; for (const c of b) s += String.fromCharCode(c); return `MEITAN${V}${k}:${btoa(s).replace(/=+$/, '')};`;
}
/* nhận cả đoạn tin nhắn có lẫn chữ khác và xuống dòng, hoặc nội dung tệp */
async function decode(text) {
  const t = String(text).trim().replace(/^\ufeff/, ''); if (!t) fail('empty'); if (t.length > CAP) fail('big'); if (t[0] === '{') return read(t);
  const L = [...t.matchAll(/MEITAN(\d+)([a-z]):([^;]*)(;?)/g)].slice(0, 9), all = { fav:[], recs:[] }; if (!L.length) fail('none'); // dán liền nhiều mã thì nhận hết
  for (const m of L) { const o = await one(m); all.fav.push(...o.fav.slice(0, 500)); all.recs.push(...o.recs.slice(0, 500)); } return all;
}
async function one(m) {
    if (+m[1] > V) fail('newer'); if (!m[4]) fail('cut');
    let b; try { b = Uint8Array.from(atob(m[3].replace(/[^A-Za-z0-9+/]/g, '')), c => c.charCodeAt(0)); } catch { fail('bad'); }
    if (m[2] === 'z') { if (!window.DecompressionStream) fail('zip'); try { b = await pipe(b, new DecompressionStream('deflate')); } catch (e) { fail(e.why ? 'big' : 'bad'); } }
    return read(new TextDecoder().decode(b));
}
function read(t) {
  let o; try { o = JSON.parse(t); } catch { fail('bad'); }
  if (!o || o.app !== 'meitan' || typeof o.v !== 'number') fail('bad'); if (o.v > V) fail('newer');
  return { fav:Array.isArray(o.fav) ? o.fav : [], recs:Array.isArray(o.recs) ? o.recs : [] };
}

/* ---------- sao lưu ---------- */
const BK = 'meitan-bk', NAME = 'meitan-sao-luu', PICK = !!window.showDirectoryPicker && !!window.indexedDB;
let X = null, dir = null, need = '', writing = Promise.resolve(), tick = 0; // need: 'ask' trình duyệt đòi cho phép lại, 'lost' không ghi được vào thư mục
const body = o => JSON.stringify([[...o.fav].sort(), o.recs]), sig = o => { let h = 5381; for (const c of body(o)) h = (h*33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const any = o => o.fav.length+o.recs.length > 0, memo = () => { try { return JSON.parse(localStorage.getItem(BK)) || {}; } catch { return {}; } };
const mark = o => { try { localStorage.setItem(BK, JSON.stringify({ at:Date.now(), n:sig(o) })); } catch {} X.changed(); };
const dirty = () => { const o = X.data(); return any(o) && memo().n !== sig(o); };
/* có thay đổi mà chưa có gì lo phần sao lưu */
const due = () => !!X && dirty() && (!dir || !!need);
const day = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? `hôm nay lúc ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` : `ngày ${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`; };
/* thư mục đã chọn phải cất trong IndexedDB, localStorage không giữ được */
const shelf = (mode, f) => new Promise((ok, no) => { const q = indexedDB.open(BK, 1); q.onupgradeneeded = () => q.result.createObjectStore('h'); q.onerror = () => no(q.error);
  q.onsuccess = () => { const db = q.result, t = db.transaction('h', mode), r = f(t.objectStore('h')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }; });
const RW = { mode:'readwrite' };
/* ghi cả tệp một lượt, trình duyệt chỉ thay tệp cũ khi ghi xong. Máy chưa có gì thì không đè lên bản đang có */
function write() {
  return writing = writing.then(async () => {
    const d = dir, o = X.data(); if (!d || !any(o)) return false;
    try { if (await d.queryPermission(RW) !== 'granted') { need = 'ask'; X.changed(); return false; }
      const h = await d.getFileHandle(NAME+'.json', { create:true }), w = await h.createWritable(); await w.write(json(o)); await w.close(); if (d !== dir) return false; need = ''; mark(o); return true;
    } catch (e) { console.warn(e); if (d === dir) { need = 'lost'; X.changed(); } return false; }
  });
}
function touched() { if (!X) return; clearTimeout(tick); tick = setTimeout(() => { if (dir && !need && dirty()) write(); else X.changed(); }, 800); }
/* chọn thư mục: tệp sao lưu đã có sẵn trong đó thì gộp vào máy trước, rồi mới ghi */
async function choose() {
  let d; try { d = await showDirectoryPicker({ id:'meitan', ...RW }); } catch (e) { if (e.name === 'AbortError') return ''; throw e; }
  let t = ''; try { const f = await (await d.getFileHandle(NAME+'.json')).getFile(); t = f.size > CAP ? fail('big') : await f.text(); } catch (e) { if (e.why) throw e; if (e.name !== 'NotFoundError') throw e; }
  const got = t.trim() ? X.take(await decode(t)) : ''; dir = d; need = ''; try { await shelf('readwrite', s => s.put(d, 'dir')); } catch (e) { console.warn(e); }
  const o = X.data(), ok = any(o) ? await write() : true; X.changed(); if (!ok) return 'Chưa ghi được vào thư mục này. Bạn chọn thư mục khác nhé.';
  return `${got ? got+' ' : ''}Đã bật tự sao lưu vào thư mục ${d.name}.`;
}
async function off() { dir = null; need = ''; try { await shelf('readwrite', s => s.delete('dir')); } catch {} X.changed(); }
/* gói tệp phải có sẵn trước cú chạm: iPhone chỉ cho mở bảng chia sẻ liền sau khi chạm */
function pack() {
  const o = X.data(), d = new Date(), n = `${NAME}-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; let f = new File([json(o)], n+'.json', { type:'application/json' });
  if (X.touch && !X.canShare(f)) { const t = new File([json(o)], n+'.txt', { type:'text/plain' }); if (X.canShare(t)) f = t; } return { o, f }; // có trình duyệt không cho chia sẻ .json
}
let handing = false;
async function hand() {
  if (handing) return ''; handing = true;
  try { const { o, f } = pack(), a = X.canShare(f) ? await X.deliver(f) : 'no'; if (a === 'abort') return ''; if (a === 'shared') { mark(o); return 'Đã chuyển tệp sao lưu sang chỗ bạn chọn.'; }
    const l = document.createElement('a'), u = URL.createObjectURL(f); l.href = u; l.download = f.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); mark(o); return `Đã lưu tệp ${f.name} vào thư mục tải về.`;
  } finally { handing = false; }
}
/* một chạm từ nút nhắc */
async function now() {
  if (dir && need === 'ask') { let p = ''; try { p = await dir.requestPermission(RW); } catch {} if (p !== 'granted') return; need = ''; X.say(await write() ? `Đã sao lưu vào thư mục ${dir.name}.` : 'Chưa ghi được vào thư mục đã chọn. Bạn mở Sao lưu và khôi phục để chọn lại nhé.'); return; }
  if (dir && need) return open(); const t = await hand(); if (t) X.say(t);
}
async function start(o) { X = o; if (PICK && !X.touch) try { dir = await shelf('readonly', s => s.get('dir')) || null; } catch {} if (dir && dirty()) await write(); X.changed(); }

let isOpen = false;
function open() {
  if (isOpen) return Promise.resolve(); isOpen = true; const { data, take, touch } = X, auto = PICK && !touch;
  return new Promise(done => {
    let alive = true, busy = false, msg = '';
    const back = document.activeElement, r = document.createElement('div'); r.className = 'bt mv'; for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'mvTitle']]) r.setAttribute(k, v);
    r.innerHTML = `<div class="bt-top"><button type="button" class="ico" data-a="x" aria-label="Đóng" title="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2 id="mvTitle">Sao lưu và khôi phục</h2></div>
      <div class="mv-in"><p class="bt-say">Giữ bộ lọc yêu thích và công thức của bạn. Không kèm ảnh nào, app không tự gửi gì lên mạng.</p>
        <section><h3>Sao lưu</h3><p class="bt-say" data-a="has"></p><p class="bt-say" data-a="bk"></p><div class="bt-foot"><button type="button" class="primary" data-a="auto"></button><button type="button" data-a="off">Tắt tự sao lưu</button><button type="button" data-a="save">Lưu ra tệp</button></div></section>
        <section><h3>Khôi phục</h3><p class="bt-say">Chọn tệp sao lưu đã cất. Những gì đang có vẫn giữ nguyên, chỉ thêm phần còn thiếu.</p><div class="bt-foot"><button type="button" data-a="pick">Chọn tệp sao lưu</button></div></section>
        <section><h3>Chuyển máy bằng mã</h3><p class="bt-say">Gửi mã qua tin nhắn, rồi dán cả đoạn tin vào ô này trên máy kia.</p><div class="bt-foot mv-code"><button type="button" data-a="share">Chia sẻ mã</button><button type="button" data-a="copy">Sao chép mã</button></div>
          <textarea rows="3" aria-label="Mã từ máy kia" placeholder="Dán mã vào đây" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>
          <div class="bt-foot"><button type="button" data-a="paste">Dán mã</button><button type="button" data-a="add">Thêm vào máy</button></div></section>
        <p class="mv-out" role="status"></p></div><input type="file" accept=".json,.txt,application/json,text/plain" hidden>`;
    const $ = s => r.querySelector(s), A = n => $(`[data-a=${n}]`), box = $('textarea'), inp = $('input'), out = $('.mv-out');
    const say = t => { if (!alive) return; out.textContent = t; if (t) out.scrollIntoView({ block:'nearest' }); };
    function bk() {
      const m = memo(), some = any(data()), ch = some && dirty(); A('auto').hidden = !auto; A('off').hidden = !auto || !dir; A('auto').textContent = !dir ? 'Tự sao lưu vào thư mục' : need === 'ask' ? 'Cho phép lại' : 'Đổi thư mục';
      A('auto').classList.toggle('primary', !dir || !!need); A('save').classList.toggle('primary', !auto);
      A('bk').textContent = [dir && !need ? `Đang tự sao lưu vào thư mục ${dir.name}.` : need === 'ask' ? `Trình duyệt cần bạn cho phép lại để ghi vào thư mục ${dir.name}.` : need ? `Không ghi được vào thư mục ${dir.name}. Bạn chọn lại nhé.` : '', m.at ? `Lần sao lưu gần nhất: ${day(m.at)}.` : some ? 'Chưa sao lưu lần nào.' : '', m.at && ch && (!dir || need) ? 'Từ đó đến nay có thay đổi mới.' : '',
        dir ? '' : auto ? 'Chọn một thư mục, ví dụ trong iCloud Drive, app sẽ tự ghi lại mỗi khi bạn đổi gì.' : touch && navigator.share ? 'Khi bảng chia sẻ hiện ra, chọn Lưu vào Tệp, rồi chọn iCloud Drive hoặc Trên iPhone.' : ''].filter(Boolean).join(' ');
    }
    /* gói sẵn ngay khi mở: iPhone chỉ cho chia sẻ và sao chép liền sau cú chạm */
    async function pack() {
      bk(); const o = data(), f = o.fav.length, n = o.recs.length, any = f+n > 0; for (const k of ['share', 'copy', 'save']) A(k).disabled = true; A('share').hidden = !(touch && navigator.share);
      A('has').textContent = any ? `Máy này có ${[f && f+' bộ lọc yêu thích', n && n+' công thức'].filter(Boolean).join(' và ')}.` : 'Máy này chưa có bộ lọc yêu thích hay công thức nào để sao lưu.'; if (!any) return;
      const code = await encode(o); if (!alive) return; msg = 'Mã Meitan của bạn. Trên máy kia, mở Meitan, bấm Sao lưu và khôi phục ở màn hình đầu, rồi dán cả đoạn này:\n\n'+code;
      for (const k of ['share', 'copy', 'save']) A(k).disabled = false;
    }
    async function copy() {
      try { await navigator.clipboard.writeText(msg); return say('Đã sao chép mã. Dán vào tin nhắn hoặc ghi chú để gửi sang máy kia.'); } catch {}
      if (!alive) return; const was = box.value; box.value = msg; box.focus({ preventScroll:true }); box.setSelectionRange(0, msg.length); let ok = false; try { ok = document.execCommand('copy'); } catch {}
      if (ok) { box.value = was; A('copy').focus({ preventScroll:true }); say('Đã sao chép mã. Dán vào tin nhắn hoặc ghi chú để gửi sang máy kia.'); } else say('Máy không cho sao chép tự động. Mã đang nằm trong ô, bạn giữ tay vào ô rồi chọn Sao chép.');
    }
    A('copy').onclick = copy;
    let sending = false; A('share').onclick = async () => { if (sending) return; sending = true; try { await navigator.share({ text:msg }); say('Đã chuyển mã sang mục bạn chọn.'); } catch (e) { if (e.name !== 'AbortError' && e.name !== 'InvalidStateError') copy(); } finally { sending = false; } };
    A('save').onclick = async () => { const t = await hand(); if (!alive) return; if (t) say(t); bk(); };
    A('auto').onclick = async () => {
      if (busy) return; busy = true; say('');
      try { if (dir && need === 'ask') { if (await dir.requestPermission(RW) === 'granted') { need = ''; say(await write() || !any(data()) ? `Đã bật lại tự sao lưu vào thư mục ${dir.name}.` : 'Chưa ghi được vào thư mục này. Bạn chọn thư mục khác nhé.'); } } else { const t = await choose(); if (t) say(t); } if (alive) await pack(); }
      catch (e) { if (!e.why) console.warn(e); say(e.why || 'Máy không cho ghi vào thư mục này. Bạn chọn thư mục khác nhé.'); } finally { busy = false; }
    };
    A('off').onclick = async () => { await off(); if (!alive) return; bk(); A('auto').focus({ preventScroll:true }); say('Đã tắt tự sao lưu. Tệp đã ghi vẫn còn trong thư mục.'); };
    async function add(get, tep) { // tep: nhận từ tệp. Máy giờ có đúng những gì trong tệp thì coi như đã sao lưu
      if (busy) return; busy = true; A('add').disabled = true; say('');
      try { const o = await decode(await get()); if (!alive) return; say(take(o)); if (tep && any(data()) && sig(data()) === sig(o)) mark(o); box.value = ''; await pack(); } catch (e) { if (!e.why) console.warn(e); say(e.why || WHY.bad); } finally { busy = false; A('add').disabled = false; }
    }
    A('add').onclick = () => add(() => box.value);
    A('paste').onclick = async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch {} if (!alive) return; if (t) { box.value = t.slice(0, CAP+1); say('Đã dán. Bấm Thêm vào máy.'); } else { box.focus(); say('Bạn giữ tay vào ô rồi chọn Dán nhé.'); } };
    A('pick').onclick = () => inp.click();
    inp.onchange = () => { const f = inp.files[0]; inp.value = ''; if (f) add(() => f.size > CAP ? fail('big') : f.text(), true); };
    const peers = [...document.body.children].filter(e => !e.inert);
    function close() { alive = false; r.remove(); peers.forEach(e => { e.inert = false; }); isOpen = false; if (back && back.isConnected) back.focus({ preventScroll:true }); done(); }
    A('x').onclick = close;
    r.onkeydown = e => { e.stopPropagation(); if (e.isComposing) return; if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const L = [...r.querySelectorAll('button:not(:disabled):not([hidden]),textarea')], i = L.indexOf(document.activeElement); if (i < 0 || i === (e.shiftKey ? 0 : L.length-1)) { e.preventDefault(); L[e.shiftKey ? L.length-1 : 0].focus(); } } };
    peers.forEach(e => { e.inert = true; }); document.body.append(r); pack().catch(e => { console.error(e); });
  });
}
window.Move = { start, open, now, touched, get due() { return due(); }, encode, decode };
})();
