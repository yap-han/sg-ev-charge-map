'use strict';
const cities={
 SG:['Singapore','Local baseline','Screened LTA data includes public housing car parks.'],
 NL:['Amsterdam','Dense charging network','Compare typical spacing with the largest gap in the Dutch public feed.'],
 US:['New York','River crossings','Explore how bridges and tunnels affect backup drives. Coverage is partial.'],
 FR:['Paris','Charging speed mix','Compare AC and fast DC coverage. The sample favours fast chargers.'],
 MY:['Kuala Lumpur','Regional comparison','A nearby urban reference with only 60 sites in this sample.'],
 NO:['Oslo','Sparse sample','Only 26 qualifying sites. Missing access records can inflate gaps.'],
 HK:['Hong Kong','Sparse sample','Only 17 qualifying sites. Too few to assess territory-wide access.'],
 CN:['Shenzhen','Historical sample','Public sites from 2022–23 with newer roads. Connector counts and the coordinate reference are unverified.']
};
const ui=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const requested=params.get('city')||params.get('market');
const code=Object.hasOwn(cities,requested)?requested:'SG';
const [city,focus,warning]=cities[code];
for(const [id,[label]] of Object.entries(cities))ui('market').add(new Option(label,id));
ui('market').value=code;
function urlFor(id){
 const url=new URL(location.pathname,location.origin);
 url.searchParams.set('city',id);
 url.searchParams.set('layer',document.querySelector('[data-mode][aria-pressed=true]')?.dataset.mode||'heat');
 if(id!=='CN')url.searchParams.set('type',ui('type').value);
 return url.href
}
ui('market').onchange=()=>location.assign(urlFor(ui('market').value));
const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r.json()};
async function start(){
 const config=window.atlasConfig;
 const historic=code==='CN';
 const data=await get('data/cities/'+code+'.json'),route=data.route;
 if(route.date!==data.date||route.name!==city)throw Error('Snapshot mismatch');
 config.market=code;config.urban=route;config.sites=historic;
 config.name=city;
 const {x,y}=route,dx=.15/Math.cos(y*Math.PI/180);
 config.bounds=[x-dx,y-.15,x+dx,y+.15];
 config.data=data;
 config.layer=['points','both','heat'].includes(params.get('layer'))?params.get('layer'):'heat';
 if(code!=='SG'){
   config.offline=null;
   const types=[...new Set(data.points.flatMap(p=>p[3].map(g=>g[0])))].sort();
   config.models=[[config.sites?'Mapped public sites':'All listed plug types',types],...types.map(t=>[t,[t]])];
   ui('vehicleLabel').textContent='Connector';
   config.source=code==='NL'?'NDW · DOT-NL':config.sites?'OpenStreetMap contributors · Geofabrik':'Open Charge Map contributors · CC BY 4.0';
   config.sourceURL=code==='NL'?'https://www.ndw.nu/dataportalen/dot-nl':config.sites?'https://www.openstreetmap.org/copyright':'https://openchargemap.org/about/terms';
   ui('licence').textContent=code==='NL'?'NDW open data terms':config.sites?'ODbL 1.0':'Source licences';
   ui('licence').href=code==='NL'?'https://docs.ndw.nu/algemeen/data-gebruiksvoorwaarden/':config.sites?'https://opendatacommons.org/licenses/odbl/1-0/':'https://github.com/yap-han/sg-ev-charge-map#international-data';
   if(code==='US')config.source+=' · AFDC / NREL, US DOE';
   if(code==='NO')config.source+=' · NOBIL by Enova, CC BY 4.0';
   if(code==='FR')config.source+=' · data.gouv.fr, Open Licence';
   if(historic){
     config.source='UrbanEV · Li et al. · study ends Feb 2023';config.sourceURL='https://github.com/IntelligentSystemsLab/UrbanEV';
     ui('licence').textContent='CC0 1.0';ui('licence').href='https://creativecommons.org/publicdomain/zero/1.0/'
   }
   ui('base').textContent='Map tiles loading';
 }
 if(config.sites){ui('type').options[0].textContent='All mapped sites';ui('type').disabled=ui('vehicle').disabled=true;ui('countLabel').textContent='Public sites'}
 else if(['ac','50','100'].includes(params.get('type')))ui('type').value=params.get('type');
 ui('scope').textContent=focus+' · '+warning;
 if(config.sites)ui('query').placeholder='Search site name or ID';
 document.title=city+' · Charge Atlas';
 const script=document.createElement('script');script.src='map.js?v=9';script.onerror=fail;document.body.append(script)
}
function fail(){ui('scope').textContent='This city sample could not load. Reload or select another city.'}
start().catch(fail);
async function comparison(){
 const rows=await get('data/urban/summary.json');
 const body=ui('comparison');
 for(const [id,[name,focus,note]] of Object.entries(cities)){
   const [,label,n,count,mean,max]=rows.find(r=>r[0]===id);
   if(label!==name)throw Error('Mismatched city');
   const row=body.insertRow(),link=document.createElement('a');
   if(id===code){row.className='active';link.setAttribute('aria-current','page')}
   link.href='?city='+id;link.textContent=name;
   const th=document.createElement('th');th.scope='row';th.append(link);row.append(th);
   for(const v of [n.toLocaleString('en-SG'),count?.toLocaleString('en-SG')||'—',mean==null?'—':(mean/1000).toFixed(2)+' km',max==null?'—':(max/1000).toFixed(2)+' km'])row.insertCell().textContent=v;
   const desc=row.insertCell(),strong=document.createElement('strong');
   strong.textContent=focus;desc.append(strong,' · '+note)
 }
}
comparison().catch(()=>{ui('caution').textContent='City comparison unavailable. Reload to try again.'});
