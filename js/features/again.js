// 前回のつづき：最後に記録したものを、1回押すだけで始める。
import { S, KINDS } from '../store.js';
export default {
  id: 'again', name: '前回のつづき', note: 'ホームのボタン1つで、前と同じことを始める',
  chips(d, api) {
    const s = S.sessions.findLast(x => x.title && !x.app && KINDS[x.kind]?.start); if (!s) return [];
    const t = s.title.length > 9 ? `${s.title.slice(0, 8)}…` : s.title;
    return [{ text: `つづき：${t}`, act: () => api.start(s.kind, s.title, S.last.goal) }];
  },
};
