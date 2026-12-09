/**
 * MedPro 3.12 — Audit dosis obat (anak, dewasa, keadaan khusus).
 *
 * Koreksi & pelengkap atas database obat: regimen anak yang sebelumnya hanya berupa teks (tidak bisa dihitung) kini
 * dapat dihitung per BB/usia, regimen anak yang belum ada ditambahkan, dan keterangan gangguan ginjal/hati dilengkapi
 * pada obat yang memerlukan penyesuaian.
 *
 * Rujukan utama: BNF for Children 2024–25 & BNF 88; Lexicomp Pediatric & Neonatal Dosage Handbook (30th ed.);
 * AAP Clinical Practice Guideline for High Blood Pressure in Children 2017; WHO Pocket Book of Hospital Care for
 * Children 2013 & WHO Model Formulary for Children; ESPGHAN/ECCO 2018 (kolitis ulseratif anak); EULAR 2016 (FMF);
 * Global Consensus on Nutritional Rickets 2016; label produk (BPOM/FDA/EMA). Selalu cocokkan dengan sediaan setempat.
 */
import type { Drug, Reg } from "./med-data";
import { A, C, fx, kg, kgd, tx } from "./med-helpers";

type Band = { to: number; dose: number; txt?: string };
type AgeB = { to: number; dose: number; txt?: string; freq?: number };
const band = (who: Reg["who"], label: string, route: string, bands: Band[], freq: number, every: string, o: Partial<Reg> = {}): Reg => ({ who, label, route, kind: "band", bands, freq, every, ...o });
const age = (who: Reg["who"], label: string, route: string, ages: AgeB[], freq: number, every: string, o: Partial<Reg> = {}): Reg => ({ who, label, route, kind: "age", ages, freq, every, ...o });

interface Fix {
	/** Ganti regimen berlabel ini (who + label persis). null = hapus. */
	set?: [Reg["who"], string, Reg | Reg[] | null][];
	add?: Reg[];
	renal?: string;
	hepar?: string;
	/** Tambahan ke `renal`/`hepar` yang sudah ada (bukan mengganti). */
	renalAdd?: string;
	heparAdd?: string;
	preps?: Drug["preps"];
	tips?: string[];
}

