// かすみ：黒・白・赤の切り貼り。せりふは kasumi-lines.js、形と色は css/kasumi.css。絵は着せ替えファイルから。
import { $, el, svg, button } from '../ui.js';
import lines from './kasumi-lines.js';
const FACES = { calm: ['normal'], wink: ['joy'], rest: ['joy'], sleepy: ['sad'], shy: ['joy'], flushed: ['shy', 'wow'], wow: ['flushed'], ouch: ['sad'], sad: ['serious'] };   // 絵の無い表情は、近いものに置き換える（どれも無ければ normal）
const PIC = ['normal', 'joy', 'serious', 'sad', 'wow', 'ouch', 'shy', 'flushed'];
const EN = { study: ['勉強', 'STUDY'], read: ['読書', 'READ'], work: ['作業', 'WORK'], move: ['運動', 'MOVE'] };   // 名前を変えた種類には英語を付けない
const WEEK = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
let today, pack = null, bust, now = 'normal', flashing, shown = '';

/* ---- 服装：右はいつも全身（制服か怪盗服）。左の顔は、制服なら制服や私服、怪盗服なら怪盗 ---- */
const WEAR = 'kiroku-kasumi', THIEF = ['thief', 'violet'];   // 着せ替えファイルの outfits のうち、怪盗のもの
let choice = {}; try { choice = JSON.parse(localStorage.getItem(WEAR)) || {}; } catch {}   // { fig: 右, uni: 制服の時の左, thief: 怪盗の時の左 }。uni は auto=季節におまかせ、mix=動く絵の服が開くたびに替わる（動く絵がある時の初期値）、clip:〇〇=動く絵だけの服
if (choice.id) choice = THIEF.includes(choice.id) ? { fig: 'thief', thief: choice.id } : { uni: choice.id };   // 前の形から移す
const outfits = () => pack ? [{ id: 'uni', name: '制服', faces: pack.faces, figure: pack.figure }, ...(pack.outfits || [])] : [];
const thief = () => outfits().find(o => o.id === 'thief' && o.figure), fig = () => choice.fig === 'thief' && thief() ? 'thief' : 'uni';
const closet = () => outfits().filter(o => THIEF.includes(o.id) === (fig() === 'thief'));
// 季節におまかせ：上から順に、当てはまって絵もあるもの。[服, (月, 日, 土日か) => 着るか]
const SEASON = [['kimono', (m, d) => m === 1 && d <= 3], ['beach', (m, d, off) => m >= 6 && m <= 9 && off], ['summer', m => m >= 6 && m <= 9], ['knit', (m, d, off) => (m === 12 || m <= 2) && off], ['coat', m => m === 1], ['scarf', m => m === 12 || m === 2], ['sport', (m, d, off) => off]];
const moving = () => (art.clips?.() || []).filter(c => !closet().some(o => o.id === c.id || o.name === c.name));   // 動く絵だけにある服
function pickId() {
  const id = choice[fig()], all = closet(); if (fig() === 'uni') { if (id === 'auto') return id; if ((!id || id === 'mix') && art.clips?.().length) return 'mix'; if (moving().some(c => `clip:${c.id}` === id)) return id; }
  return (all.find(o => o.id === id) || all[0])?.id;
}
function outfit() {
  const all = closet(), id = pickId(), find = id => all.find(o => o.id === id);
  if (id !== 'auto') return find(id) || all[0];
  const [, m, d] = today().split('-').map(Number), off = new Date(`${today()}T12:00`).getDay() % 6 === 0;
  for (const [id, when] of SEASON) if (find(id) && when(m, d, off)) return find(id);
  return all[0];
}
const pic = (faces, name) => faces[name] || (FACES[name] || []).map(k => faces[k]).find(Boolean) || faces.normal;
function dress(next) { Object.assign(choice, next); try { localStorage.setItem(WEAR, JSON.stringify(choice)); } catch {} art.wear(); art.dressed?.(); picker(); }
function picker() {
  const now = outfit(), f = fig(), id = pickId(), clips = f === 'uni' && now ? moving() : [], card = (name, src, on, go) => { const b = button('', '', go), i = new Image(); i.alt = ''; i.src = src; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on); b.append(i, el('span', '', name)); return b; };
  $('wFig').hidden = !thief(); $('wFig').replaceChildren(...[['制服', 'uni'], ['怪盗服', 'thief']].map(([t, v]) => { const b = button('', t, () => dress({ fig: v })); b.setAttribute('aria-pressed', f === v); return b; }));
  $('wList').replaceChildren(...(f === 'uni' && now ? [card('季節におまかせ', now.faces.normal, id === 'auto', () => dress({ uni: 'auto' })), ...(art.clips?.().length ? [card('開くたびに替わる', closet()[0].faces.normal, id === 'mix', () => dress({ uni: 'mix' }))] : [])] : []), ...closet().map(o => card(o.name, o.faces.normal, o.id === id, () => dress({ [f]: o.id }))), ...clips.map(c => card(c.name, c.src || closet()[0].faces.normal, id === `clip:${c.id}`, () => dress({ uni: `clip:${c.id}` }))));
}
function openPicker() { picker(); $('wear').showModal(); $('wList').querySelector('[aria-checked=true]')?.scrollIntoView({ block: 'center' }); }

