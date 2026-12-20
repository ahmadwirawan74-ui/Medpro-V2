// Data contoh bersama untuk ketiga alternatif desain — lihat DATA.sumber.
export const DATA = {
 "sumber": "Isi medis diambil apa adanya dari database MedPro 7.3 (src/med-dis.ts, src/med-data.ts). Pasien, pengguna, agenda dan angka belajar FIKTIF.",
 "hitung": {
  "penyakit": 815,
  "obat": 356
 },
 "pengguna": {
  "nama": "dr. Contoh",
  "sapaan": "Selamat sore"
 },
 "tanggal": "Minggu, 20 Desember 2026",
 "sistem": [
  {
   "id": "kardio",
   "t": "Kardiovaskular",
   "ic": "jantung",
   "n": 47
  },
  {
   "id": "respirasi",
   "t": "Respirasi",
   "ic": "paru",
   "n": 61
  },
  {
   "id": "saraf",
   "t": "Neurologi",
   "ic": "otak",
   "n": 84
  },
  {
   "id": "gi",
   "t": "Gastrointestinal",
   "ic": "lambung",
   "n": 91
  },
  {
   "id": "muskulo",
   "t": "Muskuloskeletal",
   "ic": "tulang",
   "n": 52
  },
  {
   "id": "endokrin",
   "t": "Endokrin",
   "ic": "endokrin",
   "n": 37
  },
  {
   "id": "hemato",
   "t": "Hematologi",
   "ic": "darah",
   "n": 37
  },
  {
   "id": "kulit",
   "t": "Dermatologi",
   "ic": "kulit",
   "n": 86
  },
  {
   "id": "ginjal",
   "t": "Urologi & ginjal",
   "ic": "ginjal",
   "n": 37
  },
  {
   "id": "reproduksi",
   "t": "Obstetri & reproduksi",
   "ic": "rahim",
   "n": 93
  },
  {
   "id": "psikiatri",
   "t": "Psikiatri",
   "ic": "psikiatri",
   "n": 53
  },
  {
   "id": "indra",
   "t": "Indera",
   "ic": "mata",
   "n": 123
  },
  {
   "id": "forensik",
   "t": "Forensik",
   "ic": "mikroskop",
   "n": 14
  }
 ],
 "penyakit": [
  {
   "name": "Hipertensi esensial",
   "icd": "I10",
   "sys": "kardio",
   "lvl": "4",
   "def": "Peningkatan tekanan darah persisten (≥ 140/90 mmHg pada pengukuran klinik berulang menurut pedoman Indonesia/ESH; ≥ 130/80 menurut ACC/AHA y"
  },
  {
   "name": "Demam tifoid",
   "icd": "A01.0",
   "sys": "gi",
   "lvl": "4",
   "def": "Infeksi sistemik oleh Salmonella enterica serovar Typhi (atau Paratyphi pada demam paratifoid) yang ditularkan fekal-oral, ditandai demam be"
  },
  {
   "name": "Pneumonia komunitas",
   "icd": "J18",
   "sys": "respirasi",
   "lvl": "4",
   "def": "Infeksi akut parenkim paru (alveoli) yang didapat di luar rumah sakit atau < 48 jam setelah rawat inap, disertai infiltrat baru pada pencitr"
  },
  {
   "name": "Diabetes melitus tipe 2",
   "icd": "E11",
   "sys": "endokrin",
   "lvl": "4",
   "def": "Gangguan metabolik kronik ditandai hiperglikemia akibat resistensi insulin dan defisiensi sekresi insulin relatif yang progresif."
  },
  {
   "name": "Asma bronkial (termasuk serangan akut)",
   "icd": "J45 / J46",
   "sys": "respirasi",
   "lvl": "4",
   "def": "Penyakit heterogen dengan inflamasi kronik saluran napas, ditandai gejala respirasi (mengi, sesak, dada berat, batuk) yang bervariasi dalam "
  },
  {
   "name": "Tuberkulosis paru (tanpa komplikasi)",
   "icd": "A15",
   "sys": "respirasi",
   "lvl": "4",
   "def": "Infeksi kronik paru oleh Mycobacterium tuberculosis yang menular melalui droplet nuclei, ditandai granuloma perkijuan."
  },
  {
   "name": "Gastritis & dispepsia",
   "icd": "K29 / K30",
   "sys": "gi",
   "lvl": "4",
   "def": "Dispepsia: nyeri/rasa tidak nyaman epigastrium, cepat kenyang, atau rasa penuh pascamakan. Gastritis: inflamasi mukosa lambung (diagnosis hi"
  },
  {
   "name": "Infeksi saluran kemih bawah (sistitis) non-komplikata",
   "icd": "N30 / N39.0",
   "sys": "ginjal",
   "lvl": "4",
   "def": "Infeksi bakteri pada kandung kemih pada perempuan tidak hamil tanpa kelainan struktural/fungsional saluran kemih dan tanpa tanda infeksi sis"
  },
  {
   "name": "Stroke iskemik (infark serebral)",
   "icd": "I63",
   "sys": "saraf",
   "lvl": "3B",
   "def": "Defisit neurologis fokal mendadak > 24 jam (atau dengan bukti infark pada pencitraan) akibat oklusi pembuluh darah otak."
  },
  {
   "name": "Anemia defisiensi besi",
   "icd": "D50",
   "sys": "hemato",
   "lvl": "4",
   "def": "Anemia mikrositik hipokromik akibat berkurangnya cadangan besi tubuh sehingga sintesis hemoglobin terganggu."
  },
  {
   "name": "Skabies",
   "icd": "B86",
   "sys": "kulit",
   "lvl": "4",
   "def": "Infestasi kulit oleh tungau Sarcoptes scabiei var. hominis yang menyebabkan gatal hebat terutama malam hari."
  },
  {
   "name": "Otitis media akut (OMA)",
   "icd": "H66.0",
   "sys": "indra",
   "lvl": "4",
   "def": "Peradangan akut telinga tengah dengan onset cepat, ditandai efusi telinga tengah dan tanda inflamasi membran timpani."
  },
  {
   "name": "Dermatitis atopik (sedang, berat & kronik rekalsitran)",
   "icd": "L20",
   "sys": "kulit",
   "lvl": "3A",
   "def": "Penyakit kulit inflamasi kronik residif yang sangat gatal, ditandai kulit kering dan lesi eksim dengan distribusi khas sesuai usia, terkait "
  },
  {
   "name": "Gastroenteritis akut / diare akut (dengan dehidrasi)",
   "icd": "A09",
   "sys": "gi",
   "lvl": "4",
   "def": "Buang air besar lembek/cair ≥ 3 kali dalam 24 jam berlangsung < 14 hari, umumnya akibat infeksi saluran cerna."
  },
  {
   "name": "Migren",
   "icd": "G43",
   "sys": "saraf",
   "lvl": "4",
   "def": "Nyeri kepala primer berulang, unilateral, berdenyut, intensitas sedang–berat, diperberat aktivitas, disertai mual/muntah dan fotofobia-fonof"
  }
 ],
 "hipertensi": {
  "name": "Hipertensi esensial",
  "en": "Essential (primary) hypertension",
  "icd": "I10",
  "sys": "kardio",
  "lvl": "4",
  "def": "Peningkatan tekanan darah persisten (≥ 140/90 mmHg pada pengukuran klinik berulang menurut pedoman Indonesia/ESH; ≥ 130/80 menurut ACC/AHA yang dipakai CMDT) tanpa penyebab sekunder yang dapat diidentifikasi.",
  "epi": [
   "Prevalensi dewasa Indonesia ±30–34% (Riskesdas/SKI), banyak yang belum terdiagnosis atau tidak terkontrol.",
   "Faktor risiko utama penyakit jantung koroner, stroke, gagal jantung, dan penyakit ginjal kronik."
  ],
  "klinis": [
   "Umumnya asimtomatik ('silent killer'); terdeteksi saat skrining.",
   "Dapat disertai nyeri kepala oksipital pagi, pusing, palpitasi; gejala kerusakan organ (sesak, nyeri dada, defisit neurologis)."
  ],
  "dx": [
   "TD klinik ≥ 140/90 mmHg pada ≥ 2 kunjungan, atau konfirmasi dengan pengukuran di rumah (≥ 135/85) atau ABPM.",
   "Nilai risiko kardiovaskular total & kerusakan organ target (HMOD)."
  ],
  "lab": [
   "Urinalisis (proteinuria), kreatinin/eGFR, kalium, natrium, gula darah puasa/HbA1c, profil lipid, asam urat, EKG (LVH).",
   "Albumin-kreatinin urin bila DM; funduskopi."
  ],
  "ddx": [
   "White-coat hypertension",
   "Hipertensi sekunder (renal, endokrin, OSA, obat)",
   "Nyeri/ansietas",
   "Pengukuran salah (manset kecil)"
  ],
  "farm": [
   "Mulai obat bila derajat 1 dengan risiko tinggi/HMOD/DM/CKD, atau derajat 1 risiko rendah setelah 3–6 bulan modifikasi gaya hidup gagal, atau langsung pada derajat 2.",
   "Lini pertama: ACEI/ARB, CCB dihidropiridin, diuretik tiazid. Sebagian besar pasien perlu kombinasi dua obat (sebaiknya pil tunggal) — mis. ARB + amlodipin.",
   "Langkah 3: ACEI/ARB + CCB + tiazid; resisten: tambah spironolakton.",
   "Beta-blocker bila ada indikasi khusus (pasca-IMA, gagal jantung, AF, angina).",
   "Target umum < 130/80 mmHg bila ditoleransi (lansia ≥ 65 tahun: sistolik 130–139)."
  ],
  "non": [
   "Batasi garam < 5 g/hari (±1 sendok teh), diet DASH kaya sayur & buah.",
   "Turunkan BB (target IMT 18,5–22,9), olahraga aerobik 30 menit 5x/minggu.",
   "Berhenti merokok, batasi alkohol, kelola stres & tidur cukup."
  ],
  "komp": [
   "Stroke, penyakit jantung koroner, gagal jantung, PGK, retinopati, diseksi aorta, demensia vaskular."
  ],
  "rujuk": [
   "Curiga hipertensi sekunder, hipertensi resisten (≥ 3 obat termasuk diuretik), krisis hipertensi emergensi, hipertensi pada kehamilan, usia muda < 30 tahun."
  ],
  "src": [
   "CMDT 2026 — Systemic Hypertension",
   "Konsensus InaSH 2019/ESH 2023",
   "Macleod 15th ed. Bab 4",
   "SKDI 2019 Tabel 18 No. 36"
  ],
  "rx": [
   {
    "label": "Hipertensi derajat 1 (dewasa) — monoterapi",
    "who": "dewasa",
    "items": [
     {
      "d": "amlodipin",
      "r": "Amlodipin tab 5 mg No. XXX",
      "s": "S 1 dd tab I (pagi)"
     }
    ]
   },
   {
    "label": "Hipertensi derajat 2 — kombinasi ARB + CCB",
    "who": "dewasa",
    "items": [
     {
      "d": "kandesartan",
      "r": "Kandesartan tab 8 mg No. XXX",
      "s": "S 1 dd tab I (pagi)"
     },
     {
      "d": "amlodipin",
      "r": "Amlodipin tab 5 mg No. XXX",
      "s": "S 1 dd tab I (malam)"
     }
    ],
    "note": "Cek kreatinin & kalium 1–2 minggu setelah mulai ARB."
   },
   {
    "label": "Hipertensi tidak terkontrol dengan 2 obat — tambah tiazid",
    "who": "dewasa",
    "items": [
     {
      "d": "kandesartan",
      "r": "Kandesartan tab 16 mg No. XXX",
      "s": "S 1 dd tab I (pagi)"
     },
     {
      "d": "amlodipin",
      "r": "Amlodipin tab 10 mg No. XXX",
      "s": "S 1 dd tab I (malam)"
     },
     {
      "d": "hct",
      "r": "Hidroklorotiazid tab 25 mg No. XV",
      "s": "S 1 dd tab ½ (pagi)"
     }
    ]
   }
  ],
  "pf": [
   "Ukur TD dengan teknik standar kedua lengan; TD ortostatik pada lansia/DM.",
   "IMT & lingkar pinggang; funduskopi (retinopati Keith-Wagener).",
   "Jantung: apeks bergeser (LVH), S4; bruit karotis/renal; nadi femoral (koarktasio); edema.",
   "Tanda sekunder: Cushingoid, tiroid, ginjal teraba (polikistik)."
  ],
  "drugs": [
   "amlodipin",
   "kandesartan",
   "losartan",
   "valsartan",
   "ramipril",
   "lisinopril",
   "kaptopril",
   "hct",
   "bisoprolol",
   "spironolakton"
  ]
 },
 "obat": {
  "paracetamol": {
   "name": "Paracetamol",
   "cls": "Analgesik-antipiretik non-opioid",
   "cat": "analgesik",
   "preps": [
    {
     "label": "Tablet 500 mg",
     "form": "tab",
     "mg": 500
    },
    {
     "label": "Sirup 120 mg/5 mL",
     "form": "syr",
     "mgMl": 24
    },
    {
     "label": "Sirup forte 250 mg/5 mL",
     "form": "syr",
     "mgMl": 50
    },
    {
     "label": "Drops 100 mg/mL",
     "form": "drop",
     "mgMl": 100
    },
    {
     "label": "Infus 1 g/100 mL",
     "form": "inf",
     "mgMl": 10
    },
    {
     "label": "Supositoria 125 mg",
     "form": "supp",
     "mg": 125
    },
    {
     "label": "Supositoria 250 mg",
     "form": "supp",
     "mg": 250
    }
   ],
   "ind": [
    "Demam",
    "Nyeri ringan–sedang",
    "Kombinasi analgesia multimodal"
   ],
   "regs": [
    {
     "who": "dewasa",
     "label": "Demam / nyeri",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      500,
      1000
     ],
     "freq": 4,
     "every": "tiap 4–6 jam bila perlu",
     "maxDay": 4000,
     "note": "Maks 3 g/hari bila BB < 50 kg, alkoholisme, malnutrisi, atau gangguan hati."
    },
    {
     "who": "dewasa",
     "label": "IV (BB ≥ 50 kg)",
     "route": "IV infus 15 menit",
     "kind": "fixed",
     "dose": [
      1000,
      1000
     ],
     "freq": 4,
     "every": "tiap 6 jam (jarak minimal 4 jam)",
     "maxDay": 4000,
     "note": "BB < 50 kg: 15 mg/kg tiap 6 jam, maks 60 mg/kg/hari."
    },
    {
     "who": "anak",
     "label": "Demam / nyeri",
     "route": "Oral",
     "kind": "kg",
     "dose": [
      10,
      15
     ],
     "freq": 4,
     "every": "tiap 4–6 jam bila perlu",
     "max": 1000,
     "maxDayKg": 60,
     "maxDay": 4000
    },
    {
     "who": "anak",
     "label": "IV (BB > 10 kg)",
     "route": "IV infus 15 menit",
     "kind": "kg",
     "dose": [
      15,
      15
     ],
     "freq": 4,
     "every": "tiap 6 jam",
     "max": 1000,
     "maxDayKg": 60,
     "maxDay": 4000,
     "minKg": 10,
     "note": "BB ≤ 10 kg: 7,5–10 mg/kg/dosis, maks 30 mg/kg/hari."
    }
   ],
   "how": "Boleh sebelum atau sesudah makan. Jarak antardosis minimal 4 jam. Kocok sirup dan gunakan alat takar yang disertakan (drops ≠ sirup).",
   "ci": [
    "Hipersensitivitas paracetamol",
    "Gangguan hati berat / penyakit hati aktif"
   ],
   "warn": [
    "Hepatotoksik pada overdosis (> 150 mg/kg atau > 7,5–10 g pada dewasa)",
    "Waspadai duplikasi dari obat kombinasi (flu, batuk)",
    "Alkoholisme kronik, malnutrisi, dehidrasi: turunkan dosis maksimal"
   ],
   "se": [
    "Jarang pada dosis terapi",
    "Ruam / reaksi kulit berat (sangat jarang)",
    "Hepatotoksisitas (overdosis)"
   ],
   "preg": "Analgesik-antipiretik pilihan pada kehamilan. Pakai dosis efektif terendah sesingkat mungkin.",
   "lact": "Dapat dipakai saat menyusui.",
   "renal": "CrCl < 30: perpanjang interval minimal tiap 6 jam.",
   "hepar": "Hindari pada gangguan berat; kurangi dosis (maks 2–3 g/hari) pada gangguan ringan–sedang.",
   "antidote": "N-asetilsistein (lihat NAC); gunakan nomogram Rumack-Matthew 4 jam pascaminum.",
   "edu": [
    "Jangan melebihi dosis maksimal harian; periksa label obat flu/batuk lain yang juga mengandung paracetamol.",
    "Hindari alkohol selama memakai obat ini."
   ],
   "alias": [
    "acetaminophen",
    "asetaminofen",
    "parasetamol"
   ]
  },
  "amlodipin": {
   "name": "Amlodipin",
   "cls": "CCB dihidropiridin",
   "cat": "kardio",
   "preps": [
    {
     "label": "Tablet 5 mg",
     "form": "tab",
     "mg": 5
    },
    {
     "label": "Tablet 10 mg",
     "form": "tab",
     "mg": 10
    }
   ],
   "ind": [
    "Hipertensi",
    "Angina stabil"
   ],
   "regs": [
    {
     "who": "dewasa",
     "label": "Hipertensi / angina",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      5,
      10
     ],
     "freq": 1,
     "every": "sekali sehari",
     "maxDay": 10,
     "note": "Lansia/gangguan hati: mulai 2,5 mg."
    },
    {
     "who": "anak",
     "label": "Hipertensi (6–17 tahun)",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      2.5,
      5
     ],
     "freq": 1,
     "every": "sekali sehari",
     "minAge": 72
    },
    {
     "who": "anak",
     "label": "Hipertensi (≥ 1 tahun)",
     "route": "Oral",
     "kind": "kg",
     "dose": [
      0.1,
      0.3
     ],
     "freq": 1,
     "every": "sekali sehari, naik bertahap",
     "max": 10,
     "maxDayKg": 0.6,
     "minAge": 12,
     "note": "AAP 2017: mulai 0,1 mg/kg/hari, maks 0,6 mg/kg/hari (≤ 10 mg)."
    }
   ],
   "how": "Sekali sehari, waktu yang sama setiap hari.",
   "ci": [
    "Syok kardiogenik",
    "Stenosis aorta berat",
    "Angina tidak stabil (kecuali Prinzmetal)"
   ],
   "warn": [
    "Edema perifer tergantung dosis",
    "Batasi simvastatin ≤ 20 mg"
   ],
   "se": [
    "Edema tungkai",
    "Flushing, sakit kepala",
    "Palpitasi",
    "Hiperplasia gingiva"
   ],
   "preg": "Data terbatas; nifedipin lebih banyak data pada kehamilan.",
   "lact": "Dapat dipakai bila perlu.",
   "renal": "Tidak perlu penyesuaian.",
   "hepar": "Mulai 2,5 mg dan titrasi pelan.",
   "edu": [
    "Bengkak ringan di pergelangan kaki dapat terjadi; laporkan bila mengganggu.",
    "Minum setiap hari walau tekanan darah sudah normal."
   ],
   "alias": [
    "amlodipine",
    "norvasc"
   ]
  },
  "kaptopril": {
   "name": "Kaptopril",
   "cls": "ACE inhibitor",
   "cat": "kardio",
   "preps": [
    {
     "label": "Tablet 12,5 mg",
     "form": "tab",
     "mg": 12.5
    },
    {
     "label": "Tablet 25 mg",
     "form": "tab",
     "mg": 25
    },
    {
     "label": "Tablet 50 mg",
     "form": "tab",
     "mg": 50
    }
   ],
   "ind": [
    "Hipertensi",
    "Gagal jantung",
    "Nefropati diabetik"
   ],
   "regs": [
    {
     "who": "dewasa",
     "label": "Hipertensi",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      12.5,
      25
     ],
     "freq": 2,
     "every": "2–3x sehari",
     "maxDay": 150
    },
    {
     "who": "dewasa",
     "label": "Gagal jantung (dosis awal)",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      6.25,
      6.25
     ],
     "freq": 3,
     "every": "3x sehari, titrasi hingga 50 mg 3x"
    },
    {
     "who": "anak",
     "label": "Hipertensi (dosis awal)",
     "route": "Oral",
     "kind": "kg",
     "dose": [
      0.3,
      0.5
     ],
     "freq": 3,
     "every": "tiap 8 jam",
     "max": 50,
     "maxDayKg": 6,
     "maxDay": 150,
     "note": "Neonatus/bayi: dosis jauh lebih kecil (spesialis)."
    }
   ],
   "how": "1 jam sebelum makan. Dosis pertama dapat menyebabkan hipotensi (terutama pasien hipovolemik/diuretik).",
   "ci": [
    "Riwayat angioedema (terkait ACEI, herediter, idiopatik)",
    "Kehamilan",
    "Stenosis arteri renalis bilateral",
    "Bersama aliskiren pada DM / gangguan ginjal",
    "Dalam 36 jam setelah sakubitril/valsartan"
   ],
   "warn": [
    "Hiperkalemia",
    "Gangguan ginjal akut",
    "Batuk kering"
   ],
   "se": [
    "Batuk kering",
    "Hipotensi",
    "Hiperkalemia",
    "Angioedema",
    "Disgeusia, ruam"
   ],
   "preg": "Kontraindikasi (fetotoksik, trimester II–III).",
   "lact": "Dapat dipakai (data cukup).",
   "renal": "CrCl < 30: kurangi dosis; pantau K & kreatinin.",
   "edu": [
    "Batuk kering adalah efek samping yang sering — laporkan, obat dapat diganti.",
    "Segera ke IGD bila bibir/lidah/wajah bengkak."
   ],
   "alias": [
    "captopril"
   ]
  },
  "amoksisilin": {
   "name": "Amoksisilin",
   "cls": "Penisilin spektrum luas (aminopenisilin)",
   "cat": "antibiotik",
   "preps": [
    {
     "label": "Kapsul 250 mg",
     "form": "kap",
     "mg": 250
    },
    {
     "label": "Kapsul 500 mg",
     "form": "kap",
     "mg": 500
    },
    {
     "label": "Sirup kering 125 mg/5 mL",
     "form": "syr",
     "mgMl": 25
    },
    {
     "label": "Sirup kering forte 250 mg/5 mL",
     "form": "syr",
     "mgMl": 50
    },
    {
     "label": "Drops 100 mg/mL",
     "form": "drop",
     "mgMl": 100
    }
   ],
   "ind": [
    "Faringitis streptokokus",
    "Otitis media akut",
    "Sinusitis bakteri",
    "Pneumonia komunitas",
    "ISK tanpa komplikasi",
    "Eradikasi H. pylori (kombinasi)"
   ],
   "regs": [
    {
     "who": "dewasa",
     "label": "Infeksi ringan–sedang",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      500,
      500
     ],
     "freq": 3,
     "every": "tiap 8 jam",
     "maxDay": 3000,
     "note": "Infeksi berat / pneumonia: 1 g tiap 8 jam."
    },
    {
     "who": "dewasa",
     "label": "Eradikasi H. pylori",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      1000,
      1000
     ],
     "freq": 2,
     "every": "tiap 12 jam + PPI + klaritromisin",
     "dur": "10–14 hari"
    },
    {
     "who": "anak",
     "label": "Infeksi ringan–sedang",
     "route": "Oral",
     "kind": "kgday",
     "dose": [
      25,
      50
     ],
     "freq": 3,
     "every": "dibagi tiap 8 jam",
     "maxDay": 1500
    },
    {
     "who": "anak",
     "label": "Dosis tinggi (OMA, pneumonia)",
     "route": "Oral",
     "kind": "kgday",
     "dose": [
      80,
      90
     ],
     "freq": 2,
     "every": "dibagi tiap 12 jam",
     "maxDay": 4000,
     "note": "WHO pneumonia anak: 40 mg/kg/dosis 2x sehari, 5 hari."
    }
   ],
   "how": "Dapat diminum bersama atau tanpa makanan. Habiskan sesuai durasi. Suspensi yang sudah dilarutkan disimpan di kulkas, buang setelah 7 hari.",
   "ci": [
    "Riwayat alergi penisilin (anafilaksis, urtikaria)",
    "Hati-hati pada alergi sefalosporin"
   ],
   "warn": [
    "Ruam makulopapular hampir pasti terjadi pada mononukleosis infeksiosa",
    "Diare terkait C. difficile"
   ],
   "se": [
    "Diare, mual",
    "Ruam",
    "Kandidiasis",
    "Anafilaksis (jarang)"
   ],
   "preg": "Umumnya dapat dipakai bila ada indikasi; data keamanan baik.",
   "lact": "Dapat dipakai saat menyusui.",
   "renal": "CrCl 10–30: 250–500 mg tiap 12 jam; CrCl < 10: tiap 24 jam.",
   "edu": [
    "Habiskan antibiotik sesuai lama yang ditentukan walau sudah merasa sembuh.",
    "Hentikan dan segera kontrol bila timbul ruam, gatal, bengkak bibir, atau sesak."
   ],
   "alias": [
    "amoxicillin",
    "amoxsan"
   ]
  },
  "omeprazol": {
   "name": "Omeprazol",
   "cls": "Penghambat pompa proton (PPI)",
   "cat": "gi",
   "preps": [
    {
     "label": "Kapsul 20 mg",
     "form": "kap",
     "mg": 20
    },
    {
     "label": "Vial 40 mg",
     "form": "inj",
     "mgMl": 4
    }
   ],
   "ind": [
    "GERD",
    "Ulkus peptikum",
    "Eradikasi H. pylori",
    "Profilaksis ulkus OAINS / stres",
    "Perdarahan saluran cerna atas (IV)"
   ],
   "regs": [
    {
     "who": "dewasa",
     "label": "GERD / ulkus",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      20,
      40
     ],
     "freq": 1,
     "every": "sekali sehari sebelum sarapan",
     "dur": "4–8 minggu"
    },
    {
     "who": "dewasa",
     "label": "Eradikasi H. pylori",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      20,
      20
     ],
     "freq": 2,
     "every": "tiap 12 jam + 2 antibiotik",
     "dur": "10–14 hari"
    },
    {
     "who": "anak",
     "label": "GERD / esofagitis (≥ 1 bulan)",
     "route": "Oral",
     "kind": "band",
     "freq": 1,
     "every": "sekali sehari sebelum sarapan",
     "minAge": 1,
     "bands": [
      {
       "to": 9.9,
       "dose": 5
      },
      {
       "to": 19.9,
       "dose": 10
      },
      {
       "to": 999,
       "dose": 20
      }
     ]
    }
   ],
   "how": "30–60 menit sebelum makan pagi. Kapsul ditelan utuh; dapat dibuka dan isinya dicampur yogurt/jus asam (jangan dikunyah).",
   "ci": [
    "Hipersensitivitas PPI",
    "Bersamaan dengan rilpivirin"
   ],
   "warn": [
    "Jangka panjang: hipomagnesemia, defisiensi B12, fraktur, infeksi C. difficile, pneumonia",
    "Menutupi gejala keganasan lambung"
   ],
   "se": [
    "Sakit kepala",
    "Diare, nyeri perut",
    "Hipomagnesemia (jangka panjang)"
   ],
   "preg": "Dapat dipakai.",
   "lact": "Dapat dipakai saat menyusui.",
   "hepar": "Gangguan berat: maks 20 mg/hari.",
   "edu": [
    "Minum 30–60 menit sebelum makan pagi.",
    "Pemakaian jangka panjang perlu dievaluasi berkala oleh dokter."
   ],
   "alias": [
    "omeprazole"
   ]
  },
  "metformin": {
   "name": "Metformin",
   "cls": "Biguanid",
   "cat": "endo",
   "preps": [
    {
     "label": "Tablet 500 mg",
     "form": "tab",
     "mg": 500
    },
    {
     "label": "Tablet 850 mg",
     "form": "tab",
     "mg": 850
    }
   ],
   "ind": [
    "Diabetes melitus tipe 2 — efikasi tinggi, murah, netral/turun ringan terhadap berat badan",
    "Prediabetes risiko tinggi",
    "PCOS (off-label)"
   ],
   "regs": [
    {
     "who": "dewasa",
     "label": "DM tipe 2",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      500,
      500
     ],
     "freq": 2,
     "every": "1–2x sehari bersama makan, naikkan tiap 1–2 minggu",
     "maxDay": 3000,
     "note": "Dosis efektif umumnya 2.000 mg/hari."
    },
    {
     "who": "anak",
     "label": "DM tipe 2 (≥ 10 tahun)",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      500,
      500
     ],
     "freq": 2,
     "every": "1–2x sehari bersama makan",
     "maxDay": 2000,
     "minAge": 120
    }
   ],
   "how": "Bersama atau sesudah makan untuk mengurangi efek GI.",
   "ci": [
    "eGFR < 30",
    "Asidosis metabolik akut / KAD",
    "Kondisi hipoksia akut (sepsis, syok, gagal napas, infark miokard akut)",
    "Gangguan hati berat, alkoholisme"
   ],
   "warn": [
    "Hentikan sebelum kontras iodium bila eGFR 30–60 atau pada kondisi akut; lanjutkan 48 jam kemudian bila fungsi ginjal stabil",
    "Defisiensi vitamin B12 jangka panjang"
   ],
   "se": [
    "Diare, mual, rasa logam",
    "Defisiensi B12",
    "Asidosis laktat (sangat jarang)"
   ],
   "preg": "Dapat dipakai (diabetes gestasional/pregestasional) sesuai pedoman.",
   "lact": "Dapat dipakai saat menyusui.",
   "renal": "eGFR 30–45: jangan mulai; bila sudah, maks 1.000 mg/hari. eGFR < 30: hentikan.",
   "hepar": "Hindari pada gangguan hati (risiko asidosis laktat).",
   "edu": [
    "Minum bersama/sesudah makan untuk mengurangi mual dan diare.",
    "Hentikan sementara bila muntah/diare berat atau akan menjalani pemeriksaan dengan kontras."
   ],
   "alias": [
    "glucophage"
   ]
  },
  "salbutamol": {
   "name": "Salbutamol",
   "cls": "Agonis β2 kerja singkat (SABA)",
   "cat": "napas",
   "preps": [
    {
     "label": "Nebul 2,5 mg/2,5 mL",
     "form": "neb",
     "mgMl": 1
    },
    {
     "label": "Sirup 2 mg/5 mL",
     "form": "syr",
     "mgMl": 0.4
    },
    {
     "label": "Tablet 2 mg",
     "form": "tab",
     "mg": 2
    },
    {
     "label": "Tablet 4 mg",
     "form": "tab",
     "mg": 4
    },
    {
     "label": "MDI 100 mcg/semprot",
     "form": "lain"
    }
   ],
   "ind": [
    "Serangan asma",
    "Eksaserbasi PPOK",
    "Bronkospasme",
    "Hiperkalemia (adjuvan)"
   ],
   "regs": [
    {
     "who": "dewasa",
     "label": "Serangan asma (nebul)",
     "route": "Nebulisasi",
     "kind": "fixed",
     "dose": [
      2.5,
      5
     ],
     "freq": 3,
     "every": "tiap 20 menit × 3 pada jam pertama, lalu tiap 1–4 jam"
    },
    {
     "who": "dewasa",
     "label": "MDI + spacer",
     "route": "Inhalasi",
     "kind": "text",
     "text": "4–10 semprot (100 mcg) tiap 20 menit pada jam pertama serangan, lalu sesuai kebutuhan."
    },
    {
     "who": "dewasa",
     "label": "Oral",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      2,
      4
     ],
     "freq": 3,
     "every": "3–4x sehari",
     "maxDay": 32
    },
    {
     "who": "anak",
     "label": "Serangan asma (nebul)",
     "route": "Nebulisasi",
     "kind": "band",
     "freq": 3,
     "every": "tiap 20 menit × 3 pada jam pertama, lalu tiap 1–4 jam",
     "bands": [
      {
       "to": 20,
       "dose": 2.5
      },
      {
       "to": 999,
       "dose": 5
      }
     ]
    },
    {
     "who": "anak",
     "label": "MDI + spacer",
     "route": "Inhalasi",
     "kind": "text",
     "text": "≤ 5 tahun: 2–6 semprot (100 mcg); > 5 tahun: 4–10 semprot, tiap 20 menit pada jam pertama (GINA)."
    },
    {
     "who": "anak",
     "label": "Oral",
     "route": "Oral",
     "kind": "kg",
     "dose": [
      0.1,
      0.15
     ],
     "freq": 3,
     "every": "3x sehari",
     "max": 2,
     "note": "Inhalasi lebih dianjurkan daripada oral."
    }
   ],
   "how": "Nebul diencerkan dengan NaCl 0,9% hingga 3–4 mL. Ajarkan teknik inhaler + spacer.",
   "ci": [
    "Hipersensitivitas salbutamol"
   ],
   "warn": [
    "Hipokalemia (dosis tinggi, bersama diuretik/steroid/teofilin)",
    "Takikardia, aritmia",
    "Hiperglikemia & asidosis laktat (nebul kontinu)"
   ],
   "se": [
    "Tremor",
    "Takikardia, palpitasi",
    "Hipokalemia",
    "Sakit kepala"
   ],
   "preg": "Umumnya dapat dipakai bila ada indikasi; data keamanan baik.",
   "lact": "Dapat dipakai saat menyusui.",
   "edu": [
    "Kocok inhaler, buang napas, lalu hirup perlahan sambil menekan; tahan napas 10 detik.",
    "Bila butuh pelega > 2 kali/minggu, asma belum terkontrol — kontrol ke dokter."
   ],
   "alias": [
    "albuterol",
    "ventolin"
   ]
  },
  "setirizin": {
   "name": "Setirizin",
   "cls": "Antihistamin H1 generasi II",
   "cat": "napas",
   "preps": [
    {
     "label": "Tablet 10 mg",
     "form": "tab",
     "mg": 10
    },
    {
     "label": "Sirup 5 mg/5 mL",
     "form": "syr",
     "mgMl": 1
    },
    {
     "label": "Drops 10 mg/mL",
     "form": "drop",
     "mgMl": 10
    }
   ],
   "ind": [
    "Rinitis alergi",
    "Urtikaria",
    "Dermatitis atopik (gatal)"
   ],
   "regs": [
    {
     "who": "dewasa",
     "label": "Rinitis alergi / urtikaria",
     "route": "Oral",
     "kind": "fixed",
     "dose": [
      10,
      10
     ],
     "freq": 1,
     "every": "sekali sehari",
     "maxDay": 10
    },
    {
     "who": "anak",
     "label": "Rinitis alergi / urtikaria",
     "route": "Oral",
     "kind": "age",
     "freq": 1,
     "every": "sekali sehari (usia 2–5 tahun dapat 2x)",
     "minAge": 6,
     "ages": [
      {
       "to": 23,
       "dose": 2.5,
       "txt": "2,5 mg sekali sehari"
      },
      {
       "to": 71,
       "dose": 2.5,
       "txt": "2,5 mg 1–2x sehari (maks 5 mg/hari)"
      },
      {
       "to": 143,
       "dose": 5,
       "txt": "5 mg 2x sehari atau 10 mg sekali sehari"
      },
      {
       "to": 9999,
       "dose": 10,
       "txt": "10 mg sekali sehari"
      }
     ]
    }
   ],
   "how": "Malam hari bila mengantuk.",
   "ci": [
    "Hipersensitivitas setirizin/hidroksizin",
    "Gagal ginjal stadium akhir (CrCl < 10)"
   ],
   "warn": [
    "Mengantuk ringan pada sebagian pasien",
    "Retensi urin"
   ],
   "se": [
    "Mengantuk",
    "Mulut kering",
    "Sakit kepala"
   ],
   "preg": "Dapat dipakai bila perlu.",
   "lact": "Dapat dipakai (dosis rendah).",
   "renal": "CrCl 30–49: 5 mg sekali sehari; CrCl 10–29: 5 mg tiap 2 hari.",
   "edu": [
    "Sebagian orang tetap mengantuk; hati-hati saat mengemudi."
   ],
   "alias": [
    "cetirizine"
   ]
  }
 },
 "belajar": {
  "xp": 20,
  "target": 60,
  "beruntun": 4,
  "kartu": 18,
  "menitFokus": 25,
  "progres": 0.31,
  "sesiFokus": "0/8",
  "minggu": [
   12,
   30,
   22,
   45,
   18,
   52,
   20
  ]
 },
 "agenda": [
  {
   "j": "16.00",
   "t": "Belajar EKG: blok AV",
   "k": "belajar"
  },
  {
   "j": "19.00",
   "t": "Jaga IGD",
   "k": "klinis"
  },
  {
   "j": "21.30",
   "t": "Kuis kardiovaskular 20 soal",
   "k": "kuis"
  }
 ],
 "kasus": {
  "judul": "Kasus hari ini",
  "teks": "Laki-laki 54 tahun, tekanan darah 162/98 mmHg pada dua kunjungan berbeda, tanpa keluhan. Apa langkah berikutnya?",
  "topik": "Hipertensi esensial"
 },
 "pearl": {
  "teks": "Manset terlalu kecil membuat tekanan darah terbaca lebih tinggi dari sebenarnya. Pastikan ukuran manset sesuai lingkar lengan sebelum mendiagnosis hipertensi.",
  "sumber": "Diagnosis banding: pengukuran salah (manset kecil), MedPro"
 },
 "terakhir": [
  {
   "t": "Hipertensi esensial",
   "k": "Penyakit",
   "ic": "jantung"
  },
  {
   "t": "Paracetamol",
   "k": "Obat",
   "ic": "tablet"
  },
  {
   "t": "Skor GCS",
   "k": "Kalkulator",
   "ic": "kalkulator"
  },
  {
   "t": "Demam tifoid",
   "k": "Penyakit",
   "ic": "lambung"
  }
 ],
 "favorit": [
  {
   "t": "Dosis anak",
   "ic": "bayi"
  },
  {
   "t": "Kartu darurat",
   "ic": "igd"
  },
  {
   "t": "Interaksi obat",
   "ic": "interaksi"
  },
  {
   "t": "Pneumonia komunitas",
   "ic": "paru"
  }
 ],
 "pasien": {
  "nama": "Tn. A. Contoh",
  "umur": "54 tahun",
  "bb": "70 kg",
  "alergi": "Tidak ada alergi obat yang diketahui",
  "no": "FIKTIF-0001"
 },
 "resep": {
  "dx": "Hipertensi esensial (I10), derajat 2",
  "items": [
   {
    "obat": "Kandesartan",
    "sed": "tab 8 mg",
    "dosis": "8 mg",
    "frek": "1× sehari",
    "durasi": "30 hari",
    "signa": "S 1 dd tab I (pagi)",
    "jml": "XXX",
    "ic": "tablet"
   },
   {
    "obat": "Amlodipin",
    "sed": "tab 5 mg",
    "dosis": "5 mg",
    "frek": "1× sehari",
    "durasi": "30 hari",
    "signa": "S 1 dd tab I (malam)",
    "jml": "XXX",
    "ic": "tablet"
   },
   {
    "obat": "Paracetamol",
    "sed": "tab 500 mg",
    "dosis": "500 mg",
    "frek": "bila perlu, tiap 4–6 jam",
    "durasi": "5 hari",
    "signa": "S 3 dd tab I p.r.n. nyeri",
    "jml": "X",
    "ic": "tablet"
   }
  ],
  "cek": [
   {
    "lvl": "info",
    "t": "Cek kreatinin & kalium 1–2 minggu setelah mulai ARB (kandesartan)."
   },
   {
    "lvl": "ok",
    "t": "Tidak ada duplikasi golongan."
   },
   {
    "lvl": "ok",
    "t": "Dosis paracetamol dalam batas: maks 4.000 mg/hari dewasa."
   }
  ]
 },
 "cepat": [
  [
   "Penyakit",
   "buku"
  ],
  [
   "Obat",
   "kapsul"
  ],
  [
   "Resep",
   "resep"
  ],
  [
   "Anatomi",
   "anatomi"
  ],
  [
   "Pemeriksaan fisik",
   "stetoskop"
  ],
  [
   "Kalkulator",
   "kalkulator"
  ],
  [
   "Laboratorium",
   "lab"
  ],
  [
   "EKG",
   "ekg"
  ],
  [
   "IGD",
   "igd"
  ],
  [
   "Interaksi obat",
   "interaksi"
  ],
  [
   "Antidot",
   "antidot"
  ],
  [
   "Prosedur",
   "prosedur"
  ]
 ],
 "nav": [
  [
   "Beranda",
   [
    [
     "Dashboard",
     "statistik"
    ],
    [
     "Favorit",
     "favorit"
    ],
    [
     "Terakhir dibuka",
     "kalender"
    ]
   ]
  ],
  [
   "Referensi medis",
   [
    [
     "Penyakit",
     "buku"
    ],
    [
     "Obat",
     "kapsul"
    ],
    [
     "Anatomi",
     "anatomi"
    ],
    [
     "Pemeriksaan fisik",
     "stetoskop"
    ],
    [
     "Prosedur",
     "prosedur"
    ]
   ]
  ],
  [
   "Klinis",
   [
    [
     "Pasien",
     "pasien"
    ],
    [
     "IGD",
     "igd"
    ],
    [
     "Resep",
     "resep"
    ],
    [
     "Kalkulator",
     "kalkulator"
    ],
    [
     "Laboratorium",
     "lab"
    ],
    [
     "EKG & radiologi",
     "ekg"
    ]
   ]
  ],
  [
   "Belajar",
   [
    [
     "Flashcard",
     "flashcard"
    ],
    [
     "Kuis",
     "kuis"
    ],
    [
     "OSCE",
     "osce"
    ],
    [
     "Catatan",
     "catatan"
    ],
    [
     "Statistik",
     "statistik"
    ]
   ]
  ],
  [
   "Lainnya",
   [
    [
     "Jadwal",
     "kalender"
    ],
    [
     "GeoHealth",
     "geo"
    ],
    [
     "Pixel Clinic",
     "pixel"
    ],
    [
     "Seluruh fitur",
     "cari"
    ],
    [
     "Pengaturan",
     "pengaturan"
    ]
   ]
  ]
 ]
};
