
/* ===================================================================
 * 06m — DATA MEDIS (PCL_MED): bank anamnesis, pemeriksaan fisik,
 *       pemeriksaan penunjang, formularium obat & tindakan.
 *
 * Disusun agar mudah digabung ke MedPro (plugin "medpro-all-in-one"):
 *  - id obat  = id obat di database MedPro (DRUGS[].id, mis. "amoksisilin")
 *  - id modul pemeriksaan fisik = id modul PF MedPro (umum, kardio,
 *    respirasi, abdomen, neuro, muskulo, kulit, mata, tht, anak,
 *    obstetri, gcs)
 *  - setiap kasus punya "mp" = id penyakit MedPro (diseaseById / openDisease)
 *  - nama pemeriksaan lab mengikuti istilah tabel rujukan lab MedPro
 * Sumber isi klinis: MedPro-V2 4.5.0 + PPK dokter di FKTP (KMK 1186/2022).
 * =================================================================== */

/** Pertanyaan anamnesis standar. def = jawaban bila tidak relevan. */
const MED_HX = {
  onset: { q: 'Sejak kapan keluhannya?', def: 'Baru hari ini, Dok.' },
  karakter: { q: 'Seperti apa keluhannya? (lokasi, sifat, penjalaran)', def: 'Ya seperti yang saya ceritakan tadi, Dok.' },
  demam: { q: 'Ada demam? Bagaimana polanya?', def: 'Tidak demam.' },
  napas: { q: 'Ada batuk, pilek, atau sesak napas?', def: 'Tidak batuk, tidak pilek, tidak sesak.' },
  cerna: { q: 'Mual, muntah, diare, atau nyeri perut?', def: 'Tidak ada. BAB normal.' },
  kemih: { q: 'Ada keluhan buang air kecil?', def: 'BAK lancar, tidak nyeri.' },
  neuro: { q: 'Pusing berputar, kejang, lemah sesisi, kesemutan, atau bicara pelo?', def: 'Tidak ada.' },
  mata: { q: 'Ada gangguan penglihatan atau mata merah?', def: 'Penglihatan normal.' },
  tht: { q: 'Ada keluhan telinga, hidung, atau tenggorokan?', def: 'Tidak ada.' },
  kulit: { q: 'Ada ruam, bentol, gatal, atau luka di kulit?', def: 'Tidak ada.' },
  psikis: { q: 'Bagaimana suasana hati, tidur, dan perilaku belakangan ini?', def: 'Suasana hati baik, tidur cukup, tidak ada keluhan cemas atau halusinasi.' },
  pencetus: { q: 'Apa pencetusnya? Apa yang memperberat/memperingan?', def: 'Tidak tahu, Dok, tiba-tiba saja.' },
  rpd: { q: 'Riwayat penyakit dahulu? (hipertensi, DM, asma, jantung)', def: 'Tidak ada penyakit kronis.' },
  obat: { q: 'Sudah minum obat apa? Ada obat rutin?', def: 'Belum minum obat apa-apa.' },
  alergi: { q: 'Ada alergi obat atau makanan?', def: 'Tidak ada alergi.' },
  keluarga: { q: 'Keluarga/tetangga ada yang sakit serupa?', def: 'Tidak ada.' },
  sosial: { q: 'Pekerjaan, kebiasaan (rokok, makan), lingkungan, bepergian?', def: 'Pegawai swasta, tidak merokok, tidak bepergian.' },
  obgyn: { q: 'Riwayat haid & kehamilan?', def: 'Haid teratur, tidak sedang hamil.', female: true },
};
const MED_HX_CHILD = {
  sosial: 'Kata ibunya: anak di rumah/sekolah, imunisasi dasar lengkap.',
  rpd: 'Kata ibunya: tidak pernah sakit berat, tumbuh kembang normal.',
  obat: 'Kata ibunya: belum diberi obat apa-apa.',
};

