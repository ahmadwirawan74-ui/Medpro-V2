/**
 * MedPro 3.8 — Data segmen Poli Klinik: template anamnesis & pemeriksaan fisik terarah per keluhan utama dengan
 * diagnosis banding, interval kontrol, aturan skrining menurut usia/jenis kelamin/risiko, jadwal ANC, imunisasi
 * anak, skrining lansia, dan kelayakan metode KB.
 * Rujukan: PPK Dokter di FKTP (Kemenkes 2017/KMK HK.01.07/1186/2022); Pedoman Pelayanan ANC Terpadu (Kemenkes 2020);
 * Jadwal Imunisasi Kemenkes 2024 & IDAI 2024; Juknis Posbindu PTM & Skrining Kanker Leher Rahim; WHO Medical
 * Eligibility Criteria for Contraceptive Use 6th ed. (2025 update); Mini-Cog (Borson 2000); TUG (Podsiadlo 1991);
 * Indeks Barthel (Mahoney 1965); PHQ-2 (Kroenke 2003).
 */
export interface Kel { k: string; t: string; e: string; s: string[]; o: string[]; ddx: [string, string][]; red: string[] }
/**
 * Kode dan materi tiap diagnosis banding di KELUHAN, ditulis satu per satu: `id materi | kode ICD-10`. Tanpa kode berarti kode materinya dipakai;
 * "id|" berarti materinya ada tetapi kodenya harus dipilih dokter; kosong berarti keduanya tidak ditebak. Sebelum 11.0 pasangan ini dicari dari potongan nama,
 * sehingga "Bronkitis akut" mendapat kode croup dan "Mialgia" mendapat kode polimialgia reumatik.
 */
