// 音：利用者が選んだ音声ファイルを、BGMと場面ごとの声として鳴らす。ファイルは端末の中（IndexedDB）だけに置き、リポジトリにもバックアップにも入れない。
// 場面を足す時は VOICE に1行（key は say() に渡しているせりふの key）。設定は localStorage の kiroku-sound。
import { $, el, button } from './ui.js';
import { S } from './store.js';
import { LOOK } from './looks/index.js';
const BGM = { home: 'ホーム', timer: 'タイマー中' };
const VOICE = { tap: '話しかけた時', start: '始めた時', pause: 'ひと休みの時', goal: 'めやすの時間', done: '記録できた時', taskDone: 'やることを終えた時', wake: '起きた時', sleep: '寝る時' };
const MAX = 40e6, KEY = 'kiroku-sound', set = { on: true, bgm: .35, voice: .9, mix: .5 };
try { Object.assign(set, JSON.parse(localStorage.getItem(KEY))); } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch {} };

/* ---- 置き場所：`見た目/bgm-home` のような名前で [{ name, type, buf }] ---- */
const files = {}, slot = k => `${LOOK.id}/${k}`;
const db = () => new Promise((ok, ng) => { const r = indexedDB.open('kiroku-sound', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
export const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ng) => { const t = d.transaction('s', mode), r = f(t.objectStore('s')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); ng(t.error); }; }); };
const has = k => files[k]?.length;

/* ---- 鳴らす。iOSは最初に画面へ触れるまで音を出せない ---- */
let ctx, bgmGain, voiceGain, player, url, scene = '', playing = '', turn = 0, speaking, last;
function ready() {
  if (ctx) return ctx;
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {}   // 消音スイッチに従い、ほかのアプリの音楽を止めない
  ctx = new (window.AudioContext || window.webkitAudioContext)(); bgmGain = ctx.createGain(); voiceGain = ctx.createGain(); bgmGain.connect(ctx.destination); voiceGain.connect(ctx.destination);
  player = new Audio(); ctx.createMediaElementSource(player).connect(bgmGain); player.onended = () => { turn++; track(); }; volume(); return ctx;
}
function volume() { if (ctx) { bgmGain.gain.value = set.bgm; voiceGain.gain.value = set.voice; } }
function track() {
  const list = files[`bgm-${playing}`]; if (!list?.length) return;
  const f = list[turn % list.length]; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([f.buf], { type: f.type }));
  player.loop = list.length === 1; player.src = url; player.play().catch(() => {});
}
// いまの場面に合うBGMにする。音楽アプリと一緒に始めたら、次にふつうに始めるまでBGMは鳴らさない。同じ曲なら続ける
function bgm() {
  const want = set.on && !S.last.music && !document.hidden && has(`bgm-${scene}`) ? scene : '';
  if (!want) { playing = ''; player?.pause(); return; }
  if (!ctx) return;
  if (want !== playing) { playing = want; turn = 0; track(); } else if (player.paused) player.play().catch(() => {});
}
export function at(view) { scene = view === 'timer' ? 'timer' : 'home'; bgm(); }
// 声の字幕：{ 声のファイル名（拡張子なし）: 文字 }。begin(秒) が false を返したら鳴らさない（画面の文字と食い違うため）
let caps = {};
const cap = f => caps[f.name.replace(/\.[^.]+$/, '')] || '';
export async function addCaptions(f) {
  const p = JSON.parse(await f.text()), l = p?.format === 'kiroku-captions' && p.lines;
  if (!l || typeof l !== 'object' || !Object.values(l).every(t => typeof t === 'string' && t.length <= 200)) return false;
  await tx('readwrite', s => s.put(l, slot('captions'))); caps = l; if ($('sound').firstChild) show(); return true;
}
// 次に鳴らす声を選ぶ（まだ鳴らさない）。鳴らさない時は null
export function next(keys, always) {
  const k = [keys].flat().map(k => k === 'taskAll' ? 'taskDone' : k).find(k => VOICE[k] && has(k)); if (!k || !set.on || !ctx) return null;
  if (!always && files[k].some(cap) && Math.random() >= set.mix) return null;   // 字幕のある声は文字ごと替わるので、残りは声の無いせりふに譲る
  const list = files[k], pool = list.length > 1 ? list.filter(f => f !== last) : list, f = last = pool[Math.floor(Math.random() * pool.length)];
  return { f, cap: cap(f) };
}
export async function play({ f }, begin) {
  const t = Date.now();
  try {
    await ctx.resume(); f.sound ||= await ctx.decodeAudioData(f.buf.slice(0)); if (Date.now() - t > 1500 || document.hidden) return;   // 遅れた声は鳴らさない
    if (begin?.(f.sound.duration) === false) return;
    try { speaking?.stop(); } catch {}
    speaking = ctx.createBufferSource(); speaking.buffer = f.sound; speaking.connect(voiceGain); speaking.start();
  } catch {}
}
export function voice(keys, show, always) { const v = next(keys, always); if (v) { show?.(v.cap); play(v); } }
export const hush = () => { try { speaking?.stop(); } catch {} };

