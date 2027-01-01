/* Bản đang làm dở: giữ trong IndexedDB của máy, để mở lại khi trang bị điện thoại đóng giữa chừng. Không gửi đi đâu.
   Mỗi thẻ đang mở giữ bản của riêng nó. 'm:<id>' là trạng thái chỉnh (nhỏ, ghi lại mỗi lần), 'b:<box>/<khoá>' là ảnh (lớn, chỉ ghi khi chưa có);
   box không đổi khi bản được chuyển sang thẻ khác nên không phải chép lại ảnh. Mỗi lần ghi nằm trọn trong một giao dịch: hỏng giữa chừng thì bản cũ còn nguyên.
   Thẻ nào đang dùng bản nào thì giữ khoá Web Locks của bản đó; máy không có Web Locks thì coi như không ai dùng, app.js tự ghi lại khi thấy mất.
   Mọi lỗi (hết chỗ, máy chặn lưu) để nơi gọi xử lý. */
(function () {
'use strict';
const NAME = 'meitan-draft', ST = 'draft', V = 2, SPARE = 30e6, LOCK = 'meitan-draft-', MAX = 3, UPD = 15e3;
const mk = id => 'm:'+id, bk = (box, k) => `b:${box}/${k}`, metas = () => IDBKeyRange.bound('m:', 'm:\uffff');
/* mở kho một lần rồi giữ: lúc rời trang chỉ còn kịp gửi đi một giao dịch, không kịp mở kho */
let D = null, opening = null;
const db = () => D ? Promise.resolve(D) : opening || (opening = new Promise((ok, no) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST);
  r.onsuccess = () => { const d = D = r.result; d.onversionchange = () => { d.close(); if (D === d) D = null; }; d.onclose = () => { if (D === d) D = null; }; ok(d); }; r.onerror = r.onblocked = () => no(r.error || new Error('idb')); }).finally(() => { opening = null; }));
/* fn nhận kho và hàm trả kết quả; chỉ xong khi giao dịch đã ghi hẳn. now: gửi ghi ngay, không chờ */
const run = (d, mode, fn, now) => new Promise((ok, no) => { let out; const t = d.transaction(ST, mode); t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || new Error('idb')); fn(t.objectStore(ST), v => { out = v; }); if (now && t.commit) t.commit(); });
async function tx(mode, fn) { const d = await db(); try { return await run(d, mode, fn); } catch (e) { if (e.name !== 'InvalidStateError' && e.name !== 'UnknownError') throw e; if (D === d) D = null; try { d.close(); } catch {} return run(await db(), mode, fn); } } // iPhone hay ngắt kho khi trang nằm nền: mở lại một lần

/* ---------- thẻ nào đang dùng bản nào ---------- */
const held = new Map();
const hold = id => new Promise(ok => { if (!navigator.locks || held.has(id)) return ok(); let end; const p = new Promise(r => { end = r; }); held.set(id, end); try { navigator.locks.request(LOCK+id, () => { ok(); return p; }).catch(() => ok()); } catch { ok(); } });
const free = id => { const end = held.get(id); held.delete(id); if (end) end(); };
async function inUse() { try { return new Set((await navigator.locks.query()).held.map(l => l.name).filter(n => n.startsWith(LOCK)).map(n => n.slice(LOCK.length))); } catch { return new Set(held.keys()); } }

/* ---------- ảnh đã chỉnh ----------
   Mở ảnh khác thì bản đang làm không bị xoá mà chuyển sang đây: 'h:<id>' là cả bản (ảnh gốc, các bước chỉnh), 'g:<id>' là phần nhẹ để bày lưới. Ảnh 'b:' nằm yên chỗ cũ nên không phải chép.
   Chỉ mất khi người dùng xoá */
