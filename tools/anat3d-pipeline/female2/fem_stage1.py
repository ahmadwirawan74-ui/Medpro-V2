"""Tahap 1: landmark, similaritas global (pria→wanita), pose lengan (LBS) model pria → arah lengan perempuan."""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np, re
from femlib import *
from scipy.spatial import cKDTree
np.set_printoptions(precision=4, suppress=True)
M = load(WORK + '/male_hd.pkl'); F = load(WORK + '/female.pkl')

def umeyama(A, B):
    """similaritas s,R,t meminimalkan |s R A + t - B|"""
    ma, mb = A.mean(0), B.mean(0); A0, B0 = A - ma, B - mb
    U, S, Vt = np.linalg.svd(B0.T @ A0 / len(A))
    D = np.eye(3); D[2, 2] = np.sign(np.linalg.det(U @ Vt))
    R = U @ D @ Vt; s = np.trace(np.diag(S) @ D) / ((A0 ** 2).sum() / len(A))
    return s, R, mb - s * R @ ma

def male_joints():
    J = {}
    for side in 'lr':
        hum = verts(M, 'Humerus', side); rad = verts(M, 'Radius', side); uln = verts(M, 'Ulna', side)
        fin = verts(M, 'Distal phalanx of third finger of hand', side)
        J['S' + side] = ctr(top(hum, 0.04)); J['E' + side] = ctr(bot(hum, 0.03))
        J['W' + side] = (ctr(bot(rad, 0.02)) + ctr(bot(uln, 0.02))) / 2; J['T' + side] = fin[fin[:, 1].argmin()]
        fem = verts(M, 'Femur', side); tib = verts(M, 'Tibia', side); fib = verts(M, 'Fibula', side)
        fh = top(fem, 0.06); J['H' + side] = ctr(fh[np.abs(fh[:, 0]) < np.median(np.abs(fh[:, 0]))])
        J['K' + side] = (ctr(bot(fem, 0.02)) + ctr(top(tib, 0.02))) / 2
        J['A' + side] = (ctr(bot(tib, 0.02)) + ctr(bot(fib, 0.02))) / 2
    for k, nm in [('C3', 'Vertebra C3'), ('T1', 'Vertebra T1'), ('T6', 'Vertebra T6'), ('T12', 'Vertebra T12'), ('L1', 'Vertebra L1')]:
        J[k] = ctr(verts(M, nm))
    return J
def female_joints():
    J = {}
    for side in 'lr':
        fem = verts(F, 'Femur', side); tib = verts(F, 'Tibia', side); fib = verts(F, 'Fibula', side)
        fh = top(fem, 0.06); J['H' + side] = ctr(fh[np.abs(fh[:, 0]) < np.median(np.abs(fh[:, 0]))])
        J['K' + side] = (ctr(bot(fem, 0.02)) + ctr(top(tib, 0.02))) / 2
        J['A' + side] = (ctr(bot(tib, 0.02)) + ctr(bot(fib, 0.02))) / 2
    for k, nm in [('C3', 'Mammalian cervical vertebra 3'), ('T1', 'Thoracic vertebra 1'), ('T6', 'Thoracic vertebra 6'), ('T12', 'Thoracic vertebra 12'), ('L1', 'Lumbar vertebra 1')]:
        J[k] = ctr(verts(F, nm))
    return J

