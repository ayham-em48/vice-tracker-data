# 512px tiles for 2x/3x phone screens: hd/{z}/{x}/{y}.jpg is the 2x2 block of 256px tiles at zoom z+1,
# shown at the same on-screen size as a 256px tile at zoom z. Same sharpness, a quarter of the requests.
import os,sys,math
from PIL import Image
src=sys.argv[1]  # the 256px pyramid, e.g. map/gtadb-yanis-v18
ZMAX=max(int(z) for z in os.listdir(src) if z.isdigit())
BG=(44,103,164); n=0
for z in range(0,ZMAX):
  d1=os.path.join(src,str(z+1)); xs=[int(x) for x in os.listdir(d1)]
  ys=[int(f[:-4]) for x in xs for f in os.listdir(os.path.join(d1,str(x)))]
  for tx in range(0,max(xs)//2+1):
    for ty in range(0,max(ys)//2+1):
      c=Image.new('RGB',(512,512),BG); any_=False
      for i in range(2):
        for j in range(2):
          p=os.path.join(d1,str(2*tx+i),f'{2*ty+j}.jpg')
          if os.path.exists(p): c.paste(Image.open(p),(i*256,j*256)); any_=True
      if not any_: continue
      o=os.path.join(src,'hd',str(z),str(tx)); os.makedirs(o,exist_ok=True)
      c.save(os.path.join(o,f'{ty}.jpg'),quality=90,subsampling=0); n+=1
print(n,'hd tiles, zoom 0 ..',ZMAX-1)
