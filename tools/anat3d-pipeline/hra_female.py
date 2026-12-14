"""Model anatomi PEREMPUAN untuk atlas 3D MedPro → assets/anat3d-female.bin (format ZA3D v2, sama dengan anat3d.bin).

Sumber geometri: Human Reference Atlas (HRA) 3D Reference Organ Library — "united female" v1.5 (HuBMAP Consortium / NIH;
Kristen Browne & Heidi Schlehlein), turunan Visible Human Female (NLM) — lisensi CC BY 4.0. Diambil dalam bentuk
yang sudah disederhanakan oleh repositori ashemag/human-atlas (kode MIT; data tetap CC BY 4.0), commit d72b4f6
(`public/models/atlas-female.json` + `female-*.bin`: array Float32 posisi, Int16 normal, Uint32 indeks).
Nama Latin: manifest_female.json dari Nurkan1/anatria-3d (data CC BY 4.0) + TA2.csv dari Z-Anatomy.

Pemakaian:
  python3 hra_female.py <folder human-atlas female> <manifest_female.json anatria> <TA2.csv> <keluaran .bin>
"""
import json, re, struct, sys, zlib
from collections import defaultdict
import numpy as np

SRC, ANATRIA, TA2, DEST = sys.argv[1:5]
M = json.load(open(f"{SRC}/atlas-female.json"))
CH = [open(f"{SRC}/{c['url'].split('/')[-1]}", "rb").read() for c in M["chunks"]]

# ------------------------------------------------------------------ nama → gaya Z-Anatomy ("Ovary.l")
def norm_name(name):
    n = name.strip(); side = ""
    m = re.search(r"\s+([LR])$", n) or re.search(r"^([LR])\s+", n)   # "Cortex of kidney L", "R lung middle lobe"
    if m: side = m.group(1).lower(); n = (n[: m.start()] + n[m.end():]).strip()
    for pat, s in ((r"^left\s+", "l"), (r"^right\s+", "r")):
        if re.search(pat, n, re.I): n = re.sub(pat, "", n, flags=re.I); side = s
    m = re.search(r"\s*\((left|right)\)\s*$", n, re.I)
    if m: side = m.group(1)[0].lower(); n = n[: m.start()]
    m = re.search(r"\b(of|of the)\s+(left|right)\s+", n, re.I)
    if m: side = side or m.group(2)[0].lower(); n = n[: m.start()] + m.group(1) + " " + n[m.end():]
    m = re.search(r"\b(left|right)\s+(?=(uterine tube|vitreous body|eyeball|lower eyelid|upper eyelid|mammary gland|breast|femur|lung|kidney|ovary))", n, re.I)
    if m: side = side or m.group(1)[0].lower(); n = n[: m.start()] + n[m.end():]
    n = re.sub(r"\s{2,}", " ", n).strip()
    n = n[:1].upper() + n[1:]
    return n, side

# ------------------------------------------------------------------ lapisan MedPro (id sama dengan model laki-laki + 2 lapisan khusus)
SYSNAME = {"1": "Tulang", "3": "Sendi & ligamen", "4": "Otot", "5": "Jantung & pembuluh", "6": "Limfoid", "7": "Saraf & indra", "8": "Organ dalam",
           "9": "Kulit", "10": "Reproduksi & payudara", "11": "Kehamilan"}
def layer(p, base):
    s = p["system"]; b = base.lower()
    if s == "integumentary": return "9" if b == "skin of body" else "10"
    if s == "reproductive": return "10"
    if s == "pregnancy": return "11"
    if s in ("nervous", "sensory"): return "7"
    if s in ("cardiac", "arterial", "venous"): return "5"
    if s == "lymphatic": return "6"
    if s == "muscular": return "4"
    if s == "skeletal": return "3" if re.search(r"ligament|cartilage|disk|meniscus|enthesis|tendon|capsule|perichondular", b) else "1"
    return "8"   # respiratory, digestive, urinary

# ------------------------------------------------------------------ palet (warna jaringan; "alt" = warna fungsi, mis. lobus otak)
PAL = []; PIDX = {}
def pal(m, s, c, alt=None):
    k = (m, s)
    if k not in PIDX: PIDX[k] = len(PAL); PAL.append({"m": m, "s": s, "c": c, "alt": alt or c})
    return PIDX[k]
