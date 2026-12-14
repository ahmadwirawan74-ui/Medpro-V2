"""MedPro 5.8 — perbaikan model perempuan (gen 3):
1) proporsi laring & trakea perempuan (lebih kecil, jakun rata) — deformasi radial halus di sekitar sumbu jalan napas;
2) tambalan kulit (vulva, ketiak) dijahit ke tepi kulit tubuh — celah/garis sambungan hilang;
3) dorong-ke-dalam akhir terhadap kulit yang benar-benar ditampilkan — pembuluh/saraf/otot tidak menembus kulit."""
import re, numpy as np
from scipy.spatial import cKDTree

def _ss(x):
    x = np.clip(x, 0.0, 1.0); return x * x * (3 - 2 * x)

def shrink_larynx(systems, Sx_lar=0.80, Sz_lar=0.72, Sx_tr=0.76, Sz_tr=0.86, log=print):
    """Model perempuan hasil deformasi mewarisi laring/trakea pria yang malah membesar ikut leher HRA.
    Skala radial anisotropik di sekitar sumbu jalan napas (lebar x, kedalaman z; tinggi tetap agar
    krikoid–trakea tetap menyambung), penuh pada kartilago/trakea, melandai halus ke jaringan sekitar."""
    core = re.compile(r'^(Thyroid cartilage|Cricoid cartilage|Arytenoid cartilage|Corniculate cartilage|Epiglottis|Trachea|Hyoid bone)$')
    lar_bone = re.compile(r'^(Thyroid cartilage|Cricoid cartilage|Arytenoid cartilage|Corniculate cartilage|Hyoid bone)$')
    spine = re.compile(r'longitudinal ligament|Intervertebral|vertebra|Atlanto|Ligamenta flava|Interspinous|Supraspinous|Nuchal|Intertransverse|Longus colli|Longus capitis|Rectus capitis|Scalen|Zygapophys|Uncovertebral', re.I)
    allo = [o for sid in ('1', '3', '8') if sid in systems for o in systems[sid]['objs']]
    C = [o['pos'] for o in allo if core.match(o['base']) and o['base'] != 'Hyoid bone']
    if not C: log('  laring: kartilago tidak ditemukan'); return
    P0 = np.concatenate(C)
    def ymm(name, f):
        v = [o['pos'][:, 1] for o in allo if o['base'] == name]
        return f(np.concatenate(v)) if v else None
    y_top = max(v for v in [ymm('Epiglottis', np.max), ymm('Thyroid cartilage', np.max), ymm('Hyoid bone', np.max)] if v is not None)
    y_thb = ymm('Thyroid cartilage', np.min); y_cb = ymm('Cricoid cartilage', np.min)
    y_tb = ymm('Trachea', np.min); y_bot = (y_tb + 0.005) if y_tb is not None else (y_cb - 0.08)
    ys = np.arange(y_bot - 0.03, y_top + 0.03, 0.004); cx = []; cz = []; ok = []
    for y in ys:
        m = np.abs(P0[:, 1] - y) < 0.005
        if m.sum() >= 20: cx.append(P0[m, 0].mean()); cz.append(P0[m, 2].mean()); ok.append(y)
    ok = np.array(ok); cx = np.array(cx); cz = np.array(cz)
    lar = lambda y: _ss((y - (y_cb - 0.012)) / 0.014)          # 0 = trakea, 1 = laring
    wy = lambda y: _ss((y - (y_bot - 0.025)) / 0.025) * _ss(((y_top + 0.02) - y) / 0.02)
    n = 0; nobj = 0; dims = {}
    for sid, S in systems.items():
        if sid in ('9', '10', '11'): continue
        for o in S['objs']:
            if sid == '1' and not lar_bone.match(o['base']): continue
            if spine.search(o['base']): continue
            P = o['pos']; y = P[:, 1]
            m = (y > y_bot - 0.05) & (y < y_top + 0.05)
            if not m.any(): continue
            Y = y[m]; X0 = np.interp(Y, ok, cx); Z0 = np.interp(Y, ok, cz)
            dx = P[m, 0] - X0; dz = P[m, 2] - Z0; r = np.hypot(dx, dz)
            L = lar(Y); R0 = 0.015 + 0.009 * L; R1 = 0.035 + 0.013 * L
            if core.match(o['base']): w = wy(Y)
            else:
                w = (1 - _ss((r - R0) / (R1 - R0))) * wy(Y)
                w = w * np.where((dz < 0) & (r > R0), 0.4, 1.0)
            if not (w > 1e-3).any(): continue
            sx = 1 - (1 - (Sx_tr + (Sx_lar - Sx_tr) * L)) * w
            szf = 1 - (1 - (Sz_tr + (Sz_lar - Sz_tr) * L)) * w
            prom = np.where((dz > 0) & (Y > y_thb) & (Y < y_top), np.exp(-(dx / 0.011) ** 2), 0.0)
            szf = szf * (1 - 0.14 * w * prom)
            P[m, 0] = X0 + dx * sx; P[m, 2] = Z0 + dz * szf
            n += int((w > 1e-3).sum()); nobj += 1
    log('  laring & trakea perempuan diperkecil (laring x%.2f z%.2f, trakea x%.2f z%.2f): %d verteks, %d objek (y %.3f–%.3f)' % (Sx_lar, Sz_lar, Sx_tr, Sz_tr, n, nobj, y_bot, y_top))

