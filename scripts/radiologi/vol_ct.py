import os; KERJA=os.environ.get('MEDPRO_KERJA','kerja-radiologi')  # folder unduhan sumber, lihat docs/radiologi/SUMBER-CITRA.md
"""CT kepala: orientasi radiologi, buang jaringan lunak wajah, label dasar."""
import numpy as np
from scipy import ndimage as nd
import nrrd
d,h=nrrd.read(KERJA+'/slicer/mrct-6a5b6ca.nrrd',index_order='F')
v=d.astype(np.float32); v[v<-1024]=-1024
D=np.array(h['space directions'],float); print(np.round(D,3).tolist(), h['space origin'])
# sumbu 0: arah -x LPS (ke kanan pasien). gambar radiologi: kolom kiri = kanan pasien -> kolom naik = ke kiri pasien (+x LPS), jadi balik sumbu 0
v=v[::-1]
# sumbu 1: arah -y LPS (ke depan); baris naik = ke belakang -> balik
v=v[:,::-1]
# kini indeks: x kiri->kanan gambar, y atas(depan)->bawah(belakang), z bawah->atas
tul=v>300; pr=tul.any(axis=(1,2)); ys=tul.any(axis=(0,2)); zs=tul.any(axis=(0,1)); print('kotak tulang x',np.where(pr)[0][[0,-1]],'y',np.where(ys)[0][[0,-1]],'z',np.where(zs)[0][[0,-1]])
np.save(KERJA+'/vol/ctb.npy',v.astype(np.int16))
