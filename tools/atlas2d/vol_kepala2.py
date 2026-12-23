from vol_kepala import *
V, _ = voks(K, d, A)
def isi2d(m, it=2, ax_=(0, 1, 2)):
    h = np.zeros_like(m)
    for ax in ax_:
        a = np.moveaxis(m, ax, 0)
        for i in range(a.shape[0]):
            if a[i].any(): q = np.pad(a[i], 8); f = nd.binary_fill_holes(nd.binary_closing(q, structure=np.ones((3, 3)), iterations=it))[8:-8, 8:-8]; np.moveaxis(h, ax, 0)[i] |= f
    return h
def tutup(m, r): p = np.pad(m, int(r) + 3); q = nd.distance_transform_edt(~p) <= r; q = nd.distance_transform_edt(q) > r; k = int(r) + 3; return q[k:-k, k:-k, k:-k]
def buka(m, r): q = nd.distance_transform_edt(m) > r; return nd.distance_transform_edt(~q) <= r
y = lambda v: int(round((v - K[1]) / d)); z = lambda v: int(round((v - K[2]) / d)); x = lambda v: int(round((v - K[0]) / d))
tul = np.isin(V, (80, 50)); t2 = tutup(tul, 4); dalam = np.zeros_like(tul)
for it in (0, 1, 2): dalam |= isi2d(t2 | dalam, 1, (it,))
dalam &= ~tul; dalam = buka(dalam, 2.5); dalam[:, :y(1.546)] = False; lb, n = nd.label(dalam); g = np.bincount(lb.ravel()); g[0] = 0; dalam = lb == g.argmax()
otak = np.isin(V, (101, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113)); hull = tutup(otak, 5) | (tutup(otak, 9) & nd.binary_erosion(dalam, iterations=4)); Z2 = hull & (V == 0) & dalam
serebel = nd.distance_transform_edt(V != 103); V[Z2 & (serebel < 9)] = 103; V[Z2 & (V == 0)] = 102; V[dalam & (V == 0)] = 121
kanal = isi2d(np.isin(V, (50,)), 3, (1,)) & (V == 0); V[kanal] = 43
S, _ = voks(K, d, [(1, F([o for o in O if o["sys"] == "9" and "airs" not in o["base"] and "lashes" not in o["base"]], 1))]); badan = isi2d((S > 0) | (V > 0), 3, (1,))
b = nd.binary_erosion(badan, iterations=3); c = np.zeros_like(b); c[z(.022):z(.088), y(1.536):y(1.600), x(-.0155):x(.0155)] = True; c[z(-.004):z(.022), y(1.500):y(1.556), x(-.013):x(.013)] = True; V[c & b & (V == 0)] = 72; tr = np.zeros_like(b); tr[z(.0):z(.03), y(1.44):y(1.50), x(-.009):x(.009)] = True; V[tr & isi2d(np.isin(V, (4, 7)), 2, (1,)) & (V == 0)] = 72
V[~badan] = 0; V[badan & (V == 0)] = 1; V[badan & ~nd.binary_erosion(badan, border_value=1)] = 3
np.save("kepala.npy", V); print(len(zlib.compress(V.tobytes(), 9)) // 1024, "KB", {int(k): int((V == k).sum()) for k in np.unique(V)})
