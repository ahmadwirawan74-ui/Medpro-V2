"""Rakit model perempuan HD & ringan. Pemakaian: python3 fem_build.py hd|lite <keluaran.bin>"""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np, time, re
from femlib import *
from fem_compose import compose
from scipy.spatial import cKDTree
which, out = sys.argv[1], sys.argv[2]
F = load(WORK + '/female.pkl')
SF = pickle.load(open(WORK + '/skinfit_hd.pkl', 'rb'))
Qhd = pickle.load(open(WORK + '/posed_hd.pkl', 'rb'))
M = load(WORK + '/male_hd.pkl')
if which == 'hd':
    W = pickle.load(open(WORK + '/warped_hd.pkl', 'rb'))
    skinpos = Qhd[SF['si']].astype(np.float64) + SF['D']
    compose(M, W, skinpos, F, out, 'HD (±6,9 juta segitiga)')
else:
    import fem_pose, fem_warp
    ML = load(WORK + '/male_lite.pkl')
    t0 = time.time(); QL = fem_pose.pose_model(ML, ref=M); print('pose lite %.1fs' % (time.time() - t0), flush=True)
    rbf = fem_warp.fit()
    WL = [fem_warp.apply(rbf, P).astype(np.float32) for P in QL]
    print('warp lite %.1fs' % (time.time() - t0), flush=True)
    # kulit: perpindahan D dari verteks HD terdekat pada objek bernama sama
    sih = SF['si']; Dh = SF['D']; Ph = Qhd[sih]
    hd_by = {o['n']: (o['v0'], o['vn']) for o in M['objs'] if o['sys'] == '9'}
    sil = [k for k, s in enumerate(ML['systems']) if s['id'] == '9'][0]
    PL = QL[sil].astype(np.float64); DL = np.zeros_like(PL)
    for o in ML['systems'][sil]['objs']:
        v0, vn = o[2], o[3]
        if o[0] not in hd_by: continue
        a, n = hd_by[o[0]]
        _, j = cKDTree(Ph[a:a + n]).query(PL[v0:v0 + vn]); DL[v0:v0 + vn] = Dh[a + j]
    compose(ML, WL, PL + DL, F, out, 'ringan (±1,5 juta segitiga)')
