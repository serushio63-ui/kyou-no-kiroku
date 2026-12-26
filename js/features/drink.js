// お酒：きろくの画面から1杯ずつ足し、ふりかえりで集計する。中身と計算は js/drinks.js。
import { S, save } from '../store.js';
import { DRINK } from '../config.js';
import { photosOf, uri } from '../obsidian.js';
import { thumb } from './photo.js';
import * as k from '../drinks.js';
import * as q from '../liquor.js';
import { $, el, button, md, choice, field, star } from '../ui.js';
let edit = null, urls = [];
function close() { $('drink')?.close(); }
async function open(d, api, x) {
  let dlg = $('drink'); if (!dlg) { dlg = el('dialog', 'sheet'); dlg.id = 'drink'; dlg.setAttribute('aria-labelledby', 'dkHead'); document.body.append(dlg); dlg.onclose = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; edit = null; }; }
  const me = edit = {}, h = el('h2', '', x ? 'お酒の記録を直す' : `${md(d)}のお酒`), msg = el('p', 'msg'), prev = el('p', 'msg'), sug = el('div', 'choice'), cand = el('div', 'choice cand'), sum = el('p', 'msg about'), src = el('p', 'msg src'); h.id = 'dkHead'; msg.setAttribute('role', 'alert');
  const [nl, name] = field('銘柄', { maxLength: 60, value: x?.name || '', placeholder: 'これだけでも記録できます' }), [cl, cups] = field('杯数', { type: 'number', inputMode: 'numeric', min: 1, max: 99, value: x?.cups || 1 }), [yl, price] = field('合計の値段（円）', { type: 'number', inputMode: 'numeric', min: 0, value: x?.price || '' });
  const [pl, place] = field('店の名前', { maxLength: 40, value: x?.place || '' }), [wl, who] = field('誰と（、で区切る）', { maxLength: 80, value: x?.who.join('、') || '' }), [ml, memo] = field('ひとこと', { maxLength: 200, value: x?.memo || '' });
  const type = choice('種類', DRINK.types.map(t => [t, t]), x?.type || ''), score = choice('好み（5がいちばん好き）', [1, 2, 3, 4, 5].map(n => [String(n), String(n), `好み${n}`]), x?.score ? String(x.score) : ''), where = choice('飲んだ所', [['店', '店'], ['家', '家']], x?.where || '');
  // くわしい中身。自分で直した欄は、そのあと銘柄を変えても上書きしない
  const more = Object.fromEntries(q.PARTS.map(([p, n]) => [p, field(n, { maxLength: 60, value: x?.[p] || '' })])), hand = new Set(k.MORE.filter(p => x?.[p])), det = el('details');
  let autoType = '', picked = null; const brief = () => { const t = k.about(Object.fromEntries(k.MORE.map(p => [p, more[p][1].value.trim()]))); sum.textContent = t; sum.hidden = !t; };
  for (const p of k.MORE) more[p][1].oninput = () => { hand.add(p); brought = brought.filter(v => v !== p); brief(); };
  const put = o => { for (const p of k.MORE) if (!hand.has(p)) more[p][1].value = o?.[p] || ''; if (o?.type && (!type.value || type.value === autoType)) { type.value = autoType = o.type; type.show(); } else if (!o && autoType && type.value === autoType) { type.value = autoType = ''; type.show(); } brief(); };
  det.append(el('summary', '', '産地・品種などを見る、直す'), ...k.MORE.map(p => more[p][0]));
  const fill = past => {
    const want = type.value === autoType ? '' : type.value, r = q.lookup(name.value, want), had = past && k.about(past) ? { ...past, year: r.sure?.year || '' } : null, s = picked && k.key(name.value).includes(k.key(picked.name)) ? { ...picked, ...(q.lookup(name.value, picked.type).sure?.maker === picked.maker ? q.lookup(name.value, picked.type).sure : {}) } : had || r.sure;
    if (!s || !picked) picked = null; put(s); const l = s ? [] : r.list;
    cand.replaceChildren(...l.map(c => { const b = button('', '', () => { picked = c; if (!k.key(name.value).includes(k.key(c.name))) name.value = c.name; hint(); }); b.append(el('span', '', c.name), el('small', '', [c.maker, c.area].filter(Boolean).join('・'))); return b; })); cand.hidden = !l.length;
    const sake = l.some(c => c.type === '日本酒') || !had && s?.type === '日本酒' && s.maker; src.hidden = !sake;
  };
  const link = el('a', '', 'さけのわデータ'); link.href = 'https://sakenowa.com'; link.target = '_blank'; link.rel = 'noopener'; src.append(link, 'を加工して利用しています');
  const [bl, bring] = field('商品ページのURLか、ラベルの文字を貼る', { rows: 2, placeholder: 'https://… または「品種：シャルドネ」など' }, 'textarea'), said = el('p', 'msg'); said.setAttribute('role', 'status'); let turn = 0, brought = [], nameFrom = '';
  const take = async () => {
    const raw = bring.value.trim(), t = ++turn; if (!raw) { said.textContent = 'URLか文字を貼ってください。'; return; } said.textContent = '読み取っています…';
    try { const o = await q.read(raw); if (edit !== me || t !== turn) return; const got = k.MORE.filter(p => o[p]);
      if (!got.length && !o.name) { said.textContent = '産地や品種を見つけられませんでした。'; return; }
      for (const p of brought) if (!o[p]) { more[p][1].value = ''; hand.delete(p); } brought = got;   // 前に読んだ物が残らないようにする
      if (o.name && (!name.value.trim() || name.value === nameFrom)) { name.value = nameFrom = o.name; hint(); } if (o.type) { type.value = o.type; autoType = ''; type.show(); } for (const p of got) { more[p][1].value = o[p]; hand.add(p); } brief(); said.textContent = `${[o.type && '種類', ...q.PARTS.filter(([p]) => o[p]).map(p => p[1].split('（')[0])].filter(Boolean).join('、')}を入れました。違う所は、下の「産地・品種などを見る、直す」で直せます。`;
    } catch (e) { if (edit === me && t === turn) said.textContent = e.message; }
  };
  bring.onpaste = () => setTimeout(take); const readIt = button('text', '読み取る', take), bd = el('details'); bd.append(el('summary', '', 'ページやラベルから読み取る'), bl, readIt, said);
  const hint = () => {
    const o = k.last(name.value, x?.id), l = name.value.trim() || !x ? k.names(name.value) : []; sug.replaceChildren(...l.map(n => button('', n, () => { name.value = n; const p = k.last(n, x?.id); if (p && !type.value) { type.value = p.type; type.show(); } hint(); }))); sug.hidden = !l.length;
    fill(o);
    prev.textContent = o ? `前回 ${md(o.day)}：${[star(o.score), o.memo].filter(Boolean).join('　') || '点とひとことは無し'}` : ''; prev.hidden = !o;
  };
  name.oninput = hint; hint(); q.ready().then(() => { if (edit === me) hint(); }); type.addEventListener('click', () => { autoType = ''; hint(); });
  const pics = el('div', 'picks'); pics.setAttribute('role', 'group'); pics.setAttribute('aria-label', 'この日の写真から選ぶ'); let photo = x?.photo || '';
  const ok = button('primary', '記録する', () => {
    if (!name.value.trim()) { msg.textContent = '銘柄を入れてください。分からなければ「赤ワイン」などでも大丈夫です。'; name.focus(); return; }
    const o = { name: name.value, type: type.value, score: score.value, cups: cups.value, price: price.value, where: where.value, place: place.value, who: who.value, memo: memo.value, photo, ...Object.fromEntries(k.MORE.map(p => [p, more[p][1].value])) };
    if (!k.put(d, o, x?.id)) { msg.textContent = '端末の空きが足りず、保存できませんでした。'; return; } close(); show(d, api); api.redrawLog(d);
  });
  const foot = el('div', x ? 'two' : ''); foot.append(button('text', '戻る', close));
  if (x) foot.append(button('text', '消す', () => { if (!confirm(`「${x.name}」の記録を消しますか？${x.file ? ' Obsidianに送ったノートは残ります。' : ''}`)) return; k.drop(x.id); close(); show(d, api); api.redrawLog(d); }));
  const two = el('div', 'pair'); two.append(cl, yl);
  dlg.replaceChildren(h, nl, sug, cand, sum, src, prev, bd, det, el('p', 'cap', '種類'), type, el('p', 'cap', '好み（5がいちばん好き）'), score, ml, two, el('p', 'cap', '飲んだ所'), where, pl, wl, pics, msg, ok, foot); dlg.showModal(); dlg.scrollTop = 0;
  for (const p of photosOf(d)) {
    const f = await thumb(p.name); if (edit !== me) return; if (!f) continue; const im = el('img'); im.alt = ''; im.src = URL.createObjectURL(new Blob([f.data], { type: 'image/jpeg' })); urls.push(im.src);
    const b = button('', '', () => { photo = photo === p.name ? '' : p.name; for (const c of pics.querySelectorAll('button')) c.setAttribute('aria-pressed', c.dataset.v === photo); }); b.dataset.v = p.name; b.setAttribute('aria-pressed', photo === p.name); b.setAttribute('aria-label', `${pics.children.length + 1}枚目の写真を付ける`); b.append(im); pics.append(b);
  }
}
let box = null;
function show(d, api) {
  if (box?.d !== d) return; const l = k.on(d), ul = el('ul', 'past');
  ul.append(...l.map(x => {
    const li = el('li', 'drunk'), b = button('', '', () => open(d, api, x)), a = el('a', 'text', x.file ? '送り直す' : 'ノートにする'); b.append(el('span', '', x.name), el('small', '', [k.line(x), k.about(x), x.memo].filter(Boolean).join('　'))); b.setAttribute('aria-label', `${x.name} を直す`);
    a.href = uri(k.path(x), k.note(x)); a.setAttribute('aria-label', `${x.name} を1つのノートとしてObsidianに送る`); a.onclick = () => { x.file = k.path(x); save(); a.textContent = '送り直す'; }; li.append(b, a); return li;
  }));
  box.replaceChildren(...(l.length ? [el('p', 'cap', 'お酒'), ul] : []), button('text', '＋ お酒を足す', () => open(d, api)));
}
const rows = (title, list) => { const ul = el('ul', 'rows'); ul.append(...list.map(([a, b]) => { const li = el('li'); li.append(el('span', '', a), el('b', '', b)); return li; })); return [el('h3', '', title), ul]; };
export default {
  id: 'drink', name: 'お酒の記録', note: 'きろくの画面で1杯ずつ残し、ふりかえりで杯数・値段・好みを集計する',
  leave() { close(); box = null; },
  log(d, api) { box = el('div', 'drinks'); box.d = d; show(d, api); return box; },
  review({ days }, api) {
    if (!S.drinks.length) return; const s = k.stats(days), sec = el('section', 'drinks'); sec.append(el('h2', '', 'お酒'));
    if (!s.list.length) sec.append(el('p', 'msg', 'この期間の記録はありません。'));
    else {
      const st = el('div', 'stats'); st.append(...[['飲んだ量', `${s.cups}杯`, `${s.days}日`], ['使ったお金', s.price ? k.yen(s.price) : '—', s.price ? '値段を入れた分' : ''], ['好み', s.score ? s.score.toFixed(1) : '—', s.score ? '5点満点の平均' : '']].map(([a, b, c]) => { const e = el('div'); e.append(el('span', '', a), el('b', '', b), el('small', '', c)); return e; })); sec.append(st);
      sec.append(...rows('種類', s.types.map(t => [t.name, `${t.cups}杯${t.score ? `　平均 ${t.score.toFixed(1)}` : ''}`])));
      if (s.best.length) sec.append(...rows('おいしかった', s.best.map(b => [b.name, b.score.toFixed(1)])));
      if (s.areas.length) sec.append(...rows('産地', s.areas.map(([a, n]) => [a, `${n}回`]))); if (s.grapes.length) sec.append(...rows('品種・原料', s.grapes.map(([a, n]) => [a, `${n}回`])));
      if (s.places.length) sec.append(...rows('飲んだ所', s.places.map(([a, n]) => [a, `${n}回`]))); if (s.who.length) sec.append(...rows('一緒に飲んだ人', s.who.map(([a, n]) => [a, `${n}回`])));
    }
    const all = k.brands(), det = el('details'), inp = el('input'), ul = el('ul', 'past'); inp.type = 'search'; inp.placeholder = '銘柄・種類・産地・品種で探す'; inp.setAttribute('aria-label', '飲んだお酒を探す');
    const list = () => { const w = k.key(inp.value), l = all.filter(b => k.key(b.name + b.type + b.about).includes(w)); ul.replaceChildren(...l.slice(0, 50).map(b => { const li = el('li'), t = button('', '', () => api.openDay(b.day)); t.append(el('span', '', b.name), el('small', '', [star(b.score), b.type, b.about, `${b.cups}杯`, `${b.day.slice(0, 4)}年${md(b.day)}`, b.memo].filter(Boolean).join('　'))); li.append(t); return li; })); if (!l.length) ul.append(el('li', 'msg', '見つかりませんでした。')); };
    inp.oninput = list; list(); det.append(el('summary', '', `これまでのお酒（${all.length}銘柄）`), inp, ul); sec.append(det); return sec;
  },
};