/** Modul pemeriksaan fisik (id = id modul PF MedPro). */
const MED_PF = {
  umum: { name: 'Keadaan umum & kesadaran', icon: 'question', def: 'Tampak sakit ringan, kompos mentis (GCS 15), gizi cukup.' },
  mata: { name: 'Mata', icon: 'eye', def: 'Konjungtiva tidak anemis, sklera tidak ikterik, pupil isokor, refleks cahaya +/+.' },
  tht: { name: 'THT, mulut & leher', icon: 'ear', def: 'Faring tidak hiperemis, tonsil T1/T1, membran timpani intak, KGB leher tidak membesar.' },
  respirasi: { name: 'Thorax – paru', icon: 'lungs', def: 'Gerak napas simetris, vesikuler +/+, ronki −/−, wheezing −/−.' },
  kardio: { name: 'Jantung & pembuluh darah', icon: 'heart', def: 'Iktus kordis tidak tampak, S1–S2 reguler, murmur (−), gallop (−).' },
  abdomen: { name: 'Abdomen', icon: 'stomach', def: 'Datar, supel, bising usus normal, nyeri tekan (−), hepar & lien tidak teraba, nyeri ketok CVA (−).' },
  muskulo: { name: 'Ekstremitas & muskuloskeletal', icon: 'bone', def: 'Akral hangat, CRT < 2 detik, edema (−), deformitas (−), gerak sendi bebas.' },
  kulit: { name: 'Kulit', icon: 'rash', def: 'Tidak ada ruam atau lesi, turgor baik.' },
  neuro: { name: 'Neurologis', icon: 'brain', def: 'Saraf kranial normal, motorik 5/5, refleks fisiologis normal, refleks patologis (−), rangsang meningeal (−).' },
  gcs: { name: 'GCS & pupil', icon: 'eye', def: 'GCS E4V5M6 = 15, pupil bulat isokor 3 mm, refleks cahaya +/+.' },
  endokrin: { name: 'Endokrin & metabolik', icon: 'drop', def: 'Tiroid tidak membesar, tidak ada eksoftalmus, akantosis nigrikans (−), distribusi lemak normal.' },
  genital: { name: 'Genitalia & anorektal', icon: 'drop', def: 'Genitalia eksterna dalam batas normal, tidak ada duh tubuh, lesi, atau massa. Anorektal tanpa kelainan.' },
  mental: { name: 'Status mental', icon: 'brain', def: 'Penampilan wajar, kooperatif, mood eutimik, afek serasi, proses & isi pikir wajar, persepsi normal, tilikan baik.' },
  anak: { name: 'Status gizi & tumbuh kembang', icon: 'heart', def: 'BB/TB sesuai usia, gizi baik, perkembangan sesuai usia.', child: true },
  obstetri: { name: 'Pemeriksaan obstetri', icon: 'heart', def: 'Tidak hamil.', preg: true },
};
/** Modul PF game → tautan materi PF MedPro (modul PF atau materi PFM). */
const MED_PF_LINK = {
  umum: ['pf', 'umum'], mata: ['pf', 'mata'], tht: ['pf', 'tht'], respirasi: ['pf', 'respirasi'], kardio: ['pf', 'kardio'], abdomen: ['pf', 'abdomen'],
  muskulo: ['pf', 'muskulo'], kulit: ['pf', 'kulit'], neuro: ['pf', 'neuro'], gcs: ['pf', 'gcs'], anak: ['pf', 'anak'], obstetri: ['pf', 'obstetri'],
  endokrin: ['pf', 'endokrin'], genital: ['grp', 'reproduksi'], mental: ['grp', 'psikiatri'],
};
const MED_PF_CHILD = {
  umum: 'Anak aktif, kompos mentis, tidak tampak sesak.',
};

/** Primary survey IGD (default bila kasus tidak menulis). */
const MED_ABCDE = {
  a: { name: 'A — Airway', def: 'Paten, pasien bicara lancar.' },
  b: { name: 'B — Breathing', def: 'RR 18x/menit, SpO₂ 98%, gerak napas simetris.' },
  c: { name: 'C — Circulation', def: 'Nadi kuat 84x/menit, TD 120/80 mmHg, CRT < 2 detik, akral hangat.' },
  d: { name: 'D — Disability', def: 'GCS 15, pupil isokor, GDS dalam batas normal.' },
  e: { name: 'E — Exposure', def: 'Suhu normal, tidak ada jejas.' },
};
const MED_TRIASE = {
  merah: { name: 'Merah (P1 – gawat darurat)', col: '#e5484d', desc: 'Mengancam nyawa, perlu tindakan segera.' },
  kuning: { name: 'Kuning (P2 – urgen)', col: '#e6b422', desc: 'Darurat tidak mengancam nyawa saat ini, butuh penanganan cepat.' },
  hijau: { name: 'Hijau (P3 – tidak gawat)', col: '#4fa65a', desc: 'Kondisi stabil, dapat menunggu.' },
};

/**
 * Pemeriksaan penunjang.
 * room: bed = di samping ranjang (langsung keluar), lab = diproses di Laboratorium,
 *       rad = diproses di Radiologi. tier = tingkat fasilitas minimal.
 * need = fasilitas/alat khusus (lab, rad, usg, ct).
 */
