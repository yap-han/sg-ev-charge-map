'use strict';
const markets={
 SG:['Singapore',[103.603,1.214,104.022,1.486],'Singapore','Screened LTA listings. Public access inferred from venue and operator.'],
 NL:['Netherlands',[3.3,50.7,7.3,53.65],'Amsterdam','Dutch public feed · supported plug types and selected operational statuses only.'],
 FR:['France',[-5.3,41.25,9.7,51.2],'Paris','Partial sample · mainland and Corsica in view. The full French registry is more extensive.'],
 NO:['Norway',[4.1,57.7,31.4,71.4],'Oslo','Sparse sample · many records lack confirmed public access. This understates coverage.'],
 MY:['Malaysia',[99.5,.7,119.6,7.5],'Kuala Lumpur','Partial sample · membership-only and unverified sites excluded.'],
 HK:['Hong Kong',[113.8,22.14,114.48,22.57],'Hong Kong','Very sparse sample · many sites lack plug quantities or ratings. Do not infer territory-wide gaps.'],
 US:['United States',[-125,24.2,-66.5,49.6],'New York','Partial sample · initial view shows the contiguous US. Counts include all listed regions. Many power ratings are missing.'],
 CN:['Mainland China',[73,17.5,135,54],'Shenzhen (2022–23)','Sparse public site sample · no connector or power estimates. Coverage depends on explicit public-access tags.']
};
const ui=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const code=Object.hasOwn(markets,params.get('market'))?params.get('market'):'SG',urban=params.get('area')==='city';
const [market,bounds,city,warning]=markets[code];
for(const [id,[label]] of Object.entries(markets))ui('market').add(new Option(label,id));
ui('market').value=code;
ui('area').options[1].textContent=city+' · 15 km radius';
ui('area').value=urban?'city':'full';
if(code==='CN')ui('area').options[0].textContent='Mainland sample';
function navigate(){
 const url=new URL(location.href);
 url.searchParams.set('market',ui('market').value);url.searchParams.set('area',ui('area').value);
 url.searchParams.set('layer',document.querySelector('[data-mode][aria-pressed=true]')?.dataset.mode||'heat');
 url.searchParams.set('type',ui('type').value);location.assign(url)
}
ui('market').onchange=ui('area').onchange=navigate;
const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r.json()};
async function start(){
 const config=window.atlasConfig;
 const historic=urban&&code==='CN';
 const data=code==='SG'?config.data:await get('data/markets/'+(historic?'Shenzhen':code)+'.json');
 const route=urban?await get('data/urban/'+code+'.json'):null;
 if(route&&route.date!==data.date)throw Error('Snapshot mismatch');
 config.market=code;config.urban=route;config.sites=code==='CN';
 config.name=urban?city+' · 15 km':market;
 if(urban&&!route.stats.all)ui('area').options[1].textContent=city+' · points only';
 config.layer=['points','both','heat'].includes(params.get('layer'))?params.get('layer'):'heat';
 config.data=data;config.bounds=bounds;
 if(urban){
   const {x,y}=route,dx=.15/Math.cos(y*Math.PI/180);
   config.bounds=[x-dx,y-.15,x+dx,y+.15]
 }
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
 ui('scope').textContent=historic?'Historical Shenzhen public sites, Sep 2022–Feb 2023. Separate dataset. Distances use modern roads and approximate pin positions. The coordinate reference is unverified.':warning+(urban?' Both endpoints lie within 15 km of the centre. Road statistics use all listed plugs.':code==='SG'?'':' Select the city area for routed distances.');
 if(config.sites)ui('query').placeholder='Search site name or ID';
 document.title=config.name+' · Charge Atlas';
 const script=document.createElement('script');script.src='map.js?v=8';script.onerror=fail;document.body.append(script)
}
function fail(){ui('scope').textContent='This snapshot could not load. Reload the page or select a different area.'}
start().catch(fail);
const compare=document.querySelector('.compare');
compare.ontoggle=async()=>{
 if(!compare.open||ui('comparison').childElementCount)return;
 try{
   for(const [c,name,n,count,mean,max] of await get('data/urban/summary.json')){
     const row=ui('comparison').insertRow(),link=document.createElement('a');
     link.href='?market='+c+'&area=city';link.textContent=c==='CN'?name+' (2022–23)':name;
     row.insertCell().append(link);
     for(const v of [n.toLocaleString(),count?.toLocaleString()||'—',mean==null?'—':(mean/1000).toFixed(2)+' km',max==null?'—':(max/1000).toFixed(2)+' km'])row.insertCell().textContent=v;
   }
 }catch{compare.querySelector('p').textContent='Comparison unavailable. This table requires an online connection.'}
};
