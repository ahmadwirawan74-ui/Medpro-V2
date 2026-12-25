# Merakit lapisan ruang kerja menjadi satu paket: assets/widgets/ruang.bin (header JSON + berkas WebP) dan poligon objek.
import json, struct, io, sys, numpy as np, cv2
from PIL import Image
S=sys.argv[2].rstrip('/')+'/'; OUT=sys.argv[1]
m=json.load(open(S+'meta.json')); W,H=m['w'],m['h']; B={}
def webp(im,q=82,**k): f=io.BytesIO(); im.save(f,'WEBP',quality=q,method=6,**k); return f.getvalue()
for n in ['siang','pagi','sore','mendung','malam']:
    im=Image.open(S+f'dasar-{n}.png').convert('RGBA'); B['d-'+n]=webp(im,84,alpha_quality=90)
lp=Image.open(S+'lampu.png').convert('RGB'); B['lampu']=webp(lp.resize((W//2,H//2),Image.LANCZOS),80)
for n in ['ka','ki']: B['g-'+n]=webp(Image.open(S+f'gorden-{n}.png').convert('RGBA'),82,alpha_quality=90)
for j in range(3):
    for t in range(6):
        if j and t<2: continue   # dua tahap awal sama untuk semua jenis
        B[f't-{j}{t}']=webp(Image.open(S+f'tanam-{j}{t}.png').convert('RGBA'),84,alpha_quality=92)
for n in ['trofi','ambulans','roket','kaktus']: B['h-'+n]=webp(Image.open(S+f'hias-{n}.png').convert('RGBA'),84,alpha_quality=92)
for n in ['dinding','meja','laptop','karpet','kursi']:
    a=np.array(Image.open(S+f'masker-{n}.png').convert('RGBA')); g=a[...,:3].max(2) if a[...,3].min()>250 else a[...,3]
    g=cv2.resize(g,(W//2,H//2),interpolation=cv2.INTER_AREA); z=np.zeros((H//2,W//2,4),np.uint8); z[...,:3]=255; z[...,3]=g; print(n,g.min(),g.max(),round(float((g>127).mean()),3)); B['m-'+n]=webp(Image.fromarray(z),60,alpha_quality=80)
# poligon objek dari gambar ID
idp=np.array(Image.open(S+'id.png').convert('RGB')).astype(int); P={}
for k,(r,g) in m['id'].items():
    d=(abs(idp[...,0]-r)<10)&(abs(idp[...,1]-g)<10)&(idp[...,2]<100); u=(d.astype(np.uint8))*255
    u=cv2.morphologyEx(u,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); u=cv2.morphologyEx(u,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    cs,_=cv2.findContours(u,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cs=[c for c in cs if cv2.contourArea(c)>60]; cs.sort(key=cv2.contourArea,reverse=True)
    if not cs: print('KOSONG',k); continue
    P[k]=[[int(v) for v in cv2.approxPolyDP(c,1.5,True).reshape(-1)] for c in cs[:3]]; x,y,w,h=cv2.boundingRect(np.vstack(cs[:3])); print(k,len(cs),[len(q)//2 for q in P[k]],(x,y,w,h))
m['poli']=P; del m['id']; idx={}; o=0; data=b''
for n,b in B.items(): idx[n]=[o,len(b)]; data+=b; o+=len(b)
m['isi']=idx; hd=json.dumps(m,separators=(',',':')).encode(); open(OUT,'wb').write(b'MPRK'+struct.pack('<I',len(hd))+hd+data); print('total',round((len(hd)+len(data)+8)/1e3),'KB; dasar',[round(len(B['d-'+n])/1e3) for n in ['siang','pagi','sore','mendung','malam']],'lampu',round(len(B['lampu'])/1e3))
