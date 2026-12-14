"""Penyandi format ZA3D MedPro (kebalikan dekoder src/anat3d-store.ts). Objek: dict(name, g, pos(n×3 float), tri(m×3 lokal), pal(n uint8), hid, curve)."""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import json, struct, zlib, numpy as np

def reorder(V, T, extra=None):
    flat = T.reshape(-1)
    uniq, first = np.unique(flat, return_index=True)
    order = uniq[np.argsort(first, kind="stable")]
    rank = np.full(len(V), -1, np.int64); rank[order] = np.arange(len(order))
    return order, rank[flat].reshape(-1, 3)

def hw_codes(T):
    f = T.reshape(-1).astype(np.int64)
    _, first = np.unique(f, return_index=True)
    isnew = np.zeros(len(f), np.int64); isnew[first] = 1
    hw = np.cumsum(isnew) - isnew
    c = hw - f
    assert (c[isnew == 1] == 0).all() and c.min() >= 0
    return c

def planes16(a): a = a.astype(np.uint16); return (a & 0xFF).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()
def planes32(a): a = a.astype(np.uint32); return b"".join(((a >> (8 * k)) & 0xFF).astype(np.uint8).tobytes() for k in range(4))

def encode(systems, head_extra, defs, bmin=None, bmax=None, sysnames=None):
    """systems: list of (sid, name, objs). Mengembalikan bytes."""
    allP = np.concatenate([o['pos'] for _, _, objs in systems for o in objs])
    if bmin is None: bmin = allP.min(0) - 0.002
    if bmax is None: bmax = allP.max(0) + 0.002
    bmin = np.asarray(bmin, np.float64); scale = (np.asarray(bmax, np.float64) - bmin) / 65535.0
    out_sys = []; geo = bytearray(); total_t = 0
    for sid, sname, objs in systems:
        rows = []; POS = []; MATS = []; IDX = []; vc = 0; tc = 0
        for o in objs:
            V = np.asarray(o['pos'], np.float64); T = np.asarray(o['tri'], np.int64)
            if len(T) == 0: continue
            order, T2 = reorder(V, T)
            V = V[order]; pal = np.asarray(o['pal'])[order]
            q = np.clip(np.round((V - bmin) / scale), 0, 65535).astype(np.int64)
            c = ((q.min(0) + q.max(0)) / 2).astype(int).tolist()
            r = int(np.linalg.norm((q.max(0) - q.min(0)) * scale) * 500)
            rows.append([o['name'], int(o['g']), vc, len(q), tc, len(T2)] + c + [max(r, 4), "C" if o.get('curve') else "M", 1 if o.get('hid') else 0])
            POS.append(q); IDX.append(T2); MATS.append(pal.astype(np.uint8))
            vc += len(q); tc += len(T2)
        zs = []
        for cc in range(3):
            allz = []
            for q in POS:
                col = q[:, cc]; d = np.diff(np.concatenate([[0], col])) & 0xFFFF
                sd = np.where(d >= 32768, d - 65536, d); allz.append(((sd << 1) ^ (sd >> 15)) & 0xFFFF)
            zs.append(planes16(np.concatenate(allz)))
        a = np.concatenate([hw_codes(T) for T in IDX])
        ib, i32 = (planes16(a), 0) if a.max() < 65536 else (planes32(a), 1)
        raw = b"".join(zs) + np.concatenate(MATS).tobytes() + ib
        comp = zlib.compress(raw, 9)
        sd = {"id": sid, "name": sname, "nv": vc, "nt": tc, "off": [len(geo), len(comp), len(raw)], "objs": rows}
        if i32: sd["i32"] = 1
        out_sys.append(sd); geo += comp; total_t += tc
    dz = zlib.compress(json.dumps(defs, ensure_ascii=False, separators=(",", ":")).encode(), 9)
    head = {"v": 2, "bmin": bmin.tolist(), "scale": scale.tolist(), "systems": out_sys, "defs": [len(geo), len(dz)]}
    head.update(head_extra)
    hz = zlib.compress(json.dumps(head, ensure_ascii=False, separators=(",", ":")).encode(), 9)
    return b"ZA3D" + struct.pack("<I", len(hz)) + hz + bytes(geo) + dz, total_t
