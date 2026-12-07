/**
 * MedPro 3.7 — Data tambahan modul Obat: hati (Child-Pugh), pemantauan & efek samping penting, QT memanjang,
 * interaksi herbal/jamu/makanan, konversi antarobat, tapering, obat program, dan formularium awal.
 * Dirangkum dengan bahasa sendiri dari: BNF 85 (Hepatic impairment), CredibleMeds QTdrugs (ringkas), NIH LiverTox,
 * Stockley's Herbal Medicines Interactions, ADA/PERKENI 2021–2024 (insulin), ACC/AHA 2018 & PERKI (statin),
 * PNPK TB 2020, Pedoman Malaria 2020, Pedoman Eliminasi Filariasis (POPM), PNPK HIV 2019, Fornas 2023.
 * Bukan pengganti label produk & pedoman terbaru.
 */

// ---------------------------------------------------------------- hati
export interface HepNote { a: string; b: string; c: string; avoid?: "c" | "bc" | "all" }
export const HEP: Record<string, HepNote> = {
	paracetamol: { a: "Dosis lazim; maks 3 g/hari bila peminum alkohol/malnutrisi", b: "Maks 2 g/hari", c: "Maks 2 g/hari, interval ≥ 6 jam" },
	ibuprofen: { a: "Hati-hati (retensi cairan, perdarahan)", b: "Hindari (gagal ginjal, perdarahan varises)", c: "Hindari", avoid: "bc" },
	diklofenak: { a: "Hati-hati, pantau SGPT", b: "Hindari", c: "Hindari", avoid: "bc" },
	mefenamat: { a: "Hati-hati", b: "Hindari", c: "Hindari", avoid: "bc" },
	ketorolak: { a: "Hati-hati, maks 5 hari", b: "Hindari", c: "Hindari", avoid: "bc" },
	tramadol: { a: "Dosis lazim", b: "50 mg tiap 12 jam", c: "Hindari", avoid: "c" },
	morfin: { a: "Kurangi dosis, interval lebih panjang", b: "Mulai 50% dosis, pantau sedasi (dapat memicu ensefalopati)", c: "Hindari / sangat hati-hati", avoid: "c" },
	kodein: { a: "Hati-hati", b: "Hindari", c: "Hindari", avoid: "bc" },
	fentanil: { a: "Dosis lazim, titrasi", b: "Kurangi dosis", c: "Kurangi dosis, pantau ketat" },
	diazepam: { a: "Kurangi dosis", b: "Hindari (memicu ensefalopati hepatik)", c: "Hindari", avoid: "bc" },
	alprazolam: { a: "Kurangi dosis", b: "Hindari", c: "Hindari", avoid: "bc" },
	lorazepam: { a: "Pilihan benzodiazepin bila terpaksa (tanpa metabolit aktif)", b: "Dosis rendah, pantau", c: "Hindari bila mungkin", avoid: "c" },
	midazolam: { a: "Kurangi dosis", b: "Kurangi dosis, pantau", c: "Hindari kecuali sedasi terpantau" },
	metformin: { a: "Hati-hati bila peminum alkohol", b: "Hindari (asidosis laktat)", c: "Hindari", avoid: "bc" },
	glibenklamid: { a: "Hati-hati (hipoglikemia)", b: "Hindari", c: "Hindari", avoid: "bc" },
	simvastatin: { a: "Hindari bila SGPT > 3× normal", b: "Hindari (penyakit hati aktif)", c: "Kontraindikasi", avoid: "bc" },
	atorvastatin: { a: "Hindari bila SGPT > 3× normal", b: "Hindari (penyakit hati aktif)", c: "Kontraindikasi", avoid: "bc" },
	rosuvastatin: { a: "Hati-hati", b: "Hindari", c: "Kontraindikasi", avoid: "bc" },
	isoniazid: { a: "Pantau SGPT tiap 2–4 minggu", b: "Rujuk: regimen OAT sesuai fungsi hati", c: "Rujuk — regimen tanpa/dengan sedikit obat hepatotoksik", avoid: "c" },
	rifampisin: { a: "Pantau SGPT & bilirubin", b: "Rujuk: regimen disesuaikan", c: "Rujuk", avoid: "c" },
	pirazinamid: { a: "Pantau SGPT", b: "Hindari pada penyakit hati kronik bermakna", c: "Hindari", avoid: "bc" },
	metronidazol: { a: "Dosis lazim", b: "Dosis lazim, pantau", c: "50% dosis (tiap 12 jam)" },
	ketokonazol: { a: "Ketokonazol ORAL hindari (hepatotoksik) — topikal aman", b: "Hindari oral", c: "Hindari oral", avoid: "all" },
	flukonazol: { a: "Hati-hati, pantau SGPT", b: "Hati-hati", c: "Hati-hati, pertimbangkan pengurangan dosis" },
	valproat: { a: "Hindari bila ada penyakit hati", b: "Kontraindikasi", c: "Kontraindikasi", avoid: "all" },
	karbamazepin: { a: "Hati-hati, pantau SGPT", b: "Hindari", c: "Hindari", avoid: "bc" },
	fenitoin: { a: "Pantau kadar (albumin rendah → fraksi bebas naik)", b: "Kurangi dosis, pantau kadar", c: "Kurangi dosis, pantau kadar" },
	amiodaron: { a: "Pantau SGPT", b: "Hindari bila mungkin", c: "Hindari", avoid: "bc" },
	warfarin: { a: "Respons meningkat — mulai dosis rendah", b: "INR dasar sering memanjang — hindari bila mungkin", c: "Hindari", avoid: "c" },
	metotreksat: { a: "Kontraindikasi bila penyakit hati bermakna", b: "Kontraindikasi", c: "Kontraindikasi", avoid: "all" },
	allopurinol: { a: "Kurangi dosis, pantau SGPT", b: "Kurangi dosis", c: "Kurangi dosis" },
	omeprazol: { a: "Dosis lazim", b: "Maks 20 mg/hari", c: "Maks 20 mg/hari" },
	esomeprazol: { a: "Dosis lazim", b: "Dosis lazim", c: "Maks 20 mg/hari" },
	pantoprazol: { a: "Dosis lazim", b: "Maks 20 mg/hari", c: "Maks 20 mg/hari" },
	spironolakton: { a: "Pilihan untuk asites", b: "Pilihan untuk asites, pantau K & Na", c: "Hati-hati — dapat memicu ensefalopati via gangguan elektrolit" },
	propranolol: { a: "Profilaksis varises: titrasi nadi 55–60", b: "Kurangi dosis", c: "Hati-hati (hipotensi pada asites refrakter)" },
	klorpromazin: { a: "Hati-hati", b: "Hindari", c: "Hindari", avoid: "bc" },
	haloperidol: { a: "Dosis rendah", b: "Hati-hati", c: "Hindari bila mungkin" },
	amitriptilin: { a: "Dosis rendah", b: "Hindari", c: "Hindari", avoid: "bc" },
	seftriakson: { a: "Dosis lazim", b: "Dosis lazim (kurangi bila juga gagal ginjal)", c: "Maks 2 g/hari bila disertai gagal ginjal" },
	klindamisin: { a: "Dosis lazim", b: "Hati-hati", c: "Kurangi dosis" },
	doksisiklin: { a: "Dosis lazim", b: "Hati-hati", c: "Hindari", avoid: "c" },
	laktulosa: { a: "—", b: "Ensefalopati: titrasi hingga BAB lembek 2–3×/hari", c: "Ensefalopati: titrasi hingga BAB lembek 2–3×/hari" },
	nifedipin: { a: "Kurangi dosis", b: "Kurangi dosis", c: "Hindari", avoid: "c" },
	amlodipin: { a: "Mulai 2,5 mg", b: "Mulai 2,5 mg", c: "Mulai 2,5 mg, titrasi pelan" },
	klopidogrel: { a: "Dosis lazim", b: "Hati-hati (risiko perdarahan)", c: "Hindari", avoid: "c" },
	rivaroxaban: { a: "Dosis lazim", b: "Hindari (koagulopati)", c: "Kontraindikasi", avoid: "bc" },
	apixaban: { a: "Dosis lazim", b: "Hati-hati", c: "Hindari", avoid: "c" },
};
export function childPugh(o: { bil: number; alb: number; inr: number; asc: 1 | 2 | 3; enc: 1 | 2 | 3 }) {
	const b = o.bil < 2 ? 1 : o.bil <= 3 ? 2 : 3;
	const a = o.alb > 3.5 ? 1 : o.alb >= 2.8 ? 2 : 3;
	const i = o.inr < 1.7 ? 1 : o.inr <= 2.3 ? 2 : 3;
	const s = b + a + i + o.asc + o.enc;
	return { s, cls: (s <= 6 ? "a" : s <= 9 ? "b" : "c") as "a" | "b" | "c" };
}

