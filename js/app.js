import * as st from './store.js';
import { KINDS, label, hm, today, realDay, shift, dayOf } from './store.js';
import { target, parseDiary } from './obsidian.js';
import { weather, place } from './weather.js';
import { LINES, pick, mood } from './lines.js';
import { phase, moonText, moonPath } from './moon.js';
import * as ch from './character.js';
import * as rv from './review.js';
import { streak, nights } from './review.js';
import { ALL, on, run } from './features/index.js';
import dial from './features/dial.js';
import { BASE_KINDS, RECENT_TITLES } from './config.js';
import { $, el, button, clock2, put } from './ui.js';
import { LOOK, LOOKS, wear } from './looks/index.js';
import * as sound from './sound.js';
import * as movie from './movie.js';
import * as clips from './clips.js';
import * as plan from './plan.js';
import * as rose from './rose.js';
import * as diary from './diary.js';
import * as sync from './sync.js';
import * as feed from './feed.js';
import { draw as syncSet } from './features/sync.js';
import { draw as patentSet } from './features/patent.js';

const S = () => st.S;
let drawn = '', view = 'home', kind = KINDS[S().last.kind]?.start ? S().last.kind : Object.keys(KINDS).find(k => KINDS[k].start), cur = today(), lock = null, reached = false, settle;

function say(k, where = 'line') {
  const [f, own, p, once] = pick(...[k].flat()), v = sound.next(k), text = v?.cap || own, line = $(where);
  // 声を先に選び、その言葉を最初から出す（あとから書き換えると吹き出しが乱れる）。鳴らす前に別の言葉へ替わっていたら、声は出さない
  put(line, text); line.classList.toggle('long', text.length > 42); ch.face(f); clips.talk(text);
  if (v) sound.play(v, s => line.textContent === text && clips.talk(text, s * 1000));
  return [p, once];
}
const cutIn = k => { if (!clips.flash(k)) LOOK.art?.flash(k); };   // 動画のカットインがあれば、絵のほうは出さない
function rest() { ch.pose(); ch.face(mood() === 'late' ? 'sleepy' : 'calm'); }
// ホームの挨拶：時間帯のせりふに、月・天気・続いた日数のせりふを混ぜる
function greeting() {
  const d = today(), real = realDay(), w = S().days[real]?.wx, m = moonText(real), k = mood(), out = [k], dark = k === 'night' || k === 'late';
  if (dark && m === '満月') out.push('full');
  if (dark && m === '新月') out.push('newmoon');
  if (w && /雨/.test(w.label)) out.push('rain');
  if (w && /雪/.test(w.label)) out.push('snow');
  if (w && w.max >= 30) out.push('hot');
  if (w && w.max != null && w.max <= 8) out.push('cold');
  if (streak(d) >= 3) out.push('streak');
  const sp = run('special', real); if (sp.length && Math.random() < .6) return sp;
  return [...out, ...sp, ...run('lines', d), ...mine()];
}
const mine = () => { LINES.mine = S().myLines.split('\n').map(t => t.trim()).filter(Boolean).map(t => ['normal', t]); return LINES.mine.length ? ['mine'] : []; };
const running = () => ['run', S().running.kind];

function go(v) {
  clearTimeout(settle); run('leave');
  view = v; document.body.dataset.view = v; ch.look(); sound.at(v); movie.at(v, S().running?.pausedAt);
  for (const id of ['home', 'timer', 'plan', 'log', 'review', 'setup']) $(id).hidden = id !== v;
  for (const b of $('nav').children) b.dataset.go === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  scrollTo(0, 0);
  if (v === 'home') { ch.pose(); say(greeting()); home(); if (Object.values(S().days).some(x => x.wx)) autoWx(realDay()); }
  if (v === 'log') { cur = today(); logView(); autoWx(cur); }
  if (v === 'plan') { plan.show(); plan.refresh(); }
  if (v === 'review') rv.show();
  if (v === 'setup') { $('vault').value = S().vault; $('tpl').value = S().tpl; settings(); }
}