const MED_TESTS = {
  gds: { name: 'Gula darah sewaktu (stik)', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 8, def: 'GDS 108 mg/dL.' },
  au: { name: 'Asam urat (stik)', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 8, def: 'Asam urat 5,2 mg/dL.' },
  kol: { name: 'Kolesterol total (stik)', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 8, def: 'Kolesterol total 176 mg/dL.' },
  hcg: { name: 'Tes kehamilan (β-hCG urin)', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 8, def: 'Tes kehamilan: negatif.' },
  ekg: { name: 'EKG 12 sadapan', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 20, def: 'Irama sinus 80x/menit, aksis normal, tidak ada perubahan ST-T.' },
  pfm: { name: 'Arus puncak ekspirasi / spirometri', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 6, def: 'APE 92% prediksi.' },
  dl: { name: 'Darah lengkap', grp: 'Laboratorium', room: 'lab', tier: 0, need: 'lab', cost: 15, def: 'Hb 13,8 g/dL • leukosit 7.400/µL • Ht 41% • trombosit 262.000/µL — dalam batas normal.' },
  ua: { name: 'Urinalisis', grp: 'Laboratorium', room: 'lab', tier: 0, need: 'lab', cost: 12, def: 'Jernih, leukosit 0–2/LPB, eritrosit 0–1/LPB, nitrit (−), protein (−), glukosa (−), keton (−).' },
  feses: { name: 'Feses lengkap', grp: 'Laboratorium', room: 'lab', tier: 0, need: 'lab', cost: 12, def: 'Konsistensi lunak, leukosit (−), eritrosit (−), telur cacing (−).' },
  koh: { name: 'Kerokan kulit KOH 10%', grp: 'Laboratorium', room: 'lab', tier: 0, need: 'lab', cost: 10, def: 'Tidak ditemukan hifa maupun spora.' },
  tubex: { name: 'Tubex TF (IgM anti-Salmonella)', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 25, def: 'Tubex TF skor 2 (negatif).' },
  ns1: { name: 'NS1 antigen dengue', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 30, def: 'NS1: negatif.' },
  serodengue: { name: 'IgM/IgG anti-dengue', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 30, def: 'IgM (−), IgG (−).' },
  malaria: { name: 'Apusan darah malaria & RDT', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 15, def: 'Plasmodium tidak ditemukan, RDT negatif.' },
  tcm: { name: 'TCM / BTA sputum', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 10, def: 'TCM: MTB not detected.' },
  lft: { name: 'SGOT/SGPT', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 20, def: 'SGOT 24 U/L, SGPT 22 U/L.' },
  rft: { name: 'Ureum & kreatinin', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 20, def: 'Ureum 28 mg/dL, kreatinin 0,9 mg/dL.' },
  lipid: { name: 'Profil lipid', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 25, def: 'Kolesterol total 182, LDL 108, HDL 47, trigliserida 134 mg/dL.' },
  hba1c: { name: 'HbA1c', grp: 'Laboratorium', room: 'lab', tier: 2, need: 'lab', cost: 30, def: 'HbA1c 5,4%.' },
  elektrolit: { name: 'Elektrolit (Na, K, Cl)', grp: 'Laboratorium', room: 'lab', tier: 2, need: 'lab', cost: 30, def: 'Na 139, K 4,1, Cl 102 mmol/L.' },
  troponin: { name: 'Troponin I', grp: 'Laboratorium', room: 'lab', tier: 2, need: 'lab', cost: 45, def: 'Troponin I < 0,01 ng/mL (negatif).' },
  agd: { name: 'Analisis gas darah', grp: 'Laboratorium', room: 'lab', tier: 2, need: 'lab', cost: 50, def: 'pH 7,40 • pCO₂ 40 • HCO₃ 24 • BE 0.' },
  kultur: { name: 'Kultur darah', grp: 'Laboratorium', room: 'lab', tier: 2, need: 'lab', cost: 50, def: 'Belum ada pertumbuhan kuman (sementara).' },
  ro_thorax: { name: 'Rontgen thorax PA', grp: 'Radiologi', room: 'rad', tier: 1, need: 'rad', mod: 'xray', cost: 40, def: 'Cor dan pulmo dalam batas normal.' },
  ro_ekst: { name: 'Rontgen tulang & sendi (ekstremitas, vertebra, kepala/sinus)', grp: 'Radiologi', room: 'rad', tier: 1, need: 'rad', mod: 'xray', cost: 35, def: 'Tidak tampak fraktur maupun dislokasi.' },
  bno: { name: 'Rontgen BNO (abdomen polos)', grp: 'Radiologi', room: 'rad', tier: 1, need: 'rad', mod: 'xray', cost: 35, def: 'Tidak tampak bayangan radioopak, distribusi udara usus normal.' },
  usg_abd: { name: 'USG abdomen & organ superfisial', grp: 'Radiologi', room: 'rad', tier: 2, need: 'usg', mod: 'usg', cost: 60, def: 'Hepar, kandung empedu, pankreas, ginjal, buli & apendiks dalam batas normal.' },
  ct_kepala: { name: 'CT scan kepala tanpa kontras', grp: 'Radiologi', room: 'rad', tier: 2, need: 'ct', mod: 'ct', cost: 120, def: 'Tidak tampak perdarahan, massa, maupun infark.' },
  /* 3.0 — pemeriksaan tambahan untuk kasus SKDI dari database MedPro */
  crp: { name: 'CRP / LED', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 15, def: 'CRP 3 mg/L, LED 12 mm/jam (normal).' },
  goldar: { name: 'Golongan darah & crossmatch', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 15, def: 'Golongan darah O, Rh (+); crossmatch kompatibel.' },
  hiv: { name: 'Rapid test HIV', grp: 'Laboratorium', room: 'lab', tier: 0, need: 'lab', cost: 15, def: 'Anti-HIV non-reaktif.' },
  hbsag: { name: 'HBsAg & anti-HCV (rapid)', grp: 'Laboratorium', room: 'lab', tier: 0, need: 'lab', cost: 15, def: 'HBsAg non-reaktif, anti-HCV non-reaktif.' },
  sifilis: { name: 'Serologi sifilis (RPR/VDRL & TPHA)', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 20, def: 'RPR non-reaktif, TPHA non-reaktif.' },
  gram: { name: 'Pewarnaan Gram / apusan sekret', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 12, def: 'Diplokokus Gram negatif (−), clue cell (−), Trichomonas (−), pseudohifa (−).' },
  bta_kulit: { name: 'BTA kerokan jaringan kulit', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 12, def: 'BTA negatif.' },
  tzanck: { name: 'Tes Tzanck', grp: 'Laboratorium', room: 'lab', tier: 1, need: 'lab', cost: 12, def: 'Tidak ditemukan sel datia berinti banyak.' },
  amilase: { name: 'Amilase & lipase', grp: 'Laboratorium', room: 'lab', tier: 2, need: 'lab', cost: 35, def: 'Amilase 62 U/L, lipase 38 U/L (normal).' },
  koagulasi: { name: 'Faal hemostasis (PT, APTT, fibrinogen)', grp: 'Laboratorium', room: 'lab', tier: 2, need: 'lab', cost: 35, def: 'PT 12 detik, APTT 31 detik, fibrinogen 280 mg/dL (normal).' },
  tsh: { name: 'TSH & FT4', grp: 'Laboratorium', room: 'lab', tier: 2, need: 'lab', cost: 45, def: 'TSH 1,8 mIU/L, FT4 1,2 ng/dL (normal).' },
  lcs: { name: 'Analisis cairan serebrospinal', grp: 'Laboratorium', room: 'lab', tier: 2, need: 'lab', cost: 60, def: 'LCS jernih, sel 2/µL, protein 30 mg/dL, glukosa 60 mg/dL (normal).' },
  visus: { name: 'Visus (Snellen), pinhole & tonometri', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 6, def: 'Visus 6/6 ODS, tekanan intraokular normal.' },
  fluoresein: { name: 'Tes fluoresein kornea', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 6, def: 'Fluoresein (−), tidak ada defek epitel kornea.' },
  garputala: { name: 'Tes garpu tala (Rinne, Weber, Schwabach)', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 5, def: 'Rinne (+/+), Weber tanpa lateralisasi, Schwabach sama dengan pemeriksa.' },
  woods: { name: 'Lampu Wood', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 6, def: 'Tidak tampak fluoresensi.' },
  iva: { name: 'IVA / Pap smear', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 10, def: 'IVA negatif.' },
  djj: { name: 'Doppler DJJ / CTG', grp: 'Bedside / POCT', room: 'bed', tier: 1, cost: 10, def: 'DJJ 142x/menit, reguler.' },
  rapidag: { name: 'Rapid antigen (influenza/COVID-19)', grp: 'Bedside / POCT', room: 'bed', tier: 0, cost: 15, def: 'Antigen negatif.' },
  tuberkulin: { name: 'Uji tuberkulin (Mantoux)', grp: 'Bedside / POCT', room: 'bed', tier: 1, cost: 10, def: 'Indurasi 0 mm (negatif).' },
  usg_obs: { name: 'USG obstetri / pelvis', grp: 'Radiologi', room: 'rad', tier: 2, need: 'usg', mod: 'usg', cost: 60, def: 'Uterus & adneksa dalam batas normal.' },
  ct_lain: { name: 'CT scan thorax / abdomen', grp: 'Radiologi', room: 'rad', tier: 2, need: 'ct', mod: 'ct', cost: 140, def: 'Tidak tampak kelainan.' },
  mri: { name: 'MRI (kepala / spinal)', grp: 'Rujukan (tidak tersedia di sini)', room: 'rad', tier: 2, need: 'rujukan', cost: 0, def: 'Hanya tersedia di RS rujukan.' },
  endoskopi: { name: 'Endoskopi / kolonoskopi', grp: 'Rujukan (tidak tersedia di sini)', room: 'rad', tier: 2, need: 'rujukan', cost: 0, def: 'Hanya tersedia di RS rujukan.' },
  echo: { name: 'Ekokardiografi', grp: 'Rujukan (tidak tersedia di sini)', room: 'rad', tier: 2, need: 'rujukan', cost: 0, def: 'Hanya tersedia di RS rujukan.' },
  biopsi: { name: 'Biopsi & histopatologi', grp: 'Rujukan (tidak tersedia di sini)', room: 'lab', tier: 2, need: 'rujukan', cost: 0, def: 'Hanya tersedia di RS rujukan.' },
};

