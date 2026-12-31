"""Susun lembar pengetahuan per struktur dan PERIKSA SILANG isinya.
Masukan : model HD, folder data (aid.json = catatan MedPro, tempel.json), TA2.csv (Terminologia Anatomica 2, lewat Z-Anatomy), uberon.obo (CC BY 3.0).
Keluaran: ilmu.json (ikut di dalam paket model) dan laporan-periksa.md.
Yang ditulis hanya hasil pencocokan. Tidak ada fakta medis baru yang dibuat di sini."""
import sys, os, re, json, csv, collections, numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "anat3d-pipeline", "female2")); from za3d import load, decode_sys
MODEL, DATA, TA2, OBO, OUT, LAP = sys.argv[1:7]
D = json.load(open(DATA + "/aid.json")); O = D["O"]; TP = json.load(open(DATA + "/m/tempel.json"))
b, H, g0 = load(MODEL); G = H["groups"]; dasar = lambda n: re.sub(r"\.[lr]$", "", n)
import zlib; do, dl = H["defs"]; DEF = json.loads(zlib.decompress(b[g0 + do:g0 + do + dl]))
# ------------------------------------------------------------------ istilah baku
nm = lambda s: re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", s.lower().replace("fibular", "peroneal").replace("'s", ""))).strip()
def ragam(s):
    k = nm(re.sub(r"[()\[\]*]", "", s)); r = [k]
    for a, c in ((r"\bmuscles?\b", ""), (r"\bbone\b", ""), (r"\bof (hand|foot)\b", ""), (r"\btooth\b", ""), (r"\((left|right)\)", "")):
        x = re.sub(r"\s+", " ", re.sub(a, c, k)).strip()
        if x and x not in r: r.append(x)
    return r + [k + " muscle", k + " bone", re.sub(r"^(left|right) ", "", k)]
T2 = {}; TL = {}; NAMA = {}
for q in csv.reader(open(TA2, encoding="utf-8-sig", errors="replace"), delimiter="\x01"):
    r = q[0].strip('"').split(";") if q else []
    if len(r) < 3 or not r[0].isdigit(): continue
    NAMA[int(r[0])] = (r[1].strip(), r[2].strip()); T2.setdefault(nm(r[1]), int(r[0])); TL.setdefault(nm(r[2]), int(r[0]))
def ta2(en, la=""):
    for k in ragam(en):
        if k in T2: return T2[k]
    return TL.get(nm(la)) if la else None
# ------------------------------------------------------------------ UBERON
U = {}; cur = None
for l in open(OBO, encoding="utf-8"):
    l = l.rstrip("\n")
    if l.startswith("["): cur = None; blok = l; continue
    if l.startswith("id: ") and blok == "[Term]": cur = l[4:]; U[cur] = {"n": "", "s": [], "x": [], "r": []}; continue
    if not cur: continue
    if l.startswith("name: "): U[cur]["n"] = l[6:]
    elif l.startswith("synonym: "): m = re.match(r'synonym: "(.*?)" (\w+)', l); U[cur]["s"].append((m[1], m[2])) if m else None
    elif l.startswith("xref: FMA:"): U[cur]["x"].append(l[6:].split(" ")[0])
    elif l.startswith("relationship: "): m = re.match(r'relationship: (\S+) (\S+)(?: \{(.*?)\})?(?: ! (.*))?$', l); U[cur]["r"].append((m[1], m[2], m[3] or "", m[4] or "")) if m else None
    elif l.startswith("is_obsolete: true"): U.pop(cur, None); cur = None
IX = {}
for pr in ("n", "EXACT", "RELATED"):
    for i, u in U.items():
        for s in ([u["n"]] if pr == "n" else [x for x, t in u["s"] if t == pr]): IX.setdefault(nm(s), i)
def uberon(en):
    for k in ragam(en):
        if k in IX: return IX[k]