GREY = [0.93, 0.74, 0.7]
LOBES = [  # sama dengan material & warna fungsi model laki-laki (Z-Anatomy)
    (r"cingulate|hippocamp|amygd|parahippocampal|fornix|septal|subcallosal|gyrus ambiens|piriform|perirhinal|entorhinal|olfactory|basal forebrain|rostral gyrus|bed nucleus|accessory basal|basolateral|basomedial|cortical nucleus|medial nucleus|lateral nucleus|central nucleus|mammillothalamic", "Limbic lobe", GREY, [1.0, 0.031, 0.984]),
    (r"insula|insular", "Insula", GREY, [1.0, 0.219, 0.0]),
    (r"cerebell|vermis", "Cerebellum", [0.82, 0.56, 0.52], [0.345, 0.166, 0.089]),
    (r"white matter|corpus callosum|commissure|optic radiation|optic tract|mammillothalamic|internal capsule|peduncle|pyramidal part", "White matter", [0.92, 0.9, 0.84], [0.513, 0.513, 0.513]),
    (r"ventricle|aqueduct|central canal", "LCR", [0.62, 0.86, 0.92], [0.44, 0.8, 0.737]),
    (r"thalam|geniculate|pulvinar|habenular|hypothalamus|hth|caudate|putamen|pallid|accumbens|claustrum|subthalamic|nigra|red nucleus|zona incerta|nuclear complex|nuclear group|nuclei|colliculus|olive|tegmentum|pretectal|pineal|medulla oblongata", "Nucleus", [0.66, 0.42, 0.36], [0.499, 0.161, 0.037]),
    (r"occipital|cuneus|lingual", "Occipital lobe", GREY, [0.0, 1.0, 0.006]),
    (r"temporal|planum|heschl|fusiform", "Temporal lobe", GREY, [1.0, 0.057, 0.037]),
    (r"postcentral|supramarginal|angular|parietal|precuneus|supraparietal|paracentral lobule caudal", "Parietal lobe", GREY, [0.557, 0.137, 1.0]),
    (r"frontal|precentral|orbital gyrus|gyrus rectus|frontomarginal|paracentral|paracingulate|operculum|triangular part|opercular part", "Frontal lobe", GREY, [0.027, 0.825, 1.0]),
]
EYE = [(r"cornea|lens|aqueous|vitreous|humor", "Cornea", [0.74, 0.88, 0.96]), (r"pupil", "Black", [0.08, 0.08, 0.1]), (r"iris", "Iris", [0.36, 0.46, 0.62]),
       (r"retina|macula|fovea|optic disc", "Retina", [0.86, 0.42, 0.36]), (r"choroid|ciliary", "Koroid", [0.5, 0.22, 0.22]),
       (r"sclera|conjunctiva|corneoscleral|ora serrata|trabecular", "Eye", [0.96, 0.96, 0.96]), (r"nerve|chiasma", "Nerve", [0.98, 0.84, 0.32]),
       (r"dura", "Fascia", [0.8, 0.84, 0.88])]
