// 残り時間の円：めやすのあるタイマーで、残りの分だけ色が付いた扇が、時計回りに減って 0 で消える。
// 60分までは1周60分。長いめやすは、1周を120分、180分…に広げる。形と置き場所は各 css の #dial。
import { S } from '../store.js';
import { LOOK } from '../looks/index.js';
import { svg } from '../ui.js';
const R = 84;   // 扇の半径。外に数字、中央に軸（LOOK.knob。無い見た目は、時間の文字を置けるよう広くあける）
let dial = null, fan, span = 60;
const on = () => !S.off.includes('dial'), at = (r, turn) => [-r * Math.sin(turn * 2 * Math.PI), -r * Math.cos(turn * 2 * Math.PI)].map(v => v.toFixed(2)).join(' ');   // turn=0時から左回りに何周分か
export const lap = goal => goal <= 60 ? 60 : Math.ceil(goal / 60) * 60;
export const wedge = f => f <= 0 ? '' : f >= 1 ? `M0 ${-R}A${R} ${R} 0 1 0 0 ${R}A${R} ${R} 0 1 0 0 ${-R}Z` : `M0 0L0 ${-R}A${R} ${R} 0 ${f > .5 ? 1 : 0} 0 ${at(R, f)}Z`;
export default {
  id: 'dial', name: '残り時間の円', note: 'めやすを決めたタイマーで、残り時間を減っていく円と数字で見せる',
  // タイマーを開く時。goal が無い時とオフの時は、いつもの見た目のまま
  open(box, goal) {
    dial?.remove(); dial = null; document.body.classList.toggle('dialed', !!goal && on()); if (!goal || !on()) return;
    span = lap(goal); fan = svg('path', { class: 'fan' });
    const ticks = [...Array(60)].map((_, i) => `M${at(R + 1, i / 60)}L${at(R + (i % 5 ? 4 : 7), i / 60)}`).join('');
    const nums = [...Array(12)].map((_, i) => { const [x, y] = at(R + 16, i / 12).split(' '), t = svg('text', { x, y, dy: '.36em', 'text-anchor': 'middle' }); t.textContent = i * span / 12; return t; });
    dial = svg('svg', { id: 'dial', class: LOOK.knob ? '' : 'ring', viewBox: '-114 -114 228 228', 'aria-hidden': 'true' }, svg('circle', { r: 112, class: 'face' }), svg('circle', { r: R, class: 'bed' }), fan, svg('path', { d: ticks, class: 'ticks' }), ...nums, svg('circle', { r: LOOK.knob || 59, class: 'knob' }));
    box.prepend(dial);
  },
  turn(left) { if (!dial) return; fan.setAttribute('d', wedge(left / 60000 / span)); dial.classList.toggle('over', left <= 0); },
};
