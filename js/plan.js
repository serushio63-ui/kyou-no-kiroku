// 予定とやること。やること=S.tasks {id,title,due,repeat,kind,done}、アプリ内の予定=S.events {id,title,day,start,end}。
import { S, KINDS, save, today, shift, label, clock, ymd } from './store.js';
import { PLAN } from './config.js';
import { pick } from './lines.js';
import { $, el, button, md } from './ui.js';
import * as g from './gcal.js';
import { sync as syncNews } from './news.js';
import { voice } from './sound.js';
import * as share from './sync.js';
import { draw as syncSet } from './features/sync.js';
let api = {}, edit = null;   // edit = 小窓で開いているもの { type:'task'|'event', id }
const id = () => crypto.randomUUID?.() || String(Date.now() + Math.random());
const REPEAT = { '': 'くり返さない', day: '毎日', weekday: '平日', week: '毎週', month: '毎月' };

/* ---- やること ---- */
export const open = () => S.tasks.filter(t => !t.done).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : 0);
export const due = d => open().filter(t => t.due && t.due <= d);
export const doneOn = d => S.tasks.filter(t => t.done === d);
// くり返しの次の日。たまっていた分は飛ばして、今日より後の最初の日にする
export function nextDue(t, now) {
  let d = t.due || now; const dom = t.dom || Number(d.slice(8));
  do {
    if (t.repeat === 'month') { const [y, m] = d.split('-').map(Number), last = new Date(y, m + 1, 0).getDate(); d = ymd(new Date(y, m, Math.min(dom, last))); }
    else d = shift(d, t.repeat === 'week' ? 7 : 1);
  } while (d <= now || t.repeat === 'weekday' && [0, 6].includes(new Date(`${d}T12:00`).getDay()));
  return d;
}
export function complete(t) {
  const now = today();
  // くり返すものは、終えた印を別に残して、本体を次の日へ進める
  if (t.repeat) { S.tasks.push({ id: id(), title: t.title, due: t.due, repeat: '', kind: t.kind, done: now, of: t.id }); t.due = nextDue(t, now); }
  else t.done = now;
  save();
}
export function undo(t) {
  const o = t.of && S.tasks.find(x => x.id === t.of);
  if (o) { o.due = t.due; S.tasks = S.tasks.filter(x => x !== t); } else { t.done = ''; delete t.of; }
  save();
}

/* ---- 予定 ---- */
const order = (a, b) => (a.start || '') < (b.start || '') ? -1 : (a.start || '') > (b.start || '') ? 1 : 0;
export const eventsOn = d => [...S.events.filter(e => e.day === d).map(e => ({ ...e, own: true })),
  ...g.G.events.filter(e => e.day <= d && d <= e.last).map(e => e.day === d ? e : { ...e, start: '', end: e.last === d ? e.end : '' })].sort(order);
const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
// まだ終わっていない次の予定。終日の予定は、時刻のある予定が無いときだけ
export function next(d) {
  const n = new Date(), now = n.getHours() * 60 + n.getMinutes() + (n.getHours() < 4 ? 1440 : 0), list = eventsOn(d);
  return list.find(e => { if (!e.start) return false; const s = min(e.start), f = e.end ? min(e.end) : s + 60; return (f <= s ? f + 1440 : f) > now; }) || list.find(e => !e.start);
}
const when = (e) => e.start ? `${e.start}${e.end ? `〜${e.end}` : ''}` : e.end ? `〜${e.end}` : '終日';
const dayName = d => d === today() ? `今日　${label(d)}` : d === shift(today(), 1) ? `明日　${label(d)}` : label(d);

