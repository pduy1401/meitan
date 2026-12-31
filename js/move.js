/* Chuyển bộ lọc yêu thích và công thức sang máy khác bằng mã chữ hoặc tệp .json. Không kèm ảnh, app không tự gửi đi đâu.
   Move.open({ data, take, canShare, deliver, touch }): data() trả { fav, recs } của máy này; take(o) gộp vào máy rồi trả câu báo kết quả.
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

let isOpen = false;
function open({ data, take, canShare, deliver, touch }) {
  if (isOpen) return Promise.resolve(); isOpen = true;
  return new Promise(done => {
    let alive = true, busy = false, msg = '', file = null;
    const back = document.activeElement, r = document.createElement('div'); r.className = 'bt mv'; for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'mvTitle']]) r.setAttribute(k, v);
    r.innerHTML = `<div class="bt-top"><button type="button" class="ico" data-a="x" aria-label="Đóng" title="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2 id="mvTitle">Chuyển sang máy khác</h2></div>
      <div class="mv-in"><p class="bt-say">Chuyển bộ lọc yêu thích và công thức của bạn. Không kèm ảnh nào, app không tự gửi gì lên mạng.</p>
        <section><h3>Gửi từ máy này</h3><p class="bt-say" data-a="has"></p><div class="bt-foot"><button type="button" class="primary" data-a="share">Chia sẻ mã</button><button type="button" data-a="copy">Sao chép mã</button><button type="button" data-a="save">Lưu thành tệp</button></div></section>
        <section><h3>Nhận về máy này</h3><p class="bt-say">Dán cả đoạn tin có mã, hoặc chọn tệp. Những gì đang có vẫn giữ nguyên.</p>
          <textarea rows="3" aria-label="Mã từ máy kia" placeholder="Dán mã vào đây" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>
          <div class="bt-foot"><button type="button" data-a="paste">Dán mã</button><button type="button" data-a="pick">Chọn tệp</button><button type="button" class="primary" data-a="add">Thêm vào máy</button></div></section>
        <p class="mv-out" role="status"></p></div><input type="file" accept=".json,.txt,application/json,text/plain" hidden>`;
    const $ = s => r.querySelector(s), A = n => $(`[data-a=${n}]`), box = $('textarea'), inp = $('input'), out = $('.mv-out');
    const say = t => { if (!alive) return; out.textContent = t; if (t) out.scrollIntoView({ block:'nearest' }); };
    /* gói sẵn ngay khi mở: iPhone chỉ cho chia sẻ và sao chép liền sau cú chạm */
    async function pack() {
      const o = data(), f = o.fav.length, n = o.recs.length, any = f+n > 0; for (const k of ['share', 'copy', 'save']) A(k).disabled = true; A('share').hidden = !(touch && navigator.share);
      A('copy').classList.toggle('primary', A('share').hidden); A('has').textContent = any ? `Máy này có ${[f && f+' bộ lọc yêu thích', n && n+' công thức'].filter(Boolean).join(' và ')}.` : 'Máy này chưa có bộ lọc yêu thích hay công thức nào để gửi.'; if (!any) return;
      const code = await encode(o); if (!alive) return; msg = 'Mã Meitan của bạn. Trên máy kia, mở một ảnh trong Meitan, vào Bộ lọc, Công thức của tôi, Chuyển sang máy khác, rồi dán cả đoạn này:\n\n'+code;
      file = new File([json(o)], 'meitan-cong-thuc.json', { type:'application/json' }); if (code.length > 1500) A('has').textContent += ' Mã hơi dài, nếu tin nhắn bị cắt thì hãy gửi bằng tệp.'; for (const k of ['share', 'copy', 'save']) A(k).disabled = false;
    }
    async function copy() {
      try { await navigator.clipboard.writeText(msg); return say('Đã sao chép mã. Dán vào tin nhắn hoặc ghi chú để gửi sang máy kia.'); } catch {}
      if (!alive) return; const was = box.value; box.value = msg; box.focus({ preventScroll:true }); box.setSelectionRange(0, msg.length); let ok = false; try { ok = document.execCommand('copy'); } catch {}
      if (ok) { box.value = was; A('copy').focus({ preventScroll:true }); say('Đã sao chép mã. Dán vào tin nhắn hoặc ghi chú để gửi sang máy kia.'); } else say('Máy không cho sao chép tự động. Mã đang nằm trong ô, bạn giữ tay vào ô rồi chọn Sao chép.');
    }
    A('copy').onclick = copy;
    let sending = false; A('share').onclick = async () => { if (sending) return; sending = true; try { await navigator.share({ text:msg }); say('Đã chuyển mã sang mục bạn chọn.'); } catch (e) { if (e.name !== 'AbortError' && e.name !== 'InvalidStateError') copy(); } finally { sending = false; } };
    A('save').onclick = async () => {
      const a = canShare(file) ? await deliver(file) : 'no'; if (a === 'abort') return; if (a === 'shared') return say('Đã chuyển tệp sang mục bạn chọn.');
      const l = document.createElement('a'), u = URL.createObjectURL(file); l.href = u; l.download = file.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); say('Đã lưu tệp meitan-cong-thuc.json vào thư mục tải về.');
    };
    async function add(get) {
      if (busy) return; busy = true; A('add').disabled = true; say('');
      try { const o = await decode(await get()); if (!alive) return; say(take(o)); box.value = ''; await pack(); } catch (e) { if (!e.why) console.warn(e); say(e.why || WHY.bad); } finally { busy = false; A('add').disabled = false; }
    }
    A('add').onclick = () => add(() => box.value);
    A('paste').onclick = async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch {} if (!alive) return; if (t) { box.value = t.slice(0, CAP+1); say('Đã dán. Bấm Thêm vào máy.'); } else { box.focus(); say('Bạn giữ tay vào ô rồi chọn Dán nhé.'); } };
    A('pick').onclick = () => inp.click();
    inp.onchange = () => { const f = inp.files[0]; inp.value = ''; if (f) add(() => f.size > CAP ? fail('big') : f.text()); };
    const peers = [...document.body.children].filter(e => !e.inert);
    function close() { alive = false; r.remove(); peers.forEach(e => { e.inert = false; }); isOpen = false; if (back && back.isConnected) back.focus({ preventScroll:true }); done(); }
    A('x').onclick = close;
    r.onkeydown = e => { e.stopPropagation(); if (e.isComposing) return; if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const L = [...r.querySelectorAll('button:not(:disabled):not([hidden]),textarea')], i = L.indexOf(document.activeElement); if (i < 0 || i === (e.shiftKey ? 0 : L.length-1)) { e.preventDefault(); L[e.shiftKey ? L.length-1 : 0].focus(); } } };
    peers.forEach(e => { e.inert = true; }); document.body.append(r); pack().catch(e => { console.error(e); });
  });
}
window.Move = { open, encode, decode };
})();