/**
 * Formularium (id = id obat MedPro). [nama tampilan, sediaan singkat, kategori]
 * Obat program "kdt" dipetakan ke rifampisin+isoniazid+pirazinamid+etambutol MedPro.
 */
const MED_CATS = {
  analgesik: 'Analgesik & antipiretik',
  antibiotik: 'Antibiotik',
  antiinfeksi: 'Antivirus, antimalaria, anti-TB & lainnya',
  napas: 'Saluran napas',
  alergi: 'Antihistamin & anafilaksis',
  steroid: 'Kortikosteroid',
  cerna: 'Saluran cerna',
  kardio: 'Kardiovaskular',
  endokrin: 'Endokrin, metabolik & urologi',
  saraf: 'Saraf & vertigo',
  cairan: 'Cairan, elektrolit & anestesi lokal',
  topikal: 'Kulit (topikal)',
  matatht: 'Mata & THT',
  vitamin: 'Vitamin & mineral',
  vaksin: 'Vaksin & imunoglobulin',
};
const MED_DRUGS = {
  paracetamol: ['Paracetamol', 'tab 500 mg / sirup', 'analgesik'],
  ibuprofen: ['Ibuprofen', 'tab 400 mg / susp', 'analgesik'],
  mefenamat: ['Asam mefenamat', 'tab 500 mg', 'analgesik'],
  naproksen: ['Naproksen', 'tab 500 mg', 'analgesik'],
  diklofenak: ['Natrium diklofenak', 'tab 50 mg / inj', 'analgesik'],
  meloksikam: ['Meloksikam', 'tab 15 mg', 'analgesik'],
  piroksikam: ['Piroksikam', 'kaps 20 mg', 'analgesik'],
  ketorolak: ['Ketorolak', 'inj 30 mg/mL', 'analgesik'],
  metamizol: ['Metamizol', 'tab 500 mg / inj', 'analgesik'],
  tramadol: ['Tramadol', 'kaps 50 mg / inj', 'analgesik'],
  morfin: ['Morfin', 'inj 10 mg/mL', 'analgesik'],
  amoksisilin: ['Amoksisilin', 'kaps 500 mg / sirup', 'antibiotik'],
  amoksiklav: ['Amoksisilin-klavulanat', 'tab 625 mg', 'antibiotik'],
  sefadroksil: ['Sefadroksil', 'kaps 500 mg', 'antibiotik'],
  sefiksim: ['Sefiksim', 'kaps 200 mg', 'antibiotik'],
  seftriakson: ['Seftriakson', 'inj 1 g', 'antibiotik'],
  sefazolin: ['Sefazolin', 'inj 1 g', 'antibiotik'],
  azitromisin: ['Azitromisin', 'tab 500 mg', 'antibiotik'],
  eritromisin: ['Eritromisin', 'tab 500 mg', 'antibiotik'],
  doksisiklin: ['Doksisiklin', 'kaps 100 mg', 'antibiotik'],
  kotrimoksazol: ['Kotrimoksazol', 'tab 480/960 mg', 'antibiotik'],
  siprofloksasin: ['Siprofloksasin', 'tab 500 mg', 'antibiotik'],
  levofloksasin: ['Levofloksasin', 'tab 500 mg', 'antibiotik'],
  metronidazol: ['Metronidazol', 'tab 500 mg / infus', 'antibiotik'],
  kloramfenikol: ['Kloramfenikol', 'kaps 500 mg', 'antibiotik'],
  tiamfenikol: ['Tiamfenikol', 'kaps 500 mg', 'antibiotik'],
  nitrofurantoin: ['Nitrofurantoin', 'kaps 100 mg', 'antibiotik'],
  gentamisin: ['Gentamisin', 'inj 80 mg', 'antibiotik'],
  asiklovir: ['Asiklovir', 'tab 400 mg / susp', 'antiinfeksi'],
  oseltamivir: ['Oseltamivir', 'kaps 75 mg', 'antiinfeksi'],
  dhp: ['DHP (dihidroartemisinin-piperakuin)', 'tab 40/320 mg', 'antiinfeksi'],
  primakuin: ['Primakuin', 'tab 15 mg', 'antiinfeksi'],
  kina: ['Kina', 'tab 200 mg', 'antiinfeksi'],
  artesunat: ['Artesunat', 'inj 60 mg', 'antiinfeksi'],
  kdt: ['KDT OAT 4FDC (RHZE)', 'tab', 'antiinfeksi'],
  albendazol: ['Albendazol', 'tab 400 mg', 'antiinfeksi'],
  griseofulvin: ['Griseofulvin', 'tab 500 mg', 'antiinfeksi'],
  salbutamol: ['Salbutamol', 'nebul 2,5 mg / MDI', 'napas'],
  ipratropium: ['Ipratropium bromida', 'nebul', 'napas'],
  budesonid: ['Budesonid', 'nebul', 'napas'],
  budform: ['Budesonid-formoterol', 'turbuhaler', 'napas'],
  ambroksol: ['Ambroksol', 'tab 30 mg / sirup', 'napas'],
  nac: ['N-asetilsistein', 'kaps 200 mg', 'napas'],
  dekstrometorfan: ['Dekstrometorfan', 'tab 15 mg', 'napas'],
  setirizin: ['Setirizin', 'tab 10 mg', 'alergi'],
  loratadin: ['Loratadin', 'tab 10 mg', 'alergi'],
  ctm: ['Klorfeniramin maleat (CTM)', 'tab 4 mg', 'alergi'],
  difenhidramin: ['Difenhidramin', 'inj 10 mg/mL', 'alergi'],
  epinefrin: ['Epinefrin (adrenalin)', 'amp 1 mg/mL', 'alergi'],
  deksametason: ['Deksametason', 'tab / inj 5 mg', 'steroid'],
  prednison: ['Prednison', 'tab 5 mg', 'steroid'],
  metilprednisolon: ['Metilprednisolon', 'tab / inj 125 mg', 'steroid'],
  hidrokortison: ['Hidrokortison', 'inj 100 mg', 'steroid'],
  omeprazol: ['Omeprazol', 'kaps 20 mg', 'cerna'],
  lansoprazol: ['Lansoprazol', 'kaps 30 mg', 'cerna'],
  famotidin: ['Famotidin', 'tab 20 mg', 'cerna'],
  antasida: ['Antasida doen', 'tab kunyah / susp', 'cerna'],
  sukralfat: ['Sukralfat', 'susp 500 mg/5 mL', 'cerna'],
  domperidon: ['Domperidon', 'tab 10 mg', 'cerna'],
  metoklopramid: ['Metoklopramid', 'tab 10 mg / inj', 'cerna'],
  ondansetron: ['Ondansetron', 'tab 4 mg / inj', 'cerna'],
  oralit: ['Oralit', 'sachet 200 mL', 'cerna'],
  zinc: ['Zinc', 'tab dispersibel 20 mg', 'cerna'],
  loperamid: ['Loperamid', 'tab 2 mg', 'cerna'],
  bisakodil: ['Bisakodil', 'tab 5 mg', 'cerna'],
  laktulosa: ['Laktulosa', 'sirup', 'cerna'],
  hiosin: ['Hiosin butilbromida', 'tab 10 mg / inj', 'cerna'],
  amlodipin: ['Amlodipin', 'tab 5/10 mg', 'kardio'],
  nifedipin: ['Nifedipin', 'tab 10 mg', 'kardio'],
  kaptopril: ['Kaptopril', 'tab 25 mg', 'kardio'],
  ramipril: ['Ramipril', 'tab 5 mg', 'kardio'],
  kandesartan: ['Kandesartan', 'tab 8 mg', 'kardio'],
  losartan: ['Losartan', 'tab 50 mg', 'kardio'],
  hct: ['Hidroklorotiazid', 'tab 25 mg', 'kardio'],
  bisoprolol: ['Bisoprolol', 'tab 5 mg', 'kardio'],
  propranolol: ['Propranolol', 'tab 10 mg', 'kardio'],
  furosemid: ['Furosemid', 'tab 40 mg / inj', 'kardio'],
  isdn: ['Isosorbid dinitrat (ISDN)', 'tab SL 5 mg', 'kardio'],
  aspirin: ['Asam asetilsalisilat (aspirin)', 'tab 80/100 mg', 'kardio'],
  klopidogrel: ['Klopidogrel', 'tab 75 mg', 'kardio'],
  heparin: ['Heparin', 'inj 5.000 IU/mL', 'kardio'],
  enoksaparin: ['Enoksaparin', 'inj 60 mg', 'kardio'],
  streptokinase: ['Streptokinase', 'vial 1,5 juta IU', 'kardio'],
  atorvastatin: ['Atorvastatin', 'tab 20/40 mg', 'kardio'],
  simvastatin: ['Simvastatin', 'tab 20 mg', 'kardio'],
  metformin: ['Metformin', 'tab 500 mg', 'endokrin'],
  glibenklamid: ['Glibenklamid', 'tab 5 mg', 'endokrin'],
  glimepirid: ['Glimepirid', 'tab 2 mg', 'endokrin'],
  insulin: ['Insulin reguler', 'vial 100 IU/mL', 'endokrin'],
  dekstrosa: ['Dekstrosa 40% / 10%', 'inj / infus', 'endokrin'],
  allopurinol: ['Allopurinol', 'tab 100 mg', 'endokrin'],
  kolkisin: ['Kolkisin', 'tab 0,5 mg', 'endokrin'],
  tamsulosin: ['Tamsulosin', 'kaps 0,4 mg', 'endokrin'],
  diazepam: ['Diazepam', 'rektal 5/10 mg / inj', 'saraf'],
  fenitoin: ['Fenitoin', 'inj 50 mg/mL', 'saraf'],
  fenobarbital: ['Fenobarbital', 'tab 30 mg / inj', 'saraf'],
  betahistin: ['Betahistin', 'tab 6 mg', 'saraf'],
  dimenhidrinat: ['Dimenhidrinat', 'tab 50 mg', 'saraf'],
  flunarizin: ['Flunarizin', 'kaps 5 mg', 'saraf'],
  amitriptilin: ['Amitriptilin', 'tab 25 mg', 'saraf'],
  gabapentin: ['Gabapentin', 'kaps 300 mg', 'saraf'],
  nacl: ['NaCl 0,9%', 'infus 500 mL', 'cairan'],
  rl: ['Ringer laktat', 'infus 500 mL', 'cairan'],
  kcl: ['KCl 7,46%', 'fl. 25 mL', 'cairan'],
  natbik: ['Natrium bikarbonat 8,4%', 'inj', 'cairan'],
  traneksamat: ['Asam traneksamat', 'inj 500 mg', 'cairan'],
  lidokain: ['Lidokain 2%', 'amp (anestesi lokal)', 'cairan'],
  permetrin: ['Permetrin krim 5%', 'tube 30 g', 'topikal'],
  mikonazol: ['Mikonazol krim 2%', 'tube 10 g', 'topikal'],
  ketokonazol: ['Ketokonazol krim 2%', 'tube 10 g', 'topikal'],
  klotrimazol: ['Klotrimazol krim 1%', 'tube 10 g', 'topikal'],
  terbinafintop: ['Terbinafin krim 1%', 'tube 10 g', 'topikal'],
  asiklovirkrim: ['Asiklovir krim 5%', 'tube 5 g', 'topikal'],
  hidrokortisontop: ['Hidrokortison krim 2,5%', 'tube 5 g', 'topikal'],
  betametason: ['Betametason valerat krim 0,1%', 'tube 5 g', 'topikal'],
  kalamin: ['Kalamin losio', 'botol 60 mL', 'topikal'],
  asamsalisilat: ['Bedak salisil 2%', 'fl.', 'topikal'],
  mupirosin: ['Mupirosin salep 2%', 'tube 5 g', 'topikal'],
  silversulfadiazin: ['Silver sulfadiazin krim 1%', 'pot 25 g', 'topikal'],
  povidoniodin: ['Povidon iodin 10%', 'larutan', 'topikal'],
  kloramfenikoltm: ['Kloramfenikol tetes/salep mata', '0,5% / 1%', 'matatht'],
  gentamisintm: ['Gentamisin tetes mata 0,3%', 'fl. 5 mL', 'matatht'],
  levofloksasintm: ['Levofloksasin tetes mata 0,5%', 'fl. 5 mL', 'matatht'],
  prednisolontm: ['Prednisolon tetes mata 1%', 'fl. 5 mL', 'matatht'],
  airmata: ['Air mata buatan', 'tetes mata', 'matatht'],
  ofloksasin: ['Ofloksasin tetes telinga 0,3%', 'fl. 5 mL', 'matatht'],
  oksimetazolin: ['Oksimetazolin semprot hidung', '0,05%', 'matatht'],
  nasalsalin: ['NaCl 0,9% semprot hidung', 'fl.', 'matatht'],
  sulfasferosus: ['Sulfas ferosus', 'tab 300 mg', 'vitamin'],
  asamfolat: ['Asam folat', 'tab 1 mg', 'vitamin'],
  vitc: ['Vitamin C', 'tab 250 mg', 'vitamin'],
  bkompleks: ['Vitamin B kompleks', 'tab', 'vitamin'],
  vitb12: ['Vitamin B12', 'tab / inj', 'vitamin'],
  piridoksin: ['Vitamin B6 (piridoksin)', 'tab 10 mg', 'vitamin'],
  kalsium: ['Kalsium karbonat', 'tab 500 mg', 'vitamin'],
  vaksintd: ['Vaksin Td (toksoid tetanus-difteri)', 'inj 0,5 mL', 'vaksin'],
  tetanusig: ['Imunoglobulin tetanus (HTIG)', 'inj 250 IU', 'vaksin'],
};
/** Pemetaan obat kombinasi game → id MedPro. */
const MED_DRUG_MAP = { kdt: ['rifampisin', 'isoniazid', 'pirazinamid', 'etambutol'] };

