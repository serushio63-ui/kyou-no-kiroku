// 全身のちびこいし。関節の位置を変えるだけで新しいポーズを増やせる（POSES に1つ足す）。
const C = { ink: '#3a3150', skin: '#ffeee4', hair: '#b4d3bf', hairD: '#86b19b', hat: '#403c70', hatD: '#8789c9', rib: '#f5e294', ribD: '#cfae58', top: '#f6e29a', topD: '#dcbd68', frill: '#4c4664', col: '#3f8f72', skirt: '#62bd98', rose: '#b4ecd9', sock: '#5b4850', boot: '#31354d', gem: '#4a9be0', eye: '#5662c9', heart: '#9a7bf0' };
const O = `stroke="${C.ink}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;
const n = v => Math.round(v * 10) / 10;
const P = (d, fill, extra = O) => `<path d="${d}" fill="${fill}" ${extra}/>`;
const L = (d, c = C.ink, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const heart = (x, y, s, f, o = '') => P(`M${x} ${n(y + s)}C${n(x - s * 1.7)} ${n(y - s * .2)} ${n(x - s * .8)} ${n(y - s * 1.3)} ${x} ${n(y - s * .4)}C${n(x + s * .8)} ${n(y - s * 1.3)} ${n(x + s * 1.7)} ${n(y - s * .2)} ${x} ${n(y + s)}Z`, f, o);
const petals = [0, 72, 144, 216, 288].map(r => `<path d="M-8 -10Q-9 -19 0 -19Q9 -19 8 -10" transform="rotate(${r})"/>`).join('');
const rose = (x, y, s) => `<g fill="none" stroke="${C.rose}" stroke-width="2.4" stroke-linecap="round" transform="translate(${x} ${y}) scale(${s})">${petals}<path d="M1 1a3 3 0 1 1 3 -4a7 7 0 1 1 -11 -1a10 10 0 0 1 15 1"/></g>`;

// 肩から手へ広がる袖
function arm([sx, sy], [hx, hy], w = 27) {
  const a = Math.atan2(hy - sy, hx - sx), px = -Math.sin(a), py = Math.cos(a), q = (x, y, k, f = 0) => `${n(x + px * k + Math.cos(a) * f)} ${n(y + py * k + Math.sin(a) * f)}`;
  const wave = [], N = 6;
  for (let i = 0; i <= N; i++) wave.push(q(hx, hy, -w - 3 + (2 * w + 6) * i / N, i % 2 ? 14 : 7));
  return `<circle cx="${n(hx + Math.cos(a) * 11)}" cy="${n(hy + Math.sin(a) * 11)}" r="10" fill="${C.skin}" ${O}/>`
    + P(`M${q(hx, hy, -w - 3, -3)}L${wave.join('L')}L${q(hx, hy, w + 3, -3)}Z`, C.frill)
    + P(`M${q(sx, sy, -13)}Q${q((sx + hx) / 2, (sy + hy) / 2, -13)} ${q(hx, hy, -w)}Q${q(hx, hy, 0, 5)} ${q(hx, hy, w)}Q${q((sx + hx) / 2, (sy + hy) / 2, 15)} ${q(sx, sy, 13)}Z`, C.top)
    + L(`M${q((sx + hx) / 2, (sy + hy) / 2, 5)}L${q(hx, hy, w * .45, -5)}`, C.topD, 3.5);
}
function leg(hip, knee, foot, r = 0) {
  const d = `M${hip}Q${knee} ${foot}`;
  return L(d, C.ink, 27) + L(d, C.sock, 21) + `<g transform="translate(${foot}) rotate(${r})">`
    + P('M-15 -14L15 -14L17 10Q30 14 30 25L30 29L-16 29Z', C.boot) + L('M-15 -4L16 -4', '#59607f', 3) + heart(1, 8, 6, C.heart) + '</g>';
}
const sole = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})">${P('M-21 4Q-24 -26 0 -27Q24 -26 21 4Q18 25 0 25Q-18 25 -21 4Z', C.boot)}${heart(0, -2, 9, C.heart)}</g>`;

function eyes(f) {
  const two = g => g(168) + g(232);
  if (f === 'closed') return two(x => L(`M${x - 15} 168q15 13 30 0`, C.ink, 4.5));
  if (f === 'joy') return two(x => L(`M${x - 15} 173q15 -19 30 0`, C.ink, 4.5));
  const low = f === 'down' ? 5 : 0;
  return two(x => `<g class="eye"><ellipse cx="${x}" cy="${168 + low}" rx="13.5" ry="${19 - low}" fill="#3f9c6b"/><ellipse cx="${x}" cy="${176 + low / 2}" rx="9.5" ry="9" fill="#8fe0a6"/><ellipse cx="${x}" cy="${167 + low}" rx="6" ry="9" fill="#1f5040"/><circle cx="${x + 5}" cy="${160 + low}" r="4.6" fill="#fff"/><circle cx="${x - 5}" cy="${177 + low / 2}" r="2.2" fill="#fff"/>${L(`M${x - 17} ${160 + low * 1.6}q3 -13 17 -13t17 13`, C.ink, 5)}</g>`)
    + `<g class="lid">${two(x => `<ellipse cx="${x}" cy="167" rx="18" ry="24" fill="${C.skin}"/>` + L(`M${x - 15} 170q15 11 30 0`, C.ink, 4.5))}</g>`;
}
const MOUTH = { smile: L('M191 196q9 8 18 0', '#a4465a', 3.2), open: P('M188 194q12 -3 24 0q-2 17 -12 17t-12 -17z', '#d8697c', `stroke="#a4465a" stroke-width="2.6" stroke-linejoin="round"`), o: `<ellipse cx="200" cy="198" rx="4.5" ry="5.5" fill="#c45a6e"/>` };