def material(base, system):
    b = base.lower()
    def _or(x, f): return x if x is not None else f()
    def first(rules, sid):
        for r in rules:
            if re.search(r[0], b): return pal(r[1], sid, r[2], r[3] if len(r) > 3 else None)
        return None
    if system in ("nervous", "sensory"):
        if re.search(r"spinal cord|segment of|nerve|chiasma", b): return pal("Nerve", "7", [0.98, 0.84, 0.32])
        if re.search(r"dura", b): return pal("Fascia", "7", [0.8, 0.84, 0.88])
        if re.search(r"rectus|oblique", b): return pal("Muscle", "7", [0.74, 0.24, 0.21])
        return _or(first(EYE if system == "sensory" and re.search(r"eye|cornea|lens|aqueous|vitreous|humor|pupil|iris|retina|macula|fovea|optic disc|choroid|ciliary|sclera|conjunctiva|ora serrata|trabecular", b) else LOBES, "7"),
            lambda: pal("Brain", "7", GREY, [0.8, 0.279, 0.195]))
    if system == "pregnancy":
        return _or(first([(r"amnion", "Membran janin", [0.84, 0.9, 0.95]), (r"umbilical artery", "Artery", [0.82, 0.13, 0.13]), (r"umbilical vein", "Vein", [0.2, 0.32, 0.82]),
                      (r"umbilical cord", "Tali pusat", [0.86, 0.86, 0.8]), (r"vessels", "Pembuluh plasenta", [0.7, 0.2, 0.28])], "11"), lambda: pal("Plasenta", "11", [0.6, 0.16, 0.26]))
    if system in ("integumentary", "reproductive"):
        sid = "9" if b == "skin of body" else "10"
        return _or(first([(r"skin", "Skin", [0.93, 0.76, 0.66]), (r"nipple|areola|areolar", "Papila & areola", [0.72, 0.42, 0.38]), (r"lactiferous", "Ductus", [0.98, 0.9, 0.74]),
                      (r"mammary lobe", "Gland", [0.94, 0.6, 0.62]), (r"adipose|fat", "Fat", [0.98, 0.84, 0.66]), (r"ligament|mesosalpinx|mesovarium|pouch", "Ligament", [0.84, 0.87, 0.8]),
                      (r"ovary", "Ovarium", [0.95, 0.8, 0.7]), (r"uterine tube", "Tuba", [0.92, 0.58, 0.6]), (r"vagina|cervicovaginal", "Vagina", [0.85, 0.5, 0.56])], sid),
            lambda: pal("Uterus", sid, [0.86, 0.45, 0.5]))
    if system in ("cardiac", "arterial", "venous"):
        return _or(first([(r"valve", "Katup", [0.95, 0.85, 0.74]), (r"papillary", "Otot papilaris", [0.66, 0.2, 0.2]), (r"pulmonary artery|pulmonary trunk", "Pulmonary artery", [0.32, 0.38, 0.86], [0.388, 0.228, 0.785]),
                      (r"pulmonary vein", "Pulmonary vein", [0.86, 0.22, 0.22], [0.784, 0.234, 0.308]), (r"vein|sinus|vena", "Vein", [0.2, 0.32, 0.82], [0.192, 0.176, 0.8]),
                      (r"ventricle|atrium|septum", "Miokardium", [0.72, 0.22, 0.22])], "5"), lambda: pal("Artery", "5", [0.82, 0.13, 0.13], [0.8, 0.161, 0.161]))
    if system == "lymphatic":
        return _or(first([(r"spleen", "Organ", [0.55, 0.15, 0.25], [0.096, 0.023, 0.0]), (r"thymus", "Gland", [0.92, 0.75, 0.6], [0.8, 0.25, 0.115])], "6"), lambda: pal("Kelenjar limfe", "6", [0.6, 0.8, 0.5]))
    if system == "muscular":
        return _or(first([(r"tendon", "Tendon", [0.93, 0.89, 0.8], [1.0, 0.804, 0.615])], "4"), lambda: pal("Muscle", "4", [0.74, 0.24, 0.21]))
    if system == "skeletal":
        sid = layer({"system": "skeletal"}, base)
        return _or(first([(r"cartilage|disk|meniscus|perichondular", "Cartilage", [0.64, 0.8, 0.86], [0.623, 0.8, 0.8]), (r"ligament|enthesis|tendon", "Ligament", [0.84, 0.87, 0.8], [0.8, 1.0, 0.975]),
                      (r"spongy|trabecular", "Spongy bone", [0.86, 0.66, 0.56])], sid), lambda: pal("Bone", sid, [0.9, 0.86, 0.76], [0.8, 0.544, 0.311]))
    # organ dalam: napas, cerna, kemih
    return _or(first([(r"bronchopulmonary segment|lung", "Lung-base", [0.9, 0.62, 0.64], [0.8, 0.367, 0.337]), (r"cartilage", "Cartilage", [0.64, 0.8, 0.86], [0.623, 0.8, 0.8]),
                  (r"bronch|trachea|carina|hilus", "Mucosa", [0.82, 0.42, 0.44], [0.637, 0.186, 0.245]), (r"tonsil", "Gland", [0.86, 0.56, 0.34], [0.8, 0.25, 0.115]),
                  (r"gallbladder", "Gallbladder", [0.38, 0.58, 0.26], [0.153, 0.315, 0.076]), (r"duct|ampulla|sphincter", "Ductus", [0.52, 0.64, 0.3], [0.339, 0.302, 0.137]),
                  (r"ligament|ligamentum", "Ligament", [0.84, 0.87, 0.8], [0.8, 1.0, 0.975]), (r"pancrea|uncinate", "Gland", [0.95, 0.8, 0.56], [0.8, 0.25, 0.115]),
                  (r"liver|hepat|porta|segment|impression|bare area", "Organ", [0.56, 0.2, 0.18], [0.096, 0.023, 0.0]),
                  (r"colon|caecum|cecum|rectum|appendix|flexure|ileocecal|duoden|jejun|ileum", "Intestine", [0.88, 0.58, 0.52], [0.8, 0.261, 0.261]),
                  (r"cortex of kidney|kidney capsule|hilum of kidney|renal column", "Korteks ginjal", [0.62, 0.26, 0.22]), (r"pyramid|papilla", "Medula ginjal", [0.76, 0.38, 0.36]),
                  (r"calyx|renal pelvis", "Pelvis ginjal", [0.95, 0.85, 0.56]), (r"ureter|bladder|trigone|urethra", "Saluran kemih", [0.92, 0.74, 0.6])], "8"),
        lambda: pal("Organ", "8", [0.62, 0.3, 0.26], [0.096, 0.023, 0.0]))