export const DOSE_FIX: Record<string, Fix> = {
	// ------------------------------------------------------------------ analgesik
	mefenamat: {
		set: [[C, "Anak ≥ 12 tahun", [
			kgd(C, "Nyeri / dismenore (6 bulan–11 tahun)", "Oral", 25, 3, "dibagi 3 dosis sesudah makan, maks 7 hari", { max: 500, minAge: 6, maxAge: 143, note: "BNFc. Untuk demam/nyeri ringan pada anak, paracetamol atau ibuprofen tetap pilihan pertama." }),
			fx(C, "Nyeri / dismenore (≥ 12 tahun)", "Oral", 500, 3, "3x sehari sesudah makan, maks 7 hari", { maxDay: 1500, minAge: 144 }),
		]]],
		hepar: "Hindari pada gangguan hati berat; hentikan bila timbul ikterus atau tes fungsi hati memburuk.",
	},
	ketorolak: {
		set: [[C, "Anak", kg(C, "Nyeri akut pascaoperasi (≥ 6 bulan, spesialis)", "IV pelan / IM", 0.5, 4, "tiap 6 jam, maksimal 48 jam", { max: 15, maxDay: 60, minAge: 6, note: "BNFc/Lexicomp (dosis awal boleh 0,5–1 mg/kg, maks 15 mg). Label di Indonesia: tidak untuk < 16 tahun. Jangan pada dehidrasi, gangguan ginjal, risiko perdarahan, asma sensitif OAINS, atau curiga DBD." })]],
		hepar: "Hindari pada gangguan hati berat.",
	},
	tramadol: {
		set: [[C, "Anak", kg(C, "Nyeri sedang–berat (12–17 tahun)", "Oral / IV pelan", [1, 2], 4, "tiap 4–6 jam bila perlu", { max: 100, maxDay: 400, minAge: 144, note: "Kontraindikasi < 12 tahun. Usia 12–17 tahun: hindari pascatonsilektomi/adenoidektomi, OSA, obesitas, penyakit paru berat (risiko depresi napas, metabolisme CYP2D6 ultracepat)." })]],
	},
	metamizol: {
		renal: "Hindari dosis tinggi berulang pada gangguan ginjal; pada CrCl < 30 hindari pemakaian jangka panjang.",
		hepar: "Hindari pada gangguan hati berat; dosis tunggal boleh, hindari dosis berulang.",
	},
	naproksen: { hepar: "Hindari pada gangguan hati berat; kurangi dosis pada gangguan ringan–sedang." },
	celecoxib: {
		add: [band(C, "Artritis idiopatik juvenil (≥ 2 tahun, spesialis)", "Oral", [{ to: 25, dose: 50 }, { to: 999, dose: 100 }], 2, "2x sehari", { minAge: 24 })],
		renal: "Hindari bila CrCl < 30; pantau fungsi ginjal & kalium pada gangguan ringan–sedang.",
	},
	meloksikam: {
		add: [kg(C, "Artritis idiopatik juvenil (≥ 2 tahun, spesialis)", "Oral", 0.125, 1, "sekali sehari", { max: 7.5, minAge: 24 })],
		hepar: "Hindari pada gangguan hati berat.",
	},
	kodein: {
		renal: "Kurangi dosis atau perpanjang interval (akumulasi metabolit, sedasi); hindari pada gagal ginjal berat.",
		hepar: "Hindari atau kurangi dosis (dapat mencetuskan koma hepatikum).",
	},

	// ------------------------------------------------------------------ antiinfeksi
	levofloksasin: {
		set: [[C, "Anak", [
			kg(C, "Infeksi berat (6 bulan–4 tahun, spesialis)", "Oral / IV", [8, 10], 2, "tiap 12 jam", { max: 375, maxDay: 750, minAge: 6, maxAge: 59, note: "Hindari pada anak bila ada alternatif (risiko artropati/tendinopati). Contoh indikasi: pneumonia resisten, antraks, pes." }),
			kg(C, "Infeksi berat (≥ 5 tahun, spesialis)", "Oral / IV", 10, 1, "sekali sehari", { max: 750, minAge: 60, note: "Hindari pada anak bila ada alternatif." }),
		]]],
	},
	mebendazol: {
		set: [[C, "Anak ≥ 2 tahun", [
			fx(C, "Cacing usus / STH (≥ 1 tahun)", "Oral", 500, 1, "dosis tunggal (alternatif ≥ 2 tahun: 100 mg 2x sehari selama 3 hari)", { minAge: 12, note: "WHO: mebendazol 500 mg dosis tunggal boleh mulai usia 1 tahun (tablet dikunyah/digerus)." }),
			fx(C, "Enterobiasis (≥ 2 tahun)", "Oral", 100, 1, "dosis tunggal, ulangi setelah 2 minggu; obati seluruh keluarga", { minAge: 24 }),
		]]],
	},
	eritromisin: {
		renal: "CrCl < 10: maks 50–75% dosis biasa (risiko ototoksisitas).",
		hepar: "Hati-hati (hepatitis kolestatik, terutama garam estolat); hindari pada penyakit hati aktif.",
	},
	seftriakson: { heparAdd: "Gangguan hati + ginjal berat bersamaan: maks 2 g/hari, pantau kadar bila memungkinkan." },
	pirazinamid: { hepar: "Kontraindikasi pada gangguan hati berat; periksa fungsi hati awal & bila ada gejala (mual, muntah, ikterus) — hepatotoksik." },
	flukonazol: { hepar: "Hati-hati; pantau fungsi hati (jarang hepatotoksik berat). Hentikan bila timbul tanda hepatitis." },
	terbinafin: { hepar: "Oral: hindari pada penyakit hati kronik/aktif; periksa ALT sebelum terapi & bila ada gejala. Topikal tidak perlu penyesuaian." },
	nitrofurantoin: {
		renal: "Hindari bila eGFR < 45 mL/menit (BNF; boleh 3–7 hari pada eGFR 30–44 bila tidak ada alternatif) — tidak efektif dan risiko neuropati/toksisitas.",
		hepar: "Hati-hati (hepatitis & kolestasis jarang); hentikan bila timbul ikterus.",
	},
	sefazolin: { renal: "CrCl 35–54: dosis penuh tiap ≥ 8 jam; CrCl 11–34: 50% dosis tiap 12 jam; CrCl ≤ 10: 50% dosis tiap 18–24 jam. Anak: sesuaikan serupa." },
	fenoksimetilpenisilin: { renal: "CrCl < 10: perpanjang interval (tiap 8 jam) atau kurangi dosis." },
	valasiklovir: {
		add: [kg(C, "Varisela (2–17 tahun)", "Oral", 20, 3, "tiap 8 jam selama 5 hari (mulai ≤ 24 jam sejak ruam)", { max: 1000, minAge: 24 }), fx(C, "Herpes labialis (≥ 12 tahun)", "Oral", 2000, 2, "2x sehari selama 1 hari (selang 12 jam)", { minAge: 144 })],
	},
	itrakonazol: {
		add: [kg(C, "Infeksi jamur / tinea kapitis (spesialis)", "Oral bersama makan", [3, 5], 1, "sekali sehari (tinea kapitis 2–4 minggu)", { max: 200, minAge: 12 })],
		renal: "Oral: tidak perlu penyesuaian; pantau pada gangguan berat.",
	},
	spiramisin: { add: [kgd(C, "Toksoplasmosis (bayi/anak, alternatif)", "Oral", [50, 100], 2, "dibagi 2–3 dosis", { maxDay: 3000, note: "Sering dinyatakan dalam IU: 150.000 IU/kg/hari ≈ 50 mg/kg/hari." })] },
	pirimetamin: {
		add: [tx(C, "Toksoplasmosis kongenital (spesialis)", "Oral", "Pirimetamin 2 mg/kg/hari selama 2 hari, lalu 1 mg/kg/hari selama 2–6 bulan, lalu 1 mg/kg 3x/minggu hingga 12 bulan + sulfadiazin 100 mg/kg/hari dibagi 2 + asam folinat 10 mg 3x/minggu. Pantau darah lengkap tiap minggu.")],
	},
	tenofovir: { add: [kg(C, "HIV (≥ 2 tahun) / hepatitis B (spesialis)", "Oral", 8, 1, "sekali sehari", { max: 300, minAge: 24, note: "Hepatitis B kronik: usia ≥ 12 tahun dan BB ≥ 35 kg → 300 mg sekali sehari." })] },
	entekavir: { add: [kg(C, "Hepatitis B kronik (≥ 2 tahun, BB ≥ 10 kg, naif lamivudin)", "Oral (perut kosong)", 0.015, 1, "sekali sehari", { max: 0.5, minAge: 24, note: "BB > 30 kg: 0,5 mg sekali sehari. Riwayat resistan lamivudin: dosis 2×." })] },

	// ------------------------------------------------------------------ GI
	sukralfat: {
		set: [[C, "Anak", [
			kgd(C, "Ulkus / esofagitis / profilaksis stres", "Oral", [40, 80], 4, "dibagi 4 dosis (1 jam sebelum makan & sebelum tidur)", { max: 1000, maxDay: 4000, note: "Lexicomp: 40–80 mg/kg/hari dibagi tiap 6 jam (maks 1 g/dosis). Pisahkan 2 jam dari obat lain." }),
			age(C, "Dosis per usia (BNFc)", "Oral", [
				{ to: 23, dose: 250, txt: "250 mg 4–6x sehari" },
				{ to: 143, dose: 500, txt: "500 mg 4–6x sehari" },
				{ to: 9999, dose: 1000, txt: "1 g 4x sehari (maks 6x/hari)" },
			], 4, "4–6x sehari, 1 jam sebelum makan & sebelum tidur", { minAge: 1 }),
		]]],
		add: [
			fx(A, "Rumatan ulkus duodenum", "Oral", 1000, 2, "2x sehari", { dur: "hingga 3 bulan" }),
			fx(A, "Profilaksis ulkus stres (ICU)", "Oral / NGT", 1000, 6, "6x sehari (tiap 4 jam)", { maxDay: 8000, note: "PPI/H2RA umumnya lebih efektif mencegah perdarahan; sukralfat dipilih bila ingin menghindari supresi asam." }),
		],
		renal: "Hindari pada gagal ginjal kronik/dialisis (akumulasi aluminium → ensefalopati, osteodistrofi). Bila terpaksa: dosis terendah, sesingkat mungkin.",
		hepar: "Tidak perlu penyesuaian.",
	},
	antasida: { renal: "Hindari pada gagal ginjal berat (akumulasi magnesium & aluminium)." },
	laktulosa: {
		set: [[C, "Konstipasi", [
			kgd(C, "Konstipasi", "Oral", [1, 2], 2, "dibagi 1–2 dosis, titrasi hingga BAB lunak", { unit: "mL", maxDay: 60, note: "BNFc per usia: 1–11 bulan 2,5 mL 2x sehari; 1–4 tahun 2,5–10 mL/hari; 5–17 tahun 5–20 mL/hari (dibagi 1–2)." }),
			kgd(C, "Ensefalopati hepatik (spesialis)", "Oral / NGT", [1, 2], 3, "dibagi 3–4 dosis, titrasi hingga 2–3x BAB lunak/hari", { unit: "mL", maxDay: 180 }),
		]]],
	},
	bisakodil: {
		set: [[C, "Konstipasi", age(C, "Konstipasi (≥ 2 tahun)", "Oral / rektal", [
			{ to: 47, dose: 5, txt: "supositoria 5 mg (oral tidak dianjurkan < 4 tahun)" },
			{ to: 119, dose: 5, txt: "5 mg oral malam hari atau supositoria 5 mg" },
			{ to: 9999, dose: 10, txt: "5–10 mg oral malam hari atau supositoria 10 mg" },
		], 1, "sekali sehari, jangka pendek", { minAge: 24 })]],
	},
	domperidon: {
		renal: "Gangguan ginjal berat: kurangi frekuensi menjadi 1–2x sehari.",
		hepar: "Kontraindikasi pada gangguan hati sedang–berat.",
	},
	pantoprazol: {
		add: [
			band(C, "GERD / esofagitis erosif (≥ 5 tahun)", "Oral", [{ to: 39.99, dose: 20 }, { to: 999, dose: 40 }], 1, "sekali sehari sebelum sarapan, 8 minggu", { minAge: 60, note: "BB < 15 kg: data terbatas (spesialis)." }),
			kg(C, "IV (tidak bisa oral)", "IV infus 15 menit", 1, 1, "sekali sehari", { max: 40 }),
		],
		renal: "Tidak perlu penyesuaian.",
	},
	mesalazin: {
		add: [
			kgd(C, "Induksi kolitis ulseratif (spesialis)", "Oral", [60, 80], 2, "dibagi 2–3 dosis", { maxDay: 4800 }),
			kgd(C, "Rumatan kolitis ulseratif", "Oral", [30, 50], 2, "dibagi 1–2 dosis", { maxDay: 2400 }),
		],
		renal: "Hindari pada gangguan ginjal berat; periksa kreatinin sebelum terapi, 3 bulan kemudian, lalu tiap tahun (nefritis interstisial).",
		hepar: "Hindari pada gangguan hati berat.",
	},

	// ------------------------------------------------------------------ kardiovaskular
	propranolol: {
		set: [[C, "Hemangioma infantil", [
			kgd(C, "Hemangioma infantil (≥ 5 minggu, spesialis)", "Oral", [1, 3], 2, "dibagi 2 dosis bersama/sesudah menyusu; mulai 1 mg/kg/hari, naik bertahap ke 2–3 mg/kg/hari", { minAge: 1.2, note: "Tunda dosis bila bayi tidak mau minum/muntah (risiko hipoglikemia). Ukur nadi & TD 1–2 jam setelah dosis pertama dan tiap kenaikan." }),
			kgd(C, "Hipertensi", "Oral", [1, 2], 3, "dibagi 2–3 dosis (mulai 1 mg/kg/hari)", { maxDayKg: 4, maxDay: 640, note: "AAP 2017. Hindari pada asma." }),
		]]],
		hepar: "Kurangi dosis pada sirosis (bioavailabilitas oral meningkat).",
		renal: "Tidak perlu penyesuaian; mulai dosis kecil pada gangguan berat.",
	},
	digoksin: {
		set: [[C, "Anak", [
			kgd(C, "Rumatan oral (1–23 bulan)", "Oral", [0.01, 0.012], 2, "dibagi tiap 12 jam", { minAge: 1, maxAge: 23, note: "Lexicomp. Pada gagal jantung anak dosis muat umumnya tidak perlu. Target kadar 0,5–1 ng/mL (gagal jantung). Pantau K, Mg, EKG." }),
			kgd(C, "Rumatan oral (2–5 tahun)", "Oral", [0.008, 0.01], 2, "dibagi tiap 12 jam", { minAge: 24, maxAge: 59 }),
			kgd(C, "Rumatan oral (5–10 tahun)", "Oral", [0.005, 0.01], 2, "dibagi tiap 12 jam", { minAge: 60, maxAge: 119, maxDay: 0.25 }),
			kgd(C, "Rumatan oral (> 10 tahun)", "Oral", [0.0025, 0.005], 1, "sekali sehari", { minAge: 120, maxDay: 0.25 }),
		]]],
	},
	nifedipin: {
		add: [kgd(C, "Hipertensi (lepas lambat, spesialis)", "Oral", [0.25, 0.5], 1, "sekali sehari (dapat dibagi 2)", { maxDayKg: 3, maxDay: 120, note: "AAP 2017. Nifedipin kerja singkat tidak dianjurkan untuk krisis hipertensi anak." })],
		renal: "Tidak perlu penyesuaian.",
		hepar: "Kurangi dosis pada gangguan hati berat.",
	},
	amlodipin: {
		add: [kg(C, "Hipertensi (≥ 1 tahun)", "Oral", [0.1, 0.3], 1, "sekali sehari, naik bertahap", { max: 10, maxDayKg: 0.6, minAge: 12, note: "AAP 2017: mulai 0,1 mg/kg/hari, maks 0,6 mg/kg/hari (≤ 10 mg)." })],
		renal: "Tidak perlu penyesuaian.",
	},
	hct: {
		add: [kgd(C, "Hipertensi / edema", "Oral", [1, 2], 1, "sekali sehari (dapat dibagi 2)", { maxDayKg: 3, maxDay: 50 })],
		renal: "Kurang efektif bila eGFR < 30 (kecuali dikombinasi diuretik loop). Pantau Na, K, asam urat.",
		hepar: "Hati-hati pada sirosis (hipokalemia dapat mencetuskan ensefalopati).",
	},
	losartan: {
		add: [kg(C, "Hipertensi (≥ 6 tahun)", "Oral", 0.7, 1, "sekali sehari, naik sesuai respons", { max: 50, maxDayKg: 1.4, maxDay: 100, minAge: 72, note: "Tidak dianjurkan bila eGFR < 30 mL/menit/1,73 m²." })],
		renal: "Tidak perlu penyesuaian dosis awal; periksa K & kreatinin 1–2 minggu setelah mulai (hentikan bila kreatinin naik > 30%). Hindari pada stenosis arteri renalis bilateral.",
		hepar: "Mulai 25 mg pada gangguan hati.",
	},
	kandesartan: { add: [band(C, "Hipertensi (6–17 tahun)", "Oral", [{ to: 49.99, dose: 4, txt: "BB < 50 kg: mulai 4 mg (maks 16 mg)" }, { to: 999, dose: 8, txt: "BB ≥ 50 kg: mulai 8 mg (maks 32 mg)" }], 1, "sekali sehari", { minAge: 72 })] },
	lisinopril: { add: [kg(C, "Hipertensi (≥ 6 tahun)", "Oral", 0.07, 1, "sekali sehari (dosis awal), titrasi hingga 0,6 mg/kg/hari", { max: 5, minAge: 72, note: "Maks 0,6 mg/kg/hari atau 40 mg/hari. Tidak dianjurkan bila eGFR < 30." })] },
	valsartan: { add: [kg(C, "Hipertensi (6–17 tahun)", "Oral", 1.3, 1, "sekali sehari (dosis awal), dapat naik hingga 2,7 mg/kg", { max: 40, minAge: 72, note: "Maks 160 mg/hari." })], renal: "Tidak perlu penyesuaian bila CrCl > 30; hati-hati pada gangguan berat (pantau K & kreatinin).", hepar: "Gangguan hati ringan–sedang: maks 80 mg/hari; hindari pada sirosis bilier/kolestasis." },
	hidralazin: {
		add: [kg(C, "Hipertensi berat (IV, spesialis)", "IV pelan", [0.1, 0.2], 4, "tiap 4–6 jam bila perlu", { max: 20 })],
		renal: "CrCl < 10: perpanjang interval menjadi tiap 12–24 jam.",
	},
	metildopa: {
		add: [kgd(C, "Hipertensi", "Oral", 10, 3, "dibagi 2–4 dosis, naik bertahap", { maxDayKg: 65, maxDay: 3000 })],
		renal: "CrCl 10–50: interval tiap 8–12 jam; CrCl < 10: tiap 12–24 jam.",
		hepar: "Kontraindikasi pada penyakit hati aktif; periksa fungsi hati pada 6–12 minggu pertama.",
	},
	labetalol: {
		add: [kg(C, "Hipertensi emergensi (spesialis)", "IV bolus", [0.2, 1], 1, "dapat diulang tiap 10 menit (atau infus 0,25–3 mg/kg/jam)", { max: 40 })],
		hepar: "Hindari pada gangguan hati (hepatotoksisitas jarang tetapi berat).",
	},
	nikardipin: {
		add: [kg(C, "Hipertensi emergensi (infus, spesialis)", "IV infus (syringe pump)", [0.5, 3], 1, "mulai 0,5 mcg/kg/menit, titrasi tiap 15–30 menit", { unit: "mcg/menit" })],
		hepar: "Kurangi dosis pada gangguan hati.",
	},
	enoksaparin: {
		add: [
			kg(C, "Terapi trombosis (< 2 bulan, spesialis)", "SC", 1.5, 2, "tiap 12 jam, target anti-Xa 0,5–1 unit/mL", { maxAge: 1.99 }),
			kg(C, "Terapi trombosis (≥ 2 bulan, spesialis)", "SC", 1, 2, "tiap 12 jam, target anti-Xa 0,5–1 unit/mL", { minAge: 2 }),
			kg(C, "Profilaksis trombosis (≥ 2 bulan)", "SC", 0.5, 2, "tiap 12 jam", { max: 30, minAge: 2 }),
		],
		hepar: "Hati-hati pada gangguan hati (risiko perdarahan).",
	},
	warfarin: {
		add: [kg(C, "Dosis muat hari 1 (spesialis)", "Oral", 0.2, 1, "dosis tunggal hari 1, lalu sesuaikan INR harian", { max: 10, note: "Gangguan hati / pasca-Fontan: 0,1 mg/kg. Rumatan rata-rata 0,1 mg/kg/hari (bayi dapat ±0,3 mg/kg/hari)." })],
		renal: "Tidak perlu penyesuaian; pantau INR lebih ketat pada CKD berat.",
	},
	klopidogrel: {
		add: [kg(C, "Antiplatelet (≤ 24 bulan, spesialis)", "Oral", 0.2, 1, "sekali sehari", { maxAge: 24 }), kg(C, "Antiplatelet (> 2 tahun, spesialis)", "Oral", 1, 1, "sekali sehari", { max: 75, minAge: 25 })],
		renal: "Tidak perlu penyesuaian.",
		hepar: "Hati-hati pada gangguan hati berat (risiko perdarahan).",
	},
	atorvastatin: {
		add: [fx(C, "Hiperkolesterolemia familial (≥ 10 tahun, spesialis)", "Oral", [10, 20], 1, "sekali sehari, naik tiap ≥ 4 minggu", { minAge: 120, maxDay: 20 })],
		renal: "Tidak perlu penyesuaian.",
		hepar: "Kontraindikasi pada penyakit hati aktif atau transaminase > 3× batas atas normal yang menetap.",
	},
	simvastatin: {
		add: [fx(C, "Hiperkolesterolemia familial (≥ 10 tahun, spesialis)", "Oral", [10, 40], 1, "sekali sehari malam hari", { minAge: 120, maxDay: 40 })],
		renal: "CrCl < 30: mulai 5–10 mg, hati-hati bila > 10 mg.",
		hepar: "Kontraindikasi pada penyakit hati aktif.",
	},
	rosuvastatin: {
		add: [fx(C, "Hiperkolesterolemia familial (6–9 tahun)", "Oral", [5, 10], 1, "sekali sehari", { minAge: 72, maxAge: 119 }), fx(C, "Hiperkolesterolemia familial (10–17 tahun)", "Oral", [5, 20], 1, "sekali sehari", { minAge: 120, maxDay: 20 })],
		hepar: "Kontraindikasi pada penyakit hati aktif.",
	},
	amiodaron: {
		renal: "Tidak perlu penyesuaian.",
		hepar: "Pantau fungsi hati awal & tiap 6 bulan; hentikan/kurangi bila transaminase > 3× BAN.",
	},
	sildenafil: {
		add: [band(C, "Hipertensi pulmonal (≥ 1 tahun, spesialis)", "Oral", [{ to: 20, dose: 10 }, { to: 999, dose: 20 }], 3, "3x sehari", { minAge: 12 })],
		renal: "CrCl < 30: disfungsi ereksi mulai 25 mg; hipertensi pulmonal tidak perlu penyesuaian (pantau).",
		hepar: "Sirosis (Child-Pugh A–B): disfungsi ereksi mulai 25 mg; hipertensi pulmonal 20 mg 2x sehari. Hindari Child-Pugh C.",
	},
	cilostazol: { renal: "Kontraindikasi bila CrCl ≤ 25.", hepar: "Kontraindikasi pada gangguan hati sedang–berat." },
	kolkisin: {
		add: [age(C, "Demam Mediterania familial (spesialis)", "Oral", [
			{ to: 59, dose: 0.5, txt: "≤ 0,5 mg/hari" },
			{ to: 119, dose: 1, txt: "0,5–1 mg/hari" },
			{ to: 9999, dose: 1, txt: "1–1,5 mg/hari" },
		], 1, "sekali sehari atau dibagi 2 (EULAR 2016)")],
		hepar: "Kurangi dosis pada gangguan hati; hindari pada gangguan hati berat bila bersama penghambat CYP3A4/P-gp.",
	},

	// ------------------------------------------------------------------ endokrin
	levotiroksin: {
		add: [
			kgd(C, "Hipotiroid (3–5 bulan)", "Oral", [8, 10], 1, "sekali sehari", { unit: "mcg", minAge: 3, maxAge: 5 }),
			kgd(C, "Hipotiroid (6–11 bulan)", "Oral", [6, 8], 1, "sekali sehari", { unit: "mcg", minAge: 6, maxAge: 11 }),
			kgd(C, "Hipotiroid (1–5 tahun)", "Oral", [5, 6], 1, "sekali sehari", { unit: "mcg", minAge: 12, maxAge: 71 }),
			kgd(C, "Hipotiroid (6–12 tahun)", "Oral", [4, 5], 1, "sekali sehari", { unit: "mcg", minAge: 72, maxAge: 155 }),
			kgd(C, "Hipotiroid (> 12 tahun, pubertas belum lengkap)", "Oral", [2, 3], 1, "sekali sehari", { unit: "mcg", minAge: 156, maxDay: 200, note: "Pubertas lengkap: 1,6 mcg/kg/hari (seperti dewasa). Sesuaikan dengan TSH/FT4 tiap 4–6 minggu." }),
		],
		renal: "Tidak perlu penyesuaian.",
	},
	ptu: {
		set: [[C, "Anak", kgd(C, "Hipertiroid (hanya bila metimazol tidak bisa, spesialis)", "Oral", [5, 7], 3, "dibagi 3 dosis (tiap 8 jam)", { minAge: 72, maxDay: 300, note: "Peringatan FDA: gagal hati berat pada anak. Metimazol adalah pilihan utama; PTU hanya untuk krisis tiroid atau alergi/intoleransi metimazol." })]],
		hepar: "Hindari pada gangguan hati; pantau fungsi hati (gagal hati fulminan dilaporkan).",
	},
	metformin: { hepar: "Hindari pada gangguan hati (risiko asidosis laktat)." },
	glibenklamid: { hepar: "Hindari pada gangguan hati berat (hipoglikemia berkepanjangan)." },
	glimepirid: { hepar: "Hindari pada gangguan hati berat." },
	gliklazid: { hepar: "Hindari pada gangguan hati berat; mulai dosis rendah." },
	pioglitazon: { hepar: "Jangan dimulai bila ALT > 2,5× BAN; hentikan bila ALT > 3× BAN dengan ikterus.", renal: "Tidak perlu penyesuaian (waspada retensi cairan)." },
	empagliflozin: { add: [fx(C, "DM tipe 2 (≥ 10 tahun)", "Oral", 10, 1, "sekali sehari, dapat naik ke 25 mg", { minAge: 120, maxDay: 25 })] },
	dapagliflozin: { add: [fx(C, "DM tipe 2 (≥ 10 tahun)", "Oral", 10, 1, "sekali sehari", { minAge: 120 })] },
	insulin: { renal: "Kebutuhan insulin turun pada gangguan ginjal; kurangi dosis & pantau hipoglikemia." },
	glargin: { renal: "Kebutuhan insulin turun pada gangguan ginjal; kurangi dosis & pantau hipoglikemia.", hepar: "Kebutuhan dapat turun (glukoneogenesis berkurang); pantau ketat." },
	alendronat: { renal: "Tidak dianjurkan bila CrCl < 35." },

	// ------------------------------------------------------------------ neuro & psikiatri
	midazolam: {
		add: [kg(C, "Status epileptikus (IM, BB < 13 kg)", "IM", 0.2, 1, "dosis tunggal", { max: 10, note: "BB 13–40 kg: 5 mg; > 40 kg: 10 mg (lihat regimen IM per BB)." })],
		renal: "Metabolit aktif menumpuk pada gagal ginjal — kurangi dosis rumatan/infus.",
		hepar: "Kurangi dosis; efek sedasi memanjang.",
	},
	fenobarbital: {
		renal: "CrCl < 10: kurangi dosis atau perpanjang interval; pantau kadar.",
		hepar: "Kurangi dosis; hindari pada gangguan hati berat (dapat mencetuskan koma hepatikum).",
	},
	karbamazepin: { hepar: "Hati-hati; hindari pada gangguan hati berat. Pantau fungsi hati & darah lengkap." },
	amitriptilin: {
		add: [kg(C, "Nyeri neuropatik (2–11 tahun, spesialis)", "Oral", [0.2, 0.5], 1, "malam hari, naik bertahap", { max: 25, minAge: 24, note: "BNFc. Remaja 12–17 tahun: 10–75 mg malam hari." })],
		hepar: "Hindari pada gangguan hati berat; kurangi dosis (sedasi).",
	},
	haloperidol: {
		add: [kgd(C, "Psikosis / agitasi berat (3–12 tahun, spesialis)", "Oral", [0.05, 0.15], 2, "dibagi 2–3 dosis, mulai dari dosis terendah", { minAge: 36, maxDay: 6 })],
		hepar: "Kurangi dosis (separuh) & titrasi pelan pada gangguan hati.",
	},
	klorpromazin: {
		add: [kg(C, "Psikosis / agitasi berat (1–5 tahun, spesialis)", "Oral / IM dalam", 0.5, 4, "tiap 4–6 jam bila perlu", { maxDay: 40, minAge: 12, maxAge: 71 }), fx(C, "Psikosis / agitasi berat (6–11 tahun, spesialis)", "Oral", 10, 3, "3x sehari", { maxDay: 75, minAge: 72, maxAge: 143 })],
		hepar: "Hindari pada gangguan hati (ikterus kolestatik).",
	},
	alprazolam: { hepar: "Sirosis: 0,25 mg 2–3x sehari." },
	olanzapin: { hepar: "Mulai 5 mg; naik hati-hati." },
	mirtazapin: { renal: "CrCl < 40: klirens turun ±30–50%, titrasi pelan.", hepar: "Klirens turun ±30%; titrasi pelan." },
	sertralin: { hepar: "Kurangi dosis atau frekuensi pada gangguan hati." },
	fluoksetin: { hepar: "Kurangi dosis atau beri selang sehari pada gangguan hati." },
	escitalopram: { add: [fx(C, "Depresi (≥ 12 tahun, spesialis)", "Oral", 10, 1, "sekali sehari", { minAge: 144, maxDay: 20 })] },
	asetazolamid: {
		add: [kg(C, "Glaukoma / hipertensi intrakranial (spesialis)", "Oral", 5, 3, "2–4x sehari", { maxDay: 750, minAge: 1 })],
		hepar: "Hindari pada sirosis (dapat mencetuskan ensefalopati).",
	},
	hidroksizin: { renal: "CrCl < 50: kurangi dosis 50%.", hepar: "Kurangi dosis (⅓) pada gangguan hati." },

	// ------------------------------------------------------------------ napas, alergi, batuk-pilek
	nac: {
		set: [[C, "Mukolitik", age(C, "Mukolitik (≥ 2 tahun)", "Oral", [
			{ to: 71, dose: 100, freq: 2, txt: "100 mg 2–3x sehari" },
			{ to: 167, dose: 100, freq: 3, txt: "100 mg 3x sehari (atau 200 mg 2x sehari)" },
			{ to: 9999, dose: 200, freq: 3, txt: "200 mg 2–3x sehari" },
		], 3, "", { minAge: 24, note: "Mukolitik oral dikontraindikasikan < 2 tahun (EMA: risiko obstruksi napas)." })]],
	},
	levosetirizin: {
		set: [[C, "Rinitis alergi / urtikaria (≥ 2 tahun)", age(C, "Rinitis alergi / urtikaria (≥ 2 tahun)", "Oral", [
			{ to: 71, dose: 1.25, freq: 2, txt: "1,25 mg 2x sehari" },
			{ to: 9999, dose: 5, freq: 1, txt: "5 mg sekali sehari" },
		], 1, "", { minAge: 24 })]],
	},
	dekstrometorfan: {
		set: [[C, "Anak 6–12 tahun", age(C, "Batuk kering (≥ 4 tahun)", "Oral", [
			{ to: 71, dose: 7.5, freq: 3, txt: "7,5 mg tiap 6–8 jam (maks 30 mg/hari)" },
			{ to: 143, dose: 15, freq: 3, txt: "15 mg tiap 6–8 jam (maks 60 mg/hari)" },
			{ to: 9999, dose: 15, freq: 4, txt: "15–30 mg 3–4x sehari (maks 120 mg/hari)" },
		], 3, "", { minAge: 48, note: "Tidak dianjurkan < 4 tahun. Batuk akut anak umumnya sembuh sendiri; utamakan madu (≥ 1 tahun) dan cairan." })]],
	},
	pseudoefedrin: {
		set: [[C, "Anak 6–12 tahun", age(C, "Kongesti hidung (≥ 6 tahun)", "Oral", [
			{ to: 143, dose: 30, freq: 4, txt: "30 mg tiap 6 jam (maks 120 mg/hari)" },
			{ to: 9999, dose: 60, freq: 4, txt: "60 mg tiap 6 jam (maks 240 mg/hari)" },
		], 4, "maks 5–7 hari", { minAge: 72 })]],
		renal: "Kurangi dosis pada gangguan ginjal berat.",
	},
	guaifenesin: {
		set: [[C, "Anak 6–12 tahun", age(C, "Batuk berdahak (≥ 4 tahun)", "Oral", [
			{ to: 71, dose: 50, freq: 4, txt: "50–100 mg tiap 4 jam (maks 600 mg/hari)" },
			{ to: 143, dose: 100, freq: 4, txt: "100–200 mg tiap 4 jam (maks 1,2 g/hari)" },
			{ to: 9999, dose: 200, freq: 4, txt: "200–400 mg tiap 4 jam (maks 2,4 g/hari)" },
		], 4, "", { minAge: 48, note: "Bukti manfaat terbatas; tidak dianjurkan sebagai obat bebas < 6 tahun." })]],
	},
	terbutalin: {
		add: [kg(C, "Asma akut berat (SC, bila nebul tidak efektif)", "SC", 0.01, 1, "tiap 20 menit, maks 3 dosis", { max: 0.25 })],
		renal: "CrCl 10–50: 50% dosis; CrCl < 10: hindari.",
	},
	risperidon: {
		set: [[C, "Iritabilitas autisme (≥ 5 tahun, spesialis)", band(C, "Iritabilitas autisme (≥ 5 tahun, spesialis)", "Oral", [
			{ to: 19.99, dose: 0.25, txt: "BB < 20 kg: mulai 0,25 mg/hari, hari ke-4 naik ke 0,5 mg/hari" },
			{ to: 999, dose: 0.5, txt: "BB ≥ 20 kg: mulai 0,5 mg/hari, hari ke-4 naik ke 1 mg/hari" },
		], 1, "sekali sehari (atau dibagi 2), naik tiap ≥ 2 minggu sesuai respons", { minAge: 60 })]],
	},

	// ------------------------------------------------------------------ vitamin, mineral, darah
	asamfolat: {
		add: [
			kg(C, "Anemia megaloblastik (1–11 bulan)", "Oral", 0.5, 1, "sekali sehari", { max: 5, minAge: 1, maxAge: 11 }),
			fx(C, "Anemia megaloblastik (≥ 1 tahun)", "Oral", 5, 1, "sekali sehari selama 4 bulan (rumatan 5 mg tiap 1–7 hari)", { minAge: 12, note: "Singkirkan defisiensi B12 terlebih dulu." }),
		],
	},
	vitb12: { add: [fx(C, "Defisiensi B12 (1 bulan–17 tahun)", "IM", [250, 1000], 1, "3x seminggu selama 2 minggu, lalu 250 mcg/minggu hingga darah normal, lalu 1 mg tiap 3 bulan", { unit: "mcg", minAge: 1 })] },
	tiamin: { add: [fx(C, "Beri-beri infantil / defisiensi berat", "IV pelan / IM", [25, 50], 1, "dosis awal, lalu 10 mg IM sekali sehari selama 1 minggu, lanjut 3–5 mg oral/hari", {})] },
	vitk: {
		add: [fx(C, "Perdarahan defisiensi vitamin K (bayi)", "IV pelan / SC", [1, 2], 1, "dosis tunggal, ulangi tiap 8 jam bila PT tetap memanjang", { maxAge: 12, note: "Profilaksis bayi prematur < 1.500 g: 0,5 mg IM. Jangan IM bila ada perdarahan aktif berat." })],
	},
	vitd: {
		preps: [{ label: "Tablet 1.000 IU", form: "tab", mg: 1000 }, { label: "Tetes 400 IU/tetes", form: "lain" }, { label: "Tablet/kapsul 5.000 IU", form: "tab", mg: 5000 }],
		set: [[C, "Bayi & anak", [
			fx(C, "Profilaksis (< 1 tahun)", "Oral", 400, 1, "sekali sehari", { unit: "IU", maxAge: 11 }),
			fx(C, "Profilaksis (≥ 1 tahun)", "Oral", 600, 1, "sekali sehari", { unit: "IU", minAge: 12 }),
			age(C, "Rakitis nutrisional (terapi)", "Oral", [
				{ to: 11, dose: 2000, txt: "2.000 IU/hari" },
				{ to: 143, dose: 3000, txt: "3.000–6.000 IU/hari" },
				{ to: 9999, dose: 6000, txt: "6.000 IU/hari" },
			], 1, "sekali sehari selama ≥ 12 minggu + kalsium 500 mg/hari, lalu rumatan 400–600 IU/hari", { unit: "IU", note: "Global Consensus 2016. Alternatif dosis tunggal (stoss) ≥ 3 bulan: 50.000 IU (3–12 bulan), 150.000 IU (1–12 tahun), 300.000 IU (> 12 tahun)." }),
		]]],
	},
	vitc: { set: [[C, "Anak", fx(C, "Skorbut", "Oral", 100, 3, "3x sehari selama 1 minggu, lalu 100 mg sekali sehari", {})]] },
	piridoksin: { set: [[C, "Anak (dengan INH)", fx(C, "Profilaksis neuropati INH", "Oral", [5, 10], 1, "sekali sehari selama terapi INH (anak gizi kurang, HIV, remaja, ASI eksklusif)", {})]] },

	// ------------------------------------------------------------------ imun / reumatologi
	hidroksiklorokuin: {
		add: [kgd(C, "LES / JIA (spesialis)", "Oral bersama makan", [3, 5], 1, "sekali sehari (BB aktual)", { maxDay: 400 })],
		renal: "Kurangi dosis bila eGFR < 30 (risiko retinopati meningkat).",
		hepar: "Hati-hati pada gangguan hati.",
	},
	metotreksat: {
		add: [tx(C, "Artritis idiopatik juvenil (spesialis)", "Oral / SC SEKALI SEMINGGU", "10–15 mg/m² SEKALI SEMINGGU (maks 25 mg/minggu) + asam folat 1 mg/hari atau 5 mg/minggu (hari lain). Pantau darah lengkap & ALT tiap 1–3 bulan.")],
		hepar: "Kontraindikasi pada penyakit hati kronik, alkoholisme; pantau ALT tiap 1–3 bulan.",
	},
	sulfasalazin: {
		add: [kgd(C, "Artritis idiopatik juvenil (≥ 6 tahun, spesialis)", "Oral", [30, 50], 2, "dibagi 2 dosis (mulai 10 mg/kg/hari, naik tiap minggu)", { maxDay: 2000, minAge: 72 })],
		renal: "Hati-hati; hindari bila eGFR < 30 (kristaluria). Jaga hidrasi.",
		hepar: "Hati-hati; pantau fungsi hati & darah lengkap tiap 2–4 minggu pada 3 bulan pertama.",
	},
	indometasin: {
		add: [tx(C, "Penutupan PDA neonatus (spesialis)", "IV infus 20–30 menit", "3 dosis selang 12–24 jam. Dosis 1: 0,2 mg/kg. Dosis 2–3: usia < 48 jam 0,1 mg/kg; 2–7 hari 0,2 mg/kg; > 7 hari 0,25 mg/kg. Tunda bila urin < 0,6 mL/kg/jam.")],
		renal: "Hindari pada gangguan ginjal.",
		hepar: "Hindari pada gangguan hati berat.",
	},
	kina: { renal: "Gagal ginjal: setelah 48 jam turunkan dosis rumatan menjadi ⅓–½ (atau 5–7 mg/kg)." },
};

function setText(base: string | undefined, add?: string) { return add ? (base ? `${base} ${add}` : add) : base; }

/** Terapkan koreksi ke satu obat (tidak mengubah obat buatan pengguna). */
export function applyDoseFix(d: Drug): Drug {
	const f = DOSE_FIX[d.id];
	if (!f || d.custom) return d;
	let regs = [...d.regs];
	for (const [who, label, rep] of f.set ?? []) {
		const i = regs.findIndex((r) => r.who === who && r.label === label);
		const reps = rep === null ? [] : Array.isArray(rep) ? rep : [rep];
		if (i >= 0) regs.splice(i, 1, ...reps);
		else regs.push(...reps);
	}
	if (f.add) regs = [...regs, ...f.add];
	// urutkan: dewasa dulu, lalu anak (urutan relatif dipertahankan)
	regs = [...regs.filter((r) => r.who === "dewasa"), ...regs.filter((r) => r.who === "anak")];
	return {
		...d, regs,
		preps: f.preps ?? d.preps,
		renal: f.renal ?? setText(d.renal, f.renalAdd),
		hepar: f.hepar ?? setText(d.hepar, f.heparAdd),
		tips: f.tips ? [...(d.tips ?? []), ...f.tips] : d.tips,
	};
}
