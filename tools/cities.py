"""Keep only sampled sites and remap the route endpoint IDs into each city bundle."""
import json
from pathlib import Path
out=Path('data/cities')
out.mkdir(exist_ok=True)
for code in 'SG NL US FR MY NO HK CN'.split():
    data=json.loads(Path('data/sg.js').read_text().split('=',1)[1].strip().rstrip(';')) if code=='SG' else json.loads(Path('data/markets',('Shenzhen' if code=='CN' else code)+'.json').read_text())
    route=json.loads(Path('data/urban',code+'.json').read_text())
    assert route['date']==data['date']
    ids=route['city']
    mapping={old:new for new,old in enumerate(ids)}
    points=[data['points'][i] for i in ids]
    for metric in route['stats'].values():
        for key in ['a','b']:
            metric[key]=mapping[metric[key]]
    route['city']=list(range(len(ids)))
    assert route['stats']['all']['n']==len(points)
    print(code,len(points),route['name'])
    (out/(code+'.json')).write_text(json.dumps(dict(points=points,date=data['date'],route=route),ensure_ascii=False,separators=(',',':')))
