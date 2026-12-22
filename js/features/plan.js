// 予定とやること：次の予定と、今日までのやることをホームに出す。画面の中身は js/plan.js、Googleは js/gcal.js。
import { due, eventsOn, next, refresh } from '../plan.js';
import { $ } from '../ui.js';
const tab = v => { $('nav').querySelector('[data-go=plan]').hidden = !v; };
const cut = t => t.length > 10 ? `${t.slice(0, 9)}…` : t;
export default {
  id: 'plan', name: '予定とやること', note: '次の予定と、今日までのやることをホームに出す',
  chips(d, api) {
    const e = next(d), n = due(d).length, out = [];
    if (e) out.push({ text: `${e.start || '今日'}　${cut(e.title)}`, act: () => api.go('plan') });
    if (n) out.push({ text: `やること ${n}件`, act: () => api.go('plan') });
    return out;
  },
  lines: d => [due(d).length && 'taskLeft', eventsOn(d).some(e => e.start) && 'eventToday'].filter(Boolean),
  home() { tab(true); refresh(); },
  off() { tab(false); },
};
