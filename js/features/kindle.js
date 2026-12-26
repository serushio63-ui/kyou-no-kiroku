// Kindle：読書を始めると同時に、Kindleのアプリを開く。読書のタイマー中にも、本へ行き来するボタンを出す。
// ひと休み中は時間が進まないので出さない（読んだのに計れていない、を防ぐ）。開き先は config.js の KINDLE。
import { KINDLE } from '../config.js';
import { el } from '../ui.js';
const link = (cls, text) => { const a = el('a', cls, text); a.href = KINDLE; return a; };
export default {
  id: 'kindle', name: 'Kindleで読む', note: '読書を始める時とタイマー中に、Kindleのアプリを開くボタンを出す。読んでいる間も時間は進む',
  ready(k, api) { if (k !== 'read') return null; const a = link('ghost', 'Kindleで読みはじめる'); a.onclick = () => api.begin(false); return a; },
  timer(r) { return r.kind === 'read' && !r.pausedAt ? link('', 'Kindleを開く') : null; },
};
