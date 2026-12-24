// 見た目の一覧。1つの見た目=js/looks/〇〇.js（言葉・せりふ・絵の並べ方）＋ css/〇〇.css（形と色）。
// 記録・連携・機能はどの見た目でも共通。どれを使うかは index.html の先頭で決まる（設定で選んだもの → URLの ?look= → こいし）。
import koishi from './koishi.js';
import kasumi from './kasumi.js';
import own from './own.js';
export const LOOKS = [koishi, kasumi, own];
export const LOOK = LOOKS.find(l => l.id === globalThis.document?.documentElement.dataset.look) || koishi;
export function wear(id) { localStorage.setItem('kiroku-look', id); location.reload(); }
