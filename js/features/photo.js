// 写真：選ぶと端末の中で小さくし（撮影場所などの情報も落ちる）、共有の「ファイルに保存」でObsidianの保管庫へ入れる。
// ノートには ![[名前]] のリンクだけを書く（js/obsidian.js）。大きさと置き場所は config.js の PHOTO。
// 記録（days[日付].photos）に入れるのは名前と保存ずみかだけ。小さくした写真は別の場所に置き、日がたったら消す。
import { S, day, save } from '../store.js';
import { PHOTO } from '../config.js';
import { photosOf } from '../obsidian.js';
import { el, button } from '../ui.js';
const db = () => new Promise((ok, ng) => { const r = indexedDB.open('kiroku-photo', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ng) => { const t = d.transaction('f', mode), r = f(t.objectStore('f')); t.oncomplete = () => { d.close(); ok(r?.result); }; t.onerror = t.onabort = () => { d.close(); ng(t.error); }; }); };
export const thumb = n => get(n);   // 小さくした写真 { data }。日がたって消えていれば null
const get = n => tx('readonly', s => s.get(n)).catch(() => null), drop = n => tx('readwrite', s => s.delete(n)).catch(() => {});
const prune = () => tx('readwrite', s => { const r = s.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; if (Date.now() - c.value.at > PHOTO.keep * 864e5) c.delete(); c.continue(); }; }).catch(() => {});

export async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image(), c = document.createElement('canvas');
  try {
    img.src = url; await img.decode();
    const k = Math.min(1, PHOTO.side / Math.max(img.naturalWidth, img.naturalHeight)); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', PHOTO.quality)); if (!b) throw Error('写真を小さくできませんでした'); return await b.arrayBuffer();
  } finally { URL.revokeObjectURL(url); c.width = c.height = 0; }
}
const size = n => n >= 1e6 ? `${(n / 1e6).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1e3))}KB`;

let live = null;
const close = () => { live?.urls.forEach(u => URL.revokeObjectURL(u)); live = null; };
export default {
  id: 'photo', name: '日記の写真', note: '写真を小さくして保管庫に保存し、日記からリンクする',
  leave: close,
  log(d, api) {
    close(); prune();
    const box = el('div', 'photos'), list = el('ul'), msg = el('p', 'msg'), pick = el('label', 'ghost file', '写真を選ぶ'), inp = el('input'), out = button('ghost', ''), row = el('div', 'two'), me = live = { urls: [] };
    inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; pick.append(inp); msg.setAttribute('role', 'status'); row.append(pick, out); box.append(row, msg, list);
    let files = [];
    const set = a => { day(d).photos = a; const ok = save(); api.redrawLog(d); return ok; };
    const draw = async () => {
      const all = photosOf(d), got = await Promise.all(all.map(p => get(p.name))); if (live !== me) return;
      me.urls.forEach(u => URL.revokeObjectURL(u)); me.urls = []; files = [];
      list.replaceChildren(...all.map((p, i) => {
        const li = el('li'), f = got[i]; if (f) { const o = new File([f.data], p.name, { type: 'image/jpeg' }), im = el('img'); im.alt = ''; im.src = URL.createObjectURL(o); me.urls.push(im.src); li.append(im); if (!p.saved) files.push(o); }
        const x = button('del', '×', () => { if (!confirm(p.saved ? '日記からこの写真を外しますか？ 保管庫に保存した写真は消えません。' : 'この写真を外しますか？')) return; drop(p.name); set(photosOf(d).filter(q => q.name !== p.name)); draw(); });
        x.setAttribute('aria-label', `${i + 1}枚目の写真を外す`); li.append(el('small', '', p.saved ? '保存ずみ' : f ? size(f.data.byteLength) : '選び直してください'), x); return li;
      }));
      out.hidden = !files.length; out.textContent = `${files.length}枚を保存する`; row.classList.toggle('one', !files.length);
    };
    inp.onchange = async () => {
      const src = [...inp.files]; inp.value = ''; const room = PHOTO.max - photosOf(d).length, now = new Date(), t = [now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, '0')).join(''); let bad = 0; const add = [];
      msg.textContent = '小さくしています…';
      for (const [i, f] of src.slice(0, Math.max(0, room)).entries()) {   // 大きな写真を同時に開くと落ちるので、1枚ずつ
        try { const name = `kiroku-${d.replace(/-/g, '')}-${t}-${i + 1}.jpg`, data = await shrink(f); await tx('readwrite', s => s.put({ data, at: Date.now() }, name)); add.push({ name }); } catch { bad++; }
      }
      const ok = !add.length || set([...photosOf(d), ...add]);
      msg.textContent = [add.length && `「保存する」→「ファイルに保存」で、${PHOTO.place} に入れてください。`, bad && `${bad}枚は読み込めませんでした。`, src.length > room && `1日${PHOTO.max}枚までです。`, !ok && '端末の空きが足りず、記録できませんでした。'].filter(Boolean).join('');
      if (live === me) draw();
    };
    out.onclick = async () => {
      const go = files, names = go.map(f => f.name);
      try {
        if (navigator.canShare?.({ files: go })) await navigator.share({ files: go });
        else for (const f of go) { const a = el('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
        set(photosOf(d).map(p => names.includes(p.name) ? { ...p, saved: true } : p)); msg.textContent = '写真を日記に入れました。続けて「Obsidianに送る」を押してください。';
      } catch (e) { msg.textContent = e.name === 'AbortError' ? '保存をやめました。写真は残っています。' : '保存できませんでした。もう一度押してください。'; }
      if (live === me) draw();
    };
    out.hidden = true; row.classList.add('one'); draw(); return box;
  },
};
