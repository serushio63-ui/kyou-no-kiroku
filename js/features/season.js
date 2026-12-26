// 季節：舞うものを変え、季節と特別な日のせりふを混ぜる。日付は config.js の SEASONS と DAYS。
import { LOOK } from '../looks/index.js';
import { SEASONS, DAYS } from '../config.js';
import { today } from '../store.js';
const of = d => { const m = Number(d.slice(5, 7)); return SEASONS.find(s => s[0].includes(m)); };
const now = d => [of(d)[3], `m${Number(d.slice(5, 7))}`, `w${new Date(`${d}T12:00`).getDay()}`];   // 季節・月・曜日。せりふの無い見た目では何も混ざらない
export default {
  id: 'season', name: '季節', note: '桜や雪が舞い、行事の日には専用のせりふが出る',
  lines: now, tap: () => LOOK.lines?.life ? [...now(today()), 'life'] : [],
  special: d => { const k = { ...DAYS, ...LOOK.days }[`${Number(d.slice(5, 7))}-${Number(d.slice(8))}`]; return k ? [k] : []; },
  home(d) { document.body.dataset.motes = of(d)[2]; },
  off() { delete document.body.dataset.motes; },
};
