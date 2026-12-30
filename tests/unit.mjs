// 計算とせりふのテスト：node tests/unit.mjs
import assert from 'assert';
process.env.TZ='Asia/Tokyo';
const at=f=>new URL('../js/'+f,import.meta.url);
const imp=f=>import(at(f));
const m=await imp('moon.js'),l=await imp('lines.js');
// 公表されている日食・月食の年の朔望（UTC）
for(const [t,e] of [['2024-04-08T18:21Z',0],['2025-03-14T06:55Z',180],['2025-09-07T18:09Z',180],['2026-02-17T12:01Z',0],['2026-03-03T11:38Z',180],['2026-08-12T17:37Z',0],['2026-08-28T04:18Z',180],['2026-12-24T01:28Z',180]]){
 const p=m.phase(+new Date(t)),g=((p-e)%360+540)%360-180,h=g/.508;console.log(t,e,'差',h.toFixed(2)+'時間');assert(Math.abs(h)<1.5)}
console.log([20,21,22,23,24,25,30].map(d=>d+':'+m.moonText('2026-12-'+d)).join(' '));assert.equal(m.moonText('2026-12-24'),'満月');assert.equal(m.moonText('2026-12-22'),'満月まで2日');
let n=0;const FACE=['normal','joy','wink','calm','shy','sleepy','rest','wow'],PO=[undefined,'normal','tilt','close','back','turn'];const seen=new Set;
for(const k in l.LINES)for(const x of l.LINES[k]){n++;assert(FACE.includes(x[0])&&PO.includes(x[2]),x[1]);assert([...x[1]].length<=48,x[1]);assert(!seen.has(x[1]));seen.add(x[1])}
for(const k in l.LINES){if(l.LINES[k].length<2)continue;let p;for(let i=0;i<200;i++){const x=l.pick(k);assert(x&&x!==p,k);p=x}}
console.log('せりふ',n);
const {kanji}=await imp('ui.js');
for(const [n,k] of [[1,'一'],[10,'十'],[11,'十一'],[20,'二十'],[105,'百五'],[365,'三百六十五'],[1000,'千']])assert.equal(kanji(n),k);
/* 追記：新しい行だけを拾う */
const {added}=await imp('obsidian.js');
const o1='---\ndate: x\nmood: 3\n---\n\n- 起床：07:00\n- 勉強：30分\n\n## タイムログ\n- 勉強 30分\n',o2='---\ndate: x\nmood: 4\n---\n\n- 起床：07:00\n- 勉強：1時間00分\n\n## タイムログ\n- 勉強 30分\n- 勉強 30分\n\n## 日記\n一段目。\n\n二段目。\n';
assert.equal(added(o1,o1),'');assert.equal(added(o1,o2),'- 気分：4\n- 勉強：1時間00分\n\n### タイムログ\n- 勉強 30分\n\n## 日記\n一段目。\n\n二段目。');
/* 写真：保存ずみで、アプリが付けた名前のものだけをリンクにする */
{const {markdown}=await imp('obsidian.js'),{S:PS}=await imp('store.js'),n='kiroku-20260101-120000-1.jpg';PS.days['2026-01-01']={note:'あ',photos:[{name:n,saved:true},{name:n.replace('-1.','-2.')},{name:']] <b>',saved:true},null]};assert(markdown('2026-01-01').endsWith('\nあ\n\n## 写真\n![['+n+']]\n'));PS.days['2026-01-01'].photos='x';assert(!markdown('2026-01-01').includes('写真'));delete PS.days['2026-01-01']}
/* お酒：ノートの形、同じ銘柄、集計、同じ日の同じ名前 */
{const k=await imp('drinks.js'),{S:DS,replaceAll}=await imp('store.js'),{markdown}=await imp('obsidian.js');DS.drinks=[];const A='2026-01-10',B='2026-01-12';
k.put(A,{name:' アマローネ ',type:'ワイン',score:'5',price:'2400',where:'店',place:'酒場',who:'まこ、じょー、まこ',memo:'重い "赤"'});k.put(B,{name:'ｱﾏﾛｰﾈ',score:4,price:'-5',type:'毒'});k.put(B,{name:'a/b: [x]#',type:'ビール',where:'家'});k.put(B,{name:'a/b: [x]#',type:'ビール'});
const [a,b,c,e]=DS.drinks;assert.deepEqual([a.name,a.score,a.cups,a.price,a.who],['アマローネ',5,undefined,2400,['まこ','じょー']]);assert.deepEqual([b.price,b.type],[0,'']);assert.equal(k.last('アマローネ').id,b.id);assert.equal(k.last('アマローネ',b.id).id,a.id);assert.equal(k.last(''),undefined);
assert.equal(k.path(a),'logs/drinks/2026-01-10 アマローネ.md');assert.equal(k.path(c),'logs/drinks/2026-01-12 a b x.md');assert.equal(k.path(e),'logs/drinks/2026-01-12 a b x 2.md');e.file=k.path(e);k.drop(c.id);assert.equal(k.path(e),'logs/drinks/2026-01-12 a b x 2.md');
assert.equal(k.note(a),'---\ndate: 2026-01-10\nname: "アマローネ"\ntype: "ワイン"\nrating: 5\nprice: 2400\nwhere: "店"\nplace: "酒場"\nwho:\n  - "まこ"\n  - "じょー"\ntags:\n  - "お酒"\n---\n\n# アマローネ\n\n重い "赤"\n\n[[2026-01-10]]\n');
const s=k.stats([A,B]);assert.deepEqual([s.times,s.days,s.price,s.score],[3,2,2400,4.5]);assert.equal(s.types[0].name,'ワイン');assert.equal(s.best[0].times,2);assert.deepEqual(s.who,[['まこ',1],['じょー',1]]);assert.equal(k.stats(['2026-02-01']).times,0);assert.equal(k.brands().length,2);
assert(markdown(A).includes('## お酒\n- アマローネ（ワイン・5/5・2,400円・酒場・まこ、じょーと）：重い "赤"'));assert(!markdown('2026-02-01').includes('お酒'));
replaceAll({sessions:[],days:{},drinks:[null,{id:'1',name:'x',day:'bad'},{id:'2',name:'y',day:A,who:'z',cups:1}]});const N=(await imp('store.js')).S;assert.equal(N.drinks.length,1);k.note(N.drinks[0]);replaceAll({sessions:[],days:{},drinks:'x'});assert.deepEqual((await imp('store.js')).S.drinks,[])}
/* 読書ノート：題名のまとめ、ノートの形、上書きしない送り方 */
{Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>null,setItem(){},removeItem(){}}});const b=await imp('books.js'),st=await imp('store.js');st.replaceAll({days:{},books:[null,{id:'z',title:'古い本',keys:5}],sessions:[['こころ','2026-01-01',30,'先生'],['ココロ　上','2026-01-03',20,''],['こころ','2026-01-02',45,'K']].map(([title,day,min,memo],i)=>({id:'s'+i,kind:'read',title,day,min,memo})).concat({id:'w',kind:'work',title:'こころ',day:'2026-01-02',min:99})});
assert.equal(b.shelf().length,3);const k0=b.find(' こころ ');assert.deepEqual([k0.min,k0.days.length,k0.status,k0.id],[75,2,'読書中','']);let x=b.put(k0,{title:'こころ',author:'夏目漱石',status:'読了',end:'2026-01-03',score:'5',quote:'一行\n二行',memo:'よい'},'ココロ　上');assert.deepEqual([x.min,x.days.length,b.shelf().length],[95,3,2]);assert.equal(b.find('ココロ 上').id,x.id);
assert.equal(b.note(x),'---\ntitle: "こころ"\nauthor: "夏目漱石"\nstarted: 2026-01-01\nread: 2026-01-03\nstatus: 読了\nrating: 5\nminutes: 95\ndays: 3\ntags:\n  - "読書"\n---\n\n# こころ\n\n- 著者：夏目漱石\n- 状態：読了（[[2026-01-03]]）\n- 好み：5/5\n- 読んだ時間：1時間35分（3日）\n- 読み始め：[[2026-01-01]]\n\n## 残った一文\n> 一行\n> 二行\n\n## 感想\nよい\n\n## 読みながらのひとこと\n- [[2026-01-01]] 先生\n- [[2026-01-02]] K\n');
const url=u=>decodeURIComponent(u),f=b.send(x,'2026-01-04');assert(f.first&&url(f.url).includes('filepath=reading/こころ.md&mode=new&'));b.sent(x);x=b.find('こころ');assert.equal(b.send(x,'d').url,'');x=b.put(x,{...x,title:'こころ（新版）',memo:'よい\n二度目'});const g=url(b.send(x,'2026-02-01').url);assert(g.includes('filepath=reading/こころ.md&mode=append&')&&g.includes('二度目')&&!g.includes('先生')&&!g.includes('---'),g);assert.equal(b.find('こころ').title,'こころ（新版）');
const h=b.put(null,{title:'a/b',status:'中断',end:'2026-01-05',has:true}),i=url(b.send(h,'d').url);assert(i.includes('filepath=reading/a b.md&mode=append&')&&!i.includes('---')&&!i.includes('# a/b'),i);assert(!b.note(h).includes('read:'));const s=b.stats(['2026-01-02','2026-01-03']);assert.deepEqual([s.min,s.read.length,s.done.length],[65,1,1]);st.replaceAll({sessions:[],days:{},books:'x'});assert.equal(b.shelf().length,0);delete globalThis.localStorage}
/* 日記の文章：分ける・組み立てる・控える */
const y=await imp('diary.js'),{S:YS}=await imp('store.js');
assert.deepEqual(y.parse('```\n気分: 4\nタグ: 日記, 人/姉\n---\n## 日記\nあ\n```'),{mood:4,tags:['日記','人/姉'],body:'## 日記\nあ'});
assert.deepEqual(y.parse('タグ:\n気分: 4\n---\nあ'),{mood:4,tags:[],body:'あ'});assert.equal(y.parse('前半\n---\n後半').body,'前半\n---\n後半');assert.equal(y.parse('気分：3\n捨てない文\n---\n後半').body,'捨てない文\n\n後半');assert.equal(y.parse('---\n本文').body,'本文');
for(const b of ['','あ','前半\n---\n後半','---\n題\n---\n本','気分: 2 まあまあ\nタグ: 日記\n---\nあ','今日の気分：良い\n---\nあ','気分: 5\n---\n']){const m4=y.setMood(b,4);assert.equal(y.parse(m4).mood,4,b);assert.equal(y.parse(m4).body,y.parse(b).body,b);assert.equal(y.parse(y.setMood(m4,0)).mood,'',b);assert.equal(y.parse(y.setMood(m4,0)).body,y.parse(b).body,b);
 const t=y.setTags(b,['人/$&','外食']);assert.deepEqual(y.parse(t).tags,['日記','人/$&','外食'],b);assert.equal(y.parse(t).body,y.parse(b).body,b);assert.equal(y.parse(t).mood,y.parse(b).mood,b)}