/** Tindakan medis / non-farmakologis. */
/**
 * Tindakan: [nama, keterangan, tautan MedPro]. Tautan "p:<id>" = prosedur MedPro (openProc),
 * "g:<halaman>" = halaman MedPro (navigate).
 */
const MED_PROCS = {
  o2: ['Oksigen (nasal kanul / masker)', 'Terapi O₂, target SpO₂ sesuai kondisi.', 'g:mventilator'],
  iv: ['Pasang akses IV / infus', 'Jalur intravena untuk cairan & obat.', 'p:infus'],
  monitor: ['Monitor EKG & tanda vital kontinu', 'Pemantauan ketat di IGD.', 'g:mlayar'],
  jalan_napas: ['Bebaskan jalan napas', 'Head tilt–chin lift, suction, alat bantu napas.', 'g:mgadar'],
  posisi: ['Atur posisi pasien', 'Baring tungkai diangkat / semi-Fowler / miring stabil / kepala 30°.'],
  tepid: ['Kompres hangat (tepid sponging)', 'Membantu menurunkan suhu tubuh.'],
  kompres: ['Kompres dingin & elevasi (RICE)', 'Untuk cedera jaringan lunak & bengkak akut.'],
  hecting: ['Irigasi, debridemen & jahit luka', 'Penutupan luka primer (hecting).', 'p:jahit'],
  anestesi_lokal: ['Anestesi lokal (infiltrasi / blok digital)', 'Lidokain sebelum tindakan kecil.', 'p:anestesi'],
  rawat_luka: ['Rawat luka & balut steril', 'Pembersihan dan penutupan luka.'],
  insisi_abses: ['Insisi & drainase abses', 'Evakuasi pus, irigasi, tampon/drain bila perlu.', 'p:abses'],
  ekstraksi_kuku: ['Ekstraksi kuku (parsial)', 'Untuk kuku tumbuh ke dalam yang berulang/terinfeksi.', 'p:kuku'],
  sirkumsisi: ['Sirkumsisi', 'Atas indikasi medis (fimosis, balanitis berulang).', 'p:sirkumsisi'],
  bidai: ['Pasang bidai / imobilisasi', 'Imobilisasi melewati dua sendi.', 'p:bidai'],
  reposisi: ['Reposisi tertutup', 'Reduksi dislokasi/fraktur sederhana sesuai kompetensi.'],
  tekan_hidung: ['Tekan cuping hidung 10–15 menit', 'Posisi duduk condong ke depan.'],
  tampon: ['Tampon hidung anterior', 'Tampon dengan vasokonstriktor bila tekanan gagal.', 'p:tampon'],
  serumen: ['Ekstraksi serumen / irigasi telinga', 'Kait serumen atau irigasi air hangat.', 'p:serumen'],
  benda_asing: ['Ekstraksi benda asing (mata/telinga/hidung)', 'Dengan alat yang sesuai; hindari mendorong lebih dalam.'],
  irigasi: ['Irigasi mata / luka (NaCl 0,9%)', 'Bilas bahan kimia/kotoran minimal 15–30 menit.'],
  epley: ['Manuver Epley', 'Reposisi kanalit (kanal semisirkularis posterior).', 'g:mvertigo'],
  nebul: ['Nebulisasi', 'Inhalasi bronkodilator/obat lewat nebulizer.', 'p:nebul'],
  injeksi: ['Injeksi IM / IV / SC', 'Pemberian obat parenteral sesuai indikasi.', 'p:injeksi'],
  puasa: ['Puasakan pasien (NPO)', 'Persiapan kemungkinan operasi.'],
  kateter: ['Pasang kateter urin', 'Pantau diuresis / retensi urin.', 'p:kateter'],
  ngt: ['Pasang NGT', 'Dekompresi lambung / nutrisi enteral.', 'p:ngt'],
  bilas_lambung: ['Bilas lambung', 'Hanya untuk keracunan tertentu < 1 jam.', 'g:medtox'],
  intubasi: ['Intubasi endotrakeal', 'Jalan napas definitif pada gagal napas/GCS ≤ 8.', 'p:intubasi'],
  dekompresi: ['Dekompresi jarum toraks', 'Tension pneumotoraks — sebelum WSD.', 'p:needle'],
  wsd: ['Pasang WSD (chest tube)', 'Drainase rongga pleura (darah/udara/pus).', 'p:wsd'],
  pungsi_lumbal: ['Pungsi lumbal', 'Ambil LCS untuk analisis (singkirkan TIK tinggi dulu).', 'p:lp'],
  rjp: ['RJP & defibrilasi (AED)', 'Kompresi 100–120x/menit, kedalaman 5–6 cm, kejut bila VF/VT tanpa nadi.', 'p:rjp'],
  resus_neo: ['Resusitasi neonatus', 'Langkah awal, VTP, kompresi dada sesuai algoritme.', 'p:resus-neo'],
  persalinan: ['Pertolongan persalinan normal (APN)', 'Asuhan persalinan normal, manajemen aktif kala III.', 'g:mobstetri'],
  konseling: ['Konseling & psikoedukasi', 'Dukungan psikososial, edukasi terstruktur, rencana tindak lanjut.', 'g:mjiwa'],
  visum: ['Pemeriksaan & dokumentasi visum', 'Deskripsi luka rinci untuk visum et repertum.', 'g:mvisum'],
};

