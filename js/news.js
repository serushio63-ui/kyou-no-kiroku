// 主要ニュース。利用者のGoogleのスクリプト（gcal.js）に見出しのもと（RSS）を取ってきてもらい、ここで選ぶ。
// 取得元・除く言葉・本数は config.js の NEWS。控えは記録とは別の場所に置き、バックアップには入れない。
import { NEWS } from './config.js';
import { connected, feeds } from './gcal.js';
const K = 'kiroku-news';
const read = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
const N = { at: 0, items: [], ...read() };
if (!Array.isArray(N.items)) N.items = [];

const text = (e, n) => (e.getElementsByTagName(n)[0]?.textContent || '').replace(/\s+/g, ' ').trim();
export function parse(xml) {
  const d = new DOMParser().parseFromString(xml || '', 'text/xml');
  return [...d.getElementsByTagName('item')].map(e => ({ title: text(e, 'title').slice(0, 120), link: text(e, 'link'), at: Date.parse(text(e, 'pubDate')) || 0 })).filter(x => x.title && /^https?:\/\//.test(x.link));
}
// 同じ出来事の見出しか：2文字ずつに切って、短いほうの半分以上が重なるか
const pairs = t => { const s = t.replace(/[\s\p{P}\p{S}]/gu, ''); return new Set([...s].slice(1).map((c, i) => [...s][i] + c)); };
export const same = (a, b) => { const x = pairs(a), y = pairs(b); let n = 0; for (const p of x) if (y.has(p)) n++; return n >= Math.max(2, Math.min(x.size, y.size) / 2); };
// 偏らないように選ぶ：分野を1本ずつ順に回し、同じ分野の中では取得元を交互にする。lists = [{ field, from, items }]
export function choose(lists, now = Date.now()) {
  const ok = x => !NEWS.block.some(w => x.title.includes(w)) && (!x.at || now - x.at < NEWS.old * 3600e3);
  const fields = [...new Set(lists.map(l => l.field))].map(f => lists.filter(l => l.field === f).map(l => ({ ...l, items: l.items.filter(ok) }))), out = [];
  for (let r = 0, left = true; left && out.length < NEWS.max; r++) {
    left = false;
    for (const [i, ls] of fields.entries()) {
      if (out.length >= NEWS.max) break;
      for (let k = 0, got = false; k < ls.length && !got; k++) {
        const l = ls[(r + i + k) % ls.length];
        while (l.items.length && !got) { const x = l.items.shift(); if (!out.some(o => same(o.title, x.title))) { out.push({ ...x, field: l.field, from: l.from }); got = left = true; } }
      }
    }
  }
  return out;
}
export const items = () => connected() && Date.now() - N.at < NEWS.keep * 3600e3 ? N.items : [];
export const when = () => N.at;
let busy = null, tried = 0;
// 取り直す。古いスクリプトのままだと失敗する。失敗しても、前の控えを見せ続ける
export function sync() {
  tried = Date.now();
  return busy ??= (async () => {
    const got = await feeds(NEWS.feeds.map(f => f[2])), list = choose(NEWS.feeds.map(([field, from], i) => ({ field, from, items: parse(got[i]) })));
    if (!list.length) throw Error('ニュースを受け取れませんでした。');
    N.items = list; N.at = Date.now(); try { localStorage.setItem(K, JSON.stringify(N)); } catch {}
    return true;
  })().finally(() => { busy = null; });
}
export const auto = async () => connected() && !busy && Date.now() - Math.max(N.at, tried) > NEWS.fresh * 60e3 ? sync().catch(() => false) : false;
