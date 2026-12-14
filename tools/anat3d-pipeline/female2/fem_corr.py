"""Tahap 4: korespondensi pria(dipose) → perempuan: kulit (hasil ICP), tulang (ICP similaritas / non-rigid), organ (ICP similaritas)."""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np, re, time
from femlib import *
from fem_stage1 import umeyama
from fem_skinfit import voxel_sub, gauss_op, vnormals
from scipy.spatial import cKDTree
np.set_printoptions(precision=4, suppress=True)
M = load(WORK + '/male_hd.pkl'); F = load(WORK + '/female.pkl')
Q = pickle.load(open(WORK + '/posed_hd.pkl', 'rb'))
SF = pickle.load(open(WORK + '/skinfit_hd.pkl', 'rb'))
GM, GF = M['head']['groups'], F['head']['groups']
def PV(o): return Q[o['si']][o['v0']:o['v0'] + o['vn']].astype(np.float64)
def FV(o): return V(F, o).astype(np.float64)
def under(D, G, pat):
    gi = {i for i, g in enumerate(G) if re.search(pat, g[0])}
    out = []
    for o in D['objs']:
        g = o['g']
        while g >= 0:
            if g in gi: out.append(o); break
            g = G[g][1]
    return out
def mpts(objs): return np.concatenate([PV(o) for o in objs]) if objs else np.zeros((0, 3))
def fpts(objs): return np.concatenate([FV(o) for o in objs]) if objs else np.zeros((0, 3))
rng = np.random.default_rng(7)
def sub(P, n):
    if len(P) <= n: return P
    return P[rng.choice(len(P), n, replace=False)]

def icp_sim(A, B, iters=40, scale=True, trim=0.9):
    """A (sumber) → B (sasaran); kembalikan (s,R,t)"""
    A = sub(A, 3000); B = sub(B, 6000); tb = cKDTree(B)
    s, R, t = 1.0, np.eye(3), B.mean(0) - A.mean(0)
    for _ in range(iters):
        X = s * (R @ A.T).T + t
        d, j = tb.query(X); k = d <= np.quantile(d, trim)
        s1, R1, t1 = umeyama(A[k], B[j[k]])
        if not scale: s1 = 1.0; _, R1, t1 = umeyama(A[k], B[j[k]]); 
        s, R, t = s1, R1, t1
    X = s * (R @ A.T).T + t; d, _ = tb.query(X)
    return s, R, t, float(np.median(d))

def nonrigid(A, B, sched=((0.04, 4), (0.025, 4), (0.015, 5), (0.009, 5), (0.006, 6))):
    """ICP non-rigid titik A → permukaan titik B (tanpa normal); kembalikan A+D"""
    tb = cKDTree(B); D = np.zeros_like(A)
    for sigma, iters in sched:
        nodes = voxel_sub(A, max(sigma / 2, 0.003))
        Wn = gauss_op(A, A[nodes], sigma); Wv = gauss_op(A[nodes], A, sigma)
        for _ in range(iters):
            X = A + D
            d, j = tb.query(X); rf = B[j] - X
            ta = cKDTree(X); db, jb = ta.query(B)
            ok = db < 3 * sigma + 0.01
            rb = np.zeros_like(A); cb = np.zeros(len(A)); np.add.at(rb, jb[ok], B[ok] - X[jb[ok]]); np.add.at(cb, jb[ok], 1)
            okf = d < 3 * sigma + 0.01
            r = (rf * okf[:, None] + rb) / np.maximum(okf + cb, 1e-9)[:, None]; w = np.minimum(okf + cb, 3.0)
            num = Wn @ (r * w[:, None]); den = Wn @ w
            nr = num / np.maximum(den, 1e-9)[:, None]; nw = (den > 1e-6).astype(float)
            D += 0.6 * (Wv @ (nr * nw[:, None])) / np.maximum(Wv @ nw, 1e-9)[:, None]
    d, _ = tb.query(A + D)
    return A + D, float(np.median(d))

src, dst, wgt, tag = [], [], [], []
def add(a, b, w, tg):
    src.append(a); dst.append(b); wgt.append(np.full(len(a), w)); tag.extend([tg] * len(a))

# ---------------- kulit
si = SF['si']; P0 = Q[si].astype(np.float64); D = SF['D'].astype(np.float64); use = SF['use']
# daerah payudara: dekat kelenjar mammae HRA → dikecualikan dari medan interior
mam = fpts(under(F, GF, r'^Mammary gland'))
tm = cKDTree(mam)
idx = np.where(use)[0]
dm, _ = tm.query(P0[idx] + D[idx])
idx = idx[dm > 0.035]
sel = idx[voxel_sub(P0[idx], 0.022)]
add(P0[sel], P0[sel] + D[sel], 1.0, 'skin')
print('skin corr', len(sel))

# ---------------- tulang panjang (similaritas)
for sd in 'lr':
    for mn, fpat in [('Femur', r'^(Femur|Lateral condyle of femur \d|Medial condyle of femur \d|Patellar surface of femur|Intercondylar fossa of femur|Distal-most point of medial condyle of femur)$'), ('Tibia', r'^Tibia$'), ('Fibula', r'^Fibula$'), ('Patella', r'^Patella$')]:
        A = mpts(find(M, mn, sd)); B = fpts([o for o in F['objs'] if re.search(fpat, o['base']) and o['side'] == sd])
        if not len(B): print('no female', mn, sd); continue
        s, R, t, err = icp_sim(A, B)
        S = sub(A, 220 if mn != 'Patella' else 60)
        add(S, s * (R @ S.T).T + t, 4.0, 'bone:' + mn)
        print(mn, sd, 'scale %.3f err %.4f' % (s, err))
