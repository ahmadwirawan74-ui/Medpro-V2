"""Sandi mesh ZA3D v4. Segitiga ditulis sebagai "lanjutan dari salah satu 16 sisi terakhir", lalu letak, normal, bayangan, dan arah serat
titik baru ditebak dari segitiga sebelumnya; yang disimpan hanya selisihnya. Ukuran indeks turun 2,5 kali dan letak hampir separuhnya
dibanding v2, tanpa pustaka pihak ketiga di sisi plugin. Pembacanya ada di src/anat3d-store.ts (uraiV4)."""
import numpy as np, zlib
from numba import njit

@njit(cache=True)
def telusuri(I, vn):
    nt = len(I); op = np.zeros(nt, np.uint8); ex = np.zeros(nt * 3, np.int64); ne = 0; baru = np.full(vn, -1, np.int64); asal = np.zeros(vn, np.int64); ref = np.full((vn, 3), -1, np.int64); Q = np.full((16, 3), -1, np.int64); kp = 0; hw = 0
    for t in range(nt):
        a, b, c = I[t]; hit = -1; X = Y = Z = 0
        for k in range(16):
            j = (kp - 1 - k) & 15; u, v = Q[j, 0], Q[j, 1]
            if u < 0: break
            for x, y, z in ((a, b, c), (b, c, a), (c, a, b)):
                if baru[y] == u and baru[x] == v: hit = k; X, Y, Z = x, y, z; break
            if hit >= 0: break
        if hit >= 0:
            j = (kp - 1 - hit) & 15; u, v, w = Q[j]
            if baru[Z] < 0: op[t] = hit; baru[Z] = hw; asal[hw] = Z; ref[hw, 0] = u; ref[hw, 1] = v; ref[hw, 2] = w; hw += 1
            else: op[t] = 16 + hit; ex[ne] = hw - 1 - baru[Z]; ne += 1
            x, y, z = baru[X], baru[Y], baru[Z]; Q[kp & 15] = np.array((z, x, y)); kp += 1; Q[kp & 15] = np.array((y, z, x)); kp += 1
        else:
            op[t] = 32
            for q in (a, b, c):
                if baru[q] < 0: baru[q] = hw; asal[hw] = q; hw += 1; ex[ne] = 65535
                else: ex[ne] = hw - 1 - baru[q]
                ne += 1
            x, y, z = baru[a], baru[b], baru[c]; Q[kp & 15] = np.array((z, x, y)); kp += 1; Q[kp & 15] = np.array((y, z, x)); kp += 1; Q[kp & 15] = np.array((x, y, z)); kp += 1
    return op, ex[:ne], asal[:hw], ref[:hw]

@njit(cache=True)
def tebak(q, ref, jajar):
    """Selisih terhadap tebakan: jajaran genjang (jajar) atau rata-rata dua ujung sisi."""
    n = len(q); r = np.zeros(n, np.int64)
    for i in range(n):
        u, v, w = ref[i]
        if u >= 0: p = q[u] + q[v] - q[w] if jajar else (q[u] + q[v] + 1) >> 1
        else: p = q[i - 1] if i else 0
        r[i] = q[i] - p
    return r

def z16(r): r = ((r + 32768) & 0xFFFF) - 32768; return np.where(r >= 0, r * 2, -r * 2 - 1).astype(np.uint16)
def z8(r): r = ((r + 128) & 0xFF) - 128; return np.where(r >= 0, r * 2, -r * 2 - 1).astype(np.uint8)
def bid(a): return (a & 0xFF).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()

def sandikan(objs):
    """objs: daftar kamus I (segitiga, sudah berurutan strip), q (letak bulat n x 3), n (oct 8 bit n x 2), a, b (0..63), pal, opsional w (0..63) dan f (0..1023, n x 2).
    Hasil: bytes mentah, daftar (vn, tn, urutan titik), jumlah kode tambahan."""
    OP, EX, P, L, N, A, B, W, F, info = [], [], [[], [], []], [], [[], []], [], [], [], [[], []], []
    for o in objs:
        op, ex, asal, ref = telusuri(np.asarray(o["I"], np.int64), len(o["q"])); assert ex.size == 0 or ex.max() <= 65535; OP.append(op); EX.append(ex); info.append((len(asal), len(op), asal))
        q = o["q"][asal].astype(np.int64)
        for c in range(3): P[c].append(z16(tebak(q[:, c], ref, True)))
        L.append(z8(tebak(o["pal"][asal].astype(np.int64), ref, False) if False else np.diff(np.r_[0, o["pal"][asal].astype(np.int64)])))
        for c in range(2): N[c].append(z8(tebak(o["n"][asal, c].astype(np.int64), ref, False)))
        A.append(z8(tebak(o["a"][asal].astype(np.int64), ref, False))); B.append(z8(tebak(o["b"][asal].astype(np.int64), ref, False)))
        if "w" in o:
            W.append(z8(tebak(o["w"][asal].astype(np.int64), ref, False)))
            for c in range(2): F[c].append(z16(tebak(o["f"][asal, c].astype(np.int64), ref, True)))
    ex = np.concatenate(EX) if EX else np.zeros(0, np.int64); raw = np.concatenate(OP).tobytes() + bid(ex) + b"".join(bid(np.concatenate(x)) for x in P) + np.concatenate(L).tobytes() + b"".join(np.concatenate(x).tobytes() for x in N) + np.concatenate(A).tobytes() + np.concatenate(B).tobytes()
    if W: raw += np.concatenate(W).tobytes() + b"".join(bid(np.concatenate(x)) for x in F)
    return raw, info, len(ex)

