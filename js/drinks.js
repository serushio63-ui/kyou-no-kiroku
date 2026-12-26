// お酒の記録：形、候補、集計、Obsidianに書く中身。画面は js/features/drink.js、種類と保存先は config.js の DRINK。
// S.drinks = [{ id, day, name, type, score(0〜5、0=なし), price(円), where('店'/'家'/''), place, who[], memo, photo, at, file,
//   series(シリーズ), maker(造り手), color(ワインの色), area(産地), grape(品種・原料), style(造り・味わい), year(年), aroma(香り), food(料理) }]。無い記録もある
// cups（杯数）は2026-12-27にやめた。古い記録には残っているが、使わない
import { S, save } from './store.js';
import { DRINK } from './config.js';
const flat = s => String(s ?? '').replace(/\s+/g, ' ').trim(), q = s => '"' + flat(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
export const MORE = ['series', 'maker', 'color', 'area', 'grape', 'style', 'year', 'aroma', 'food'];
// 一行の説明。香りと料理は長いので入れない
export const about = x => MORE.slice(0, 7).map(k => x[k]).filter(Boolean).join('・');
const num = (v, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0; };
export const key = s => flat(s).normalize('NFKC').toLowerCase().replace(/\s/g, '');   // 全角・半角や空白の違いは同じ銘柄とみなす
export const people = s => [...new Set(flat(s).split(/[、,，・]/).map(flat).filter(Boolean))].slice(0, 10);
export const tidy = o => ({ name: flat(o.name).slice(0, 60), type: DRINK.types.includes(o.type) ? o.type : '', score: num(o.score, 5), price: num(o.price, 9999999), where: ['店', '家'].includes(o.where) ? o.where : '', place: flat(o.place).slice(0, 40), who: Array.isArray(o.who) ? o.who.map(flat).filter(Boolean) : people(o.who), memo: flat(o.memo).slice(0, 200), ...Object.fromEntries(MORE.map(k => [k, flat(o[k]).slice(0, k === 'year' ? 10 : k === 'aroma' || k === 'food' ? 120 : 80)])), photo: /^kiroku-[\d-]+\.jpg$/.test(o.photo) ? o.photo : '' });
export const on = d => S.drinks.filter(x => x.day === d);
export function put(day, o, id) {
  const was = id && S.drinks.find(x => x.id === id), t = tidy(o);
  if (was) Object.assign(was, t); else S.drinks.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, day, at: Date.now(), ...t });
  return save();
}
export const drop = id => { S.drinks = S.drinks.filter(x => x.id !== id); return save(); };
const late = (a, b) => b.day.localeCompare(a.day) || (b.at || 0) - (a.at || 0);
// 前に飲んだ同じ銘柄（いちばん新しいもの）
export const last = (name, not) => key(name) ? S.drinks.filter(x => x.id !== not && key(x.name) === key(name)).sort(late)[0] : undefined;
const avg = l => { const s = l.map(x => x.score).filter(Boolean); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : null; };
const sum = (l, k) => l.reduce((n, x) => n + (x[k] || 0), 0);
// 銘柄ごとにまとめる。点の高い順（点なしは最後）、同じなら新しい順
export function brands(list = S.drinks) {
  const m = new Map(); for (const x of [...list].sort(late)) { const k = key(x.name); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }
  return [...m.values()].map(l => ({ name: l[0].name, type: l[0].type, about: about(l.find(x => about(x)) || {}), day: l[0].day, memo: l.find(x => x.memo)?.memo || '', score: avg(l), times: l.length })).sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || b.day.localeCompare(a.day));
}
export const names = word => { const k = key(word); return [...new Map([...S.drinks].sort(late).map(x => [key(x.name), x.name]))].filter(([n]) => n.includes(k) && n !== k).map(x => x[1]).slice(0, DRINK.shown); };
const count = (l, f) => { const m = new Map(); for (const x of l) for (const v of [f(x)].flat()) if (v) m.set(v, (m.get(v) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
export function stats(days) {
  const l = S.drinks.filter(x => days.includes(x.day)), t = new Map(); for (const x of l) { const k = x.type || 'ほか'; t.set(k, [...(t.get(k) || []), x]); }
  return { list: l, times: l.length, days: new Set(l.map(x => x.day)).size, price: sum(l, 'price'), score: avg(l), types: [...t].map(([name, v]) => ({ name, times: v.length, score: avg(v) })).sort((a, b) => b.times - a.times), best: brands(l).filter(x => x.score >= 4).slice(0, 5), places: count(l, x => x.place || (x.where === '家' ? '家' : '')).slice(0, 5), who: count(l, x => x.who).slice(0, 5), colors: count(l, x => x.color), areas: count(l, x => x.area).slice(0, 5), grapes: count(l, x => flat(x.grape).split('、').map(g => g.replace(/主体$/, ''))).slice(0, 5) };
}
export const yen = n => `${n.toLocaleString('ja-JP')}円`;
export const line = x => [x.type, x.score && `${x.score}/5`, x.price && yen(x.price), x.place || x.where, x.who.length && `${x.who.join('、')}と`].filter(Boolean).join('・');
// 1日のノートに入れる行
export const lines = d => on(d).flatMap(x => [`- ${x.name}${line(x) ? `（${line(x)}）` : ''}${x.memo ? `：${x.memo}` : ''}`, ...(about(x) ? [`  - ${about(x)}`] : [])]);
// 1杯1ファイル。ファイル名は最初に送った時のものを使い続ける
export const safe = s => flat(s).replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '') || '名前なし';
export function path(x) {
  if (x.file) return x.file; const base = DRINK.path.replace('{D}', x.day).replace('{N}', safe(x.name)), used = new Set(S.drinks.filter(o => o !== x).map(o => o.file)), same = on(x.day).filter(o => safe(o.name) === safe(x.name)).indexOf(x);
  let i = same + 1, f; do f = i > 1 ? base.replace(/\.md$/, ` ${i}.md`) : base; while (used.has(f) && i++ < 99); return f;
}
export const note = x => ['---', `date: ${x.day}`, `name: ${q(x.name)}`, x.type && `type: ${q(x.type)}`, ...[['series', x.series], ['producer', x.maker], ['color', x.color], ['region', x.area], ['grape', x.grape], ['style', x.style], ['vintage', x.year]].map(([k, v]) => v && `${k}: ${q(v)}`), x.score && `rating: ${x.score}`, x.price && `price: ${x.price}`, x.where && `where: ${q(x.where)}`, x.place && `place: ${q(x.place)}`, x.who.length && ['who:', ...x.who.map(w => `  - ${q(w)}`)], 'tags:', '  - "お酒"', '---', `\n# ${x.name}`, (x.aroma || x.food) && '', x.aroma && `- 香り：${x.aroma}`, x.food && `- 合う料理：${x.food}`, x.memo && `\n${x.memo}`, x.photo && `\n![[${x.photo}]]`, `\n[[${x.day}]]`].flat().filter(v => typeof v === 'string' && v).join('\n') + '\n';
