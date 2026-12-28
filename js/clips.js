// 動く絵：利用者が選んだ短い動画を、左の顔（待っている時・話している時）と、場面のカットインに使う。音は鳴らさない（声は sound.js）。
// ファイルは端末の中だけに置く（置き場所は sound.js と同じ、見た目ごとに別）。リポジトリにもバックアップにも入れない。
// 顔は、背景が透明な動く絵（WebP）なら、切り抜きのまま肩まで大きく出す。服ちがい（clip-idle-jersey.webp など）は、選んだ服に合わせる。選んだ服の動く絵が無ければ着せ替えの絵のまま、「おまかせ」なら開くたびに入れ替わる。
// まとめて読み込む時は名前で振り分ける：clip-idle.mp4 / clip-talk.mp4 / clip-start.mp4 … と、voice-tap-1.m4a のような声、声の字幕 voice-lines.json。
import { $, el, button } from './ui.js';
import { LOOK } from './looks/index.js';
import { tx, addVoice, addCaptions } from './sound.js';
const CLIP = { idle: '顔：待っている時（瞬き）', talk: '顔：話している時（口の動き）', start: 'カットイン：始めた時', goal: 'カットイン：めやすの時間', done: 'カットイン：記録できた時' };
const WEAR = { cardigan: 'カーディガン', jersey: 'ジャージ', casual: '私服' };
for (const [w, n] of Object.entries(WEAR)) { CLIP[`idle-${w}`] = `顔：待っている時（${n}）`; CLIP[`talk-${w}`] = `顔：話している時（${n}）`; }
const MAX = 30e6, LONG = 6000, still = matchMedia('(prefers-reduced-motion:reduce)');
const files = {}, urls = {}, slot = k => `${LOOK.id}/clip-${k}`, can = () => !!LOOK.art?.bust;
let face, pics = {}, wear = '', cut, talking, ending;
const video = () => { const e = document.createElement('video'); e.muted = e.playsInline = true; e.setAttribute('playsinline', ''); e.setAttribute('muted', ''); e.setAttribute('aria-hidden', 'true'); e.preload = 'auto'; return e; };
const say = t => { $('cMsg').textContent = t; };
function set(k, f) { if (urls[k]) URL.revokeObjectURL(urls[k]); delete urls[k]; delete files[k]; if (f) { files[k] = f; urls[k] = URL.createObjectURL(new Blob([f.buf], { type: f.type })); } }

