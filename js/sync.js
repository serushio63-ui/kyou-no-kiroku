// 端末どうしの同期。利用者のGoogleのスクリプト（gcal.js）を通し、利用者のGoogleドライブに置いた1つのファイルと合わせる。
// 流れ：取る → まとめる（merge.js） → 置く → 端末に入れる。前に合わせた時の控えは IndexedDB の kiroku-sync。
import * as st from './store.js';
import { SYNC } from './config.js';
import { G, call, connected } from './gcal.js';
import { merge, share, same, wiped } from './merge.js';
const db = () => new Promise((ok, ng) => { const r = indexedDB.open('kiroku-sync', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ng) => { const t = d.transaction('s', mode), r = f(t.objectStore('s')); t.oncomplete = () => { d.close(); ok(r?.result); }; t.onerror = t.onabort = () => { d.close(); ng(t.error); }; }); };
const K = 'kiroku-sync', read = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
export const state = { at: 0, error: '', ...read() };   // at=最後に合った時刻
const note = o => { Object.assign(state, o); try { localStorage.setItem(K, JSON.stringify(state)); } catch {} hear(); };
let hear = () => {}, drawAll = () => {}, gen = 0, held = false, busy = null, timer = 0, tried = 0;
export const listen = f => { hear = f; };
export const on = () => connected() && !st.S.off.includes('sync');
// 書いている途中や小窓が開いている間は、画面の中身を入れ替えない
export const writing = () => !!document.querySelector('dialog[open]') || !!document.activeElement?.matches('textarea,select,input:not([type=checkbox]):not([type=file])');
const root = v => String(v || '').split(':')[0];
// 控えを忘れる：次は、どちらも消さない足し合わせになる（つなぎ直した時、バックアップを読み込んだ時）
export async function forget() { gen++; await tx('readwrite', s => s.delete('base')).catch(() => {}); }

async function round() {
  const g = gen; let base = await tx('readonly', s => s.get('base')).catch(() => null);
  const local = share(st.S), got = await call({ do: 'load', have: base?.v || '' });
  if (typeof got.v !== 'string') throw Object.assign(Error(), { code: 'form' });
  let remote = null;
  if (got.v) {
    if (base?.v === got.v) remote = base.data;
    else { try { remote = JSON.parse(got.data); } catch {} if (!st.valid(remote)) throw Error('Googleドライブの同期ファイルが読めません。記録はこの端末に残っています。'); }
  }
  if (base && (root(base.v) !== root(got.v) || wiped(base.data, local))) base = null;
  const all = remote ? merge(base?.data, local, remote) : local;
  if (!same(all, local) && writing()) return 'later';
  let v = got.v;
  if (!remote || !same(all, remote)) {
    try { v = (await call({ do: 'store', v, data: JSON.stringify(all) })).v; } catch (e) { if (e.code === 'old') return 'again'; throw e; }
  }
  // 通信している間に書いた分を残して、端末に入れる
  if (g !== gen) return 'again';
  const now = share(st.S), next = merge(local, now, all);
  if (!same(next, now)) { if (writing()) return 'later'; if (!st.adopt(next)) throw Error('端末の空きが足りず、同期した記録を保存できませんでした。'); drawAll(); }
  await tx('readwrite', s => s.put({ v, data: all }, 'base')).catch(() => {});
  if (g !== gen) { await forget(); return 'again'; }
  return same(next, all) ? 'ok' : 'more';
}
export const now = () => busy ??= (async () => {
  if (!on()) return false; tried = Date.now(); clearTimeout(timer); timer = 0;
  try {
    let r = 'again'; for (let i = 0; i < 4 && r === 'again'; i++) r = await round();
    held = r === 'later'; if (r === 'ok' || r === 'more') note({ at: Date.now(), error: '' });
    if (r !== 'ok') soon();
    return r === 'ok' || r === 'more';
  } catch (e) {
    note({ error: e.code === 'form' ? state.at ? 'Googleから返事を受け取れませんでした。しばらくしてから、もう一度合わせます。' : 'Googleのスクリプトが前の形です。「スクリプトを新しくするには」の手順で貼り替えると、同期が始まります。' : e.message }); return false;
  }
})().finally(() => { busy = null; });
// 書き終わるのを待っている間（held）は、通信せずに待つ
const soon = () => { if (on()) { clearTimeout(timer); timer = setTimeout(() => held && writing() ? soon() : now(), SYNC.wait * 1000); } };
// 失敗した後は、すぐにくり返さない
const poll = () => { if (!document.hidden && on() && Date.now() - tried > (state.error ? SYNC.retry : SYNC.every) * 1000) now(); };
export function init(f) {
  drawAll = f; st.onSave(() => { if (!state.error) soon(); });
  document.addEventListener('visibilitychange', () => { if (!on()) return; if (!document.hidden || timer) now(); });
  addEventListener('online', () => now()); setInterval(poll, 15e3); now();
}

/* ---- ほかの端末をつなぐ：URLの後ろに合言葉を付けた1行 ---- */
export const ticket = () => `${G.url}#${G.key}`;
