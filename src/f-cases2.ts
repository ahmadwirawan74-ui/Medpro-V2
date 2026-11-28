/**
 * MedPro 2.3 — 42 kasus klinis harian tambahan (total 71), ditambahkan ke rotasi `CASES`.
 * Rujukan pembahasan: PNPK & PPK Kemenkes, Buku Bagan MTBS, IDAI, POGI, PERKI/ESC, GINA 2024, GOLD 2025, ADA 2025,
 * WHO (TB, malaria, diare), ATLS 10, AHA 2020/2025, KDIGO, PERDOSKI, PERDAMI, PERHATI-KL, PPDGJ-III/DSM-5-TR.
 */
import { CASES } from "./f-g6c";

type Qz = { q: string; o: string[]; a: number; why: string };
const Q = (q: string, o: string[], a: number, why: string): Qz => ({ q, o, a, why });
const C = (id: string, sp: string, v: string, qs: Qz[], bahas: string, dz?: string) => ({ id, sp, v, qs, bahas, dz });

const MORE = [
	C("kad-b", "Endokrin / IGD", "Perempuan 19 tahun, DM tipe 1, muntah-muntah dan nyeri perut 1 hari, napas cepat dalam. GDS 486 mg/dL, pH 7,08, HCO₃ 8 mEq/L, keton urin +3, K 5,6 mEq/L.", [
		Q("Diagnosis?", ["Ketoasidosis diabetik berat", "Status hiperglikemik hiperosmolar", "Asidosis laktat", "Gastroenteritis akut"], 0, "Hiperglikemia + asidosis metabolik (pH < 7,0–7,24, HCO₃ < 10 = berat) + ketonemia/ketonuria = KAD."),
		Q("Langkah pertama tata laksana?", ["Cairan NaCl 0,9% 15–20 mL/kg pada jam pertama", "Insulin bolus 0,1 U/kg tanpa cairan", "Natrium bikarbonat", "Kalium IV 20 mEq/jam"], 0, "Resusitasi cairan dulu; insulin drip 0,1 U/kg/jam setelah K ≥ 3,3 mEq/L. Bikarbonat hanya bila pH < 6,9."),
	], `## Pembahasan
- Kalium: bila < 3,3 tunda insulin & koreksi; 3,3–5,2 tambahkan 20–30 mEq/L cairan; > 5,2 cek ulang tiap 2 jam
- Ganti ke dekstrosa 5% + NaCl 0,45% bila GD < 250 mg/dL sambil lanjut insulin sampai asidosis teratasi (anion gap normal)
- Cari pencetus: infeksi, insulin terhenti, infark`, "ketoasidosis"),
	C("hipoglikemia", "Endokrin / IGD", "Laki-laki 67 tahun dengan DM tipe 2 yang minum glibenklamid 2×5 mg ditemukan bicara melantur dan berkeringat dingin. GDS 38 mg/dL.", [
		Q("Tata laksana awal bila pasien masih bisa menelan?", ["15–20 g glukosa oral, cek ulang 15 menit", "Insulin drip", "Dekstrosa 40% 100 mL bolus cepat berulang", "Tunggu hasil HbA1c"], 0, "Aturan 15-15: 15–20 g karbohidrat cepat, cek GD 15 menit, ulangi bila < 70 mg/dL."),
		Q("Mengapa pasien perlu observasi lebih lama?", ["Sulfonilurea kerja panjang dapat menyebabkan hipoglikemia berulang", "Risiko KAD", "Metformin menyebabkan hipoglikemia", "Glukosa oral mudah memicu hiperkalemia"], 0, "Glibenklamid kerja panjang, terutama pada lansia & gangguan ginjal → hipoglikemia berulang hingga 24–72 jam; ganti obat."),
	], `## Pembahasan
- Tidak bisa menelan: dekstrosa 40% 25–50 mL IV (atau D10% 150–250 mL), lalu infus D10% bila akibat sulfonilurea; glukagon 1 mg IM bila tanpa akses IV
- Pilih gliklazid/DPP-4 pada lansia; edukasi tanda hipoglikemia`, "hipoglikemia"),
	C("asma-anak", "Pediatri / IGD", "Anak 7 tahun, riwayat asma, sesak sejak 6 jam, berbicara hanya dalam kata-kata, retraksi, mengi ekspirasi, SpO₂ 90%, RR 38 x/menit.", [
		Q("Derajat serangan?", ["Berat", "Ringan", "Sedang", "Mengancam jiwa (silent chest)"], 0, "Bicara kata-kata, retraksi jelas, SpO₂ < 92% → serangan berat."),
		Q("Tata laksana pertama?", ["O₂ + salbutamol inhalasi berulang (± ipratropium) + steroid sistemik", "Antibiotik amoksisilin", "Aminofilin bolus sebagai lini pertama", "Mukolitik"], 0, "SABA inhalasi tiap 20 menit dalam 1 jam, ipratropium pada serangan berat, prednison/metilprednisolon segera; O₂ target 94–98%."),
	], `## Pembahasan
- Silent chest, sianosis, penurunan kesadaran = mengancam jiwa → MgSO₄ IV, siapkan ICU
- Pulang: tingkatkan pengendali (ICS), rencana tindakan asma, cek teknik inhaler + spacer`, "asma"),
	C("bronkiolitis", "Pediatri", "Bayi 4 bulan, batuk pilek 3 hari lalu sesak, mengi & ronki halus difus, napas cuping hidung, RR 64 x/menit, SpO₂ 91%, minum berkurang setengah.", [
		Q("Diagnosis paling mungkin?", ["Bronkiolitis akut (RSV)", "Asma bronkial", "Pneumonia lobaris", "Aspirasi benda asing"], 0, "Bayi < 2 tahun, didahului ISPA, mengi/ronki difus, takipnea = bronkiolitis."),
		Q("Terapi yang terbukti bermanfaat?", ["Suportif: O₂ bila SpO₂ < 90–92%, cairan/nutrisi, suction hidung", "Salbutamol rutin", "Kortikosteroid sistemik", "Antibiotik empiris"], 0, "Bronkodilator, steroid, antibiotik tidak direkomendasikan rutin; NaCl 3% nebulisasi dipertimbangkan pada rawat inap."),
	], `## Pembahasan
- Indikasi rawat: SpO₂ < 92%, apnea, minum < 50%, distres napas, usia < 3 bulan/prematur/penyakit jantung bawaan
- Puncak gejala hari 3–5; edukasi tanda bahaya`, "bronkiolitis"),
	C("kejang-demam", "Pediatri", "Anak 18 bulan, demam 39,2 °C karena ISPA, kejang umum tonik-klonik 3 menit, satu kali dalam 24 jam, sadar penuh setelahnya, pemeriksaan neurologis normal.", [
		Q("Klasifikasi?", ["Kejang demam sederhana", "Kejang demam kompleks", "Epilepsi", "Meningitis"], 0, "Usia 6 bln–5 th, umum, < 15 menit, tidak berulang dalam 24 jam, tanpa defisit = sederhana."),
		Q("Apakah perlu pungsi lumbal?", ["Tidak rutin; dipertimbangkan bila ada tanda meningitis", "Ya, semua kejang demam", "Ya, pada semua anak > 12 bulan", "Ya, bila demam > 38 °C"], 0, "IDAI: pungsi lumbal bila curiga meningitis; dianjurkan dipertimbangkan pada usia < 12 bulan."),
	], `## Pembahasan
- Kejang berlangsung: diazepam rektal 5 mg (BB < 12 kg) / 10 mg (≥ 12 kg), dapat diulang 1× setelah 5 menit
- Tidak perlu antikonvulsan rumatan; antipiretik tidak mencegah kejang berulang
- Edukasi: risiko berulang ~30%, prognosis baik`, "kejang demam"),
	C("dengue-anak", "Pediatri / Tropis", "Anak 9 tahun demam hari ke-4, demam turun pagi ini, nyeri perut, muntah 3×, lemas. Hepatomegali 2 cm, akral dingin, CRT 3 detik, Ht naik dari 38% ke 47%, trombosit 42.000.", [
		Q("Kondisi pasien?", ["Dengue dengan tanda bahaya, fase kritis", "Demam dengue tanpa tanda bahaya", "Fase penyembuhan", "Demam tifoid"], 0, "Saat defervesens: nyeri perut, muntah persisten, hepatomegali, kenaikan Ht + trombosit turun cepat = tanda bahaya (kebocoran plasma)."),
		Q("Tata laksana cairan awal?", ["Kristaloid 5–7 mL/kg/jam 1–2 jam lalu sesuaikan dengan Ht & klinis", "Bolus koloid 40 mL/kg", "Rehidrasi oral saja dan pulang", "Transfusi trombosit profilaksis"], 0, "WHO: tanda bahaya tanpa syok → kristaloid 5–7 mL/kg/jam, turunkan bertahap bila membaik; transfusi trombosit tidak rutin."),
	], `## Pembahasan
- Syok (nadi lemah, tekanan nadi ≤ 20 mmHg): kristaloid 10–20 mL/kg dalam 15–60 menit, evaluasi ulang
- Hindari obat IM & NSAID; pantau diuresis 0,5–1 mL/kg/jam
- Waspada kelebihan cairan pada fase reabsorpsi`, "demam berdarah"),
	C("preeklampsia", "Obstetri", "G2P1, usia kehamilan 34 minggu, TD 168/112 mmHg dua kali, sakit kepala hebat, pandangan kabur, proteinuria +3, trombosit 95.000.", [
		Q("Diagnosis?", ["Preeklampsia dengan gejala berat", "Hipertensi gestasional", "Hipertensi kronik", "Eklampsia"], 0, "TD ≥ 160/110, gejala serebral/visual, trombosit < 100.000 = preeklampsia dengan gejala berat."),
		Q("Obat untuk mencegah kejang?", ["MgSO₄ 4 g IV loading lalu 1 g/jam", "Diazepam 10 mg IV rutin", "Fenitoin", "Nifedipin"], 0, "MgSO₄ adalah pilihan utama profilaksis & terapi eklampsia; pantau refleks patela, RR, diuresis; antidot kalsium glukonat."),
	], `## Pembahasan
- Antihipertensi: nifedipin oral 10 mg (ulang) atau labetalol/hidralazin IV, target TD 140–150/90–100
- Usia ≥ 34 minggu dengan gejala berat → terminasi setelah stabilisasi
- Pantau sindrom HELLP (hemolisis, enzim hati naik, trombosit rendah)`, "preeklampsia"),
	C("hpp-b", "Obstetri / IGD", "P3 pascapersalinan pervaginam 20 menit, plasenta lahir lengkap, perdarahan ± 900 mL, uterus teraba lembek setinggi pusat, nadi 118 x/menit, TD 90/60.", [
		Q("Penyebab perdarahan paling mungkin?", ["Atonia uteri", "Retensio plasenta", "Robekan jalan lahir", "Gangguan pembekuan darah"], 0, "Uterus lembek setelah plasenta lahir lengkap = atonia (Tone dari 4T)."),
		Q("Tindakan pertama?", ["Masase uterus + oksitosin 10 IU IM/IV, infus 2 jalur, panggil bantuan", "Kuret segera", "Histerektomi", "Antibiotik"], 0, "Masase, uterotonika (oksitosin → ergometrin → misoprostol), asam traneksamat 1 g IV dalam 3 jam, kompresi bimanual."),
	], `## Pembahasan
- 4T: Tone, Trauma, Tissue, Thrombin
- Kompresi bimanual interna/kompresi aorta abdominal saat menunggu rujukan; tampon kondom kateter
- Transfusi bila syok berlanjut`, "perdarahan postpartum"),
	C("ektopik", "Obstetri / Ginekologi", "Perempuan 27 tahun, terlambat haid 7 minggu, nyeri perut kanan bawah mendadak, flek pervaginam, pucat, TD 85/50, nyeri goyang serviks, β-hCG positif.", [
		Q("Diagnosis paling mungkin?", ["Kehamilan ektopik terganggu", "Apendisitis akut", "Abortus imminens", "Kista ovarium terpuntir"], 0, "Amenore + nyeri perut + perdarahan + syok + hCG positif = KET sampai terbukti lain."),
		Q("Tata laksana?", ["Resusitasi cairan & rujuk/operasi segera (laparotomi/laparoskopi)", "Metotreksat pada pasien syok", "Observasi & ulang hCG 48 jam", "Kuretase"], 0, "Ruptur dengan instabilitas hemodinamik → pembedahan darurat. Metotreksat hanya pada ektopik belum ruptur, stabil, hCG rendah."),
	], `## Pembahasan
- USG: tidak ada kantong gestasi intrauterin + cairan bebas
- Kuldosentesis darah tidak membeku (bila USG tidak tersedia)`, "kehamilan ektopik"),
	C("apendisitis-b", "Bedah", "Laki-laki 22 tahun, nyeri ulu hati sejak 18 jam lalu pindah ke perut kanan bawah, mual, anoreksia, demam 38 °C, nyeri tekan McBurney, leukosit 15.800 dengan shift kiri.", [
		Q("Skor Alvarado pasien ini?", ["9", "5", "3", "7"], 0, "Migrasi nyeri 1 + anoreksia 1 + mual 1 + nyeri tekan kanan bawah 2 + demam ≥ 37,3 °C 1 + leukositosis 2 + shift kiri 1 = 9 (nyeri lepas belum dinilai, +1 bila ada). Skor ≥ 7 = sangat mungkin apendisitis."),
		Q("Tata laksana?", ["Konsul bedah untuk apendektomi + antibiotik profilaksis", "Pulang dengan analgesik", "Lavement", "Antasida"], 0, "Apendisitis akut → apendektomi; antibiotik (sefalosporin + metronidazol) pra operasi."),
	], `## Pembahasan
- Tanda: Rovsing, psoas, obturator
- Hindari menunda analgesik — tidak menutupi diagnosis
- Perforasi: nyeri difus, demam tinggi, defans muskular`, "apendisitis"),
	C("trauma-tension", "Bedah / ATLS", "Pengendara motor ditabrak mobil, sesak berat, trakea deviasi ke kiri, dada kanan hipersonor, suara napas kanan hilang, vena leher distensi, TD 70/40.", [
		Q("Diagnosis?", ["Tension pneumothorax kanan", "Hemotoraks masif kanan", "Tamponade jantung", "Flail chest"], 0, "Deviasi trakea kontralateral, hipersonor, suara napas hilang, distensi vena leher, syok = tension pneumothorax."),
		Q("Tindakan segera?", ["Dekompresi jarum (ICS 4–5 linea aksilaris anterior/mid pada dewasa) lalu WSD", "Foto toraks dulu", "Intubasi tanpa dekompresi", "Perikardiosentesis"], 0, "Diagnosis klinis, jangan menunggu foto. ATLS 10: dekompresi ICS 4/5 antara linea aksilaris anterior–media pada dewasa."),
	], `## Pembahasan
- Primary survey ABCDE; hemotoraks: perkusi redup; tamponade: trias Beck (hipotensi, distensi vena leher, bunyi jantung menjauh)`, "pneumotoraks"),
	C("cedera-kepala", "Bedah saraf / IGD", "Laki-laki 30 tahun jatuh dari motor, sempat pingsan lalu sadar dan bicara normal (lucid interval), 2 jam kemudian makin mengantuk, GCS 9, pupil kanan melebar.", [
		Q("Diagnosis paling mungkin?", ["Perdarahan epidural (EDH) kanan", "Perdarahan subdural kronik", "Gegar otak ringan", "Perdarahan subaraknoid spontan"], 0, "Lucid interval + perburukan cepat + pupil anisokor ipsilateral = EDH (a. meningea media)."),
		Q("Tindakan?", ["Stabilisasi ABC, CT kepala segera, rujuk bedah saraf untuk kraniotomi", "Observasi di rumah", "MRI elektif", "Pungsi lumbal"], 0, "EDH dengan herniasi → evakuasi bedah darurat; amankan jalan napas (GCS ≤ 8 intubasi)."),
	], `## Pembahasan
- CT: lesi bikonveks (EDH) vs bulan sabit (SDH)
- Hindari hipotensi & hipoksia (cedera sekunder); kepala 30°`, "cedera kepala"),
	C("fraktur-terbuka", "Ortopedi", "Laki-laki 35 tahun, kecelakaan, tulang tibia kanan menonjol melalui luka 3 cm yang terkontaminasi tanah.", [
		Q("Antibiotik yang tepat?", ["Sefazolin IV segera (+ gentamisin karena kontaminasi berat)", "Tidak perlu antibiotik", "Amoksisilin oral 5 hari", "Tunggu kultur"], 0, "Fraktur terbuka: antibiotik IV ≤ 1 jam; Gustilo III/kontaminasi berat tambah gram negatif ± penisilin bila tanah/pertanian."),
		Q("Selain antibiotik, yang wajib diberikan?", ["Profilaksis tetanus sesuai status imunisasi", "Kortikosteroid", "Antikoagulan dosis penuh", "Diuretik"], 0, "Tetanus toksoid ± HTIG; irigasi, debridemen di OK, stabilisasi (bidai), tutup luka steril."),
	], `## Pembahasan
- Gustilo-Anderson: I < 1 cm bersih; II 1–10 cm; III > 10 cm/kontaminasi berat/kominutif/cedera vaskular
- Periksa neurovaskular distal & tanda sindrom kompartemen`, "fraktur terbuka"),
	C("stroke-iskemik", "Neurologi", "Perempuan 64 tahun, tiba 1,5 jam setelah onset kelemahan lengan & tungkai kanan serta bicara pelo. TD 178/96, GDS 132. CT kepala: tidak ada perdarahan.", [
		Q("Terapi yang dapat dipertimbangkan?", ["Trombolisis alteplase IV (onset < 4,5 jam, tidak ada kontraindikasi)", "Aspirin dosis tinggi sebelum CT", "Turunkan TD ke < 120/80 segera", "Heparin bolus"], 0, "Iskemik akut < 4,5 jam tanpa kontraindikasi → rtPA 0,9 mg/kg (maks 90 mg), TD harus < 185/110 sebelum trombolisis."),
		Q("Target TD bila TIDAK diberi trombolisis?", ["Turunkan hanya bila > 220/120 (± 15% dalam 24 jam pertama)", "Turunkan ke < 140 segera", "< 160 dalam 1 jam", "Normotensi dalam 6 jam"], 0, "Permisif: tidak diturunkan kecuali > 220/120 atau ada indikasi lain."),
	], `## Pembahasan
- Skrining menelan sebelum makan/minum; posisi; cegah aspirasi
- Aspirin 24 jam setelah trombolisis (atau segera bila tanpa trombolisis)`, "stroke"),
	C("meningitis", "Neurologi / Infeksi", "Laki-laki 24 tahun, demam tinggi, nyeri kepala hebat, muntah, kaku kuduk, Kernig positif, ruam petekie di tungkai, bingung.", [
		Q("Tindakan yang paling penting dan tidak boleh ditunda?", ["Antibiotik empiris (seftriakson 2 g IV) ± deksametason segera", "Menunggu hasil pungsi lumbal", "CT kepala sebelum antibiotik apa pun", "Antivirus saja"], 0, "Curiga meningitis bakterial (meningokokus) → antibiotik dalam 1 jam; ambil kultur darah, jangan menunda karena CT/LP."),
		Q("Profilaksis untuk kontak serumah?", ["Siprofloksasin 500 mg dosis tunggal / rifampisin", "Vaksin saja", "Tidak perlu", "Amoksisilin 7 hari"], 0, "Kontak erat meningokokus: siprofloksasin dosis tunggal, rifampisin 2 hari, atau seftriakson IM."),
	], `## Pembahasan
- LCS bakterial: keruh, PMN tinggi, glukosa rendah, protein tinggi
- Deksametason 0,15 mg/kg tiap 6 jam 4 hari, diberikan sebelum/bersama antibiotik pertama`, "meningitis"),
	C("tb-paru", "Paru / Infeksi", "Laki-laki 40 tahun batuk berdahak 4 minggu, keringat malam, BB turun 6 kg. TCM: MTB detected, rifampisin resistance not detected.", [
		Q("Paduan terapi?", ["2RHZE/4RH (KDT) 6 bulan", "Paduan MDR jangka pendek", "Rifampisin tunggal", "Antibiotik spektrum luas 2 minggu"], 0, "TB sensitif obat: fase intensif 2 bulan RHZE, lanjutan 4 bulan RH (KDT harian)."),
		Q("Pemeriksaan yang wajib ditawarkan?", ["Tes HIV & gula darah", "MRI toraks", "Kultur darah", "Tes alergi"], 0, "Semua pasien TB ditawarkan tes HIV dan skrining DM; kontak serumah diskrining & diberi TPT bila memenuhi syarat."),
	], `## Pembahasan
- Pantau BTA akhir bulan 2, 5, 6; efek samping hepatotoksik, neuritis (beri B6), gangguan penglihatan (etambutol)
- Investigasi kontak & TPT (3HP/6H)`, "tuberkulosis"),
	C("hipertensi-urgensi", "Kardiologi", "Perempuan 55 tahun, TD 200/115 mmHg pada pemeriksaan rutin, tidak ada nyeri dada, sesak, defisit neurologis, atau gangguan penglihatan. Funduskopi & EKG tanpa kelainan akut.", [
		Q("Klasifikasi?", ["Hipertensi urgensi (tanpa kerusakan organ target akut)", "Hipertensi emergensi", "Hipertensi derajat 1", "Hipertensi jas putih"], 0, "TD sangat tinggi tanpa HMOD akut = urgensi."),
		Q("Tata laksana?", ["Antihipertensi oral, turunkan bertahap dalam 24–48 jam, kontrol ulang", "Nitrogliserin IV di ICU", "Nifedipin sublingual", "Turunkan TD 50% dalam 1 jam"], 0, "Penurunan cepat berbahaya (iskemia). Nifedipin kapsul sublingual tidak dianjurkan."),
	], `## Pembahasan
- Emergensi (ada kerusakan organ akut): obat IV, turunkan MAP ≤ 25% dalam jam pertama (kecuali diseksi aorta, preeklampsia berat, feokromositoma)`, "hipertensi"),
	C("gagal-jantung", "Kardiologi", "Laki-laki 68 tahun sesak saat berbaring, harus tidur dengan 3 bantal, kaki bengkak, ronki basah basal bilateral, JVP meningkat. Ekokardiografi: EF 30%.", [
		Q("Obat yang terbukti menurunkan mortalitas pada HFrEF?", ["ARNI/ACEi/ARB, beta-bloker, MRA, SGLT2 inhibitor", "Digoksin saja", "Furosemid saja", "Nifedipin"], 0, "4 pilar GDMT: ARNI (atau ACEi/ARB), beta-bloker (bisoprolol/karvedilol), MRA (spironolakton), SGLT2i (dapagliflozin/empagliflozin)."),
		Q("Untuk mengurangi sesak & edema saat ini?", ["Diuretik loop (furosemid)", "Beta-bloker dosis tinggi", "Cairan infus", "Verapamil"], 0, "Diuretik untuk kongesti; tidak menurunkan mortalitas."),
	], `## Pembahasan
- Titrasi GDMT bertahap tiap 2 minggu; pantau K & kreatinin
- Batasi cairan pada hiponatremia; timbang BB harian`, "gagal jantung"),
	C("af-b", "Kardiologi", "Perempuan 72 tahun berdebar, nadi tidak teratur 128 x/menit, TD 130/80. EKG: irama tidak teratur tanpa gelombang P. Riwayat hipertensi & DM.", [
		Q("Skor CHA₂DS₂-VASc?", ["4", "2", "1", "6"], 0, "Usia ≥ 75? tidak (72 → usia 65–74 = 1), perempuan 1, hipertensi 1, DM 1 = 4."),
		Q("Rekomendasi pencegahan stroke?", ["Antikoagulan oral (DOAC/warfarin)", "Aspirin saja", "Tanpa terapi", "Klopidogrel saja"], 0, "Skor ≥ 2 pada laki-laki/≥ 3 pada perempuan → antikoagulan; aspirin tidak dianjurkan untuk pencegahan stroke AF."),
	], `## Pembahasan
- Kontrol laju: beta-bloker/diltiazem (hindari diltiazem pada HFrEF), target nadi istirahat < 110
- Nilai risiko perdarahan (HAS-BLED) untuk koreksi faktor risiko, bukan alasan menolak antikoagulan`, "fibrilasi atrium"),
	C("ppok", "Paru", "Laki-laki 66 tahun perokok 40 pack-year, sesak memberat & dahak hijau 3 hari, SpO₂ 86%, RR 28. AGD: pH 7,31, PaCO₂ 58.", [
		Q("Target saturasi O₂?", ["88–92%", "98–100%", "> 95%", "80–85%"], 0, "PPOK dengan retensi CO₂: O₂ terkontrol (venturi) target 88–92%."),
		Q("Terapi eksaserbasi?", ["SABA ± SAMA inhalasi, prednison 40 mg 5 hari, antibiotik (dahak purulen), pertimbangkan NIV", "Morfin untuk sesak", "Sedatif", "O₂ aliran tinggi tanpa pemantauan"], 0, "Asidosis respiratorik (pH < 7,35, PaCO₂ > 45) → NIV."),
	], `## Pembahasan
- Setelah stabil: LAMA/LABA ± ICS (eosinofil ≥ 300), berhenti merokok, rehabilitasi paru, vaksin influenza & pneumokokus`, "PPOK"),
	C("pgk-hiperkalemia", "Nefrologi / IGD", "Laki-laki 60 tahun PGK stadium 5 belum dialisis, lemas, K 7,2 mEq/L. EKG: gelombang T tinggi runcing, QRS melebar.", [
		Q("Obat pertama untuk melindungi jantung?", ["Kalsium glukonat 10% 10 mL IV", "Furosemid", "Kayexalate oral saja", "Insulin tanpa dekstrosa"], 0, "Stabilisasi membran miokard dengan kalsium — efek dalam menit, tidak menurunkan K."),
		Q("Untuk memindahkan K ke intrasel?", ["Insulin reguler 10 U + dekstrosa 40% 50 mL; salbutamol nebulisasi", "Kalium klorida", "Spironolakton", "NaCl 3%"], 0, "Insulin-dekstrosa & β2-agonis; eliminasi definitif dengan dialisis pada PGK 5."),
	], `## Pembahasan
- Natrium bikarbonat bila asidosis metabolik
- Pantau GD tiap jam setelah insulin`, "penyakit ginjal kronik"),
	C("sirosis-hematemesis", "Gastroenterologi", "Laki-laki 50 tahun, hepatitis B kronik, muntah darah segar ± 500 mL, asites, spider nevi, TD 90/60, nadi 120.", [
		Q("Sumber perdarahan paling mungkin?", ["Varises esofagus", "Ulkus peptikum", "Mallory-Weiss", "Kanker lambung"], 0, "Stigmata sirosis + hematemesis masif → varises esofagus."),
		Q("Terapi farmakologis awal?", ["Vasoaktif (oktreotid/terlipresin) + antibiotik profilaksis (seftriakson)", "Beta-bloker IV bolus", "Heparin", "Transfusi sampai Hb 13"], 0, "Transfusi restriktif (target Hb 7–8), vasoaktif, antibiotik, PPI, endoskopi ≤ 12 jam (ligasi)."),
	], `## Pembahasan
- Lindungi jalan napas; cegah ensefalopati (laktulosa)
- Pencegahan sekunder: propranolol/karvedilol + ligasi`, "varises esofagus"),
	C("tifoid-b", "Penyakit dalam / Tropis", "Perempuan 21 tahun demam 7 hari, naik bertahap terutama sore-malam, nyeri perut, konstipasi, lidah kotor dengan tepi hiperemis, bradikardia relatif.", [
		Q("Pemeriksaan penunjang terbaik minggu pertama?", ["Kultur darah", "Widal tunggal", "Kultur feses minggu 1", "Rontgen abdomen"], 0, "Kultur darah paling sensitif pada minggu pertama; Widal tunggal sering positif palsu di daerah endemis."),
		Q("Antibiotik lini pertama rawat jalan?", ["Sefiksim / azitromisin (atau kloramfenikol sesuai pola kepekaan)", "Amoksisilin-klavulanat", "Metronidazol", "Tanpa antibiotik"], 0, "Pilihan di Indonesia: kloramfenikol, sefiksim, azitromisin; seftriakson untuk rawat inap/berat."),
	], `## Pembahasan
- Komplikasi minggu ke-3: perforasi & perdarahan usus
- Tirah baring relatif, diet lunak rendah serat`, "demam tifoid"),
	C("malaria-b", "Tropis", "Pekerja tambang dari Papua, demam menggigil berkala, ikterus ringan. Hapusan darah: P. falciparum, parasitemia 1%, sadar baik, dapat minum.", [
		Q("Terapi?", ["DHP (dihidroartemisinin-piperakuin) 3 hari + primakuin dosis tunggal 0,25 mg/kg", "Klorokuin", "Kina saja 3 hari", "Doksisiklin saja"], 0, "Malaria falsiparum tanpa komplikasi: ACT (DHP) + primakuin dosis tunggal (gametosidal) sesuai pedoman nasional."),
		Q("Tanda malaria berat yang memerlukan artesunat IV?", ["Penurunan kesadaran, kejang, syok, ikterus + disfungsi organ, Hb < 7, hipoglikemia, parasitemia > 10%", "Demam 38,5 °C", "Mialgia", "Mual ringan"], 0, "Malaria berat → artesunat IV 2,4 mg/kg jam 0, 12, 24, lalu tiap 24 jam."),
	], `## Pembahasan
- Vivax/ovale: DHP + primakuin 14 hari (0,25 mg/kg/hari); cek G6PD bila tersedia
- Ibu hamil trimester 1: kina + klindamisin (sesuai pedoman); primakuin kontraindikasi pada hamil & bayi < 6 bulan`, "malaria"),
	C("leptospirosis", "Tropis", "Laki-laki 38 tahun petani sawah setelah banjir, demam tinggi, nyeri betis hebat, mata merah (suffusi konjungtiva), ikterus, oliguria.", [
		Q("Diagnosis paling mungkin?", ["Leptospirosis berat (penyakit Weil)", "Hepatitis A", "Dengue", "Malaria"], 0, "Paparan air/lumpur tercemar urin tikus + mialgia betis + suffusi konjungtiva + ikterus + AKI = Weil."),
		Q("Antibiotik?", ["Penisilin G atau seftriakson IV", "Doksisiklin profilaksis saja", "Kotrimoksazol", "Tanpa antibiotik"], 0, "Berat: penisilin G 1,5 juta IU tiap 6 jam/seftriakson 1 g/hari 7 hari; ringan: doksisiklin."),
	], `## Pembahasan
- Komplikasi: AKI, perdarahan paru, miokarditis — rujuk untuk dialisis bila perlu
- Profilaksis doksisiklin 200 mg/minggu saat paparan tinggi`, "leptospirosis"),
	C("skabies-b", "Kulit", "Anak 10 tahun santri pondok, gatal hebat terutama malam, papul & terowongan di sela jari, pergelangan tangan, dan bokong; teman sekamar juga gatal.", [
		Q("Terapi lini pertama?", ["Permetrin 5% krim dioles seluruh tubuh 8–12 jam, ulang 1 minggu", "Kortikosteroid topikal saja", "Antihistamin saja", "Ketokonazol krim"], 0, "Permetrin 5% dari leher ke ujung kaki, ulangi hari ke-7; alternatif salep 2-4 atau ivermektin oral (≥ 15 kg)."),
		Q("Langkah pencegahan penularan?", ["Obati semua kontak serumah/sekamar bersamaan, cuci pakaian & sprei air panas", "Isolasi pasien 1 bulan", "Hanya pasien diobati", "Antibiotik profilaksis"], 0, "Semua kontak diobati serentak; barang yang tidak bisa dicuci dibungkus plastik 3 hari."),
	], `## Pembahasan
- Gatal bisa menetap 2–4 minggu setelah terapi (bukan gagal terapi)
- Skabies berkrusta (Norwegia): sangat menular, kombinasi topikal + ivermektin`, "skabies"),
	C("tinea", "Kulit", "Laki-laki 25 tahun, bercak merah bersisik di lipat paha, tepi aktif meninggi berisi papul, bagian tengah lebih tenang, gatal saat berkeringat.", [
		Q("Diagnosis?", ["Tinea kruris", "Kandidiasis intertriginosa", "Eritrasma", "Psoriasis inversa"], 0, "Lesi anular dengan tepi aktif (central healing) di lipat paha = tinea kruris. Kandidiasis: lesi satelit, tanpa central healing."),
		Q("Pemeriksaan penunjang sederhana?", ["KOH 10–20% kerokan tepi lesi: hifa bersepta", "Lampu Wood fluoresensi merah koral", "Biopsi kulit rutin", "Kultur bakteri"], 0, "Eritrasma: fluoresensi merah koral dengan lampu Wood."),
	], `## Pembahasan
- Terapi: krim antijamur (mikonazol/klotrimazol/terbinafin) 2–4 minggu, lanjut 1–2 minggu setelah bersih
- Hindari steroid topikal (tinea inkognito); jaga area kering`, "tinea"),
	C("konjungtivitis", "Mata", "Perempuan 30 tahun mata merah kedua mata 2 hari, sekret berair, rasa berpasir, pembesaran KGB preaurikular, visus normal; suaminya sedang batuk pilek.", [
		Q("Penyebab paling mungkin?", ["Konjungtivitis viral (adenovirus)", "Konjungtivitis bakterial", "Glaukoma akut", "Uveitis anterior"], 0, "Sekret serous, KGB preaurikular, riwayat ISPA kontak = viral."),
		Q("Tanda bahaya yang memerlukan rujukan segera pada mata merah?", ["Penurunan visus, nyeri hebat, fotofobia, pupil tidak normal, injeksi silier", "Sekret berair", "Gatal ringan", "Mata berair pagi hari"], 0, "Mata merah visus turun = rujuk (keratitis, uveitis, glaukoma akut)."),
	], `## Pembahasan
- Viral: kompres dingin, air mata buatan, cuci tangan — sangat menular 1–2 minggu
- Bakterial (sekret purulen): kloramfenikol/levofloksasin tetes mata`, "konjungtivitis"),
	C("glaukoma-akut", "Mata", "Perempuan 60 tahun nyeri mata kanan hebat mendadak, nyeri kepala, mual muntah, penglihatan kabur dengan halo, mata merah, kornea keruh, pupil mid-dilatasi tidak reaktif, bola mata keras.", [
		Q("Diagnosis?", ["Glaukoma sudut tertutup akut", "Konjungtivitis bakterial", "Migrain dengan aura", "Ablasio retina"], 0, "Trias: mata merah nyeri + visus turun + pupil mid-dilatasi & TIO sangat tinggi."),
		Q("Terapi awal sebelum rujuk?", ["Asetazolamid oral + timolol tetes + pilokarpin (setelah TIO turun) dan rujuk segera", "Atropin tetes mata", "Steroid tetes saja", "Kompres hangat"], 0, "Atropin/midriatik memperberat. Definitif: laser iridotomi."),
	], `## Pembahasan
- Gliserin oral/manitol IV bila TIO sangat tinggi
- Mata sebelahnya diperiksa (iridotomi profilaksis)`, "glaukoma"),
	C("oma-b", "THT", "Anak 2 tahun demam, rewel, menarik-narik telinga kanan setelah batuk pilek. Otoskopi: membran timpani merah dan menonjol (bulging).", [
		Q("Diagnosis?", ["Otitis media akut stadium supurasi", "Otitis eksterna", "OMSK", "Serumen prop"], 0, "MT hiperemis + bulging = OMA supurasi."),
		Q("Antibiotik lini pertama?", ["Amoksisilin dosis tinggi 80–90 mg/kg/hari 10 hari (< 2 th)", "Siprofloksasin oral", "Tetes telinga antibiotik saja", "Eritromisin topikal"], 0, "Amoksisilin; amoks-klav bila gagal 48–72 jam atau baru mendapat amoksisilin 30 hari terakhir."),
	], `## Pembahasan
- Watchful waiting 48–72 jam dapat dipertimbangkan pada anak ≥ 2 th gejala ringan
- Analgesik/antipiretik penting`, "otitis media"),
	C("epistaksis", "THT", "Anak 9 tahun mimisan dari hidung kiri sejak 10 menit setelah mengorek hidung, tanda vital stabil.", [
		Q("Pertolongan pertama?", ["Duduk condong ke depan, tekan cuping hidung 10–15 menit", "Berbaring telentang kepala menengadah", "Tampon belakang segera", "Kompres hangat di dahi"], 0, "Sebagian besar epistaksis anterior (pleksus Kiesselbach) berhenti dengan penekanan; menengadah menyebabkan darah tertelan."),
		Q("Bila tetap berdarah?", ["Tampon anterior dengan vasokonstriktor (oksimetazolin) ± kauter", "Transfusi", "Asam traneksamat oral rutin", "Antibiotik IV"], 0, "Lokasi perdarahan dilihat; kauter AgNO₃ bila titik terlihat."),
	], `## Pembahasan
- Epistaksis posterior (lansia, hipertensi): tampon posterior/Foley, rujuk THT
- Cari tanda kelainan darah bila berulang`, "epistaksis"),
	C("depresi-b", "Psikiatri", "Perempuan 32 tahun, 1 bulan merasa sedih hampir setiap hari, tidak menikmati apa pun, sulit tidur, nafsu makan turun, sulit konsentrasi, merasa tidak berguna, terpikir lebih baik mati tetapi belum punya rencana.", [
		Q("Langkah paling penting berikutnya?", ["Nilai risiko bunuh diri secara langsung & terstruktur", "Hindari bertanya tentang bunuh diri", "Berikan benzodiazepin jangka panjang", "Rujuk tanpa penilaian"], 0, "Menanyakan ide bunuh diri tidak meningkatkan risiko; nilai rencana, sarana, niat, upaya sebelumnya, faktor pelindung."),
		Q("Terapi farmakologis lini pertama depresi sedang?", ["SSRI (fluoksetin/sertralin) + psikoterapi", "Haloperidol", "Diazepam", "Litium sebagai monoterapi pertama"], 0, "SSRI; efek penuh 4–6 minggu, lanjut ≥ 6–12 bulan setelah remisi."),
	], `## Pembahasan
- PHQ-9 untuk skrining & pemantauan
- Risiko tinggi (rencana/sarana/upaya) → jangan ditinggal sendiri, rujuk/rawat`, "depresi"),
	C("skizofrenia-agitasi", "Psikiatri / IGD", "Laki-laki 28 tahun diantar keluarga karena mengamuk, berbicara kacau, mendengar suara yang menyuruhnya, tidak tidur 4 hari, menolak minum obat sejak 2 bulan.", [
		Q("Langkah awal penanganan agitasi?", ["De-eskalasi verbal, lingkungan aman, tawarkan obat oral", "Langsung restrain tanpa komunikasi", "Biarkan sendiri", "Berikan alkohol"], 0, "De-eskalasi dulu; restrain fisik sebagai pilihan terakhir dengan pemantauan."),
		Q("Bila perlu sedasi cepat IM?", ["Haloperidol 5 mg IM ± lorazepam/diazepam (pantau distonia)", "Morfin IM", "Ketamin rutin", "Amitriptilin IM"], 0, "Antipsikotik ± benzodiazepin; siapkan difenhidramin/triheksifenidil untuk distonia akut."),
	], `## Pembahasan
- Singkirkan penyebab organik (hipoglikemia, intoksikasi, infeksi SSP)
- Rumatan antipsikotik & psikoedukasi keluarga; injeksi depot bila kepatuhan buruk`, "skizofrenia"),
	C("keracunan-op", "Toksikologi / IGD", "Petani 45 tahun setelah menyemprot hama: keringat & air liur banyak, pupil pin-point, bradikardia, mengi, diare, fasikulasi otot.", [
		Q("Diagnosis?", ["Keracunan organofosfat (sindrom kolinergik)", "Keracunan opioid", "Sengatan panas", "Keracunan parasetamol"], 0, "SLUDGE/BBB + miosis + fasikulasi = organofosfat."),
		Q("Antidot utama?", ["Atropin IV bolus berulang (digandakan) sampai sekret paru kering + pralidoksim", "Nalokson", "N-asetilsistein", "Flumazenil"], 0, "Target atropinisasi: paru bersih, nadi > 80, TD sistolik > 80; dekontaminasi pakaian & kulit."),
	], `## Pembahasan
- Petugas memakai APD; lepas pakaian korban
- Pantau sindrom intermediet (kelemahan otot napas 24–96 jam)`, "keracunan organofosfat"),
	C("gigitan-anjing", "Infeksi / IGD", "Anak 8 tahun digigit anjing liar di betis 1 jam lalu, luka robek dalam, berdarah; daerah endemis rabies; belum pernah vaksin rabies.", [
		Q("Tindakan pertama pada luka?", ["Cuci luka dengan sabun di air mengalir 15 menit lalu antiseptik", "Jahit primer rapat segera", "Tutup luka tanpa dicuci", "Kompres es"], 0, "Pencucian luka menurunkan risiko rabies bermakna; hindari jahit primer rapat (bila perlu, jahit longgar setelah SAR)."),
		Q("Profilaksis pasca pajanan?", ["VAR + SAR (luka kategori III)", "VAR saja dosis tunggal", "Tidak perlu bila anjing tampak sehat", "Antibiotik saja"], 0, "Kategori III (luka transdermal, jilatan pada luka/mukosa) → VAR + SAR infiltrasi sekitar luka."),
	], `## Pembahasan
- Observasi hewan 14 hari bila memungkinkan
- Profilaksis tetanus & antibiotik (amoks-klav) untuk luka dalam`, "rabies"),
	C("anafilaksis-b", "IGD", "Perempuan 30 tahun 5 menit setelah injeksi antibiotik: gatal seluruh tubuh, bibir bengkak, sesak dengan mengi, TD 70/40.", [
		Q("Obat pertama?", ["Epinefrin 0,5 mg IM (1:1000) di paha anterolateral", "Difenhidramin IV", "Deksametason IV", "Salbutamol inhalasi saja"], 0, "Epinefrin IM adalah terapi utama, dapat diulang tiap 5 menit."),
		Q("Langkah pendukung?", ["Posisi telentang tungkai diangkat, O₂, kristaloid 1–2 L bolus", "Posisi duduk dan jalan-jalan", "Minum air hangat", "Tunda cairan"], 0, "Antihistamin & steroid adalah tambahan, bukan pengganti epinefrin."),
	], `## Pembahasan
- Observasi ≥ 6–12 jam (reaksi bifasik)
- Catat alergi & edukasi; resepkan autoinjektor bila tersedia`, "anafilaksis"),
	C("diare-anak", "Pediatri / MTBS", "Anak 14 bulan diare cair 8 kali sehari sejak 2 hari, rewel/gelisah, mata cekung, haus minum lahap, cubitan kulit perut kembali lambat.", [
		Q("Klasifikasi MTBS?", ["Diare dehidrasi ringan/sedang", "Diare tanpa dehidrasi", "Diare dehidrasi berat", "Disentri"], 0, "2 tanda: gelisah, mata cekung, haus, turgor lambat = dehidrasi ringan/sedang (Rencana B)."),
		Q("Tata laksana?", ["Oralit 75 mL/kg dalam 3 jam + zinc 20 mg 10 hari", "Infus RL 100 mL/kg", "Loperamid", "Antibiotik rutin"], 0, "Rencana B: oralit 75 mL/kg 3 jam di fasilitas; zinc 10 hari; lanjut ASI/makan."),
	], `## Pembahasan
- Dehidrasi berat (letargis, tidak bisa minum, turgor sangat lambat): Rencana C — RL 100 mL/kg
- Antibiotik hanya untuk disentri (kotrimoksazol/siprofloksasin sesuai pedoman) atau kolera`, "diare"),
	C("gizi-buruk", "Pediatri / Gizi", "Anak 2 tahun tampak sangat kurus, BB/PB < −3 SD, LiLA 10,8 cm, edema kedua punggung kaki, nafsu makan buruk (gagal uji nafsu makan).", [
		Q("Klasifikasi & tempat perawatan?", ["Gizi buruk dengan komplikasi — rawat inap (TFC)", "Gizi kurang — rawat jalan", "Gizi buruk tanpa komplikasi — rawat jalan", "Gizi baik"], 0, "Edema + gagal uji nafsu makan → gizi buruk dengan komplikasi, rawat inap."),
		Q("Formula fase stabilisasi?", ["F-75", "F-100", "Susu formula biasa", "RUTF dosis penuh"], 0, "F-75 pada fase stabilisasi; F-100/RUTF fase transisi & rehabilitasi."),
	], `## Pembahasan
- 10 langkah: atasi hipoglikemia, hipotermia, dehidrasi (ReSoMal), elektrolit, infeksi (antibiotik rutin), mikronutrien, makanan hati-hati, tumbuh kejar, stimulasi, tindak lanjut
- Hindari cairan IV kecuali syok`, "gizi buruk"),
	C("ikterus-neonatus", "Neonatologi", "Bayi cukup bulan usia 36 jam tampak kuning sampai perut, ASI eksklusif, aktif. Bilirubin total serum 15 mg/dL.", [
		Q("Kuning muncul < 24 jam pada bayi lain berarti?", ["Ikterus patologis — selidiki hemolisis segera", "Ikterus fisiologis", "Kuning karena ASI", "Normal bila bayi aktif"], 0, "Kuning hari pertama selalu patologis (inkompatibilitas ABO/Rh, G6PD, sepsis)."),
		Q("Untuk bayi usia 36 jam ini, keputusan fototerapi berdasarkan?", ["Kurva ambang fototerapi sesuai usia gestasi, jam usia & faktor risiko (AAP 2022)", "Bilirubin > 20 mg/dL saja", "Warna kulit", "Feses pucat"], 0, "Gunakan nomogram jam-spesifik; lihat modul Neonatologi untuk ambang."),
	], `## Pembahasan
- Teruskan ASI sering (8–12×/hari); cek ulang bilirubin sesuai zona
- Feses dempul/urin gelap → curiga kolestasis (atresia bilier)`, "ikterus neonatorum"),
	C("visum", "Forensik", "Perempuan 26 tahun datang bersama polisi dengan surat permintaan visum, mengaku dipukul suami 1 hari lalu; terdapat memar ungu kebiruan di lengan atas kiri 4×3 cm.", [
		Q("Syarat dokter membuat visum et repertum?", ["Ada surat permintaan visum tertulis dari penyidik", "Permintaan lisan keluarga", "Permintaan pengacara", "Cukup persetujuan pasien"], 0, "VeR dibuat atas permintaan tertulis penyidik (KUHAP); korban tetap diobati tanpa menunggu surat."),
		Q("Deskripsi luka yang benar mencakup?", ["Lokasi berdasarkan titik anatomis, jenis luka, ukuran, warna, tepi, dasar, dan sekitar", "Kesimpulan siapa pelakunya", "Perkiraan motif", "Diagnosis psikiatri"], 0, "Deskriptif objektif; kesimpulan derajat luka (ringan/sedang/berat) tanpa menyebut pelaku."),
	], `## Pembahasan
- Lihat modul Visum et repertum untuk format & derajat luka
- Kekerasan dalam rumah tangga: tawarkan perlindungan & rujukan UPTD PPA`, "kekerasan"),
	C("klb-diare", "Kesehatan masyarakat", "Puskesmas melaporkan 23 warga satu RT mengalami diare & muntah 6–12 jam setelah menghadiri hajatan yang sama, tidak ada kasus di RT lain.", [
		Q("Langkah pertama penyelidikan KLB?", ["Pastikan diagnosis & konfirmasi adanya KLB, lalu definisi kasus", "Langsung tutup semua sekolah", "Menunggu 2 minggu", "Antibiotik massal"], 0, "Langkah penyelidikan KLB: persiapan → konfirmasi KLB & diagnosis → definisi kasus → cari kasus → analisis orang-tempat-waktu → hipotesis → uji → pengendalian → laporan."),
		Q("Masa inkubasi 6–12 jam & muntah dominan mengarah ke?", ["Toksin S. aureus / B. cereus (keracunan pangan)", "Kolera", "Hepatitis A", "Tifoid"], 0, "Inkubasi singkat 1–6 jam (S. aureus/B. cereus emetik), 8–16 jam (C. perfringens/B. cereus diare)."),
	], `## Pembahasan
- Ambil sampel makanan sisa, muntahan, feses; hitung attack rate per menu (food-specific AR)
- Lapor W1 ≤ 24 jam`, "keracunan makanan"),
	C("farmako-warfarin", "Farmakologi", "Laki-laki 70 tahun AF dengan warfarin, INR stabil 2,5. Diberi kotrimoksazol untuk ISK. Seminggu kemudian gusi berdarah, INR 6,8, tanpa perdarahan mayor.", [
		Q("Mekanisme interaksi?", ["Kotrimoksazol menghambat metabolisme warfarin (CYP2C9) → INR naik", "Kotrimoksazol menginduksi enzim hati", "Tidak ada interaksi", "Kotrimoksazol menurunkan absorpsi warfarin"], 0, "Kotrimoksazol, metronidazol, flukonazol, amiodaron meningkatkan efek warfarin."),
		Q("Tata laksana INR 6,8 tanpa perdarahan mayor?", ["Tunda warfarin 1–2 dosis, pertimbangkan vitamin K oral 1–2,5 mg, cek ulang INR", "Vitamin K 10 mg IV & FFP", "Lanjutkan dosis sama", "Tambah heparin"], 0, "Perdarahan mayor: vitamin K IV + PCC/FFP."),
	], `## Pembahasan
- Pilih antibiotik dengan interaksi minimal (mis. nitrofurantoin/fosfomisin untuk sistitis) dan pantau INR`, "fibrilasi atrium"),
];
CASES.push(...MORE);
export const CASES_TOTAL = () => CASES.length;
