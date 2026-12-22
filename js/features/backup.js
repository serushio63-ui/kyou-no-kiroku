// 書き出しの声かけ：記録は端末の中だけなので、しばらく書き出していなければホームで知らせる。
import { S } from '../store.js';
import { BACKUP } from '../config.js';
export default {
  id: 'backup', name: 'バックアップの声かけ', note: '1か月ほど書き出していないと、ホームで知らせる',
  chips(d, api) {
    const since = S.backupAt || +new Date(`${S.since}T12:00`);
    return S.sessions.length >= BACKUP.sessions && Date.now() - since > BACKUP.days * 86400000 ? [{ text: '記録を書き出す', act: () => { api.go('setup'); document.getElementById('bkOut').scrollIntoView({ block: 'center' }); } }] : [];
  },
};