# ---------------- tulang belakang
spine_m = ['Atlas (C1)', 'Axis (C2)'] + ['Vertebra C%d' % i for i in range(3, 8)] + ['Vertebra T%d' % i for i in range(1, 13)]
spine_f = ['Vertebral bone 1', 'Vertebral bone 2'] + ['Mammalian cervical vertebra %d' % i for i in range(3, 8)] + ['Thoracic vertebra %d' % i for i in range(1, 13)]
for mn, fn in zip(spine_m, spine_f):
    A = mpts(find(M, mn)); B = fpts(find(F, fn))
    s, R, t, err = icp_sim(A, B)
    if abs(s - 1) > 0.25: print('  skip', mn, s); continue
    S = sub(A, 70); add(S, s * (R @ S.T).T + t, 4.0, 'bone:' + mn)
# lumbal: 5 vertebra pria disebar sepanjang L1..L6 perempuan
fl = [ctr(fpts(find(F, 'Lumbar vertebra %d' % i))) for i in range(1, 7)]
fl = np.array(fl)
for k in range(1, 6):
    A = mpts(find(M, 'Vertebra L%d' % k))
    u = (k - 1) / 4 * 5  # 0..5 di kurva perempuan
    i0 = int(min(4, np.floor(u))); fr = u - i0
    target_c = fl[i0] * (1 - fr) + fl[i0 + 1] * fr
    # orientasi & skala dari vertebra perempuan terdekat
    B = fpts(find(F, 'Lumbar vertebra %d' % (int(round(u)) + 1)))
    s, R, t, err = icp_sim(A, B)
    S = sub(A, 70); X = s * (R @ (S - A.mean(0)).T).T
    add(S, X + target_c, 4.0, 'bone:L%d' % k)
    print('L%d -> u=%.2f scale %.3f' % (k, u, s))
# ---------------- panggul (non-rigid ke tulang koksa HRA)
for sd in 'lr':
    A = mpts(find(M, 'Hip bone', sd))
    B = fpts([o for o in F['objs'] if re.search(r'^(Ilium|Ischium|Pubis) compact bone$', o['base']) and o['side'] == sd])
    s, R, t, err = icp_sim(A, B); A1 = s * (R @ A.T).T + t
    S_idx = voxel_sub(A1, 0.006); A1s = A1[S_idx]
    X, err2 = nonrigid(A1s, B)
    add(A[S_idx][::2], X[::2], 3.0, 'bone:hip')
    print('hip', sd, 'sim err %.4f nonrigid err %.4f n=%d' % (err, err2, len(S_idx) // 2))
for mn, fn in [('Sacrum', 'Fused sacrum'), ('Coccyx', 'Coccyx')]:
    A = mpts(find(M, mn)); B = fpts(find(F, fn))
    s, R, t, err = icp_sim(A, B); A1 = s * (R @ A.T).T + t
    S_idx = voxel_sub(A1, 0.007); X, err2 = nonrigid(A1[S_idx], B)
    add(A[S_idx][::2], X[::2], 3.0, 'bone:' + mn); print(mn, 'err %.4f -> %.4f' % (err, err2))
# ---------------- organ (similaritas, bobot lunak)
organs = [
    ('heart', under(M, GM, r'^Heart$'), under(F, GF, r'^Heart$'), 120),
    ('lungL', under(M, GM, r'^Left lung$'), under(F, GF, r'^Lungs \(kiri\)$'), 150),
    ('lungR', under(M, GM, r'^Right lung$'), under(F, GF, r'^Lungs \(kanan\)$'), 150),
    ('liver', find(M, 'Liver'), under(F, GF, r'^Liver$'), 150),
    ('kidL', find(M, 'Kidney', 'l'), under(F, GF, r'^Kidney \(kiri\)$'), 60),
    ('kidR', find(M, 'Kidney', 'r'), under(F, GF, r'^Kidney \(kanan\)$'), 60),
    ('spleen', find(M, 'Spleen'), under(F, GF, r'^Spleen$'), 50),
    ('bladder', find(M, 'Urinary bladder'), under(F, GF, r'^Urinary bladder$'), 50),
    ('brain', under(M, GM, r'^Brain$'), under(F, GF, r'^Allen brain$'), 160),
    ('eyeL', [o for o in under(M, GM, r'^Eyeball$') if o['side'] == 'l'], under(F, GF, r'^Eye \(kiri\)$'), 30),
    ('eyeR', [o for o in under(M, GM, r'^Eyeball$') if o['side'] == 'r'], under(F, GF, r'^Eye \(kanan\)$'), 30),
    ('pancreas', find(M, 'Pancreas'), under(F, GF, r'^Pancreas$'), 40),
]
for nm, mo, fo, n in organs:
    A = mpts(mo); B = fpts(fo)
    if not len(A) or not len(B): print('organ missing', nm, len(A), len(B)); continue
    s, R, t, err = icp_sim(A, B)
    S = sub(A, n); add(S, s * (R @ S.T).T + t, 0.6, 'organ:' + nm)
    print('organ', nm, 'scale %.3f err %.4f shift %.3f' % (s, err, np.linalg.norm((s * (R @ A.mean(0)) + t) - A.mean(0))))
src = np.concatenate(src); dst = np.concatenate(dst); wgt = np.concatenate(wgt)
pickle.dump({'src': src, 'dst': dst, 'w': wgt, 'tag': np.array(tag)}, open(WORK + '/corr.pkl', 'wb'))
print('total corr', len(src))