export const DDX_KODE: Record<string, string> = {
	"Dengue (DBD/DD)": "dengue", "Demam tifoid": "tifoid", "ISPA / faringitis": "faringitis", "Infeksi saluran kemih": "isk|N39.0", "Malaria": "malaria|B54", "Leptospirosis": "leptospirosis", "ISPA (common cold)": "rinitis-akut",
	"Bronkitis akut": "bronkitis-akut", "Pneumonia": "pneumonia", "Tuberkulosis paru": "tbparu", "Asma": "asma", "PPOK": "ppok-stabil", "Tension-type headache": "tth", "Migren": "migren", "Nyeri kepala klaster": "cluster-headache", "Sinusitis": "rinosinusitis-akut",
	"Hipertensi": "hipertensi", "Vertigo / BPPV": "bppv", "Dispepsia / gastritis": "dispepsia", "GERD": "gerd", "Apendisitis akut": "apendisitis", "Kolelitiasis / kolesistitis": "kolelitiasis", "Gastroenteritis": "diare-akut", "Kehamilan ektopik": "kehamilan-ektopik",
	"Gastroenteritis akut": "diare-akut", "Disentri": "disentri", "Kolera": "|A00.9", "Intoleransi laktosa": "intoleransi-makanan|E73", "Diare persisten": "diare-akut|", "Hipertensi esensial": "hipertensi", "Hipertensi dengan PJK": "hipertensi|", "Hipertensi dengan gagal jantung": "hipertensi-penyulit|I11.0", "Hipertensi dengan PGK": "hipertensi-penyulit|",
	"DM tipe 2 terkontrol": "dm2", "DM tipe 2 tidak terkontrol": "dm2", "Neuropati diabetik": "neuropati-diabetik", "Kaki diabetik": "kaki-diabetik", "Osteoartritis": "osteoartritis", "Artritis gout": "gout", "Artritis reumatoid": "artritis-reumatoid", "Nyeri punggung bawah (LBP mekanik)": "lbp", "HNP lumbal": "hnp|M51.1", "Mialgia": "|M79.1",
	"Skabies": "skabies", "Tinea korporis/kruris": "tinea", "Dermatitis atopik/kontak": "", "Urtikaria": "urtikaria", "Varisela": "varisela", "Pioderma/impetigo": "impetigo", "Sistitis / ISK bawah": "isk", "Pielonefritis": "pielonefritis", "Urolitiasis": "batu-saluran-kemih", "Uretritis GO / non-GO": "duh-tubuh-genital|", "Vaginitis": "vaginitis|N76.0",
	"BPPV": "bppv", "Neuritis vestibular": "neuritis-vestibularis", "Penyakit Meniere": "|H81.0", "Hipotensi ortostatik": "hipotensi-ortostatik", "Stroke serebelum": "stroke-iskemik|", "Faringitis viral": "faringitis|J02.9", "Tonsilofaringitis bakteri": "faringitis|", "Abses peritonsil": "abses-peritonsil", "Difteri": "difteri",
	"Konjungtivitis bakteri": "konjungtivitis|H10.0", "Konjungtivitis viral": "konjungtivitis|B30.9", "Konjungtivitis alergi": "konjungtivitis|H10.1", "Keratitis": "keratitis", "Glaukoma akut": "glaukoma-akut", "Hordeolum": "hordeolum", "Vulnus laceratum": "vulnus", "Vulnus excoriatum": "|T14.0", "Infeksi luka operasi/luka": "", "Gigitan hewan penular rabies": "rabies|Z20.3", "Selulitis": "selulitis",
	"Kehamilan normal": "kehamilan-normal", "Hiperemesis gravidarum": "hiperemesis", "Preeklamsia": "preeklamsia", "Anemia dalam kehamilan": "anemia-kehamilan", "KEK": "|O25", "Anemia": "|D64.9", "Gangguan cemas": "|F41.9", "Depresi": "depresi|F32.9", "Insomnia": "insomnia",
};
export const KELUHAN: Kel[] = [
	{ k: "demam", t: "Demam", e: "🌡️", s: ["Demam tinggi mendadak", "Demam naik-turun", "Menggigil", "Nyeri kepala", "Nyeri otot/sendi", "Batuk/pilek", "Nyeri menelan", "Mual/muntah", "Diare", "Nyeri BAK", "Mimisan/gusi berdarah", "Ruam", "Riwayat ke daerah endemis malaria", "Tetangga sakit DBD"],
		o: ["Faring hiperemis", "Tonsil membesar", "Ronki", "Nyeri tekan epigastrium", "Hepatomegali", "Rumple leede (+)", "Petekie", "Nyeri ketok CVA", "Lidah kotor", "Akral dingin"],
		ddx: [["Dengue (DBD/DD)", "demam 2–7 hari, trombosit ↓, RL +"], ["Demam tifoid", "demam ≥ 7 hari naik bertahap, lidah kotor"], ["ISPA / faringitis", "batuk-pilek, faring hiperemis"], ["Infeksi saluran kemih", "disuria, nyeri CVA"], ["Malaria", "riwayat endemis, menggigil periodik"], ["Leptospirosis", "nyeri betis, banjir/tikus"]],
		red: ["Syok (akral dingin, nadi lemah)", "Perdarahan spontan", "Penurunan kesadaran", "Kejang", "Sesak"] },
	{ k: "batuk", t: "Batuk", e: "😷", s: ["Berdahak", "Kering", "Batuk ≥ 2 minggu", "Dahak berdarah", "Sesak", "Mengi", "Demam", "Keringat malam", "BB turun", "Pilek", "Kontak TB", "Merokok"],
		o: ["Ronki basah", "Wheezing", "Suara napas menurun", "Retraksi", "Faring hiperemis", "SpO₂ < 95%", "Perkusi redup"],
		ddx: [["ISPA (common cold)", "akut, pilek, afebris/subfebris"], ["Bronkitis akut", "batuk berdahak, ronki kasar"], ["Pneumonia", "demam, sesak, ronki basah halus"], ["Tuberkulosis paru", "≥ 2 minggu, BB turun, keringat malam → TCM"], ["Asma", "mengi episodik, pencetus"], ["PPOK", "perokok, sesak progresif"]],
		red: ["Sesak berat / SpO₂ < 92%", "Hemoptisis masif", "Sianosis"] },
	{ k: "kepala", t: "Nyeri kepala", e: "🤕", s: ["Seperti diikat", "Berdenyut satu sisi", "Mual/muntah", "Silau/fonofobia", "Aura", "Nyeri hebat tiba-tiba (thunderclap)", "Demam", "Kaku leher", "Penglihatan kabur", "Riwayat hipertensi", "Setelah trauma", "Makin berat di pagi hari"],
		o: ["TD ≥ 140/90", "Kaku kuduk", "Defisit neurologis fokal", "Papiledema", "Nyeri tekan otot perikranial", "Nyeri tekan sinus"],
		ddx: [["Tension-type headache", "bilateral, seperti diikat"], ["Migren", "unilateral, berdenyut, mual, foto/fonofobia"], ["Nyeri kepala klaster", "periorbital, lakrimasi"], ["Sinusitis", "nyeri tekan sinus, ingus purulen"], ["Hipertensi", "TD tinggi"], ["Vertigo / BPPV", "berputar dengan perubahan posisi"]],
		red: ["Thunderclap", "Demam + kaku kuduk", "Defisit fokal / kejang", "Usia > 50 th onset baru", "Papiledema"] },
	{ k: "perut", t: "Nyeri perut / ulu hati", e: "🫃", s: ["Nyeri ulu hati", "Kembung/begah", "Mual", "Muntah", "Perih saat lapar", "Panas di dada (heartburn)", "Nyeri kanan bawah", "Nyeri berpindah", "BAB hitam", "Diare", "Sulit BAB", "Telat haid", "Konsumsi OAINS/jamu"],
		o: ["Nyeri tekan epigastrium", "Nyeri tekan McBurney", "Defans muskular", "Murphy sign (+)", "Bising usus meningkat", "Nyeri ketok CVA", "Massa abdomen"],
		ddx: [["Dispepsia / gastritis", "epigastrium, terkait makan"], ["GERD", "heartburn, regurgitasi"], ["Apendisitis akut", "nyeri berpindah ke kanan bawah, McBurney"], ["Kolelitiasis / kolesistitis", "kanan atas, Murphy +"], ["Gastroenteritis", "diare, muntah"], ["Kehamilan ektopik", "telat haid + nyeri — tes kehamilan!"]],
		red: ["Perut papan / defans", "Hematemesis/melena", "Syok", "Nyeri hebat pada wanita usia subur telat haid"] },
	{ k: "diare", t: "Diare", e: "🚽", s: ["BAB cair > 3×/hari", "Berlendir", "Berdarah", "Muntah", "Demam", "Lemas", "Haus", "BAK berkurang", "Makan makanan tidak higienis", "Diare ≥ 14 hari"],
		o: ["Mata cekung", "Turgor kembali lambat", "Mukosa kering", "Bising usus meningkat", "Nyeri tekan abdomen", "Tidak ada dehidrasi"],
		ddx: [["Gastroenteritis akut", "cair, tanpa darah"], ["Disentri", "berdarah, berlendir, demam"], ["Kolera", "seperti air cucian beras"], ["Intoleransi laktosa", "pascainfeksi, kembung"], ["Diare persisten", "≥ 14 hari"]],
		red: ["Dehidrasi berat", "Darah banyak", "Anak lemas/tidak mau minum"] },
	{ k: "ht", t: "Kontrol hipertensi", e: "🫀", s: ["Obat diminum teratur", "Obat habis/putus", "Nyeri kepala tengkuk", "Pusing", "Nyeri dada", "Sesak saat aktivitas", "Bengkak kaki", "Merokok", "Diet garam tinggi", "Efek samping obat (batuk/bengkak)"],
		o: ["TD terkontrol (< 140/90)", "TD tidak terkontrol", "Edema tungkai", "Ronki basah basal", "Bising jantung", "Funduskopi dinilai"],
		ddx: [["Hipertensi esensial", "kontrol rutin"], ["Hipertensi dengan PJK", "nyeri dada"], ["Hipertensi dengan gagal jantung", "sesak, edema"], ["Hipertensi dengan PGK", "cek kreatinin"]],
		red: ["TD ≥ 180/120 + gejala organ", "Nyeri dada", "Defisit neurologis"] },
	{ k: "dm", t: "Kontrol diabetes", e: "🩸", s: ["Obat/insulin teratur", "Poliuria/polidipsia", "Kesemutan kaki", "Luka kaki", "Pandangan kabur", "Hipoglikemia (gemetar, keringat dingin)", "BB turun", "Diet tidak terkontrol", "Olahraga teratur"],
		o: ["GDS terkontrol", "GDS tinggi", "Monofilamen menurun", "Ulkus kaki", "Pulsasi dorsalis pedis lemah", "Funduskopi dinilai"],
		ddx: [["DM tipe 2 terkontrol", "target tercapai"], ["DM tipe 2 tidak terkontrol", "intensifikasi terapi"], ["Neuropati diabetik", "kesemutan, monofilamen ↓"], ["Kaki diabetik", "ulkus"]],
		red: ["GDS > 300 + keton / dehidrasi", "Hipoglikemia berulang", "Luka kaki infeksi luas"] },
	{ k: "sendi", t: "Nyeri sendi / punggung", e: "🦴", s: ["Lutut", "Pinggang", "Jari tangan", "Jempol kaki", "Kaku pagi > 30 menit", "Bengkak & merah", "Setelah angkat berat", "Menjalar ke tungkai", "Kesemutan tungkai", "Demam"],
		o: ["Krepitasi", "Bengkak sendi", "Kemerahan & hangat", "Tofus", "SLR (+)", "Nyeri tekan paravertebra", "Deformitas"],
		ddx: [["Osteoartritis", "lutut, krepitasi, usia lanjut"], ["Artritis gout", "jempol kaki, akut, merah"], ["Artritis reumatoid", "simetris jari, kaku pagi lama"], ["Nyeri punggung bawah (LBP mekanik)", "setelah angkat berat, tanpa red flags"], ["HNP lumbal", "menjalar, SLR +"], ["Mialgia", "nyeri otot difus"]],
		red: ["Gangguan BAB/BAK (cauda equina)", "Demam + nyeri punggung", "Kelemahan tungkai progresif", "Trauma"] },
	{ k: "kulit", t: "Gatal / ruam kulit", e: "🧴", s: ["Gatal malam hari", "Keluarga gatal serupa", "Bercak bersisik", "Bintil berair", "Bentol-bentol (biduran)", "Setelah makan/obat tertentu", "Lipatan kulit", "Kulit kering", "Menyebar"],
		o: ["Papul/vesikel di sela jari", "Lesi anular tepi aktif", "Urtikaria", "Plak eritem bersisik", "Likenifikasi", "Pustul", "Erosi/krusta"],
		ddx: [["Skabies", "gatal malam, sela jari, keluarga"], ["Tinea korporis/kruris", "lesi anular tepi aktif"], ["Dermatitis atopik/kontak", "eksim, pencetus"], ["Urtikaria", "bentol hilang timbul"], ["Varisela", "vesikel berbagai stadium"], ["Pioderma/impetigo", "krusta madu"]],
		red: ["Bibir/mata bengkak + sesak (angioedema)", "Lesi melepuh luas / mukosa (SJS)", "Demam tinggi"] },
	{ k: "bak", t: "Nyeri BAK", e: "💧", s: ["Anyang-anyangan", "Nyeri saat BAK", "Urin keruh", "Urin merah", "Nyeri pinggang", "Demam", "Keputihan", "Keluar nanah dari penis", "Hamil"],
		o: ["Nyeri tekan suprapubik", "Nyeri ketok CVA", "Duh tubuh uretra", "Demam ≥ 38°C"],
		ddx: [["Sistitis / ISK bawah", "disuria, suprapubik"], ["Pielonefritis", "demam, nyeri CVA"], ["Urolitiasis", "kolik, hematuria"], ["Uretritis GO / non-GO", "duh uretra"], ["Vaginitis", "keputihan"]],
		red: ["Demam tinggi + nyeri pinggang + muntah", "Anuria", "ISK pada kehamilan"] },
	{ k: "pusing", t: "Pusing / vertigo", e: "😵", s: ["Berputar", "Saat ubah posisi kepala", "Mual/muntah", "Telinga berdenging", "Pendengaran turun", "Melayang", "Mau pingsan saat berdiri", "Lemah sebelah/pelo", "Riwayat hipertensi"],
		o: ["Nistagmus", "Dix-Hallpike (+)", "Romberg (+)", "TD ortostatik turun", "Defisit neurologis", "Head impulse test abnormal"],
		ddx: [["BPPV", "singkat, posisional, Dix-Hallpike +"], ["Neuritis vestibular", "terus-menerus, tanpa gangguan dengar"], ["Penyakit Meniere", "tinitus, tuli fluktuatif"], ["Hipotensi ortostatik", "saat berdiri"], ["Stroke serebelum", "HINTS sentral, defisit neuro"]],
		red: ["Defisit neurologis", "Nyeri kepala hebat baru", "Tidak bisa berjalan"] },
	{ k: "tenggorok", t: "Sakit tenggorokan", e: "🗣️", s: ["Nyeri menelan", "Demam", "Batuk", "Pilek", "Suara serak", "Sulit buka mulut", "Ngiler"], o: ["Faring hiperemis", "Tonsil T3–T4", "Detritus/eksudat", "Pembesaran KGB leher", "Uvula terdorong", "Membran putih keabu"],
		ddx: [["Faringitis viral", "batuk-pilek"], ["Tonsilofaringitis bakteri", "Centor ≥ 3: demam, eksudat, KGB, tanpa batuk"], ["Abses peritonsil", "trismus, uvula terdorong"], ["Difteri", "membran keabuan — lapor & rujuk!"]], red: ["Stridor/ngiler", "Trismus", "Membran keabuan (difteri)"] },
	{ k: "mata", t: "Mata merah", e: "👁️", s: ["Gatal", "Berair", "Belekan", "Nyeri hebat", "Pandangan kabur", "Silau", "Kemasukan benda", "Pakai lensa kontak", "Satu mata", "Dua mata"], o: ["Injeksi konjungtiva", "Injeksi siliar", "Sekret purulen", "Visus turun", "Kornea keruh", "Pupil midriasis/tidak bereaksi", "Benda asing"],
		ddx: [["Konjungtivitis bakteri", "belekan kuning"], ["Konjungtivitis viral", "berair, KGB preaurikular"], ["Konjungtivitis alergi", "gatal, bilateral"], ["Keratitis", "nyeri, silau, kornea keruh"], ["Glaukoma akut", "nyeri hebat, visus turun, mual"], ["Hordeolum", "benjolan kelopak"]], red: ["Visus turun mendadak", "Nyeri hebat + mual", "Trauma kimia"] },
	{ k: "luka", t: "Luka / kontrol luka", e: "🩹", s: ["Luka baru", "Kontrol jahitan", "Luka bernanah", "Demam", "Digigit hewan", "Tertusuk benda kotor", "Status tetanus tidak jelas", "Penderita DM"], o: ["Luka bersih kering", "Tanda infeksi (merah, bengkak, pus)", "Dehisensi", "Jaringan nekrotik", "Granulasi baik"],
		ddx: [["Vulnus laceratum", "luka robek"], ["Vulnus excoriatum", "lecet"], ["Infeksi luka operasi/luka", "pus, kemerahan"], ["Gigitan hewan penular rabies", "VAR/SAR sesuai kategori"], ["Selulitis", "kemerahan meluas"]], red: ["Gigitan HPR di kepala/leher", "Kaku rahang", "Kemerahan cepat meluas + demam"] },
	{ k: "anc", t: "Periksa hamil (ANC)", e: "🤰", s: ["Gerak janin aktif", "Mual-muntah", "Perdarahan", "Keluar air", "Nyeri kepala", "Pandangan kabur", "Bengkak wajah/tangan", "Mulas teratur", "Konsumsi TTD rutin"], o: ["TFU sesuai UK", "DJJ 120–160", "TD ≥ 140/90", "Edema", "Konjungtiva anemis", "LILA < 23,5 cm", "Letak kepala"],
		ddx: [["Kehamilan normal", "sesuai UK"], ["Hiperemesis gravidarum", "muntah berlebihan, dehidrasi"], ["Preeklamsia", "TD ≥ 140/90 + proteinuria"], ["Anemia dalam kehamilan", "Hb < 11"], ["KEK", "LILA < 23,5"]], red: ["Perdarahan", "Ketuban pecah", "TD ≥ 160/110 / nyeri kepala hebat", "Gerak janin berkurang", "Kejang"] },
	{ k: "lain", t: "Lainnya / umum", e: "📝", s: ["Lemas", "Nafsu makan turun", "BB turun", "Sulit tidur", "Cemas", "Sedih berkepanjangan", "Minta surat sehat", "Konsultasi"], o: ["Keadaan umum baik", "Konjungtiva anemis", "Sklera ikterik", "Pembesaran KGB", "Tiroid membesar"],
		ddx: [["Anemia", "lemas, konjungtiva anemis"], ["Gangguan cemas", "cemas berlebihan"], ["Depresi", "PHQ-2 ≥ 3"], ["Insomnia", "sulit tidur"]], red: ["Ide bunuh diri", "BB turun > 10% tanpa sebab"] },
];
/** Kata sehari-hari yang menunjuk ke satu templat. Kata umum seperti "nyeri" atau "kontrol" sendirian tidak memilih templat apa pun. */
const ALIAS_KEL: [RegExp, string][] = [[/\b(panas|demam|meriang)\b/, "Demam"], [/\bbatuk\b/, "Batuk"], [/\b(sakit|nyeri) kepala\b|\bmigrai?n\b|\bsefalgia\b/, "Nyeri kepala"], [/\b(diare|mencret|bab cair)\b/, "Diare"], [/\bulu hati\b|\bmaag\b|\b(sakit|nyeri) perut\b|\bkembung\b/, "Nyeri perut / ulu hati"], [/\b(hipertensi|darah tinggi|ht)\b/, "Kontrol hipertensi"], [/\b(diabetes|dm|kencing manis|gula)\b/, "Kontrol diabetes"], [/\b(sendi|pinggang|punggung|lutut)\b/, "Nyeri sendi / punggung"], [/\b(gatal|ruam|bentol|kudis|panu)\b/, "Gatal / ruam kulit"], [/\b(bak|kencing|anyang)\b/, "Nyeri BAK"], [/\b(pusing|vertigo|berputar|oleng)\b/, "Pusing / vertigo"], [/\b(tenggorokan|menelan)\b/, "Sakit tenggorokan"], [/\bmata\b/, "Mata merah"], [/\b(luka|tertusuk|robek)\b/, "Luka / kontrol luka"], [/\b(hamil|anc|kehamilan)\b/, "Periksa hamil (ANC)"]];
export function keluhanDari(cc: string): Kel | undefined { const t = ` ${cc.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `; let r: [number, string] | null = null; for (const [re, k] of ALIAS_KEL) { const m = re.exec(t); if (m && (!r || m.index < r[0])) r = [m.index, k]; } return r ? KELUHAN.find((k) => k.t === r![1]) : undefined; }

