# Re-cuts gtadb's YANIS V18 tiles (maps/tiles/6/yanis,18/{z}/{z},{y},{x}.jpg, world 32768px at z5)
# into a standard {z}/{x}/{y}.jpg pyramid of the island crop, legend panel removed.
import os,sys,math,shutil
from PIL import Image
# usage: gtadb-map-tiles.py <gtadb tile set dir> <out dir> [scale]
# scale 1: a tile set whose deepest gtadb zoom is 5 (YANIS); scale 2: deepest zoom 6 (Day).
src,out=sys.argv[1],sys.argv[2]
K=int(sys.argv[3]) if len(sys.argv)>3 else 1
X0,Y0,X1,Y1=5120*K,5120*K,20224*K,26112*K   # the island, in gtadb world pixels at the deepest zoom
W,H=X1-X0,Y1-Y0
BG=tuple(int(v) for v in (sys.argv[4].split(',') if len(sys.argv)>4 else (44,103,164))); S=256; ZMAX=7+(K-1)
cache={}
def srct(gz,x,y):
  p=os.path.join(src,str(gz),f'{gz},{y},{x}.jpg')
  return Image.open(p).convert('RGB') if os.path.exists(p) else None
count=0
for Z in range(ZMAX,1,-1):
  f=2**(ZMAX-Z); off=X0//f; cutx=(X1-X0)/f
  nx=math.ceil(W/f/S); ny=math.ceil(H/f/S)
  for tx in range(nx):
    for ty in range(ny):
      px,py=tx*S+off, ty*S+(Y0//f)
      sx,sy=px//S,py//S; dx,dy=px-sx*S,py-sy*S
      lim=cutx-tx*S
      d=os.path.join(out,str(Z),str(tx)); os.makedirs(d,exist_ok=True)
      srcp=os.path.join(src,str(Z-2),f'{Z-2},{sy},{sx}.jpg')
      if dx==0 and dy==0 and lim>=S and os.path.exists(srcp):
        shutil.copyfile(srcp,os.path.join(d,f'{ty}.jpg')); count+=1; continue  # aligned: the original file, no re-compression
      c=Image.new('RGB',(2*S,2*S),BG)
      for i in range(2):
        for j in range(2):
          t=srct(Z-2,sx+i,sy+j)
          if t: c.paste(t,(i*S,j*S))
      tile=c.crop((dx,dy,dx+S,dy+S))
      if lim<S: tile.paste(BG,(max(0,int(lim)),0,S,S))
      tile.save(os.path.join(d,f'{ty}.jpg'),quality=95,subsampling=0); count+=1
for Z in (1,0):
  f=2**(ZMAX-Z); nx=math.ceil(W/f/S); ny=math.ceil(H/f/S)
  for tx in range(nx):
    for ty in range(ny):
      c=Image.new('RGB',(2*S,2*S),BG)
      for i in range(2):
        for j in range(2):
          p=os.path.join(out,str(Z+1),str(2*tx+i),f'{2*ty+j}.jpg')
          if os.path.exists(p): c.paste(Image.open(p),(i*S,j*S))
      d=os.path.join(out,str(Z),str(tx)); os.makedirs(d,exist_ok=True)
      c.resize((S,S),Image.LANCZOS).save(os.path.join(d,f'{ty}.jpg'),quality=95,subsampling=0); count+=1
# preview from zoom ZMAX-3 (1/8 size)
Z=ZMAX-3; f=8; pw,ph=math.ceil(W/f),math.ceil(H/f)
P=Image.new('RGB',(pw,ph),BG)
for tx in range(math.ceil(pw/S)):
  for ty in range(math.ceil(ph/S)):
    P.paste(Image.open(os.path.join(out,str(Z),str(tx),f'{ty}.jpg')),(tx*S,ty*S))
P=P.resize((1200,round(1200*P.height/P.width)),Image.LANCZOS)  # small: it's the first thing the map and Home banner load
P.save(os.path.join(out,'preview.webp'),quality=72,method=6)
print(count,W,H,P.size)