/* ---- 左の顔 ---- */
function drop() { face?.remove(); for (const e of Object.values(pics)) e.remove(); pics = {}; face = null; }
// 選んだ服の動く絵。{ id, name } → '-jersey' など（制服は ''）。おまかせなら null
const chosen = () => { const o = LOOK.art.clip?.(); return !o ? null : o.id === 'uni' ? '' : `-${Object.keys(WEAR).find(w => w === o.id || WEAR[w] === o.name) || o.id}`; };
function show(k) {
  const own = can() ? chosen() : null; if (own !== null) wear = own; else if (wear && !urls[`idle${wear}`]) change();
  const img = can() && LOOK.art.bust(), key = [k + wear, 'idle' + wear, ...(own === null ? [k, 'idle'] : [])].find(x => urls[x]), src = !still.matches && urls[key]; if (!img) return;
  if (!src || img.hidden) { drop(); img.classList.remove('under'); return; }
  const pic = isPic(files[key]), was = face;
  if (pic) {
    // 待っている時と話している時の絵を両方重ねておき、見せるほうだけ替える（読み直すと一瞬消える）
    for (const x of new Set([key, 'idle' + wear, 'talk' + wear])) if (isPic(files[x]) && pics[x]?.src !== urls[x]) { pics[x]?.remove(); const e = pics[x] = el('img'); e.alt = ''; e.draggable = false; e.src = urls[x]; e.onclick = () => img.click(); }
    face = pics[key];
    for (const [x, e] of Object.entries(pics)) { if (!urls[x] || x !== key && x.slice(4) !== wear) { e.remove(); delete pics[x]; continue; } e.className = `bust cut ${e === face ? 'live' : 'under'}`; if (!e.isConnected) img.after(e); }
    if (was && was !== face && was.tagName !== 'IMG') was.remove();
    img.classList.add('under'); return;
  }
  if (face?.tagName !== 'VIDEO') { drop(); face = video(); face.loop = true; face.className = 'bust live'; face.onclick = () => img.click(); }
  if (!face.isConnected) img.after(face);
  img.classList.add('under'); if (face.src !== src) face.src = src;
  if (!document.hidden) face.play().catch(() => {});
}
// 服を選び直す。基本の制服は2倍出やすく、直前と同じ服は続けない
function change() { const a = ['', '', ...Object.keys(WEAR).map(w => `-${w}`)].filter(w => urls[`idle${w}`]), b = a.filter(w => w !== wear), c = b.length ? b : a; wear = c.length ? c[Math.floor(Math.random() * c.length)] : ''; }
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
const isPic = f => !!f && /^image\//.test(f.type), kind = f => f.type || (/\.webp$/i.test(f.name) ? 'image/webp' : 'video/mp4');
// 動画は、大きさが分かれば開けたとみなす（iPhoneは、再生するまで絵の読み込みを終えたと知らせないことがある）。返事が無い時は、中身の印で決める
const opens = async f => {
  if (isPic(f)) return createImageBitmap(f).then(b => { b.close(); return true; }, () => false);
  const once = () => new Promise(ok => { const u = URL.createObjectURL(f), e = video(), end = r => { clearTimeout(t); e.onerror = e.onloadedmetadata = null; e.removeAttribute('src'); e.load(); URL.revokeObjectURL(u); ok(r); }, t = setTimeout(() => end(null), 5000); e.onloadedmetadata = () => end(e.videoWidth > 0); e.onerror = () => end(false); e.src = u; e.load(); });
  let r = await once(); if (r === false) r = await once(); return r ?? /^ftyp/.test(new TextDecoder('latin1').decode(await f.slice(4, 8).arrayBuffer()));
};
async function put(k, f) {
  if (f.size > MAX) return false;
  const o = { name: f.name, type: kind(f), buf: await f.arrayBuffer() };   // 先に全部読む（iCloudから届く途中の物を、開けないと決めない）
  if (isPic(o) && !/^(idle|talk)/.test(k) || !await opens(new Blob([o.buf], { type: o.type }))) return false;
  await tx('readwrite', s => s.put(o, slot(k))); navigator.storage?.persist?.(); set(k, o); return true;
}
async function take(list, only) {
  say('確かめています…'); let n = 0; const bad = [];
  for (const f of list) {
    const m = f.name.match(/^(clip|voice)-([a-z]+)(?:-([a-z]+))?/i), k = only || (m?.[1].toLowerCase() === 'clip' && m[3] ? `${m[2]}-${m[3]}` : m?.[2]);
    try { if (!only && /^voice-.*\.json$/i.test(f.name)) { if (await addCaptions(f)) n++; else bad.push(f.name); } else if (only || m?.[1].toLowerCase() === 'clip' ? CLIP[k] && await put(k, f) : m && await addVoice(k, f)) n++; else bad.push(f.name); } catch { bad.push(f.name); }
  }
  say(`${n}件を入れました。${bad.length ? `入れられなかったもの：${bad.join('、')}` : ''}`); setup(); show('idle');
}
const pick = (text, name, go, many) => { const l = el('label', many ? 'ghost file' : 'text file', text), i = el('input'); i.type = 'file'; i.accept = many ? 'image/webp,video/*,audio/*,.webp,.mp4,.mov,.m4a,.mp3,.wav,.json,application/json' : 'video/*,image/webp,.webp'; i.multiple = !!many; i.setAttribute('aria-label', name); i.onchange = () => { const a = [...i.files]; i.value = ''; if (a.length) go(a); }; l.append(i); return l; };
export function setup() {
  $('clipSet').hidden = !can(); if (!can()) return;
  const u = el('ul', 'sounds');
  for (const [k, name] of Object.entries(CLIP)) {
    if (k.includes('-') && !files[k]) continue;   // 服ちがいは、入れた物だけ並べる
    const li = el('li'), t = el('span', '', name); li.dataset.clip = k; li.append(t);
    if (files[k]) { t.append(el('small', '', files[k].name)); const x = button('text', '外す', async () => { if (!confirm(`「${name}」を外しますか？`)) return; await tx('readwrite', s => s.delete(slot(k))); set(k); setup(); show('idle'); say('外しました。'); }); x.setAttribute('aria-label', `${name}を外す`); li.append(x); }
    li.append(pick(files[k] ? '替える' : '選ぶ', `${name}の絵を選ぶ`, a => take(a.slice(0, 1), k))); u.append(li);
  }
  $('clips').replaceChildren(pick('まとめて読み込む', '動く絵と声をまとめて選ぶ', a => take(a), true), u);
}
export async function init() {
  if (!can()) return;
  // 服を選ぶ小窓（looks/）へ、入っている服ちがいを教え、選び直した時に描き直す
  LOOK.art.clips = () => Object.entries(WEAR).filter(([w]) => urls[`idle-${w}`]).map(([id, name]) => ({ id, name, src: isPic(files[`idle-${id}`]) ? urls[`idle-${id}`] : '' }));
  LOOK.art.dressed = () => { if (chosen() === null) change(); show('idle'); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { face?.pause?.(); stop(); } else { change(); show('idle'); } });
  // いま着ている服の顔を先に読み、残りは後から入れる
  const read = async k => { try { const f = await tx('readonly', s => s.get(slot(k))); if (f?.buf) set(k, f); } catch {} }, w = chosen(), first = w === null ? [] : [`idle${w}`];
  for (const k of first) { await read(k); show('idle'); }
  for (const k of Object.keys(CLIP)) if (!first.includes(k)) await read(k);
  change(); show('idle');
}
export const refresh = () => show('idle');