// 後ろ髪は体の後ろに描く
const back = (t = 0) => `<g transform="rotate(${t} 200 225)">`
    + P('M118 130Q98 190 112 226Q100 240 84 240Q100 256 122 246Q126 262 112 270Q146 274 156 250L246 250Q258 274 290 268Q276 260 280 246Q302 254 316 238Q300 238 290 226Q302 190 282 130Z', C.hairD) + '</g>';
function head(o) {
  return `<g transform="rotate(${o.tilt || 0} 200 225)">`
    + `<ellipse cx="200" cy="104" rx="126" ry="38" fill="${C.hatD}" ${O} transform="rotate(-5 200 104)"/>`
    + P('M126 150Q124 212 168 224Q200 234 232 224Q276 212 274 150Q270 92 200 92Q130 92 126 150Z', C.skin)
    + `<ellipse cx="148" cy="194" rx="13" ry="7.5" fill="#ffb3b3" opacity=".75"/><ellipse cx="252" cy="194" rx="13" ry="7.5" fill="#ffb3b3" opacity=".75"/>`
    + eyes(o.eyes) + MOUTH[o.mouth || 'smile']
    + P('M116 128Q112 88 200 86Q288 88 284 128Q290 170 278 206Q286 220 298 220Q282 232 266 218Q270 180 258 140Q256 158 244 164Q244 146 230 126Q226 150 204 162Q208 144 200 128Q184 154 160 158Q168 146 168 130Q150 142 142 158Q130 184 136 216Q120 234 102 222Q116 220 122 206Q110 170 116 128Z', C.hair)
    + L('M150 118q28 -10 48 -8M214 111q22 1 34 8', '#def3e4', 5)
    + `<g transform="rotate(-5 200 100)">${P('M78 100Q130 122 200 122Q270 122 322 100Q318 84 268 78L132 78Q82 84 78 100Z', C.hat)}${P('M136 92Q128 22 200 20Q272 22 264 92Q200 108 136 92Z', C.hat)}${P('M135 74Q200 92 265 74L265 93Q200 110 135 93Z', C.rib)}${L('M160 40q14 -10 32 -10', '#6d69a8', 5)}`
    + P('M146 86Q106 54 98 72Q90 104 104 116Q124 116 146 92Z', C.rib) + P('M156 86Q188 50 200 66Q210 98 196 114Q176 114 156 92Z', C.rib) + L('M140 88q-14 -4 -24 0M164 88q12 -5 22 -1', C.ribD, 3) + `<rect x="141" y="77" width="21" height="22" rx="8" fill="${C.rib}" ${O}/></g>`
    + (o.zz ? `<g class="zz" fill="#dfe8ff" font-family="Cormorant Garamond,serif" font-weight="600"><text x="296" y="70" font-size="36">z</text><text x="322" y="42" font-size="26">z</text></g>` : '') + '</g>';
}
const torso = P('M168 226Q158 262 160 304Q200 318 240 304Q242 262 232 226Z', C.top) + L('M172 288q6 10 4 16M228 288q-6 10 -4 16', C.topD, 3);
const chest = P('M160 226Q178 254 200 262Q222 254 240 226Q222 236 200 236Q178 236 160 226Z', C.col) + L('M168 236q14 16 32 21q18 -5 32 -21', '#d9f3e4', 2)
  + [272, 290].map(y => P(`M200 ${y - 8}L208 ${y}L200 ${y + 8}L192 ${y}Z`, C.gem, `stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"`)).join('');