/* ---- ホーム ---- */
function kinds(box, get, set) {
  box.setAttribute('role', 'radiogroup');
  box.replaceChildren(...Object.entries(KINDS).filter(([k, o]) => o.start || k === get()).map(([k, o]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = o.name; b.style.setProperty('--kc', o.color);
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', get() === k);
    b.onclick = () => { set(k); kinds(box, get, set); };
    return b;
  }));
}
function setKind(k) {
  kind = k; $('title').placeholder = KINDS[k].hint; $('title').value = S().last[k] || '';
  document.documentElement.style.setProperty('--k', KINDS[k].color);
}
// 今日の時間を見せる札。押すと、はじめる準備の小さな窓が開く
function tiles(d) {
  const list = Object.entries(KINDS).filter(([, o]) => o.start); $('kinds').style.setProperty('--n', list.length);
  $('kinds').replaceChildren(...list.map(([k, o]) => {
    const b = document.createElement('button'), t = document.createElement('b'), n = st.total(d, k);
    b.type = 'button'; b.dataset.k = k; b.style.setProperty('--kc', o.color); b.setAttribute('aria-label', `${o.name}をはじめる。今日は${hm(n)}`);
    t.textContent = clock2(n); b.append(o.name, t);
    b.onclick = () => { setKind(k); $('bHead').textContent = o.name; recent(k); $('beginMore').replaceChildren(...run('ready', k, api)); $('begin').showModal(); $('start').focus(); };
    return b;
  }));
}
function recent(k) {
  const ts = [...new Set(S().sessions.filter(s => s.kind === k && s.title && !s.app).map(s => s.title).reverse())].slice(0, RECENT_TITLES);
  $('recent').replaceChildren(...ts.map(t => button('', t, () => { $('title').value = t; })));
}
$('begin').onclick = e => { if (e.target === $('begin')) $('begin').close(); };
// 0時から朝4時までは記録が前の日に入るので、「今日」の代わりに日にちで呼ぶ
const dayName = (d, name) => realDay() === today() ? name : `${Number(d.slice(8))}日`;
function summary(d) {
  const x = S().days[d] || {}, real = realDay(), wx = S().days[real]?.wx, days = [...Array(7)].map((_, i) => shift(d, i - 6)), ns = days.map(v => st.total(v)), top = Math.max(60, ...ns);
  $('hDate').textContent = label(real); $('hDay').textContent = dayName(d, '今日'); $('hTotal').textContent = hm(ns[6]);
  $('hWx').textContent = wx ? `${wx.label}　${wx.max ?? '—'}° / ${wx.min ?? '—'}°` : '天気を取得';
  $('hLife').textContent = [x.wake && `起床 ${x.wake}`, x.sleep && `就寝 ${x.sleep}`].filter(Boolean).join('　');
  $('week').replaceChildren(...days.map((v, i) => {
    const e = document.createElement('i'); e.style.setProperty('--v', ns[i] / top); e.dataset.d = '日月火水木金土'[new Date(`${v}T12:00`).getDay()]; return e;
  }));
  $('week').setAttribute('aria-label', `この7日間の合計 ${hm(ns.reduce((p, c) => p + c, 0))}`);
  const p = phase(Date.now()), run = streak(d);
  $('hMoon').querySelector('path').setAttribute('d', moonPath(p)); $('hMoon').querySelector('span').textContent = moonText(real);
  $('hStreak').textContent = nights(run);
}
const unsent = d => st.hasData(d) && target(d).fresh;
// icon があれば文字の代わりに絵を見せ、列の先頭に置く
function chip(text, f, href, icon, look) {
  const e = document.createElement(href ? 'a' : 'button');
  if (href) e.href = href; else e.type = 'button';
  e.onclick = f; if (!icon) { e.textContent = text; $('quick').append(e); return; }
  e.className = look; e.setAttribute('aria-label', text); e.append(icon); $('quick').prepend(e);
}
function home() {
  const d = today(), x = S().days[d] || {}, h = new Date().getHours();
  summary(d); tiles(d); run('home', d, api);
  LOOK.home?.(realDay(), S().days[realDay()]?.wx); drawn = realDay();
  $('quick').replaceChildren();
  if (document.body.dataset.figure === 'none') chip('キャラクターを読み込む', () => go('setup'));
  const stamp = (key, line) => () => { st.day(d)[key] = st.clock(Date.now()); st.save(); home(); const [p] = say(line); ch.pose(p, 'nod'); };
  if (!x.wake && h >= 4 && h < 12) chip('いま起きた', stamp('wake', 'wake'));
  if (!x.sleep && (h >= 21 || h < 4)) chip('もう寝る', stamp('sleep', 'sleep'));
  for (const c of run('chips', d, api)) chip(c.text, c.act, c.href, c.icon, c.look);
  const y = shift(d, -1);
  for (const [day, name] of [[y, `${dayName(y, '昨日')}の分を送る`], [d, `${dayName(d, '今日')}の分を送る`]])
    if (unsent(day) && (day === y || h >= 21 || h < 4)) chip(name, () => { sent(day); setTimeout(home, 800); }, target(day).url);
}
$('cheer').onclick = ch.uncheer;
$('chara').onclick = $('scene').onclick = () => {
  clearTimeout(settle);
  if (view === 'timer') { const p = S().running?.pausedAt; say(p ? 'pause' : running(), 'tLine'); if (!p) { ch.face('joy'); settle = setTimeout(() => view === 'timer' && !S().running?.pausedAt && ch.face('calm'), 2500); } return; }
  const [p, once] = say(['tap', ...run('tap'), ...mine()], 'line'); ch.pose(p, once || 'nod');
  settle = setTimeout(() => view === 'home' && rest(), 4500);
};

