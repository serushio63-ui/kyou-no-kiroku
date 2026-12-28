// キャラクターの表示。素体に目・口・頬を重ねて表情を作り、ポーズは動きで付ける。
// 着せ替えファイルに scenes があれば、タイマー中と記録できた時に一枚絵を出す。
import { LOOK, LOOKS, wear } from './looks/index.js';
import { put } from './ui.js';
const FACES = {
  normal: [], joy: ['eyes_smile', 'blush'], wink: ['eyes_wink'], calm: ['mouth_smile'], shy: ['eyes_half', 'mouth_smile', 'blush'],
  sleepy: ['eyes_half', 'mouth_o'], rest: ['eyes_closed', 'mouth_smile'], wow: ['mouth_o', 'blush'],
};
// 一枚絵のほうは目の部品が2つだけなので、近いものに置き換える
const SCENE = { joy: 'eyes_smile', wink: 'eyes_smile', shy: 'eyes_smile', sleepy: 'eyes_closed', rest: 'eyes_closed' }, EYES = ['eyes_closed', 'eyes_smile'];
const NAMES = ['mouth_smile', 'mouth_o', 'blush', 'eyes_half', 'eyes_wink', 'eyes_smile', 'eyes_closed'];
const $ = id => document.getElementById(id);
const KEY = LOOK.pack || 'pack';   // 着せ替えの置き場所は見た目ごとに別
const img = {}, simg = {};
let now = [], eye = '', blinking, cheering, art = false, timer = false, done = '', ready = false, mien = '';   // ready=絵を読み終えた

const db = () => new Promise((ok, ng) => { const r = indexedDB.open('kiroku-pack', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ng) => { const t = d.transaction('p', mode), r = f(t.objectStore('p')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); ng(t.error); }; }); };

const isImg = s => typeof s === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s);
export function checkPack(p) {
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  if (p?.format === 'kiroku-pack' && p.look) return !!LOOKS.find(l => l.id === p.look)?.art?.check(p, isImg);
  return p?.format === 'kiroku-pack' && nums(p.size, 2) && nums(p.face, 4) && isImg(p.base) && isImg(p.bg) && NAMES.every(k => isImg(p.layers?.[k]))
    && (!p.scenes || (t => !t || isImg(t.src) && nums(t.size, 2) && nums(t.focus, 2) && nums(t.face, 4) && EYES.every(k => isImg(t.layers?.[k])))(p.scenes.timer) && (!p.scenes.done || isImg(p.scenes.done.src)));
}
function draw(p) {
  if (LOOK.art) {
    art = timer = !!p; done = p ? LOOK.art.done(p) : ''; $('cheerImg').src = done || 'data:,'; LOOK.art.draw(p); look();
    $('packName').textContent = p ? `いまの子：${p.name || '名前なし'}` : '着せ替えファイルはまだ読み込んでいません。'; return;
  }
  art = !!p; drawScene(p?.scenes?.timer); done = p?.scenes?.done?.src || ''; $('cheerImg').src = done || 'data:,'; look();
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
function drawScene(t) {
  const box = $('scene'); box.replaceChildren(); timer = !!t;
  for (const k of EYES) delete simg[k];
  if (!t) return;
  const [w, h] = t.size, [x, y, fw, fh] = t.face, pc = (a, b) => `${a / b * 100}%`, f = document.createElement('span');
  // focus = [人物の中心の横位置, 頭のてっぺんの縦位置]。時計がこの上に収まる大きさで敷く
  for (const [k, v] of [['--ar', w / h], ['--fx', t.focus[0]], ['--fy', t.focus[1]]]) box.style.setProperty(k, v);
  const add = (src, style) => { const i = new Image(); i.alt = ''; i.src = src; Object.assign(i.style, style); f.append(i); return i; };
  add(t.src, { left: 0, top: 0, width: '100%', height: '100%' });
  for (const k of EYES) simg[k] = add(t.layers[k], { left: pc(x, w), top: pc(y, h), width: pc(fw, w), height: pc(fh, h) });
  box.append(f); showEye(eye);
}
function showEye(e) { for (const k of EYES) simg[k]?.classList.toggle('off', k !== e); }
// 記録できた時の一枚絵。少しすると自分で消える。触っても消える
export function cheer(text) {
  if (!done) return;
  put($('cheerText'), text); $('cheer').hidden = false; clearTimeout(cheering); cheering = setTimeout(uncheer, 5500);
}
export function uncheer() { clearTimeout(cheering); $('cheer').hidden = true; }
function show(list) { for (const k of NAMES) img[k]?.classList.toggle('off', !list.includes(k)); }
export function look() { const t = document.body.dataset.view === 'timer'; document.body.dataset.figure = !ready ? 'wait' : !art ? 'none' : !t ? 'art' : timer ? 'scene' : 'none'; }
export function face(name) {
  mien = name; if (LOOK.art) return LOOK.art.face(name);
  clearTimeout(blinking); now = FACES[name] || []; show(now); eye = SCENE[name] || ''; showEye(eye); blinkLater(); }
const wait = ms => new Promise(r => { blinking = setTimeout(r, ms); });
async function blinkLater() {
  await wait(2600 + Math.random() * 3800);
  if (!now.some(k => k.startsWith('eyes_') && k !== 'eyes_half')) {
    const rest = now.filter(k => !k.startsWith('eyes_'));
    show([...rest, 'eyes_half']); await wait(55); show([...rest, 'eyes_closed']); await wait(95); show([...rest, 'eyes_half']); await wait(55); show(now);
  }
  if (!eye) { showEye('eyes_closed'); await wait(120); showEye(eye); }
  blinkLater();
}
export function pose(name = 'normal', once) {
  $('chara').className = name;
  if (once) { const c = $('chara'); c.classList.remove(once); void c.offsetWidth; c.classList.add(once); setTimeout(() => c.classList.remove(once), 950); }
}
// 絵は大きいので、画面を先に出してから読む。それまでに決まった表情は、絵が入ってから付ける
export async function load() { let p; try { p = await tx('readonly', s => s.get(KEY)); } catch {} ready = true; draw(checkPack(p) ? p : null); if (mien) face(mien); }
// 別の見た目のファイルなら、しまってからその見た目に切り替える
export async function install(p) {
  const to = LOOKS.find(l => l.id === (p.look || 'koishi')); await tx('readwrite', s => s.put(p, to.pack || 'pack')); to.keep?.(p);
  if (to === LOOK && !to.keep) draw(p); else wear(to.id);   // 文字まで入れ替わる見た目は、開き直して反映する
}
export async function reset() { await tx('readwrite', s => s.delete(KEY)); if (LOOK.keep) { LOOK.keep(null); location.reload(); } else draw(null); }
