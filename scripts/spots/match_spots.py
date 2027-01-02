import json,re,glob,os,collections,sys
L=json.load(open('/tmp/gtadbsrc/gtadb.org/map/data/6/landmarks.json'))
X0,Y0,W,H=5120,5120,15104,20992
def frac(x,y): return round((x+16384-X0)/W,5), round((16384-y-Y0)/H,5)
def norm(s): return ' '.join(re.sub(r"[^a-z0-9 ]",' ',s.lower().replace('&',' and ').replace("'",'')).split())
ALIAS={'vcia':'Vice City International Airport','thrillbilly':'Thrillbilly Mud Club','three needles':'Three Needles','hoffman observatory':'Hoffman Observatory','gellhorn international raceway':'Gellhorn International Raceway'}
named=[];byarea=collections.defaultdict(list)
for k,v in L.items():
  if not v[1]: continue
  parts=[p.strip() for p in v[0].split(',')]
  nm=parts[0]
  for p in parts[1:]: byarea[norm(p)].append(v[1])
  if nm and nm not in ('?','_') and not nm.startswith('_') and len(norm(nm))>=5:
    named.append((k,norm(nm),norm(v[0]),v))
# area anchors: landmark whose name equals the area
MAN={'mount kalaga visitor center':'L3817','vice dale county':None,'kelly county':None,'lummox county':None,'leonard county':None,'mariana county':None,'saltrock bridge':'L589','mile zero air station':'L354','southpoint airfield':'L1562','breakwater quarry':'L5719','peregrine bay':'L3750','lake leonida':'L1000','lake bonner':'L1235','manifest canyon':'L1341','kalaga river':'L1920','kelly river':'L1928','saputka river':'L1350','nehrling river':'L3442','mount kalaga national park':'L530','grassrivers':'L625','frogswater':'L5455','pelican valley':'L4487','macalister gold mine':'L6942','tallaloko':'L2490','featherstone islands':'L6940','penmarch isle':'L842','seabell avenue':'L777','vice city':None}
def area_pos(a):
  if norm(a).endswith('county'): return None
  if norm(a) in MAN and MAN[norm(a)]: k=MAN[norm(a)]; return k,L[k]
  na=norm(ALIAS.get(norm(a),a))
  for k,n,full,v in named:
    if n==na and (len(full.split(' '))<=len(na.split(' '))+3 and ('county' in full or full==na or 'leonida' in full or 'goose key' in full or 'port gellhorn' in full or 'capri' in full)): return k,v
  for pre in ('north ','south ','east ','west ','northern ','southern '):
    if na.startswith(pre):
      r=area_pos(na[len(pre):]);
      if r: return r
  pts=byarea.get(na)
  if pts:
    xs=sorted(p[0] for p in pts); ys=sorted(p[1] for p in pts)
    return None,(f'{a} (middle of area)',[xs[len(xs)//2],ys[len(ys)//2]])
  return None
GENERIC={'bridge','park','port','marina','tunnel','parking lot','lake leonida','mount kalaga','peregrine bay','manifest canyon','lake bonner','mile zero air station','goliath global','saltrock bridge','waste transfer services','apollo aggregates','schlott construction','shoreline park','sculpture park','opulence','peacock','watch tower','white house','trailer','garage','cabin','electrical','containers','warehouse','water tank','river','breakwater','construction site','lifeguard tower','basketball courts','food mart','capri','big pine','fleeca','ammu nationrockridge','ammu nation','lake leonida','dawson dam','tortoise lake','kalaga reservoir','nehrling river','lake tallaloko','three toe lake','parking lot','parking garage','water tower','gas station','basketball court','lifeguard','train station','park apartments','xero gas station','arrow gas station','public toilets','boat ramp','apartments','marina','motel','trailer park','cell tower','radio tower','bus station','metro station'}
CNT=collections.Counter(n for k,n,f,v in named)
out={}
for f in sorted(glob.glob(sys.argv[1]+'/*.txt')):
  set_=os.path.basename(f)[:-4]; rows=[]
  for line in open(f):
    n,name,county,area,loc=line.rstrip('\n').split('|')
    nl=norm(loc); na=norm(area)
    best=None
    for k,nm,full,v in named:
      if nm in GENERIC: continue
      if re.search(r'\b'+re.escape(nm)+r'\b',nl):
        inarea = na in full or any(w in full for w in na.split() if len(w)>4)
        score=(inarea,len(nm))
        if not best or score>best[0]: best=(score,k,v)
    sp={'n':int(n),'name':name,'area':area,'hint':loc}
    if best and (best[0][0] or (CNT[norm(best[2][0].split(',')[0])]==1 and best[0][1]>=10)):
      k,v=best[1],best[2]; sp['sure']='near'; sp['gtadb']=k; sp['near']=v[0].replace('?, ',''); sp['x'],sp['y']=frac(*v[1])
    else:
      r=area_pos(area)
      if r:
        k,v=r; sp['sure']='area'; sp['near']=v[0].replace('?, ','')
        if k: sp['gtadb']=k
        sp['x'],sp['y']=frac(*v[1])
      else: sp['sure']='none'
    rows.append(sp)
  rows.sort(key=lambda s:s['n']); out[set_]=rows
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
c=collections.Counter(s['sure'] for r in out.values() for s in r); print(c)
for s_,r in out.items():
  for s in r:
    if s['sure']!='area': print(s_,s['n'],s['sure'],'|',s['hint'][:60],'=>',s.get('near'))
print('--- none / area anchors')
print(collections.Counter((s['area'],s.get('near')) for r in out.values() for s in r if s['sure']!='near').most_common(80))