# ------------------------------------------------------------------ saraf dan tulang yang disebut di teks
SARAF = [(k, re.compile(p, re.I)) for k, p in [("musculocutaneous", r"mus[ck]ulo[ck]utan"), ("axillary", r"a[xk]s?ill?ar"), ("radial", r"n(?:\.|ervus|erve)?\s*radial|radial nerve|interose?us (?:dorsal|posterior)|posterior interosseous|ramus profundus n\. radial"), ("ulnar", r"ulnar"), ("median", r"median|interose?us anterior|anterior interosseous"), ("femoral", r"(?<!cutaneous )femoral"), ("obturator", r"obturator"), ("tibial", r"tibial"), ("fibular", r"peron|fibular"), ("sciatic", r"ischiadi|skiati|sciatic"), ("gluteal", r"glute"), ("pudendal", r"pudend|re[ck]tal"), ("plantar", r"plantar"), ("long thoracic", r"thora[ck]i[ck]us longus|tora(?:k|ks)(?:alis|ik) longus|long thoracic"), ("thoracodorsal", r"thoracodorsal|torakodorsal"), ("subscapular", r"subs[ck]apular"), ("suprascapular", r"supras[ck]apular"), ("dorsal scapular", r"dorsal(?:is)? s[ck]apula|dorsal scapular"), ("pectoral", r"pe[ck]toral"), ("subclavian", r"sub[ck]lavi|nerve to subclavius"), ("phrenic", r"phreni|freni"), ("accessory", r"a[cks]+esori|accessor|\bXI\b"), ("facial", r"fa[cs]ial|\bVII\b|temporofrontal"), ("trigeminal", r"trigemin|mandibular|mylohyoid|milohioid|masseteri|temporalis profund|pterygoid|pterigoid|\bV3?\b|alveolar"), ("oculomotor", r"o[ck]ulomotor|\bIII\b"), ("trochlear", r"tro[ck]h?lear|\bIV\b"), ("abducens", r"abdu[cs]en|\bVI\b"), ("hypoglossal", r"h[yi]pogl?os|\bXII\b"), ("ansa cervicalis", r"ansa"), ("vagus", r"vag|lar[yi]ng|re[ck]ur|ph?ar[yi]ng|\bX\b"), ("glossopharyngeal", r"glos+o?ph?ar[yi]ng|\bIX\b"), ("intercostal", r"inter[ck]ostal|t(?:h)?ora[ck](?:o)?abdominal|subcostal|sub[ck]ostal"), ("iliohypogastric", r"iliohypogastri|iliohipogastri"), ("ilioinguinal", r"ilioinguinal"), ("genitofemoral", r"genitofemoral"), ("dorsal rami", r"ram(?:us|i) (?:dorsal|posterior)|(?:dorsal|posterior) (?:ram|branch|primary)|dorsal primary|suboccipital|suboksipital|occipital"), ("cervical", r"servi[ck]al|cervi[ck]al|\bC\d"), ("lumbar", r"lumbal|lumbar|\bL\d"), ("sacral", r"sa[ck]ral|\bS\d")]]
def saraf(t): return {k for k, p in SARAF if p.search(t or "")}
TULANG = [(k, re.compile(p, re.I)) for k, p in [("Humerus", r"humer|deltoid|epi[ck]ond|inter?tuber[ck]ul|bi[ck]ipital|olecran|supra[ck]ond|tuberkulum (?:mayus|minus)|tuberculum m|kapitul"), ("Scapula", r"s[ck]apul|a[ck]romion|[ck]ora[ck]oid|glenoid|spina s"), ("Clavicle", r"[ck]lavi[ck]ul"), ("sternum", r"sternum|manubri|xiph|sifoid"), ("rib", r"[ck]osta|iga\b|iga-|rusuk"), ("Vertebra", r"vertebr|prosesus (?:spin|trans)|proc(?:\.|essus) (?:spin|trans)|spinosus|transversus|atlas|a(?:x|ks)is|nu[ck]h|ligamentum nu|\b[CTL]\d|servikal|torakal|lumbal|artikular"), ("Sacrum", r"sa[ck]r"), ("Coccyx", r"[ck]o(?:ks?|cc)[iy](?:x|gis|ks|g)"), ("Hip bone", r"ili[au][ck]|ili(?:um|o)|SIAS|SIAI|SIPS|pubi|is[ck]hi|is[ck]i|asetabul|acetabul|o[sb](?:[ck]| ?turator)|[ck]o[xk]s?a|krista|crista|pecten|simfisis|panggul"), ("Femur", r"femur|femor|tro[ck]h?anter|linea aspera|kond(?:il|yl)|cond|gluteal|adductor|adduktor"), ("Patella", r"patel"), ("Tibia", r"tibia|pes anserin|gerdy|tuberositas tib|malleol|maleol"), ("Fibula", r"fibula"), ("Radius", r"radius|radial|radii|stiloid"), ("Ulna", r"ulna|olecran|olekran|[ck]orono"), ("Calcaneus", r"[ck]al[ck]ane"), ("Talus", r"talus"), ("Navicular", r"navi[ck]ul"), ("uneiform", r"[ck]unei"), ("Cuboid", r"[ck]uboid"), ("etatarsal", r"metatar"), ("etacarpal", r"meta[ck]ar"), ("halanx", r"falang|phalan|jari|dorsal hood|ekspansi|expansio|aponeurosis dorsal|ekspansi"), ("Scaphoid", r"s[ck]a(?:f|ph)oid"), ("Trapezium", r"trapezi(?:um)?\b"), ("Trapezoid", r"trapezoid"), ("Capitate", r"[ck]apitat"), ("Hamate", r"hamat|hamul"), ("Pisiform", r"pisif"), ("Lunate", r"lunat"), ("Triquetr", r"tri[kq]u?etr"), ("Mandible", r"mandib|dagu|genioh|mental"), ("Maxilla", r"ma(?:x|ks)il|alveol|kanina|canin"), ("Zygomatic", r"z[iy]gom|ar[ck]us z"), ("Temporal", r"temporal|mastoid|st[iy]l|arkus zig|insisura"), ("Occipital", r"o(?:cc|ks|k)ipit|nu[ck]h"), ("Frontal", r"frontal|glabel|alis"), ("Parietal", r"parietal|galea|temporal"), ("Sphenoid", r"s(?:ph|f)enoid|pter[iy]goid"), ("Palatine", r"palat"), ("Nasal", r"nas"), ("Lacrimal", r"la[ck]rim"), ("Hyoid", r"h[iy]oid"), ("hyroid cartilage", r"t(?:h)?[iy]roid|tiroid"), ("Cricoid", r"[ck]ri[ck]oid"), ("Arytenoid", r"arit|aryt")]]
def kunciT(n): return "Vertebra" if re.match(r"Atlas|Axis", n) else next((k for k, _ in TULANG if k.lower() in n.lower()), "rib" if re.search("rib|costal", n, re.I) else n)
def tulangT(t): return {k for k, p in TULANG if p.search(t or "")}
# ------------------------------------------------------------------ periksa silang otot
LK = collections.defaultdict(lambda: {"o": collections.Counter(), "e": collections.Counter()})
for l in TP["lekat"]:
    for t in l["t"]: LK[l["n"]][l["k"]][dasar(t)] += 1
