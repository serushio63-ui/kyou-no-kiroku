// 起動と、控えの入れ替え（sw.js）のテスト。公開のたびに日時が変わるサーバーを、テストごとに立てる
const http=require('http'),fs=require('fs'),path=require('path');
module.exports=({run,PX,assert,root,T})=>{
const host=async()=>{const h={v:1,bad:'',n:0,sw:''},s=http.createServer((q,r)=>{const u=q.url.split('?')[0];h.n++;if(h.bad&&u.endsWith(h.bad)){r.writeHead(500);return r.end()}
 fs.readFile(path.join(root,u.endsWith('/')?u+'index.html':u),(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(u)||'.html']||'text/plain','last-modified':new Date(Date.UTC(2026,0,h.v)).toUTCString()});if(u==='/sw.js'&&h.sw)b=h.sw;if(u==='/js/config.js')b=b+`\nglobalThis.ver=${h.v};`;if(u==='/js/ui.js')b=b+`\nglobalThis.ver2=${h.v};`;r.end(q.method==='HEAD'?'':b)})});
 await new Promise(o=>s.listen(0,o));h.U=`http://localhost:${s.address().port}/`;h.off=()=>{s.close();s.closeAllConnections()};return h};
const ver=p=>p.evaluate(()=>[globalThis.ver,globalThis.ver2]),caught=p=>p.waitForFunction(()=>navigator.serviceWorker.controller),up=p=>p.locator('#kinds button').first().waitFor(),
 // 非同期の問いは、答えが true になるまで聞き直す（waitForFunction は答えを待たないことがある）
 till=async(p,f)=>{for(let i=0;i<150;i++){if(await p.evaluate(f).catch(()=>false))return;await p.waitForTimeout(100)}assert.fail('待っても変わらない')},
 ask=p=>p.evaluate(()=>new Promise(ok=>{const c=new MessageChannel();c.port1.onmessage=e=>ok(e.data);navigator.serviceWorker.controller.postMessage('update',[c.port2])}));
return [
run('起動：控えから開き、すべてのファイルがそろい、圏外でも開く',async p=>{const h=await host();try{await p.goto(h.U);await caught(p);
 const got=await p.evaluate(async()=>{const k=(await caches.keys()).filter(k=>k.startsWith('kiroku-app-'));return[k.length,(await(await caches.open(k[0])).keys()).map(r=>new URL(r.url).pathname)]});assert.equal(got[0],1);
 const all=['js','js/features','js/looks','css'].flatMap(d=>fs.readdirSync(path.join(root,d)).filter(f=>/\.(js|css)$/.test(f)).map(f=>`/${d}/${f}`));for(const f of ['/',...all])assert(got[1].includes(f),'控えに無い '+f);assert(!got[1].includes('/js/wines.txt'));
 await p.waitForTimeout(500);h.n=0;await p.reload();await up(p);await p.waitForTimeout(500);assert(h.n<=4,'要求 '+h.n);h.off();await p.goto(h.U+'?look=kasumi');await up(p)}finally{h.off()}},undefined,'allow'),
run('起動：新しい版は、ひとそろい集めてから入れ替える',async p=>{const h=await host();try{await p.goto(h.U);await caught(p);await up(p);assert.deepEqual(await ver(p),[1,1]);assert.equal(await ask(p),false);
 h.v=2;h.bad='/js/ui.js';await p.reload();await up(p);assert.equal(await ask(p),false);assert.deepEqual(await ver(p),[1,1],'途中で失敗したら前の版のまま');assert.equal(await p.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('kiroku-app-')).length),1);
 h.bad='';await p.reload();await p.waitForFunction(()=>globalThis.ver===2&&globalThis.ver2===2);await up(p);await p.evaluate(()=>{window.mark=1});assert.equal(await ask(p),false);await p.waitForTimeout(500);assert(await p.evaluate(()=>window.mark===1),'くり返し開き直さない')}finally{h.off()}},undefined,'allow'),
run('起動：触った後は、その場では開き直さず、戻ってきた時に入れ替える',async p=>{const h=await host();try{await p.goto(h.U);await caught(p);h.v=2;await p.addInitScript(()=>{addEventListener('DOMContentLoaded',()=>dispatchEvent(new PointerEvent('pointerdown')))});await p.reload();await up(p);
 await till(p,async()=>{const k=(await caches.keys()).filter(k=>k.startsWith('kiroku-app-'));const r=k.length===1&&await(await caches.open(k[0])).match('/js/config.js');return !!r&&(await r.text()).includes('ver=2')});await p.waitForTimeout(400);assert.deepEqual(await ver(p),[1,1]);
 await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForFunction(()=>globalThis.ver===2)}finally{h.off()}},undefined,'allow'),
run('起動：前の形の sw.js と控え（kiroku-1）から移る',async p=>{const h=await host();try{
 h.sw="const C='kiroku-1';self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(e.request,c)));return r}))});";
 await p.goto(h.U);await caught(p);await p.reload();await up(p);await p.evaluate(async()=>{await(await caches.open('ほかのアプリ')).put('/x',new Response('x'))});assert((await p.evaluate(()=>caches.keys())).includes('kiroku-1'));
 h.sw='';h.v=2;await p.reload();await up(p);await till(p,async()=>{const k=await caches.keys();return !k.includes('kiroku-1')&&k.some(x=>x.startsWith('kiroku-app-'))});assert((await p.evaluate(()=>caches.keys())).includes('ほかのアプリ'));
 h.n=0;await p.reload();await up(p);assert.deepEqual(await ver(p),[2,2]);assert(h.n<=4,'要求 '+h.n);h.off();await p.reload();await up(p)}finally{h.off()}},undefined,'allow'),
run('起動：絵を待たずにホームを出し、絵が入っても「読み込む」は出ない',async p=>{await p.addInitScript(()=>{localStorage['kiroku-look']='kasumi';const get=IDBObjectStore.prototype.get;window.hold=[];
  // 絵の読み込みだけを止めておく
  const on=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...on,set(f){if(this.db.name==='kiroku-pack'&&this.mode==='readonly'&&!window.free)on.set.call(this,e=>hold.push(()=>f.call(this,e)));else on.set.call(this,f)}})});
 const h=await host();try{await p.goto(h.U);await up(p);await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>document.body.dataset.figure),'wait');assert(!(await p.textContent('#quick')).includes('キャラクターを読み込む'));assert((await p.textContent('#line')).length>0);
 await p.evaluate(()=>{window.free=true;hold.forEach(f=>f())});await p.waitForFunction(()=>document.body.dataset.figure==='none'&&quick.textContent.includes('キャラクターを読み込む'))}finally{h.off()}}),
]};
