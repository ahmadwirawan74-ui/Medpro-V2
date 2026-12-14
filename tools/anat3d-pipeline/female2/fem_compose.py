"""Tahap 6: rakit model perempuan lengkap 5.7 = model pria (dideformasi ke tubuh perempuan HRA) − organ kelamin pria
+ organ reproduksi, payudara, kehamilan, a./v. uterina dari HRA + kulit vulva HRA; uretra perempuan; vasa ovarika."""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, pickle, numpy as np, re, json, time
from femlib import *
from za3d_encode import encode
from fem_skinfit import vnormals
import fem_fix58
from scipy.spatial import cKDTree

def compose(M, W, skinpos, F, out_path, profile_note):
    t00 = time.time()
    SHIFT0 = np.zeros(3)
    GM = [list(g) for g in M['head']['groups']]
    pal = [dict(p) for p in M['head']['palette']]
    latin = dict(M['head']['latin'])
    # ---------- posisi akhir per sistem
    systems = {}
    for si, sy in enumerate(M['systems']):
        P = (skinpos if sy['id'] == '9' else W[si]).astype(np.float64)
        objs = []
        for o in sy['objs']:
            v0, vn, t0, tn = o[2], o[3], o[4], o[5]
            objs.append({'name': o[0], 'base': re.sub(r'\.[lr]$', '', o[0]), 'g': o[1], 'pos': P[v0:v0 + vn].copy(), 'tri': sy['tri'][t0:t0 + tn] - v0, 'pal': sy['pal'][v0:v0 + vn].copy(), 'hid': len(o) > 11 and o[11] == 1, 'curve': len(o) > 10 and o[10] == 'C'})
        systems[sy['id']] = {'name': sy['name'], 'objs': objs}
    # ---------- buang organ kelamin pria
    REMOVE = {'Corpus cavernosum of penis', 'Corpus spongiosum of penis', 'Glans penis', 'Testis', 'Epididymis', 'Ductus deferens', 'Seminal gland', 'Ejaculatory duct', 'Prostate',
              'Deep artery of penis', 'Deep dorsal vein of penis', 'Dorsal artery of penis', 'Superficial dorsal veins of penis', 'Urogenital region', 'Pubic hairs'}
    for sid, S in systems.items():
        S['objs'] = [o for o in S['objs'] if o['base'] not in REMOVE]
    # 5.8: laring & trakea perempuan lebih kecil (jakun rata)
    fem_fix58.shrink_larynx(systems)
    # ---------- kulit akhir (untuk dorong ke dalam)
    skin = [o for o in systems['9']['objs'] if not re.search(r'Hairs|Eyelashes|Eyebrow|Nail', o['base'])]
    SP = np.concatenate([o['pos'] for o in skin]); off = np.cumsum([0] + [len(o['pos']) for o in skin])
    ST = np.concatenate([o['tri'] + off[k] for k, o in enumerate(skin)])
    SPAL = np.concatenate([o['pal'] for o in skin])
    SN = vnormals(SP, ST)
    INNER = {i for i, p in enumerate(pal) if p['m'] in ('Skin-in', 'Black', 'Nail')}
    outer = ~np.isin(SPAL, list(INNER))
    SP, SN = SP[outer], SN[outer]; tS = cKDTree(SP)
    SP_body = SP.copy()
    # ---------- kulit vulva dari HRA
    fsk = find(F, 'Skin of body')[0]; fs = F['systems'][fsk['si']]
    QF = fs['pos'][fsk['v0']:fsk['v0'] + fsk['vn']].astype(np.float64); TF = fs['tri'][fsk['t0']:fsk['t0'] + fsk['tn']] - fsk['v0']
    box = (np.abs(QF[:, 0]) < 0.075) & (QF[:, 1] > 0.68) & (QF[:, 1] < 0.88)
    dsk, _ = tS.query(QF)
    selv = box & (dsk > 0.0012)
    # dilatasi satu cincin & segitiga dengan minimal satu verteks terpilih (menutup celah tepi)
    tsel = selv[TF].any(1)
    ring = np.zeros(len(QF), bool); ring[TF[tsel].ravel()] = True
    selv = (selv | ring) & box
    tri = TF[selv[TF].sum(1) >= 2]
    # buang pulau kecil: ambil komponen terbesar
    import scipy.sparse as sp, scipy.sparse.csgraph as cg
    used = np.unique(tri); remap = np.full(len(QF), -1); remap[used] = np.arange(len(used)); t2 = remap[tri]
    A = sp.coo_matrix((np.ones(len(t2) * 3), (np.repeat(np.arange(len(t2)), 3), t2.ravel())), shape=(len(t2), len(used))).tocsr()
    nc, lab = cg.connected_components(A @ A.T, directed=False)
    big = np.argmax(np.bincount(lab)); t2 = t2[lab == big]
    pos = QF[used]
    # haluskan: subdivisi titik tengah sekali + Taubin (tepi tetap)
    def subdivide(Pp, Tt):
        e = np.sort(np.concatenate([Tt[:, [0, 1]], Tt[:, [1, 2]], Tt[:, [2, 0]]]), axis=1)
        ue, inv_e = np.unique(e, axis=0, return_inverse=True)
        mid = (Pp[ue[:, 0]] + Pp[ue[:, 1]]) / 2; base = len(Pp)
        m = inv_e.reshape(3, -1).T + base
        a, b, c = Tt[:, 0], Tt[:, 1], Tt[:, 2]; ab, bc, ca = m[:, 0], m[:, 1], m[:, 2]
        T2 = np.concatenate([np.stack([a, ab, ca], 1), np.stack([ab, b, bc], 1), np.stack([ca, bc, c], 1), np.stack([ab, bc, ca], 1)])
        return np.concatenate([Pp, mid]), T2
    pos, t2 = subdivide(pos, t2)
    e = np.sort(np.concatenate([t2[:, [0, 1]], t2[:, [1, 2]], t2[:, [2, 0]]]), axis=1)
    ue, cnt_e = np.unique(e, axis=0, return_counts=True)
    bnd = np.zeros(len(pos), bool); bnd[ue[cnt_e == 1].ravel()] = True
    import scipy.sparse as sp2
    Aj = sp2.coo_matrix((np.ones(len(ue) * 2), (np.concatenate([ue[:, 0], ue[:, 1]]), np.concatenate([ue[:, 1], ue[:, 0]]))), shape=(len(pos), len(pos))).tocsr()
    deg = np.asarray(Aj.sum(1)).ravel(); deg[deg == 0] = 1
    for lam in [0.5, -0.53] * 4:
        L = (Aj @ pos) / deg[:, None] - pos
        pos = pos + lam * L * (~bnd)[:, None]
    pc = np.bincount(np.concatenate([o['pal'] for o in skin]), minlength=len(pal)); 
    for k in INNER: pc[k] = 0
    skin_pal = int(pc.argmax())
    ug = [i for i, g in enumerate(GM) if g[0] == 'Regions of perineum']; ug = ug[0] if ug else -1
    vulva_objs = []
    for side, sg in (('l', 1), ('r', -1)):
        cx = pos[t2].mean(1)[:, 0]; ts = t2[(sg * cx >= 0)]
        u2 = np.unique(ts); rm = np.full(len(pos), -1); rm[u2] = np.arange(len(u2))
        vulva_objs.append({'name': 'Urogenital region.' + side, 'base': 'Urogenital region', 'g': ug, 'pos': pos[u2], 'tri': rm[ts], 'pal': np.full(len(u2), skin_pal), 'hid': False, 'curve': False})
    print('  vulva HRA:', len(t2), 'segitiga', flush=True)
    for o in vulva_objs:
        n_ = vnormals(o['pos'], o['tri']); o['pos'] = o['pos'] - 0.0006 * n_
    # gabungkan tambalan vulva ke himpunan kulit luar untuk uji dorong-ke-dalam
    for o in vulva_objs:
        n_ = vnormals(o['pos'], o['tri'])
        SP = np.concatenate([SP, o['pos']]); SN = np.concatenate([SN, n_])
    tS = cKDTree(SP)
    KEEP_OUT = re.compile(r'eyeball|Cornea|Iris|Lens|Anterior chamber|Posterior chamber|Sclera|Conjunctiv|tooth|incisor|canine|premolar|molar|Lip|Gingiva|Tongue|nasal|alar|Nasal|auric|Auric|Tarsus|Eyelash|Nail|Helix|Lobule|Tragus|nipple|Nipple|areola', re.I)
    # amplop tubuh = kulit HRA (satu permukaan tertutup, normal ke luar) — lebih andal daripada kulit pria berlapis
    fsk0 = find(F, 'Skin of body')[0]; fs0 = F['systems'][fsk0['si']]
    EQ = fs0['pos'][fsk0['v0']:fsk0['v0'] + fsk0['vn']].astype(np.float64) + SHIFT0
    ET = fs0['tri'][fsk0['t0']:fsk0['t0'] + fsk0['tn']] - fsk0['v0']
    EN = vnormals(EQ, ET)
    cb = np.array([0, 0, EQ[:, 2].mean()])
    rad = EQ - cb; rad[:, 1] = 0
    if ((EN * rad).sum(1) > 0).mean() < 0.5: EN = -EN
    # tangan & telinga (kaku dari model pria) tidak diuji
    st1 = pickle.load(open(WORK + '/stage1.pkl', 'rb'))
    skipE = np.zeros(len(EQ), bool)
    for sd, sg in (('l', 1), ('r', -1)):
        fd = st1['fd'][sd]; c_, d_ = fd['c'] + SHIFT0, fd['axis']; tw = (fd['W'] + SHIFT0 - c_) @ d_
        t_ = (EQ - c_) @ d_; r_ = np.linalg.norm((EQ - c_) - np.outer(t_, d_), axis=1)
        skipE |= (sg * EQ[:, 0] > 0.15) & (t_ > tw - 0.03) & (r_ < 0.15)
    skipE |= EQ[:, 1] > 1.45
    tE = cKDTree(EQ)
    def sdist(P):
        d, j = tE.query(P, k=4); s_ = ((P[:, None, :] - EQ[j]) * EN[j]).sum(2).mean(1)
        return d[:, 0], j[:, 0], s_
    moved = 0
    for sid in ['1', '3', '4', '5', '6', '7', '8']:
        for o in systems[sid]['objs']:
            if KEEP_OUT.search(o['base']): continue
            P = o['pos']; d, j, s_ = sdist(P)
            m = (s_ > -0.0015) & (d < 0.02) & (s_ < 0.02) & ~skipE[j]
            if sid == '1': m &= s_ > 0.001
            if m.any():
                P[m] -= (s_[m] + 0.0015)[:, None] * EN[j[m]]; moved += int(m.sum())
    print('  dorong ke dalam kulit:', moved, 'verteks', flush=True)
    cut = 0; CUTLOG = []
    for sid in ['3', '4', '5', '6', '7', '8']:
        for o in systems[sid]['objs']:
            if KEEP_OUT.search(o['base']): continue
            P = o['pos']; d, j, s_ = sdist(P)
            bad = (s_ > 0.005) & (d < 0.04) & ~skipE[j] & (np.abs(P[:, 0]) < 0.13) & (P[:, 1] > 0.6) & (P[:, 1] < 0.98)
            if not bad.any(): continue
            keep_t = ~bad[o['tri']].any(1)
            if keep_t.all(): continue
            tri = o['tri'][keep_t]; used = np.unique(tri)
            if len(used) < 3: o['tri'] = tri[:0]; continue
            rm = np.full(len(P), -1); rm[used] = np.arange(len(used))
            o['pos'] = P[used]; o['pal'] = o['pal'][used]; o['tri'] = rm[tri]; cut += int((~keep_t).sum())
            CUTLOG.append((int((~keep_t).sum()), sid, o['name'], np.round(P[bad].mean(0), 3).tolist()))
    for sid in ['3', '4', '5', '6', '7', '8']: systems[sid]['objs'] = [o for o in systems[sid]['objs'] if len(o['tri'])]
    print('  potong segitiga yang menembus kulit:', cut, flush=True)
    for r in sorted(CUTLOG, reverse=True)[:12]: print('     ', r)
    # ---------- vasa testikularis → vasa ovarika (dipotong di bawah tinggi ovarium + 3 cm)
    ov = {o['side']: V(F, o).mean(0) for o in find(F, 'Ovary')}
    for o in systems['5']['objs']:
        m = re.match(r'^(Left|Right) testicular (artery|vein)$', o['base'])
        if not m: continue
        side = 'l' if m.group(1) == 'Left' else 'r'
        ycut = ov[side][1] + 0.03
        keep = o['pos'][:, 1] >= ycut
        tri = o['tri'][keep[o['tri']].all(1)]
        used = np.unique(tri); remap = np.full(len(o['pos']), -1); remap[used] = np.arange(len(used))
        o['pos'] = o['pos'][used]; o['pal'] = o['pal'][used]; o['tri'] = remap[tri]
        o['name'] = o['base'] = f"{m.group(1)} ovarian {m.group(2)}"
    # ---------- uretra perempuan: tabung ±4 cm dari leher kandung kemih ke orifisium uretra eksterna (di depan introitus vagina HRA)
    bl = [o for o in systems['8']['objs'] if o['base'] == 'Urinary bladder']
    ur = [o for o in systems['8']['objs'] if o['base'] == 'Urethra']
    vag = verts(F, 'Vagina')
    if bl and ur and len(vag):
        BP = bl[0]['pos']; neck = BP[BP[:, 1] < BP[:, 1].min() + 0.006].mean(0)
        intro = vag[vag[:, 1] < vag[:, 1].min() + 0.006].mean(0)
        orifice = intro + np.array([0.0, 0.004, 0.017])
        ctrl = (neck + orifice) / 2 + np.array([0, 0, -0.004])
        ts = np.linspace(0, 1, 24); path = np.array([(1 - t) ** 2 * neck + 2 * (1 - t) * t * ctrl + t * t * orifice for t in ts])
        rad = 0.0032; nseg = 14; rings = []
        for k, c in enumerate(path):
            d = path[min(k + 1, len(path) - 1)] - path[max(k - 1, 0)]; d /= np.linalg.norm(d)
            a = np.cross(d, [1, 0, 0]); a /= np.linalg.norm(a); b2 = np.cross(d, a)
            ang = np.linspace(0, 2 * np.pi, nseg, endpoint=False)
            rings.append(c + rad * (np.outer(np.cos(ang), a) + np.outer(np.sin(ang), b2)))
        Pu = np.concatenate(rings); tri = []
        for k in range(len(rings) - 1):
            for j in range(nseg):
                a0 = k * nseg + j; a1 = k * nseg + (j + 1) % nseg; b0 = a0 + nseg; b1 = a1 + nseg
                tri += [[a0, b0, a1], [a1, b0, b1]]
        ur[0]['pos'] = Pu; ur[0]['tri'] = np.array(tri); ur[0]['pal'] = np.full(len(Pu), int(np.bincount(ur[0]['pal']).argmax()))
        print('  uretra perempuan: panjang %.1f cm' % (np.linalg.norm(np.diff(path, axis=0), axis=1).sum() * 100), flush=True)
    systems['8']['objs'] = [o for o in systems['8']['objs'] if len(o['tri'])]
    systems['5']['objs'] = [o for o in systems['5']['objs'] if len(o['tri'])]
    # ---------- grup: ganti nama grup kelamin pria
    gi = {g[0]: i for i, g in enumerate(GM)}
    ren = {'Male genital system': 'Female genital system', 'Male internal genitalia': 'Female internal genitalia', 'Male external genitalia': 'Female external genitalia', 'Penis': 'Vulva'}
    for a, b in ren.items():
        if a in gi: GM[gi[a]][0] = b
    gi = {g[0]: i for i, g in enumerate(GM)}
    def newgroup(name, parent):
        GM.append([name, parent]); gi[name] = len(GM) - 1; return len(GM) - 1
    # ---------- impor objek HRA
    GF = F['head']['groups']; palF = F['head']['palette']
    palmap = {}
    def mappal(k, sid):
        if k not in palmap:
            p = dict(palF[k]); p['s'] = sid; pal.append(p); palmap[k] = len(pal) - 1
        return palmap[k]
    def fchain(g):
        out = []
        while g >= 0: out.append(GF[g][0]); g = GF[g][1]
        return out
    gfmap = {}
    def import_group(g, root_parent):
        """salin rantai grup HRA (sampai akar HRA) ke bawah root_parent"""
        if g < 0: return root_parent
        if g in gfmap: return gfmap[g]
        name, par = GF[g]
        if par < 0 or GF[par][0] in ('Reproductive system', 'Integumentary system', 'Blood vasculature', 'Digestive system'):
            p = root_parent
        else:
            p = import_group(par, root_parent)
        gfmap[g] = newgroup(name, p); return gfmap[g]
    fem_int = gi.get('Female internal genitalia', newgroup('Female internal genitalia', gi.get('Genital systems', -1)))
    breast_root = newgroup('Breast', gi.get('Visceral systems', -1))
    preg_root = newgroup('Pregnancy (placenta & umbilical cord)', gi.get('Female genital system', fem_int))
    art_root = gi.get('Systemic arteries', -1); vein_root = gi.get('Systemic veins', -1)
    added = {'10': [], '11': [], '5': [], '8': [], '9': []}
    for o in F['objs']:
        sid = None
        if o['sys'] == '10': sid = '10'; root = breast_root if 'Mammary gland' in fchain(o['g']) else fem_int
        elif o['sys'] == '11': sid = '11'; root = preg_root
        elif o['sys'] == '5' and o['base'] in ('Uterine artery', 'Uterine vein'): sid = '5'; root = art_root if 'artery' in o['base'] else vein_root
        if sid is None: continue
        s = F['systems'][o['si']]
        pos = V(F, o).astype(np.float64); tri = s['tri'][o['t0']:o['t0'] + o['tn']] - o['v0']
        p = s['pal'][o['v0']:o['v0'] + o['vn']]
        pal_new = np.array([mappal(int(k), sid) for k in p], np.int64)
        g = import_group(o['g'], root)
        hid = bool(re.search(r'broad ligament', o['base'], re.I))
        added[sid].append({'name': o['n'], 'base': o['base'], 'g': g, 'pos': pos, 'tri': tri, 'pal': pal_new, 'hid': hid, 'curve': False})
        la = F['head']['latin'].get(o['base']) or F['head']['latin'].get(re.sub(r' \d+$', '', o['base']))
        if la: latin[o['base']] = la
    for g, ng in gfmap.items():
        la = F['head']['latin'].get(GF[g][0]) or F['head']['latin'].get(re.sub(r' \((kiri|kanan)\)$', '', GF[g][0]))
        if la: latin[GM[ng][0]] = la
    # puting & areola sedikit keluar dari kulit agar tidak berkedip (z-fighting)
    for o in added['10']:
        if re.search(r'Nipple|areola|Areolar', o['base']):
            d, j = tS.query(o['pos']); s = ((o['pos'] - SP[j]) * SN[j]).sum(1)
            o['pos'] += (np.maximum(0, 0.0012 - s))[:, None] * SN[j]
    added['9'] += vulva_objs
    for sid in ['5', '8', '9']: systems[sid]['objs'] += added[sid]
    systems['10'] = {'name': 'Reproduksi & payudara', 'objs': added['10']}
    systems['11'] = {'name': 'Kehamilan (plasenta)', 'objs': added['11']}
    # celah ketiak: isi celah kulit pria dengan potongan kulit HRA (kulit pria tidak menyatu di ketiak)
    hum = [o for o in systems['1']['objs'] if o['base'] == 'Humerus']
    ax_objs = []
    for o_h in hum:
        top_ = o_h['pos'][np.argmax(o_h['pos'][:, 1])]; sg = 1 if top_[0] > 0 else -1
        boxA = (sg * QF[:, 0] > abs(top_[0]) - 0.10) & (sg * QF[:, 0] < abs(top_[0]) + 0.06) & (QF[:, 1] > top_[1] - 0.22) & (QF[:, 1] < top_[1] - 0.01)
        selA = boxA & (dsk > 0.002)
        triA = TF[selA[TF].sum(1) >= 2]
        if not len(triA): continue
        usedA = np.unique(triA); rmA = np.full(len(QF), -1); rmA[usedA] = np.arange(len(usedA)); tA = rmA[triA]
        Aa = sp.coo_matrix((np.ones(len(tA) * 3), (np.repeat(np.arange(len(tA)), 3), tA.ravel())), shape=(len(tA), len(usedA))).tocsr()
        ncA, labA = cg.connected_components(Aa @ Aa.T, directed=False)
        keepc = [c for c in range(ncA) if (labA == c).sum() >= 6]
        tA = tA[np.isin(labA, keepc)]
        if not len(tA): continue
        u3 = np.unique(tA); rm3 = np.full(len(usedA), -1); rm3[u3] = np.arange(len(u3))
        ax_objs.append({'name': 'Axillary region.' + ('l' if sg > 0 else 'r'), 'base': 'Axillary region', 'g': [i for i, g in enumerate(GM) if g[0] == 'Regions of thorax'][0] if any(g[0] == 'Regions of thorax' for g in GM) else -1,
                        'pos': QF[usedA][u3] + SHIFT0, 'tri': rm3[tA], 'pal': np.full(len(u3), skin_pal), 'hid': False, 'curve': False})
    for o in ax_objs:
        n_ = vnormals(o['pos'], o['tri']); o['pos'] = o['pos'] - 0.0006 * n_
    fem_fix58.stitch_patches(ax_objs, SP_body)
    fem_fix58.blend_body_to_patches([o for o in systems['9']['objs'] if not re.search(r'Hairs|Eyelashes|Eyebrow|Nail|Urogenital region', o['base'])], ax_objs, INNER, vnormals)
    print('  tambalan ketiak:', [len(o['tri']) for o in ax_objs], flush=True)
    systems['9']['objs'] += ax_objs
    # celah ketiak: lapisan kulit dalam yang terlihat lewat lipatan diberi warna kulit luar
    sk_in = [i for i, p in enumerate(pal) if p['m'] == 'Skin-in']
    if sk_in:
        hum = [o for o in systems['1']['objs'] if o['base'] == 'Humerus']
        tops = [o['pos'][np.argmax(o['pos'][:, 1])] for o in hum]
        n_re = 0
        for o in systems['9']['objs']:
            m = np.isin(o['pal'], sk_in)
            if not m.any(): continue
            P = o['pos']
            near = np.zeros(len(P), bool)
            for t_ in tops:
                near |= (np.linalg.norm((P - t_) * np.array([1.0, 0.6, 1.0]), axis=1) < 0.16) & (P[:, 1] < t_[1] + 0.02)
            mm = m & near
            if mm.any(): o['pal'] = o['pal'].copy(); o['pal'][mm] = skin_pal; n_re += int(mm.sum())
        print('  warna ulang kulit-dalam ketiak:', n_re, flush=True)
    # 5.8: dorong akhir struktur dalam terhadap kulit yang benar-benar tampil (termasuk tambalan)
    fem_fix58.final_push(systems, vnormals, INNER, KEEP_OUT, EQ, EN)
    # ---------- pusatkan (titik tengah kepala femur → x=0, z sama dengan model pria), telapak di y=0
    fem = [o for o in systems['1']['objs'] if o['base'] == 'Femur']
    heads = []
    for o in fem:
        P = o['pos']; t = P[P[:, 1] > P[:, 1].max() - 0.06]; heads.append(t[np.abs(t[:, 0]) < np.median(np.abs(t[:, 0]))].mean(0))
    hc = np.mean(heads, 0)
    ymin = min(o['pos'][:, 1].min() for o in systems['9']['objs'])
    shift = np.array([-hc[0], -ymin, -0.006 - hc[2]])
    for S in systems.values():
        for o in S['objs']: o['pos'] = o['pos'] + shift
    print('  geser', np.round(shift, 4), flush=True)
    order = ['1', '3', '4', '5', '6', '7', '8', '9', '10', '11']
    syslist = [(sid, systems[sid]['name'], systems[sid]['objs']) for sid in order if sid in systems]
    head_extra = {'profile': 'female', 'full': 1, 'gen': 3, 'palette': pal, 'groups': GM, 'latin': latin,
                  'source': {'name': 'MedPro 5.7 — model perempuan lengkap: Z-Anatomy/BodyParts3D (CC BY-SA 4.0) dideformasi ke bentuk tubuh HRA united female v1.5 (Visible Human Female, CC BY 4.0) + organ reproduksi, payudara, kehamilan HRA', 'license': 'CC BY-SA 4.0', 'note': profile_note}}
    defs = dict(M['defs'])
    b, nt = encode(syslist, head_extra, defs)
    open(out_path, 'wb').write(b)
    print('  tulis', out_path, len(b), 'B', nt, 'segitiga', '%.1fs' % (time.time() - t00), flush=True)
    return systems
