from buat_tubuh import *
O = {"hd": objs("hd"), "fm": objs("fm")}; T = {}
def potong(L, f):
    """Salin objek dengan hanya segitiga yang seluruh titiknya memenuhi f(P)."""
    R = []
    for k, o in enumerate(L):
        P = np.fromfile(f"{D}/{o['src']}/{o['sys']}.pos", np.float32).reshape(-1, 3) if (o["src"], o["sys"]) not in CP else CP[(o["src"], o["sys"])]; CP[(o["src"], o["sys"])] = P
        I = np.fromfile(f"{D}/{o['src']}/{o['sys']}.idx", np.uint32, 3 * o["tn"], offset=12 * o["t0"]).reshape(-1, 3); ok = f(P)[I].all(1); 
        if ok.sum() == 0: continue
        nm = f"/tmp/pt_{o['sys']}_{o['i']}"; I[ok].tofile(nm + ".idx"); R.append({**o, "pf": f"{D}/{o['src']}/{o['sys']}.pos", "xf": nm + ".idx", "t0": 0, "tn": int(ok.sum())})
    return R
CP = {}
def simpan(nama, L, arah, pusat, lebar, tinggi, px, warna, q=70, ss=3, ao=.9, tepi=.36, zona=None, sm=None):
    import lib2d; r = render(L, arah, pusat, lebar, tinggi, px * ss, warna, sm); im, m = bayang(r, ao=ao, tepi=tepi); g = kecil(im, m, ss); ok, e = cv2.imencode(".webp", g[..., [2, 1, 0, 3]], [cv2.IMWRITE_WEBP_QUALITY, q]); cv2.imwrite(f"cek/{nama}.png", g[..., [2, 1, 0, 3]]); d = {"w": 400, "h": round(g.shape[0] * 400 / g.shape[1]), "u": "data:image/webp;base64," + base64.b64encode(e.tobytes()).decode()}
    if zona:
        N = np.array([zona(o) or "" for o in L] + [""]); Z = {}; k = ss * px / 400
        for z in sorted({x for x in N if x}):
            q2 = m & (N[r["i"]] == z)
            if q2.sum() < 30 * ss * ss: continue
            p = jalur(cv2.dilate(q2.astype(np.uint8), np.ones((3, 3))), 1.2 * k, k)
            if p: Z[z] = p
        d["z"] = Z
    T[nama] = d; print(nama, g.shape[1], g.shape[0], len(e) // 1024, "KB", len(d.get("z", {})))
ORG = {"paru": (r"lobe of (right|left) lung", (232, 160, 160)), "jantung": (r"^(Left|Right) (atrium|ventricle)$|^Pulmonary trunk", (200, 60, 60)), "aorta": (r"aorta$|^Arch of aorta|^Ascending aorta|^Abdominal aorta|^Thoracic aorta", (214, 48, 48)), "hati": (r"liver|^Liver$", (150, 74, 52)), "empedu": (r"^Gallbladder", (86, 150, 84)), "lambung": (r"^Stomach", (232, 168, 128)), "duodenum": (r"^Duodenum", (226, 180, 120)), "pankreas": (r"^Pancreas", (240, 208, 130)), "limpa": (r"^Spleen", (128, 56, 92)), "usushalus": (r"^Jejunum", (240, 190, 165)), "usus besar": (r"(colon|Vermiform)", (222, 150, 128)), "kandungkemih": (r"^Urinary bladder", (244, 214, 120)), "tiroid": (r"^Thyroid", (196, 86, 86)), "trakea": (r"^(Trachea|.*main bronchus)", (206, 222, 230)), "esofagus": (r"^Oesophagus", (214, 150, 140)), "rahim": (r"^(Uterus|Body of uterus|Fundus of uterus|Cervix)", (226, 120, 140)), "ovarium": (r"^Ovary", (246, 200, 170)), "limfe": (r"^Appendix|^Vermiform", (222, 120, 110))}
def org(o):
    if o["sys"] not in ("5", "6", "8", "10"): return None
    for k, (rx, _) in ORG.items():
        if re.search(rx, o["base"]): return k.replace(" ", "")
wo = lambda o: ORG[{"usushalus": "usushalus", "ususbesar": "usus besar"}.get(org(o), org(o))][1]
if __name__ == "__main__":
    for j, src, cy, tg, lb in (("l", "hd", .869, 1.775, .70), ("p", "fm", .848, 1.735, .93)):
        G = [o for o in O[src] if org(o) and not o["curve"]]; px = 360 if j == "l" else 470; simpan(f"{j}-organ-depan", G, "depan", (0, cy, 0), lb, tg, px, wo, 66, zona=org); simpan(f"{j}-organ-belakang", G, "belakang", (0, cy, 0), lb, tg, px, wo, 60, zona=org)
        Rk = [o for o in O[src] if o["sys"] == "1" and "cells" not in o["base"] and "Sinus" not in o["base"]]; wr = lambda o: (236, 222, 194) if "artilage" not in o["base"] else (204, 220, 228); simpan(f"{j}-rangka-depan", Rk, "depan", (0, cy, 0), lb, tg, px, wr, 58); simpan(f"{j}-rangka-belakang", Rk, "belakang", (0, cy, 0), lb, tg, px, wr, 58)
    # torso untuk auskultasi & sadapan EKG
    K9 = [o for o in siap("hd") if o["sys"] == "9" and not re.search(r"(hand|Palm|wrist|forearm)", o["base"])]; b = (0, 1.235, 0, ); TR = [o for o in O["hd"] if o["sys"] == "1" and re.search(r"(rib$|sternum|Xiphoid|Costal|^Vertebra (T|L1|L2|C7)|Clavicle|Scapula)", o["base"])]; PJ = [o for o in O["hd"] if org(o) in ("paru", "jantung", "aorta", "trakea")]
    for a in ("depan", "belakang"):
        simpan(f"torso-{a}", K9, a, b, .46, .52, 440, warna, 74); simpan(f"torso-rusuk-{a}", TR, a, b, .46, .52, 440, lambda o: (240, 228, 204) if "artilage" not in o["base"] else (206, 222, 230), 60); simpan(f"torso-organ-{a}", PJ, a, b, .46, .52, 440, wo, 64, zona=lambda o: ("jantung" if org(o) in ("jantung", "aorta") else "trakea" if org(o) == "trakea" else ("paru" + ("ka" if "right" in o["base"] else "ki") + "." + ("atas" if "Superior" in o["base"] else "tengah" if "Middle" in o["base"] else "bawah"))))
    # dasar otak & saraf kranial
    NK = {"n1": r"^Olfactory (bulb|tract|nerve)", "n2": r"^Optic (nerve|chiasm|tract)", "n3": r"^Oculomotor nerve", "n4": r"^Trochlear nerve", "n5": r"(Trigeminal|trigeminal nerve|^Ophthalmic nerve|^Maxillary nerve|^Mandibular nerve)", "n6": r"^Abducens nerve", "n7": r"^Facial nerve|^Intermediate nerve", "n8": r"^(Vestibulocochlear|Vestibular|Cochlear) nerve", "n9": r"^Glossopharyngeal nerve", "n10": r"^Vagus nerve", "n11": r"^Accessory nerve|Spinal root of accessory", "n12": r"^Hypoglossal nerve"}
    WN = {"n1": (250, 204, 21), "n2": (253, 224, 71), "n3": (74, 222, 128), "n4": (45, 212, 191), "n5": (56, 189, 248), "n6": (129, 140, 248), "n7": (232, 121, 249), "n8": (251, 146, 60), "n9": (248, 113, 113), "n10": (244, 63, 94), "n11": (163, 230, 53), "n12": (192, 132, 252)}
    kn = lambda o: next((k for k, rx in NK.items() if re.search(rx, o["base"])), None) if o["sys"] == "7" and "nucleus" not in o["base"].lower() else None
    N = potong([o for o in O["hd"] if kn(o)], lambda P: (P[:, 1] > 1.530) & (abs(P[:, 0]) < .056) & (P[:, 2] < .062)); OT = [o for o in O["hd"] if o["sys"] == "7" and not o["curve"] and re.search(r"(gyrus|gyri|uncus|Uncus|Cuneus|Occipital pole|Temporal pole|Frontal pole|sulc|Sulc|Lat_Fis|lobule|Flocculus|Culmen|Declive|Folium|Tuber|Pyramis|Uvula of|Nodule|Tonsil|Pons|Midbrain|Medulla oblongata|Olive|Pyramid of|Mamillary|peduncle|Hypothalamus|Cerebell)", o["base"]) and "nucle" not in o["base"].lower()]; OT = potong(OT, lambda P: P[:, 1] > 1.525)
    w2 = lambda o: WN[kn(o)] if kn(o) else (226, 196, 168) if re.search(r"(Pons|Midbrain|Medulla|Olive|Pyramid of|peduncle|Mamill)", o["base"]) else (214, 170, 158) if re.search(r"(semilunar|quadrang|Biventral|Gracile lob|Central lob|Simple|Culmen|Declive|Folium|Tuber|Pyramis|Uvula|Nodule|Tonsil|Flocc|Cerebell)", o["base"]) else (228, 188, 184)
    simpan("dasar-otak", OT + N, pandang((0, 1, .0), (0, 0, 1)), (0, 1.6, -.012), .152, .186, 460, w2, 74, zona=kn)
    json.dump(T, open("lapis.json", "w")); print(sum(len(json.dumps(x)) for x in T.values()) // 1024, "KB")