/* ---- タイマー：開始時刻から計算するので、画面を閉じてもずれない ---- */
const elapsed = r => (r.pausedAt || Date.now()) - r.start - r.paused;
async function awake(on) {
  try { if (on && !lock) { lock = await navigator.wakeLock?.request('screen') || null; lock?.addEventListener('release', () => { lock = null; }); } else if (!on) { await lock?.release(); lock = null; } } catch { lock = null; }
}
// めやす：並びに無い時間は「時間を入力」（own）を選んで分で入れる。空なら時間は自由
const goalMin = () => $('goal').value === 'own' ? Math.min(1440, Math.max(0, Math.round(Number($('goalMin').value)) || 0)) : Number($('goal').value) || 0;
const goalBox = () => { $('goalOwn').hidden = $('goal').value !== 'own'; };
function setGoal(n) { const own = n > 0 && ![...$('goal').options].some(o => o.value === String(n)); $('goal').value = own ? 'own' : String(n || 0); $('goalMin').value = own ? n : ''; goalBox(); }
$('goal').onchange = () => { goalBox(); if ($('goal').value === 'own') $('goalMin').focus(); };
const ready = music => { $('begin').close(); begin(kind, $('title').value.trim(), goalMin(), music); };
$('start').onclick = () => ready(false);
function begin(kind, title, goal = 0, music = false) {
  Object.assign(S().last, { kind, [kind]: title, goal, music });
  S().running = { kind, title, start: Date.now(), paused: 0, pausedAt: 0, goal: Number(goal) || 0 };
  st.save(); reached = false; openTimer(); say('start', 'tLine'); cutIn('start');
}
// 日記を入れ替える（機能から）。開いている日なら、欄と送る中身も合わせる
function putNote(d, text) { st.day(d).note = text; const ok = st.save(); if (view === 'log' && d === cur) { $('note').value = text; refresh(); if (!ok) $('msg').textContent = FULL; } return ok; }
function told(d, key, text) {
  const said = key && LINES[key]?.length;
  if (view === 'home') { home(); if (said) ch.pose(say(key)[0], 'nod'); else put($('line'), text); }
  else if (view === 'log' && d === cur) { $('msg').textContent = text; $('send').scrollIntoView({ block: 'center' }); }
}
const FULL = '保存できませんでした。端末の空き容量を確かめてください。';
const api = { go, note: putNote, told, start: (k, t, g) => begin(k, t, g), begin: ready, openDay: d => { go('log'); cur = d; logView(); }, redrawLog: d => { if (view === 'log' && d === cur) refresh(); }, redraw: () => { if (view === 'home') home(); else if (view === 'plan' && !$('item').open) plan.show(); } };
function openTimer() {
  const r = S().running; setKind(r.kind); go('timer');
  $('tKind').textContent = r.title || KINDS[r.kind].name;
  $('tGoal').textContent = r.goal ? `めやす ${r.goal}分` : ''; dial.open($('rose'), r.goal);
  reached = !!r.goal && elapsed(r) >= r.goal * 60000;
  ch.pose(); say(r.pausedAt ? 'pause' : running(), 'tLine'); paused(); tick(); awake(!r.pausedAt);
}
function paused() { const p = !!S().running?.pausedAt; document.body.classList.toggle('paused', p); $('pause').textContent = p ? 'つづける' : 'ひと休み'; $('tMore').replaceChildren(...(S().running ? run('timer', S().running, api) : [])); movie.at(view, p); }
function tick() {
  const r = S().running; if (!r || view !== 'timer') return;
  const e = elapsed(r), s = Math.max(0, Math.floor(e / 1000)), two = n => String(n).padStart(2, '0'), hms = s => s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
  const left = r.goal && on(dial) ? r.goal * 60 - s : 0;   // 残りを見せるのは、めやすに着くまで。その後は、計った時間に戻る
  $('tLead').textContent = left > 0 ? 'あと' : ''; $('tTime').textContent = hms(left > 0 ? left : s); $('tTime').classList.toggle('long', $('tTime').textContent.length > 5); dial.turn(r.goal * 60000 - e);
  rose.light(e); LOOK.art?.tick?.(e, $('tTime').textContent, r.goal);
  if (r.goal && !reached && e >= r.goal * 60000) { reached = true; say('goal', 'tLine'); cutIn('goal'); }
}
setInterval(tick, 500);
$('pause').onclick = () => {
  const r = S().running;
  if (r.pausedAt) { r.paused += Date.now() - r.pausedAt; r.pausedAt = 0; } else r.pausedAt = Date.now();
  st.save(); paused(); say(r.pausedAt ? 'pause' : running(), 'tLine'); awake(!r.pausedAt);
};