const hem = (x0, x1, y, dip, N = 12) => { let d = ''; for (let i = 0; i <= N; i++) { const t = i / N; d += `${i ? 'L' : 'M'}${n(x0 + (x1 - x0) * t)} ${n(y + Math.sin(t * Math.PI) * dip + (i % 2 ? 13 : 5))}`; } for (let i = N; i >= 0; i--) { const t = i / N; d += `L${n(x0 + (x1 - x0) * t)} ${n(y + Math.sin(t * Math.PI) * dip - 5)}`; } return P(d + 'Z', C.frill); };
const skirtUp = hem(116, 284, 366, 16) + P('M162 300Q138 330 116 366Q200 398 284 366Q262 330 238 300Q200 314 162 300Z', C.skirt) + L('M123 355Q200 386 277 355', '#d6f7ec', 2.6) + rose(164, 346, 1.15) + rose(204, 356, 1.3) + rose(243, 343, 1.1);
const skirtSit = hem(88, 312, 372, 26, 16) + P('M162 300Q104 326 88 372Q200 424 312 372Q296 326 238 300Q200 314 162 300Z', C.skirt) + L('M94 360Q200 409 306 360', '#d6f7ec', 2.6) + rose(136, 352, 1.35) + rose(200, 372, 1.4) + rose(262, 352, 1.3);
// 胸元から伸びる管と、閉じた第三の目
const third = `<g class="third">${L('M232 268C330 250 372 300 352 340C338 366 316 340 336 318C354 300 380 316 372 346', C.ink, 9)}${L('M232 268C330 250 372 300 352 340C338 366 316 340 336 318C354 300 380 316 372 346', '#a184f2', 5)}${L('M170 274C96 286 40 262 56 214', C.ink, 9)}${L('M170 274C96 286 40 262 56 214', '#7f93f0', 5)}<g class="orb"><circle cx="58" cy="190" r="29" fill="${C.eye}" ${O}/><path d="M42 178q8 -10 20 -10" fill="none" stroke="#aeb9ff" stroke-width="5" stroke-linecap="round"/>${L('M34 194q24 20 48 0M40 200l-5 8M50 206l-3 9M61 207l2 9M73 202l6 8', C.ink, 3.6)}</g></g>`;

const book = `<g class="book">${P('M200 300Q172 284 138 292L144 340Q176 332 200 346Q224 332 256 340L262 292Q228 284 200 300Z', '#7b4a9e')}${P('M200 296Q174 282 146 289L151 332Q178 326 200 340Q222 326 249 332L254 289Q226 282 200 296Z', '#fffaf0')}${L('M200 297V338M158 300q16 -3 30 4M160 311q15 -3 28 4M212 304q14 -7 30 -4M212 315q14 -7 28 -4', '#c9b8d8', 2.6)}</g>`;
const desk = P('M52 346L348 346L356 364L44 364Z', '#8a6248') + P('M60 364H78V440H60ZM322 364H340V440H322Z', '#6d4b38');
const paper = P('M128 326L262 326L276 346L114 346Z', '#fffaf0') + L('M142 333h50M138 340h42', '#b9c4e6', 2.4);
const pc = P('M146 288Q146 280 154 280L246 280Q254 280 254 288L258 346L142 346Z', '#c9d2ec') + heart(200, 314, 9, C.heart);

export const POSES = {
  stand: () => third + leg('184 372', '182 410', '180 440', 0) + leg('218 372', '218 410', '218 440', 0) + skirtUp + back() + torso + arm([168, 238], [126, 310]) + arm([232, 238], [276, 308]) + chest + head({ eyes: 'open' }),
  skip: () => `<g transform="rotate(6 200 300)">${third}${leg('180 366', '150 420', '104 402', 74)}${skirtUp}${leg('220 376', '232 410', '226 444', -6)}${skirtUp}${back(-5)}${torso}${arm([168, 238], [92, 268], 30)}${arm([232, 238], [312, 244], 30)}${chest}${head({ eyes: 'open', mouth: 'open', tilt: -5 })}</g>`,
  cheer: () => `<g transform="translate(-2 74)">${third}</g>` + leg('184 372', '176 410', '172 440', 6) + leg('218 372', '224 410', '228 440', -6) + skirtUp + back() + torso + arm([168, 238], [58, 172], 27) + arm([232, 238], [342, 170], 27) + chest + head({ eyes: 'joy', mouth: 'open' }),
  read: () => third + skirtSit + sole(150, 414, -10) + sole(250, 414, 10) + back(2) + torso + chest + head({ eyes: 'down', tilt: 2 }) + book + arm([166, 240], [138, 302], 22) + arm([234, 240], [262, 302], 22),
  study: () => third + skirtSit + sole(160, 414, -8) + sole(240, 414, 8) + back(4) + torso + chest + head({ eyes: 'down', tilt: 4 }) + desk + paper + arm([166, 240], [128, 318], 22) + `<g class="pen">${L('M222 338L250 288', C.ink, 9)}${L('M224 334L249 289', '#ffcf7a', 5)}${arm([234, 240], [248, 304], 22)}</g>`,
  work: () => third + skirtSit + sole(160, 414, -8) + sole(240, 414, 8) + back() + torso + arm([166, 240], [132, 316], 22) + arm([234, 240], [268, 316], 22) + chest + head({ eyes: 'down', mouth: 'o' }) + desk + pc,
  sleep: () => third + skirtSit + sole(150, 414, -14) + sole(250, 414, 14) + back(9) + torso + arm([166, 240], [172, 316], 22) + arm([234, 240], [228, 316], 22) + chest + head({ eyes: 'closed', tilt: 9, zz: true }),
};
export const chibi = pose => `<svg viewBox="16 6 372 470" class="chibi ${pose}" role="img" aria-label="ちびこいし"><ellipse cx="200" cy="${/stand|skip|cheer/.test(pose) ? 468 : 440}" rx="118" ry="9" fill="#060a24" opacity=".45"/><g class="sway">${POSES[pose]()}</g></svg>`;
