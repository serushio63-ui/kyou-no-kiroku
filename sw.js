// 端末の控えからすぐに開き、新しい版は裏でひとそろい集めてから入れ替える（古いファイルと新しいファイルを混ぜない）。
// ファイルの一覧は要らない：index.html から、読み込む物を順にたどって集める。
// 公開されたかどうかは index.html の公開日時（last-modified）で見る。画面とのやりとりは js/app.js の「起動」。
const PRE = 'kiroku-app-', DATA = 'kiroku-data', DONE = './__done', at = p => new URL(p, registration.scope).href;
const bare = u => { const x = new URL(u); x.search = x.hash = ''; return x.href.replace(/\/index\.html$/, '/'); };
// 使う控え：集め終わった印のある、いちばん新しいもの
let using = null;
const pick = async () => { for (const k of (await caches.keys()).filter(k => k.startsWith(PRE)).sort().reverse()) { const c = await caches.open(k); if (await c.match(at(DONE))) return c; } return null; };
const current = () => using ??= pick().then(c => { if (!c) using = null; return c; }, e => { using = null; throw e; });

const LINKS = {   // その種類のファイルの中で、ほかのファイルを読み込んでいる所
  html: /["']((?:css|js|icons)\/[\w./-]+|[\w-]+\.webmanifest)["']/g,
  js: /(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.{1,2}\/[^"']+)["']/g,
};
async function collect(stamp) {
  const got = new Map(), seen = new Set();
  const take = async url => {
    if (seen.has(url)) return; seen.add(url);
    const r = await fetch(`${url}?v=${encodeURIComponent(stamp)}`, { cache: 'no-cache' }); if (!r.ok) throw Error(`${r.status} ${url}`);   // ?v= は、配信の途中にある古い控えを避けるため
    const body = await r.blob(), type = url.endsWith('/') ? 'html' : url.split('.').pop();
    got.set(url, new Response(body, { headers: { 'content-type': r.headers.get('content-type') || body.type } }));
    if (LINKS[type]) await Promise.all([...(await body.text()).matchAll(LINKS[type])].map(m => take(new URL(m[1], url).href)));
  };
  await take(at('./')); return got;
}
const stampNow = async () => { const r = await fetch(at('./'), { method: 'HEAD', cache: 'no-store' }); if (!r.ok) throw Error(r.status); return r.headers.get('last-modified') || ''; };
async function build() {
  const stamp = await stampNow(), got = await collect(stamp);
  if (await stampNow() !== stamp) throw Error('集めている間に公開された');   // 次に開いた時にやり直す
  const name = PRE + String(Date.now()).padStart(15, '0'), c = await caches.open(name);
  try { await Promise.all([...got].map(([u, r]) => c.put(u, r))); await c.put(at(DONE), new Response(stamp)); } catch (e) { await caches.delete(name); throw e; }
  using = null; return name;
}
// 使い終わった控え（前の形の kiroku-1 も）を片づける。ほかのアプリの控えには触らない
const tidy = async keep => { for (const k of await caches.keys()) if (k !== keep && (k.startsWith(PRE) || k === 'kiroku-1')) await caches.delete(k); };

// 新しい版が公開されていれば集める。集めたら true
let busy = null;
const update = () => busy ??= (async () => {
  const c = await current(), had = c && Date.parse(await (await c.match(at(DONE))).text()), now = Date.parse(await stampNow());
  if (c && !(now > had)) return false;
  await tidy(await build()); return true;
})().catch(() => false).finally(() => { busy = null; });

self.addEventListener('install', e => e.waitUntil(build().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = (await caches.keys()).filter(k => k.startsWith(PRE)).sort(); await tidy(keys.at(-1)); using = null; await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'update') e.waitUntil(update().then(r => e.ports[0]?.postMessage(r))); });
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await current().catch(() => null), hit = c && await c.match(bare(q.url)); if (hit) return hit;
    // たどって集めない物（ワインの一覧など大きい物）は、通信できれば最新を使い、圏外の時だけ控えを使う
    try {
      const r = await fetch(q, { cache: 'no-cache' });
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(DATA).then(x => x.put(bare(q.url), copy)).catch(() => {})); }
      return r;
    } catch { return (await (await caches.open(DATA)).match(bare(q.url))) || Response.error(); }
  })());
});
