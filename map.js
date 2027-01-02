'use strict';
const cfg=window.atlasConfig, $=id=>document.getElementById(id), map=$('viewport'),layer=$('layer'),ctx=layer.getContext('2d');
const palette=['#bcebd3','#6cd0b4','#1dab98','#146e84','#3b3174'], heat=n=>palette[cfg.breaks.filter(k=>n>k).length];
const xy=([lon,lat])=>[(lon+180)/360,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2];
const siteSet=cfg.data.points.map(([lon,lat,name,groups])=>({lon,lat,name,groups,pt:xy([lon,lat])}));
const [x0,y0]=cfg.gridOrigin, dx=cfg.gridKm/(111.32*Math.cos(y0*Math.PI/180)),dy=cfg.gridKm/110.574;
function aggregate(index,type){
 const accepted=cfg.models[index][1],list=[],cells=new Map();
 for(const p of siteSet){
   const groups=p.groups.filter(([plug,power])=>accepted.includes(plug)&&(type==='all'||(type==='ac'?plug==='T2':plug!=='T2'&&power>=Number(type))));
   const n=groups.reduce((a,r)=>a+r[2],0);if(!n)continue;
   const a=Math.floor((p.lon-x0)/dx),b=Math.floor((p.lat-y0)/dy),k=a+','+b;
   const cell=cells.get(k)||{n:0,count:0,nw:xy([x0+a*dx,y0+(b+1)*dy]),se:xy([x0+(a+1)*dx,y0+b*dy])};
   cell.n+=n;cell.count++;cells.set(k,cell);list.push({...p,groups,n})
 }
 return [list,Array.from(cells.values())]
}
let mode='points',list=[],bins=[],center,zoom,minimum,w,h,selected=null,frame=0,timer,tiles=new Map(),hasBase=false;
const offline=new Image();offline.onload=()=>schedule();if(cfg.offline)offline.src=cfg.offline;
let routePoints=[], stats;
const km=m=>(m/1000).toFixed(2)+' km';
function decodeRoute(s){
 let i=0,lat=0,lon=0;const pts=[];
 function delta(){
   let part,shift=0,v=0;
   do{part=s.charCodeAt(i++)-63;v|=(part&31)<<shift;shift+=5}while(part>=32);
   return v&1?~(v>>1):v>>1
 }
 while(i<s.length){lat+=delta();lon+=delta();pts.push(xy([lon/1e5,lat/1e5]))}
 return pts
}
function metrics(){
 const car=+$('vehicle').value,kind=$('type').value, plugs=cfg.models[car][1];
 let total=0,fast=0;
 for(const p of siteSet)for(const [plug,kw,n] of p.groups)if(plugs.includes(plug)){
   total+=n;if(plug!=='T2'&&kw>=50)fast+=n
 }
 $('connectors').textContent=list.reduce((s,p)=>s+p.n,0).toLocaleString('en-SG');
 $('pinCount').textContent='Across '+list.length.toLocaleString('en-SG')+' locations';
 $('penetration').textContent=total?(100*fast/total).toFixed(1)+'%':'—';
 $('fastNote').textContent=fast+' of '+total.toLocaleString('en-SG')+' · DC ≥50 kW, all types';
 const road=window.roadMetrics, family=plugs.includes('CHAdeMO')?'all':'standard';
 stats=road?.snapshot===cfg.data.date?road.stats[family+'-'+kind]:null;
 if(stats?.n!==list.length)stats=null;
 $('longest').textContent=stats?km(stats.maximum):'—';
 $('avg').textContent=stats?km(stats.mean):'—';
 $('avgNote').textContent=stats&&stats.n!==stats.reachable?'Across '+stats.reachable+' reachable origins':'To nearest alternative';
 $('worst').disabled=!stats?.line;
 $('seeRoute').textContent=stats?.line?'Show road route ↗':'Nearest alternative';
}
function clearRoute(){
 routePoints=[];$('worst').setAttribute('aria-pressed','false');
 if(stats?.line)$('seeRoute').textContent='Show road route ↗'
}
function showGap(){
 if(routePoints.length){fit();return}
 if(!stats?.line)return;
 closeInfo();routePoints=decodeRoute(stats.line);
 const xs=routePoints.map(p=>p[0]),ys=routePoints.map(p=>p[1]);
 const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x,height=Math.max(...ys)-y;
 zoom=Math.max(minimum,Math.min(16,Math.log2(Math.min((w-110)/Math.max(width,1e-8),(h-225)/Math.max(height,1e-8))/256)));
 center=[x+width/2,y+height/2+20/world()];
 $('pinName').textContent=siteSet[stats.a].name+' → '+siteSet[stats.b].name;
 $('pinInfo').textContent=km(stats.maximum)+' by road · Start A to backup B';
 $('popup').hidden=false;$('worst').setAttribute('aria-pressed','true');$('seeRoute').textContent='Return to full map';
 schedule()
}
function drawGap(){
 if(!routePoints.length)return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
 routePoints.forEach((p,i)=>i?ctx.lineTo(...screen(p)):ctx.moveTo(...screen(p)));
 ctx.lineWidth=8;ctx.strokeStyle='#fff';ctx.stroke();ctx.lineWidth=4;ctx.strokeStyle='#96377f';ctx.stroke();
 for(const [name,p] of [['A',routePoints[0]],['B',routePoints[routePoints.length-1]]]){
   const [x,y]=screen(p);ctx.beginPath();ctx.arc(x,y,13,0,2*Math.PI);ctx.fillStyle='#71205e';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke();ctx.fillStyle='white';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,x,y)
 }
 ctx.restore()
}
$('worst').onclick=showGap;

