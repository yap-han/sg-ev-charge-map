"""Routed spacing in 15 km urban study areas, using an OSRM car graph."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import sys,math,json,urllib.request,statistics
from scipy.spatial import cKDTree
code=sys.argv[1]
cities={'NL':('Amsterdam',4.9,52.37),'MY':('Kuala Lumpur',101.69,3.14),'CN':('Beijing',116.4,39.91),'FR':('Paris',2.35,48.86),'NO':('Oslo',10.75,59.91),'US':('New York',-73.98,40.75),'HK':('Hong Kong',114.17,22.32),'SG':('Singapore',103.85,1.3)}
name,x,y=cities[code]
def xyz(lon,lat):
    a,b=map(math.radians,(lon,lat))
    return [6371000*i for i in (math.cos(a)*math.cos(b),math.sin(a)*math.cos(b),math.sin(b))]
origin=xyz(x,y)
db=json.loads(Path('data/sg.js').read_text().split('=',1)[1].strip().rstrip(';')) if code=='SG' else json.loads(Path('out',code+'.json').read_text())
points=db['points']
city=[i for i,p in enumerate(points) if math.dist(origin,xyz(*p[:2]))<=15000]
print('MEASURE',code,len(city),flush=True)
def call(ids,route=False):
    coords=';'.join(f'{points[i][0]},{points[i][1]}' for i in ids)
    service='route' if route else 'table'
    query='overview=simplified' if route else 'sources=0&annotations=distance&generate_hints=false'
    with urllib.request.urlopen(f'http://127.0.0.1:5000/{service}/v1/driving/{coords}?{query}',timeout=45) as r:return json.load(r)
snaps={}
for k in range(0,len(city),80):
    ids=city[k:k+80]
    for i,s in zip(ids,call(ids)['destinations']):
        if s['distance']<=150:snaps[i]=xyz(*s['location'])
def measure(i):
    best=math.inf
    other=None
    n=min(14,len(active))
    done=set([i])
    while True:
        ds,js=tree.query(snaps[i],k=n)
        js=[active[j] for j in js if active[j] not in done]
        for k in range(0,len(js),64):
            chunk=js[k:k+64]
            for j,d in zip(chunk,call([i]+chunk)['distances'][0][1:]):
                if d is not None and d<best:best,other=d,j
            done.update(chunk)
        if n==len(active) or ds[-1]*.98>best+30:break
        n=min(len(active),n*3)
    return best,i,other
stats={}
with ThreadPoolExecutor(4) as pool:
    for mode in ('all','ac','50','100'):
        def valid(g):
            if mode=='all':return True
            ac=g[0] in ('T1','T2','GBT-AC','NACS-AC')
            return ac if mode=='ac' else not ac and g[1]>=int(mode)
        ids=[i for i in city if any(valid(g) for g in points[i][3])]
        active=[i for i in ids if i in snaps]
        if len(active)<2:continue
        tree=cKDTree([snaps[i] for i in active])
        rows=[r for r in pool.map(measure,active) if r[2]!=None]
        if not rows:continue
        m,i,j=max(rows)
        route=call([i,j],True)['routes'][0]
        print('MEASURE',mode,len(ids),len(rows),round(statistics.mean(d for d,*_ in rows)),m,flush=True)
        stats[mode]=dict(n=len(ids),reachable=len(rows),maximum=m,mean=statistics.mean(d for d,*_ in rows),a=i,b=j,line=route['geometry'] if abs(route['distance']-m)<20 else '')
Path('routes').mkdir(exist_ok=True)
Path('routes',code+'.json').write_text(json.dumps(dict(name=name,x=x,y=y,city=city,stats=stats,date=db['date']),separators=(',',':')))
