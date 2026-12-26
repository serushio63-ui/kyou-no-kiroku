// X：タイムラインを開く。その日に1つ記録した後のホームにだけ出す。タイマー中は、ひと休みの間も出さない。開き先は config.js の X_LINK。
import { total } from '../store.js';
import { X_LINK } from '../config.js';
export default {
  id: 'x', name: 'Xを見る', note: 'その日に1つ記録した後のホームに、Xのタイムラインを開くボタンを出す',
  chips(d) { return total(d) ? { text: 'Xを見る', href: X_LINK } : null; },
};
