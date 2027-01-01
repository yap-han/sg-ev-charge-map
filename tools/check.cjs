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
 const [list,bins]=context.aggregate(i,mode),sum=l=>l.reduce((s,r)=>s+r.n,0);
 assert.equal(sum(list),sum(bins));
 if(mode==='all'&&!i)assert.equal(sum(list),8311);
 if(mode==='ac')assert.equal(sum(list),7956);
 if(mode==='50')assert.equal(sum(list),341);
 if(mode==='100')assert.equal(sum(list),245);
 if(!i)console.log(mode,list.length,sum(list))
 }}
console.log('Passed all vehicle and filter combinations.')
