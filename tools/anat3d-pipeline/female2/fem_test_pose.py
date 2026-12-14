import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np, cv2, time
from femlib import *
import fem_pose
from scipy.spatial import cKDTree
M = load(WORK + '/male_hd.pkl'); F = load(WORK + '/female.pkl')
t0 = time.time(); Q = fem_pose.pose_model(M); print('pose', time.time() - t0)
pickle.dump(Q, open(WORK + '/posed_hd.pkl', 'wb'))
msk = np.concatenate([Q[o['si']][o['v0']:o['v0'] + o['vn']] for o in M['objs'] if o['sys'] == '9' and 'Hairs' not in o['base']])
sk = verts(F, 'Skin of body')
d, _ = cKDTree(sk).query(msk); print('male posed skin -> female skin dist: median %.3f p90 %.3f max %.3f' % (np.median(d), np.percentile(d, 90), d.max()))
W, H = 900, 900
img = np.full((H, W * 2, 3), 255, np.uint8)
def plot(P, ox, col, ax=(0, 1)):
    x = ((P[:, ax[0]] + 0.6) / 1.2 * W).astype(int) + ox; y = (H - 1 - (P[:, ax[1]] + 0.02) / 1.8 * H).astype(int)
    ok = (x >= ox) & (x < ox + W) & (y >= 0) & (y < H); img[y[ok], x[ok]] = col
plot(msk, 0, (200, 120, 120)); plot(sk, 0, (60, 60, 200))
plot(msk, W, (200, 120, 120), (2, 1)); plot(sk, W, (60, 60, 200), (2, 1))
bones = np.concatenate([Q[o['si']][o['v0']:o['v0'] + o['vn']] for o in M['objs'] if o['sys'] == '1'])
plot(bones, 0, (0, 140, 0))
cv2.imwrite(WORK + '/posed_overlay.png', img)
