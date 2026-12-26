// 読書ノート：読書を記録する時の「読み終えた」と、ふりかえりの本棚。中身と計算は js/books.js。
import { S, hm, save, today } from '../store.js';
import { BOOK } from '../config.js';
import * as k from '../books.js';
import { key } from '../drinks.js';
import { $, el, button, md, choice, field, star } from '../ui.js';
let want = null;
function open(b, api, s) {
  let dlg = $('book'); if (!dlg) { dlg = el('dialog', 'sheet'); dlg.id = 'book'; dlg.setAttribute('aria-labelledby', 'bkHead'); document.body.append(dlg); }
  const h = el('h2', '', s ? '読み終えた本' : '本'), msg = el('p', 'msg'), v = b || { title: '', keys: [], notes: [], min: 0, days: [] }; h.id = 'bkHead'; msg.setAttribute('role', 'alert');
  const [tl, title] = field('書名', { maxLength: 80, value: v.title }), [al, author] = field('著者', { maxLength: 80, value: v.author || '' }), [el2, end] = field('読み終えた日', { type: 'date', value: v.end || s?.day || today(), max: today() });
  const [ql, quote] = field('いちばん残った一文', { value: v.quote || '', maxLength: 2000 }, 'textarea'), [ml, memo] = field('感想', { value: v.memo || '', maxLength: 8000 }, 'textarea');
  const status = choice('状態', BOOK.status.map(x => [x, x]), s ? '読了' : v.status || '読書中', true), score = choice('好み（5がいちばん好き）', [1, 2, 3, 4, 5].map(n => [String(n), String(n), `好み${n}`]), v.score ? String(v.score) : '');
  const dates = () => { el2.hidden = status.value === '読書中'; el2.firstChild.textContent = status.value === '中断' ? 'やめた日' : '読み終えた日'; }; status.changed = dates; dates();
  const more = el('details'), joinL = el('label', 'block', '同じ本の、別の書き方の題名をまとめる'), join = el('select'), hasL = el('label', 'check'), has = el('input'); has.type = 'checkbox'; has.checked = !!v.has;
  join.append(new Option('まとめない', ''), ...k.shelf().filter(x => !x.keys.some(n => v.keys.includes(n))).map(x => new Option(x.title, x.title))); joinL.append(join); hasL.append(has, el('span', '', 'Obsidianに、この書名のノートがもうある（末尾に書き足す）')); hasL.hidden = !!v.sent; more.append(el('summary', '', '題名をまとめる・ノートの送り方'), joinL, hasL);
  const ok = button('primary', '保存する', () => {
    if (!title.value.trim()) { msg.textContent = '書名を入れてください。'; title.focus(); return; }
    const same = k.find(title.value), base = same && !v.keys.length ? same : v, clash = same && v.keys.length && !same.keys.some(n => v.keys.includes(n)) ? same.title : '';
    if (join.value && !confirm(`「${join.value}」の記録を、この本にまとめますか？ 元には戻せません。`)) return;
    if (clash && !join.value && !confirm(`「${clash}」はもう本棚にあります。1冊にまとめますか？ 元には戻せません。`)) return;
    if (s && !s.title) { const o = S.sessions.find(x => x.id === s.id); if (o) { o.title = title.value.trim(); save(); } }
    const r = k.put(base, { title: title.value, author: author.value, status: status.value, end: end.value, score: score.value, quote: quote.value, memo: memo.value, has: has.checked }, join.value || clash);
    if (!r) { msg.textContent = '端末の空きが足りず、保存できませんでした。'; return; } api.redraw(); done(dlg, r, api);
  });
  dlg.replaceChildren(h, ...(v.min ? [el('p', 'msg', `${hm(v.min)}・${v.days.length}日${v.first ? `（${md(v.first)}から）` : ''}`)] : []), tl, al, el('p', 'cap', '状態'), status, el2, el('p', 'cap', '好み（5がいちばん好き）'), score, ql, ml, more, msg, ok, button('text', '戻る', () => dlg.close())); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
// 保存した後：ノートを送るか聞く
function done(dlg, b, api) {
  const h = el('h2', '', `「${b.title}」を保存しました`), l = k.send(b, today()), note = el('p', 'msg', l.url ? l.first ? `${k.path(b)} に作ります。同じ名前のノートがあれば、上書きせず「${b.title} 1」のような別のノートになります。` : `${k.path(b)} の末尾に、新しい分だけを書き足します。` : 'ノートに足す新しい内容はありません。'); h.id = 'bkHead';
  const a = el('a', 'primary', l.first ? 'Obsidianにノートを作る' : 'Obsidianのノートに足す'); if (l.url) a.href = l.url; a.hidden = !l.url; a.onclick = () => { k.sent(b); setTimeout(() => dlg.close(), 600); };
  dlg.replaceChildren(h, note, a, button('text', 'とじる', () => dlg.close())); (l.url ? a : dlg.querySelector('button')).focus();
}
export default {
  id: 'book', name: '読書ノート', note: '読み終えた本の感想を残し、1冊1ノートでObsidianへ送る。ふりかえりに本棚を出す',
  leave() { $('book')?.close(); },
  finish(o) { want = null; if (o.kind !== 'read') return; const l = el('label', 'check'), i = el('input'); i.type = 'checkbox'; want = i; l.append(i, el('span', '', '読み終えた（感想を書く）')); return l; },
  saved(s, api) { const yes = want?.checked; want = null; if (yes && s.kind === 'read') open(s.title ? k.find(s.title) : null, api, s); },
  review({ days }, api) {
    const s = k.stats(days); if (!s.all.length) return; const sec = el('section', 'books'), st = el('div', 'stats'), at = { ...api, redraw: () => { api.redraw(); sec.isConnected && sec.replaceWith(this.review({ days }, api)); } };
    st.append(...[['読んだ本', `${s.read.length}冊`, ''], ['読み終えた', `${s.done.length}冊`, ''], ['時間', hm(s.min), '']].map(([a, b, c]) => { const e = el('div'); e.append(el('span', '', a), el('b', '', b), el('small', '', c)); return e; })); sec.append(el('h2', '', '本'), st);
    const det = el('details'), inp = el('input'), ul = el('ul', 'past'); inp.type = 'search'; inp.placeholder = '書名・著者で探す'; inp.setAttribute('aria-label', '本を探す');
    const list = () => { const w = key(inp.value), l = s.all.filter(b => key(b.title + b.author).includes(w)); ul.replaceChildren(...l.slice(0, 50).map(b => { const li = el('li'), t = button('', '', () => open(b, at)); t.append(el('span', '', b.title), el('small', '', [b.status, star(b.score), b.author, b.min && hm(b.min), b.end && md(b.end)].filter(Boolean).join('　'))); li.append(t); return li; })); if (!l.length) ul.append(el('li', 'msg', '見つかりませんでした。')); };
    inp.oninput = list; list(); det.append(el('summary', '', `本棚（${s.all.length}冊）`), inp, ul); sec.append(det); return sec;
  },
};
