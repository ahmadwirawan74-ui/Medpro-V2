"""Peta tubuh 2D dari model 3D MedPro sendiri (Z-Anatomy/BodyParts3D, CC BY-SA 4.0): gambar + zona interaktif yang mengikuti batas regio anatomi."""
import sys, json, base64
from lib2d import *
from collections import defaultdict
ZONA = {
 "dahi": ["Frontal region","Eyebrow","Hairs of eyebrow"], "pelipis": ["Temporal region"], "ubun": ["Parietal region"], "oksiput": ["Occipital region"], "mata": ["Orbital region","Eyelashes"], "hidung": ["Nasal region","Nasolabial sulcus"],
 "mulut": ["Oral region","Philtrum","Tubercle of upper lip","Labial commissure","Angle of mouth"], "dagu": ["Mental region","Mentolabial sulcus"], "pipi": ["Buccal region","Zygomatic region","Infra-orbital region"], "rahang": ["Parotideomasseteric region"],
 "telinga": ["Antihelix","Antitragus","Apex of auricle","Auricular region","Auricular tubercle","Cavity of concha","Concha of auricle","Crura of antihelix","Cymba conchae","Eminentia conchae","Eminentia fossae triangularis","Eminentia scaphae","Fossa antihelica","Helix","Intertragic incisure","Lobule of auricle","Scapha","Tragus","Triangular fossa","Anterior notch of auricle","Posterior auricular groove"], "mastoid": ["Mastoid region"],
 "leherdepan": ["Submandibular triangle","Submental triangle","Carotid triangle","Muscular triangle"], "lehersamping": ["Sternocleidomastoid region","Lateral region of neck","Greater supraclavicular fossa","Lesser supraclavicular fossa"], "tengkuk": ["Posterior region of neck"],
 "sternum": ["Presternal region"], "dadaatas": ["Infraclavicular fossa","Deltopectoral triangle","Pectoral region"], "dada": ["Mammary region"], "dadabawah": ["Inframammary region"], "dadasamping": ["Lateral region of thorax","Axillary region"],
 "skapula": ["Scapular region"], "interskapula": ["Interscapular region"], "infraskapula": ["Infrascapular region","Triangle of auscultation"], "vertebra": ["Vertebral region"], "pinggang": ["Lumbar region"], "sakrum": ["Sacral region"],
 "hipokondrium": ["Hypochondriac region"], "epigastrium": ["Epigastric region"], "umbilikus": ["Umbilical region","Umbilicus"], "lumbal": ["Lateral region of abdomen"], "suprapubik": ["Hypogastric region","Pubic hairs"], "iliaka": ["Inguinal region"],
 "genital": ["Urogenital region"], "anus": ["Anal region"], "bokong": ["Gluteal region","Gluteal fold"], "panggul": ["Hip region"],
 "bahu": ["Deltoid region"], "lenganatas": ["Anterior region of arm","Lateral bicipital groove","Medial bicipital groove"], "lenganatasblk": ["Posterior region of arm"], "siku": ["Anterior region of elbow","Cubital fossa"], "sikublk": ["Posterior region of elbow"], "lenganbawah": ["Anterior region of forearm","Medial border of forearm","Lateral border of forearm"], "lenganbawahblk": ["Posterior region of forearm"], "pergelangan": ["Anterior region of wrist","Posterior region of wrist","Radial foveola"], "telapak": ["Palm"], "punggungtangan": ["Dorsum of hand"], "jari": ["Palmar surfaces of digits of hand","Dorsal surfaces of digits of hand","Nail plate","Perionyx"],
 "paha": ["Anterior region of thigh","Femoral triangle"], "pahablk": ["Posterior region of thigh"], "lutut": ["Anterior region of knee"], "lipatlutut": ["Posterior region of knee","Popliteal fossa"], "kering": ["Anterior region of leg"], "betis": ["Posterior region of leg"], "pergkaki": ["Anterior region of ankle","Lateral malleolus","Medial malleolus","Lateral retromalleolar region","Medial retromalleolar region"], "punggungkaki": ["Dorsum of foot","Lateral border of foot","Medial border of foot"], "telapakkaki": ["Sole","Lateral part of longitudinal arch of foot","Medial part of longitudinal arch of foot","Distal transverse arch of foot","Proximal transverse arch of foot","Hallucial eminence","Metatarsal region"], "tumit": ["Heel region"], "jarikaki": ["Dorsal surfaces of digits of foot","Plantar surfaces of digits of foot","Nail plate (foot)","Perionyx (foot)"],
}
BZ = {b: z for z, L in ZONA.items() for b in L}; LENGAN = {"bahu","lenganatas","lenganatasblk","siku","sikublk","lenganbawah","lenganbawahblk","pergelangan","telapak","punggungtangan","jari"}
KULIT = (236, 200, 176)
def zonaDari(o): return BZ.get(o["base"])
def siap(src): return [o for o in objs(src) if (o["sys"] == "9" and o["base"] not in ("Hairs of head", "Pubic hairs")) or (o["sys"] == "7" and o["base"] in ("Sclera", "Iris", "Pupil", "Cornea") and o["base"] != "Cornea")]
def warna(o): return {"Sclera": (250, 249, 246), "Iris": (96, 66, 44), "Hairs of eyebrow": (92, 70, 58), "Eyelashes": (92, 70, 58), "Nail plate": (246, 220, 205), "Nail plate (foot)": (246, 220, 205)}.get(o["base"], (225, 170, 155) if o["base"] in ("Tubercle of upper lip",) else KULIT)
def jalur(mask, eps, k):
    C, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); D = []
    for c in sorted(C, key=cv2.contourArea, reverse=True)[:4]:
        if cv2.contourArea(c) < 26: continue
        q = cv2.approxPolyDP(c, eps, True)[:, 0, :] / k
        if len(q) > 2: D.append("M" + " ".join(f"{x:.0f} {y:.0f}" for x, y in q) + "z")
    return "".join(D)
