import os; KERJA=os.environ.get('MEDPRO_KERJA','kerja-radiologi')  # folder unduhan sumber, lihat docs/radiologi/SUMBER-CITRA.md
import numpy as np, io, zlib
from scipy import ndimage as nd
from PIL import Image
z=np.load(KERJA+'/vol/ctb2.npz'); v=z['v'].astype(np.float32); M=z['M']
# potong kotak kepala
ada=(v>-300).any(2); xs=np.where(ada.any(1))[0]; ys=np.where(ada.any(0))[0]; x0,x1,y0,y1=xs[0],xs[-1]+1,ys[0],ys[-1]+1; print('kotak',x0,x1,y0,y1)
v=v[x0:x1,y0:y1]; M=M[x0:x1,y0:y1]; px=.4285; ke=.56; f=px/ke
v=nd.zoom(v,(f,f,1),order=1); M=nd.zoom(M.astype(np.float32),(f,f,1),order=1)>.5; print(v.shape)
s=nd.gaussian_filter(v,(1.1,1.1,.5)); csf=M&(s<17); kal=M&(s>85)
L=np.zeros(v.shape,np.uint8); L[M]=1; L[csf]=3
lab,n=nd.label(csf); ukur=nd.sum(csf,lab,range(1,n+1)); cx=v.shape[0]/2; best=[(int(u),i+1,tuple(int(q) for q in nd.center_of_mass(lab==i+1))) for i,u in enumerate(ukur) if u>300]; best.sort(reverse=True); print(best[:8])
np.savez_compressed(KERJA+'/vol/ctb3.npz',v=v.astype(np.int16),L=L,kal=kal)
# kompanding
X=np.array([-1024,-200,-20,100,400,3071],float); Y=np.array([0,28,56,176,214,255],float)
c=np.interp(np.clip(v,-1024,3071),X,Y).round().astype(np.uint8)
tot=0; tw=0
for k in range(c.shape[2]):
    b=io.BytesIO(); Image.fromarray(c[:,:,k].T).save(b,'WEBP',lossless=True,quality=100,method=6); tw+=b.tell()
a=c.transpose(2,1,0); d=np.diff(np.concatenate([np.zeros((a.shape[0],a.shape[1],1),np.uint8),a],2).astype(np.int16),axis=2).astype(np.uint8)
print('webp lossless',tw//1000,'kB; delta+deflate',len(zlib.compress(d.tobytes(),9))//1000,'kB; voksel',c.size)
