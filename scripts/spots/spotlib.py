import json
L=json.load(open('/tmp/gtadbsrc/gtadb.org/map/data/6/landmarks.json'))
def build(S,path):
  out=[]
  for i,(name,g,lid,conf,hint) in enumerate(S,1):
    sp={'n':i,'name':name,'group':g,'sure':conf}
    if hint: sp['hint']=hint
    if lid:
      v=L[lid]; x,y=v[1]
      sp['x']=round((x+16384-5120)/15104,5); sp['y']=round((16384-y-5120)/20992,5)
      sp['near']=v[0].replace('?, ',''); sp['gtadb']=lid
    out.append(sp)
  json.dump(out,open(path,'w'),ensure_ascii=False,indent=1)
  for s in out: print(s['n'],s['sure'],s['name'],'|',s.get('near'))
