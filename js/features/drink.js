// お酒：きろくの画面から1杯ずつ足し、ふりかえりで集計する。中身と計算は js/drinks.js。
import { S, save } from '../store.js';
import { DRINK } from '../config.js';
import { photosOf, uri } from '../obsidian.js';
import { thumb } from './photo.js';
import * as k from '../drinks.js';
import * as q from '../liquor.js';
import * as w from '../wines.js';
import { $, el, button, md, choice, field, star } from '../ui.js';
let edit = null, urls = [];
function close() { $('drink')?.close(); }
async function open(d, api, x) {
  let dlg = $('drink'); if (!dlg) { dlg = el('dialog', 'sheet'); dlg.id = 'drink'; dlg.setAttribute('aria-labelledby', 'dkHead'); document.body.append(dlg); dlg.onclose = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; edit = null; }; }
  const me = edit = {}, h = el('h2', '', x ? 'お酒の記録を直す' : `${md(d)}のお酒`), msg = el('p', 'msg'), prev = el('p', 'msg'), sug = el('div', 'choice'), cand = el('div', 'choice cand'), sum = el('p', 'msg about'), src = el('p', 'msg src'); h.id = 'dkHead'; msg.setAttribute('role', 'alert');
  const [nl, name] = field('銘柄', { maxLength: 60, value: x?.name || '', placeholder: 'これだけでも記録できます' }), [yl, price] = field('値段（円）', { type: 'number', inputMode: 'numeric', min: 0, value: x?.price || '' });
  const [pl, place] = field('店の名前', { maxLength: 40, value: x?.place || '' }), [wl, who] = field('誰と（、で区切る）', { maxLength: 80, value: x?.who.join('、') || '' }), [ml, memo] = field('ひとこと', { maxLength: 200, value: x?.memo || '' });
  const type = choice('種類', DRINK.types.map(t => [t, t]), x?.type || ''), score = choice('好み（5がいちばん好き）', [1, 2, 3, 4, 5].map(n => [String(n), String(n), `好み${n}`]), x?.score ? String(x.score) : ''), where = choice('飲んだ所', [['店', '店'], ['家', '家']], x?.where || '');
  // くわしい中身。自分で直した欄は、そのあと銘柄を変えても上書きしない
  const color = choice('色', q.COLORS.map(c => [c, c]), x?.color || '');
  const more = Object.fromEntries(q.PARTS.map(([p, n]) => [p, p === 'color' ? [color, color] : field(n, { maxLength: p === 'aroma' || p === 'food' ? 120 : 80, value: x?.[p] || '' })])), hand = new Set(k.MORE.filter(p => x?.[p])), det = el('details');
  let autoType = '', picked = null; const brief = () => { const t = k.about(Object.fromEntries(k.MORE.map(p => [p, more[p][1].value.trim()]))); sum.replaceChildren(t, ...(more.aroma[1].value ? [el('br'), `香り：${more.aroma[1].value}`] : [])); sum.hidden = !t; };
  const area = el('datalist'); area.id = 'dkArea'; more.area[1].setAttribute('list', 'dkArea'); more.area[0].append(area); const places = () => { const v = more.area[1].value.trim().split(/\s+/).map(k.key).filter(Boolean); area.replaceChildren(...(v.length ? w.areas().filter(a => v.every(t => k.key(a).includes(t))).sort((a, b) => a.length - b.length).slice(0, 12) : []).map(a => { const o = el('option'); o.value = a; return o; })); };
  for (const p of k.MORE) if (p !== 'color') more[p][1].oninput = () => { if (p === 'area') places(); hand.add(p); brought = brought.filter(v => v !== p); brief(); };
  const put = o => { for (const p of k.MORE) if (!hand.has(p)) more[p][1].value = o?.[p] || ''; color.show(); if (o?.type && (!type.value || type.value === autoType)) { type.value = autoType = o.type; type.show(); } else if (!o && autoType && type.value === autoType) { type.value = autoType = ''; type.show(); } brief(); };
  det.append(el('summary', '', '産地・品種などを見る、直す'), ...k.MORE.filter(p => p !== 'color' && p !== 'year').map(p => more[p][0]));
  let wide = 6, only = ''; const ser = el('div', 'choice small'); ser.setAttribute('role', 'group'); ser.setAttribute('aria-label', 'シリーズ');
  const fill = past => {
    if (picked && picked.typed !== name.value) { picked = null; }
    const want = type.value === autoType ? '' : type.value, r = q.lookup(name.value, want), had = past && k.about(past) ? { ...past, year: r.sure?.year || '' } : null, h = q.hints(name.value);
    const s = picked || had || r.sure; if (s && !s.aroma && s.type === 'ワイン') s.aroma = q.aroma(String(s.grape || '').split('、'), s.color, s.area); put(s);
    // ワインは、1本に決まるまで一覧から候補を出し続ける。色を選んであれば、その色だけにする
    const tint = hand.has('color') ? color.value : h.color, maybe = !picked && !had && (want === 'ワイン' || !want && (!r.sure || r.sure.type === 'ワイン') && !r.list.some(c => c.type !== 'ワイン' && k.key(c.name) === k.key(name.value))), wines = maybe ? w.find(name.value, { color: q.COLORS.includes(tint) ? tint : '', grapes: h.grapes, series: only, max: wide + 1 }).filter(b => want === 'ワイン' || b.sim > .86) : [];
    // 生産者が1つに決まったら、シリーズのボタンを並べる
    const one = wines[0]?.sure && wines.every(b => b.maker === wines[0].maker) ? wines[0].maker : '', all = one ? w.series(one, q.COLORS.includes(tint) ? tint : '') : [];
    ser.replaceChildren(...(all.length > 1 ? all.map(n => { const b = button('', n, () => { only = only === n ? '' : n; wide = 6; hint(); }); b.setAttribute('aria-pressed', only === n); return b; }) : [])); ser.hidden = tser.hidden = all.length < 2;
    const l = wines.length ? wines.slice(0, wide).map(b => ({ b, ...q.bottle({ ...b, kana: w.kanaOf(b.maker) }) })) : s ? [] : r.list;
    cand.replaceChildren(...l.map(c => { const b = button('', '', () => { if (c.b) { hand.delete('color'); name.value = c.name + (h.year ? ` ${h.year}` : ''); } else if (!k.key(name.value).includes(k.key(c.name))) name.value = c.name; picked = { ...c, year: h.year || c.year || '', typed: name.value }; hint(); }); b.append(el('span', '', c.b ? c.label : c.name), el('small', '', (c.b ? [c.maker, c.color, c.area, c.grape] : [c.maker, c.area]).filter(Boolean).join('・'))); return b; }), ...(wines.length > wide ? [button('', 'もっと見る', () => { wide += 12; hint(); })] : [])); cand.hidden = !l.length; cand.classList.toggle('wine', !!wines.length);
    const sake = l.some(c => c.type === '日本酒') || !had && s?.type === '日本酒' && s.maker, wine = wines.length || picked?.b; src.replaceChildren(...(sake ? [link, 'を加工して利用しています'] : wine ? [xw, 'のデータを加工。産地や味わいは目安です'] : [])); src.hidden = !sake && !wine;
    tl.hidden = type.value !== 'ワイン'; shop.hidden = !name.value.trim() || type.value !== 'ワイン'; shop.href = `https://www.enoteca.co.jp/item/list?_q=${encodeURIComponent(name.value.replace(/\b(19|20)\d\d\b/, '').trim())}`;
  };
  const tser = el('p', 'cap', 'シリーズ'), tl = el('div'); tl.append(el('p', 'cap', '色'), color); color.addEventListener('click', () => { hand[color.value ? 'add' : 'delete']('color'); brought = brought.filter(v => v !== 'color'); if (picked) brief(); else hint(); });
  const xw = el('a', '', 'X-Wines'); xw.href = 'https://github.com/rogerioxavier/X-Wines'; xw.target = '_blank'; xw.rel = 'noopener';
  const shop = el('a', 'text', 'エノテカで値段と香りを見る'); shop.target = '_blank'; shop.rel = 'noopener';
  const link = el('a', '', 'さけのわデータ'); link.href = 'https://sakenowa.com'; link.target = '_blank'; link.rel = 'noopener';
  const [bl, bring] = field('商品ページのURLか、ページやラベルの文字を貼る', { rows: 2, placeholder: 'https://… または、写した文字' }, 'textarea'), said = el('p', 'msg'); said.setAttribute('role', 'status'); let turn = 0, cost = '', readName = '', brought = [], nameFrom = '';
  const take = async () => {
    const raw = bring.value.trim(), t = ++turn; if (!raw) { said.textContent = 'URLか文字を貼ってください。'; return; } said.textContent = '読み取っています…';
    try { const o = await q.read(raw); if (edit !== me || t !== turn) return; const got = k.MORE.filter(p => o[p]);
      if (!got.length && !o.name) { said.textContent = '産地や品種を見つけられませんでした。'; return; }
      for (const p of brought) if (!o[p]) { more[p][1].value = ''; hand.delete(p); } brought = got;   // 前に読んだ物が残らないようにする
      if (o.name && (!name.value.trim() || name.value === nameFrom)) { name.value = nameFrom = o.name; hint(); } if (o.type) { type.value = o.type; autoType = ''; type.show(); } for (const p of got) { more[p][1].value = o[p]; hand.add(p); } color.show(); readName = name.value; if (o.price && (!price.value || price.value === cost)) price.value = cost = String(o.price); hint(); brief(); said.textContent = `${[o.type && '種類', o.price && '値段', ...q.PARTS.filter(([p]) => o[p]).map(p => p[1].split('（')[0])].filter(Boolean).join('、')}を入れました。違う所は、下の「産地・品種などを見る、直す」で直せます。`;
    } catch (e) { if (edit === me && t === turn) said.textContent = e.message; }
  };
  bring.onpaste = () => setTimeout(take); const readIt = button('text', '読み取る', take), bd = el('details'); bd.append(el('summary', '', 'ページやラベルから読み取る'), shop, bl, readIt, said);
  const hint = () => {
    const o = k.last(name.value, x?.id), l = name.value.trim() || !x ? k.names(name.value) : []; sug.replaceChildren(...l.map(n => button('', n, () => { name.value = n; const p = k.last(n, x?.id); if (p && !type.value) { type.value = p.type; type.show(); } hint(); }))); sug.hidden = !l.length;
    fill(o);
    prev.textContent = o ? `前回 ${md(o.day)}：${[star(o.score), o.memo].filter(Boolean).join('　') || '点とひとことは無し'}` : ''; prev.hidden = !o;
  };
  name.oninput = () => {
    wide = 6; only = '';
    // 読み取ったあとに別の銘柄を入れたら、読み取った中身は捨てる
    const n = k.key(name.value); if (n && brought.length && !n.startsWith(k.key(readName).slice(0, 3))) { for (const p of brought) { more[p][1].value = ''; hand.delete(p); } brought = []; if (price.value === cost) price.value = ''; autoType = type.value; }
    hint();
  }; hint(); for (const job of [q.ready(), w.load()]) job.then(() => { if (edit === me) hint(); }); type.addEventListener('click', () => { autoType = ''; if (type.value !== 'ワイン') { color.value = ''; color.show(); hand.delete('color'); } hint(); });
  const pics = el('div', 'picks'); pics.setAttribute('role', 'group'); pics.setAttribute('aria-label', 'この日の写真から選ぶ'); let photo = x?.photo || '';
  const ok = button('primary', '記録する', () => {
    if (!name.value.trim()) { msg.textContent = '銘柄を入れてください。分からなければ「赤ワイン」などでも大丈夫です。'; name.focus(); return; }
    const o = { name: name.value, type: type.value, score: score.value, price: price.value, where: where.value, place: place.value, who: who.value, memo: memo.value, photo, ...Object.fromEntries(k.MORE.map(p => [p, more[p][1].value])) };
    if (!k.put(d, o, x?.id)) { msg.textContent = '端末の空きが足りず、保存できませんでした。'; return; } close(); show(d, api); api.redrawLog(d);
  });
  const foot = el('div', x ? 'two' : ''); foot.append(button('text', '戻る', close));
  if (x) foot.append(button('text', '消す', () => { if (!confirm(`「${x.name}」の記録を消しますか？${x.file ? ' Obsidianに送ったノートは残ります。' : ''}`)) return; k.drop(x.id); close(); show(d, api); api.redrawLog(d); }));
  const two = el('div', 'pair'); two.append(yl, more.year[0]);
  dlg.replaceChildren(h, nl, sug, el('p', 'cap', '種類'), type, tl, tser, ser, cand, sum, src, prev, bd, det, el('p', 'cap', '好み（5がいちばん好き）'), score, ml, two, el('p', 'cap', '飲んだ所'), where, pl, wl, pics, msg, ok, foot); dlg.showModal(); dlg.scrollTop = 0;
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
  id: 'drink', name: 'お酒の記録', note: 'きろくの画面で1杯ずつ残し、ふりかえりで回数・値段・好みを集計する',
  leave() { close(); box = null; },
  log(d, api) { box = el('div', 'drinks'); box.d = d; show(d, api); return box; },
  review({ days }, api) {
    if (!S.drinks.length) return; const s = k.stats(days), sec = el('section', 'drinks'); sec.append(el('h2', '', 'お酒'));
    if (!s.list.length) sec.append(el('p', 'msg', 'この期間の記録はありません。'));
    else {
      const st = el('div', 'stats'); st.append(...[['飲んだお酒', `${s.times}回`, `${s.days}日`], ['使ったお金', s.price ? k.yen(s.price) : '—', s.price ? '値段を入れた分' : ''], ['好み', s.score ? s.score.toFixed(1) : '—', s.score ? '5点満点の平均' : '']].map(([a, b, c]) => { const e = el('div'); e.append(el('span', '', a), el('b', '', b), el('small', '', c)); return e; })); sec.append(st);
      sec.append(...rows('種類', s.types.map(t => [t.name, `${t.times}回${t.score ? `　平均 ${t.score.toFixed(1)}` : ''}`])));
      if (s.best.length) sec.append(...rows('おいしかった', s.best.map(b => [b.name, b.score.toFixed(1)])));
      if (s.colors.length) sec.append(...rows('ワインの色', s.colors.map(([a, n]) => [a, `${n}回`])));
      if (s.areas.length) sec.append(...rows('産地', s.areas.map(([a, n]) => [a, `${n}回`]))); if (s.grapes.length) sec.append(...rows('品種・原料', s.grapes.map(([a, n]) => [a, `${n}回`])));
      if (s.places.length) sec.append(...rows('飲んだ所', s.places.map(([a, n]) => [a, `${n}回`]))); if (s.who.length) sec.append(...rows('一緒に飲んだ人', s.who.map(([a, n]) => [a, `${n}回`])));
    }
    const all = k.brands(), det = el('details'), inp = el('input'), ul = el('ul', 'past'); inp.type = 'search'; inp.placeholder = '銘柄・種類・産地・品種で探す'; inp.setAttribute('aria-label', '飲んだお酒を探す');
    const list = () => { const w = k.key(inp.value), l = all.filter(b => k.key(b.name + b.type + b.about).includes(w)); ul.replaceChildren(...l.slice(0, 50).map(b => { const li = el('li'), t = button('', '', () => api.openDay(b.day)); t.append(el('span', '', b.name), el('small', '', [star(b.score), b.type, b.about, `${b.times}回`, `${b.day.slice(0, 4)}年${md(b.day)}`, b.memo].filter(Boolean).join('　'))); li.append(t); return li; })); if (!l.length) ul.append(el('li', 'msg', '見つかりませんでした。')); };
    inp.oninput = list; list(); det.append(el('summary', '', `これまでのお酒（${all.length}銘柄）`), inp, ul); sec.append(det); return sec;
  },
};
