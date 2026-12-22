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
console.log('ok');