IND = [(r"biceps brachii", "Biceps brachii muscle"), (r"biceps femoris", "Biceps femoris muscle"), (r"triceps brachii", "Triceps brachii muscle"), (r"part of deltoid", "Deltoid muscle"), (r"masseter", "Masseter"), (r"lateral pterygoid", "Lateral pterygoid muscle"), (r"adductor pollicis", "Adductor pollicis"), (r"extensor carpi ulnaris", "Extensor carpi ulnaris"), (r"flexor carpi ulnaris", "Flexor carpi ulnaris"), (r"flexor digitorum superficialis", "Flexor digitorum superficialis"), (r"pronator teres", "Pronator teres"), (r"pectoralis major", "Pectoralis major muscle"), (r"psoas major|iliacus", "Iliopsoas muscle"), (r"gastrocnemius|soleus", "Triceps surae muscle"), (r"vastus|rectus femoris", "Quadriceps femoris muscle")]
# Z-Anatomy menukar warna origo dan insersio pada sebagian otot (mis. pectoralis minor, scaleni). Ditukar kembali bila catatan MedPro dan tulangnya jelas terbalik.
TUKAR = []
for n in list(LK):
    L = [x["a"] for m, x in O.items() if x["s"] == "4" and x["a"].get("o") and x["a"].get("i") and (m == n or any(re.search(r, m, re.I) and k == n for r, k in IND))]
    if not L: continue
    to, ti = set().union(*[tulangT(a["o"]) for a in L]), set().union(*[tulangT(a["i"]) for a in L]); po, pe = {kunciT(t) for t in LK[n]["o"]}, {kunciT(t) for t in LK[n]["e"]}
    if len(to & pe - ti) + len(ti & po - to) > len(to & po - ti) + len(ti & pe - to): LK[n]["o"], LK[n]["e"] = LK[n]["e"], LK[n]["o"]; TUKAR.append(n)