// ------------------------------------------------------------------ kontrol
export const KONTROL: [RegExp, number, string][] = [
	[/hipertensi|ht\b/i, 30, "Hipertensi: kontrol & ambil obat tiap bulan"],
	[/diabetes|dm\b/i, 30, "DM: kontrol tiap bulan, HbA1c tiap 3 bulan"],
	[/tuberkulosis|tb\b/i, 14, "TB: kontrol tiap 2 minggu fase intensif, BTA akhir bulan 2"],
	[/luka|vulnus|hecting|abses/i, 3, "Luka: kontrol 3 hari, angkat jahitan 7–10 hari"],
	[/pneumonia/i, 3, "Pneumonia: evaluasi 2–3 hari"],
	[/dengue|dbd|tifoid/i, 1, "Demam: kontrol besok/cek lab ulang"],
	[/infeksi saluran kemih|isk|sistitis/i, 3, "ISK: evaluasi 3 hari"],
	[/asma|ppok/i, 14, "Asma/PPOK: evaluasi 2–4 minggu"],
	[/gout|artritis/i, 14, "Gout: evaluasi 2 minggu, cek asam urat"],
	[/kehamilan|anc|hamil/i, 28, "ANC: sesuai jadwal kunjungan"],
	[/dislipidemia|kolesterol/i, 90, "Dislipidemia: cek lipid 3 bulan"],
	[/skabies|tinea/i, 14, "Kulit: evaluasi 2 minggu"],
];
export function kontrolFor(dx: string): [number, string] | null { for (const [re, d, w] of KONTROL) if (re.test(dx)) return [d, w]; return null; }