const MED_DISPO = {
  pulang: { name: 'Pulang (rawat jalan)', icon: 'house', desc: 'Pasien pulang dengan resep, edukasi & jadwal kontrol.' },
  inap: { name: 'Rawat inap', icon: 'bed', desc: 'Pasien dirawat di bangsal untuk observasi/terapi lanjut.' },
  rujuk: { name: 'Rujuk ke RS/spesialis', icon: 'siren', desc: 'Stabilisasi lalu rujuk ke fasilitas yang lebih lengkap.' },
  jenazah: { name: 'Serahkan ke kamar jenazah', icon: 'note', desc: 'Nyatakan meninggal, buat surat kematian/visum sesuai prosedur.', dead: true },
};

/** Tujuan rujukan (spesialis). */
const MED_SPES = {
  'Sp.PD': 'Penyakit dalam', 'Sp.A': 'Anak', 'Sp.B': 'Bedah', 'Sp.OG': 'Obstetri & ginekologi', 'Sp.N': 'Neurologi', 'Sp.BS': 'Bedah saraf',
  'Sp.OT': 'Ortopedi & traumatologi', 'Sp.U': 'Urologi', 'Sp.JP': 'Jantung & pembuluh darah', 'Sp.P': 'Pulmonologi', 'Sp.M': 'Mata',
  'Sp.THT-BKL': 'THT-BKL', 'Sp.DVE': 'Dermatologi & venereologi', 'Sp.KJ': 'Kedokteran jiwa', 'Sp.FM': 'Forensik & medikolegal', 'drg/Sp.BM': 'Gigi & bedah mulut',
};