# ------------------------------------------------------------------ Latin
LAT_NODE = {o["node"]: o["ta2_latin"] for o in json.load(open(ANATRIA))["organs"] if o.get("ta2_latin")}
TA = {}
for l in open(TA2, encoding="utf-8-sig"):
    r = l.strip().strip('"').split(";")
    if len(r) > 2 and r[0].isdigit(): TA.setdefault(r[1].strip().lower(), r[2].strip())
def latin(pid, base):
    if pid in LAT_NODE: return re.sub(r"\s+(dexter|dextra|dextrum|sinister|sinistra|sinistrum)$", "", LAT_NODE[pid])
    b = base.lower()
    for k in (b, re.sub(r"^the ", "", b), b.replace("uterine tube", "uterine tube"), re.sub(r" of the ", " of ", b)):
        if k in TA: return TA[k]
    return ""

# ------------------------------------------------------------------ geometri per bagian
def part_geo(p):
    b = CH[p["chunk"]]
    pos = np.frombuffer(b, np.float32, p["vertexCount"] * 3, p["positions"]).reshape(-1, 3).astype(np.float64)
    idx = np.frombuffer(b, np.uint32, p["indexCount"], p["indices"]).reshape(-1, 3).astype(np.int64)
    good = (idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])
    return pos, idx[good]

parts = M["parts"]
allp = np.concatenate([part_geo(p)[0] for p in parts])
BMIN = allp.min(0) - 0.001; BMAX = allp.max(0) + 0.001
SCALE = (BMAX - BMIN) / 65535.0

# nama unik: bagian bernama sama (mis. 22 "renal pyramid") → sisi dari koordinat x, lalu nomor
SMALLEST = {}
for c in M["concepts"]:
    for e in c["elements"]:
        if e not in SMALLEST or len(c["elements"]) < SMALLEST[e][1]: SMALLEST[e] = (c["name"], len(c["elements"]))
GENERIC = {"compact bone tissue", "trabecular bone tissue"}
info = []
for p in parts:
    nm = p["name"]
    # "left marginal artery" di sistem jantung = cabang marginal tumpul a. sirkumfleksa (bukan a. marginalis koli)
    if p["system"] == "cardiac" and nm.lower() == "left marginal artery": nm = "obtuse marginal artery"
    if nm.lower() in GENERIC:   # mis. "compact bone tissue" → konsep "ilium compact bone"
        for c in M["concepts"]:
            if p["id"] in c["elements"] and len(c["elements"]) <= 2 and c["name"].lower() not in GENERIC: nm = c["name"]; break
    base, side = norm_name(nm)
    # Parsel otak atlas Allen (id "Allen_…") di HRA female v1.5 berlabel kiri/kanan TERBALIK terhadap kerangka tubuh VH
    # (label "left" berada di x<0, padahal ovarium/paru/jantung kiri di x>0). Nama sisi mengikuti posisi terhadap tubuh.
    if p["id"].startswith("Allen_") and side: side = {"l": "r", "r": "l"}[side]
    info.append([p, base, side])