// 切り抜き文字：1文字ずつ形を変える。同じ言葉はいつも同じ形になる
export function cutout(text, cls = '') {
  const e = el('span', `cutout ${cls}`); e.setAttribute('aria-hidden', 'true');
  [...text].forEach((c, i) => e.append(c === ' ' ? el('i', 'sp') : el('i', `c${(c.charCodeAt(0) * 7 + i * 5) % 6}`, c))); return e;
}
const P = { fill: 'none', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'square' };
const cloud = () => svg('path', { d: 'M7 21a5 5 0 0 1 1-10 8 8 0 0 1 15-1 6 6 0 0 1 1 11Z', fill: 'currentColor' });
const ICON = {
  sun: () => [svg('circle', { cx: 16, cy: 16, r: 6, fill: 'currentColor' }), ...[...Array(8)].map((_, i) => svg('path', { d: 'M16 1l2.6 6h-5.2Z', fill: 'currentColor', transform: `rotate(${i * 45} 16 16)` }))],
  cloud: () => [cloud()], rain: () => [cloud(), svg('path', { ...P, d: 'M10 25l-2 4M17 25l-2 4M24 25l-2 4' })],
  snow: () => [svg('path', { ...P, d: 'M16 3v26M5 9.500l22 13M27 9.500l-22 13' })],
};
const icon = t => { const k = /雪/.test(t) ? 'snow' : /雨|雷/.test(t) ? 'rain' : /くもり|曇|霧/.test(t) ? 'cloud' : 'sun', s = svg('svg', { viewBox: '0 0 32 32', class: 'wxi', 'aria-hidden': 'true' }, ...ICON[k]()); return s; };
const talk = (line, withBust) => { const t = el('div', 'talk'), box = el('div', 'say'); line.before(t); if (withBust) { bust = new Image(); bust.alt = ''; bust.className = 'bust'; bust.hidden = true; bust.onclick = openPicker; t.append(bust); } box.append(withBust ? Object.assign(button('tag', 'かすみ', openPicker), { id: 'wOpen', disabled: true }) : el('b', 'tag', 'かすみ'), line); t.append(box); };