for l in TP["lekat"]:
    if l["n"] in TUKAR: l["k"] = "e" if l["k"] == "o" else "o"
I = {}; beda = []; hit = collections.Counter()
for n, x in O.items():
    a = x["a"]; e = {}; t = ta2(n, a.get("la") or x["la"]); u = uberon(n)
    if not u and t: u = uberon(NAMA[t][0])
    if t: e["t"] = t
    if u:
        e["u"] = u.replace("UBERON:", ""); f = U[u]["x"]
        if f: e["f"] = f[0][4:]
    if x["s"] == "4" and a.get("v"):
        ks = [k for r, k in IND if re.search(r, n, re.I)] + [n]; tv = saraf(a["v"]); sumber = {}; uu = [uberon(k) for k in ks]; us = set()
        for q in uu:
            if q:
                for r in U[q]["r"]:
                    if r[0] == "innervated_by": us |= saraf(r[3] + " " + r[2])
        df = " ".join(s for s in re.split(r"(?<=[.;])\s", DEF.get(n, "")) if re.search(r"innervat|nerve suppl|supplied by|nerve", s, re.I)); ws = saraf(df); c = {}
        if us: sumber["U"] = us
        if ws: sumber["W"] = ws
        for s, v in sumber.items():
            if v & tv: c.setdefault("v", "") ; c["v"] += s
            else: beda.append((n, "inervasi", a["v"], s, sorted(v)))
        for bid, ky in (("o", "o"), ("i", "e")):
            gb = collections.Counter()
            for k in ks:
                for tl, j in LK[k][ky].items() if k in LK else []: gb[kunciT(tl)] += j
            if gb and a.get(bid):
                tt = tulangT(a[bid]); ok = [k for k in gb if k in tt]
                if ok: c[bid] = "Z"
                else: beda.append((n, "origo" if bid == "o" else "insersio", a[bid], "Z", sorted(gb)))
            ub = set()
            for q in uu:
                if q:
                    for r in U[q]["r"]:
                        if r[0] == ("has_muscle_origin" if bid == "o" else "has_muscle_insertion"): ub |= tulangT(r[3] + " " + r[2])
            if ub and a.get(bid) and ub & tulangT(a[bid]): c[bid] = c.get(bid, "") + "U"
        if c: e["c"] = c
        for k in "voi": hit[(k, "sumber" if (k == "v" and sumber) or k != "v" else "tanpa")] += k in c; hit[k + " diisi"] += bool(a.get(k)); hit[k + " cocok"] += k in c
    I[n] = e
for t in TP["tanda"]:
    k = ta2(t["n"]); t["la"] = NAMA[k][1] if k else ""
    if k: t["t"] = k
    u = uberon(t["n"])
    if u: t["u"] = u.replace("UBERON:", "")