// ------------------------------------------------------------------ skrining
export const FLAGS = ["Merokok", "Obesitas / lingkar perut besar", "Keluarga DM/PJK", "Hipertensi", "Diabetes", "Hamil", "Aktif seksual", "Perilaku seks berisiko / IMS", "Kontak TB serumah", "HIV/ODHA", "Pengguna napza suntik", "Riwayat keluarga kanker"];
export interface Skr { t: string; e: string; how: string; when: string; ok: (a: number, s: "L" | "P", f: string[]) => boolean; tone?: "red" | "amber" }
const has = (f: string[], ...k: string[]) => k.some((x) => f.some((y) => y.startsWith(x)));
export const SKRINING: Skr[] = [
	{ t: "Tekanan darah", e: "🩺", how: "Ukur 2× duduk 5 menit; ≥ 140/90 ulang di kunjungan lain", when: "Tiap kunjungan/tahunan", ok: (a) => a >= 15 },
	{ t: "IMT & lingkar perut", e: "📏", how: "LP pria ≥ 90 cm, wanita ≥ 80 cm = obesitas sentral", when: "Tahunan", ok: (a) => a >= 15 },
	{ t: "Gula darah (GDS/GDP)", e: "🩸", how: "GDP ≥ 126 atau GDS ≥ 200 + gejala = DM", when: "Tiap 3 th (tahunan bila berisiko)", ok: (a, _s, f) => a >= 40 || (a >= 15 && has(f, "Obesitas", "Keluarga DM", "Hipertensi")), tone: "amber" },
	{ t: "Kolesterol total", e: "🧈", how: "≥ 190 mg/dL → profil lipid", when: "Tiap 5 th (lebih sering bila berisiko)", ok: (a, s, f) => (s === "L" ? a >= 40 : a >= 50) || (a >= 20 && has(f, "Diabetes", "Hipertensi", "Keluarga DM", "Obesitas")) },
	{ t: "Kanker leher rahim (IVA / tes HPV DNA)", e: "🌸", how: "IVA positif → krioterapi/rujuk; HPV DNA tiap 5 th", when: "Tiap 3–5 th", ok: (a, s, f) => s === "P" && a >= 30 && a <= 69 && (has(f, "Aktif seksual", "Hamil") || a >= 30) },
	{ t: "Kanker payudara (SADANIS)", e: "🎗️", how: "SADARI tiap bulan; SADANIS oleh tenaga kesehatan", when: "Tahunan", ok: (a, s) => s === "P" && a >= 20 },
	{ t: "Kanker kolorektal (FIT/darah samar feses)", e: "🧫", how: "Positif → kolonoskopi", when: "Tahunan/2 tahunan", ok: (a, _s, f) => a >= 50 || (a >= 40 && has(f, "Riwayat keluarga kanker")) },
	{ t: "Kesehatan jiwa (PHQ-2/SRQ-20)", e: "🧠", how: "PHQ-2 ≥ 3 → PHQ-9 / konsul", when: "Tahunan & bila ada keluhan", ok: (a) => a >= 12 },
	{ t: "Skrining gejala TB", e: "🫁", how: "Batuk ≥ 2 mgg/demam/keringat malam/BB turun → TCM; kontak serumah → TPT", when: "Tiap kunjungan pada kelompok risiko", ok: (_a, _s, f) => has(f, "Kontak TB", "Diabetes", "HIV", "Merokok"), tone: "red" },
	{ t: "Tes HIV", e: "🎗️", how: "Tes cepat dengan konseling (KTS/TIPK)", when: "Minimal sekali; tiap 6–12 bln bila berisiko", ok: (a, _s, f) => has(f, "Hamil", "Perilaku seks", "Kontak TB", "Pengguna napza") || (a >= 15 && a <= 49 && has(f, "Aktif seksual")), tone: "red" },
	{ t: "Triple eliminasi (HIV, sifilis, hepatitis B)", e: "🤰", how: "Saat K1 kehamilan", when: "Setiap kehamilan", ok: (_a, _s, f) => has(f, "Hamil"), tone: "red" },
	{ t: "Visus & katarak", e: "👓", how: "Snellen; katarak → rujuk operasi", when: "Tiap 1–2 th", ok: (a) => a >= 40 },
	{ t: "Pendengaran (tes bisik/garpu tala)", e: "👂", how: "Gangguan → rujuk THT", when: "Tahunan", ok: (a) => a >= 60 },
	{ t: "Risiko jatuh & kognitif (TUG, Mini-Cog)", e: "🧓", how: "Lihat tab Poli khusus → Lansia", when: "Tahunan", ok: (a) => a >= 60 },
	{ t: "Konseling berhenti merokok", e: "🚭", how: "5A: Ask, Advise, Assess, Assist, Arrange; layanan UBM", when: "Tiap kunjungan", ok: (_a, _s, f) => has(f, "Merokok"), tone: "amber" },
	{ t: "Funduskopi, monofilamen & kreatinin/UACR", e: "🔬", how: "Skrining komplikasi DM", when: "Tahunan", ok: (_a, _s, f) => has(f, "Diabetes"), tone: "amber" },
	{ t: "Osteoporosis (DXA / FRAX)", e: "🦴", how: "Wanita pascamenopause berisiko", when: "Sekali usia ≥ 65", ok: (a, s) => s === "P" && a >= 65 },
];

