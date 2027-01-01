"""Measure OSRM driving distances to a different eligible location, by filter."""
import csv, json, math, os, statistics, datetime, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

db=json.loads(Path('data/sg.js').read_text().split('=',1)[1].strip().rstrip(';'))
points=db['points']
def call(service, ids, query):
    coords=';'.join(f'{points[i][0]},{points[i][1]}' for i in ids)
    with urllib.request.urlopen(f'http://127.0.0.1:5000/{service}/v1/driving/{coords}?{query}',timeout=45) as r:
        data=json.load(r)
    assert data['code']=='Ok' and not data.get('fallback_speed_cells')
    return data

snaps=[]
for start in range(0,len(points),90):
    ids=list(range(start,min(start+90,len(points))))
    snaps.extend(call('table',ids,'destinations=0&generate_hints=false')['sources'])
# Conservative geometric screen only for the Singapore extract. Use the snapped
# coordinates to order candidates. Report only OSRM distances, never the bound.
assert len(snaps)==len(points)
assert all(103<s['location'][0]<105 and 1<s['location'][1]<2 for s in snaps)
def measure(i):
    x,y=snaps[i]['location']
    candidates=sorted((100000*math.hypot(snaps[j]['location'][0]-x,snaps[j]['location'][1]-y),j) for j in eligible if i!=j)
    best=math.inf
    target=None
    while candidates and candidates[0][0] <= best+30:
        n=12 if best==math.inf else 48
        subset=[j for _,j in candidates[:n]]
        candidates=candidates[n:]
        response=call('table',[i]+subset,'sources=0&annotations=distance&generate_hints=false')
        for j,s,d in zip(subset,response['destinations'][1:],response['distances'][0][1:]):
            assert s['location']==snaps[j]['location']
            if d is not None and 0<=d<best:
                best,target=d,j
    return i,target,best

def matches(group,mode):
    plug,power,_=group
    if mode=='all':return True
    if mode=='ac':return plug=='T2'
    return plug!='T2' and power>=int(mode)

out={'snapshot':db['date'],'generated':datetime.date.today().isoformat(),'stats':{}}
cache={}
with open('nearest.csv','w') as f,ThreadPoolExecutor(4) as pool:
    w=csv.writer(f)
    w.writerow(['filter','origin','backup','metres','snap_origin_m','snap_backup_m'])
    for mode in ('all','ac','50','100'):
        for family in ('all','standard'):
            eligible=tuple(i for i,p in enumerate(points) if any(matches(g,mode) and (family=='all' or g[0] in ('T2','CCS2')) for g in p[3]))
            key=family+'-'+mode
            if eligible in cache:
                out['stats'][key]=cache[eligible]
                continue
            values=list(pool.map(measure,eligible))
            for i,j,d in values:
                w.writerow([key,i,j,d,snaps[i]['distance'],snaps[j]['distance'] if j is not None else ''])
            vals=sorted(d for i,j,d in values if j is not None)
            i,j,m=max((item for item in values if item[1] is not None),key=lambda v:v[2])
            route=call('route',[i,j],'overview=simplified&geometries=polyline')
            line=route['routes'][0]
            record=dict(n=len(eligible),reachable=len(vals),mean=round(statistics.mean(vals),2),p95=vals[math.ceil(.95*len(vals))-1],maximum=m,a=i,b=j,snaps=[round(snaps[k]['distance']) for k in [i,j]],zero=vals.count(0),far=sum(snaps[k]['distance']>100 for k in eligible),line=line['geometry'] if abs(line['distance']-m)<20 else '')
            cache[eligible]=record
            out['stats'][key]=record
            print(key,points[i][2],points[j][2],{k:v for k,v in record.items() if k!='line'},flush=True)
js='window.roadMetrics='+json.dumps(out,separators=(',',':'))+';'
Path('data/roads.js').write_text(js+'\n')
print('METRICS '+js)
if 'GITHUB_STEP_SUMMARY' in os.environ:
    with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
        f.write('### Road metrics\n\n```js\n'+js+'\n```\n')