function world(){return 256*2**zoom}
function screen(pt){return [(pt[0]-center[0])*world()+w/2,(pt[1]-center[1])*world()+h/2]}
function fit(){
 w=map.clientWidth;h=map.clientHeight;
 const [west,south,east,north]=cfg.bounds,tl=xy([west,north]),br=xy([east,south]);
 minimum=Math.log2(Math.min((w-15)/(br[0]-tl[0]),(h-38)/(br[1]-tl[1]))/256);
 zoom=minimum;center=[(tl[0]+br[0])/2,(tl[1]+br[1])/2-10/world()];
 const d=Math.min(2,window.devicePixelRatio||1);layer.width=w*d;layer.height=h*d;ctx.setTransform(d,0,0,d,0,0);closeInfo();schedule()
}
function setZoom(value,x=w/2,y=h/2){
 const old=world();zoom=Math.max(minimum,Math.min(18,value));const delta=1/old-1/world();
 center=[center[0]+(x-w/2)*delta,center[1]+(y-h/2)*delta];schedule()
}
function place(t,size){const [x,y]=screen([t.i/size,t.j/size]);Object.assign(t.img.style,{left:x+'px',top:y+'px',width:(world()/size+.5)+'px',height:(world()/size+.5)+'px'})}
function loadTiles(){
 if(!/^https?:$/.test(location.protocol))return;
 const z=Math.min(18,Math.round(zoom)),s=2**z,step=world()/s,keep=new Set();
 for(let i=Math.floor(center[0]*s-w/2/step);i<(center[0]*s+w/2/step);i++){
 for(let j=Math.floor(center[1]*s-h/2/step);j<(center[1]*s+h/2/step);j++){
 if(i<0||j<0||i>=s||j>=s)continue;
 const id=z+'/'+i+'/'+j;keep.add(id);if(tiles.has(id))continue;
 const img=new Image(),t={i,j,s,img};img.alt='';img.draggable=false;tiles.set(id,t);place(t,s);
 img.onload=()=>{if(tiles.has(id)&&!hasBase){hasBase=true;$('base').textContent='Map';paint()}};
 img.onerror=()=>{img.hidden=true};img.src='https://tile.openstreetmap.org/'+id+'.png';$('tiles').append(img)
 }}
 for(const [id,t] of tiles)if(!keep.has(id)){t.img.remove();tiles.delete(id)}
}
function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;for(const t of tiles.values())place(t,t.s);paint()});clearTimeout(timer);timer=setTimeout(loadTiles,160)}
function rect(b){let [x,y]=screen(b.nw),[r,d]=screen(b.se);return [x,y,r-x,d-y]}
function paint(){
 ctx.clearRect(0,0,w,h);
 if(!hasBase&&offline.naturalWidth){let [l,b,r,t]=cfg.offlineBounds;ctx.drawImage(offline,...rect({nw:xy([l,t]),se:xy([r,b])}))}
 if(mode!=='points'){ctx.globalAlpha=.79;for(const c of bins){ctx.fillStyle=heat(c.n/(cfg.gridKm**2));ctx.fillRect(...rect(c))}ctx.globalAlpha=1}
 if(mode!=='heat'){
 const radius=Math.min(6,Math.max(2.1,world()*.000005))*(mode==='both'?.8:1);
 ctx.fillStyle=mode==='both'?'#0e2939':'#006751';ctx.strokeStyle='#ffffff';ctx.lineWidth=.8;
 for(const p of list){const [x,y]=screen(p.pt);if(x<-8||x>w+8||y<-8||y>h+8)continue;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();ctx.stroke()}
 }
 drawGap();
 if(selected){ctx.strokeStyle='#d33b15';ctx.lineWidth=3;if(selected.pt){ctx.beginPath();ctx.arc(...screen(selected.pt),10,0,2*Math.PI);ctx.stroke()}else ctx.strokeRect(...rect(selected))}
}
function closeInfo(){clearRoute();selected=null;$('popup').hidden=true;paint()}
function show(p){
 clearRoute();
 selected=p;if(!p)return closeInfo();
 $('popup').hidden=false;$('pinName').textContent=p.name||p.n+' connectors in this cell';
 $('pinInfo').textContent=p.pt?p.groups.map(([plug,power,n])=>n+' × '+power+' kW '+(plug==='T2'?'Type 2':plug)).join('  ·  '):p.count+' locations · '+cfg.gridKm+' km × '+cfg.gridKm+' km';paint()
}
function pick(x,y){
 let winner=null,dist=13;
 if(mode!=='heat')for(const p of list){const [a,b]=screen(p.pt),d=Math.hypot(x-a,y-b);if(d<dist){dist=d;winner=p}}
 if(!winner&&mode!=='points')winner=bins.find(c=>{let [a,b,m,n]=rect(c);return x>=a&&y>=b&&x<a+m&&y<b+n});
 show(winner)
}
function refresh(){
 [list,bins]=aggregate(+$('vehicle').value,$('type').value);
 metrics();$('query').value='';$('results').hidden=true;closeInfo();
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 const key=$('legend');key.replaceChildren();
 function item(color,name,dot=false){const span=document.createElement('span'),icon=document.createElement('i');icon.style.background=color;if(dot)icon.className='pin';span.append(icon,document.createTextNode(name));key.append(span)}
 if(mode!=='heat')item(mode==='both'?'#0e2939':'#006751','Charging location',true);
 if(mode!=='points'){key.append('Connectors per km²');palette.forEach((c,i)=>item(c,i===4?'61+':((cfg.breaks[i-1]||0)+1)+'–'+cfg.breaks[i]))}
 if(!list.length)key.append('No matches. Try another charging type.')
}
const pointer=new Map();let origin,travelled=false;
function pos(e){const r=map.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);origin=pos(e);pointer.set(e.pointerId,origin);travelled=pointer.size>1;$('results').hidden=true};
map.onpointermove=e=>{
 if(!pointer.has(e.pointerId))return;
 let [a,b]=pointer.get(e.pointerId),[x,y]=pos(e);
 if(pointer.size===2){const [p,q]=Array.from(pointer).find(([id])=>id!==e.pointerId)[1];
 setZoom(zoom+Math.log2(Math.max(1,Math.hypot(p-x,q-y))/Math.max(1,Math.hypot(p-a,q-b))),(x+p)/2,(y+q)/2);travelled=true}
 else{if(Math.hypot(origin[0]-x,origin[1]-y)>4)travelled=true;center=[center[0]-(x-a)/world(),center[1]-(y-b)/world()];schedule()}
 pointer.set(e.pointerId,[x,y])
};
map.onpointerup=e=>{pointer.delete(e.pointerId);if(!travelled&&!pointer.size)pick(...pos(e))};
map.onpointercancel=e=>{pointer.delete(e.pointerId);travelled=true};
map.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom-Math.sign(e.deltaY)*.45,...pos(e))},{passive:false});
map.onkeydown=e=>{
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(dir){e.preventDefault();center=center.map((a,i)=>a+dir[i]*70/world());schedule()}
 if(e.key==='+'||e.key==='=')setZoom(zoom+1);if(e.key==='-')setZoom(zoom-1);if(e.key==='Escape')closeInfo()
};
$('plus').onclick=()=>setZoom(zoom+1);$('minus').onclick=()=>setZoom(zoom-1);$('reset').onclick=fit;$('close').onclick=closeInfo;
$('query').oninput=()=>{
 const q=$('query').value.trim().toLowerCase(),res=$('results');res.replaceChildren();res.hidden=!q;if(!q)return;
 const found=list.filter(p=>p.name.toLowerCase().includes(q)).slice(0,8);
 for(const p of found){const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>{res.hidden=true;$('query').value='';center=p.pt.slice();zoom=16;schedule();show(p)};res.append(b)}
 if(!found.length)res.textContent='No match in this selection.'
};
$('query').onkeydown=e=>{if(e.key==='Escape')$('results').hidden=true;if(e.key==='Enter'&&!$('results').hidden)$('results').querySelector('button')?.click()};
$('place').textContent=cfg.name;document.querySelector('h1').textContent='Public EV charging in '+cfg.name;
$('date').textContent=new Date(cfg.data.date.slice(0,10)+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const link=document.createElement('a');link.href=cfg.sourceURL;link.textContent=cfg.source;$('source').append(link,' · accessed '+$('date').textContent);
cfg.models.forEach(([label],i)=>$('vehicle').add(new Option(label,i)));
$('vehicle').onchange=$('type').onchange=refresh;
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;refresh()});
new ResizeObserver(fit).observe(map);fit();refresh();