# ------------------------------------------------------------------ regio
GEO = {}
for s in H["systems"]:
    P, _, _ = decode_sys(b, H, g0, s)
    for o in s["objs"]: GEO[o[0]] = (s["id"], P[o[2]:o[2] + o[3]].astype(float), o)
def ranting(g):
    r = []; k = 0
    while 0 <= g < len(G) and k < 25: r.append(G[g][0]); g = G[g][1]; k += 1
    return " | ".join(r)
yy = lambda n: float(GEO[n][1][:, 1].mean()); T11, L5, C7 = yy("Vertebra T11"), yy("Vertebra L5"), yy("Vertebra C7"); bahu = float(GEO["Humerus.r"][1][:, 1].max())
KARPAL = {"Scaphoid bone", "Lunate bone", "Triquetral bone", "Triquetrum bone", "Pisiform bone", "Trapezium bone", "Trapezoid bone", "Capitate bone", "Hamate bone"}
TBN = [n for n in GEO if GEO[n][0] == "1" and not re.search(r"cartilage of (?:nose|ear)|tooth", n, re.I)]; TBI = np.concatenate([np.full(len(GEO[n][1]), k) for k, n in enumerate(TBN)]); TB = cKDTree(np.concatenate([GEO[n][1] for n in TBN])); paha = float(GEO["Femur.r"][1][:, 1].max())
def tulang2(n, q):
    d = dasar(n); r = ranting(GEO[n][2][1])
    if d in KARPAL or re.search(r"hand|metacarp", d + r, re.I): return ("la", "tg")
    if re.search(r"foot|tars|calcan|talus|cuneiform|cuboid|navicular", d + r, re.I): return ("tb", "kk")
    if d in ("Humerus", "Radius", "Ulna"): return ("la",)
    if d in ("Scapula", "Clavicle"): return ("la",) if abs(q[0]) > .12 else ("td",)
    if d in ("Femur", "Tibia", "Fibula", "Patella"): return ("tb",) if q[1] < paha - .015 or abs(q[0]) > .1 else ("pv",)
    if d in ("Hip bone", "Sacrum", "Coccyx"): return ("tb",) if q[1] < paha - .03 and abs(q[0]) > .06 else ("ab",) if q[1] > L5 + .01 else ("pv",)
    if re.search(r"Vertebra L", d): return ("ab",)
    if re.search(r"rib|costal|sternum|manubrium|xiphoid|Vertebra T", d, re.I): return ("td",) if q[1] > T11 else ("ab",)
    if re.search(r"Atlas|Axis|Vertebra C|hyoid|Cricoid|Arytenoid|Thyroid|Epiglott|Corniculate|Cuneiform cart", d, re.I): return ("lh",)
    return ("kp",)