def arm_dirs_female(sk):
    """arah lengan atas, lengan bawah, tangan dari kulit perempuan (garis tengah irisan)"""
    out = {}
    for side, sg in (('l', 1), ('r', -1)):
        A = sk[(sg * sk[:, 0] > 0.22) & (sk[:, 1] > 0.95) & (sk[:, 1] < 1.36)]
        c = A.mean(0); _, _, vt = np.linalg.svd(A - c, full_matrices=False); d = vt[0]
        if d[1] > 0: d = -d
        B = sk[(sg * sk[:, 0] > 0.15) & (sk[:, 1] > 0.6) & (sk[:, 1] < 1.45)]
        t = (B - c) @ d; r = np.linalg.norm((B - c) - np.outer(t, d), axis=1)
        cl = []
        for t0 in np.arange(-0.25, 0.42, 0.01):
            m = (t > t0) & (t < t0 + 0.02) & (r < 0.12)
            if m.sum() > 10: cl.append((t0 + 0.01, B[m].mean(0), np.median(r[m])))
        T = np.array([x[0] for x in cl]); P = np.array([x[1] for x in cl]); R = np.array([x[2] for x in cl])
        def fit(a, b):
            m = (T >= a) & (T <= b); Q = P[m]; q0 = Q.mean(0); _, _, v = np.linalg.svd(Q - q0); dd = v[0]
            return dd if (dd @ d) > 0 else -dd
        # pergelangan = jari-jari terkecil di t 0.10..0.22
        mw = (T > 0.10) & (T < 0.22); iw = np.where(mw)[0][np.argmin(R[mw])]; W = P[iw]; tw = T[iw]
        hand = B[(t > tw + 0.03) & (r < 0.13)]
        tip = hand[np.argmax((hand - W) @ d)]
        hdir = (tip - W) / np.linalg.norm(tip - W)
        out[side] = {'ua': fit(-0.20, -0.06), 'fa': fit(0.03, tw - 0.02), 'h': hdir, 'W': W, 'tip': tip, 'axis': d, 'c': c, 'tw': tw}
    return out

def rot_between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    if np.linalg.norm(v) < 1e-9: return np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx * (1 / (1 + c))

if __name__ == '__main__':
    Jm = male_joints(); Jf = female_joints()
    keys = ['Hl', 'Hr', 'Kl', 'Kr', 'Al', 'Ar', 'C3', 'T1', 'T6', 'T12', 'L1']
    A = np.array([Jm[k] for k in keys]); B = np.array([Jf[k] for k in keys])
    s, R, t = umeyama(A, B)
    res = np.linalg.norm((s * (R @ A.T).T + t) - B, axis=1)
    print('similarity s=%.4f' % s, 'rot deg=%.2f' % np.degrees(np.arccos((np.trace(R) - 1) / 2)), 't', t, 'resid', dict(zip(keys, np.round(res, 3))))
    sk = verts(F, 'Skin of body')
    fd = arm_dirs_female(sk)
    G = lambda p: s * (R @ np.asarray(p).T).T + t
    Jg = {k: G(v) for k, v in Jm.items()}
    pose = {}
    for side in 'lr':
        S, E, W, T = Jg['S' + side], Jg['E' + side], Jg['W' + side], Jg['T' + side]
        Rua = rot_between(E - S, fd[side]['ua'])
        E1 = S + Rua @ (E - S); W1 = S + Rua @ (W - S); T1 = S + Rua @ (T - S)
        Rfa = rot_between(W1 - E1, fd[side]['fa'])
        W2 = E1 + Rfa @ (W1 - E1); T2 = E1 + Rfa @ (T1 - E1)
        Rh = rot_between(T2 - W2, fd[side]['h'])
        T3 = W2 + Rh @ (T2 - W2)
        ang = lambda Rm: np.degrees(np.arccos(np.clip((np.trace(Rm) - 1) / 2, -1, 1)))
        print(side, 'rot UA %.1f FA %.1f H %.1f' % (ang(Rua), ang(Rfa), ang(Rh)), 'male W after', W2, 'female W', fd[side]['W'], 'tip', T3, 'female tip', fd[side]['tip'])
        pose[side] = {'S': S, 'E': E, 'W': W, 'T': T, 'Rua': Rua, 'Rfa': Rfa, 'Rh': Rh, 'E1': E1, 'W2': W2}
    pickle.dump({'s': s, 'R': R, 't': t, 'Jm': Jm, 'Jf': Jf, 'Jg': Jg, 'pose': pose, 'fd': fd}, open(WORK + '/stage1.pkl', 'wb'))