/** Sistem organ (id = sistem penyakit MedPro). */
const MED_SYS = {
  respirasi: 'Respirasi', kardio: 'Kardiovaskular', gi: 'Gastrointestinal', hemato: 'Hemato-imun & infeksi', endokrin: 'Endokrin & metabolik',
  ginjal: 'Ginjal & saluran kemih', reproduksi: 'Reproduksi & obstetri', saraf: 'Saraf', psikiatri: 'Psikiatri', indra: 'Mata & THT',
  kulit: 'Kulit', muskulo: 'Muskuloskeletal', forensik: 'Forensik',
};
const MED_LEVELS = {
  '4A': { name: 'SKDI 4A', desc: 'Diagnosis & tata laksana tuntas', col: '#16a34a' },
  '3A': { name: 'SKDI 3A', desc: 'Terapi awal lalu rujuk (bukan gawat darurat)', col: '#d97706' },
  '3B': { name: 'SKDI 3B', desc: 'Terapi awal kegawatan lalu rujuk', col: '#dc2626' },
};

const FAC_TIERS = [
  { id: 'pratama', name: 'Klinik Pratama', short: 'KLINIK', sign: 'KLINIK' },
  { id: 'puskesmas', name: 'Puskesmas', short: 'PUSKESMAS', sign: 'PUSKESMAS' },
  { id: 'rs', name: 'Rumah Sakit', short: 'RUMAH SAKIT', sign: 'RUMAH SAKIT' },
];

