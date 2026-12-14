"""Tahap 3: non-rigid ICP kulit pria (dipose) → kulit perempuan, dengan label bagian tubuh (lengan/tungkai/kepala/batang)
di kedua sisi agar lengan tidak tertarik ke pinggul, operator penghalus per bagian, dan pengelasan batas antarregio."""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np, re, time
from femlib import *
from scipy.spatial import cKDTree
from scipy import sparse

def vnormals(P, T):
    n = np.zeros_like(P)
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], fn)
    l = np.linalg.norm(n, axis=1, keepdims=True); l[l == 0] = 1
    return n / l

def gauss_op(src, dst, sigma, cutoff=2.2):
    tr = cKDTree(src); rows, cols, vals = [], [], []
    nb = tr.query_ball_point(dst, cutoff * sigma)
    for i, js in enumerate(nb):
        if not js: continue
        js = np.asarray(js); d2 = ((src[js] - dst[i]) ** 2).sum(1); w = np.exp(-d2 / (2 * sigma * sigma))
        rows.append(np.full(len(js), i)); cols.append(js); vals.append(w)
    if not rows: return sparse.csr_matrix((len(dst), len(src)))
    return sparse.csr_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(len(dst), len(src)))

def voxel_sub(P, h):
    k = np.floor(P / h).astype(np.int64); _, idx = np.unique(k[:, 0] * 73856093 ^ k[:, 1] * 19349663 ^ k[:, 2] * 83492791, return_index=True)
    return np.sort(idx)

def female_labels(QF, st1):
    """0 batang, 1 lengan kiri, 2 lengan kanan, 3 tungkai kiri, 4 tungkai kanan, 5 kepala"""
    lab = np.zeros(len(QF), np.int8)
    crotch = 0.79
    lab[(QF[:, 1] < crotch) & (QF[:, 0] >= 0)] = 3; lab[(QF[:, 1] < crotch) & (QF[:, 0] < 0)] = 4
    lab[QF[:, 1] > 1.47] = 5
    for sd, sg, L in (('l', 1, 1), ('r', -1, 2)):
        fd = st1['fd'][sd]; c, d = fd['c'], fd['axis']
        t = (QF - c) @ d; r = np.linalg.norm((QF - c) - np.outer(t, d), axis=1)
        tw = ((fd['W'] - c) @ d)
        arm = (sg * QF[:, 0] > 0.10) & (t > -0.19) & (r < np.where(t < tw, 0.075, 0.12))
        lab[arm] = L
    return lab

