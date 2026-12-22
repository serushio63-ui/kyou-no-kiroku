// キャラクターの表示。素体に目・口・頬を重ねて表情を作り、ポーズは動きで付ける。
// 絵が無いとき・タイマー中・設定で選んだときは、全身のちびキャラ（chibi.js）を出す。
import { chibi } from './chibi.js';
import { S } from './store.js';
const FACES = {
  normal: [], joy: ['eyes_smile', 'blush'], wink: ['eyes_wink'], calm: ['mouth_smile'], shy: ['eyes_half', 'mouth_smile', 'blush'],
  sleepy: ['eyes_half', 'mouth_o'], rest: ['eyes_closed', 'mouth_smile'], wow: ['mouth_o', 'blush'],
};
const FULL = { joy: 'cheer', wow: 'skip', wink: 'skip', sleepy: 'sleep', rest: 'sleep' };
const NAMES = ['mouth_smile', 'mouth_o', 'blush', 'eyes_half', 'eyes_wink', 'eyes_smile', 'eyes_closed'];
const $ = id => document.getElementById(id);
const img = {}; let now = [], blinking, art = false, shown = '';

const db = () => new Promise((ok, ng) => { const r = indexedDB.open('kiroku-pack', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ng) => { const t = d.transaction('p', mode), r = f(t.objectStore('p')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); ng(t.error); }; }); };

const isImg = s => typeof s === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s);
export function checkPack(p) {
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  return p?.format === 'kiroku-pack' && nums(p.size, 2) && nums(p.face, 4) && isImg(p.base) && isImg(p.bg) && NAMES.every(k => isImg(p.layers?.[k]));
}
function draw(p) {
  art = !!p; look();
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
function show(list) { for (const k of NAMES) img[k]?.classList.toggle('off', !list.includes(k)); }
export function look() { document.body.dataset.figure = document.body.dataset.view === 'timer' || !art || S.look === 'chibi' ? 'chibi' : 'art'; }
export function full(pose) { if (pose !== shown) { shown = pose; $('chibi').innerHTML = chibi(pose); } }
export function face(name) {
  if (document.body.dataset.view !== 'timer') full(FULL[name] || 'stand');
  clearTimeout(blinking); now = FACES[name] || []; show(now); blinkLater(); }
const wait = ms => new Promise(r => { blinking = setTimeout(r, ms); });
async function blinkLater() {
  await wait(2600 + Math.random() * 3800);
  if (!now.some(k => k.startsWith('eyes_') && k !== 'eyes_half')) {
    const rest = now.filter(k => !k.startsWith('eyes_'));
    show([...rest, 'eyes_half']); await wait(55); show([...rest, 'eyes_closed']); await wait(95); show([...rest, 'eyes_half']); await wait(55); show(now);
  }
  blinkLater();
}
export function pose(name = 'normal', once) {
  $('chara').className = name;
  if (once) for (const c of [$('chara'), $('chibi')]) { c.classList.remove(once); void c.offsetWidth; c.classList.add(once); setTimeout(() => c.classList.remove(once), 950); }
}
export async function load() { let p; try { p = await tx('readonly', s => s.get('pack')); } catch {} draw(checkPack(p) ? p : null); }
export async function install(p) { await tx('readwrite', s => s.put(p, 'pack')); draw(p); }
export async function reset() { await tx('readwrite', s => s.delete('pack')); draw(null); }
