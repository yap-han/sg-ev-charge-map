"""Screen and normalise public infrastructure. Run from the repository root."""
import sys,json,gzip,math,datetime,re
from pathlib import Path
from collections import Counter,defaultdict
dest=Path('out')
dest.mkdir(exist_ok=True)
today=datetime.date.today().isoformat()
def save(c,records,date):
    grouped=defaultdict(Counter)
    labels={}
    for x,y,name,plug,power,n in records:
        k=round(float(x),6),round(float(y),6)
        if not (-180<=k[0]<=180 and -85<k[1]<85) or not 0<n<5000:continue
        grouped[k][plug,power]+=n
        labels.setdefault(k,str(name or 'Charging location')[:96])
    pts=[[x,y,labels[x,y],[[t,p,n] for (t,p),n in sorted(gs.items())]] for (x,y),gs in sorted(grouped.items())]
    assert pts
    print('RESULT',c,len(pts),sum(n for *_,groups in pts for t,p,n in groups),Counter(t for *_,groups in pts for t,p,n in groups),flush=True)
    (dest/(c+'.json')).write_text(json.dumps(dict(date=date,points=pts),ensure_ascii=False,separators=(',',':'),allow_nan=False))
def ocm(c):
    plugs={1:'T1',2:'CHAdeMO',25:'T2',1036:'T2',32:'CCS1',33:'CCS2',1038:'GBT-AC',1039:'GBT-AC',1040:'GBT-DC'}
    for file in sorted(Path('ocm/data',c).glob('*.json')):
        p=json.loads(file.read_text(encoding='utf-8-sig'))
        if p.get('DataProviderID') not in (1,2,19,28) or p.get('UsageTypeID') not in (1,5) or p.get('StatusTypeID')!=50 or p.get('OperatorID')==23:continue
        a=p['AddressInfo']
        if re.search(r'\b(private|residents? only|employees? only|staff only|customer[s]? only|tenant[s]? only|fleet only|members? only|tesla only)\b',str(a.get('Title'))+' '+str(p.get('UsageCost')),re.I):continue
        for g in p.get('Connections') or []:
            t=plugs.get(g.get('ConnectionTypeID'))
            if g.get('ConnectionTypeID')==27 and g.get('CurrentTypeID') in [10,20,30]:t='NACS-DC' if g['CurrentTypeID']==30 else 'NACS-AC'
            if not t or g.get('StatusTypeID') not in (None,0,10,20,50):continue
            n=int(g.get('Quantity') or 0)
            if n<=0:continue
            kw=float(g.get('PowerKW') or 0)
            yield a['Longitude'],a['Latitude'],a.get('Title'),t,kw if 0<kw<=1500 else 0,n
def nl():
    seen=set()
    for p in json.load(gzip.open('nl.gz')):
        if p.get('publish') is False:continue
        a=p.get('coordinates') or {}
        for v in p.get('evses') or []:
            if v.get('status') not in ('AVAILABLE','CHARGING','OCCUPIED','RESERVED','BLOCKED') or set(v.get('parking_restrictions') or [])&{'CUSTOMERS','EMPLOYEES','PERMIT_HOLDERS'}:continue
            for g in v.get('connectors') or []:
                t={'IEC_62196_T2':'T2','IEC_62196_T2_COMBO':'CCS2','CHADEMO':'CHAdeMO','IEC_62196_T1':'T1'}.get(g.get('standard'))
                key=(p.get('party_id'),v.get('evse_id') or v.get('uid'),g.get('id'))
                if not t or key in seen or not a:continue
                seen.add(key)
                kw=float(g.get('max_electric_power') or 0)/1000
                yield a['longitude'],a['latitude'],p.get('name') or p.get('address') or p.get('city'),t,kw if 0<kw<=1500 else 0,1
def china():
    import osmium
    from shapely.geometry import shape,Point
    excluded=[shape(f['geometry']) for f in json.load(open('regions.json'))['features'] if f['properties']['id'] in ('hong-kong','macau','macao','hongkong')]
    assert len(excluded)>=2
    class Public(osmium.SimpleHandler):
        def add(self,t,x,y):
            if t.get('amenity')!='charging_station' or t.get('access') not in ('yes','public','permissive') or t.get('motorcar')=='no' or t.get('bicycle')=='designated':return
            if any(g.contains(Point(x,y)) for g in excluded):return
            if t.get('bicycle')=='yes' and t.get('motorcar')!='yes':return
            rows.append((x,y,t.get('name') or t.get('operator') or 'Public charging site','Site',0,1))
        def node(self,n):
            self.add(n.tags,n.location.lon,n.location.lat)
        def way(self,w):
            ps=[p for p in w.nodes if p.location.valid()]
            if ps:self.add(w.tags,sum(p.lon for p in ps)/len(ps),sum(p.lat for p in ps)/len(ps))
    rows=[]
    Public().apply_file('stations.osm.pbf',locations=True)
    return rows
if sys.argv[1]=='CN':save('CN',china(),today)
elif sys.argv[1]=='NL':save('NL',nl(),today)
else:
    for c in 'HK MY NO US FR'.split():save(c,ocm(c),sys.argv[1])
