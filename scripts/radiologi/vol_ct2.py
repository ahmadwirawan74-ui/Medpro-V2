import os; KERJA=os.environ.get('MEDPRO_KERJA','kerja-radiologi')  # folder unduhan sumber, lihat docs/radiologi/SUMBER-CITRA.md
import sys; sys.path.insert(0,KERJA)
from lihat import *
from scipy import ndimage as nd
from skimage.morphology import disk, ball, convex_hull_image
v=np.load(KERJA+'/vol/ctb.npy').astype(np.float32)[:,:,17:67]
px=.4285; bone=nd.gaussian_filter(v,(1,1,.4))>230
# buang penyangga kepala: ambil komponen tulang terbesar
L,n=nd.label(bone); s=nd.sum(bone,L,range(1,n+1)); bone=L==(1+int(np.argmax(s)))
IC=np.zeros(v.shape,bool); HULL=np.zeros(v.shape,bool)
for k in range(v.shape[2]):
    b=bone[:,:,k]; hull=convex_hull_image(b) if b.any() else b; HULL[:,:,k]=nd.binary_dilation(hull,disk(15))
    c=nd.binary_closing(np.pad(b,30),disk(14))[30:-30,30:-30]; f=nd.binary_fill_holes(c); IC[:,:,k]=f&~nd.binary_dilation(b,disk(1))
hu=nd.gaussian_filter(v,(1.2,1.2,.6)); IC&=(hu>-25)&(hu<130)
E0=nd.binary_opening(IC,np.ones((7,7,1))); L,n=nd.label(nd.binary_erosion(E0,np.ones((5,5,1)))); c=L[256,260,24]; print('benih',c,n)
if c==0:
    s=nd.sum(np.ones_like(L),L,range(1,n+1)); c=1+int(np.argmax(s))
M=nd.binary_dilation(L==c,np.ones((9,9,1)))&IC; M=nd.binary_closing(M,np.ones((5,5,1))); print('ml',M.sum()*px*px*2.5/1000)
v2=np.where(HULL,v,-1000)
np.savez_compressed(KERJA+'/vol/ctb2.npz',v=v2.astype(np.int16),M=M,bone=bone)
I=[]
for k in range(0,50,3):
    a=np.stack([win(v2[:,:,k].T,90,38)]*3,-1); e=(M[:,:,k]^nd.binary_erosion(M[:,:,k])).T; a[e]=(255,60,60); I.append((a,f'{k}',1))
def lembarRGB(items,out,cols=9,S=200):
    rows=(len(items)+cols-1)//cols; im=Image.new('RGB',(cols*S,rows*S)); d=ImageDraw.Draw(im)
    for i,(a,t,asp) in enumerate(items):
        p=Image.fromarray(a); p.thumbnail((S,S)); im.paste(p,((i%cols)*S,(i//cols)*S)); d.text(((i%cols)*S+4,(i//cols)*S+3),t,fill=(255,255,0))
    im.save(out)
lembarRGB(I,KERJA+'/ctb2.png')