// ------------------------------------------------------------------ ANC
export const ANC_K = [
	{ k: "K1", w: [0, 12], t: "TM1 — dengan dokter: USG, triple eliminasi, Hb, golongan darah, gula darah" },
	{ k: "K2", w: [13, 20], t: "TM2 — TFU, DJJ, TD, LILA, TTD" },
	{ k: "K3", w: [21, 27], t: "TM2 — skrining preeklamsia, Hb ulang bila anemia" },
	{ k: "K4", w: [28, 32], t: "TM3 — letak janin, protein urin bila TD tinggi" },
	{ k: "K5", w: [33, 36], t: "TM3 — dengan dokter: USG, rencana persalinan & P4K" },
	{ k: "K6", w: [37, 41], t: "TM3 — persiapan persalinan, tanda persalinan" },
];
export const ANC_DANGER = ["Perdarahan", "Ketuban pecah", "Kejang", "Demam tinggi", "Nyeri kepala hebat/pandangan kabur", "Bengkak wajah & tangan", "Gerak janin berkurang", "Muntah terus"];

// ------------------------------------------------------------------ imunisasi anak (bulan)
export const IMUN: [number, string][] = [
	[0, "Hepatitis B0 (< 24 jam)"], [1, "BCG, Polio tetes 1"], [2, "DPT-HB-Hib 1, Polio tetes 2, PCV 1, Rotavirus 1"], [3, "DPT-HB-Hib 2, Polio tetes 3, PCV 2, Rotavirus 2"],
	[4, "DPT-HB-Hib 3, Polio tetes 4, IPV 1, Rotavirus 3"], [9, "Campak-Rubela (MR) 1, IPV 2"], [12, "PCV 3 (booster)"], [18, "DPT-HB-Hib lanjutan, MR 2"],
	[60, "BIAS kelas 1 SD: MR, DT"], [84, "BIAS kelas 2 SD: Td; HPV (perempuan kelas 5–6)"],
];
export const KPSP_AGES = [3, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48, 54, 60, 66, 72];

