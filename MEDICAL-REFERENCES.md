<!-- resep-studio -->
# Rujukan Resep Studio

Label obat resmi FDA untuk 64 obat, dibaca 23 Desember 2026 lewat openFDA dan DailyMed. Alamat, tanggal label, dan sitasinya ada di `src/label-fda.ts` dan di halaman Pusat referensi. Pada 13 label, tanggal dan nomor pengenalnya tidak terbaca dan ditulis begitu.

Yang diisi ke database hanya kolom yang kosong, dan selalu berakhir dengan "(label FDA)".

Sumber penyakit yang dibaca langsung pada tanggal yang sama: AAOS OrthoInfo (stenosis lumbal, rotator cuff, epikondilitis, jari pelatuk, ACL, fasiitis plantaris), NIAMS (fibromialgia), Office on Women's Health (PMS), dan NIDDK (konstipasi). Untuk pencegahan: 13 lembar fakta WHO (PPOK, penyakit kardiovaskular, epilepsi, luka bakar, tenggelam, sepsis, preeklamsia, kelahiran preterm, botulisme, bunuh diri, jatuh, tuberkulosis, diabetes) dan 4 halaman NIDDK (batu ginjal, pankreatitis, batu empedu, perdarahan saluran cerna). Lembar WHO tentang gigitan ular dibaca tetapi tidak dipakai karena tidak memuat pertolongan pertama. Halaman NINDS tentang carpal tunnel dan halaman WHO tentang perdarahan postpartum gagal dibuka.
<!-- /resep-studio -->

# Rujukan medis fitur 9.0

78 rujukan tercatat di `src/f9/rujuk.ts` dan tampil di halaman yang memakainya. Rujukan versi lama ada di `MEDICAL-CONTENT-REVIEW.md` dan di tiap kalkulator.

Tahun-tahun pada Mesin waktu kedokteran (69) ditulis dari pengetahuan umum dan masih perlu dicocokkan satu per satu.

- **Isi dicocokkan**: 6
- **Identitas dan sebagian isi dicocokkan**: 10
- **Belum dicocokkan daring**: 62