# parsel Allen tanpa label: pasangan → x lebih besar = kiri; lebih dari 2 → relatif terhadap garis tengah otak
cxp = lambda p: (p["bounds"][0][0] + p["bounds"][1][0]) / 2
AL = [it for it in info if it[0]["id"].startswith("Allen_")]
MID = (min(it[0]["bounds"][0][0] for it in AL) + max(it[0]["bounds"][1][0] for it in AL)) / 2
byb = defaultdict(list)
for it in AL:
    if not it[2]: byb[it[1]].append(it)
for base, its in byb.items():
    if len(its) == 2:
        its.sort(key=lambda it: cxp(it[0])); its[0][2] = "r"; its[1][2] = "l"
    elif len(its) > 2:
        for it in its:
            d = cxp(it[0]) - MID
            if abs(d) > 0.002: it[2] = "l" if d > 0 else "r"
# pemeriksaan: pasangan berlabel harus konsisten dengan posisi relatif
pairs = defaultdict(dict)
for it in AL:
    if it[2]: pairs[it[1]][it[2]] = cxp(it[0])
bad = [b for b, d in pairs.items() if "l" in d and "r" in d and d["l"] <= d["r"]]
print("pasangan Allen tidak konsisten:", bad)
# duplikat tanpa sisi → sisi dari koordinat x (+x = kiri pasien; ovarium kiri x>0)
dups = defaultdict(list)
for it in info:
    if not it[2]: dups[it[1]].append(it)
for base, its in dups.items():
    if len(its) < 2: continue
    for it in its:
        b0 = it[0]["bounds"]; cx = (b0[0][0] + b0[1][0]) / 2
        if abs(cx) > 0.003: it[2] = "l" if cx > 0 else "r"
cnt = defaultdict(int)
for _, base, side in info: cnt[(base, side)] += 1
seen = defaultdict(int)
for it in info:
    _, base, side = it
    if cnt[(base, side)] > 1:
        seen[(base, side)] += 1; it[1] = f"{base} {seen[(base, side)]}"

# ------------------------------------------------------------------ hierarki dari konsep (himpunan bagian)
pid_of = {p["id"]: i for i, p in enumerate(parts)}
cons = []
for c in M["concepts"]:
    els = frozenset(pid_of[e] for e in c["elements"] if e in pid_of)
    if len(els) >= 2 and len(els) < len(parts): cons.append((c["name"], els))
uniq = {}
for n, els in cons:
    if els not in uniq or len(n) < len(uniq[els]): uniq[els] = n
cons = sorted(((n, els) for els, n in uniq.items()), key=lambda x: len(x[1]))
gname = []; gset = []
for n, els in cons:
    b, s = norm_name(n)
    if s and all(parts[e]["id"].startswith("Allen_") for e in els): s = {"l": "r", "r": "l"}[s]   # grup otak: label dibalik (lihat di atas)
    nm = b + ({"l": " (kiri)", "r": " (kanan)"}[s] if s else "")
    if nm in gname: nm = f"{nm} [{len(els)}]"
    gname.append(nm); gset.append(els)
gparent = []
for i, els in enumerate(gset):
    par = -1
    for j in range(i + 1, len(gset)):
        if len(gset[j]) > len(els) and els < gset[j]: par = j; break
    gparent.append(par)
part_group = {}
for i, els in enumerate(gset):            # grup terkecil yang memuat bagian
    for e in els:
        if e not in part_group: part_group[e] = i
groups = [[gname[i], gparent[i]] for i in range(len(gset))]

# ------------------------------------------------------------------ susun per lapisan & kodekan
def reorder(V, T):
    """urutkan verteks menurut pemakaian pertama di indeks (vektor numpy, tanpa loop Python)"""
    flat = T.reshape(-1)
    uniq, first = np.unique(flat, return_index=True)
    order = uniq[np.argsort(first, kind="stable")]
    rank = np.empty(len(V), np.int64); rank[order] = np.arange(len(order))
    return V[order], rank[flat].reshape(-1, 3)
def hw_codes(T):
    """kode high-water-mark: hw − v; 0 = verteks baru (verteks sudah urut pemakaian pertama)"""
    f = T.reshape(-1)
    _, first = np.unique(f, return_index=True)
    isnew = np.zeros(len(f), np.int64); isnew[first] = 1
    hw = np.cumsum(isnew) - isnew
    c = hw - f
    assert (c[isnew == 1] == 0).all()
    return c