/* ---- 画面 ---- */
const say = key => { $('pMsg').textContent = pick(key)[1]; voice(key, cap => { if (cap) $('pMsg').textContent = cap; }); };
function taskRow(t) {
  const li = el('li', 'task'), late = t.due && t.due < today(), c = button('check', '', () => { complete(t); show(); say(due(today()).length ? 'taskDone' : 'taskAll'); });
  c.setAttribute('aria-label', `${t.title} を終わりにする`);
  const b = button('edit', t.title, () => ask('task', t)), sub = [t.due && (late ? `${md(t.due)}まで（過ぎています）` : t.due === today() ? '今日まで' : `${md(t.due)}まで`), t.repeat && REPEAT[t.repeat]].filter(Boolean).join('　');
  if (sub) b.append(el('small', late ? 'late' : '', sub));
  li.append(c, b);
  if (KINDS[t.kind]?.start) { const p = button('go', 'はじめる', () => api.start(t.kind, t.title, S.last.goal)); p.style.setProperty('--kc', KINDS[t.kind].color); p.setAttribute('aria-label', `${t.title} のタイマーをはじめる`); li.append(p); }
  return li;
}
function eventRow(e) {
  const li = el('li', 'event'), b = e.own ? button('edit', e.title, () => ask('event', S.events.find(x => x.id === e.id))) : el('a', 'edit', e.title);
  if (!e.own) { const [y, m, d] = e.day.split('-').map(Number); b.href = `https://calendar.google.com/calendar/r/day/${y}/${m}/${d}`; b.target = '_blank'; b.rel = 'noopener'; }
  if (e.color) li.style.setProperty('--c', e.color);
  li.append(el('time', '', when(e)), b); return li;
}
export function show() {
  const list = open(), done = S.tasks.filter(t => t.done).sort((a, b) => a.done < b.done ? 1 : -1).slice(0, PLAN.doneShown);
  $('pMsg').textContent = '';
  $('pTasks').replaceChildren(...(list.length ? list.map(taskRow) : [el('li', 'none', 'やることはありません。')]));
  $('pDoneBox').hidden = !done.length;
  $('pDone').replaceChildren(...done.map(t => { const li = el('li', 'task'), c = button('check on', '', () => { undo(t); show(); $('pDoneBox').open = true; }), s = el('span', 'edit', t.title); c.setAttribute('aria-label', `${t.title} をやることに戻す`); s.append(el('small', '', md(t.done))); li.append(c, s); return li; }));
  const box = []; for (let i = 0; i <= PLAN.ahead; i++) { const d = shift(today(), i), es = eventsOn(d); if (!es.length && i) continue; const ul = el('ul', 'agenda'); ul.append(...(es.length ? es.map(eventRow) : [el('li', 'none', '予定はありません。')])); box.push(el('h3', '', dayName(d)), ul); }
  $('pAgenda').replaceChildren(...box);
  $('pG').textContent = g.connected() ? `Googleカレンダー　${clock(g.G.at)}に更新` : '';
  $('pSync').textContent = g.connected() ? '更新する' : 'Googleカレンダーとつなぐ';
}
export async function refresh() { if (await g.auto()) api.redraw(); }