def buat(nama, src, arah, pusat, lebar, tinggi, px, baju=False, kecuali=(), hanya=None, ss=3):
    L = [o for o in siap(src) if (hanya is None or hanya(o))]; sm = lambda o: 1 if o["sys"] == "7" else 0; r = render(L, arah, pusat, lebar, tinggi, px * ss, warna, sm); im, m = bayang(r, ao=.95, tepi=.42)
    if baju: L2 = [o for o in L if o["base"] != "Urogenital region"]; r2 = render(L2, arah, pusat, lebar, tinggi, px * ss, warna, sm); im, m2 = bayang(r2, ao=.95, tepi=.42); m = m & cv2.morphologyEx(m2.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))).astype(bool); r2["i0"] = r["i"]
    S = r["S"]; H, W = r["i"].shape
    Z = np.array([zonaDari(o) or "" for o in L] + [""]); Sd = np.array([o["side"] or "" for o in L] + [""]); names = sorted({z for z in Z if z}); zi = {z: i + 1 for i, z in enumerate(names)}
    lab = np.zeros((H, W), np.int32); idz = np.array([zi.get(z, 0) for z in Z]); sdi = np.array([{"": 0, "l": 1, "r": 2}[s] for s in Sd]); lab = np.where(m, idz[r["i"]] * 4 + np.where(idz[r["i"]] > 0, sdi[r["i"]], 0), 0)
    yy = (H * .5 - (np.arange(H) + .5)) / S + pusat[1]; armz = np.isin(lab // 4, [zi[z] for z in LENGAN if z in zi]) & m
    if baju and src == "fm": armz = cv2.medianBlur(cv2.morphologyEx(armz.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))), 15).astype(bool) & m
    if baju:
        X = (np.arange(W) + .5 - W * .5) / S; Y = yy[:, None] + 0 * X[None]; ax = abs(X)[None] + 0 * Y; P, D = (.985, .700) if src == "hd" else (.965, .690); side = arah in ("kanan", "kiri")
        kain = m & ~armz & (Y < P - (0 if side else .012 * np.cos(ax * 9))) & (Y > D + (0 if side else .05 * ax))
        if src == "fm": kain |= m & ~armz & (Y < 1.262) & (Y > 1.105) & ((ax < .172) | side) | (m & ~armz & (Y >= 1.262) & (Y < 1.40) & (abs(ax - .088) < .012) & (not side))
        n0 = r2["n"]; blur = lambda a, s: cv2.GaussianBlur(np.where(kain, a, 0).astype(np.float32), (0, 0), s) / np.maximum(cv2.GaussianBlur(kain.astype(np.float32), (0, 0), s), 1e-3)
        g = im.astype(np.float32).mean(2) / 205; s = blur(g, .022 * S); nz = np.clip(blur(n0[..., 2] / (np.linalg.norm(n0, axis=2) + 1e-6), .012 * S), .2, 1); c = np.array((92, 122, 176), np.float32); t = (s * .55 + .5) * (.62 + .38 * nz)
        tepi = cv2.morphologyEx(kain.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3))) > 0; e = cv2.erode(kain.astype(np.uint8), np.ones((int(.012 * S) | 1,) * 2)) == 0; t = t * np.where(e & kain & ~tepi, .93, 1); im = np.where(kain[..., None], np.clip(c * t[..., None], 0, 255), im).astype(np.uint8)
    # tiap piksel tubuh punya zona terdekat; zona dipilah sisi
    miss = m & (lab == 0); _, li = cv2.distanceTransformWithLabels((lab == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); v = np.zeros(li.max() + 1, np.int32); v[li[lab > 0]] = lab[lab > 0]; lab = np.where(miss, v[li], lab); g = kecil(im, m, ss); hh, ww = g.shape[:2]; k = ss * px / 400  # viewBox lebar 400
    out = {}
    for z in names:
        for si, sn in ((0, ""), (1, "l"), (2, "r")):
            q = lab == zi[z] * 4 + si
            if q.sum() < 40 * ss * ss * (px / 400) ** 2: continue
            q = cv2.morphologyEx(q.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * ss + 1,) * 2)); d = jalur(q, 1.5 * k / 1.0, k)
            if d: out[z + ("." + sn if sn else "")] = d
    siluet = jalur(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))), 1.0 * k, k); ok, w = cv2.imencode(".webp", g[..., [2, 1, 0, 3]], [cv2.IMWRITE_WEBP_QUALITY, 74]); cv2.imwrite(f"cek/{nama}.png", g[..., [2, 1, 0, 3]])
    print(nama, ww, hh, "webp", len(w) // 1024, "KB zona", len(out), "teks", sum(len(x) for x in out.values()) // 1024, "KB"); return {"w": 400, "h": round(hh * 400 / ww), "u": "data:image/webp;base64," + base64.b64encode(w.tobytes()).decode(), "s": siluet, "z": out}
def nrm(v): v = np.array(v, float); return tuple(v / np.linalg.norm(v))
def pandang(F, U): F = np.array(nrm(F)); U = np.array(U, float); U = U - F * (U @ F); U = np.array(nrm(U)); return (tuple(np.cross(F, U)), tuple(U), tuple(F))
if __name__ == "__main__":
    os.makedirs("cek", exist_ok=True); T = {}
    for j, src, cy, tg in (("l", "hd", .869, 1.775), ("p", "fm", .848, 1.735)):
        lb = .70 if j == "l" else .93
        T[f"{j}-depan"] = buat(f"{j}-depan", src, "depan", (0, cy, 0), lb, tg, 440 if j == "l" else 560, True); T[f"{j}-belakang"] = buat(f"{j}-belakang", src, "belakang", (0, cy, 0), lb, tg, 440 if j == "l" else 560, True); T[f"{j}-samping"] = buat(f"{j}-samping", src, "kanan", (0, cy, 0), .37, tg, 232, True)
    kep = lambda o: o["c"][1] > 1.40; T["kepala-depan"] = buat("kepala-depan", "hd", "depan", (0, 1.615, 0), .25, .29, 380, hanya=kep); T["kepala-samping"] = buat("kepala-samping", "hd", "kanan", (0, 1.615, .005), .27, .29, 400, hanya=kep); T["kepala-belakang"] = buat("kepala-belakang", "hd", "belakang", (0, 1.615, 0), .25, .29, 340, hanya=kep)
    R = [o for o in siap("hd") if o["side"] == "r"]; tj = [o for o in R if o["base"] == "Palm"][0]["c"]; tg2 = lambda o: o["side"] == "r" and zonaDari(o) in ("telapak", "punggungtangan", "jari", "pergelangan", "lenganbawah", "lenganbawahblk")
    T["tangan-telapak"] = buat("tangan-telapak", "hd", pandang((0, 0, -1), (.42, -.9, 0)), (tj[0] - .012, tj[1] - .02, 0), .17, .235, 320, hanya=tg2); T["tangan-punggung"] = buat("tangan-punggung", "hd", pandang((0, 0, 1), (.42, -.9, 0)), (tj[0] - .012, tj[1] - .02, 0), .17, .235, 320, hanya=tg2)
    kk = lambda o: o["side"] == "r" and zonaDari(o) in ("punggungkaki", "telapakkaki", "jarikaki", "tumit", "pergkaki", "kering", "betis"); fc = [o for o in R if o["base"] == "Dorsum of foot"][0]["c"]
    T["kaki-punggung"] = buat("kaki-punggung", "hd", pandang((0, -.86, -.5), (0, 0, 1)), (fc[0], .05, fc[2] + .022), .15, .29, 280, hanya=kk); T["kaki-telapak"] = buat("kaki-telapak", "hd", pandang((0, 1, 0), (0, 0, 1)), (fc[0] + .004, .04, fc[2] + .008), .15, .29, 280, hanya=lambda o: o["side"] == "r" and zonaDari(o) in ("punggungkaki", "telapakkaki", "jarikaki", "tumit"))
    json.dump(T, open("tubuh.json", "w")); print(sum(len(json.dumps(x)) for x in T.values()) // 1024, "KB total")
