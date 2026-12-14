"""Tahap 2: pose (similaritas + LBS lengan) untuk semua verteks model pria. Dipakai untuk HD & ringan."""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np, re
from femlib import *
from scipy.spatial import cKDTree
ST1 = pickle.load(open(WORK + '/stage1.pkl', 'rb'))
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
ARM_RE = re.compile(r'upper limb|Brachial plexus|of hand\b|Regions of hand|Regions of digits of hand|Phalanges of hand|Bones of hand|Muscles of hand|Joints of hand|Antebrachial|Brachial region|Cubital|Carpal|Deltoid region', re.I)
GIRDLE_RE = re.compile(r'pectoral girdle', re.I)
PROTECT_RE = re.compile(r'thorax|Thoracic|back|abdom|pelvi|perine|head|neck|lower limb|Vertebral|Skull|Visceral|Lymphoid organs|Hairs|face|Regions of human body$', re.I)

def chain_names(G, g):
    out = []
    while g >= 0: out.append(G[g][0]); g = G[g][1]
    return out

def pose_model(D, ref=None):
    """D = model pria (load()). ref = model HD (untuk label kulit/tulang); bila None, D sendiri."""
    ref = ref or D
    s, R, t = ST1['s'], ST1['R'], ST1['t']
    G = D['head']['groups']
    # label kulit referensi: lengan kiri/kanan vs bukan
    sk_pts, sk_arm = [], []
    for o in ref['objs']:
        if o['sys'] != '9': continue
        P = V(ref, o); ch = ' '.join(chain_names(ref['head']['groups'], o['g']))
        arm = bool(re.search(r'Regions of upper limb', ch)) and not re.search(r'Hairs', ch)
        sk_pts.append(P); sk_arm.append(np.full(len(P), arm))
    sk_pts = np.concatenate(sk_pts); sk_arm = np.concatenate(sk_arm)
    t_arm = cKDTree(sk_pts[sk_arm]); t_non = cKDTree(sk_pts[~sk_arm])
    hum = {sd: cKDTree(verts(ref, 'Humerus', sd)) for sd in 'lr'}
    out = []
    for si, sy in enumerate(D['systems']):
        P = sy['pos'].astype(np.float64)
        objv = np.zeros(len(P), np.int32)
        cls = np.zeros(len(P), np.int8)   # 0 tak berlabel, 1 lengan, 2 lindungi, 3 otot batang yg melekat humerus
        for oi, o in enumerate(sy['objs']):
            ch = ' '.join(chain_names(G, o[1]))
            v0, vn = o[2], o[3]
            if ARM_RE.search(ch) and not GIRDLE_RE.search(ch): c = 1
            elif PROTECT_RE.search(ch) or GIRDLE_RE.search(ch): c = 3 if sy['id'] == '4' else 2
            else: c = 0
            cls[v0:v0 + vn] = c
        # keanggotaan lengan a (kontinu: beda jarak ke kulit lengan vs kulit bukan-lengan)
        da, _ = t_arm.query(P); dn, _ = t_non.query(P)
        a_dist = smooth(-0.022, 0.022, dn - da)
        lab = (da < dn).astype(np.float64)   # label kulit terdekat: lengan?
        if sy['id'] == '9':
            for oi, o in enumerate(sy['objs']):
                ch = ' '.join(chain_names(G, o[1]))
                lab[o[2]:o[2] + o[3]] = 1.0 if (re.search(r'Regions of upper limb', ch) and not re.search(r'Hairs', ch)) else 0.0
        a = a_dist.copy()
        free = np.ones(len(P), bool)   # a boleh disesuaikan menurut u (bahu vs distal)
        if sy['id'] == '1':
            free[:] = False
            a[:] = 0
            for oi, o in enumerate(sy['objs']):
                ch = ' '.join(chain_names(G, o[1]))
                if ARM_RE.search(ch) and not GIRDLE_RE.search(ch): a[o[2]:o[2] + o[3]] = 1
        elif sy['id'] != '9':
            a[cls == 1] = 1.0
            a[cls == 2] = 0
            free[(cls == 1) | (cls == 2) | (cls == 3)] = False
            m3 = cls == 3
            if m3.any():
                for sd, sg in (('l', 1), ('r', -1)):
                    mm = m3 & (sg * P[:, 0] > 0.05)
                    if mm.any():
                        dh, _ = hum[sd].query(P[mm]); a[mm] = 1 - smooth(0.012, 0.06, dh)
                a[m3 & (np.abs(P[:, 0]) <= 0.05)] = 0
        # global similaritas
        Pg = s * (R @ P.T).T + t
        Q = Pg.copy()
        for sd, sg in (('l', 1), ('r', -1)):
            ps = ST1['pose'][sd]
            S, E, W, T = ps['S'], ps['E'], ps['W'], ps['T']
            k, dl = ps.get('k', 1.0), ps.get('delta', np.zeros(3))
            Rua, Rfa, Rh = ps['Rua'], ps['Rfa'], ps['Rh']
            side0 = (sg * Pg[:, 0] > 0.02)
            if not side0.any(): continue
            # u kasar untuk menentukan zona bahu vs distal
            X0 = Pg[side0]
            dd = (E - S) / np.linalg.norm(E - S); u0 = (X0 - S) @ dd
            gz = smooth(0.06, 0.14, u0)
            fr = free[side0]
            a_side = a[side0].copy()
            a_side[fr] = (1 - gz[fr]) * a_dist[side0][fr] + gz[fr] * lab[side0][fr]
            a_full = np.zeros(len(P)); a_full[side0] = a_side
            side = side0 & (a_full > 1e-4)
            if not side.any(): continue
            X = Pg[side]
            L1 = np.linalg.norm(E - S); L2 = np.linalg.norm(W - E); L3 = np.linalg.norm(T - W)
            # parameter rantai u
            def proj(A, B):
                d = B - A; L = np.linalg.norm(d); d = d / L
                tt = (X - A) @ d; tc = np.clip(tt, 0, L); dist = np.linalg.norm(X - (A + np.outer(tc, d)), axis=1)
                return tt, dist
            t1, d1 = proj(S, E); t2, d2 = proj(E, W); t3, d3 = proj(W, T)
            u = np.where((d1 <= d2) & (d1 <= d3), t1, np.where(d2 <= d3, L1 + t2, L1 + L2 + t3))
            u = np.where((t1 < 0) & (d1 <= d2), t1, u)
            wT = 1 - smooth(-0.07, 0.05, u)
            wH = smooth(L1 + L2 - 0.018, L1 + L2 + 0.018, u)
            wF = smooth(L1 - 0.03, L1 + 0.03, u) - wH
            wU = 1 - wT - wF - wH
            aa = a_full[side]
            wT = (1 - aa) + aa * wT; wU *= aa; wF *= aa; wH *= aa
            TU = S + dl + k * ((Rua @ (X - S).T).T)
            E1 = S + dl + k * (Rua @ (E - S))
            TF = E1 + k * ((Rfa @ Rua @ (X - E).T).T)
            W1 = E1 + k * (Rfa @ Rua @ (W - E))
            TH = W1 + ps.get("kh", k) * ((Rh @ Rfa @ Rua @ (X - W).T).T)
            Q[side] = wT[:, None] * X + wU[:, None] * TU + wF[:, None] * TF + wH[:, None] * TH
        out.append(Q.astype(np.float32))
    return out
