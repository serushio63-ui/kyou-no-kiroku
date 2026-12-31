// 機能の一覧。1機能=1ファイル。外すときは、ここの1行を消すか、設定画面でオフにする。
// 使える差し込み口（どれも省略できる）：
//   lines(d)    ホームの挨拶に混ぜる、せりふの key の配列
//   special(d)  特別な日のせりふの key（優先して出る）
//   tap()       触った時のせりふの key
//   chips(d, api)   ホームの小さなボタン [{ text, act, href, icon, look }]。icon（絵の要素）があれば、文字の代わりに列の先頭へ。look は class
//   ready(k, api)   はじめる窓に足す要素（k=種類）
//   timer(r, api)   タイマー中に出す要素（r=いま計っている記録）。始めた時、ひと休み、つづける時に描き直す
//   setup(api)      設定の「音楽」に足す要素
//   home(d, api)    ホームを描いた後の飾りつけ（オフの時は off() が呼ばれる）
//   review(o, api)  ふりかえりの下に足す要素。o = { days, unit, today }
//   write(d, api)   きろくの日記欄の上に足す要素
//   log(d, api)     きろくの日記欄の下に足す要素
//   leave()     別の画面へ移る時
//   noted(d)    その日の日記が変わった時（1文字ごとに呼ばれるので軽く）
//   finish(o, api)  記録を終える窓に足す要素（o.kind=種類。直す時は出ない）
//   saved(s, api)   新しい記録を保存した後（s=その記録）
//   tidy(d)     きろくの画面を描く前。その日の記録を数え直す時に使う
//   done(before, after)  記録した直後のひと言。before/after は合計の分数
// api = { go, start(kind, title, goal), begin(music) はじめる窓の中身で始める, openDay(d), redraw(), redrawLog(d) 送る中身を作り直す, note(d, text) 日記を入れ替える, told(d, key, text) 終わったことを伝える }
import { S } from '../store.js';
import news from './news.js';
import season from './season.js';
import plan from './plan.js';
import again from './again.js';
import goals from './goals.js';
import rosewindow from './rosewindow.js';
import bond from './bond.js';
import past from './past.js';
import highlights from './highlights.js';
import material from './material.js';
import exporter from './export.js';
import quiet from './quiet.js';
import backup from './backup.js';
import talk from './talk.js';
import mood from './mood.js';
import keep from './keep.js';
import drink from './drink.js';
import book from './book.js';
import photo from './photo.js';
import kindle from './kindle.js';
import music from './music.js';
import dial from './dial.js';
import x from './x.js';
import patent from './patent.js';
import sync from './sync.js';

export const ALL = [news, season, talk, mood, photo, book, drink, keep, plan, again, goals, highlights, rosewindow, bond, past, exporter, material, dial, kindle, music, patent, x, quiet, backup, sync];
export const on = f => !S.off.includes(f.id);
// 1つが失敗しても、ほかの機能と本体は止めない
export function run(hook, ...args) {
  const out = [];
  for (const f of ALL) {
    try {
      if (!on(f)) { if (hook === 'home') f.off?.(); continue; }
      const r = f[hook]?.(...args); if (r != null) out.push(r);
    } catch (e) { console.error(`機能 ${f.id}`, e); }
  }
  return out.flat();
}