/* ---- 小窓 ---- */
function ask(type, o) {
  const task = type === 'task'; edit = { type, id: o?.id };
  $('iHead').textContent = `${task ? 'やること' : '予定'}を${o ? '直す' : '足す'}`; $('iMsg').textContent = '';
  $('iTitle').value = o?.title || ''; $('iDay').value = task ? o?.due || '' : o?.day || today();
  $('iDayName').textContent = task ? 'いつまで（なくてもよい）' : '日にち';
  $('iTask').hidden = !task; $('iEvent').hidden = task; $('iDel').hidden = !o; $('iG').hidden = task || !o;
  $('iRepeat').replaceChildren(...Object.entries(REPEAT).map(([k, n]) => new Option(n, k))); $('iRepeat').value = o?.repeat || '';
  $('iKind').replaceChildren(new Option('使わない', ''), ...Object.entries(KINDS).filter(([k, v]) => v.start || k === o?.kind).map(([k, v]) => new Option(v.name, k))); $('iKind').value = o?.kind || '';
  $('iStart').value = o?.start || ''; $('iEnd').value = o?.end || '';
  $('item').showModal();
}
async function store() {
  const { type, id: was } = edit, title = $('iTitle').value.trim(), day = $('iDay').value;
  if (!title) { $('iMsg').textContent = '名前を入れてください。'; return; }
  if (type === 'event' && !day) { $('iMsg').textContent = '日にちを選んでください。'; return; }
  if (type === 'event' && $('iEnd').value && !$('iStart').value) { $('iMsg').textContent = '始まりの時刻も入れてください。空なら終日になります。'; return; }
  const list = type === 'task' ? S.tasks : S.events, o = list.find(x => x.id === was) || {};
  if (type === 'task') { const repeat = $('iRepeat').value, d = day || (repeat ? today() : ''); if (d !== o.due) o.dom = Number(d.slice(8)) || 0; Object.assign(o, { title, due: d, repeat, kind: $('iKind').value, done: '' }); }
  else Object.assign(o, { title, day, start: $('iStart').value, end: $('iEnd').value });
  if (!o.id) { o.id = id(); list.push(o); }
  $('item').close(); const ok = save(); show(); if (!ok) { $('pMsg').textContent = '保存できませんでした。端末の空き容量を確かめてください。'; return; }
  if (type === 'event' && !was && g.connected()) await toGoogle(o);
}
// Googleに入ったら、アプリ側の分は消す（二重に見えないように）
async function toGoogle(e) {
  $('pMsg').textContent = 'Googleカレンダーに入れています…';
  try { await g.add(e); await g.sync(); S.events = S.events.filter(x => x.id !== e.id); save(); show(); $('pMsg').textContent = 'Googleカレンダーに入れました。'; }
  catch (x) { $('pMsg').textContent = `${x.message} 予定はアプリの中に残してあります。押すと、もう一度送れます。`; }
}
export function init(a) {
  api = a;
  $('pAddT').onclick = () => ask('task'); $('pAddE').onclick = () => ask('event');
  $('iSave').onclick = store; $('iTitle').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) store(); };
  $('item').onclick = e => { if (e.target === $('item')) $('item').close(); }; $('iBack').onclick = () => $('item').close();
  $('iDel').onclick = () => { if (!confirm('消しますか？')) return; const k = edit.type === 'task' ? 'tasks' : 'events'; S[k] = S[k].filter(x => x.id !== edit.id); save(); $('item').close(); show(); };
  $('iG').onclick = () => { const e = S.events.find(x => x.id === edit.id); $('item').close(); if (g.connected()) toGoogle(e); else window.open(g.link(e), '_blank', 'noopener'); };
  $('pSync').onclick = async () => {
    if (!g.connected()) { api.go('setup'); $('gSet').scrollIntoView(); return; }
    $('pMsg').textContent = '更新しています…'; try { await g.sync(); show(); } catch (e) { $('pMsg').textContent = e.message; }
  };
  /* 設定：Googleカレンダー */
  $('gUrl').value = g.G.url;
  $('gCopy').onclick = async () => { try { await navigator.clipboard.writeText(g.script()); $('gMsg').textContent = 'コピーしました。'; } catch { $('gMsg').textContent = 'コピーできませんでした。'; } };
  $('gOn').onclick = async () => {
    const u = $('gUrl').value.trim(); if (!g.goodUrl(g.split(u).url)) { $('gMsg').textContent = 'https://script.google.com/ で始まり、/exec で終わるURLを貼ってください。'; return; }
    $('gMsg').textContent = 'つないでいます…'; try { await g.connect(u); $('gUrl').value = g.G.url; share.forget().then(share.now).then(syncSet); $('gMsg').textContent = `つながりました。${g.G.events.length}件の予定を受け取りました。`; const m = $('gMsg').textContent, now = () => $('gMsg').textContent === m; syncNews().then(() => { if (now()) $('gMsg').textContent = `${m}ニュースも届いています。`; }, () => { if (now()) $('gMsg').textContent = `${m}ニュースはまだ受け取れません。「スクリプトを新しくするには」を見てください。`; }); } catch (e) { $('gMsg').textContent = e.message; }
  };
  $('gOff').onclick = () => { if (!confirm('連携をやめますか？ この端末の予定の表示・ニュース・同期が止まります。Googleカレンダーの予定と、ドライブの同期ファイルは消えません。もう一度つなぐ時は、Googleのスクリプトで ready の実行が要ります。')) return; g.disconnect(); share.forget(); syncSet(); $('gUrl').value = ''; $('gMsg').textContent = '連携をやめました。Google側のスクリプトも、使わなければ削除してください。'; };
}