// ------------------------------------------------------------------ lansia
export const BARTHEL: [string, [number, string][]][] = [
	["Makan", [[0, "Tidak mampu"], [5, "Perlu bantuan"], [10, "Mandiri"]]],
	["Mandi", [[0, "Bergantung"], [5, "Mandiri"]]],
	["Perawatan diri", [[0, "Perlu bantuan"], [5, "Mandiri"]]],
	["Berpakaian", [[0, "Bergantung"], [5, "Sebagian"], [10, "Mandiri"]]],
	["BAB", [[0, "Inkontinen"], [5, "Kadang"], [10, "Kontinen"]]],
	["BAK", [[0, "Inkontinen/kateter"], [5, "Kadang"], [10, "Kontinen"]]],
	["Toilet", [[0, "Bergantung"], [5, "Perlu bantuan"], [10, "Mandiri"]]],
	["Pindah kursi–tempat tidur", [[0, "Tidak mampu"], [5, "Bantuan besar"], [10, "Bantuan kecil"], [15, "Mandiri"]]],
	["Mobilitas", [[0, "Tidak mampu"], [5, "Kursi roda"], [10, "Jalan dibantu"], [15, "Mandiri"]]],
	["Naik tangga", [[0, "Tidak mampu"], [5, "Perlu bantuan"], [10, "Mandiri"]]],
];