const gk = id => 'g:'+id, hk = id => 'h:'+id, lite = m => ({ id:m.id, at:m.at, name:m.name || '', thumb:m.thumb, bytes:m.bytes || 0 });
const archive = id => { if (!id) return Promise.resolve(false); known.delete(id); return tx('readwrite', (s, out) => { const r = s.get(mk(id)); r.onsuccess = () => { const m = good(r.result); if (!m) return; const { up, ui, ...w } = m; s.put(w, hk(id)); s.put(lite(w), gk(id)); s.delete(mk(id)); out(true); }; }).then(v => { known.delete(id); return !!v; }); };
const gallery = {
  /* cả bản đang dở mà không thẻ nào dùng cũng bày ra */
  async list() { let A, M; await tx('readonly', s => { const a = s.getAll(IDBKeyRange.bound('g:', 'g:\uffff')), b = s.getAll(metas()); a.onsuccess = () => { A = a.result; }; b.onsuccess = () => { M = b.result; }; }); const used = await inUse(); return [...A, ...M.filter(m => good(m) && !used.has(m.id)).map(lite)].sort((a, b) => b.at-a.at); },
  /* cất thẳng một ảnh vừa làm hàng loạt: chỉ giữ tệp gốc và các bước, như một bản đã chỉnh bình thường */
  async add(m, file) {
    if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate().catch(() => null); if (e && e.quota && e.quota-e.usage < file.size+2*SPARE) throw new Error('full'); }
    const w = { ...m, v:V, box:m.id, keys:['file'], bytes:file.size }; return tx('readwrite', s => { s.put(file, bk(m.id, 'file')); s.put(w, hk(m.id)); s.put(lite(w), gk(m.id)); });
  },
  /* đưa về lại thành bản dở để mở; đang là bản dở rồi thì thôi */
  back:id => tx('readwrite', (s, out) => { const r = s.get(hk(id)); r.onsuccess = () => { const m = good(r.result); if (!m) return; s.put(m, mk(id)); s.delete(hk(id)); s.delete(gk(id)); out(true); }; }),
  drop:ids => { for (const id of ids) known.delete(id); return tx('readwrite', s => { for (const id of ids) for (const k of [hk(id), mk(id)]) { const r = s.get(k); r.onsuccess = () => { if (r.result) wipe(s, r.result); s.delete(k); s.delete(gk(id)); }; } }); },
};

const good = m => m && m.v === V && m.id && m.box && typeof m.s === 'string' ? m : null;
/* bản mới nhất không thẻ nào đang dùng; others: còn bản khác đang nằm ở thẻ đang mở. Bản bỏ không quá nhiều thì chuyển bớt sang Ảnh đã chỉnh */
async function list() {
  const all = (await tx('readonly', (s, out) => { const r = s.getAll(metas()); r.onsuccess = () => out(r.result); })).filter(good).sort((a, b) => b.at-a.at), used = await inUse(), now = Date.now(), idle = all.filter(m => !used.has(m.id) && !(m.up <= now && m.up > now-UPD)); // bản của thẻ đang tải lại để cập nhật: để yên cho thẻ đó
  const top = idle.find(m => !m.saved) || idle[0] || null; // bản chưa lưu được mời trước bản đã lưu
  for (const m of idle.filter(q => q !== top).sort((a, b) => !!a.saved-!!b.saved).slice(MAX-1)) archive(m.id).catch(() => {}); return { m:top, others:all.length > idle.length };
}
const has = id => tx('readonly', (s, out) => { const r = s.get(mk(id)); r.onsuccess = () => out(!!good(r.result)); });
/* lấy bản dở về cho thẻ này: đổi sang mã mới trong cùng giao dịch nên hai thẻ bấm cùng lúc thì chỉ một thẻ được. Thiếu ảnh thì xoá luôn vì không mở được nữa */
const take = (id, to) => tx('readwrite', (s, out) => { const r = s.get(mk(id)); r.onsuccess = () => { const m = good(r.result); if (!m) return; const o = {}; let n = m.keys.length;
  for (const k of m.keys) { const q = s.get(bk(m.box, k)); q.onsuccess = () => { if (q.result) o[k] = q.result; if (--n) return; s.delete(mk(id)); if (m.keys.every(k => o[k])) { const w = { ...m, id:to }; delete w.up; s.put(w, mk(to)); known.set(to, { box:m.box, keys:m.keys }); out({ m:w, blobs:o }); } else wipe(s, m); }; } }; });
const wipe = (s, m) => { for (const k of m.keys) s.delete(bk(m.box, k)); };