// ---------------------------------------------------------------- pemantauan & efek samping penting
export const MON: { ids: string[]; t: string; se: string[]; mon: string[] }[] = [
	{ ids: ["isoniazid", "rifampisin", "pirazinamid", "etambutol"], t: "OAT", se: ["Hepatotoksik (mual, muntah, kuning)", "Neuropati perifer (isoniazid)", "Gangguan penglihatan & buta warna merah-hijau (etambutol)", "Nyeri sendi/asam urat naik (pirazinamid)", "Urin/air mata kemerahan (rifampisin — normal)"], mon: ["SGOT/SGPT awal pada risiko (alkohol, HIV, hepatitis, lansia) & bila ada gejala", "Visus & tes warna sebelum dan tiap bulan bila memakai etambutol", "Beri piridoksin 10–25 mg/hari bersama isoniazid", "Rifampisin menurunkan efek KB hormonal, ARV, warfarin — sesuaikan"] },
	{ ids: ["metformin"], t: "Metformin", se: ["Diare, mual, rasa logam (kurangi dengan dosis bertahap/sesudah makan)", "Defisiensi vitamin B12 jangka panjang", "Asidosis laktat (jarang)"], mon: ["eGFR sebelum mulai & minimal tiap tahun (tiap 3–6 bulan bila eGFR < 60)", "B12 bila neuropati/anemia", "Hentikan sementara saat dehidrasi berat, sepsis, atau kontras IV pada eGFR < 60"] },
	{ ids: ["kaptopril", "ramipril", "lisinopril", "kandesartan", "losartan", "valsartan"], t: "ACE inhibitor / ARB", se: ["Batuk kering (ACE inhibitor)", "Hiperkalemia", "Kenaikan kreatinin", "Angioedema (jarang, bisa fatal)", "Hipotensi dosis pertama"], mon: ["Kalium & kreatinin 1–2 minggu setelah mulai/naik dosis, lalu berkala", "Kreatinin naik > 30% → turunkan/hentikan & cari stenosis arteri renalis", "Kontraindikasi pada kehamilan"] },
	{ ids: ["spironolakton"], t: "Spironolakton", se: ["Hiperkalemia", "Ginekomastia, nyeri payudara"], mon: ["Kalium & kreatinin pada minggu 1, 4, lalu tiap 3 bulan", "Hindari bersama suplemen kalium/garam pengganti"] },
	{ ids: ["furosemid", "hct"], t: "Diuretik", se: ["Hipokalemia, hiponatremia, dehidrasi", "Hiperurisemia & hiperglikemia (tiazid)", "Ototoksik (furosemid IV cepat dosis tinggi)"], mon: ["Elektrolit & kreatinin 1–2 minggu setelah mulai, lalu berkala", "Berat badan harian pada gagal jantung", "Asam urat & gula darah (tiazid)"] },
	{ ids: ["simvastatin", "atorvastatin", "rosuvastatin"], t: "Statin", se: ["Nyeri otot (miopati), rabdomiolisis (jarang)", "Kenaikan enzim hati", "Sedikit menaikkan risiko diabetes"], mon: ["Profil lipid 4–12 minggu setelah mulai, lalu tiap 3–12 bulan", "SGPT awal; CK bila nyeri/lemah otot", "Interaksi: klaritromisin, eritromisin, azol, jus grapefruit (terutama simvastatin)"] },
	{ ids: ["amiodaron"], t: "Amiodaron", se: ["Hipo/hipertiroid", "Fibrosis paru", "Hepatotoksik", "Deposit kornea, fotosensitif, kulit biru keabuan", "Bradikardia, QT memanjang"], mon: ["TSH & SGPT awal lalu tiap 6 bulan", "Rontgen toraks & keluhan sesak/batuk", "EKG (QT, nadi)", "Interaksi: warfarin & digoksin (turunkan dosisnya)"] },
	{ ids: ["digoksin"], t: "Digoksin", se: ["Mual, muntah, gangguan penglihatan kuning", "Bradikardia, aritmia"], mon: ["Kadar digoksin (target 0,5–0,9 ng/mL pada gagal jantung)", "Kalium (hipokalemia memicu toksisitas) & kreatinin", "Nadi < 60 → tahan dosis"] },
	{ ids: ["warfarin"], t: "Warfarin", se: ["Perdarahan", "Nekrosis kulit (jarang)"], mon: ["INR tiap 3–7 hari saat mulai, lalu tiap 4–12 minggu bila stabil", "Cek INR bila ada antibiotik/obat baru", "Edukasi tanda perdarahan & konsistensi sayuran hijau"] },
	{ ids: ["heparin", "enoksaparin"], t: "Heparin / LMWH", se: ["Perdarahan", "Trombositopenia akibat heparin (HIT) hari 5–14"], mon: ["Trombosit awal & tiap 2–3 hari (hari 4–14)", "aPTT (heparin)", "Kreatinin (enoksaparin; < 30 → 1× sehari)"] },
	{ ids: ["apixaban", "rivaroxaban"], t: "Antikoagulan oral langsung (DOAC)", se: ["Perdarahan"], mon: ["Kreatinin & Hb awal lalu tiap 6–12 bulan (lebih sering bila lansia/CKD)", "Cek kriteria pengurangan dosis"] },
	{ ids: ["litium"], t: "Litium", se: ["Tremor, poliuria, hipotiroid, toksik (mual, ataksia, bingung)"], mon: ["Kadar litium 12 jam pasca dosis (0,6–1,0 mmol/L) tiap minggu saat titrasi, lalu tiap 3 bulan", "TSH & kreatinin tiap 6 bulan", "Hindari dehidrasi, OAINS, ACE-i, diuretik tiazid"] },
	{ ids: ["valproat"], t: "Valproat", se: ["Hepatotoksik (terutama anak < 2 tahun)", "Pankreatitis", "Trombositopenia, tremor, berat badan naik", "SANGAT teratogenik"], mon: ["SGPT & trombosit sebelum mulai lalu tiap 3–6 bulan pertama", "Hindari pada perempuan usia subur kecuali tidak ada alternatif + kontrasepsi efektif"] },
	{ ids: ["karbamazepin"], t: "Karbamazepin", se: ["SJS/TEN (risiko tinggi pada HLA-B*1502 — sering pada ras Asia)", "Hiponatremia", "Leukopenia, ruam, diplopia, ataksia"], mon: ["Darah lengkap, natrium & SGPT awal lalu berkala", "Interaksi: penginduksi enzim (menurunkan efek KB, warfarin)"] },
	{ ids: ["fenitoin"], t: "Fenitoin", se: ["Hiperplasia gusi, hirsutisme", "Nistagmus, ataksia (toksik)", "SJS"], mon: ["Kadar fenitoin (10–20 mg/L; koreksi albumin)", "Kebersihan gigi"] },
	{ ids: ["allopurinol"], t: "Allopurinol", se: ["Ruam → SJS/DRESS (HLA-B*5801)", "Serangan gout saat mulai"], mon: ["Mulai 100 mg (50 mg bila CKD), naikkan bertahap hingga asam urat < 6 mg/dL", "Hentikan segera bila ruam", "Profilaksis kolkisin/OAINS 3–6 bulan awal"] },
	{ ids: ["kolkisin"], t: "Kolkisin", se: ["Diare, mual (tanda dosis berlebih)", "Miopati, depresi sumsum tulang (toksik)"], mon: ["Kurangi dosis pada CKD", "Interaksi berbahaya: klaritromisin, eritromisin, azol, verapamil/diltiazem"] },
	{ ids: ["metotreksat"], t: "Metotreksat", se: ["Supresi sumsum tulang", "Hepatotoksik, pneumonitis", "Stomatitis"], mon: ["Darah lengkap, SGPT, kreatinin tiap 2–4 minggu saat mulai, lalu tiap 1–3 bulan", "SATU KALI SEMINGGU + asam folat", "Hindari kotrimoksazol (toksisitas sumsum)"] },
	{ ids: ["olanzapin", "kuetiapin", "risperidon", "haloperidol", "klorpromazin"], t: "Antipsikotik", se: ["Sindrom metabolik (berat badan, gula, lipid) — terutama olanzapin/kuetiapin", "Ekstrapiramidal, akatisia (haloperidol, risperidon)", "Hiperprolaktinemia", "QT memanjang", "Sindrom neuroleptik maligna (demam, rigid, bingung)"], mon: ["Berat badan/lingkar perut, GDP, lipid awal, 3 bulan, lalu tahunan", "EKG bila ada risiko QT", "Periksa EPS tiap kunjungan"] },
	{ ids: ["fluoksetin", "sertralin", "escitalopram", "amitriptilin", "mirtazapin"], t: "Antidepresan", se: ["Mual, gelisah awal (SSRI)", "Ide bunuh diri meningkat pada awal terapi (usia < 25)", "Hiponatremia pada lansia (SSRI)", "Sindrom serotonin bila dikombinasi tramadol/triptan", "Antikolinergik & QT (amitriptilin)"], mon: ["Kontrol 1–2 minggu setelah mulai (risiko bunuh diri)", "Natrium pada lansia", "Jangan dihentikan mendadak — tapering"] },
	{ ids: ["insulin", "glargin", "glibenklamid", "glimepirid", "gliklazid"], t: "Insulin & sulfonilurea", se: ["Hipoglikemia", "Berat badan naik"], mon: ["Gula darah mandiri (puasa & 2 jam PP)", "HbA1c tiap 3 bulan", "Edukasi tanda & penanganan hipoglikemia (aturan 15-15)"] },
	{ ids: ["empagliflozin", "dapagliflozin"], t: "SGLT2 inhibitor", se: ["Infeksi jamur genital, ISK", "Ketoasidosis euglikemik (jarang)", "Dehidrasi/hipotensi"], mon: ["eGFR awal & berkala (penurunan awal kecil adalah wajar)", "Hentikan 3 hari sebelum operasi besar & saat sakit akut (sick day rule)"] },
	{ ids: ["ptu", "metimazol"], t: "Antitiroid", se: ["Agranulositosis (demam + nyeri tenggorok → stop & cek darah lengkap)", "Hepatotoksik (PTU)", "Ruam"], mon: ["FT4 tiap 4–6 minggu saat titrasi", "Darah lengkap bila demam/nyeri tenggorok", "SGPT (PTU)"] },
	{ ids: ["levotiroksin"], t: "Levotiroksin", se: ["Gejala hipertiroid bila dosis berlebih (berdebar, AF, osteoporosis)"], mon: ["TSH 6–8 minggu setelah mulai/ubah dosis, lalu tiap 6–12 bulan", "Minum perut kosong, jarak 4 jam dari kalsium/zat besi"] },
	{ ids: ["prednison", "metilprednisolon", "deksametason", "hidrokortison"], t: "Kortikosteroid sistemik", se: ["Hiperglikemia, hipertensi, retensi cairan", "Infeksi, ulkus peptik (bersama OAINS)", "Osteoporosis, katarak, glaukoma", "Supresi adrenal bila > 3 minggu"], mon: ["Gula darah & tekanan darah", "Jangka panjang: densitas tulang, mata, kalsium + vitamin D", "Tapering bila > 3 minggu atau dosis tinggi"] },
	{ ids: ["ibuprofen", "diklofenak", "mefenamat", "naproksen", "meloksikam", "celecoxib", "piroksikam", "ketorolak", "indometasin"], t: "OAINS", se: ["Dispepsia, ulkus & perdarahan saluran cerna", "Penurunan fungsi ginjal, hiperkalemia", "Retensi cairan, hipertensi", "Risiko kardiovaskular (terutama dosis tinggi jangka panjang)"], mon: ["Kreatinin & TD bila jangka panjang/lansia/CKD", "PPI pada usia > 65, riwayat ulkus, atau bersama antikoagulan/steroid"] },
	{ ids: ["gentamisin", "amikasin"], t: "Aminoglikosida", se: ["Nefrotoksik", "Ototoksik (pendengaran & keseimbangan — sering ireversibel)"], mon: ["Kreatinin tiap 2–3 hari", "Kadar lembah obat bila > 3 hari", "Keluhan telinga berdenging/vertigo"] },
	{ ids: ["vankomisin"], t: "Vankomisin", se: ["Nefrotoksik", "Red man syndrome (infus terlalu cepat)"], mon: ["Kadar lembah/AUC & kreatinin"] },
	{ ids: ["kloramfenikol", "tiamfenikol"], t: "Kloramfenikol", se: ["Supresi sumsum tulang (dose-dependent) & anemia aplastik (idiosinkratik)", "Gray baby syndrome pada neonatus"], mon: ["Darah lengkap tiap 2–3 hari bila > 7 hari", "Hindari pada neonatus"] },
	{ ids: ["kotrimoksazol"], t: "Kotrimoksazol", se: ["Ruam, SJS", "Hiperkalemia", "Supresi sumsum tulang"], mon: ["Kalium & kreatinin bila dosis tinggi/CKD", "Darah lengkap bila jangka panjang"] },
	{ ids: ["dapson", "primakuin"], t: "Dapson & primakuin", se: ["Hemolisis pada defisiensi G6PD", "Methemoglobinemia (dapson)"], mon: ["Tes G6PD bila tersedia sebelum mulai", "Hb & urin gelap pada minggu pertama"] },
	{ ids: ["hidroksiklorokuin"], t: "Hidroksiklorokuin", se: ["Retinopati (kumulatif)", "QT memanjang"], mon: ["Pemeriksaan mata awal & tahunan setelah 5 tahun", "Dosis ≤ 5 mg/kg BB aktual/hari"] },
	{ ids: ["tld", "tenofovir"], t: "Tenofovir (TDF)", se: ["Gangguan ginjal & tulang", "Berat badan naik (dolutegravir)"], mon: ["Kreatinin & urinalisis awal lalu tiap 6–12 bulan", "Viral load 6 bulan & 12 bulan, lalu tahunan", "TLD: jarak 2 jam sebelum/6 jam sesudah antasida, kalsium, zat besi"] },
	{ ids: ["nevirapin"], t: "Nevirapin", se: ["Ruam berat & hepatotoksik (terutama 6 minggu pertama)"], mon: ["SGPT minggu 2, 4, 8, 12", "Dosis lead-in 2 minggu"] },
	{ ids: ["aminofilin"], t: "Aminofilin / teofilin", se: ["Takikardia, aritmia, mual, kejang (toksik)"], mon: ["Kadar teofilin 10–20 mg/L bila tersedia", "Interaksi: siprofloksasin, eritromisin menaikkan kadar"] },
	{ ids: ["mgso4"], t: "MgSO₄", se: ["Hilang refleks patela, depresi napas, henti jantung (toksik)"], mon: ["Refleks patela, napas ≥ 12/menit, urin ≥ 30 mL/jam tiap jam", "Antidot: kalsium glukonat 1 g IV"] },
];

