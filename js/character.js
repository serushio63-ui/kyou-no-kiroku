// キャラクターの表示。素体に目・口・頬を重ねて表情を作り、ポーズは動きで付ける。
// 全身の絵（4方向）はタイマー中と、設定で選んだときのホームに出す。
import { S } from './store.js';
const FACES = {
  normal: [], joy: ['eyes_smile', 'blush'], wink: ['eyes_wink'], calm: ['mouth_smile'], shy: ['eyes_half', 'mouth_smile', 'blush'],
  sleepy: ['eyes_half', 'mouth_o'], rest: ['eyes_closed', 'mouth_smile'], wow: ['mouth_o', 'blush'],
};
// 全身のほうは表情の部品が少ないので、近いものに置き換える
const FULL = { joy: ['eyes_smile'], calm: ['mouth_smile'], shy: ['eyes_smile', 'mouth_smile'], sleepy: ['eyes_closed', 'mouth_smile'], rest: ['eyes_closed', 'mouth_smile'] };
const FNAMES = ['mouth_smile', 'eyes_smile', 'eyes_closed'], VIEWS = ['front', 'left', 'back', 'right'];
const NAMES = ['mouth_smile', 'mouth_o', 'blush', 'eyes_half', 'eyes_wink', 'eyes_smile', 'eyes_closed'];
const $ = id => document.getElementById(id);
const img = {}; const fimg = {}, vimg = {}; let nowFull = [], hasFull = false, walk, turning;
let now = [], blinking, art = false;

const db = () => new Promise((ok, ng) => { const r = indexedDB.open('kiroku-pack', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ng) => { const t = d.transaction('p', mode), r = f(t.objectStore('p')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); ng(t.error); }; }); };

const isImg = s => typeof s === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s);
export function checkPack(p) {
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  return p?.format === 'kiroku-pack' && nums(p.size, 2) && nums(p.face, 4) && isImg(p.base) && isImg(p.bg) && NAMES.every(k => isImg(p.layers?.[k]))
    && (!p.full || nums(p.full.size, 2) && nums(p.full.face, 4) && VIEWS.every(k => isImg(p.full.views?.[k])) && FNAMES.every(k => isImg(p.full.layers?.[k])));
}
function draw(p) {
  art = !!p; hasFull = !!p?.full; drawFull(p?.full); look();
  $('packName').textContent = p ? `いまの子：${p.name || '名前なし'}` : '着せ替えファイルはまだ読み込んでいません。';
  if (!p) { $('body').replaceChildren(); for (const k of NAMES) delete img[k]; $('bg').style.backgroundImage = ''; return; }
  const [w, h] = p.size, [x, y, fw, fh] = p.face, pc = (a, b) => `${a / b * 100}%`, box = $('body');
  box.replaceChildren();
  $('chara').style.aspectRatio = `${w}/${h}`;
  const add = (src, style, cls) => { const i = new Image(); i.alt = ''; i.src = src; i.className = cls; Object.assign(i.style, style); box.append(i); return i; };
  add(p.base, { left: 0, top: 0, width: '100%', height: '100%' }, 'base');
  for (const k of NAMES) img[k] = add(p.layers[k], { left: pc(x, w), top: pc(y, h), width: pc(fw, w), height: pc(fh, h) }, `${k} off`);
  $('bg').style.backgroundImage = p.bg ? `url(${p.bg})` : '';
  show(now);
}
function drawFull(f) {
  const box = $('sprite'); box.replaceChildren();
  for (const o of [fimg, vimg]) for (const k in o) delete o[k];
  if (!f) return;
  const [w, h] = f.size, [x, y, fw, fh] = f.face, pc = (a, b) => `${a / b * 100}%`;
  box.style.aspectRatio = `${w}/${h}`;
  const add = (src, cls, style) => { const i = new Image(); i.alt = ''; i.src = src; i.className = cls; Object.assign(i.style, style); box.append(i); return i; };
  for (const k of VIEWS) vimg[k] = add(f.views[k], 'view-img', { left: 0, top: 0, width: '100%', height: '100%' });
  for (const k of FNAMES) fimg[k] = add(f.layers[k], 'part', { left: pc(x, w), top: pc(y, h), width: pc(fw, w), height: pc(fh, h) });
  turn('front'); showFull(nowFull);
}
function showFull(list) { for (const k of FNAMES) fimg[k]?.classList.toggle('off', !list.includes(k)); }
export function turn(v) { for (const k of VIEWS) vimg[k]?.classList.toggle('off', k !== v); $('sprite').classList.toggle('faced', v === 'front'); }
// タイマー中は、ふらふら歩いたり、立ち止まったりする
export function wander(on) {
  clearTimeout(walk); clearTimeout(turning);
  const s = $('sprite'), at = n => s.style.setProperty('--wx', `${n}px`);
  let x = 0; s.classList.remove('walking'); turn('front'); at(0);
  if (!on || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const stop = () => { s.classList.remove('walking'); turn(Math.random() < .25 ? 'back' : 'front'); walk = setTimeout(step, 9000 + Math.random() * 9000); };
  const step = () => {
    const room = Math.max(20, ($('full').clientWidth - s.clientWidth) / 2), to = x > 0 ? -room * Math.random() : room * (.3 + Math.random() * .7);
    turn(to < x ? 'left' : 'right'); s.classList.add('walking'); s.style.setProperty('--wt', `${Math.max(1.2, Math.abs(to - x) / 26)}s`); at(to);
    walk = setTimeout(stop, Math.max(1.2, Math.abs(to - x) / 26) * 1000); x = to;
  };
  walk = setTimeout(step, 7000);
}
function show(list) { for (const k of NAMES) img[k]?.classList.toggle('off', !list.includes(k)); }
export function look() { document.body.dataset.figure = !art ? 'none' : document.body.dataset.view !== 'timer' && (S.look !== 'full' || !hasFull) ? 'art' : hasFull ? 'full' : 'none'; }
export function face(name) {
  clearTimeout(blinking); now = FACES[name] || []; show(now); nowFull = FULL[name] || []; showFull(nowFull); blinkLater(); }
const wait = ms => new Promise(r => { blinking = setTimeout(r, ms); });
async function blinkLater() {
  await wait(2600 + Math.random() * 3800);
  if (!now.some(k => k.startsWith('eyes_') && k !== 'eyes_half')) {
    const rest = now.filter(k => !k.startsWith('eyes_'));
    show([...rest, 'eyes_half']); await wait(55); show([...rest, 'eyes_closed']); await wait(95); show([...rest, 'eyes_half']); await wait(55); show(now);
  }
  if (!nowFull.some(k => k.startsWith('eyes_'))) { showFull([...nowFull, 'eyes_closed']); await wait(120); showFull(nowFull); }
  blinkLater();
}
export function pose(name = 'normal', once) {
  $('chara').className = name;
  if (document.body.dataset.view !== 'timer') { clearTimeout(turning); turn(name === 'turn' ? 'back' : 'front'); if (name === 'turn') turning = setTimeout(() => turn('front'), 2600); }
  if (once) for (const c of [$('chara'), $('sprite')]) { c.classList.remove(once); void c.offsetWidth; c.classList.add(once); setTimeout(() => c.classList.remove(once), 950); }
}
export async function load() { let p; try { p = await tx('readonly', s => s.get('pack')); } catch {} draw(checkPack(p) ? p : null); }
export async function install(p) { await tx('readwrite', s => s.put(p, 'pack')); draw(p); }
export async function reset() { await tx('readwrite', s => s.delete('pack')); draw(null); }