def regio(n):
    sid, P, o = GEO[n]; r = ranting(o[1]); rr = set(r.split(" | ")); c = P.mean(0); R = set(); d = dasar(n); tangan = c[1] < 0.88 and abs(c[0]) > .2; lengan = abs(c[0]) > .185 and c[1] > .6
    if sid in ("1", "3", "4", "9"):
        A = [(r"hand|carpal bones|metacarpal|digits of hand|carpometa|metacarpoph|interphalangeal joints of hand", ("la", "tg")), (r"foot|tarsal|metatars|digits of foot|talocrural|ankle", ("tb", "kk")), (r"upper limb|pectoral girdle|antebrachial|brachial|cubital|scapulohumeral", ("la",)), (r"lower limb|gluteal|femoral|knee|leg region|pelvic girdle|iliopsoas", ("tb",)), (r"cranium|teeth|auditory|nasal cartil|skull|temporomandib|neurocran|viscerocran", ("kp", "tk")), (r"muscles of head|regions of head|superficial muscles of head|masticatory|extra-ocular", ("kp",)), (r"cervical vert|laryn|neck|hyoid|extracranial", ("lh",)), (r"thoracic skeleton|muscles of thorax|regions of thorax|thoracic joints|synovial joints of thorax|ribs|costal cart", ("td",)), (r"muscles of abdomen|regions of abdomen", ("ab",)), (r"pelvis|perine", ("pv",)), (r"dorsal part|epaxial|muscles of back|regions of back|vertebral column|vertebrae", ("pg",))]
        for i, (p, k) in enumerate(A):
            if re.search(p, f"{d} | {r}" if i < 2 else r, re.I): R.update(k)   # tulang jari dan telapak dikenali dari namanya sendiri
        if re.search(r"Superficial muscles of head|Regions of face|Masticatory", r): R.add("wj")
        if d in ("Hip bone", "Sacrum", "Coccyx") or re.search("pelvic girdle", r, re.I): R.add("pv")
        if d in ("Hyoid bone",): R = {"lh"}
        if d in ("Maxilla", "Zygomatic bone", "Nasal bone", "Mandible", "Lacrimal bone", "Palatine bone", "Vomer", "Inferior nasal concha bone"): R.add("wj")
        if re.search(r"Vertebra L", d): R.add("ab")
        if re.search(r"Vertebra T", d): R.add("td")
        if re.search(r"Atlas|Axis|Vertebra C", d): R.update(("lh", "pg"))
    elif sid == "7" and "Central nervous system" in rr: R = {"sp"} if "Spinal cord" in rr else {"kp", "ok"}
    elif sid == "7" and ("Sense organs" in rr or "Eye" in rr or "Ear" in rr): R = {"kp", "wj"}
    elif sid in ("10", "11"): R = {"td"} if c[1] > T11 else {"pv"}
    if d in KARPAL: R.update(("la", "tg"))
    if sid == "8" and "Digestive system" in rr and d not in ("Oesophagus", "Pharynx") and not re.search(r"Mouth|Pharynx|Salivary", r): R = {"pv"} if re.search("Rectum|Anal", d) else {"ab"}
    if d in ("Axillary artery", "Axillary vein"): R = {"la", "td"}
    if not R:   # pembuluh, saraf, kelenjar getah bening, organ: menurut tulang terdekat tiap titiknya
        Q = P[:: max(1, len(P) // 240)]; h = collections.Counter()
        for q, k in zip(Q, TB.query(Q)[1]): h.update(tulang2(TBN[TBI[k]], q))
        R = {k for k, v in h.items() if v >= .27 * len(Q)} or {h.most_common(1)[0][0]}
        if "kp" in R and sid in ("5", "7") and c[2] > .02 and c[1] < 1.66: R.add("wj")
    return sorted(R)
RG = {}
for n in GEO: RG.setdefault(dasar(n), set()).update(regio(n))
for n, r in RG.items(): I.setdefault(n, {})["r"] = "".join(sorted(r))
# ------------------------------------------------------------------ tetangga: dihitung dari jarak permukaan pada model
N = [n for n in GEO if (n.endswith(".r") or not re.search(r"\.[lr]$", n)) and GEO[n][0] in "145678" and GEO[n][2][11] != 1 and not re.search(r"bursa|sheath|fascia|aponeurosis|region|septum|retinac", n, re.I)]
titik, ibu = [], []
for k, n in enumerate(N): P = GEO[n][1]; s = max(1, len(P) // 900); titik.append(P[::s]); ibu.append(np.full(len(P[::s]), k))
titik, ibu = np.concatenate(titik), np.concatenate(ibu); tr = cKDTree(titik); TG = {}; POHON = {}; ARAH = ("m", "l", "s", "i", "a", "p")   # medial lateral superior inferior anterior posterior
for k, n in enumerate(N):
    P = titik[ibu == k]; L = tr.query_ball_point(P, .0035); h = collections.defaultdict(list)
    for p, js in zip(P, L):
        for j in {ibu[j]: j for j in js}.values():
            if ibu[j] != k: h[ibu[j]].append(p)
    out = []
    for j, v in h.items():
        if len(v) < 4 or dasar(N[j]) == dasar(n): continue
        # arah: dari sumbu setempat struktur ini ke titik sentuhnya, tanpa komponen sepanjang sumbunya; hanya dipakai bila sentuhannya searah
        c = np.array(v)[:: max(1, len(v) // 60)]; R0 = .014 if GEO[n][2][10] == "C" or len(P) < 400 else .03; tp = POHON.setdefault(n, cKDTree(P)); W = []
        for q in c:
            lk = P[tp.query_ball_point(q, R0)]
            if len(lk) < 5: continue
            m0 = lk.mean(0); u, sv, vt = np.linalg.svd(lk - m0, full_matrices=False); w = q - m0
            if sv[0] > 1.6 * sv[1]: w = w - vt[0] * (w @ vt[0])
            L2 = np.linalg.norm(w)
            if L2 > 2e-4: W.append(w / L2)
        a = ""
        if len(W) >= 3:
            w = np.mean(W, 0); rata = np.linalg.norm(w); kiri = 1 if GEO[n][1][:, 0].mean() > .004 else -1
            if rata > .62:
                w = w / rata; i = int(np.argmax(np.abs(w)))
                if abs(w[i]) > .8: a = ("l" if w[0] * kiri > 0 else "m") if i == 0 else ("s" if w[1] > 0 else "i") if i == 1 else ("a" if w[2] > 0 else "p")
                if i == 0 and abs(GEO[n][1][:, 0].mean()) < .008: a = ""
        out.append((len(v) / len(P), N[j], a))
    out.sort(reverse=True); TG[n] = [[dasar(m), a, round(min(1, s) * 100)] for s, m, a in out[:9]]
for n, v in TG.items():
    if v: I.setdefault(dasar(n), {})["n"] = v
for l in TP["lekat"]:   # data sumber mewarnai pangkal kaput oblikum sebagai insersio; origonya memang os kapitatum
    if l["n"] == "Adductor pollicis" and any("Capitate" in t for t in l["t"]): l["k"] = "o"
json.dump({"I": I, "tanda": TP["tanda"], "lekat": TP["lekat"]}, open(OUT, "w"), ensure_ascii=False)
V = O.values(); mus = [n for n, x in O.items() if x["s"] == "4" and x["a"].get("v")]; baris = [f"# Pemeriksaan silang isi anatomi\n", f"Struktur bernama: {len(O)}. Punya nomor Terminologia Anatomica 2: {sum('t' in I[n] for n in O)}. Punya padanan UBERON: {sum('u' in I[n] for n in O)}, FMA: {sum('f' in I[n] for n in O)}.", f"Penanda tulang dan organ: {len(TP['tanda'])}, dengan nama Latin baku {sum(bool(t['la']) for t in TP['tanda'])}.", f"Otot dengan inervasi tertulis: {len(mus)}. Inervasi cocok dengan sumber lain: {hit['v cocok']}; origo cocok: {hit['o cocok']}; insersio cocok: {hit['i cocok']}.", f"Origo dan insersio yang ditukar kembali karena Z-Anatomy mewarnainya terbalik: {len(TUKAR)} otot ({', '.join(sorted(TUKAR))}).", "", "## Yang berbeda, perlu dibaca satu per satu", "", "| Struktur | Bagian | Catatan MedPro | Sumber pembanding | Isi pembanding |", "|---|---|---|---|---|"] + [f"| {n} | {b_} | {t} | {dict(U='UBERON', W='Wikipedia dalam paket', Z='Z-Anatomy (daerah perlekatan)')[s]} | {', '.join(v)} |" for n, b_, t, s, v in beda]
open(LAP, "w").write("\n".join(baris) + "\n"); print("\n".join(baris[1:6])); print("beda", len(beda), "tetangga", len(TG))
if os.environ.get("CEK"):
    for q in os.environ["CEK"].split(","): q in GEO and print(q, "|", ranting(GEO[q][2][1])[:160], "|", regio(q), TG.get(q))
