from vol_badan import *
from scipy import ndimage as nd
import zlib
A = [a for a in ATURAN if a[0] not in (70, 8)]; V, _ = voks(K, d, [(70, F(BY("4", r"^Diaphragm|diaphragm$"), 1))] + A + [(32, F(BY("8", r"^(Ascending colon|Caecum)"), 1)), (33, F(BY("8", r"^Transverse colon"), 1)), (34, F(BY("8", r"^Descending colon"), 1)), (35, F(BY("8", r"^Sigmoid"), 1))])
def isi2d(m, it=2):
    h = np.zeros_like(m)
    for ax in range(3):
        a = np.moveaxis(m, ax, 0)
        for i in range(a.shape[0]):
            if a[i].any(): q = np.pad(a[i], 6); f = nd.binary_fill_holes(nd.binary_closing(q, structure=np.ones((3, 3)), iterations=it))[6:-6, 6:-6]; np.moveaxis(h, ax, 0)[i] |= f
    return h
# rongga jantung
J, _ = voks(K, d, [(1, F(BY("5", r"^Left ventricle$"))), (2, F(BY("5", r"^Right ventricle$"))), (3, F(BY("5", r"^Left atrium$"))), (4, F(BY("5", r"^Right atrium$")))]); hull = isi2d(J > 0, 3); hull = nd.binary_opening(hull, iterations=1) | (J > 0)
idx = nd.distance_transform_edt(J == 0, return_distances=False, return_indices=True); dekat = J[tuple(idx)]; bebas = hull & ((V == 0) | (V == 5) | (V == 6)); V[bebas & np.isin(dekat, (1, 3))] = 10; V[bebas & np.isin(dekat, (2, 4))] = 9; V[J > 0] = 8
h2 = isi2d(np.isin(V, (8, 9, 10)), 5) & np.isin(V, (0, 5, 6)); V[h2 & np.isin(dekat, (1, 3))] = 10; V[h2 & np.isin(dekat, (2, 4))] = 9
# isi kolon, trakea
for lab, isi in ((32, 71), (33, 71), (34, 71), (35, 71), (7, 72)):
    h = isi2d(V == lab, 2)
    V[h & (V == 0)] = isi
    if lab != 7: h = isi2d(np.isin(V, (lab, isi)), 4); V[h & (V == 0)] = isi
# kandung kemih, empedu: dinding tipis + isi
for lab, isi in ((37, 73), (17, 74)): q = V == lab; V[nd.binary_erosion(q)] = isi
# kanal & medula spinalis
C, _ = voks(K, d, [(43, F(BY("7", r"^Spinal dura"))), (42, F(BY("7", r"(tract|fasciculus|horn of spinal|substance|Central canal|Nucleus proprius)")))]); V[(C == 43) & (V == 0)] = 43; V[(C == 42) & ((V == 0) | (V == 43))] = 42
q = nd.binary_closing(V == 42, iterations=2); V[q & np.isin(V, (0, 43))] = 42
# ginjal: bentuk kacang prosedural (bukan jala model aslinya yang berlisensi NC); hanya letak & ukurannya diambil
Z, Y, X = np.meshgrid(*[np.arange(n) * d + o + d / 2 for n, o in zip(V.shape, (K[2], K[1], K[0]))], indexing="ij")
for o in BY("8", r"^Kidney"):
    s = -1 if o["side"] == "r" else 1; c = np.array(o["c"]); p = X - c[0], Y - c[1], Z - c[2]; t = np.deg2rad(12) * s; lx = p[0] * np.cos(t) - p[1] * np.sin(t) * 1; ly = p[0] * np.sin(t) + p[1] * np.cos(t); b = np.deg2rad(35) * -s; ax = lx * np.cos(b) - p[2] * np.sin(b); az = lx * np.sin(b) + p[2] * np.cos(b); u = -ax * s
    e = (ax / .029) ** 2 + (ly / .054) ** 2 + (az / .0225) ** 2; hil = ((u - .031) / .017) ** 2 + (ly / .024) ** 2 + (az / .015) ** 2; ker = (e < 1) & (hil > 1) & np.isin(V, (0, 1, 2, 70, 62)); V[ker] = 25; med = (e < .62) & (hil > 2.1); th = np.arctan2(ly / .054, (ax * s + .008) / .029); V[ker & med & (np.cos(th * 7) > -.15)] = 27; V[ker & ((((ax * s + .013) / .014) ** 2 + (ly / .028) ** 2 + (az / .009) ** 2) < 1)] = 28; V[(hil <= 1) & (e < 1) & (V == 0)] = 28
# kulit & lemak
S, _ = voks(K, d, [(1, F([o for o in O if o["sys"] == "9" and "airs" not in o["base"]], 1))]); ARM = r"(arm|elbow|forearm|wrist|Palm|hand|bicipital|Cubital|Radial foveola|Nail|Perionyx)"
S2, _ = voks(K, d, [(1, F([o for o in O if o["sys"] == "9" and "airs" not in o["base"] and not re.search(ARM, o["base"])], 1))]); badan = np.zeros(V.shape, bool)
for y in range(V.shape[1]):
    r = np.pad((S[:, y] > 0) | (V[:, y] > 0) if K[1] + y * d > 1.318 else nd.binary_closing(np.pad(S2[:, y] > 0, 8), iterations=7)[8:-8, 8:-8], 8); c = nd.binary_closing(r, structure=np.ones((3, 3)), iterations=3); f = nd.binary_fill_holes(c)[8:-8, 8:-8]
    if K[1] + y * d <= 1.318 and f.sum() < 5200:
        from skimage.morphology import convex_hull_image
        q = S2[:, y] > 0; xx = abs((np.arange(V.shape[2]) + .5) * d + K[0]); q = q & (xx < .188); f = convex_hull_image(q) if q.any() else f
    badan[:, y] = f
# buang lengan: di tiap irisan aksial simpan komponen yang memuat garis tengah
for y in range(V.shape[1]):
    b = badan[:, y]; b2 = nd.binary_opening(b, iterations=2); l, n = nd.label(b2); 
    if n: g = np.bincount(l.ravel()); g[0] = 0; mid = V.shape[2] // 2; keep = [k for k in range(1, n + 1) if (l[:, mid - 34:mid + 34] == k).any() and g[k] > 60]; badan[:, y] = nd.binary_dilation(np.isin(l, keep)) & b
V[~badan] = 0; kosong = badan & (V == 0); V[kosong] = 1; kulit = badan & ~nd.binary_erosion(badan, iterations=1, border_value=1); V[kulit] = 3
np.save("badan.npy", V); print({int(k): int((V == k).sum()) for k in np.unique(V)}); raw = V.tobytes(); print("zlib KB", len(zlib.compress(raw, 9)) // 1024)