def run():
    M = load(WORK + '/male_hd.pkl'); F = load(WORK + '/female.pkl')
    st1 = pickle.load(open(WORK + '/stage1.pkl', 'rb'))
    Q = pickle.load(open(WORK + '/posed_hd.pkl', 'rb'))
    sk_os = [o for o in M['objs'] if o['sys'] == '9']
    si = sk_os[0]['si']; sy = M['systems'][si]
    P0 = Q[si].astype(np.float64); T = sy['tri']
    G = M['head']['groups']
    def chainstr(g):
        out = []
        while g >= 0: out.append(G[g][0]); g = G[g][1]
        return ' '.join(out)
    use = np.zeros(len(P0), bool); part = np.zeros(len(P0), np.int8)
    for o in sk_os:
        ch = chainstr(o['g'])
        if re.search(r'Regions of upper limb', ch): pt = 1 if o['side'] == 'l' else 2
        elif re.search(r'Regions of lower limb', ch): pt = 3 if o['side'] == 'l' else 4
        elif re.search(r'Regions of head', ch) or o['base'] in ('Hairs of head', 'Eyelashes', 'Hairs of eyebrow'): pt = 5
        else: pt = 0
        part[o['v0']:o['v0'] + o['vn']] = pt
        bad = re.search(r'Hairs|Auricular region|Regions of digits of hand|Regions of hand|Carpal region|Urogenital|Anal region', ch + ' ' + o['base'])
        if o['base'] in ('Nail plate', 'Perionyx', 'Eyelashes', 'Hairs of eyebrow', 'Eyebrow', 'Urogenital region', 'Palm', 'Dorsum of hand'): bad = True
        if not bad: use[o['v0']:o['v0'] + o['vn']] = True
    # leher bagian bawah (regio leher) dekat kepala: biarkan di batang
    fsk = find(F, 'Skin of body')[0]; fs = F['systems'][fsk['si']]
    QF = fs['pos'][fsk['v0']:fsk['v0'] + fsk['vn']].astype(np.float64)
    TF = fs['tri'][fsk['t0']:fsk['t0'] + fsk['tn']] - fsk['v0']
    NF = vnormals(QF, TF); labF = female_labels(QF, st1)
    print('female labels', np.bincount(labF), 'male parts', np.bincount(part))
    # kelompok verteks berimpit (≤1 mm) lewat union-find
    par = np.arange(len(P0))
    def fnd(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for i, j in cKDTree(P0).query_pairs(0.001, output_type='ndarray'):
        a, b = fnd(i), fnd(j)
        if a != b: par[a] = b
    roots = np.array([fnd(i) for i in range(len(P0))])
    _, inv, cnt = np.unique(roots, return_inverse=True, return_counts=True)
    def weld(X):
        s = np.zeros((len(cnt), 3)); np.add.at(s, inv, X); return s[inv] / cnt[inv][:, None]
    # kepala pria (pt 5) vs label perempuan kepala: batas leher berbeda → izinkan kepala↔batang saling cocok
    # titik perempuan yang tidak punya pasangan pria (tangan, vulva, telinga) dikecualikan dari pencocokan mundur
    exF = np.zeros(len(QF), bool)
    for sd, sg in (('l', 1), ('r', -1)):
        fd = st1['fd'][sd]; c, d = fd['c'], fd['axis']; tw = (fd['W'] - c) @ d
        t = (QF - c) @ d; r = np.linalg.norm((QF - c) - np.outer(t, d), axis=1)
        exF |= (sg * QF[:, 0] > 0.15) & (t > tw - 0.01) & (r < 0.14)
    exF |= (np.abs(QF[:, 0]) < 0.045) & (QF[:, 1] > 0.70) & (QF[:, 1] < 0.85) & (QF[:, 2] > -0.10)
    ear = [P0[o['v0']:o['v0'] + o['vn']] for o in sk_os if re.search(r'Auricular region', chainstr(o['g']))]
    if ear:
        E = np.concatenate(ear)
        for sg in (1, -1):
            Es = E[sg * E[:, 0] > 0]
            if len(Es): exF |= np.linalg.norm(QF - Es.mean(0), axis=1) < 0.04
    print('female excluded', exF.sum())
    keepF = np.where(~exF)[0]; trF = cKDTree(QF)
    D = np.zeros_like(P0)
    idx_use = np.where(use)[0]
    sched = [(0.07, 4), (0.05, 4), (0.035, 4), (0.025, 4), (0.018, 4), (0.012, 5), (0.008, 6)]
    for sigma, iters in sched:
        t0 = time.time()
        nodes_all = []
        for pt in range(6):
            iu = idx_use[part[idx_use] == pt]
            if len(iu): nodes_all.append(iu[voxel_sub(P0[iu], max(sigma / 2, 0.005))])
        nodes = np.concatenate(nodes_all)
        pos_in_use = np.full(len(P0), -1); pos_in_use[idx_use] = np.arange(len(idx_use))
        bA, bB = [], []; off = 0
        for nd in nodes_all:
            pt = part[nd[0]]
            iu = idx_use[part[idx_use] == pt]; iv = np.where(part == pt)[0]
            a_ = gauss_op(P0[iu], P0[nd], sigma).tocoo(); b_ = gauss_op(P0[nd], P0[iv], sigma).tocoo()
            bA.append((a_.row + off, pos_in_use[iu][a_.col], a_.data)); bB.append((iv[b_.row], b_.col + off, b_.data)); off += len(nd)
        A = sparse.csr_matrix((np.concatenate([b[2] for b in bA]), (np.concatenate([b[0] for b in bA]), np.concatenate([b[1] for b in bA]))), shape=(len(nodes), len(idx_use)))
        B = sparse.csr_matrix((np.concatenate([b[2] for b in bB]), (np.concatenate([b[0] for b in bB]), np.concatenate([b[1] for b in bB]))), shape=(len(P0), len(nodes)))
        for it in range(iters):
            P = P0 + D; Np = vnormals(P, T)
            Pu = P[idx_use]; Nu = Np[idx_use]; pu = part[idx_use]
            dq, jq = trF.query(Pu); q = QF[jq]; nq = NF[jq]
            rf = 0.7 * (((q - Pu) * nq).sum(1, keepdims=True) * nq) + 0.3 * (q - Pu)
            okf = (dq < 3.5 * sigma + 0.02) & ((Nu * nq).sum(1) > 0.25) & ~exF[jq]
            r = rf * okf[:, None]; w = okf.astype(np.float64)
            tP = cKDTree(Pu); db, jb = tP.query(QF[keepF])
            ok2 = (db < 3.5 * sigma + 0.02) & ((Nu[jb] * NF[keepF]).sum(1) > 0.25)
            np.add.at(r, jb[ok2], QF[keepF][ok2] - Pu[jb[ok2]]); np.add.at(w, jb[ok2], 1.0)
            rr = r / np.maximum(w, 1e-9)[:, None]; ww = np.minimum(w, 3.0)
            num = A @ (rr * ww[:, None]); den = A @ ww
            nr = num / np.maximum(den, 1e-9)[:, None]; nw = (den > 1e-6).astype(np.float64)
            upd = (B @ (nr * nw[:, None])) / np.maximum(B @ nw, 1e-9)[:, None]
            D = weld(D + 0.65 * upd)
        P = P0 + D; dq, _ = cKDTree(QF).query(P[idx_use])
        print('sigma %.3f  dist median %.4f p90 %.4f p99 %.4f  (%.1fs)' % (sigma, np.median(dq), np.percentile(dq, 90), np.percentile(dq, 99), time.time() - t0), flush=True)
    Wf = gauss_op(P0, P0, 0.004); Dn = (Wf @ D) / np.maximum(Wf @ np.ones(len(P0)), 1e-9)[:, None]
    D = weld(0.5 * D + 0.5 * Dn)
    # tangan & telinga: transformasi kaku dari verteks terpakai di sekitarnya (bentuk tetap utuh)
    def kabsch(A, B):
        ma, mb = A.mean(0), B.mean(0); H = (A - ma).T @ (B - mb); U, S_, Vt = np.linalg.svd(H)
        d = np.sign(np.linalg.det(Vt.T @ U.T)); Dg = np.diag([1, 1, d]); R = Vt.T @ Dg @ U.T
        return R, mb - R @ ma
    use_corr = use.copy()
    for sd in 'lr':
        Wj = st1['Jg']['W' + sd] if 'Jg' in st1 else None
        hand = np.zeros(len(P0), bool); carp = np.zeros(len(P0), bool)
        for o in sk_os:
            ch = chainstr(o['g'])
            if o['side'] == sd and re.search(r'Regions of hand|Regions of digits of hand', ch): hand[o['v0']:o['v0'] + o['vn']] = True
            if o['side'] == sd and re.search(r'Carpal region', ch): carp[o['v0']:o['v0'] + o['vn']] = True
        hc = P0[hand].mean(0)
        ref = np.where(use & (np.linalg.norm(P0 - hc, axis=1) < 0.16) & (part == (1 if sd == 'l' else 2)))[0]
        R, t = kabsch(P0[ref], P0[ref] + D[ref])
        rig = (P0 @ R.T + t) - P0
        D[hand] = rig[hand]
        # pergelangan: campur menurut jarak ke tangan
        if carp.any():
            dh = cKDTree(P0[hand]).query(P0[carp])[0]; wb = np.clip(1 - dh / 0.04, 0, 1)[:, None]
            D[carp] = wb * rig[carp] + (1 - wb) * D[carp]
        use_corr |= hand | carp
    for sg in (1, -1):
        ear = np.zeros(len(P0), bool)
        for o in sk_os:
            if re.search(r'Auricular region', chainstr(o['g'])) and sg * P0[o['v0'], 0] > 0: ear[o['v0']:o['v0'] + o['vn']] = True
        if not ear.any(): continue
        ec = P0[ear].mean(0); ref = np.where(use & (np.linalg.norm(P0 - ec, axis=1) < 0.06) & ~ear)[0]
        if len(ref) > 20:
            R, t = kabsch(P0[ref], P0[ref] + D[ref]); D[ear] = ((P0 @ R.T + t) - P0)[ear]; use_corr |= ear
    D = weld(D)
    d = np.linalg.norm(D, axis=1); print('|D| median %.3f p99 %.3f max %.3f' % (np.median(d), np.percentile(d, 99), d.max()))
    pickle.dump({'si': si, 'D': D.astype(np.float32), 'use': use_corr, 'part': part}, open(WORK + '/skinfit_hd.pkl', 'wb'))

if __name__ == '__main__':
    run()