/* ---- 記録の確認（タイマー終了・手入力） ---- */
let fin = null;
function finish(o) {
  fin = o;
  $('fHead').textContent = o.id ? '記録を直す' : o.manual ? '時間を足す' : 'おつかれさま';
  $('fMin').value = o.min; $('fTitle').value = o.title; $('fMemo').value = o.memo || ''; $('fDrop').hidden = !!o.manual;
  const box = $('fKinds'); box.className = 'kinds'; kinds(box, () => fin.kind, k => { fin.kind = k; more(); }); const more = () => $('fMore').replaceChildren(...(o.id ? [] : run('finish', fin, api))); more();
  $('fin').returnValue = ''; $('fin').showModal(); $('fSave').focus();
}
$('stop').onclick = () => { const r = S().running; finish({ kind: r.kind, title: r.title, min: Math.max(1, Math.round(elapsed(r) / 60000)), start: r.start, end: r.pausedAt || Date.now(), day: dayOf(r.start) }); };
$('addS').onclick = () => finish({ manual: true, kind: Object.keys(KINDS).find(k => KINDS[k].start), title: '', min: 30, day: cur });
$('fin').onclose = () => {
  const v = $('fin').returnValue, o = fin; fin = null;
  if (v !== 'save' && v !== 'drop') return;
  const min = Math.min(1440, Math.max(0, Math.round(Number($('fMin').value)) || 0));
  const x = { kind: o.kind, title: $('fTitle').value.trim(), memo: $('fMemo').value.trim(), min, day: o.day, ...(o.start && { start: o.start }), ...(o.end && { end: o.end }) }, sum = () => S().sessions.reduce((p, s) => p + s.min, 0), before = sum();
  if (v === 'save' && min) o.id ? st.updateSession(o.id, x) : st.addSession(x);
  const kept = v === 'save' && min && !o.id ? S().sessions.at(-1) : null;
  if (o.manual) { logView(); if (kept) run('saved', kept, api); return; }
  S().running = null; st.save(); awake(false); document.body.classList.remove('paused'); go('home');
  if (v === 'save' && min) { const l = run('done', before, sum()); say('done'); if (l.length) { put($('line'), l[1]); ch.face(l[0]); } ch.pose('normal', 'hop'); ch.cheer($('line').textContent); cutIn('done'); run('saved', kept, api); }
};

