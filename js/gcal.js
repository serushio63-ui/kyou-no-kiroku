// Googleカレンダーとの受け渡し。利用者のGoogleに置いた Apps Script（下の SCRIPT）とだけ話す。
// 合言葉と予定の控えは記録とは別の場所に置き、バックアップには入れない。
import { PLAN } from './config.js';
import { today, shift } from './store.js';
const K = 'kiroku-gcal';
const read = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
export const G = { url: '', key: '', door: '', at: 0, events: [], ...read() };
const save = () => { try { localStorage.setItem(K, JSON.stringify(G)); } catch {} };
if (!Array.isArray(G.events)) G.events = [];
export const connected = () => !!G.url && G.at > 0;
export const goodUrl = u => /^https:\/\/script\.google\.com\/[\w./-]+\/exec$/.test(u);

const SCRIPT = `// 「今日の記録」とGoogleの受け渡し役（予定、ニュース、端末どうしの同期）
// つなぐ前に、上の欄で ready を選んで「実行」する。それから60分だけ、最初につないだ端末を登録する。
// 2台目からは、1台目の設定の「ほかの端末をつなぐ」でつなぐ（ready は要らない）
// ready をもう一度実行すると登録は消える（ほかのアプリの登録も）。同期した記録は消えない
function ready() {
  const P = PropertiesService.getScriptProperties();
  P.deleteProperty('key'); P.deleteProperty('door'); P.setProperty('until', String(Date.now() + 3600e3));
  // 同期のファイルを完全に消していたら、次は新しく作る
  if (P.getProperty('file')) try { DriveApp.getFileById(P.getProperty('file')); } catch (x) { P.deleteProperty('file'); }
}
function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const q = JSON.parse(e.postData.contents);
  const P = PropertiesService.getScriptProperties();
  if (q.do === 'pair') {
    // 登録は、受付中に1台だけ。登録したら受付を閉じる
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      if (P.getProperty('key')) return out({ error: 'key' });
      if (!(Date.now() < Number(P.getProperty('until')))) return out({ error: 'shut' });
      if (!/^[0-9a-f]{36}$/.test(q.key)) return out({ error: 'bad' });
      P.setProperty('key', q.key); P.deleteProperty('until');
      return out({ ok: true });
    } finally { lock.releaseLock(); }
  }
  const key = P.getProperty('key');
  if (!key) return out({ error: 'new' });
  // ほかのアプリやショートカットから、1日分の数字を預かる。door は預けるだけの合言葉で、予定や記録は読めない
  if (q.do === 'put') {
    if (q.key !== key && q.key !== P.getProperty('door')) return out({ error: 'key' });
    if (!/^(study|health)$/.test(q.from) || !Array.isArray(q.days)) return out({ error: 'bad' });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const now = Date.now(), head = 'in:' + q.from + ':'; let n = 0;
      for (const x of q.days.slice(0, 31)) {
        if (!x || !/^\\d{4}-\\d\\d-\\d\\d$/.test(x.day)) continue;
        const data = JSON.stringify(x), had = JSON.parse(P.getProperty(head + x.day) || 'null');
        if (data.length > 8000 || had && JSON.stringify(had.data) === data) continue;
        P.setProperty(head + x.day, JSON.stringify({ at: now, data: x })); n++;
      }
      // 新しいほうから40日分だけ残す
      P.getKeys().filter(k => k.indexOf(head) === 0).sort().slice(0, -40).forEach(k => P.deleteProperty(k));
      return out({ ok: true, n: n });
    } finally { lock.releaseLock(); }
  }
  if (q.key !== key) return out({ error: 'key' });
  if (q.do === 'door') {
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      if (!P.getProperty('door')) P.setProperty('door', 'in-' + (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 36));
      return out({ ok: true, door: P.getProperty('door') });
    } finally { lock.releaseLock(); }
  }
  if (q.do === 'take') {
    const head = 'in:' + q.from + ':';
    return out({ ok: true, items: P.getKeys().filter(k => k.indexOf(head) === 0).map(k => JSON.parse(P.getProperty(k))).filter(x => x.at > q.since) });
  }
  if (q.do === 'load' || q.do === 'store') {
    // 同期：ドライブの1つのファイルを読み書きする。v は中身の版で、読んだ後に変わっていたら書かせない
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const id = P.getProperty('file'); let f = null;
      if (id) try { f = DriveApp.getFileById(id); if (f.isTrashed()) f = null; } catch (x) { return out({ error: 'drive' }); }
      const v = f ? id + ':' + P.getProperty('v') : '';
      if (q.do === 'load') return out({ ok: true, v: v, data: f && q.have !== v ? f.getBlob().getDataAsString('UTF-8') : '' });
      if (q.v !== v) return out({ error: 'old' });
      if (f) f.setContent(q.data); else { f = DriveApp.createFile('今日の記録の同期.json', q.data, 'application/json'); P.setProperty('file', f.getId()); }
      const n = Utilities.getUuid(); P.setProperty('v', n);
      return out({ ok: true, v: f.getId() + ':' + n });
    } finally { lock.releaseLock(); }
  }
  if (q.do === 'news') return out({ ok: true, feeds: q.urls.slice(0, 20).map(u => { try { const r = UrlFetchApp.fetch(u, { muteHttpExceptions: true }); return r.getResponseCode() === 200 ? r.getContentText('UTF-8') : ''; } catch (x) { return ''; } }) });
  const main = CalendarApp.getDefaultCalendar(), tz = main.getTimeZone(), my = Session.getScriptTimeZone();
  const at = (d, t) => Utilities.parseDate(d + ' ' + t, tz, 'yyyy-MM-dd HH:mm');
  const day = d => { const v = d.split('-').map(Number); return new Date(v[0], v[1] - 1, v[2]); };
  if (q.do === 'add') {
    // 同じ予定が二度届いても、1つしか作らない
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    const had = main.getEvents(at(q.from, '00:00'), at(q.to, '23:59')).some(v => v.getTag('kiroku') === q.id);
    if (!had) (q.start ? main.createEvent(q.title, at(q.from, q.start), at(q.to, q.end)) : main.createAllDayEvent(q.title, day(q.from))).setTag('kiroku', q.id);
    lock.releaseLock();
    return out({ ok: true });
  }
  const list = [];
  for (const c of CalendarApp.getAllCalendars()) {
    if (!c.isSelected() || c.isHidden()) continue;
    for (const v of c.getEvents(at(q.from, '00:00'), at(q.to, '00:00'))) {
      if (v.getMyStatus() === CalendarApp.GuestStatus.NO) continue;
      const all = v.isAllDayEvent(), z = all ? my : tz, f = (d, p) => Utilities.formatDate(d, z, p);
      const a = all ? v.getAllDayStartDate() : v.getStartTime(), b = all ? v.getAllDayEndDate() : v.getEndTime();
      list.push({ title: v.getTitle(), day: f(a, 'yyyy-MM-dd'), last: f(new Date(Math.max(+a, +b - 1)), 'yyyy-MM-dd'), start: all ? '' : f(a, 'HH:mm'), end: all ? '' : f(b, 'HH:mm'), color: c.getColor() });
    }
  }
  return out({ ok: true, events: list.slice(0, 500) });
}
`;
// 合言葉は入っていない。端末が作り、つなぐ時にGoogle側へ登録する
export const script = () => SCRIPT;
const AGAIN = 'Googleのスクリプトの画面で ready を実行してから、もう一度「つなぐ」を押してください。';
const WHY = {
  key: `この端末は登録されていません（別の端末か、前の合言葉で登録済み）。2台目なら、1台目の設定の「ほかの端末をつなぐ」を使ってください。1台目なら、${AGAIN}ready が無ければ、スクリプトを貼り替えてください。`,
  new: `まだ登録されていません。${AGAIN}`, shut: `登録の受付が終わっています。${AGAIN}`,
  drive: 'Googleドライブの同期ファイルを開けませんでした。続く時は、Googleのスクリプトの画面で ready を実行して「つなぐ」を押してください。', old: 'ほかの端末と重なりました。',
};
export async function call(body, url = G.url) {
  let r, t;
  try { r = await fetch(url, { method: 'POST', body: JSON.stringify({ ...body, key: G.key }), signal: AbortSignal.timeout(PLAN.timeout * 1000) }); t = await r.text(); }
  catch { throw Error('Googleにつながりませんでした。電波と、「アクセスできるユーザー」が「全員」になっているかを確かめてください。'); }
  let o; try { o = JSON.parse(t); } catch { throw Object.assign(Error('Googleから予定を受け取れませんでした。スクリプトの公開（デプロイ）の設定を確かめてください。'), { code: 'form' }); }
  if (o.error) throw Object.assign(Error(WHY[o.error] || 'Google側でうまくいきませんでした。'), { code: o.error });
  if (!o.ok) throw Error('Google側でうまくいきませんでした。'); return o;
}
const str = (v, n) => String(v ?? '').slice(0, n), isDay = v => /^\d{4}-\d\d-\d\d$/.test(v), isTime = v => /^\d\d:\d\d$/.test(v);
let busy = null, tried = 0;
export function sync(url = G.url) {
  tried = Date.now();
  return busy ??= (async () => {
    const o = await call({ do: 'list', from: shift(today(), -PLAN.back), to: shift(today(), PLAN.ahead + 1) }, url);
    G.url = url; G.at = Date.now();
    G.events = (o.events || []).filter(e => e && isDay(e.day)).map(e => ({ title: str(e.title, 120) || '（無題）', day: e.day, last: isDay(e.last) && e.last >= e.day ? e.last : e.day, start: isTime(e.start) ? e.start : '', end: isTime(e.end) ? e.end : '', color: /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : '' }));
    save(); return true;
  })().finally(() => { busy = null; });
}
// 設定の「つなぐ」。Google側にまだ登録が無ければ、この端末の合言葉を登録してから予定を取る。
// 合言葉をスクリプトに書いていた前の形でも、そのままつながる
// 1台目でコピーした「URL#合言葉」なら、その合言葉を使う（登録は要らない）
export const split = t => { const [, url = '', key = ''] = String(t).trim().match(/^([^#]*)(?:#([0-9a-f]{36}))?$/) || []; return { url, key: goodUrl(url) ? key : '' }; };
export async function connect(text) {
  const { url, key } = split(text);
  if (key) { const was = G.key; G.key = key; try { return await sync(url); } catch (e) { G.key = was; throw e; } }
  if (!G.key) { G.key = [...crypto.getRandomValues(new Uint8Array(18))].map(n => n.toString(16).padStart(2, '0')).join(''); save(); }
  try { return await sync(url); } catch (e) { if (e.code !== 'new') throw e; }
  await call({ do: 'pair' }, url); G.door = '';   // 登録し直すと、ほかのアプリ用の合言葉も作り直しになる
  return sync(url);
}
// 前に取ってから時間がたっていれば取り直す。失敗しても、前の控えを見せ続ける
export const auto = async () => connected() && !busy && Date.now() - Math.max(G.at, tried) > PLAN.fresh * 60e3 ? sync().catch(() => false) : false;
export const add = e => call({ do: 'add', id: e.id, title: e.title, ...span(e) });
// ニュースのもとを取ってきてもらう（選ぶのは news.js）。ニュースを足す前のスクリプトには、この窓口が無い
export const feeds = async urls => { const o = await call({ do: 'news', urls }); if (!Array.isArray(o.feeds)) throw Error('スクリプトが古い形です。'); return o.feeds.map(x => String(x ?? '')); };
// ほかのアプリに渡す、預けるだけの合言葉をもらう（js/features/patent.js）
export async function door() { const o = await call({ do: 'door' }); if (!/^in-[0-9a-f]{36}$/.test(o.door)) throw Error('スクリプトが古い形です。'); G.door = o.door; save(); }
export function disconnect() { Object.assign(G, { url: '', key: '', door: '', at: 0, events: [] }); try { localStorage.removeItem(K); } catch {} }

// 終わりの時刻が無ければ1時間、始まりより前なら次の日とみなす
export function span(e) {
  if (!e.start) return { from: e.day, to: e.day, start: '', end: '' };
  const [h, m] = e.start.split(':').map(Number), end = e.end || `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  return { from: e.day, to: end <= e.start ? shift(e.day, 1) : e.day, start: e.start, end };
}
// つないでいない時：Googleカレンダーの「予定を追加」画面を開くリンク
export function link(e) {
  const s = span(e), d = v => v.replace(/-/g, ''), t = v => `T${v.replace(':', '')}00`;
  const dates = s.start ? `${d(s.from)}${t(s.start)}/${d(s.to)}${t(s.end)}` : `${d(e.day)}/${d(shift(e.day, 1))}`;
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates, ctz: Intl.DateTimeFormat().resolvedOptions().timeZone });
}