| Rujukan | Status | Catatan | Dipakai di |
|---|---|---|---|
| [Royal College of Physicians. National Early Warning Score (NEWS) 2 (2017)](https://www.rcp.ac.uk/improving-care/resources/national-early-warning-score-news-2/) | Belum dicocokkan daring | Untuk usia 16 tahun ke atas, tidak untuk ibu hamil | data atau keterangan |
| [World Health Organization. Updated guideline: paediatric emergency triage, assessment and treatment. Geneva: WHO (2016)](https://www.who.int/publications/i/item/9789241510219) | Identitas dan sebagian isi dicocokkan | Tanda kegawatan A, B, C dicocokkan lewat ringkasan bagan triase; bab lengkap belum dibaca ulang | data atau keterangan |
| [World Health Organization. Integrated Management of Childhood Illness: chart booklet (2014)](https://www.who.int/publications/m/item/integrated-management-of-childhood-illness---chart-booklet-(march-2014)) | Belum dicocokkan daring | Di Indonesia: Buku Bagan MTBS Kemenkes | data atau keterangan |
| [World Health Organization, UNFPA, UNICEF, World Bank. Pregnancy, childbirth, postpartum and newborn care: a guide for essential practice, 3rd ed. (2015)](https://www.who.int/publications/i/item/9789241549356) | Belum dicocokkan daring | – | data atau keterangan |
| [Do TP, dkk. Red and orange flags for secondary headaches in clinical practice: SNNOOP10 list. Neurology 2019;92(3):134–144 (2019)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6340385) | Identitas dan sebagian isi dicocokkan | Daftar butir dicocokkan dengan abstrak | data atau keterangan |
| [Newgard CD, dkk. National guideline for the field triage of injured patients: Recommendations of the National Expert Panel on Field Triage, 2021. J Trauma Acute Care Surg 2022;93:e49–60 (2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9323557) | Isi dicocokkan | Kriteria merah dicocokkan dengan lembar resmi American College of Surgeons | data atau keterangan |
| [Australasian College for Emergency Medicine. Policy on the Australasian Triage Scale (P06), v5 (2023)](https://policy.acem.org.au/index.php/policies-menu/p06-policy-on-the-australasian-triage-scale) | Isi dicocokkan | Waktu tunggu maksimum dan ambang kinerja dicocokkan | triase |
| [Australian Commission on Safety and Quality in Health Care / ACEM. Emergency Triage Education Kit: Australasian Triage Scale, descriptors for categories (2024)](https://www.safetyandquality.gov.au/sites/default/files/2024-04/emergency_triage_education_kit_-_australasian_triage_scale_-_descriptors_for_categories.pdf) | Isi dicocokkan | Deskriptor kelima kategori dan waktu responsnya dicocokkan; sumbernya menyebut deskriptor hanya indikatif | triase |
| [NICE. Low back pain and sciatica in over 16s (NG59) dan CKS Sciatica: tanda bahaya sindrom kauda ekuina (2020)](https://www.nice.org.uk/guidance/ng59) | Belum dicocokkan daring | – | data atau keterangan |
| [NICE. Meningitis (bacterial) and meningococcal disease: recognition, diagnosis and management (NG240) (2024)](https://www.nice.org.uk/guidance/ng240) | Belum dicocokkan daring | – | data atau keterangan |
| [Byrne RA, dkk. 2023 ESC Guidelines for the management of acute coronary syndromes. Eur Heart J 2023;44:3720–826 (2023)](https://doi.org/10.1093/eurheartj/ehad191) | Belum dicocokkan daring | – | data atau keterangan |
| [Evans L, dkk. Surviving Sepsis Campaign: international guidelines for management of sepsis and septic shock 2021. Intensive Care Med 2021;47:1181–247 (2021)](https://doi.org/10.1007/s00134-021-06506-y) | Belum dicocokkan daring | – | data atau keterangan |
| [Cardona V, dkk. World Allergy Organization anaphylaxis guidance 2020. World Allergy Organ J 2020;13:100472 (2020)](https://doi.org/10.1016/j.waojou.2020.100472) | Belum dicocokkan daring | – | data atau keterangan |
| [World Health Organization. Dengue: guidelines for diagnosis, treatment, prevention and control (2009)](https://www.who.int/publications/i/item/9789241547871) | Belum dicocokkan daring | Tanda bahaya (warning signs) dengue | data atau keterangan |
| [Powers WJ, dkk. Guidelines for the early management of patients with acute ischemic stroke: 2019 update. Stroke 2019;50:e344–418 (2019)](https://doi.org/10.1161/STR.0000000000000211) | Belum dicocokkan daring | – | data atau keterangan |
| [World Health Organization. The selection and use of essential medicines, 2025: WHO AWaRe (Access, Watch, Reserve) classification of antibiotics for evaluation and monitoring of use (2025)](https://www.who.int/publications/i/item/B09489) | Identitas dan sebagian isi dicocokkan | Keberadaan daftar 2025 dan definisinya dikonfirmasi; kategori tiap obat belum dicocokkan dengan lembar kerjanya | obataman |
| [EUCAST. Expected resistant phenotypes, version 1.2 (2023)](https://eucast.org/expert_rules_and_expected_phenotypes/expected_phenotypes) | Identitas dan sebagian isi dicocokkan | Definisi dan versi dikonfirmasi; tabel per spesies dibaca sebagian | obataman |
| Pengetahuan klinis umum; sumber primer untuk butir ini belum dicocokkan (2026) | Belum dicocokkan daring | – | data atau keterangan |
| [American Heart Association. Adult Cardiac Arrest Algorithm (VF/pVT/Asystole/PEA) (2025)](https://cpr.heart.org/-/media/CPR-Files/CPR-Guidelines-Files/2025-Algorithms/Algorithm-ACLS-CA-250527.pdf?sc_lang=en) | Isi dicocokkan | Urutan, dosis epinefrin, amiodaron, lidokain, laju kompresi, dan daftar penyebab dicocokkan | resus |
| Salter RB, Harris WR. Injuries involving the epiphyseal plate. J Bone Joint Surg Am 1963;45:587–622 (1963) | Belum dicocokkan daring | – | data atau keterangan |
| Gustilo RB, Anderson JT. Prevention of infection in the treatment of one thousand and twenty-five open fractures of long bones. J Bone Joint Surg Am 1976;58:453–8 (1976) | Belum dicocokkan daring | – | data atau keterangan |
| Garden RS. Low-angle fixation in fractures of the femoral neck. J Bone Joint Surg Br 1961;43:647–63 (1961) | Belum dicocokkan daring | – | data atau keterangan |
| Denis F. The three column spine and its significance in the classification of acute thoracolumbar spinal injuries. Spine 1983;8:817–31 (1983) | Belum dicocokkan daring | – | data atau keterangan |
| Meinberg EG, dkk. Fracture and Dislocation Classification Compendium 2018. J Orthop Trauma 2018;32(Suppl 1):S1–170 (2018) | Belum dicocokkan daring | – | data atau keterangan |
| Dower GE, Machado HB, Osborne JA. On deriving the electrocardiogram from vectorcardiographic leads. Clin Cardiol 1980;3:87–95 (1980) | Belum dicocokkan daring | – | sim12 |
| Thygesen K, dkk. Fourth Universal Definition of Myocardial Infarction (2018). Circulation 2018;138:e618–e651 (2018) | Belum dicocokkan daring | – | sim12 |
| Surawicz B, dkk. AHA/ACCF/HRS recommendations for the standardization and interpretation of the electrocardiogram, part III: intraventricular conduction disturbances. Circulation 2009;119:e235–e240 (2009) | Belum dicocokkan daring | – | sim12 |
| Rautaharju PM, dkk. AHA/ACCF/HRS recommendations for the standardization and interpretation of the electrocardiogram, part IV: ST segment, T and U waves, and QT interval. Circulation 2009;119:e241–e250 (2009) | Belum dicocokkan daring | – | sim12 |
| Hall JE, Hall ME. Guyton and Hall Textbook of Medical Physiology, edisi 14. Elsevier 2021 (2021) | Belum dicocokkan daring | – | data atau keterangan |
| Katzung BG, Vanderah TW. Basic and Clinical Pharmacology, edisi 15. McGraw-Hill 2021 (2021) | Belum dicocokkan daring | – | data atau keterangan |
| Global Initiative for Asthma. Global strategy for asthma management and prevention, 2024 (2024) | Belum dicocokkan daring | – | data atau keterangan |
| McDonagh TA, dkk. 2021 ESC Guidelines for the diagnosis and treatment of acute and chronic heart failure. Eur Heart J 2021;42:3599–3726 (2021) | Belum dicocokkan daring | – | data atau keterangan |
| Umpierrez GE, dkk. Hyperglycemic crises in adults with diabetes: a consensus report. Diabetes Care 2024;47:1257–1275 (2024) | Belum dicocokkan daring | – | data atau keterangan |
| World Health Organization. The treatment of diarrhoea: a manual for physicians and other senior health workers. WHO 2005 (2005) | Belum dicocokkan daring | – | data atau keterangan |
| European Association for the Study of the Liver. EASL Clinical Practice Guidelines for the management of patients with decompensated cirrhosis. J Hepatol 2018;69:406–460 (2018) | Belum dicocokkan daring | – | data atau keterangan |
| Gestational hypertension and preeclampsia: ACOG Practice Bulletin 222. Obstet Gynecol 2020;135:e237–e260 (2020) | Belum dicocokkan daring | – | data atau keterangan |
| KDIGO 2021 Clinical Practice Guideline for the Management of Glomerular Diseases. Kidney Int 2021;100(4S):S1–S276 (2021) | Belum dicocokkan daring | – | data atau keterangan |
| KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease. Kidney Int 2024;105(4S):S117–S314 (2024) | Belum dicocokkan daring | – | data atau keterangan |
| World Health Organization. Dengue: guidelines for diagnosis, treatment, prevention and control. WHO 2009 (2009) | Belum dicocokkan daring | – | data atau keterangan |
| West JB, Luks AM. West's Respiratory Physiology, edisi 11. Wolters Kluwer 2020 (2020) | Belum dicocokkan daring | – | data atau keterangan |
| Nathan DM, dkk. Translating the A1C assay into estimated average glucose values. Diabetes Care 2008;31:1473–8 (2008) | Belum dicocokkan daring | – | data atau keterangan |
| Simerville JA, Maxted WC, Pahira JJ. Urinalysis: a comprehensive review. Am Fam Physician 2005;71:1153–62 (2005) | Belum dicocokkan daring | – | labvirtual, urin |
| Palmer L, dkk. ICSH recommendations for the standardization of nomenclature and grading of peripheral blood cell morphological features. Int J Lab Hematol 2015;37:287–303 (2015) | Belum dicocokkan daring | – | labvirtual |
| World Health Organization. Basic malaria microscopy, Part I: learner's guide, 2nd ed. (2010) | Belum dicocokkan daring | – | labvirtual |
| Mescher AL. Junqueira's Basic Histology: Text and Atlas (2021) | Belum dicocokkan daring | – | labvirtual |
| Kumar V, Abbas AK, Aster JC. Robbins & Cotran Pathologic Basis of Disease, 10th ed. (2021) | Belum dicocokkan daring | – | labvirtual |
| [Peraturan Menteri Kesehatan RI Nomor 19 Tahun 2024 tentang Penyelenggaraan Pusat Kesehatan Masyarakat (2024)](https://peraturan.bpk.go.id/Details/312837/permenkes-no-19-tahun-2024) | Identitas dan sebagian isi dicocokkan | Berlaku sejak 31 Desember 2024; mencabut Permenkes 43/2019 dan 44/2016 | data atau keterangan |
| [Keputusan Menteri Kesehatan Nomor HK.01.07/MENKES/1098/2024 tentang Jenis dan Jadwal Imunisasi Program (2024)](https://jdih.kemkes.go.id/storage/documents/pdfs/2024kepmenkes1098.pdf) | Isi dicocokkan | Tabel jadwal bayi, baduta, anak sekolah, dan imunisasi kejar dicocokkan | vaksin9 |
| [Keputusan Menteri Kesehatan Nomor HK.01.07/MENKES/35/2025 tentang Perubahan atas KMK HK.01.07/MENKES/1098/2024 (2025)](https://pasal.id/peraturan/permen/kepmenkes-hk-01-07-menkes-35-2025) | Identitas dan sebagian isi dicocokkan | Mengubah ketentuan HPV anak sekolah; naskah lengkap belum dibaca ulang | vaksin9 |
| [Peraturan Menteri Kesehatan RI Nomor 13 Tahun 2025 tentang Pengelolaan Sumber Daya Manusia Kesehatan (2025)](https://peraturan.bpk.go.id/Details/335214/permenkes-no-13-tahun-2025) | Identitas dan sebagian isi dicocokkan | Mencabut Permenkes 7/2022 tentang program internsip | data atau keterangan |
| [Keputusan Menteri Kesehatan Nomor HK.01.07/MENKES/594/2026 tentang Pedoman Penyelenggaraan Program Internsip Dokter dan Dokter Gigi (2026)](https://www.kemkes.go.id/eng/kemenkes-evaluasi-total-program-internsip-10564-dokter-jalani-skrining-kesehatan-menyeluruh) | Identitas dan sebagian isi dicocokkan | Keberadaan pedoman dikonfirmasi lewat rilis Kemenkes; ketentuannya baca langsung di naskah resmi | data atau keterangan |
| [Keputusan Menteri Kesehatan Nomor HK.01.07/MENKES/2015/2023 tentang Petunjuk Teknis Integrasi Pelayanan Kesehatan Primer (2023)](https://jdih.kemkes.go.id) | Identitas dan sebagian isi dicocokkan | – | data atau keterangan |
| Peraturan Menteri Kesehatan RI Nomor 2 Tahun 2020 tentang Standar Antropometri Anak (2020) | Belum dicocokkan daring | – | data atau keterangan |
| Peraturan Menteri Kesehatan RI Nomor 67 Tahun 2016 tentang Penanggulangan Tuberkulosis (2016) | Belum dicocokkan daring | Periksa pedoman teknis terbaru | data atau keterangan |
| Peraturan Menteri Kesehatan RI Nomor 71 Tahun 2015 tentang Penanggulangan Penyakit Tidak Menular (2015) | Belum dicocokkan daring | – | data atau keterangan |
| Peraturan Menteri Kesehatan RI Nomor 21 Tahun 2021 tentang pelayanan kesehatan masa sebelum hamil, masa hamil, persalinan, dan masa sesudah melahirkan (2021) | Belum dicocokkan daring | – | hamil |
| Peraturan Menteri Kesehatan RI Nomor 41 Tahun 2014 tentang Pedoman Gizi Seimbang (2014) | Belum dicocokkan daring | – | data atau keterangan |
| Peraturan Presiden RI Nomor 72 Tahun 2021 tentang Percepatan Penurunan Stunting (2021) | Belum dicocokkan daring | – | data atau keterangan |
| Peraturan Menteri Dalam Negeri Nomor 13 Tahun 2024 tentang Pos Pelayanan Terpadu (2024) | Belum dicocokkan daring | – | data atau keterangan |
| Peraturan Menteri Kesehatan RI Nomor 45 Tahun 2014 tentang Penyelenggaraan Surveilans Kesehatan (2014) | Belum dicocokkan daring | – | data atau keterangan |
| Peraturan Menteri Kesehatan RI Nomor 1501/MENKES/PER/X/2010 tentang jenis penyakit menular tertentu yang dapat menimbulkan wabah (2010) | Belum dicocokkan daring | – | data atau keterangan |
| Peraturan Menteri Kesehatan RI Nomor 2 Tahun 2023 tentang Kesehatan Lingkungan (2023) | Belum dicocokkan daring | – | data atau keterangan |
| [World Health Organization. ICD-10 Version:2019 (2019)](https://icd.who.int/browse10/2019/en) | Identitas dan sebagian isi dicocokkan | Judul kode dan blok; catatan inklusi dan eksklusi dibaca di peramban resmi WHO | icdpohon |
| [World Health Organization. WHO labour care guide: user's manual. Geneva: WHO (2020)](https://www.who.int/publications/i/item/9789240017566) | Isi dicocokkan | Batas waktu pembukaan 5–9 cm, kontraksi, dan denyut jantung janin dicocokkan dengan lembar resmi | partograf |
| Robinson HP, Fleming JE. A critical evaluation of sonar crown-rump length measurements. Br J Obstet Gynaecol 1975;82:702–10 (1975) | Belum dicocokkan daring | – | hamil |
| Hadlock FP, dkk. In utero analysis of fetal growth: a sonographic weight standard. Radiology 1991;181:129–33 (1991) | Belum dicocokkan daring | – | hamil |
| Institute of Medicine. Weight Gain During Pregnancy: Reexamining the Guidelines. Washington DC: National Academies Press (2009) | Belum dicocokkan daring | – | hamil |
| ACOG Committee Opinion No. 700: Methods for estimating the due date. Obstet Gynecol 2017;129:e150–4 (2017) | Belum dicocokkan daring | – | hamil |
| ACOG Practice Bulletin No. 222: Gestational hypertension and preeclampsia. Obstet Gynecol 2020;135:e237–60 (2020) | Belum dicocokkan daring | – | hamil |
| Sadler TW. Langman's Medical Embryology, 14th ed. (2019) | Belum dicocokkan daring | – | hamil |
| World Health Organization. The partograph: application of the WHO partograph in the management of labour. WHO/FHE/MSM/93.8 (1994) | Belum dicocokkan daring | Garis waspada 1 cm per jam, garis bertindak 4 jam di kanannya; versi modifikasi mulai dari pembukaan 4 cm | partograf |
| Schultz GS, Sibbald RG, Falanga V, et al. Wound bed preparation: a systematic approach to wound management. Wound Repair Regen;11(Suppl 1) (2003) | Belum dicocokkan daring | – | luka9 |
| EPUAP/NPIAP/PPPIA. Prevention and Treatment of Pressure Ulcers/Injuries: Clinical Practice Guideline (2019) | Belum dicocokkan daring | – | luka9 |
| Institute for Safe Medication Practices. Guidelines for Optimizing Safe Implementation and Use of Smart Infusion Pumps (2020) | Belum dicocokkan daring | – | pompa |
| Roberts JR, Custalow CB, Thomsen TW. Roberts and Hedges' Clinical Procedures in Emergency Medicine and Acute Care, 7th ed. (2019) | Belum dicocokkan daring | – | alatlas, jahit |
| [World Health Organization. WHO Surgical Safety Checklist (2009)](https://www.who.int/teams/integrated-health-services/patient-safety/research/safe-surgery) | Belum dicocokkan daring | – | data atau keterangan |
| Phillips N, Hornacky A. Berry & Kohn's Operating Room Technique, 14th ed. (2020) | Belum dicocokkan daring | – | alatlas |
| Teasdale G, Jennett B. Assessment of coma and impaired consciousness: a practical scale. Lancet 1974;2:81–4 (1974) | Belum dicocokkan daring | – | data atau keterangan |