const GRADES = [
  { g: 'S', min: 90, mult: 1.4, rep: 4, col: '#c07ae8', text: 'Luar biasa!' },
  { g: 'A', min: 80, mult: 1.2, rep: 3, col: '#5fcf62', text: 'Sangat baik' },
  { g: 'B', min: 65, mult: 1.0, rep: 1, col: '#5aa7ee', text: 'Baik' },
  { g: 'C', min: 50, mult: 0.75, rep: 0, col: '#f39a3d', text: 'Cukup' },
  { g: 'D', min: 0, mult: 0.5, rep: -2, col: '#e5484d', text: 'Perlu belajar lagi' },
];
function gradeOf(score) {
  for (const g of GRADES) if (score >= g.min) return g;
  return GRADES[GRADES.length - 1];
}

/* ---------- Pembantu data medis ---------- */
function medDrugName(id) {
  const d = MED_DRUGS[id];
  return d ? d[0] : id;
}
function medProcName(id) {
  const p = MED_PROCS[id];
  return p ? p[0] : id;
}
/** Nama + ICD dari string opsi diagnosis "Nama (ICD)". */
function medSplitDx(s) {
  const m = /^(.*)\s\(([^()]*)\)\s*$/.exec(s);
  return m ? { name: m[1], icd: m[2] } : { name: s, icd: '' };
}
