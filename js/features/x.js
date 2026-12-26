// X：ホームのアイコンから、Xのタイムラインを開く。小さなボタンの列の先頭にいつも出す。タイマー中は、ひと休みの間も出さない。
// 開き先は config.js の X_LINK。アイコンの枠は見た目ごとに、css/style.css、kasumi.css、own.css の .xlink。
import { X_LINK } from '../config.js';
const SHAPE = 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z';
function icon() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', SHAPE); s.append(p); return s;
}
export default {
  id: 'x', name: 'Xを見る', note: 'ホームに、Xのタイムラインを開くアイコンを出す（タイマー中は出さない）',
  chips() { return { text: 'Xを見る', href: X_LINK, icon: icon(), look: 'xlink' }; },
};
