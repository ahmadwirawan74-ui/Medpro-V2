"""Lengkapi pose: skala lengan k & geser bahu δ, skala tangan k_h, putar tangan agar ujung jari cocok."""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np
from fem_stage1 import rot_between
from femlib import *
st = pickle.load(open(WORK + '/stage1.pkl', 'rb'))
F = load(WORK + '/female.pkl'); sk = verts(F, 'Skin of body')
for sd, sg in (('l', 1), ('r', -1)):
    ps = st['pose'][sd]; fd = st['fd'][sd]
    # pergelangan = t terakhir dengan r<0.042 sebelum tangan melebar (r>0.05)
    c, d = fd['c'], fd['axis']
    B = sk[(sg * sk[:, 0] > 0.15) & (sk[:, 1] > 0.6) & (sk[:, 1] < 1.45)]
    t = (B - c) @ d; r = np.linalg.norm((B - c) - np.outer(t, d), axis=1)
    best = None
    for t0 in np.arange(0.10, 0.30, 0.005):
        m = (t > t0 - 0.01) & (t < t0 + 0.01) & (r < 0.12)
        if m.sum() < 8: continue
        rm = np.median(r[m])
        if rm < 0.042: best = (t0, B[m].mean(0))
        elif rm > 0.05 and best is not None: break
    Wf = best[1]
    hand = B[(t > best[0] + 0.02) & (r < 0.14)]
    tip = hand[np.argmax((hand - Wf) @ d)]
    fd['W'] = Wf; fd['tip'] = tip; fd['h'] = (tip - Wf) / np.linalg.norm(tip - Wf)
    S, E, W, T = ps['S'], ps['E'], ps['W'], ps['T']
    L1 = np.linalg.norm(E - S); L2 = np.linalg.norm(W - E)
    Rua = rot_between(E - S, fd['ua'])
    v = L1 * fd['ua'] + L2 * fd['fa']
    k = float((Wf - S) @ v / (v @ v)); delta = Wf - S - k * v
    n = np.linalg.norm(delta)
    if n > 0.025: delta = delta / n * 0.025
    Rfa = rot_between(Rua @ (W - E), fd['fa'])
    E1 = S + delta + k * (Rua @ (E - S)); W1 = E1 + k * (Rfa @ Rua @ (W - E))
    Rh = rot_between(Rfa @ Rua @ (T - W), tip - W1)
    kh = min(k, float(np.linalg.norm(tip - W1) / np.linalg.norm(T - W)))
    ps.update({'k': k, 'kh': kh, 'delta': delta, 'Rua': Rua, 'Rfa': Rfa, 'Rh': Rh})
    T1 = W1 + kh * (Rh @ Rfa @ Rua @ (T - W))
    print(sd, 'k=%.3f kh=%.3f' % (k, kh), 'delta', np.round(delta, 3), 'W err', np.round(W1 - Wf, 3), 'T err', np.round(T1 - tip, 3), 'Wf', np.round(Wf, 3))
pickle.dump(st, open(WORK + '/stage1.pkl', 'wb'))