const art = {
  cards: null,
  // 動く絵に着せる服。null=おまかせ
  clip() { const id = pickId(); return !pack || id === 'mix' ? null : id?.startsWith('clip:') ? { id: id.slice(5) } : outfit(); },
  bust: () => bust,   // 左の顔の置き場所。clips.js が動画を重ねる
  check(p, isImg) { const n = p.figure?.size; return isImg(p.bg) && isImg(p.figure?.src) && Array.isArray(n) && n.length === 2 && n.every(v => Number.isFinite(v) && v > 0) && isImg(p.cutin) && PIC.every(k => isImg(p.faces?.[k])) && (!p.cards || Array.isArray(p.cards) && p.cards.length === 12 && p.cards.every(isImg)) && (!p.cuts || Object.values(p.cuts).every(isImg)) && (!p.timer || isImg(p.timer.src)) && (!p.clear || isImg(p.clear.src))
    && (!p.outfits || Array.isArray(p.outfits) && p.outfits.every(o => typeof o?.id === 'string' && typeof o.name === 'string' && isImg(o.faces?.normal) && Object.values(o.faces).every(isImg) && (!o.figure || isImg(o.figure.src) && Array.isArray(o.figure.size) && o.figure.size.length === 2 && o.figure.size.every(v => v > 0)))); },
  draw(p) {
    pack = p; art.cards = p?.cards || null; $('body').replaceChildren(); $('scene').replaceChildren(); $('bg').style.backgroundImage = p ? `url(${p.bg})` : '';
    if (p) {
      const c = new Image(), s = el('span', 'hero'); c.alt = ''; c.src = (p.timer || p.figure).src; s.append(c); $('scene').append(s);
    }
    $('wOpen').disabled = $('wearSet').hidden = !p; art.wear();
  },
  // 右に全身、左に顔を置く。横に広い絵（wide）は裾を操作の後ろへ流す
  wear() {
    if (!pack) return art.face(now);
    const f = fig() === 'thief' ? thief().figure : pack.figure, box = $('chara'), a = new Image(), [w, h] = f.size; a.alt = ''; a.className = 'base'; a.src = f.src;
    box.style.aspectRatio = `${w}/${h}`; document.body.classList.toggle('wide', w / h > .6); $('body').replaceChildren(a); $('cheerImg').src = pack.clear?.src || f.src; $('cheer').classList.toggle('finish', !!pack.clear); art.face(now);
  },
  face(name) { now = name; if (!bust) return; bust.hidden = !pack; if (pack) bust.src = pic(outfit().faces, name); },
  // カットイン：始めた時 start、めやすの時間 goal、記録できた時 done（着せ替えファイルの cuts）
  flash(name) {
    const src = pack?.cuts?.[name], f = $('flash'); clearTimeout(flashing); f.hidden = true; if (!src || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    f.firstChild.src = src; f.className = name; f.hidden = false; flashing = setTimeout(() => { f.hidden = true; }, name === 'start' ? 1050 : 1700);
  },
  done: p => p.clear?.src || p.figure.src,
  // タイマー：大きな時間（1文字ずつ傾ける）と、5分で1本ずつ満ちる12本の刃
  tick(ms, text) {
    if (text !== shown) { shown = text; $('tBig').className = text.length > 5 ? 'long' : ''; $('tBig').replaceChildren(...[...text].map(c => el('i', c === ':' ? 'co' : '', c))); }
    const n = ms / 300000 % 12; [...$('tGauge').children].forEach((b, i) => b.style.setProperty('--f', Math.max(0, Math.min(1, n - i)).toFixed(3)));
  },
};
export default {
  id: 'kasumi', name: 'かすみ', who: 'かすみ', color: '#ff4055', pack: 'pack-kasumi', lines, art, sharp: true, knob: 11,
  kinds: { study: { color: '#ff5a68', bar: '#e8283c' }, read: { color: '#4fd6cf', bar: '#1fa5a0' }, work: { color: '#ffd23f', bar: '#c98a00' }, move: { color: '#b9a8ff', bar: '#8f7bea' } },
  days: { '5-14': null, '3-25': 'birthday' },
  bond: 'コープ：芳澤かすみ', bonds: ['RANK 1　すれ違い', 'RANK 2　先輩と後輩', 'RANK 3　練習仲間', 'RANK 4　頼れる相棒', 'RANK 5　心の支え'],
  streak: n => `潜入${n}日目`,
  window: { name: 'アルカナ', note: '外の刃は1日ずつ。内のひし形は合計{h}時間ごとに灯ります。', inner: '#ffd23f' },
  init(env) {
    today = env.today;   // store.js を直接読むと読み込みが循環するので、app.js から受け取る
    talk($('line'), true); talk($('tLine'), false);
    const h = el('div'); h.id = 'hud'; h.setAttribute('aria-hidden', 'true'); $('hDate').before(h); $('hDate').className = 'vh';
    $('cheerText').before(cutout('MISSION CLEAR!', 'big'));
    const big = el('div'), g = el('div'); big.id = 'tBig'; g.id = 'tGauge'; for (const e of [big, g]) e.setAttribute('aria-hidden', 'true'); g.append(...Array.from({ length: 12 }, () => el('i'))); $('tTime').classList.add('vh'); $('tTime').after(big, g);
    const f = el('div'), i = new Image(); f.id = 'flash'; f.hidden = true; f.setAttribute('aria-hidden', 'true'); i.alt = ''; f.append(i);
    const d = el('dialog'), seg = el('div', 'seg'), list = el('div'), t = el('h2', '', '服装'); d.id = 'wear'; seg.id = 'wFig'; list.id = 'wList'; t.id = 'wHead'; d.setAttribute('aria-labelledby', 'wHead'); list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-label', '左の顔');
    d.append(t, el('p', 'cap', '右の立ち絵'), seg, el('p', 'cap', '左の顔'), list, button('primary', '決定', () => d.close())); d.onclick = e => { if (e.target === d) d.close(); }; document.body.append(f, d);
    $('looks').after(Object.assign(button('ghost', '服装を選ぶ', openPicker), { id: 'wearSet', hidden: true }));
  },
  // ホームを描くたびに呼ばれる。wx=今日の天気
  home(d, wx) {
    const [, m, n] = d.split('-').map(Number), v = new Date(`${d}T12:00`).getDay(), h = new Date().getHours();
    const time = h < 4 ? '深夜' : h < 9 ? '朝' : h < 12 ? '午前' : h < 16 ? '昼間' : h < 19 ? (v % 6 ? '放課後' : '夕方') : '夜', date = el('div', 'date');
    date.append(el('b', '', m), el('i', '', '/'), el('b', 'd', n)); if (wx) date.append(icon(wx.label));
    document.body.dataset.sky = h < 4 || h >= 19 ? 'night' : h < 9 ? 'dawn' : h < 16 ? 'day' : 'dusk';
    $('hud').replaceChildren(date, cutout(WEEK[v], v === 0 ? 'week red' : v === 6 ? 'week blue' : 'week'), el('span', 'when', time));
    for (const b of $('kinds').children) { const t = b.firstChild, e = EN[b.dataset.k], jp = el('span', 'jp', t.textContent); t.replaceWith(...(e?.[0] === t.textContent ? [cutout(e[1]), jp] : [Object.assign(jp, { className: 'jp solo' })])); }
  },
};