/* ---------- ghi ---------- */
/* known: ảnh nào của bản nào đã nằm trong kho. parts: [[khoá, Blob]]; ảnh đã ghi thì không ghi lại, ảnh không còn dùng thì xoá */
const known = new Map(); let tight = false;
const size = (parts, have) => parts.reduce((a, [k, b]) => a+(have.includes(k) ? 0 : b.size), 0);
function save(s, m, parts, r) { const box = r ? r.box : m.id, had = r ? r.keys : [], keys = parts.map(p => p[0]); for (const [k, b] of parts) if (!had.includes(k)) s.put(b, bk(box, k)); for (const k of had) if (!keys.includes(k)) s.delete(bk(box, k)); s.put({ ...m, v:V, box, keys, bytes:size(parts, []) }, mk(m.id)); return { box, keys }; }
/* stale: đã có lần ghi mới hơn thì bỏ lần này */
async function write(m, parts, stale) {
  const r0 = known.get(m.id), need = size(parts, r0 ? r0.keys : []);
  if (need && navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate().catch(() => null); tight = !!(e && e.quota && e.quota-e.usage < need+SPARE); if (tight) throw new Error('full'); }
  const k = await tx('readwrite', (s, out) => { const r = s.get(mk(m.id)); r.onsuccess = () => { if (!stale || !stale()) out(save(s, m, parts, good(r.result))); }; }); if (k) known.set(m.id, k); return !!k;
}
/* ghi lúc rời trang: gửi trọn trong một lượt, không đọc trước. null: chưa ghi kiểu này được */
function writeNow(m, parts) {
  const r = known.get(m.id); if (!D || (tight && size(parts, r ? r.keys : []))) return null; let k;
  try { const p = run(D, 'readwrite', s => { k = save(s, m, parts, r); }, true); known.set(m.id, k); return p.catch(e => { known.delete(m.id); throw e; }); } catch { return null; }
}
/* có id thì chỉ xoá đúng bản đó */
const forget = id => { if (id) known.delete(id); else known.clear(); };
const clear = id => { forget(id); return tx('readwrite', s => { if (!id) { s.clear(); return; } const r = s.get(mk(id)); r.onsuccess = () => { if (!r.result) return; wipe(s, r.result); s.delete(mk(id)); }; }).then(() => forget(id)); };

/* ---------- ảnh ghép đang làm dở (js/collage.js) ----------
   Chỉ giữ một bản, tách hẳn khỏi bản ảnh đơn ở trên: 'c:' là cách ghép, 'c:<khoá>' là ảnh. drop chỉ xoá khi đúng là bản mang mã id */
const CG = 'c:', cgAll = () => IDBKeyRange.bound(CG, CG+'\uffff', true), cgOk = m => m && m.v === 1 && m.id && m.s && Array.isArray(m.order) ? m : null; let cgKeys = null; // ảnh của trang này đã nằm trong kho
const cgPut = (s, m, parts, had) => { const keys = parts.map(p => p[0]); for (const [k, b] of parts) if (!had.includes(k)) s.put(b, CG+k); for (const k of had) if (!keys.includes(k)) s.delete(CG+k); s.put({ ...m, v:1 }, CG); return keys; };
const collage = {
  peek:() => tx('readonly', (s, out) => { const r = s.get(CG); r.onsuccess = () => out(cgOk(r.result) || null); }),
  read:() => tx('readonly', (s, out) => { const r = s.get(CG); r.onsuccess = () => { const m = cgOk(r.result), blobs = {}; if (!m) return; out({ m, blobs }); for (const o of m.order) if (o) { const q = s.get(CG+o.k); q.onsuccess = () => { blobs[o.k] = q.result; }; } }; }),
  async write(m, parts, stale) {
    const need = size(parts, cgKeys || []); if (need && navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate().catch(() => null); if (e && e.quota && e.quota-e.usage < need+SPARE) throw new Error('full'); }
    const k = await tx('readwrite', (s, out) => { const r = s.getAllKeys(cgAll()); r.onsuccess = () => { if (!stale()) out(cgPut(s, m, parts, r.result.map(q => q.slice(CG.length)))); }; }); if (k) cgKeys = k; return !!k;
  },
  writeNow(m, parts) { if (!D || !cgKeys) return null; let k; try { const p = run(D, 'readwrite', s => { k = cgPut(s, m, parts, cgKeys); }, true); cgKeys = k; return p.catch(e => { cgKeys = null; throw e; }); } catch { return null; } },
  fresh() { cgKeys = null; }, // thẻ khác có thể đã ghi đè: lần ghi sau phải xem lại kho
  drop:id => { cgKeys = null; return tx('readwrite', s => { const r = s.get(CG); r.onsuccess = () => { if (!r.result || r.result.id !== id) return; s.delete(cgAll()); s.delete(CG); }; }); },
};