assert(y.setMood('気分: 2 まあまあ\n---\nあ',4).startsWith('気分: 4 まあまあ'));assert.equal(y.setMood(y.setMood('',3),0),'');
for(const b of ['','ただの文','## 日記\nあ\n\nい\n\n## ハイライト\n- 一\n  - 二\n\n## 明日の自分へ\n1. 寝る\n\n## 写真\n![[a]]'])assert.equal(y.build(y.answers(b).a,b),b==='ただの文'?'## 日記\nただの文':b);
assert.equal(y.build({best:'あ\n\n- い'}),'## ハイライト\n- あ\n- い');assert.equal(y.cleanTag(' #大学の 友達、/'),'大学の_友達');assert.equal(y.unbullet('**太字**'),'**太字**');
/* 点検で見つかった、消えてはいけない文 */
for(const b of ['メモ\n```\nlet a=1\n```','```\nlet a=1\n```\nメモ','```\nただのコード\n```','値札のタグ: 500円を見た。\n---\n夜は雨。','散歩した。気分: 最高！\n昼寝。\n---\n夜は雨。','　字下げした段落。','---\ndate: 2026-01-01\ntags:\n  - あ\n---\n本文'])for(const f of [n=>y.setMood(n,4),n=>y.setTags(n,['人/母'])])assert.equal(y.parse(f(b)).body,b);
assert.deepEqual(y.parse(y.setTags('タグ: 日記, 人/母　気分: 4\n---\n本文',['人/母','外食'])),{mood:4,tags:['日記','人/母','外食'],body:'本文'});assert.deepEqual(y.parse('- 気分: 4\n- タグ: 日記\n---\nあ'),{mood:4,tags:['日記'],body:'あ'});
for(const h of ['・気分: 4\n・タグ: 日記, 家族','> 気分: 4\n> タグ: 日記, 家族','1. 気分: 4\n2. タグ: 日記, 家族','【気分: 4\n【タグ: 日記, 家族','😊 本日の気分：4\n🏷️ タグ：日記、家族','気分: 4、タグ: 日記, 家族','気分: 4 / タグ: 日記, 家族','```\n\n気分: 4\nタグ: 日記, 家族'])assert.deepEqual(y.parse(h+'\n---\nあ'+(h[0]==='`'?'\n```':'')),{mood:4,tags:['日記','家族'],body:'あ'},h);
assert.equal(y.parse(y.setMood('```\n## A\n```\n途中\n```\ncode\n```',2)).body,'```\n## A\n```\n途中\n```\ncode\n```');assert.equal(y.parse(y.setMood('気分: 3\nタグ: 日記\n---\nメモ\n```',2)).body,'メモ\n```');assert.equal(y.parse('```\n## 日記\nあ\n```').body,'## 日記\nあ');
{const b='メモ\n```\n## コメント\ncode\n```\n後';assert.equal(y.build({...y.answers(b).a,next:'寝る'},b),'## 日記\n'+b+'\n\n## 明日の自分へ\n- 寝る')}assert(y.setMood('気分: 5 眠い\nタグ: 日記\n---\n',0).includes('眠い'));assert.equal(added('---\na: 1\n---\n\n字下げ。\n','---\na: 1\n---\n\n　字下げ。\n'),'');
{const b='## ハイライト\n### 朝\n- 散歩\n  続きの行\n> 引用',a=y.answers(b).a;assert.equal(y.build({...a,best:a.best+'\n足した'},b),b+'\n- 足した')}
{const T='止まらずに一気に書いた五十文字ほどの日記を、すぐに全部選んで消してしまった時。',go=(d,how,end)=>{let o='';for(let i=1;i<=T.length;i++){y.typed(d,o,T.slice(0,i),'insertText',i*50);o=T.slice(0,i)}y.typed(d,T,end,how,T.length*50+100);return y.kept(d)[0]?.text};
 assert.equal(go('2025-01-01','deleteContentBackward',''),T);assert.equal(go('2025-01-02','insertText','あ'),T);assert.equal(go('2025-01-03','deleteByCut',T.slice(0,12)),T);assert.equal(go('2025-01-04','insertText',T.slice(0,20)+'音声入力の書き換えで二十文字ほど変わる所'),undefined,'書き換えでは控えない')}
