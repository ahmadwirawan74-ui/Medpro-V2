"""Tahap 5: TPS dari korespondensi → terapkan ke semua verteks (HD / ringan)."""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np, time
from scipy.interpolate import RBFInterpolator
LAM = {'skin': 2e-5, 'bone': 1e-6, 'organ': 4e-4}
def fit(corr_path=WORK + '/corr.pkl'):
    C = pickle.load(open(corr_path, 'rb'))
    tags = C['tag']; lam = np.array([LAM[t.split(':')[0]] for t in tags])
    t0 = time.time()
    rbf = RBFInterpolator(C['src'], C['dst'] - C['src'], kernel='thin_plate_spline', smoothing=lam, degree=1)
    print('tps fit', len(tags), 'pts %.1fs' % (time.time() - t0), flush=True)
    res = rbf(C['src']) + C['src'] - C['dst']
    for k in ['skin', 'bone', 'organ']:
        m = np.array([t.startswith(k) for t in tags]); e = np.linalg.norm(res[m], axis=1)
        print('  resid %-6s median %.4f p90 %.4f max %.4f' % (k, np.median(e), np.percentile(e, 90), e.max()))
    return rbf
def apply(rbf, P, chunk=60000):
    out = np.empty_like(P, dtype=np.float64)
    for i in range(0, len(P), chunk):
        out[i:i + chunk] = P[i:i + chunk] + rbf(P[i:i + chunk].astype(np.float64))
    return out
if __name__ == '__main__':
    rbf = fit()
    Q = pickle.load(open(WORK + '/posed_hd.pkl', 'rb'))
    t0 = time.time(); W = []
    for k, P in enumerate(Q):
        W.append(apply(rbf, P).astype(np.float32)); print('sys', k, len(P), '%.1fs' % (time.time() - t0), flush=True)
    pickle.dump(W, open(WORK + '/warped_hd.pkl', 'wb'))