// ---------------------------------------------------------------- QT memanjang (ringkas, mengacu CredibleMeds)
export const QT_KNOWN = new Set(["amiodaron", "azitromisin", "eritromisin", "klaritromisin", "siprofloksasin", "levofloksasin", "haloperidol", "klorpromazin", "ondansetron", "domperidon", "hidroksiklorokuin", "flukonazol", "escitalopram", "donepezil"]);
export const QT_POSS = new Set(["amitriptilin", "fluoksetin", "sertralin", "kuetiapin", "olanzapin", "risperidon", "metoklopramid", "hidroksizin", "prometazin", "tramadol", "loperamid", "famotidin", "omeprazol", "esomeprazol", "lansoprazol", "pantoprazol", "furosemid", "hct", "dhp", "artemeter", "primakuin", "kina", "litium", "mirtazapin", "tamoksifen", "oksitosin", "salbutamol", "terbutalin", "metronidazol", "kotrimoksazol", "ketokonazol", "itrakonazol", "sumatriptan", "tld"]);
export function qtList(ids: string[]) { return { known: ids.filter((x) => QT_KNOWN.has(x)), poss: ids.filter((x) => QT_POSS.has(x)) }; }

// ---------------------------------------------------------------- herbal, jamu & makanan
export interface Herb { id: string; name: string; emoji: string; kind: "herbal" | "makanan" | "minuman"; ids: string[]; eff: string; act: string; sev: "mayor" | "sedang" | "minor" }
const ANTIKOAG = ["warfarin", "heparin", "enoksaparin", "apixaban", "rivaroxaban", "aspirin", "klopidogrel", "cilostazol"];
const DM = ["metformin", "glibenklamid", "glimepirid", "gliklazid", "insulin", "glargin", "pioglitazon", "sitagliptin", "akarbose", "empagliflozin", "dapagliflozin"];
const RAAS_K = ["kaptopril", "ramipril", "lisinopril", "kandesartan", "losartan", "valsartan", "spironolakton"];
export const HERBS: Herb[] = [
	{ id: "jahe", name: "Jahe", emoji: "🫚", kind: "herbal", ids: ANTIKOAG, eff: "Efek antiplatelet ringan → risiko perdarahan bertambah bila dikonsumsi banyak/ekstrak.", act: "Minuman jahe sesekali boleh; hindari ekstrak/kapsul jahe dosis tinggi; pantau tanda perdarahan/INR.", sev: "sedang" },
	{ id: "kunyit", name: "Kunyit / kurkumin", emoji: "🟡", kind: "herbal", ids: [...ANTIKOAG, ...DM], eff: "Menghambat agregasi trombosit & dapat menaikkan INR; dapat menurunkan gula darah.", act: "Hindari suplemen kurkumin bersama antikoagulan; pantau gula darah pada pasien DM.", sev: "sedang" },
	{ id: "temulawak", name: "Temulawak", emoji: "🌿", kind: "herbal", ids: ANTIKOAG, eff: "Kandungan kurkuminoid → potensi menambah efek antikoagulan (data terbatas).", act: "Hati-hati bersama antikoagulan; hindari pada sumbatan saluran empedu.", sev: "minor" },
	{ id: "bawangputih", name: "Bawang putih (suplemen)", emoji: "🧄", kind: "herbal", ids: ANTIKOAG, eff: "Ekstrak bawang putih menghambat trombosit → perdarahan.", act: "Bumbu masakan aman; hentikan suplemen 7 hari sebelum operasi.", sev: "sedang" },
	{ id: "ginkgo", name: "Ginkgo biloba", emoji: "🍃", kind: "herbal", ids: [...ANTIKOAG, "ibuprofen", "diklofenak", "naproksen", "meloksikam"], eff: "Antiplatelet → perdarahan (dilaporkan perdarahan intrakranial).", act: "Hindari bersama antikoagulan/antiplatelet/OAINS.", sev: "mayor" },
	{ id: "ginseng", name: "Ginseng", emoji: "🌱", kind: "herbal", ids: ["warfarin", ...DM], eff: "Dapat menurunkan efek warfarin (INR turun); menurunkan gula darah.", act: "Pantau INR & gula darah; sebaiknya dihindari.", sev: "sedang" },
	{ id: "sjw", name: "St John's wort", emoji: "🌼", kind: "herbal", ids: ["fluoksetin", "sertralin", "escitalopram", "tramadol", "kok", "levonorgestrel", "warfarin", "tld", "nevirapin", "digoksin"], eff: "Penginduksi enzim kuat → KB hormonal, ARV, warfarin, digoksin jadi tidak efektif; bersama SSRI/tramadol → sindrom serotonin.", act: "Hindari kombinasi.", sev: "mayor" },
	{ id: "mengkudu", name: "Mengkudu / noni", emoji: "🍈", kind: "herbal", ids: RAAS_K, eff: "Kaya kalium → hiperkalemia bersama ACE-i/ARB/spironolakton; laporan hepatotoksik.", act: "Hindari pada CKD dan pemakai ACE-i/ARB/spironolakton.", sev: "sedang" },
	{ id: "antidiabetik", name: "Pare, brotowali, daun salam, kayu manis, sambiloto", emoji: "🥒", kind: "herbal", ids: DM, eff: "Efek menurunkan gula darah ditambah obat → risiko hipoglikemia.", act: "Bila tetap dikonsumsi, pantau gula darah lebih sering & jangan ganti obat dengan jamu.", sev: "sedang" },
	{ id: "habbatussauda", name: "Habbatussauda (jintan hitam)", emoji: "⚫", kind: "herbal", ids: [...ANTIKOAG, ...DM, "amlodipin", "kaptopril"], eff: "Dapat menurunkan gula darah & tekanan darah, efek antiplatelet ringan (data terbatas).", act: "Pantau gula darah, tekanan darah, tanda perdarahan.", sev: "minor" },
	{ id: "jamubko", name: "Jamu pegal linu / asam urat / penggemuk tanpa izin", emoji: "⚠️", kind: "herbal", ids: ["prednison", "deksametason", "metilprednisolon", "ibuprofen", "diklofenak", "mefenamat", "aspirin", "warfarin", "glibenklamid", "metformin", "insulin"], eff: "Sering dicampur Bahan Kimia Obat (BKO) ilegal: deksametason, fenilbutazon, parasetamol, sildenafil → Cushing, perdarahan lambung, krisis adrenal bila dihentikan.", act: "Tanyakan aktif! Curiga BKO bila wajah bulat, gula/TD sulit terkontrol, perdarahan lambung. Cek nomor izin di cekbpom.pom.go.id.", sev: "mayor" },
	{ id: "grapefruit", name: "Jeruk bali / grapefruit", emoji: "🍊", kind: "makanan", ids: ["simvastatin", "atorvastatin", "amlodipin", "nifedipin", "sildenafil", "karbamazepin", "amiodaron"], eff: "Menghambat CYP3A4 usus → kadar obat naik (miopati, hipotensi, toksik).", act: "Hindari jus/buah dalam jumlah banyak selama terapi.", sev: "sedang" },
	{ id: "kalium", name: "Pisang, alpukat, garam pengganti (KCl)", emoji: "🍌", kind: "makanan", ids: RAAS_K, eff: "Asupan kalium tinggi + ACE-i/ARB/spironolakton → hiperkalemia, terutama pada CKD.", act: "Hindari garam pengganti; batasi buah tinggi kalium bila K serum tinggi/CKD.", sev: "sedang" },
	{ id: "vitk", name: "Sayuran hijau tinggi vitamin K (bayam, brokoli, daun singkong)", emoji: "🥬", kind: "makanan", ids: ["warfarin"], eff: "Vitamin K melawan efek warfarin → INR turun.", act: "Tidak perlu dilarang — jaga porsi tetap konsisten setiap hari.", sev: "sedang" },
	{ id: "susu", name: "Susu, kalsium, antasida, zat besi", emoji: "🥛", kind: "makanan", ids: ["doksisiklin", "siprofloksasin", "levofloksasin", "levotiroksin", "alendronat", "tld", "sulfasferosus"], eff: "Kation (Ca, Mg, Al, Fe) mengikat obat → penyerapan turun drastis.", act: "Beri jarak 2 jam sebelum atau 4–6 jam sesudah.", sev: "sedang" },
	{ id: "alkohol", name: "Alkohol", emoji: "🍺", kind: "minuman", ids: ["metronidazol", "tinidazol", "paracetamol", "diazepam", "alprazolam", "lorazepam", "morfin", "tramadol", "kodein", "metformin", "glibenklamid", "glimepirid", "warfarin", "amitriptilin"], eff: "Reaksi disulfiram (metronidazol), hepatotoksik (parasetamol), depresi napas (benzodiazepin/opioid), asidosis laktat (metformin), hipoglikemia (sulfonilurea).", act: "Hindari selama terapi (metronidazol: hingga 3 hari setelah selesai).", sev: "mayor" },
	{ id: "kopi", name: "Kopi / kafein", emoji: "☕", kind: "minuman", ids: ["aminofilin", "siprofloksasin", "levotiroksin", "sulfasferosus"], eff: "Efek kafein bertambah dengan teofilin/siprofloksasin (berdebar, sulit tidur); kopi menurunkan penyerapan zat besi & levotiroksin.", act: "Kurangi kopi; beri jarak ≥ 1 jam dengan levotiroksin/zat besi.", sev: "minor" },
	{ id: "teh", name: "Teh", emoji: "🍵", kind: "minuman", ids: ["sulfasferosus", "asamfolat"], eff: "Tanin mengikat zat besi → penyerapan turun.", act: "Minum tablet tambah darah dengan air putih/jus jeruk, jarak 2 jam dari teh.", sev: "minor" },
	{ id: "lemak", name: "Makanan berlemak", emoji: "🥑", kind: "makanan", ids: ["griseofulvin", "albendazol"], eff: "Meningkatkan penyerapan (menguntungkan).", act: "Griseofulvin & albendazol (untuk infeksi jaringan) diminum bersama makanan berlemak.", sev: "minor" },
	{ id: "kosong", name: "Perlu perut kosong", emoji: "⏱️", kind: "makanan", ids: ["rifampisin", "isoniazid", "levotiroksin", "alendronat", "omeprazol", "lansoprazol", "esomeprazol", "pantoprazol"], eff: "Makanan menurunkan penyerapan atau efek obat.", act: "Minum 30–60 menit sebelum makan (alendronat: tegak 30 menit, air putih penuh).", sev: "minor" },
];

