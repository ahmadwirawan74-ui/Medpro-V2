from vol import *
K = (-.215, .735, -.140, .215, 1.505, .150); d = .0025
ATURAN = [
 (2, F([o for o in O if o["sys"] == "4" and not re.search(r"fascia|Fascia|aponeur|retinac|septum|sheath|bursa|Bursa|tendon|ligament", o["base"])])),
 (61, F(BY("4", r"^Psoas"))), (62, F(BY("4", r"^(Iliocostalis|Longissimus|Spinalis|Multifid|Semispinalis|Rotatores|Erector|Quadratus lumborum)"))), (63, F(BY("4", r"^Rectus abdominis"))), (64, F(BY("4", r"^Gluteus"))), (65, F(BY("4", r"^Pectoralis"))), (66, F(BY("4", r"^(Trapezius|Descending part of trap|Transverse part of trap|Ascending part of trap)"))), (67, F(BY("4", r"^Latissimus"))), (68, F(BY("4", r"^Iliacus"))), (69, F(BY("4", r"oblique|^Transversus abdominis"))), (70, F(BY("4", r"^Diaphragm|diaphragm$"))),
 (4, F(BY("1", r"[Cc]artilage"))), (50, F(BY("1", r"^(Vertebra C|Atlas|Axis)"))), (51, F(BY("1", r"^Vertebra T"))), (52, F(BY("1", r"^Vertebra L"))), (53, F(BY("1", r"^(Sacrum|Coccyx)"))), (54, F(BY("1", r"rib$"))), (55, F(BY("1", r"sternum|Xiphoid"))), (56, F(BY("1", r"^Clavicle"))), (57, F(BY("1", r"^Scapula"))), (58, F(BY("1", r"^Humerus"))), (59, F(BY("1", r"^Hip bone"))), (60, F(BY("1", r"^Femur"))),
 (5, F([o for o in BY("8", r"lobe of right lung")])), (6, F(BY("8", r"lobe of left lung"))),
 (16, F(BY("8", r"liver|Liver"))), (20, F(BY("8", r"^Stomach"))), (21, F(BY("8", r"^Mucosa of stomach"))), (22, F(BY("8", r"^Duodenum"))), (31, F(BY("8", r"^Jejunum|^Ileum"))), (32, F(BY("8", r"^(Ascending colon|Caecum|Vermiform)"))), (33, F(BY("8", r"^Transverse colon"))), (34, F(BY("8", r"^Descending colon"))), (35, F(BY("8", r"^Sigmoid"))), (36, F(BY("8", r"^Rectum|^Anal canal"))), (23, F(BY("8", r"^Pancreas"))), (24, F([o for o in O if re.search(r"^Spleen", o["base"])])), (17, F(BY("8", r"^Gallbladder"))), (30, F(BY("8", r"^Suprarenal"))), (37, F(BY("8", r"^Urinary bladder"))), (38, F(BY("8", r"^Prostate"))), (39, F(BY("8", r"^Seminal"))), (40, F(BY("8", r"^Oesophagus"))), (41, F(BY("8", r"^Thyroid"))), (7, F(BY("8", r"^(Trachea|Left main bronchus|Right main bronchus|.*lobar bronchus|Intermediate bronchus)"))),
 (8, F(BY("5", r"^(Left|Right) (atrium|ventricle)$"))), (14, F(BY("5", r"^Pulmonary trunk|pulmonary artery$|lobar artery"))), (15, F(BY("5", r"pulmonary vein"))),
 (11, F(BY("5", r"[Aa]orta|^Common iliac artery|^External iliac artery|^Brachiocephalic trunk|^Common carotid|^Subclavian artery|^Coeliac trunk|^Superior mesenteric artery|^Renal artery|^Splenic artery|^Femoral artery"))), (12, F(BY("5", r"^Inferior vena cava|^Common iliac vein|^External iliac vein|^Renal vein|^Hepatic veins?|^Femoral vein"))), (13, F(BY("5", r"^Superior vena cava|^Brachiocephalic vein|^Internal jugular|^Subclavian vein|^Azygos"))), (18, F(BY("5", r"[Pp]ortal vein|^Splenic vein|^Superior mesenteric vein"))),
]
if __name__ == "__main__":
    V, H = voks(K, d, ATURAN); print(V.shape, V.size); print({k: H.get(k) for k in sorted(H)}); np.save("badan0.npy", V)
    for lab, S in ATURAN:
        if not S: print("kosong", lab)
    print([o["base"] for o in BY("8", r"kidney|Kidney|[Rr]enal")]); print(sorted({o["base"] for o in O if re.search(r"hepatic|Hepatic|caecum|Caecum|[Rr]ectum|Ileum|Spleen", o["base"])})[:40])
