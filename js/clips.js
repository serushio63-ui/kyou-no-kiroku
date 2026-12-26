// 動く絵：利用者が選んだ短い動画を、左の顔（待っている時・話している時）と、場面のカットインに使う。音は鳴らさない（声は sound.js）。
// ファイルは端末の中だけに置く（置き場所は sound.js と同じ、見た目ごとに別）。リポジトリにもバックアップにも入れない。
// まとめて読み込む時は名前で振り分ける：clip-idle.mp4 / clip-talk.mp4 / clip-start.mp4 … と、voice-tap-1.m4a のような声、声の字幕 voice-lines.json。
import { $, el, button } from './ui.js';
import { LOOK } from './looks/index.js';
import { tx, addVoice, addCaptions } from './sound.js';
const CLIP = { idle: '顔：待っている時（瞬き）', talk: '顔：話している時（口の動き）', start: 'カットイン：始めた時', goal: 'カットイン：めやすの時間', done: 'カットイン：記録できた時' };
const MAX = 30e6, LONG = 6000, still = matchMedia('(prefers-reduced-motion:reduce)');
const files = {}, urls = {}, slot = k => `${LOOK.id}/clip-${k}`, can = () => !!LOOK.art?.bust;
let face, cut, talking, ending;
const video = () => { const e = document.createElement('video'); e.muted = e.playsInline = true; e.setAttribute('playsinline', ''); e.setAttribute('muted', ''); e.setAttribute('aria-hidden', 'true'); e.preload = 'auto'; return e; };
const say = t => { $('cMsg').textContent = t; };
function set(k, f) { if (urls[k]) URL.revokeObjectURL(urls[k]); delete urls[k]; delete files[k]; if (f) { files[k] = f; urls[k] = URL.createObjectURL(new Blob([f.buf], { type: f.type })); } }

/* ---- 左の顔 ---- */
function show(k) {
  const img = can() && LOOK.art.bust(), src = !still.matches && (urls[k] || urls.idle); if (!img) return;
  if (!src || img.hidden) { face?.remove(); img.classList.remove('under'); return; }
  if (!face) { face = video(); face.loop = true; face.className = 'bust live'; face.onclick = () => img.click(); }
  if (!face.isConnected) img.after(face);
  img.classList.add('under'); if (face.src !== src) face.src = src;
  if (!document.hidden) face.play().catch(() => {});
}
// せりふが出た時：声があればその長さ、無ければ字数に合わせて口を動かす
export function talk(text, ms) { clearTimeout(talking); show('talk'); talking = setTimeout(() => show('idle'), ms || Math.min(6000, 900 + text.length * 110)); }
/* ---- カットイン。動画があれば true を返し、着せ替えの絵のカットインは出さない ---- */
export function flash(k) {
  if (!can() || !urls[k] || still.matches) return false;
  stop(); cut = video(); cut.src = urls[k]; cut.onended = cut.onerror = stop;
  const box = el('div'); box.id = 'clipCut'; box.onclick = stop; box.append(cut); document.body.append(box);
  ending = setTimeout(stop, LONG); cut.play().catch(stop); return true;
}
function stop() { clearTimeout(ending); $('clipCut')?.remove(); cut = null; }

/* ---- 設定画面 ---- */
const opens = f => new Promise(ok => { const u = URL.createObjectURL(f), e = video(), end = r => { clearTimeout(t); e.removeAttribute('src'); URL.revokeObjectURL(u); ok(r); }, t = setTimeout(() => end(false), 8000); e.onloadeddata = () => end(e.videoWidth > 0); e.onerror = () => end(false); e.src = u; e.load(); });
async function put(k, f) {
  if (f.size > MAX || !await opens(f)) return false;
  const o = { name: f.name, type: f.type || 'video/mp4', buf: await f.arrayBuffer() };
  await tx('readwrite', s => s.put(o, slot(k))); navigator.storage?.persist?.(); set(k, o); return true;
}
async function take(list, only) {
  say('確かめています…'); let n = 0; const bad = [];
  for (const f of list) {
    const m = f.name.match(/^(clip|voice)-([a-z]+)/i), k = only || m?.[2];
    try { if (!only && /^voice-.*\.json$/i.test(f.name)) { if (await addCaptions(f)) n++; else bad.push(f.name); } else if (only || m?.[1].toLowerCase() === 'clip' ? CLIP[k] && await put(k, f) : m && await addVoice(k, f)) n++; else bad.push(f.name); } catch { bad.push(f.name); }
  }
  say(`${n}件を入れました。${bad.length ? `入れられなかったもの：${bad.join('、')}` : ''}`); setup(); show('idle');
}
const pick = (text, name, go, many) => { const l = el('label', many ? 'ghost file' : 'text file', text), i = el('input'); i.type = 'file'; i.accept = many ? 'video/*,audio/*,.mp4,.mov,.m4a,.mp3,.wav,.json,application/json' : 'video/*'; i.multiple = !!many; i.setAttribute('aria-label', name); i.onchange = () => { const a = [...i.files]; i.value = ''; if (a.length) go(a); }; l.append(i); return l; };
export function setup() {
  $('clipSet').hidden = !can(); if (!can()) return;
  const u = el('ul', 'sounds');
  for (const [k, name] of Object.entries(CLIP)) {
    const li = el('li'), t = el('span', '', name); li.dataset.clip = k; li.append(t);
    if (files[k]) { t.append(el('small', '', files[k].name)); const x = button('text', '外す', async () => { if (!confirm(`「${name}」を外しますか？`)) return; await tx('readwrite', s => s.delete(slot(k))); set(k); setup(); show('idle'); say('外しました。'); }); x.setAttribute('aria-label', `${name}を外す`); li.append(x); }
    li.append(pick(files[k] ? '替える' : '選ぶ', `${name}の動画を選ぶ`, a => take(a.slice(0, 1), k))); u.append(li);
  }
  $('clips').replaceChildren(pick('まとめて読み込む', '動く絵と声をまとめて選ぶ', a => take(a), true), u);
}
export async function init() {
  if (!can()) return;
  try { for (const k of Object.keys(CLIP)) { const f = await tx('readonly', s => s.get(slot(k))); if (f?.buf) set(k, f); } } catch {}
  document.addEventListener('visibilitychange', () => { if (document.hidden) { face?.pause(); stop(); } else show('idle'); });
  show('idle');
}
export const refresh = () => show('idle');
