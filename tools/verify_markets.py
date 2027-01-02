"""Verify city membership, connector totals and road outputs before publication."""
from pathlib import Path
import json,math
rows=[]
for c in 'SG NL FR NO MY HK US CN'.split():
    if c=='CN':
        mainland=json.loads(Path('data/markets/CN.json').read_text())
        assert mainland['points'] and all(g==[['Site',0,1]] for x,y,n,g in mainland['points'])
        print('CHECK mainland',len(mainland['points']))
    p=Path('data/urban',c+'.json')
    route=json.loads(p.read_text())
    db=json.loads(Path('data/sg.js').read_text().split('=',1)[1].strip().rstrip(';')) if c=='SG' else json.loads(Path('data/markets',('Shenzhen' if c=='CN' else c)+'.json').read_text())
    assert db['date']==route['date']
    pts=db['points']
    assert len(pts)==len(set((x,y) for x,y,*_ in pts))
    for x,y,n,groups in pts:
        assert -180<x<180 and -85<y<85 and groups and isinstance(n,str)
        for t,k,q in groups:assert 0<q<=50000 and 0<=k<=1500 and (t=='Site')==(c=='CN')
    idx=set(route['city'])
    assert idx and len(idx)==len(route['city'])
    for mode,s in route['stats'].items():
        def matches(g):
            if mode=='all':return True
            ac=g[0] in ['T1','T2','NACS-AC','GBT-AC']
            return ac if mode=='ac' else not ac and g[1]>=int(mode)
        eligible={i for i in idx if any(matches(g) for g in pts[i][3])}
        assert s['a'] in eligible and s['b'] in eligible and s['a']!=s['b']
        assert len(eligible)==s['n']>=s['reachable']>0 and s['maximum']>=s['mean']>=0
    stats=route['stats'].get('all',{})
    print('CHECK',c,len(pts),len(idx),stats.get('reachable'),stats.get('mean'),stats.get('maximum'))
    rows.append([c,route['name'],len(idx),stats.get('reachable'),stats.get('mean'),stats.get('maximum')])
Path('data/urban/summary.json').write_text(json.dumps(rows,ensure_ascii=False))