/* ---- きろく ---- */
function logView() {
  run('tidy', cur);
  const x = S().days[cur] || {};
  $('lDate').textContent = label(cur); $('next').disabled = cur >= today();
  $('totals').replaceChildren(...Object.entries(KINDS).map(([k, o]) => {
    const e = document.createElement('div'), b = document.createElement('b'), n = st.total(cur, k);
    e.style.setProperty('--kc', o.color); b.textContent = clock2(n); e.append(b, o.name); return e;
  }));
  const list = st.sessionsOf(cur);
  $('sessions').replaceChildren(...(list.length ? list.map(s => {
    const li = el('li'), text = `${s.start ? st.clock(s.start) + '　' : ''}${s.title || KINDS[s.kind].name}　${hm(s.min)}`;
    li.style.setProperty('--kc', KINDS[s.kind].color);
    const t = button('edit', text, () => finish({ ...s, manual: true })), b = button('del', '×', () => { if (confirm('この記録を消しますか？')) { st.removeSession(s.id); logView(); } });
    t.setAttribute('aria-label', `${text} を直す`); b.setAttribute('aria-label', `${text} を消す`); if (s.memo) t.append(el('small', '', s.memo));
    li.append(t, b); return li;
  }) : [Object.assign(document.createElement('li'), { className: 'none', textContent: 'まだ記録がありません。' })]));
  for (const k of ['wake', 'sleep', 'note']) $(k).value = x[k] || '';
  $('msg').textContent = ''; $('logTop').replaceChildren(...run('write', cur, api)); $('logMore').replaceChildren(...run('log', cur, api)); refresh(); calendar();
}
function refresh() {
  const x = S().days[cur] || {}, o = target(cur), p = parseDiary(x.note);
  $('wx').textContent = x.wx ? `${x.wx.label}　${x.wx.max ?? '—'}℃ / ${x.wx.min ?? '—'}℃` : '天気はまだ取得していません';
  $('parsed').textContent = x.note?.trim() ? `気分 ${p.mood || '—'}　${p.tags.join('、')}` : '';
  $('send').href = o.url; $('path').textContent = o.path; $('pv').textContent = o.data;
  run('noted', cur);
  $('send').textContent = !o.fresh ? 'もう一度送る' : o.append && x.sent ? 'Obsidianに追記する' : 'Obsidianに送る';
}
for (const k of ['wake', 'sleep', 'note']) $(k).addEventListener('input', e => {
  const x = st.day(cur); if (k === 'note') diary.typed(cur, x.note || '', $(k).value, e.inputType);
  x[k] = $(k).value; if (!st.save()) $('msg').textContent = FULL; refresh();
});
$('prev').onclick = () => { cur = shift(cur, -1); logView(); };
$('next').onclick = () => { if (cur < today()) { cur = shift(cur, 1); logView(); } };
function sent(d) { st.day(d).sent = target(d).text; st.save(); }
$('send').onclick = e => {
  // 以前の版で送った日記を空の記録で消さないための確認
  const o = target(cur);
  if (o.append && !o.fresh && !confirm('新しい内容はありません。この日の全文を、ノートの最後にもう一度書き足しますか？')) return e.preventDefault();
  if (!o.append && cur < S().since && !S().days[cur]?.sent && !confirm(`Obsidianの ${target(cur).path} を、この内容で置き換えます。前に送った日記があれば消えます。送りますか？`)) return e.preventDefault();
  sent(cur); $('msg').textContent = 'Obsidianを開いています。開かないときは「書き込まれる中身」から送信リンクをコピーしてください。'; setTimeout(refresh, 800);
};
async function copy(t, ok) { try { await navigator.clipboard.writeText(t); $('msg').textContent = ok; } catch { $('msg').textContent = 'コピーできませんでした。中身を長押しして選んでください。'; } }
$('cpUrl').onclick = () => copy(target(cur).url, '送信リンクをコピーしました。Safariのアドレス欄に貼って開いてください。');
$('cpMd').onclick = () => copy(target(cur).data, '中身をコピーしました。');
$('paste').onclick = async () => {
  try {
    const t = await navigator.clipboard.readText(), old = $('note').value.trim();
    if (!t.trim() || old && old !== t.trim() && !confirm('いまの日記を、コピーした文章で置き換えますか？')) return;
    diary.keep(cur, $('note').value); if (putNote(cur, t)) $('msg').textContent = '貼り付けました。';
  } catch { $('msg').textContent = '貼り付けできませんでした。欄を長押しして「ペースト」を選んでください。'; }
};
async function getWx(d, again) {
  const show = t => { if (view === 'home') $('hWx').textContent = t; else if (d === cur) $('wx').textContent = t; };
  show('天気を取得中…');
  try { const w = await weather(d, again); st.day(d).wx = w; st.save(); if (view === 'home') home(); else if (view === 'log' && d === cur) refresh(); } catch (e) { show(e.message); }
}
$('wxBtn').onclick = () => getWx(cur);
$('hWx').onclick = () => getWx(realDay(), true);   // ホームの天気を押した時だけ、場所を測り直す
function autoWx(d) { if (!place()) return; const w = S().days[d]?.wx; if (!(w && Date.now() - w.at < 3 * 3600e3)) getWx(d); }
function calendar() {
  const [y, m] = cur.split('-').map(Number), n = new Date(y, m, 0).getDate(), t = today(), out = [];
  $('calT').textContent = `${y}年${m}月`;
  for (const w of '日月火水木金土') out.push(Object.assign(document.createElement('span'), { textContent: w }));
  for (let i = 0; i < new Date(y, m - 1, 1).getDay(); i++) out.push(document.createElement('i'));
  for (let i = 1; i <= n; i++) {
    const d = `${cur.slice(0, 8)}${String(i).padStart(2, '0')}`, b = document.createElement('button'), v = st.total(d);
    b.type = 'button'; b.textContent = i; b.disabled = d > t; b.classList.toggle('now', d === t); b.classList.toggle('sel', d === cur);
    b.style.setProperty('--v', v ? Math.min(1, .25 + v / 240) : st.hasData(d) ? .15 : 0);
    b.setAttribute('aria-label', `${label(d)} ${v ? hm(v) : '記録なし'}`);
    b.onclick = () => { cur = d; logView(); scrollTo(0, 0); }; out.push(b);
  }
  $('cal').replaceChildren(...out);
}