def planes16(a): a = a.astype(np.uint16); return (a & 0xFF).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()
def planes32(a): a = a.astype(np.uint32); return b"".join(((a >> (8 * k)) & 0xFF).astype(np.uint8).tobytes() for k in range(4))

bysys = defaultdict(list)
for k, (p, base, side) in enumerate(info): bysys[layer(p, base)].append(k)
systems = []; geo = bytearray(); lat = {}; total_t = 0
HIDE = re.compile(r"^dura mater|spongy bone|broad ligament")
for sid in ["9", "4", "1", "3", "5", "7", "8", "6", "10", "11"]:
    ks = bysys.get(sid, [])
    if not ks: continue
    rows = []; POS = []; MATS = []; IDX = []; vcount = 0; tcount = 0
    for k in ks:
        p, base, side = info[k]
        V, T = part_geo(p)
        if not len(T): continue
        used = np.unique(T); V = V[used]; T = np.searchsorted(used, T)
        V, T = reorder(V, T)
        q = np.clip(np.round((V - BMIN) / SCALE), 0, 65535).astype(np.int64)
        name = base + (f".{side}" if side else "")
        c = ((q.min(0) + q.max(0)) / 2).astype(int).tolist()
        r = int(np.linalg.norm((q.max(0) - q.min(0)) * SCALE) * 500)
        hid = 1 if HIDE.search(base.lower()) else 0
        rows.append([name, part_group.get(k, -1), vcount, len(q), tcount, len(T)] + c + [max(r, 4), "M", hid])
        POS.append(q); IDX.append(T); MATS.append(np.full(len(q), material(base, p["system"]), np.uint8))
        vcount += len(q); tcount += len(T)
        la = latin(p["id"], re.sub(r" \d+$", "", base))
        if la: lat[re.sub(r" \d+$", "", base)] = la; lat[base] = la
    zs = []
    for cc in range(3):
        allz = []
        for q in POS:
            col = q[:, cc]; d = np.diff(np.concatenate([[0], col])) & 0xFFFF
            sd = np.where(d >= 32768, d - 65536, d); allz.append(((sd << 1) ^ (sd >> 15)) & 0xFFFF)
        zs.append(planes16(np.concatenate(allz)))
    codes = [hw_codes(T) for T in IDX]
    a = np.concatenate(codes); assert a.min() >= 0
    ib, i32 = (planes16(a), 0) if a.max() < 65536 else (planes32(a), 1)
    raw = b"".join(zs) + np.concatenate(MATS).tobytes() + ib
    comp = zlib.compress(raw, 9)
    sd = {"id": sid, "name": SYSNAME[sid], "nv": vcount, "nt": tcount, "off": [len(geo), len(comp), len(raw)], "objs": rows}
    if i32: sd["i32"] = 1
    systems.append(sd); geo += comp; total_t += tcount
    print(sid, SYSNAME[sid], len(rows), "obj", tcount, "segitiga", vcount, "verteks", len(comp), "B", flush=True)

for g, _ in groups:
    b = re.sub(r" \((kiri|kanan)\)$", "", g)
    la = TA.get(b.lower(), "")
    if la: lat[g] = la
assert len(PAL) <= 255, len(PAL)
dz = zlib.compress(b"{}", 9)
head = {"v": 2, "profile": "female", "bmin": BMIN.tolist(), "scale": SCALE.tolist(), "palette": PAL, "systems": systems, "groups": groups, "latin": lat,
        "defs": [len(geo), len(dz)],
        "source": {"name": "HRA 3D Reference Organ Library — united female v1.5 (HuBMAP/NIH; Visible Human Female, NLM)", "license": "CC BY 4.0", "via": "ashemag/human-atlas@d72b4f6"}}
hz = zlib.compress(json.dumps(head, ensure_ascii=False, separators=(",", ":")).encode(), 9)
out = b"ZA3D" + struct.pack("<I", len(hz)) + hz + bytes(geo) + dz
open(DEST, "wb").write(out)
print("bagian", len(parts), "grup", len(groups), "latin", len(lat), "palet", len(PAL), "segitiga", total_t, "header", len(hz), "TOTAL", len(out))
