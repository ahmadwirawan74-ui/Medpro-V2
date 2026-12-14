import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import pickle, numpy as np, re
def load(path):
    d = pickle.load(open(path, 'rb'))
    objs = []
    for si, s in enumerate(d['systems']):
        for oi, o in enumerate(s['objs']):
            n = o[0]; m = re.search(r'\.([lr])$', n)
            objs.append({'sys': s['id'], 'si': si, 'oi': oi, 'n': n, 'base': re.sub(r'\.[lr]$', '', n), 'side': m.group(1) if m else '', 'g': o[1], 'v0': o[2], 'vn': o[3], 't0': o[4], 'tn': o[5], 'raw': o})
    d['objs'] = objs
    return d
def V(d, o):
    s = d['systems'][o['si']]; return s['pos'][o['v0']:o['v0'] + o['vn']]
def find(d, base, side=None, sys=None, regex=False):
    out = []
    for o in d['objs']:
        ok = re.search(base, o['base']) if regex else o['base'] == base
        if ok and (side is None or o['side'] == side) and (sys is None or o['sys'] == sys): out.append(o)
    return out
def verts(d, base, side=None, sys=None, regex=False):
    os_ = find(d, base, side, sys, regex)
    if not os_: return np.zeros((0, 3), np.float32)
    return np.concatenate([V(d, o) for o in os_])
def ctr(P): return P.mean(0) if len(P) else None
def top(P, h=0.03, axis=1): m = P[:, axis].max(); return P[P[:, axis] > m - h]
def bot(P, h=0.03, axis=1): m = P[:, axis].min(); return P[P[:, axis] < m + h]
