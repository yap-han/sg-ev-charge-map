const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
global.window={};require('../data/sg.js');require('../config.js');
const src=fs.readFileSync(__dirname+'/../map.js','utf8');
const context={window,document:{getElementById:()=>({getContext:()=>({})})}};
vm.createContext(context);vm.runInContext(src.split('let mode=')[0],context);
const points=window.chargeData.points;
assert.equal(points.length,1835);
assert.equal(new Set(points.map(x=>x.slice(0,2).join())).size,points.length);
for(const p of points){
 assert.ok(p[0]>103.5&&p[0]<104.2&&p[1]>1.15&&p[1]<1.5);
 assert.doesNotMatch(p[2],/private|season parking|condominium|staff only|members only|landed|tenant|fleet/i);
 for(const [,kw,n] of p[3])assert(kw>0&&Number.isInteger(n)&&n>0)
}
for(let i=0;i<window.atlasConfig.models.length;i++){
 for(const mode of ['all','ac','50','100']){
 const list=context.aggregate(i,mode),sum=l=>l.reduce((s,r)=>s+r.n,0);
 const peak=context.sample(list[0].pt,list,.32);
 assert(peak>=list[0].n/(2*Math.PI*.32**2)-1e-6);
 if(mode==='all'&&!i)assert.equal(sum(list),8311);
 if(mode==='ac')assert.equal(sum(list),7956);
 if(mode==='50')assert.equal(sum(list),341);
 if(mode==='100')assert.equal(sum(list),245);
 if(!i)console.log(mode,list.length,sum(list))
 }}
require('../data/roads.js');
assert.equal(window.roadMetrics.snapshot,window.chargeData.date);
vm.runInContext(src.slice(src.indexOf('let routePoints'),src.indexOf('function metrics()')),context);
for(const [name,s] of Object.entries(window.roadMetrics.stats)){
 const [family,mode]=name.split('-'),eligible=context.aggregate(family==='all'?0:1,mode);
 assert.equal(s.n,eligible.length);assert.equal(s.n,s.reachable);
 assert(s.maximum>=s.mean&&s.p95<=s.maximum&&s.mean>0&&s.a!==s.b);
 for(const i of [s.a,s.b])assert(eligible.some(p=>p.name===points[i][2]));
 const pts=context.decodeRoute(s.line);
 assert(pts.length>=2&&pts.every(p=>p.every(Number.isFinite)));
 for(const [index,pt] of [[s.a,pts[0]],[s.b,pts.at(-1)]]){
   const [lon,lat]=points[index];
   const y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2;
   assert(Math.hypot(pt[0]-(lon+180)/360,pt[1]-y)*40075000<Math.max(...s.snaps)+10)
 }
}
console.log('Passed vehicle filters, road coverage and route endpoint checks.')

const one=[{pt:[0,0],n:4,lat:0}],scale=400750,km=.32;
const pixels=context.field(one,()=>[20.5,20.5],scale,km,41,41,1);
assert(Math.abs(pixels.reduce((a,b)=>a+b,0)/100-4)<.001);
assert(Math.abs(pixels[840]-context.sample([0,0],one,km))<.00001);
assert(Math.abs(context.kernel(60,scale,km)-2*context.kernel(0,scale,km))<1e-8);
assert(context.bandwidth(5000)>km);
console.log('Passed heatmap weight, centre, latitude and scale checks.');
