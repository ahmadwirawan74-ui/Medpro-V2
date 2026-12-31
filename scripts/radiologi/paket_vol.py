import os; KERJA=os.environ.get('MEDPRO_KERJA','kerja-radiologi')  # folder unduhan sumber, lihat docs/radiologi/SUMBER-CITRA.md
import numpy as np, io, sys, nibabel as nib
from scipy import ndimage as nd
from PIL import Image
sys.path.insert(0,KERJA)
from lihat import win, lembar
X=np.array([-1024,-200,-20,100,400,3071],float); Y=np.array([0,28,56,176,214,255],float)
komp=lambda v: np.interp(np.clip(v,-1024,3071),X,Y).round().astype(np.uint8)
def web(a,lossless=False,q=88):
    b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',lossless=lossless,quality=100 if lossless else q,method=6); return b.getvalue()
I=[]
# ---- hati
a=np.load(KERJA+'/slicer/CTLiver.npy',mmap_mode='r'); z0,z1,st=398,662,6
v=np.stack([np.asarray(a[:,:,k:k+st]).astype(np.float32).mean(2) for k in range(z0,z1,st)],2)[::-1,::-1]  # radiologi: kiri gambar = kanan pasien, atas = depan
bod=nd.binary_opening(v>-300,np.ones((9,9,1))); L,n=nd.label(bod); s=nd.sum(bod,L,range(1,n+1)); bod=L==1+int(np.argmax(s)); bod=np.stack([nd.binary_fill_holes(bod[:,:,k]) for k in range(v.shape[2])],2); v=np.where(nd.binary_dilation(bod,np.ones((5,5,1))),v,-1000)
xs=np.where(bod.any((1,2)))[0]; ys=np.where(bod.any((0,2)))[0]; v=v[max(0,xs[0]-3):xs[-1]+4,max(0,ys[0]-3):ys[-1]+4]; f=.7/.95; v=nd.zoom(v,(f,f,1),order=1); print('hati',v.shape)
c=komp(v); t=sum(len(web(c[:,:,k].T,True)) for k in range(c.shape[2])); print(' lossless',t//1000,'kB'); np.savez_compressed(KERJA+'/vol/hati.npz',c=c)
for k in range(2,c.shape[2],6): I.append((win(v[:,:,k].T,360,70),f'hati {k}',1))
# ---- MS
def rasv(f):
    n=nib.as_closest_canonical(nib.load(f)); return np.asarray(n.dataobj).astype(np.float32), n.header.get_zooms()[:3]
def pot(vols,mask,step,brain,ujung=(.02,.02)):
    pass
tot=0; H={}
def olah(id,files,gt,bm,iso):
    global tot
    g,zz=rasv(gt); b,_=rasv(bm); V={k:rasv(f)[0] for k,f in files.items()}
    st=3 if iso else 1
    kk=np.where((b>0).any((0,1)))[0]; k0,k1=kk[0],kk[-1]+1
    def sl(a,m='mean'):
        a=a[:,:,k0:k1]
        if not iso: return a
        n=(a.shape[2]//3)*3; a=a[:,:,:n].reshape(a.shape[0],a.shape[1],n//3,3); return a.mean(3) if m=='mean' else a.max(3)
    G=sl(g,'max')>0; B=sl(b,'max')>0; out={}
    # radiologi
    fl=lambda a:a[::-1,::-1]
    hd=None
    for k,v in V.items():
        w=sl(v); hi=np.percentile(w[B],99.7); o=np.clip(w/hi*235,0,255); out[k]=fl(o)
    m=np.zeros(B.shape,bool)
    for v in out.values(): m|=v>14
    m=nd.binary_opening(m,np.ones((3,3,1))); xs=np.where(m.any((1,2)))[0]; ys=np.where(m.any((0,2)))[0]; cut=(slice(max(0,xs[0]-2),xs[-1]+3),slice(max(0,ys[0]-2),ys[-1]+3))
    G=fl(G)[cut]; t=0
    # pangkas irisan di luar otak dan jaga beberapa di atas/bawah
    for k in out:
        o=out[k][cut].round().astype(np.uint8); out[k]=o; t+=sum(len(web(o[:,:,q].T,False,86)) for q in range(o.shape[2]))
    tot+=t; print(id,o.shape,[round(float(x),2) for x in zz],t//1000,'kB','irisan positif',int(G.any((0,1)).sum()),'lesi',nd.label(G)[1]); np.savez_compressed(f'{KERJA}/vol/{id}.npz',G=G,mm=np.array([zz[0],zz[1],3 if iso else zz[2]]),**out)
    q=int(np.argmax(G.sum((0,1))))
    for k in out: I.append((out[k][:,:,q].T,f'{id} {k} {q}',1))
P=KERJA+'/ms/'
for i in (15,26): olah(f'ms{i}',{s:P+f'cs{i}_{s}.nii.gz' for s in ('FLAIR','T1W','T1WKS','T2W')},P+f'gt{i}.nii.gz',P+f'cs{i}_brainmask.nii.gz',True)
for i in (5,11,12): olah(f'mslg{i:02d}',{s:P+f'lg{i:02d}_{s}.nii.gz' for s in ('study1_FLAIR','study2_FLAIR')},P+f'lgt{i:02d}.nii.gz',P+f'lg{i:02d}_brainmask.nii.gz',False)
print('MS total',tot//1000)
lembar(I,KERJA+'/vol3.png',8,190)