/* ---- 設定 ---- */
function settings() {
  $('looks').replaceChildren(...LOOKS.map(l => { const b = button('', l.name, () => { if (l !== LOOK) wear(l.id); }); b.style.setProperty('--kc', l.color); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', l === LOOK); return b; }));
  $('mode').checked = S().mode === 'append';
  $('kindSet').replaceChildren(...Object.entries(BASE_KINDS).map(([k, o]) => {
    const row = el('div'), n = el('input'), g = el('input'), h = el('label', '', '週'); row.style.setProperty('--c', o.bar);
    n.type = 'text'; n.maxLength = 6; n.value = S().names[k] ?? o.name; n.placeholder = '（使わない）'; n.setAttribute('aria-label', `${o.name || '4つ目の種類'}の名前`);
    g.type = 'number'; g.min = 0; g.max = 100; g.step = .5; g.inputMode = 'decimal'; g.value = (S().goals[k] || 0) / 60; g.setAttribute('aria-label', `${o.name || '4つ目の種類'}の週の目標（時間）`);
    n.oninput = () => { S().names[k] = n.value.trim(); st.applyNames(); st.save(); };
    g.oninput = () => { S().goals[k] = Math.max(0, Math.round(Number(g.value) * 60) || 0); st.save(); };
    h.append(g, '時間'); row.append(el('i'), n, h); return row;
  }));
  sound.show(); clips.setup(); { const more = run('setup', api); $('musicSet').replaceChildren(...(more.length ? [el('h2', '', '音楽'), ...more] : [])); }
  $('myLines').value = S().myLines; $('vault').value = S().vault; $('tpl').value = S().tpl; syncSet(); patentSet();
  $('features').replaceChildren(...ALL.map(f => {
    const l = el('label'), c = el('input'), t = el('span', '', f.name); c.type = 'checkbox'; c.checked = on(f); t.append(el('small', '', f.note));
    c.onchange = () => { S().off = S().off.filter(x => x !== f.id); if (!c.checked) S().off.push(f.id); st.save(); run('home', today(), api); if (f.setup || f.id === 'patent') settings(); if (f.id === 'sync') { syncSet(); sync.now(); } }; l.append(t, c); return l;
  }));
}
$('myLines').oninput = () => { S().myLines = $('myLines').value; st.save(); };
$('mode').onchange = () => { S().mode = $('mode').checked ? 'append' : 'over'; st.save(); };
for (const k of ['vault', 'tpl']) $(k).addEventListener('input', () => { S()[k] = $(k).value; st.save(); });
const readJson = async i => { const f = i.files[0]; i.value = ''; return f ? JSON.parse(await f.text()) : null; };
$('pack').onchange = async e => {
  try {
    const p = await readJson(e.target); if (!p) return;
    if (!ch.checkPack(p)) throw 0;
    await ch.install(p); clips.refresh(); navigator.storage?.persist?.(); $('packMsg').textContent = '着せ替えました。';
  } catch { $('packMsg').textContent = '読み込めませんでした。着せ替えファイル（.json）を選んでください。'; }
};
$('packReset').onclick = async () => { if (confirm('着せ替えを外しますか？ もう一度使うには、ファイルを読み込み直します。')) { await ch.reset(); clips.refresh(); $('packMsg').textContent = '外しました。'; } };
$('bkOut').onclick = async () => {
  const f = new File([JSON.stringify(S())], `kiroku-${today()}.json`, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    S().backupAt = Date.now(); st.save(); $('bkMsg').textContent = '書き出しました。';
  } catch (e) { if (e.name !== 'AbortError') $('bkMsg').textContent = '書き出せませんでした。'; }
};
$('bkIn').onchange = async e => {
  try {
    const b = await readJson(e.target); if (!b) return;
    if (!st.valid(b)) throw 0;
    if (!confirm(sync.on() ? 'バックアップを読み込みますか？ 同期しているので、置き換えではなく、同期ずみの記録と合わさります。' : 'いまの記録を、バックアップの内容で置き換えますか？')) return;
    if (!st.replaceAll(b)) throw 0; await sync.forget();
    settings(); $('bkMsg').textContent = '読み込みました。';
  } catch { $('bkMsg').textContent = '読み込めませんでした。書き出したファイルを選んでください。'; }
};

/* ---- 起動 ---- */
for (const b of $('nav').children) b.onclick = () => go(b.dataset.go);
let seen = today();
setInterval(() => { if (view === 'home' && drawn !== realDay() && !document.hidden) home(); }, 20000);   // 開いたまま0時を過ぎた時
// ホーム画面アプリは閉じずに残り、更新しても古い画面のままになる。戻ってきた時に公開日時を見て、変わっていたら開き直す（入力の途中では開き直さない）
const stamp0 = () => fetch('./', { method: 'HEAD', cache: 'no-store' }).then(r => r.ok ? r.headers.get('last-modified') : null).catch(() => null);
// 控えから開いている時（sw.js が働いている時）は、新しい版を集め終えたかを sw.js に聞く。まだの時は公開日時を直に見比べる
let release = null, stale = false, touched = false;
addEventListener('pointerdown', () => { touched = true; }, { capture: true, once: true });
const ask = sw => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data === true); sw.postMessage('update', [c.port2]); });
async function newer() {
  const sw = navigator.serviceWorker?.controller; if (sw) return stale ||= await ask(sw);
  const t = await stamp0(); if (!release) { release = t; return false; } return !!t && t !== release;
}
const idle = () => !document.hidden && (view === 'home' || view === 'timer') && !document.querySelector('dialog[open]');
async function fresh() { if ((view === 'home' || view === 'timer') && await newer() && idle()) location.reload(); }
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) fresh();
  if (document.hidden) return;
  if (view === 'timer') { tick(); awake(!S().running?.pausedAt); }
  else if (view === 'home') home();
  else if (view === 'plan') { if (!$('item').open) plan.show(); plan.refresh(); }
  else if (view === 'review') rv.render();
  else if (view === 'log' && seen !== today()) go('log');
  seen = today();
});
for (let i = 0; i < 9; i++) { const m = document.createElement('i'); m.style.cssText = `left:${8 + i * 11}%;animation-duration:${11 + i * 5 % 9}s;animation-delay:-${i * 3.1}s`; $('motes').append(m); }
const dock = new ResizeObserver(es => { for (const e of es) if (e.target.offsetHeight) document.documentElement.style.setProperty('--dock', `${e.target.offsetHeight}px`); });
for (const d of document.querySelectorAll('.dock')) dock.observe(d);
LOOK.init?.({ today }); for (const e of document.querySelectorAll('[data-who]')) e.textContent = LOOK.who;
rose.build($('rose').querySelector('svg'));
rv.init(api); plan.init(api); $('toReview').onclick = () => go('review');
setKind(kind); setGoal(Number(S().last.goal) || 0);
// iOSのホーム画面アプリは、画面がステータスバーの分だけ短くなり、下に描けない帯が残ることがある。帯が下の余白を兼ねるので、余白を二重に取らない
const strip = () => { const gap = (navigator.standalone || matchMedia('(display-mode:standalone)').matches) && innerHeight > innerWidth ? screen.height - innerHeight : 0; document.documentElement.classList.toggle('strip', gap > 20 && gap < 80); };
// iOSのホーム画面アプリは、向きを変えた後に画面全体が上下にずれたまま戻らないことがある。大きさが落ち着くまで何度か測り直し、ずれを戻す。文字の入力中と拡大中は触らない
const reframe = () => {
  strip();
  if (document.activeElement?.matches('input,textarea,select') || (window.visualViewport?.scale ?? 1) !== 1) return;
  scrollTo(0, view === 'home' || view === 'timer' ? 0 : scrollY);
};
let reframing = []; const turned = () => { reframing.forEach(clearTimeout); reframing = [0, 60, 200, 500, 1000].map(t => setTimeout(reframe, t)); };
strip(); addEventListener('resize', strip); addEventListener('pageshow', turned); addEventListener('orientationchange', turned); matchMedia('(orientation:landscape)').addEventListener('change', turned);
document.addEventListener('visibilitychange', () => { if (!document.hidden) turned(); });
// 記録と文字の画面を先に出し、大きい絵・動く絵・音は後から入れる（読み終わるのを待たない）
st.save(); const art = ch.load(); sound.init(art); movie.init();
S().running ? openTimer() : go('home');
art.then(() => {
  if (view === 'home') { if (document.body.dataset.figure === 'none') home(); } else if (view === 'review') rv.render();
  return clips.init();
}).then(() => { if (view === 'setup') clips.setup(); }).catch(e => console.error('絵', e));
// 同期でほかの端末の記録が入った時、いまの画面を描き直す
const redraw = () => {
  if (view === 'home') home(); else if (view === 'plan') plan.show(); else if (view === 'review') rv.render(); else if (view === 'setup') settings();
  else if (view === 'log') { const m = $('msg').textContent; logView(); $('msg').textContent = m; }
};
sync.init(redraw); feed.init(redraw);
// 新しい版を裏で確かめる。開いてすぐ、まだどこにも触れていない時だけ、その場で開き直す（触れた後は、次に戻ってきた時か開いた時）
newer().then(y => { if (y && !touched && view === 'home' && idle()) location.reload(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