// ------------------------------------------------------------------ KB (WHO MEC disederhanakan)
export const KB_COND = ["Menyusui < 6 minggu", "Menyusui 6 mgg–6 bln", "Pascasalin < 21 hari (tidak menyusui)", "Hipertensi ≥ 160/100", "Hipertensi terkontrol", "Merokok usia ≥ 35 th", "Migren dengan aura", "Riwayat trombosis/stroke", "Diabetes dengan komplikasi", "Kanker payudara", "Perdarahan vagina belum jelas", "IMS/PID aktif", "Ingin hamil < 1 tahun lagi", "Tidak ingin anak lagi"];
export interface KbM { k: string; t: string; e: string; eff: string; note: string; bad: string[]; warn: string[] }
export const KB_M: KbM[] = [
	{ k: "pil", t: "Pil kombinasi", e: "💊", eff: "91–99%", note: "Diminum tiap hari, kesuburan cepat kembali", bad: ["Menyusui < 6 minggu", "Pascasalin < 21 hari (tidak menyusui)", "Hipertensi ≥ 160/100", "Merokok usia ≥ 35 th", "Migren dengan aura", "Riwayat trombosis/stroke", "Kanker payudara", "Diabetes dengan komplikasi"], warn: ["Menyusui 6 mgg–6 bln", "Hipertensi terkontrol"] },
	{ k: "s1", t: "Suntik 1 bulan (kombinasi)", e: "💉", eff: "94–99%", note: "Ulang tiap 4 minggu (±7 hari)", bad: ["Menyusui < 6 minggu", "Pascasalin < 21 hari (tidak menyusui)", "Hipertensi ≥ 160/100", "Merokok usia ≥ 35 th", "Migren dengan aura", "Riwayat trombosis/stroke", "Kanker payudara"], warn: ["Menyusui 6 mgg–6 bln", "Hipertensi terkontrol"] },
	{ k: "s3", t: "Suntik 3 bulan (DMPA)", e: "💉", eff: "96–99%", note: "Aman untuk menyusui; kesuburan kembali 6–10 bulan", bad: ["Kanker payudara"], warn: ["Hipertensi ≥ 160/100", "Riwayat trombosis/stroke", "Diabetes dengan komplikasi", "Perdarahan vagina belum jelas", "Ingin hamil < 1 tahun lagi"] },
	{ k: "pp", t: "Pil progestin (minipil)", e: "💊", eff: "91–99%", note: "Cocok saat menyusui; harus tepat jam", bad: ["Kanker payudara"], warn: ["Riwayat trombosis/stroke"] },
	{ k: "implan", t: "Implan", e: "🪡", eff: "> 99%", note: "3 tahun; aman menyusui; haid bisa tidak teratur", bad: ["Kanker payudara"], warn: ["Perdarahan vagina belum jelas", "Riwayat trombosis/stroke"] },
	{ k: "iud", t: "IUD tembaga (AKDR)", e: "➰", eff: "> 99%", note: "Hingga 10 tahun; non-hormonal; pasang < 48 jam atau ≥ 4 minggu pascasalin", bad: ["IMS/PID aktif", "Perdarahan vagina belum jelas"], warn: [] },
	{ k: "kondom", t: "Kondom", e: "🛡️", eff: "82–98%", note: "Satu-satunya yang juga mencegah IMS/HIV", bad: [], warn: [] },
	{ k: "mow", t: "Tubektomi / vasektomi (MOW/MOP)", e: "✂️", eff: "> 99%", note: "Permanen — konseling matang, informed consent", bad: [], warn: ["Ingin hamil < 1 tahun lagi"] },
];
