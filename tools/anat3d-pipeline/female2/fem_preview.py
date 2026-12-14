import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np
from femlib import *
from za3d_encode import encode
M = load(WORK + '/male_hd.pkl')
W = pickle.load(open(WORK + '/warped_hd.pkl', 'rb'))
Q = pickle.load(open(WORK + '/posed_hd.pkl', 'rb'))
SF = pickle.load(open(WORK + '/skinfit_hd.pkl', 'rb'))
import os
if os.environ.get('POSED'): W = Q
elif os.environ.get('SKINONLY'): W = list(Q); W[SF['si']] = (Q[SF['si']].astype(np.float64) + SF['D']).astype(np.float32)
else: W[SF['si']] = (Q[SF['si']].astype(np.float64) + SF['D']).astype(np.float32)
systems = []
for si, sy in enumerate(M['systems']):
    objs = []
    for o in sy['objs']:
        v0, vn, t0, tn = o[2], o[3], o[4], o[5]
        objs.append({'name': o[0], 'g': o[1], 'pos': W[si][v0:v0 + vn], 'tri': sy['tri'][t0:t0 + tn] - v0, 'pal': sy['pal'][v0:v0 + vn], 'hid': len(o) > 11 and o[11] == 1, 'curve': len(o) > 10 and o[10] == 'C'})
    systems.append((sy['id'], sy['name'], objs))
h = M['head']
b, nt = encode(systems, {'profile': 'female', 'palette': h['palette'], 'groups': h['groups'], 'latin': h['latin']}, M['defs'])
out = sys.argv[1] if len(sys.argv) > 1 else 'anat3d-ftest.bin'
open(out, 'wb').write(b); print(out, len(b), nt)
