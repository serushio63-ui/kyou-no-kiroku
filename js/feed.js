// ほかのアプリ（弁理士アプリ）から届いた1日分の数字を受け取り、「勉強」の記録1件にする。通信は gcal.js のスクリプトの put（預ける）と take（受け取る）。
// 1日1件で、id は `benrishi-日付`。届き直したら数字だけ替わる。S.fed は、どこまで受け取ったかの控え（端末どうしで合うので、消した記録がもう1台から戻らない）。
import * as st from './store.js';
import { FEED } from './config.js';
import { call, connected } from './gcal.js';
import { writing } from './sync.js';
const MIN = 60000, idOf = d => `benrishi-${d}`;
export const state = { at: 0, error: '' };
let hear = () => {}, drawAll = () => {}, tried = 0, busy = null;
export const listen = f => { hear = f; };
export const on = () => connected() && st.S.patent && !st.S.off.includes('patent');

// 届いた物を確かめ、使う数字だけを取り出す。t は解いていた時間帯 [始め, 終わり, 実際に解いていた長さ]（ミリ秒）
const num = (v, top) => Number.isFinite(v) ? Math.min(top, Math.max(0, v)) : 0;
export function clean(x) {
  if (!x || !/^\d{4}-\d\d-\d\d$/.test(x.day)) return null;
  const t = (Array.isArray(x.t) ? x.t : []).filter(b => Array.isArray(b) && b.every(Number.isFinite) && b[1] > b[0] && b[2] > 0).slice(0, 200).map(b => [b[0], b[1], Math.min(b[2], b[1] - b[0])]);
  const n = Math.round(num(x.n, 9999)); return { day: x.day, ms: num(x.ms, 864e5), n, ok: Math.min(n, Math.round(num(x.ok, 9999))), t };
}
// 勉強タイマーと重なる長さ。タイマー1つにつき、その記録の長さまで（ひと休みや、短く直した分は引きすぎない）
export function overlap(t, timers) {
  return timers.reduce((sum, s) => {
    const end = Math.max(s.end || 0, s.start + s.min * MIN);
    const hit = t.reduce((p, [a, b, ms]) => p + Math.max(0, Math.min(b, end) - Math.max(a, s.start)) * ms / (b - a), 0);
    return sum + Math.min(s.min * MIN, hit);
  }, 0);
}
// 分数を数え直す。手で直した分数とメモは、次に新しい数字が届くまで変えない
export function recount(day, fresh) {
  const s = st.S.sessions.find(x => x.id === idOf(day)), a = s?.app; if (!a) return false;
  const cut = Math.min(a.ms, overlap(a.t, st.S.sessions.filter(x => x.kind === 'study' && x.start && !x.app))), less = Math.round(cut / MIN);
  const min = Math.round((a.ms - cut) / MIN), memo = `${a.n}問・正解${a.ok}${less ? `、タイマーと重なる${less}分を除く` : ''}`, was = JSON.stringify(s);
  if (fresh || s.min === a.min) s.min = min;
  if (!s.memo || s.memo === a.memo) s.memo = memo;
  s.app = { ...a, min, memo }; return JSON.stringify(s) !== was;
}
export function apply(x) {
  const o = clean(x); if (!o) return;
  const had = st.S.sessions.find(s => s.id === idOf(o.day)), { day, ...a } = o, start = a.t[0]?.[0];
  if (had) had.app = { ...a, min: had.app?.min, memo: had.app?.memo };
  else if (a.ms < MIN / 2) return;
  else st.S.sessions.push({ id: idOf(day), kind: 'study', title: FEED.title, memo: '', min: 0, day, ...(start && { start }), app: a });
  recount(day, true);
}
export const take = () => busy ??= (async () => {
  if (!on() || writing()) return false;
  tried = Date.now();
  try {
    const head = 'study:', since = Math.max(0, ...Object.entries(st.S.fed).filter(([k]) => k.startsWith(head)).map(([, v]) => v));
    const o = await call({ do: 'take', from: 'study', since });
    if (!Array.isArray(o.items)) throw Object.assign(Error(), { code: 'form' });
    if (writing()) { tried = 0; return false; }   // 書き始めていたら、次の機会に入れる
    const news = o.items.filter(x => Number.isFinite(x?.at) && clean(x.data) && !(st.S.fed[head + x.data.day] >= x.at));
    for (const x of news) { apply(x.data); st.S.fed[head + x.data.day] = x.at; }
    for (const k of Object.keys(st.S.fed).sort().slice(0, -FEED.keep)) delete st.S.fed[k];
    if (news.length) { if (!st.save()) throw Error('端末の空きが足りず、弁理士アプリの記録を保存できませんでした。'); drawAll(); }
    Object.assign(state, { at: Date.now(), error: '' }); hear(); return true;
  } catch (e) {
    state.error = e.code === 'form' ? 'Googleのスクリプトが前の形です。下の「Googleカレンダー」のスクリプトをコピーし、貼り替えてデプロイし直してください。' : e.message; hear(); return false;
  }
})().finally(() => { busy = null; });
const poll = () => { if (!document.hidden && on() && Date.now() - tried > (state.error ? FEED.retry : FEED.every) * 1000) take(); };
export function init(f) { drawAll = f; document.addEventListener('visibilitychange', () => { if (!document.hidden && !state.error) { tried = 0; poll(); } }); setInterval(poll, 15e3); poll(); }