// ---------------------------------------------------------------- konversi
export interface Conv { id: string; name: string; emoji: string; unit: string; note: string; items: { id: string; name: string; eq: number; extra?: string }[] }
export const CONVS: Conv[] = [
	{ id: "steroid", name: "Kortikosteroid", emoji: "🧪", unit: "mg", note: "Ekuivalen efek glukokortikoid (antiinflamasi). Hidrokortison & kortison punya efek mineralokortikoid bermakna; deksametason/betametason hampir tidak.", items: [
		{ id: "hidrokortison", name: "Hidrokortison", eq: 20, extra: "kerja singkat 8–12 jam · mineralokortikoid kuat" }, { id: "prednison", name: "Prednison / prednisolon", eq: 5, extra: "kerja sedang 12–36 jam" },
		{ id: "metilprednisolon", name: "Metilprednisolon", eq: 4, extra: "kerja sedang · mineralokortikoid minimal" }, { id: "triamsinolon", name: "Triamsinolon", eq: 4, extra: "kerja sedang" },
		{ id: "deksametason", name: "Deksametason", eq: 0.75, extra: "kerja panjang 36–72 jam · tanpa mineralokortikoid" }, { id: "betametason", name: "Betametason", eq: 0.6, extra: "kerja panjang" }] },
	{ id: "statin", name: "Statin (intensitas)", emoji: "🫀", unit: "mg", note: "Kekuatan menurunkan LDL setara (perkiraan): intensitas tinggi ≥ 50%, sedang 30–49%, rendah < 30%.", items: [
		{ id: "rosuvastatin", name: "Rosuvastatin", eq: 5, extra: "5–10 mg sedang · 20–40 mg tinggi" }, { id: "atorvastatin", name: "Atorvastatin", eq: 10, extra: "10–20 mg sedang · 40–80 mg tinggi" },
		{ id: "simvastatin", name: "Simvastatin", eq: 40, extra: "20–40 mg sedang · maks 40 mg (80 mg tidak dianjurkan)" }] },
	{ id: "ppi", name: "PPI", emoji: "🔥", unit: "mg", note: "Dosis standar setara untuk tukak/GERD.", items: [
		{ id: "omeprazol", name: "Omeprazol", eq: 20 }, { id: "esomeprazol", name: "Esomeprazol", eq: 20 }, { id: "lansoprazol", name: "Lansoprazol", eq: 30 }, { id: "pantoprazol", name: "Pantoprazol", eq: 40 }] },
	{ id: "loop", name: "Diuretik loop", emoji: "💧", unit: "mg", note: "Furosemid oral bioavailabilitas ± 50% → dosis IV kira-kira setengah oral.", items: [
		{ id: "furosemid", name: "Furosemid oral", eq: 40 }, { id: "furosemid-iv", name: "Furosemid IV", eq: 20 }, { id: "bumetanid", name: "Bumetanid", eq: 1 }, { id: "torasemid", name: "Torasemid", eq: 20 }] },
	{ id: "benzo", name: "Benzodiazepin", emoji: "😴", unit: "mg", note: "Perkiraan ekuivalen oral untuk beralih/tapering; respons individual bervariasi — titrasi menurut gejala.", items: [
		{ id: "diazepam", name: "Diazepam", eq: 10, extra: "waktu paruh panjang — cocok untuk tapering" }, { id: "lorazepam", name: "Lorazepam", eq: 1 }, { id: "alprazolam", name: "Alprazolam", eq: 0.5 }, { id: "klonazepam", name: "Klonazepam", eq: 0.5 }] },
];
export const INSULIN_TIPS = [
	"Mulai insulin basal: 10 unit/hari atau 0,1–0,2 unit/kg malam hari; naikkan 2 unit tiap 3 hari sampai GDP 80–130 mg/dL.",
	"NPH 1× sehari → glargin: dosis sama (1:1). NPH 2× sehari → glargin: 80% dari total NPH, 1× sehari.",
	"Basal–bolus dari awal: total 0,4–0,5 unit/kg/hari → 50% basal, 50% prandial dibagi 3 sebelum makan.",
	"Insulin drip IV → subkutan: ± 80% kebutuhan 24 jam terakhir (50% basal, 50% prandial); suntik basal 2 jam sebelum drip dihentikan.",
	"Insulin campuran (premix) → basal-bolus: total dosis sama, bagi 50% basal & 50% prandial, lalu titrasi.",
];