/* ---- 設定画面 ---- */
const say = t => { $('sMsg').textContent = t; };
async function add(k, input) {
  const picked = [...input.files]; input.value = ''; let bad = 0; const good = [];
  for (const f of picked) {
    try {
      if (f.size > MAX) throw 0;
      const buf = await f.arrayBuffer(), o = { name: f.name, type: f.type || 'audio/mpeg', buf };
      await ready().decodeAudioData(buf.slice(0)); good.push(o);
    } catch { bad++; }
  }
  if (good.length) {
    const next = [...(files[k] || []), ...good];
    try { await tx('readwrite', s => s.put(next.map(({ name, type, buf }) => ({ name, type, buf })), slot(k))); files[k] = next; navigator.storage?.persist?.(); } catch { say('保存できませんでした。iPhoneの空き容量を確かめてください。'); return; }
  }
  say(bad ? `${bad}件は読み込めませんでした。40MBまでの mp3・m4a・wav を選んでください。` : good.length ? '入れました。' : ''); if (k === `bgm-${playing}`) playing = ''; show(); bgm();
}
// まとめて読み込む時の声（clips.js から）。同じ名前のものは入れ替える
export async function addVoice(k, f) {
  if (!VOICE[k] || f.size > MAX) return false;
  const buf = await f.arrayBuffer(); await ready().decodeAudioData(buf.slice(0));
  const next = [...(files[k] || []).filter(o => o.name !== f.name), { name: f.name, type: f.type || 'audio/mpeg', buf }];
  await tx('readwrite', s => s.put(next.map(({ name, type, buf }) => ({ name, type, buf })), slot(k))); files[k] = next; show(); return true;
}
async function clear(k, name) {
  if (!confirm(`「${name}」の音を外しますか？`)) return;
  await tx('readwrite', s => s.delete(slot(k))); delete files[k]; hush(); if (k === `bgm-${playing}`) playing = ''; say('外しました。'); show(); bgm();
}
const row = (k, name) => {
  const li = el('li'), l = el('label', 'text file', has(k) ? '足す' : '選ぶ'), i = el('input'), t = el('span', '', name); i.type = 'file'; i.accept = 'audio/*,.mp3,.m4a,.wav,.aac'; i.multiple = true; i.setAttribute('aria-label', `${name}の音を選ぶ`); i.onchange = () => add(k, i); l.append(i);
  if (has(k)) t.append(el('small', '', files[k].map(f => f.name).join('、'))); li.append(t);
  if (has(k)) { if (VOICE[k]) li.append(button('text', '聞く', () => set.on ? voice(k, say, true) : say('「音を鳴らす」を入れると聞けます。'))); const x = button('text', '外す', () => clear(k, name)); x.setAttribute('aria-label', `${name}の音を外す`); li.append(x); }
  li.append(l); li.dataset.k = k; return li;
};
const slider = (k, name) => { const l = el('label', 'vol', name), i = el('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = set[k]; i.oninput = () => { set[k] = Number(i.value); keep(); volume(); }; l.append(i); return l; };
// 声ありのせりふの割合（字幕のある声だけが対象）
const ratio = () => { const l = slider('mix', '声ありの割合'), i = l.querySelector('input'), o = el('output'), w = () => { o.textContent = `${Math.round(set.mix * 100)}%`; i.setAttribute('aria-valuetext', o.textContent); }; i.addEventListener('input', w); w(); l.append(o); return [l, el('p', 'msg', '残りは、声の無い文字だけのせりふになります。0%なら声は出ず、100%なら声のある場面ではいつも声が出ます。')]; };
export function show() {
  const sw = el('div', 'toggles'), l = el('label'), c = el('input'), list = (o, pre) => { const u = el('ul', 'sounds'); u.append(...Object.entries(o).map(([k, n]) => row(pre + k, n))); return u; };
  c.type = 'checkbox'; c.checked = set.on; c.onchange = () => { set.on = c.checked; keep(); if (!set.on) hush(); bgm(); }; l.append(el('span', '', '音を鳴らす'), c); sw.append(l);
  $('sound').replaceChildren(sw, el('h3', '', 'BGM'), slider('bgm', '音量'), list(BGM, 'bgm-'), el('h3', '', `${LOOK.who}の声`), slider('voice', '音量'), ...(Object.keys(caps).length ? ratio() : []), list(VOICE, ''));
}
export async function init(after) {   // after=先に済ませる読み込み（絵）
  // 触れた時に音を出せるようにする。画面から離れたら止める
  addEventListener('click', () => { if (!set.on || !Object.keys(files).some(has)) return; ready().resume().catch(() => {}); bgm(); }, true);   // 曲は、触れたその場で始めないと断られることがある
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else ctx?.resume().then(bgm).catch(() => {}); bgm(); });
  await after;
  try { for (const k of [...Object.keys(BGM).map(k => `bgm-${k}`), ...Object.keys(VOICE)]) { const v = await tx('readonly', s => s.get(slot(k))); if (Array.isArray(v)) files[k] = v; } caps = await tx('readonly', s => s.get(slot('captions'))) || {}; } catch {}
  if ($('sound').firstChild) show();
}