def _boundary(tri):
    e = np.sort(np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), axis=1)
    ue, c = np.unique(e, axis=0, return_counts=True)
    b = np.zeros(int(tri.max()) + 1 if len(tri) else 0, bool); b[ue[c == 1].ravel()] = True
    return b

def stitch_patches(patches, body_pos, maxd=0.005, log=print):
    """Rapatkan tepi tambalan ke verteks kulit tubuh terdekat (≤ maxd) + tarik ring kedua setengah jalan."""
    if not len(body_pos): return
    t = cKDTree(body_pos); tot = 0
    for o in patches:
        b = _boundary(o['tri']); idx = np.where(b)[0]
        if not len(idx): continue
        d, j = t.query(o['pos'][idx]); m = d < maxd
        o['pos'][idx[m]] = body_pos[j[m]]; tot += int(m.sum())
        # ring kedua: geser separuh pergeseran rata-rata tetangga tepi (hindari lipatan tajam)
        snapped = np.zeros(len(o['pos']), bool); snapped[idx[m]] = True
        tri = o['tri']; nb = snapped[tri].any(1)
        ring = np.unique(tri[nb]); ring = ring[~snapped[ring]]
        if len(ring):
            d2, j2 = t.query(o['pos'][ring]); m2 = d2 < maxd * 0.6
            o['pos'][ring[m2]] = 0.5 * (o['pos'][ring[m2]] + body_pos[j2[m2]])
    log('  jahit tepi tambalan kulit: %d verteks' % tot)

def stitch_body_to_patches(skin_objs, patches, inner_pal, maxd=0.006, log=print):
    """Tepi lembar kulit tubuh di sekitar tambalan ditempelkan ke verteks tambalan terdekat → garis sambungan hilang."""
    if not patches: return
    PP = np.concatenate([o['pos'] for o in patches]); t = cKDTree(PP); tot = 0
    lo, hi = PP.min(0) - maxd, PP.max(0) + maxd
    for o in skin_objs:
        P = o['pos']
        if not ((P >= lo) & (P <= hi)).all(1).any(): continue
        b = _boundary(o['tri']); idx = np.where(b)[0]
        if not len(idx): continue
        idx = idx[~np.isin(o['pal'][idx], list(inner_pal))]
        if not len(idx): continue
        d, j = t.query(P[idx]); m = d < maxd
        if not m.any(): continue
        P[idx[m]] = PP[j[m]]; tot += int(m.sum())
    log('  jahit tepi kulit tubuh ke tambalan: %d verteks' % tot)