// ---------------------------------------------------------------- obat program tambahan
export const POPM_FILARIA: [string, string, string, string][] = [
	["2–5 tahun", "1 tablet (100 mg)", "1 tablet (400 mg)", "—"],
	["6–14 tahun", "2 tablet (200 mg)", "1 tablet (400 mg)", "—"],
	["≥ 15 tahun", "3 tablet (300 mg)", "1 tablet (400 mg)", "—"],
];

// ---------------------------------------------------------------- formularium awal (perkiraan Fornas — sesuaikan)
export const FKTP_SEED = new Set(["paracetamol", "ibuprofen", "mefenamat", "amoksisilin", "kotrimoksazol", "metronidazol", "siprofloksasin", "eritromisin", "doksisiklin", "tetrasiklinsm", "kloramfenikol", "gentamisin", "seftriakson", "isoniazid", "rifampisin", "pirazinamid", "etambutol", "albendazol", "pirantel", "mebendazol", "dhp", "primakuin", "kina", "artesunat", "asiklovir", "nistatin", "mikonazol", "ketokonazol", "salep24", "permetrin", "hidrokortisontop", "betametason", "gentamisintop", "ctm", "setirizin", "deksametason", "prednison", "metilprednisolon", "salbutamol", "aminofilin", "ambroksol", "guaifenesin", "dekstrometorfan", "antasida", "omeprazol", "ranitidin", "domperidon", "metoklopramid", "oralit", "zinc", "loperamid", "bisakodil", "hiosin", "amlodipin", "kaptopril", "hct", "furosemid", "propranolol", "bisoprolol", "isdn", "aspirin", "simvastatin", "metformin", "glibenklamid", "glimepirid", "insulin", "allopurinol", "diazepam", "fenitoin", "fenobarbital", "haloperidol", "amitriptilin", "klorpromazin", "triheksifenidil", "epinefrin", "atropin", "lidokain", "oksitosin", "metilergometrin", "misoprostol", "mgso4", "dekstrosa", "nacl", "rl", "kalsiumglukonat", "vitk", "sulfasferosus", "asamfolat", "vitb12", "piridoksin", "vitamina", "povidoniodin", "dmpa", "kok", "levonorgestrel", "medroksiprogesteron", "dec", "tld", "rabiesvaksin", "tetanusig", "ads", "sabu", "karbamazepin", "valproat", "ketorolak", "tramadol", "kodein", "nifedipin", "spironolakton", "lisinopril", "valsartan", "kandesartan", "atorvastatin", "levotiroksin", "ptu", "metimazol", "fluoksetin", "sertralin", "risperidon", "griseofulvin", "klotrimazol", "asamsalisilat", "urea", "kalamin", "oksimetazolin", "tetestelinga", "kloramfenikoltm", "gentamisintm", "airmata", "timolol", "kolkisin", "laktulosa", "dimenhidrinat", "betahistin", "flunarizin", "meloksikam", "natbik", "kcl", "traneksamat"]);
export const FKRTL_SEED = new Set(["meropenem", "vankomisin", "piptazo", "seftazidim", "amikasin", "levofloksasin", "sefotaksim", "enoksaparin", "heparin", "rivaroxaban", "apixaban", "klopidogrel", "warfarin", "streptokinase", "norepinefrin", "dobutamin", "dopamin", "amiodaron", "adenosin", "nikardipin", "labetalol", "hidralazin", "digoksin", "glargin", "empagliflozin", "dapagliflozin", "sitagliptin", "pioglitazon", "levetirasetam", "midazolam", "fentanil", "morfin", "olanzapin", "kuetiapin", "escitalopram", "litium", "metotreksat", "sulfasalazin", "hidroksiklorokuin", "mesalazin", "pantoprazol", "esomeprazol", "ondansetron", "manitol", "albumin", "fenofibrat", "rosuvastatin", "karvedilol", "ramipril", "tamsulosin", "finasterid", "pregabalin", "gabapentin", "donepezil", "levodopa", "atosiban", "karboprost", "progesteron", "entekavir", "tenofovir", "sofdak", "valasiklovir", "itrakonazol", "terbinafin", "takrolimustop", "kalsipotriol", "klobetasol", "mometason", "desoksimetason", "budesonid", "budform", "ipratropium", "montelukast", "tiamfenikol", "sefuroksim", "sefazolin", "artemeter", "pralidoksim", "flumazenil", "glukagon", "nalokson", "rabiesig"]);