for(const k in YS.noteLog)delete YS.noteLog[k];
{const L='二十文字をこえる長さの文章をここに置いて試す。',d='2026-01-01';y.typed(d,'','あ','',0);y.typed(d,'あ',L,'',100);y.typed(d,L,L+'い','',9000);y.typed(d,L+'い','','',9100);assert.equal(y.kept(d)[0].text,L+'い','消える直前の文');y.typed(d,'','う','',9200);y.typed(d,'う','','',9300);assert.equal(y.kept(d).length,1);
 y.keep(d,L.slice(0,9));assert.equal(y.kept(d).length,1,'短くなっただけの文は重ねない');for(let i=0;i<9;i++)y.keep(d,i+'番目');assert.equal(y.kept(d).length,6);for(let i=1;i<20;i++)y.keep('2026-02-'+i,'x'+i);assert.equal(Object.keys(YS.noteLog).length,14)}
/* くり返し・時刻 */
const {nextDue}=await imp('plan.js'),g=await imp('gcal.js');
assert.equal(nextDue({due:'2026-12-20',repeat:'day'},'2026-12-22'),'2026-12-23');assert.equal(nextDue({due:'2026-12-24',repeat:'week'},'2026-12-22'),'2026-12-31');assert.equal(nextDue({due:'2026-12-25',repeat:'weekday'},'2026-12-25'),'2026-12-28');
assert.equal(nextDue({due:'2027-01-31',repeat:'month',dom:31},'2027-01-31'),'2027-02-28');assert.equal(nextDue({due:'2027-02-28',repeat:'month',dom:31},'2027-02-28'),'2027-03-31');
assert.deepEqual(g.span({day:'2026-12-31',start:'23:30',end:''}),{from:'2026-12-31',to:'2027-01-01',start:'23:30',end:'00:30'});assert(g.link({title:'a&b',day:'2026-12-31',start:''}).includes('text=a%26b&dates=20261231%2F20270101'));
assert(!g.goodUrl('https://evil.example/exec')&&!g.goodUrl('https://script.google.com.evil.jp/a/exec')&&g.goodUrl('https://script.google.com/macros/s/AK_f-1/exec'));
/* Google側のスクリプトを、にせのカレンダーで動かす（日本時間） */
process.env.TZ='Asia/Tokyo';const src=g.script(),key='ab'.repeat(18),made=[];assert(!/[0-9a-f]{36}/.test(src),'スクリプトに合言葉を入れない');
const p2=n=>String(n).padStart(2,'0'),fmt=(d,z,p)=>p==='HH:mm'?`${p2(d.getHours())}:${p2(d.getMinutes())}`:`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const ev=(t,a,b,all,st)=>{const T={};return{getTitle:()=>t,getStartTime:()=>a,getEndTime:()=>b,isAllDayEvent:()=>all,getAllDayStartDate:()=>a,getAllDayEndDate:()=>b,getMyStatus:()=>st,getTag:k=>T[k],setTag(k,v){T[k]=v;return this}}};
const cal={getTimeZone:()=>'Asia/Tokyo',isSelected:()=>true,isHidden:()=>false,getColor:()=>'#123456',getEvents:(a,b)=>made.filter(e=>e.getStartTime()<b&&e.getEndTime()>a),createEvent:(t,a,b)=>{const e=ev(t,a,b,false);made.push(e);return e},createAllDayEvent:(t,a)=>{const e=ev(t,a,new Date(+a+864e5),true);made.push(e);return e}};
let props={},clock=0,uid=0;const drive={};const [post,ready]=new Function('PropertiesService','Date','CalendarApp','Utilities','ContentService','Session','LockService','UrlFetchApp','DriveApp',src+';return [doPost,ready]')({getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v},deleteProperty:k=>{delete props[k]},getKeys:()=>Object.keys(props)})},class extends Date{static now(){return clock}},{getDefaultCalendar:()=>cal,getAllCalendars:()=>[cal,{isSelected:()=>false}],GuestStatus:{NO:'no'}},{parseDate:s=>new Date(s.replace(' ','T')),formatDate:fmt,getUuid:()=>'u'+ ++uid},{MimeType:{},createTextOutput:t=>({setMimeType:()=>JSON.parse(t)})},{getScriptTimeZone:()=>'Asia/Tokyo'},{getScriptLock:()=>({waitLock(){},releaseLock(){}})},{fetch:u=>{if(u==='x')throw 1;return{getResponseCode:()=>u==='404'?404:200,getContentText:()=>'<rss>'+u}}},{getFileById:i=>{if(!drive[i])throw 1;return drive[i]},createFile:(n,d)=>{const i='f'+ ++uid;return drive[i]={d,bin:false,getId:()=>i,isTrashed(){return this.bin},setContent(x){this.d=x},getBlob(){return{getDataAsString:()=>this.d}}}}});
const send=b=>post({postData:{contents:JSON.stringify(b)}});
/* 合言葉の登録：ready の後60分だけ、最初の1台 */
const other='cd'.repeat(18);assert.deepEqual(send({key,do:'list'}),{error:'new'});assert.deepEqual(send({key,do:'pair'}),{error:'shut'});
ready();clock=3600e3;assert.deepEqual(send({key,do:'pair'}),{error:'shut'});ready();clock+=3599e3;assert.deepEqual(send({key:'',do:'pair'}),{error:'bad'});assert.deepEqual(send({key,do:'pair'}),{ok:true});assert.deepEqual(send({key:other,do:'pair'}),{error:'key'});assert.deepEqual(send({key:other,do:'list'}),{error:'key'});
ready();assert.deepEqual(send({key,do:'list'}),{error:'new'});assert.deepEqual(send({key:other,do:'pair'}),{ok:true});assert.deepEqual(send({key,do:'list'}),{error:'key'});ready();send({key,do:'pair'});
assert.deepEqual(send({key:'x',do:'list'}),{error:'key'});for(let i=0;i<2;i++)send({key,do:'add',id:'1',title:'歯医者',from:'2026-12-23',to:'2026-12-23',start:'15:00',end:'16:00'});send({key,do:'add',id:'2',title:'旅行',from:'2026-12-24',to:'2026-12-24',start:'',end:''});made.push(ev('断った',new Date('2026-12-23T10:00'),new Date('2026-12-23T11:00'),false,'no'));
assert.deepEqual(send({key,do:'list',from:'2026-12-22',to:'2026-12-30'}).events,[{title:'歯医者',day:'2026-12-23',last:'2026-12-23',start:'15:00',end:'16:00',color:'#123456'},{title:'旅行',day:'2026-12-24',last:'2026-12-24',start:'',end:'',color:'#123456'}]);
assert.deepEqual(send({key,do:'news',urls:['a','x','404']}).feeds,['<rss>a','','']);assert.deepEqual(send({key:'x',do:'news',urls:['a']}),{error:'key'});
/* 同期のファイル：読んだ後に変わっていたら書かせない。ready をやり直しても残る */
{const q=o=>send({key,...o});assert.deepEqual(q({do:'load'}),{ok:true,v:'',data:''});assert.deepEqual(send({key:'x',do:'load'}),{error:'key'});const a=q({do:'store',v:'',data:'A'});assert(a.ok&&a.v);assert.deepEqual(q({do:'store',v:'',data:'X'}),{error:'old'});assert.deepEqual(q({do:'load',have:''}),{ok:true,v:a.v,data:'A'});assert.equal(q({do:'load',have:a.v}).data,'');
const b=q({do:'store',v:a.v,data:'B'});assert(b.v!==a.v&&b.v.split(':')[0]===a.v.split(':')[0]);assert.deepEqual(q({do:'store',v:a.v,data:'X'}),{error:'old'});ready();q({do:'pair'});assert.equal(q({do:'load'}).data,'B');
const id=props.file;drive[id].bin=true;assert.equal(q({do:'load'}).v,'');const f=drive[id];delete drive[id];assert.deepEqual(q({do:'load'}),{error:'drive'});ready();q({do:'pair'});assert.equal(q({do:'load'}).v,'')}
assert.deepEqual(g.split('https://script.google.com/macros/s/A/exec#'+key),{url:'https://script.google.com/macros/s/A/exec',key});assert.equal(g.split('https://evil.example/exec#'+key).key,'');
/* ほかのアプリから預かる：door の合言葉は預けるだけ。読むのは登録した端末だけ */
{const q=o=>send({key,...o}),x={day:'2026-12-30',ms:600000,n:10,ok:7,t:[]};ready();q({do:'pair'});const door=q({do:'door'}).door;assert.match(door,/^in-[0-9a-f]{0,36}/);assert.equal(q({do:'door'}).door,door);
assert.deepEqual(send({key:'x',do:'put',from:'study',days:[x]}),{error:'key'});assert.deepEqual(send({do:'put',from:'study',days:[x]}),{error:'key'});for(const d of ['take','load','list','door','news','add','store'])assert.deepEqual(send({key:door,do:d,from:'study',since:0}),{error:'key'},d);
clock=5e6;const put=(...days)=>send({key:door,do:'put',from:'study',days});assert.deepEqual(put(x,{day:'きのう'},null),{ok:true,n:1});assert.deepEqual(send({key:door,do:'put',from:'other',days:[x]}),{error:'bad'});assert.deepEqual(q({do:'take',from:'study',since:0}).items,[{at:5e6,data:x}]);assert.deepEqual(q({do:'take',from:'health',since:0}).items,[]);
clock=6e6;assert.equal(put(x).n,0,'同じ中身なら、届いた時刻も変えない');assert.deepEqual(q({do:'take',from:'study',since:5e6}).items,[]);assert.equal(put({...x,n:11}).n,1);assert.equal(q({do:'take',from:'study',since:5e6}).items[0].data.n,11);
for(let i=1;i<=28;i++)put({...x,day:'2026-10-'+p2(i)},{...x,day:'2026-11-'+p2(i)});assert.equal(Object.keys(props).filter(k=>k.startsWith('in:study:')).length,40);assert(props['in:study:2026-12-30']);ready();assert.deepEqual(put(x),{error:'new'});q({do:'pair'});assert.deepEqual(put(x),{error:'key'},'登録し直したら、前の door は使えない')}
/* 勉強タイマーとの重なり */
{const f=await imp('feed.js'),st=await imp('store.js'),M=6e4,s=(a,min,o={})=>({kind:'study',start:a*M,min,...o});assert.equal(f.overlap([[0,30*M,30*M]],[s(10,10)]),10*M);assert.equal(f.overlap([[0,30*M,15*M]],[s(0,30)]),15*M);assert.equal(f.overlap([[0,60*M,60*M]],[s(0,20,{end:60*M})]),20*M,'ひと休みを引きすぎない');assert.equal(f.overlap([[0,M,M]],[s(5,10)]),0);
assert.equal(f.clean({day:'x'}),null);assert.deepEqual(f.clean({day:'2026-12-30',ms:'a',n:3,ok:9,t:[[1,0,1],'x',[0,5,9]]}),{day:'2026-12-30',ms:0,n:3,ok:3,t:[[0,5,5]]});
const D='2026-12-30',x={day:D,ms:50*M,n:42,ok:31,t:[[100*M,150*M,50*M]]},own=()=>st.S.sessions.find(v=>v.id==='benrishi-'+D);st.S.sessions=[];f.apply(x);f.apply(x);assert.equal(st.S.sessions.length,1);assert.deepEqual([own().min,own().memo,own().title],[50,'42問・正解31','弁理士 短答']);
st.S.sessions.push({id:'t',day:D,title:'',...s(90,40)});assert(f.recount(D));assert.equal(own().min,20);assert.equal(own().memo,'42問・正解31、タイマーと重なる30分を除く');assert.equal(st.total(D,'study'),60);assert(!f.recount(D));own().min=5;f.recount(D);assert.equal(own().min,5,'手で直した分数は残す');st.S.sessions.pop();f.apply({...x,ms:51*M});assert.equal(own().min,51);f.apply({day:'2026-12-29',ms:1000,n:1,ok:1,t:[]});assert.equal(st.S.sessions.length,1);st.S.sessions=[]}
/* 2台の記録をまとめる */
{const {merge,share,same,wiped}=await imp('merge.js'),{blank}=await imp('store.js'),mk=o=>share({...blank(),since:'2026-12-01',...o}),s=(id,min=10,x={})=>({id,kind:'study',title:'',day:'2026-12-01',min,...x}),ids=o=>o.sessions.map(x=>x.id).sort().join(''),cp=o=>JSON.parse(JSON.stringify(o));
const both=(b,l,r)=>{const m=merge(b,l,r,9);assert(same(merge(b,l,m,9),m)&&same(merge(m,m,m,9),m)&&same(merge(m,m,r,9),r)&&same(merge(l,l,m,9),m),'くり返しても変わらない');return m};
assert(!('running'in mk({running:{}})));assert.equal(ids(both(null,mk({sessions:[s('a'),s('b')]}),mk({sessions:[s('b'),s('c')]}))),'abc');
const B=mk({sessions:[s('a'),s('b'),s('c')],days:{D:{note:'朝',wake:'06:00'}},goals:{study:60}});let L=cp(B),R=cp(B);
L.sessions=[s('a',99),s('c'),s('d')];R.sessions=[s('a'),s('b'),s('c',10,{memo:'m'}),s('e')];L.days.D.sleep='23:00';R.days.D.note='朝と昼';R.goals.read=30;R.mode='append';
let m=both(B,L,R);assert.equal(ids(m),'acde');assert.equal(m.sessions.find(x=>x.id==='a').min,99);assert.equal(m.sessions.find(x=>x.id==='c').memo,'m');assert.deepEqual(m.days.D,{note:'朝と昼',wake:'06:00',sleep:'23:00'});assert.deepEqual(m.goals,{study:60,read:30});assert.equal(m.mode,'append');
L=cp(B);R=cp(B);L.sessions=[s('a')];R.sessions[1].min=77;assert.equal(ids(both(B,L,R)),'ab');   // 消した c は消え、向こうで直した b は残る
L=cp(B);R=cp(B);L.days.D.note='わたし';R.days.D.note='あなた';m=merge(B,L,R,9);assert.equal(m.days.D.note,'わたし');assert.deepEqual(m.noteLog.D,[{at:9,text:'あなた'}]);
m=merge(null,mk({since:'2026-12-20'}),mk({mode:'append',vault:'v2',off:['x'],since:'2026-11-01'}));assert.deepEqual([m.mode,m.vault,m.off,m.since],['append','v2',['x'],'2026-11-01']);m=merge(null,mk({mode:'append',vault:'v2',off:['x']}),mk());assert.deepEqual([m.mode,m.vault,m.off],['append','v2',['x']]);
assert.equal(merge(null,mk({sessions:[{kind:'a',min:1,day:'d'},{kind:'a',min:1,day:'d'}]}),mk()).sessions.length,2);
const big=mk({sessions:[...'abcdefghij'].map(x=>s(x))});assert(wiped(big,mk())&&!wiped(big,mk({sessions:big.sessions.slice(2)})))}
console.log('ok');

// かすみのせりふ：こいしと同じ key がそろい、こいしのせりふが混ざらない
const ka=(await imp('looks/kasumi-lines.js')).default,own=new Set;
for(const k of l.KEYS)assert(ka[k]?.length||k==='koishiday',`かすみに ${k} が無い`);
for(const k in ka)for(const x of ka[k]){assert([...FACE,'serious','sad','flushed','ouch'].includes(x[0])&&PO.includes(x[2]),x[1]);assert([...x[1]].length<=48,x[1]);assert(!seen.has(x[1])&&!own.has(x[1]),x[1]);own.add(x[1])}
for(const k of [...Array(12)].map((_,i)=>`m${i+1}`).concat([...Array(7)].map((_,i)=>`w${i}`),'life'))assert(ka[k]?.length>=4,k);console.log('かすみのせりふ',own.size);
/* お酒の下調べ */
/* ワインの一覧：カタカナでも原語でも、色とシリーズで絞れる */
{const w=await imp('wines.js'),q=await imp('liquor.js'),{readFileSync}=await import('node:fs');assert.deepEqual(w.find('モンテス'),[]);await w.use(readFileSync(new URL('../js/wines.txt',import.meta.url),'utf8'));const f=(t,o)=>w.find(t,o),n=(t,o)=>f(t,o)[0]&&[f(t,o)[0].maker,f(t,o)[0].name];
for(const t of ['モンテス','Montes','ＭＯＮＴＥＳ','ﾓﾝﾃｽ'])assert.equal(n(t)?.[0],'Montes',t);for(const t of ['シャトーマルゴー','シャトー・マルゴー','Chateau Margaux','Château Margaux 2015'])assert.equal(n(t)?.[0],'Château Margaux',t);for(const t of ['パープル・エンジェル','purple angel'])assert.equal(n(t)?.[1],'Purple Angel',t);
assert.deepEqual(n('モンテス',{color:'泡'}),['Montes','Sparkling Angel Brut']);assert(f('モンテス',{color:'白'}).every(x=>x.color==='白'));assert.equal(n('モンテス クラシック カベルネ・ソーヴィニヨン',{grapes:['カベルネ・ソーヴィニヨン']})[1],'Cabernet Sauvignon (Classic)');
const S=w.series('Montes');for(const t of ['クラシック','アルファ'])assert(S.includes(t),t+S);const c=f('モンテス',{series:'クラシック'});assert(c.length>2&&c.every(x=>x.series==='クラシック'));assert.deepEqual([f('今日のワイン'),f('獺祭 純米大吟醸'),f('')],[[],[],[]]);
const b=q.bottle({...c.find(x=>x.name.startsWith('Cabernet')),kana:w.kanaOf('Montes')});assert.deepEqual([b.name,b.maker,b.series,b.color,b.grape],['Montes Cabernet Sauvignon (Classic)','モンテス（Montes）','クラシック','赤','カベルネ・ソーヴィニヨン']);assert(b.area.startsWith('チリ ')&&b.aroma.includes('カシス')&&b.food);
const e=q.scan('カートに入れる\n3,300 円 2,640 円 （税込）\nタイプ\n白ワイン\n容量\n750ml\n品種\nシャルドネ\nおすすめ料理\nパエリア\n味わい\n試しの文。香りは柑橘が中心です。');assert.deepEqual([e.price,e.grape,e.food,e.aroma],[2640,'シャルドネ','パエリア','香りは柑橘が中心です。'],JSON.stringify(e))}
{const q=await imp('liquor.js'),k=await imp('drinks.js');await q.ready();const s=(n,t)=>q.lookup(n,t).sure,g=(o,...p)=>p.map(x=>o?.[x]??null);
assert.deepEqual(g(s('獺祭 純米大吟醸45'),'type','area','style'),['日本酒','山口県','純米大吟醸']);assert.deepEqual(g(s('ヨナヨナエール')||s('よなよなエール'),'type','maker','area','style'),['ビール','ヤッホーブルーイング','長野県','アメリカンペールエール']);assert.deepEqual(g(s('シャブリ 2021'),'type','area','grape','year'),['ワイン','フランス ブルゴーニュ シャブリ','シャルドネ','2021']);
assert.deepEqual(g(s('オーパスワン'),'maker'),['オーパス・ワン・ワイナリー']);assert.equal(s('シャトー・モンペラ').grape,'');assert.deepEqual(g(s('赤ワイン'),'type','color','area'),['ワイン','赤','']);for(const n of ['','純米大吟醸','ラ','東京'])assert.equal(s(n),null,n);assert(q.lookup('朝日').list.length>1);assert.equal(s('獺祭','ワイン'),null);
const c=q.scan('品 種：シャルドネ100%\n産地：フランス／ブルゴーニュ\n生産者：<b>甲</b>\nヴィンテージ：2020');assert.deepEqual(g(c,'type','grape','area','maker','year'),['ワイン','シャルドネ100%','フランス ブルゴーニュ','<b>甲</b>','2020']);assert.deepEqual(g(q.scan('BAROLO\nD.O.C.G.\n2019'),'type','grape','area'),['ワイン','ネッビオーロ','イタリア ピエモンテ バローロ']);
assert.deepEqual(g(q.scan('卵 牛乳 2,000円 2026年12月27日'),'type','area','year'),['','','']);assert.equal(q.urlIn('見て https://a.jp/x?y=1 です'),'https://a.jp/x?y=1');assert.equal(q.urlIn('http://a.jp javascript:x'),'');assert.equal(q.clean('甲 2021 750ml | 乙ワイン 通販'),'甲 2021');
const n=k.note({...k.tidy({name:'甲',type:'ワイン',area:'伊 "北"',grape:'乙、丙'}),day:'2026-01-10'});assert(n.includes('region: "伊 \\"北\\""\ngrape: "乙、丙"'));assert.equal(k.about({}),'')}
/* 写真のzip：ほかの道具で壊れずに開ける */
{const {zip,base64}=await imp('zip.js'),{writeFileSync,mkdtempSync,rmSync}=await import('node:fs'),{execFileSync}=await import('node:child_process'),{tmpdir}=await import('node:os'),dir=mkdtempSync(tmpdir()+'/kz-'),data=Uint8Array.from({length:70000},(_,i)=>i*7%256);
const s=base64(zip([{name:'a-1.jpg',data:data.buffer},{name:'b-2.jpg',data:new Uint8Array([1,2,3]).buffer}]));writeFileSync(dir+'/x.zip',Buffer.from(s,'base64'));
const r=execFileSync('python3',['-I','-c','import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print([(n,len(z.read(n))) for n in z.namelist()])',dir+'/x.zip'],{encoding:'utf8'}).trim();rmSync(dir,{recursive:true});assert.equal(r,"[('a-1.jpg', 70000), ('b-2.jpg', 3)]");}