def blend_body_to_patches(skin_objs, patches, inner_pal, vnormals, R=0.012, lift=0.0003, log=print):
    """Kulit tubuh di sekitar TEPI tambalan diturunkan/dinaikkan (hanya searah normal tambalan) ke permukaan tambalan,
    melandai halus sejauh R → undakan 1–3 mm (garis sambungan) hilang tanpa membuka celah antarregio."""
    if not patches: return
    S = []; NS = []; BND = []
    for o in patches:
        P, T = o['pos'], o['tri']; N = vnormals(P, T)
        W = np.array([(i / 3, j / 3) for i in range(4) for j in range(4 - i)])
        for u, v in W:
            S.append(P[T[:, 0]] * (1 - u - v) + P[T[:, 1]] * u + P[T[:, 2]] * v)
            nn = N[T[:, 0]] * (1 - u - v) + N[T[:, 1]] * u + N[T[:, 2]] * v; NS.append(nn / np.maximum(1e-9, np.linalg.norm(nn, axis=1))[:, None])
        e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1)
        ue, c = np.unique(e, axis=0, return_counts=True); be = ue[c == 1]
        for k in range(5): BND.append(P[be[:, 0]] * (1 - k / 5) + P[be[:, 1]] * (k / 5))
    S = np.concatenate(S); NS = np.concatenate(NS); BND = np.concatenate(BND)
    tS = cKDTree(S); tB = cKDTree(BND); lo, hi = BND.min(0) - R, BND.max(0) + R; tot = 0
    for o in skin_objs:
        P = o['pos']
        box = ((P >= lo) & (P <= hi)).all(1) & ~np.isin(o['pal'], list(inner_pal))
        if not box.any(): continue
        ii = np.where(box)[0]; dB, _ = tB.query(P[ii]); m = dB < R
        if not m.any(): continue
        ii = ii[m]; w = 1 - _ss(dB[m] / R)
        _, j = tS.query(P[ii]); n = NS[j]; tgt = S[j] + lift * n
        dn = ((tgt - P[ii]) * n).sum(1)
        dn = np.clip(dn, -0.006, 0.006)
        P[ii] += (w * dn)[:, None] * n; tot += len(ii)
    log('  landaikan kulit tubuh ke tambalan: %d verteks' % tot)

def final_push(systems, vnormals, inner_pal, keep_out, EQ, EN, log=print):
    sk = [o for o in systems['9']['objs'] if not re.search(r'Hairs|Eyelashes|Eyebrow|Nail', o['base'])]
    SP = np.concatenate([o['pos'] for o in sk]); off = np.cumsum([0] + [len(o['pos']) for o in sk])
    ST = np.concatenate([o['tri'] + off[k] for k, o in enumerate(sk)]); SPAL = np.concatenate([o['pal'] for o in sk])
    SN = vnormals(SP, ST); out = ~np.isin(SPAL, list(inner_pal)); SP, SN = SP[out], SN[out]
    # kulit pria berlapis: arah normal tidak seragam → samakan arah dengan amplop kulit HRA (normal ke luar)
    _, je = cKDTree(EQ).query(SP); flip = (SN * EN[je]).sum(1) < 0; SN[flip] *= -1
    ok = np.abs((SN * EN[je]).sum(1)) > 0.5; SP, SN = SP[ok], SN[ok]
    t = cKDTree(SP); moved = 0
    for sid in ('4', '5', '6', '7'):
        for o in systems[sid]['objs']:
            if keep_out.search(o['base']): continue
            P = o['pos']
            reg = (P[:, 1] > 0.45) & (P[:, 1] < 1.45) & ~((P[:, 1] < 1.0) & (np.abs(P[:, 0]) > 0.2))
            if not reg.any(): continue
            ii = np.where(reg)[0]
            d, j = t.query(P[ii], k=3); s = ((P[ii][:, None, :] - SP[j]) * SN[j]).sum(2).mean(1)
            m = (s > -0.0008) & (d[:, 0] < 0.015) & (s < 0.012)
            if m.any():
                P[ii[m]] -= (s[m] + 0.0012)[:, None] * SN[j[m, 0]]; moved += int(m.sum())
    log('  dorong akhir ke dalam kulit tampil: %d verteks' % moved)
