"""Build only the publishable subset. Keep the input outside the repository."""
from collections import Counter
from pathlib import Path
import json, re, sys

hdb = ('SHELL SINGAPORE PTE. LTD.', 'SP MOBILITY PTE. LTD.', 'STRIDES YTL PTE. LTD.',
       'CHARGE+ PTE. LTD.', 'COMFORTDELGRO ENGIE PTE. LTD.')
# Explicit retail or public destinations, in addition to named malls and fuel outlets.
public = set('''DUNEARN VILLAGE|JEM|JURONG POINT|JURONG POINT 1|JURONG POINT 2|WESTGATE|IMM|AMK HUB|PLAZA SINGAPURA|VIVOCITY|CAUSEWAY POINT|WATERWAY POINT|NORTHPOINT CITY|ONE HOLLAND VILLAGE|BUGIS+|CENTURY SQUARE|TAMPINES 1|PARKWAY PARADE|OG ALBERT COMPLEX|ION ORCHARD|ORCHARD CENTRAL|313@SOMERSET|313 @ SOMERSET|CHINATOWN POINT|SINGPOST CENTRE|WOODLANDS CIVIC CENTRE|888 PLAZA|TAMPINES CENTRAL COMMUNITY COMPLEX|MARINA SQUARE|SUNTEC CITY|JEWEL CHANGI AIRPORT|NATIONAL LIBRARY BUILDING|GREAT WORLD|UNITED SQUARE|WISMA ATRIA|BEDOK MALL|KALLANG WAVE MALL|GRANTRAL MALL|RAFFLES CITY SHOPPING CENTRE|TANGS PLAZA|BUKIT PANJANG PLAZA|PAYA LEBAR SQUARE|PUNGGOL PLAZA|CITY SQUARE MALL|BEDOK INTEGRATED TRANSPORT HUB|COMPASS ONE|BUGIS JUNCTION|EAST COAST PARK CARPARK E1 (GROUND)|PASIR RIS PARK CAR PARK E OFF STREET PASSION WAVE @ PASIR RIS'''.split('|'))
restriction = re.compile(r'SEASON|STAFF ONLY|TENANT|RESIDENTS? ONLY|MEMBER|FLEET|EMPLOYEE|PRIVATE|EXCLUSIVE|RESTRICTED|LANDED|CONDOMINIUM|INDUSTRIAL|RESERVED|NO PUBLIC|COMMERCIAL VEHICLES ONLY')

def allowed(site, charger):
    name = site['name'].upper().strip()
    text = ' '.join([name,site['address'],charger['name'],charger['position']]).upper()
    if not name or restriction.search(text):
        return False
    if 'TESLA' in charger['operator'].upper() and (name,site['postalCode']) != ('DUNEARN VILLAGE','589472'):
        return False
    if re.match(r'^(BLKS?|BLOCK) +\d',name) and charger['operator'] in hdb:
        return True
    if name in public or re.match(r'^(?:CITIBANK )?(?:SHELL|SPC|CALTEX|ESSO|SINOPEC) ',name):
        return True
    return bool(re.search(r'\bMALL\b|SHOPPING CENTRE',name) and not re.search('RESIDEN|HOTEL|CLUB|OFFICE',name))

def build(batch):
    seen, out = set(), {}
    for s in batch['evLocationsData']:
        x,y = s['longtitude'],s['latitude']
        if not (103.55<x<104.15 and 1.15<y<1.50):
            continue
        for c in s['chargingPoints']:
            if not allowed(s,c):
                continue
            for p in c['plugTypes']:
                plug = {('AC','Type 2'):'T2',('DC','Combo 2'):'CCS2',('DC','CHAdeMO'):'CHAdeMO'}.get((p['current'],p['plugType']))
                if not plug:
                    continue
                kw = float(p['powerRating'])
                if not 0<kw<1000:
                    continue
                for e in p['evIds']:
                    if not e['evCpId'] or e['evCpId'] in seen:
                        continue
                    seen.add(e['evCpId'])
                    names, groups = out.setdefault((x,y),(set(),Counter()))
                    names.add(s['name'].strip().title()+' · '+s['postalCode'])
                    groups[(plug,kw)] += 1
    return [[x,y,' / '.join(sorted(names)),[[plug,kw,n] for (plug,kw),n in sorted(groups.items())]]
            for (x,y),(names,groups) in sorted(out.items())]

if __name__=='__main__':
    payload=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
    rows=build(payload)
    assert rows and all(not restriction.search(r[2].upper()) for r in rows)
    path=Path(__file__).resolve().parents[1]/'data'/'sg.js'
    path.write_text('window.chargeData='+json.dumps({'date':payload['LastUpdatedTime'],'points':rows},separators=(',',':'))+';\n',encoding='utf8')
    print('Pins',len(rows),'Connectors',sum(n for *_,groups in rows for _,_,n in groups))
    for mode,threshold in [('T2',0),('CCS2',50),('CCS2',100)]:
        counts=[sum(n for p,k,n in row[3] if p==mode and k>=threshold) for row in rows]
        print(mode,threshold,'pins',sum(bool(v) for v in counts),'connectors',sum(counts))