/* ---------- ảnh làm hàng loạt đã xong mà chưa lưu (js/batch.js) ----------
   Mỗi lượt làm một mục 'l:<id>' (tên, ảnh nhỏ, ảnh nào đã lưu), từng ảnh JPG nằm riêng ở 'p:<box>/<khoá>' nên ghi hay đọc đều mỗi lần một ảnh.
   Mã lượt bắt đầu bằng 'lo' và dùng chung khoá hold/free với bản dở. Chừa chỗ gấp đôi để bản dở còn chỗ ghi. Để quá 7 ngày thì xoá */
const lk = id => 'l:'+id, pk = (box, k) => `p:${box}/${k}`, LO_AGE = 7*864e5, loOk = m => m && m.v === 1 && m.id && m.box && Array.isArray(m.items) ? m : null;
/* đọc lượt id rồi cho fn sửa trong cùng giao dịch */
const loTx = (id, fn) => tx('readwrite', (s, out) => { const r = s.get(lk(id)); r.onsuccess = () => fn(s, loOk(r.result), out); });
/* bỏ khỏi lượt các ảnh khớp test; hết ảnh thì bỏ luôn lượt */
const loCut = (s, m, test, id = m.id) => { const items = m.items.filter(o => !test(o)); for (const o of m.items) if (test(o)) s.delete(pk(m.box, o.k)); if (id !== m.id || !items.length) s.delete(lk(m.id)); const w = { ...m, id, items }; if (items.length) s.put(w, lk(id)); return items.length ? w : null; };
const batch = {
  /* m: lượt mới nhất không thẻ nào đang dùng, n và ids: mọi lượt như thế, others: còn lượt nằm ở thẻ đang mở */
  async list() {
    const all = (await tx('readonly', (s, out) => { const r = s.getAll(IDBKeyRange.bound('l:', 'l:\uffff')); r.onsuccess = () => out(r.result); })).filter(loOk).map(m => ({ ...m, items:m.items.filter(o => !o.sent) })).sort((a, b) => b.at-a.at), used = await inUse(), idle = all.filter(m => !used.has(m.id));
    const L = idle.filter(m => m.items.length && Date.now()-m.at < LO_AGE); for (const m of idle) if (!L.includes(m)) batch.drop(m.id).catch(() => {}); return { m:L[0] || null, n:L.reduce((a, m) => a+m.items.length, 0), ids:L.map(m => m.id), others:all.length > idle.length };
  },
  /* thêm một ảnh. had: lượt này đã có ảnh trong kho; trả false nếu lượt đó không còn (máy hoặc thẻ khác đã xoá) */
  async add({ had, ...m }, item, blob) {
    if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate().catch(() => null); if (e && e.quota && e.quota-e.usage < blob.size+2*SPARE) throw new Error('full'); }
    return tx('readwrite', (s, out) => { const r = s.get(lk(m.id)); r.onsuccess = () => { const o = loOk(r.result); if (had && !o) return out(false); const box = o ? o.box : m.id; s.put(blob, pk(box, item.k)); s.put({ ...m, v:1, box, items:[...(o ? o.items : []), item] }, lk(m.id)); out(true); }; });
  },
  mark:(id, keys, miss) => loTx(id, (s, m) => { if (m) s.put({ ...m, miss, items:m.items.map(o => keys.includes(o.k) ? { ...o, sent:true } : o) }, lk(id)); }),
  /* lấy lượt về cho thẻ này, đổi mã trong cùng giao dịch: hai thẻ bấm cùng lúc thì chỉ một thẻ được */
  take:(id, to) => loTx(id, (s, m, out) => { if (m) out(loCut(s, m, o => o.sent, to)); }),
  blob:(box, k) => tx('readonly', (s, out) => { const r = s.get(pk(box, k)); r.onsuccess = () => out(r.result); }),
  /* bỏ ảnh đã lưu và các ảnh keys */
  tidy:(id, keys = []) => loTx(id, (s, m) => { if (m) loCut(s, m, o => o.sent || keys.includes(o.k)); }),
  drop:id => loTx(id, (s, m) => { if (m) loCut(s, m, () => true); }),
};
window.Draft = { archive, gallery, list, has, take, write, writeNow, clear, forget, hold, free, collage, batch };
})();
