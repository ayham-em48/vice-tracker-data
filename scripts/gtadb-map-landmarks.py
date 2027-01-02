import json,sys,re
src,out=sys.argv[1],sys.argv[2]
X0,Y0,W,H=5120,5120,15104,20992
d=json.load(open(src))
SKIP=re.compile(r'^(l\d+|unconfirmed|enterable|demolished|reused|closed|mirrored|construction|events|//.*)$')
# Our own grouping of gtadb's tags into map categories (the app has an icon per category).
CATS=[
 ('food',['food','restaurant','fastfood','streetfood','deli','delit','ice','juice','drivethru']),
 ('bars',['bar','beer','drinks','nightclub','stripclub']),
 ('shops',['retail','convenience','supermarket','liquor','electronics','jewels','souvenirs','pharmacy','flowers','bargain','pawn']),
 ('clothes',['clothes','casual','formal','shoes','sportswear','streetwear','clothing','thrift']),
 ('style',['hair','tattoos','gym']),
 ('cars',['gas','garage','modshop','paynspray',"pay'n'spray",'carwash','racetrack','racing']),
 ('guns',['guns','gunrange']),
 ('money',['bank','loans']),
 ('hotels',['hotel']),
 ('homes',['residential','property','safehouse']),
 ('sights',['landmark','sculpture','curiosity','curiosities','park','statepark','natural','naturalfeature','point-of-interest','golf','volleyball','sports','leisure','marina','church','events']),
 ('transport',['transportation','airport','airbase','train','metro','metromover','ferry','blimp']),
 ('public',['government','public','police','hospital','jail','prison','utilities','utility','service']),
 ('work',['industrial','office','construction','agriculture','storage']),
]
TAG2CAT={t:c for c,ts in CATS for t in ts}
def category(tags):
  for t in tags:
    if t.startswith('#') and t[1:] in TAG2CAT: return TAG2CAT[t[1:]]
  for t in tags:
    if t in TAG2CAT: return TAG2CAT[t]
  return 'other'
rows=[]; skipped=0
for k,v in d.items():
  name,xy,_,real,_,_,tags=v[:7]
  if not (isinstance(xy,list) and len(xy)==2): skipped+=1; continue
  fx=(xy[0]+16384-X0)/W; fy=(16384-xy[1]-Y0)/H
  if not (0<=fx<=1 and 0<=fy<=1): skipped+=1; continue
  kind=next((t[1:] for t in tags if t.startswith('#')),None) or next((t for t in tags if not SKIP.match(t)),'')
  flags=('e' if 'enterable' in tags else '')+('u' if 'unconfirmed' in tags else '')
  rows.append([k,name.strip(),round(fx,5),round(fy,5),(real or '').strip(),kind,flags,category(tags)])
json.dump({"source":"https://map.gtadb.org","license":"GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org. https://creativecommons.org/licenses/by/4.0/ . Changed: positions converted to fractions of this map, tags shortened and grouped into categories, photos left out.",
 "fields":["id","name","x","y","realWorld","type","flags (e=enterable, u=unconfirmed)","category"],"landmarks":rows},open(out,'w'),ensure_ascii=False,separators=(',',':'))
print(len(rows),skipped)