# ------------------------------------------------------------------ pembaca, untuk uji bolak-balik
@njit(cache=True)
def _buka(op, ex, vn):
    nt = len(op); I = np.zeros((nt, 3), np.int64); ref = np.full((vn, 3), -1, np.int64); Q = np.full((16, 3), -1, np.int64); kp = 0; hw = 0; e = 0
    for t in range(nt):
        o = op[t]
        if o < 32:
            u, v, w = Q[(kp - 1 - (o & 15)) & 15]
            if o < 16: z = hw; ref[z, 0] = u; ref[z, 1] = v; ref[z, 2] = w; hw += 1
            else: z = hw - 1 - ex[e]; e += 1
            x, y = v, u; Q[kp & 15] = np.array((z, x, y)); kp += 1; Q[kp & 15] = np.array((y, z, x)); kp += 1
        else:
            r = np.zeros(3, np.int64)
            for k in range(3):
                if ex[e] == 65535: r[k] = hw; hw += 1
                else: r[k] = hw - 1 - ex[e]
                e += 1
            x, y, z = r; Q[kp & 15] = np.array((z, x, y)); kp += 1; Q[kp & 15] = np.array((y, z, x)); kp += 1; Q[kp & 15] = np.array((x, y, z)); kp += 1
        I[t, 0] = x; I[t, 1] = y; I[t, 2] = z
    return I, ref, hw, e
@njit(cache=True)
def _pulih(r, ref, jajar, m):
    n = len(r); q = np.zeros(n, np.int64)
    for i in range(n):
        u, v, w = ref[i]
        if u >= 0: p = q[u] + q[v] - q[w] if jajar else (q[u] + q[v] + 1) >> 1
        else: p = q[i - 1] if i else 0
        q[i] = (p + r[i]) & m
    return q
def buka(raw, objs, nex, serat):
    """objs: daftar (vn, tn)."""
    R = np.frombuffer(raw, np.uint8); nv = sum(o[0] for o in objs); nt = sum(o[1] for o in objs); op = R[:nt]; p = nt; ex = R[p:p + nex].astype(np.int64) | (R[p + nex:p + 2 * nex].astype(np.int64) << 8); p += 2 * nex
    def b16():
        nonlocal p; z = R[p:p + nv].astype(np.int64) | (R[p + nv:p + 2 * nv].astype(np.int64) << 8); p += 2 * nv; return (z >> 1) ^ -(z & 1)
    def b8():
        nonlocal p; z = R[p:p + nv].astype(np.int64); p += nv; return (z >> 1) ^ -(z & 1)
    P = [b16() for _ in range(3)]; L = b8(); N = [b8(), b8()]; A, B = b8(), b8(); W, F = (b8(), [b16(), b16()]) if serat else (None, None); out = []; v0 = t0 = e0 = 0
    for vn, tn in objs:
        I, ref, hw, e = _buka(op[t0:t0 + tn], ex[e0:], vn); s = slice(v0, v0 + vn); o = {"I": I, "q": np.stack([_pulih(x[s], ref, True, 65535) for x in P], 1), "pal": np.cumsum(L[s]) & 255, "n": np.stack([_pulih(x[s], ref, False, 255) for x in N], 1), "a": _pulih(A[s], ref, False, 255), "b": _pulih(B[s], ref, False, 255)}
        if serat: o["w"] = _pulih(W[s], ref, False, 255); o["f"] = np.stack([_pulih(x[s], ref, True, 65535) for x in F], 1)
        out.append(o); v0 += vn; t0 += tn; e0 += e
    return out
