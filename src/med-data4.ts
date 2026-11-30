/**
 * MedPro 2.6 — Obat tambahan yang sering dipakai di FKTP & puyer anak: ranitidin, triamsinolon (oral, injeksi,
 * topikal), deksklorfeniramin, ketotifen, bromheksin, levosetirizin, esomeprazol, simetikon, sefaleksin,
 * tiamfenikol, piroksikam, akarbose, fenofibrat.
 * Sumber: BNF/BNFc 2024–2025, Lexicomp Pediatric & Adult Dosage Handbook, SmPC/brosur produk terdaftar BPOM,
 * Formularium Nasional, PPK IDI, IDAI (demam tifoid). Selalu cocokkan dengan brosur produk yang dipakai.
 */
import type { Drug, Prep } from "./med-data";
import { A, C, LACT_OK, PREG_SAFE, fx, inj, kap, kg, kgd, syr, tab, tx } from "./med-helpers";

const L = (label: string): Prep => ({ label, form: "lain" });
const STEROID_WARN = ["Hiperglikemia, hipertensi, retensi cairan", "Supresi adrenal bila > 2–3 minggu — turunkan bertahap", "Infeksi (termasuk TB laten, jamur) dapat memburuk", "Ulkus peptikum, terutama bersama OAINS", "Anak: gangguan pertumbuhan pada pemakaian lama"];

export const DRUGS4: Drug[] = [
	// ------------------------------------------------------------ GI
	{
		id: "ranitidin", name: "Ranitidin", alias: ["ranitidine", "zantac", "rantin", "radin", "acran", "hufaxol"], cls: "Antagonis reseptor H2", cat: "gi", tags: [],
		preps: [tab(150), tab(300), inj(50, 2, "Injeksi"), syr(75, 5, "Sirup")],
		ind: ["Dispepsia & gastritis", "Ulkus peptikum (terapi & profilaksis)", "GERD ringan", "Profilaksis ulkus stres", "Premedikasi (aspirasi asam, alergi bersama antihistamin H1)"],
		regs: [
			fx(A, "Dispepsia / ulkus / GERD", "Oral", 150, 2, "tiap 12 jam (atau 300 mg sekali malam hari)", { maxDay: 600, dur: "Ulkus 4–8 minggu; GERD 8 minggu", note: "Esofagitis erosif berat: 150 mg 4x sehari (spesialis)." }),
			fx(A, "Injeksi (stres ulcer, premedikasi)", "IV pelan (encerkan sampai 20 mL, ≥ 2 menit) / IM", 50, 3, "tiap 6–8 jam", { maxDay: 400 }),
			kg(C, "Ulkus / GERD (6 bulan–11 tahun)", "Oral", [2, 4], 2, "tiap 12 jam", { max: 150, minAge: 6, note: "Bayi 1–6 bulan: 1 mg/kg 3x sehari (maks 3 mg/kg 3x). ≥ 12 tahun: dosis dewasa." }),
			kg(C, "Injeksi", "IV pelan / IM", 1, 3, "tiap 6–8 jam", { max: 50, minAge: 6 }),
		],
		how: "Boleh sebelum atau sesudah makan. Dosis sekali sehari diminum malam hari. Injeksi IV harus diencerkan (NaCl 0,9%/D5) sampai 20 mL dan diberikan pelan minimal 2 menit (bradikardia bila terlalu cepat).",
		ci: ["Hipersensitivitas ranitidin", "Porfiria akut"],
		warn: ["Cemaran NDMA: sejak 2019–2020 banyak produk ditarik (FDA menarik seluruh ranitidin dari pasar AS pada 2020; BPOM menarik batch yang melebihi batas). Pakai hanya produk dengan izin edar BPOM yang berlaku", "Gejala alarm (BB turun, muntah darah, melena, disfagia, usia > 55 tahun gejala baru) harus diperiksa dulu — jangan ditutupi dengan obat", "Lansia & gangguan ginjal: kebingungan"],
		se: ["Sakit kepala", "Diare/konstipasi", "Bradikardia (IV cepat)", "Peningkatan enzim hati (jarang)", "Kebingungan pada lansia"],
		preg: "Data cukup aman; pakai bila perlu (antasida/ alginat lebih dulu untuk keluhan ringan).", lact: LACT_OK,
		renal: "CrCl < 50: oral 150 mg sekali sehari; IV 50 mg tiap 18–24 jam.", hepar: "Tidak perlu penyesuaian khusus; pantau pada sirosis.",
		mech: "Menghambat reseptor H2 sel parietal sehingga sekresi asam basal & nokturnal turun ±70%.",
		tips: ["PPI (omeprazol, lansoprazol) lebih kuat untuk ulkus & esofagitis; famotidin adalah alternatif antagonis H2.", "Tidak memengaruhi CYP450 sekuat simetidin."],
		edu: ["Obat ini mengurangi asam lambung. Minum sesuai jadwal, jangan dobel bila lupa.", "Hindari makan larut malam, kopi, rokok, dan obat antinyeri tanpa resep.", "Segera kontrol bila muntah darah, BAB hitam, atau berat badan turun."],
	},
	{
		id: "esomeprazol", name: "Esomeprazol", alias: ["esomeprazole", "nexium", "esvo", "ozid"], cls: "Penghambat pompa proton (PPI)", cat: "gi", tags: ["ppi"],
		preps: [tab(20, "Tablet salut enterik"), tab(40, "Tablet salut enterik"), { label: "Vial 40 mg", form: "inj", mgMl: 8 }],
		ind: ["GERD & esofagitis erosif", "Ulkus peptikum, eradikasi H. pylori (kombinasi)", "Profilaksis ulkus akibat OAINS", "Perdarahan ulkus (IV, setelah endoskopi)"],
		regs: [
			fx(A, "GERD / ulkus", "Oral", [20, 40], 1, "sekali sehari 30–60 menit sebelum makan pagi", { dur: "4–8 minggu" }),
			fx(A, "Eradikasi H. pylori", "Oral", 20, 2, "tiap 12 jam bersama 2 antibiotik", { dur: "14 hari" }),
			fx(A, "IV (tidak bisa oral)", "IV 3 menit / infus 10–30 menit", 40, 1, "sekali sehari"),
			tx(A, "Perdarahan ulkus (setelah endoskopi)", "IV", "Bolus 80 mg dalam 30 menit, lalu infus kontinu 8 mg/jam selama 72 jam, lanjut oral 40 mg/hari."),
			{ who: C, label: "GERD (1–11 tahun)", route: "Oral", kind: "band", freq: 1, every: "sekali sehari sebelum makan", minAge: 12, bands: [{ to: 19.99, dose: 10, txt: "< 20 kg: 10 mg" }, { to: 999, dose: 20, txt: "≥ 20 kg: 10–20 mg" }], dur: "8 minggu" },
		],
		how: "Telan utuh, jangan dikunyah/digerus (salut enterik). Untuk anak/NGT: tablet MUPS boleh didispersikan dalam air tanpa digerus, segera diminum.",
		ci: ["Hipersensitivitas PPI", "Bersama nelfinavir/atazanavir"],
		warn: ["Pemakaian lama: hipomagnesemia, defisiensi B12, fraktur, infeksi C. difficile", "Dapat menutupi gejala keganasan lambung"],
		se: ["Sakit kepala", "Diare", "Mual", "Nyeri perut"], preg: "Data cukup aman; omeprazol lebih banyak datanya.", lact: LACT_OK,
		hepar: "Gangguan berat: maks 20 mg/hari.", mech: "Isomer S omeprazol; menghambat H+/K+-ATPase secara ireversibel.",
	},
	{
		id: "simetikon", name: "Simetikon", alias: ["simethicone", "dimetikon", "disflatyl", "polysilane"], cls: "Antiflatulen (agen antibusa)", cat: "gi", tags: [],
		preps: [tab(40, "Tablet kunyah"), tab(80, "Tablet kunyah"), { label: "Drops 40 mg/0,6 mL", form: "drop", mgMl: 66.67 }],
		ind: ["Kembung & flatulensi", "Persiapan endoskopi/USG abdomen (mengurangi gelembung)"],
		regs: [
			fx(A, "Kembung", "Oral (dikunyah)", [40, 125], 4, "sesudah makan & sebelum tidur", { maxDay: 500 }),
			{ who: C, label: "Kembung", route: "Oral", kind: "age", freq: 4, every: "sesudah makan & sebelum tidur", ages: [{ to: 23, dose: 20, txt: "< 2 tahun: 20 mg (maks 240 mg/hari)" }, { to: 143, dose: 40, txt: "2–12 tahun: 40 mg (maks 480 mg/hari)" }, { to: 9999, dose: 80, txt: "> 12 tahun: 40–125 mg" }] },
		],
		how: "Tablet dikunyah sampai halus. Drops dapat dicampur susu/air.", ci: ["Hipersensitivitas", "Curiga obstruksi/perforasi usus"],
		warn: ["Kolik bayi: bukti manfaat lemah; utamakan edukasi teknik menyusui/sendawa"], se: ["Hampir tidak ada (tidak diserap)"],
		preg: PREG_SAFE + " Tidak diserap sistemik.", lact: LACT_OK, mech: "Menurunkan tegangan permukaan gelembung gas sehingga mudah keluar (tidak diserap).",
	},
	// ------------------------------------------------------------ Antihistamin
	{
		id: "deksklorfeniramin", name: "Deksklorfeniramin maleat", alias: ["dexchlorpheniramine", "polaramine", "dexchlor"], cls: "Antihistamin H1 generasi I", cat: "napas", tags: ["antihis", "cns", "antikolinergik"],
		preps: [tab(2), syr(2, 5, "Sirup")],
		ind: ["Rinitis alergi", "Urtikaria & pruritus", "Reaksi alergi ringan", "Sering dipakai dalam puyer batuk-pilek anak"],
		regs: [
			fx(A, "Alergi", "Oral", 2, 3, "tiap 4–6 jam", { maxDay: 12 }),
			{ who: C, label: "Alergi (≥ 2 tahun)", route: "Oral", kind: "age", freq: 3, every: "tiap 4–6 jam", minAge: 24, ages: [{ to: 71, dose: 0.5, txt: "2–5 tahun: 0,5 mg (maks 3 mg/hari)" }, { to: 143, dose: 1, txt: "6–11 tahun: 1 mg (maks 6 mg/hari)" }, { to: 9999, dose: 2, txt: "≥ 12 tahun: 2 mg (maks 12 mg/hari)" }] },
		],
		how: "Boleh sebelum/sesudah makan. Sebaiknya dosis terbesar malam hari karena mengantuk.",
		ci: ["Neonatus & bayi prematur", "Anak < 2 tahun (risiko depresi napas)", "MAOI dalam 14 hari", "Serangan asma akut"],
		warn: ["Sedasi; eksitasi paradoksal pada anak", "Glaukoma sudut sempit, retensi urin, BPH", "Hindari pada lansia"],
		se: ["Mengantuk", "Mulut kering", "Penglihatan kabur", "Retensi urin"], preg: "Dapat dipakai bila perlu; hindari menjelang persalinan.", lact: "Hindari (sedasi bayi, menurunkan ASI).",
		mech: "Isomer dekstro klorfeniramin — potensi ±2× CTM, sehingga dosis setengahnya.",
		tips: ["2 mg deksklorfeniramin ≈ 4 mg CTM."],
	},
	{
		id: "levosetirizin", name: "Levosetirizin", alias: ["levocetirizine", "xyzal", "uprix", "lerzin"], cls: "Antihistamin H1 generasi II", cat: "napas", tags: ["antihis"],
		preps: [tab(5), syr(2.5, 5, "Sirup")],
		ind: ["Rinitis alergi", "Urtikaria kronik"],
		regs: [
			fx(A, "Rinitis alergi / urtikaria", "Oral", 5, 1, "sekali sehari malam hari"),
			{ who: C, label: "Rinitis alergi / urtikaria (≥ 2 tahun)", route: "Oral", kind: "age", freq: 1, every: "sekali sehari", minAge: 24, ages: [{ to: 71, dose: 1.25, freq: 2, txt: "2–5 tahun: 1,25 mg 2x sehari" }, { to: 143, dose: 5, txt: "6–11 tahun: 5 mg sekali sehari" }, { to: 9999, dose: 5, txt: "≥ 12 tahun: 5 mg" }] },
		],
		how: "Boleh sebelum/sesudah makan.", ci: ["CrCl < 10 mL/menit", "Anak < 2 tahun"],
		warn: ["Dapat sedikit mengantuk"], se: ["Mengantuk ringan", "Sakit kepala", "Mulut kering"], preg: "Data terbatas; setirizin/loratadin lebih banyak datanya.", lact: "Hindari bila memungkinkan (data terbatas).",
		renal: "CrCl 50–79: 5 mg/hari; 30–49: 5 mg tiap 2 hari; 10–29: 5 mg tiap 3 hari.", mech: "Enantiomer R setirizin; 5 mg levosetirizin ≈ 10 mg setirizin.",
	},
	{
		id: "ketotifen", name: "Ketotifen", alias: ["ketotifen fumarate", "zaditen", "profilas", "astifen"], cls: "Antihistamin H1 & penstabil sel mast", cat: "napas", tags: ["antihis", "cns"],
		preps: [tab(1), syr(1, 5, "Sirup")],
		ind: ["Pencegahan asma alergi ringan (tambahan)", "Rinitis & konjungtivitis alergi", "Urtikaria kronik", "Dermatitis atopik (gatal)"],
		regs: [
			fx(A, "Profilaksis alergi", "Oral", 1, 2, "tiap 12 jam bersama makan", { maxDay: 4, note: "Mulai 1 mg malam hari selama beberapa hari bila mengantuk. Efek maksimal setelah beberapa minggu." }),
			kg(C, "Profilaksis alergi (6 bulan–3 tahun)", "Oral", 0.05, 2, "tiap 12 jam", { minAge: 6, maxAge: 35 }),
			fx(C, "Profilaksis alergi (≥ 3 tahun)", "Oral", 1, 2, "tiap 12 jam bersama makan", { minAge: 36 }),
		],
		how: "Bersama makan. Bukan obat serangan asma — jangan menghentikan obat pengontrol asma (steroid inhalasi).",
		ci: ["Epilepsi (menurunkan ambang kejang)", "Bersama antidiabetik oral (trombositopenia, jarang)"],
		warn: ["Mengantuk, terutama minggu pertama", "Peningkatan berat badan"], se: ["Mengantuk", "Nafsu makan & BB naik", "Mulut kering", "Eksitasi pada anak"],
		preg: "Hindari kecuali benar-benar perlu.", lact: "Hindari.", mech: "Antagonis H1 nonkompetitif dan menghambat pelepasan mediator sel mast.",
	},
	// ------------------------------------------------------------ Napas
	{
		id: "bromheksin", name: "Bromheksin HCl", alias: ["bromhexine", "bisolvon", "mucohexin", "bromifar"], cls: "Mukolitik", cat: "napas", tags: [],
		preps: [tab(8), syr(4, 5, "Sirup"), syr(8, 5, "Sirup forte")],
		ind: ["Batuk berdahak dengan dahak kental", "Bronkitis akut & kronik"],
		regs: [
			fx(A, "Mukolitik", "Oral", [8, 16], 3, "tiap 8 jam sesudah makan", { maxDay: 48 }),
			{ who: C, label: "Mukolitik (≥ 2 tahun)", route: "Oral", kind: "age", freq: 3, every: "tiap 8 jam", minAge: 24, ages: [{ to: 71, dose: 2, txt: "2–5 tahun: 2 mg 3x sehari (atau 4 mg 2x)" }, { to: 143, dose: 4, txt: "6–12 tahun: 4 mg 3x sehari" }, { to: 9999, dose: 8, txt: "> 12 tahun: 8 mg 3x sehari" }] },
		],
		how: "Sesudah makan dengan banyak air minum agar dahak lebih encer.", ci: ["Hipersensitivitas", "Anak < 2 tahun (kecuali atas saran dokter)"],
		warn: ["Reaksi kulit berat (SJS/TEN) & anafilaksis — hentikan bila ruam", "Ulkus peptikum"], se: ["Mual, diare", "Ruam"],
		preg: "Hindari pada trimester 1.", lact: "Hindari (masuk ASI).", mech: "Meningkatkan sekresi mukus serosa & memecah serat mukopolisakarida; metabolitnya ambroksol.",
		tips: ["Mukolitik tidak dianjurkan rutin untuk batuk akut anak — cukup minum & madu (≥ 1 tahun)."],
	},
	// ------------------------------------------------------------ Kortikosteroid
	{
		id: "triamsinolon", name: "Triamsinolon", alias: ["triamcinolone", "triamcinolon", "kenacort", "kenalog", "flamicort", "triamcort", "trilac"], cls: "Kortikosteroid sistemik (oral & injeksi depot)", cat: "napas", tags: ["steroid", "hypok", "3a4sub"],
		preps: [tab(4), { label: "Injeksi suspensi 40 mg/mL (asetonid)", form: "inj", mgMl: 40 }, { label: "Injeksi suspensi 10 mg/mL (asetonid)", form: "inj", mgMl: 10 }],
		ind: ["Alergi & inflamasi yang butuh steroid oral (dermatitis berat, urtikaria berat, asma)", "Penyakit reumatik & autoimun", "Injeksi intralesi: keloid, kalazion, alopesia areata, liken simpleks", "Injeksi intraartikular: OA/artritis dengan efusi, bursitis"],
		regs: [
			fx(A, "Oral (antiinflamasi / alergi)", "Oral", [4, 48], 1, "per hari, dibagi 1–4 dosis (pagi lebih besar)", { note: "Mulai dari dosis efektif terendah; 4 mg triamsinolon ≈ 4 mg metilprednisolon ≈ 5 mg prednison. Turunkan bertahap bila > 2–3 minggu." }),
			kgd(C, "Oral (antiinflamasi / alergi)", "Oral", [0.5, 1.7], 3, "dibagi 2–4 dosis", { maxDay: 48, note: "Setara metilprednisolon (4 mg = 4 mg). Brosur produk: 0,117–1,66 mg/kg/hari dibagi 3–4. Pakai sesingkat mungkin (3–5 hari) lalu hentikan; tapering bila > 2 minggu." }),
			fx(A, "IM depot (alergi berat musiman, dermatosis)", "IM dalam (gluteus)", [40, 80], 1, "dosis tunggal; bila perlu ulang setelah ≥ 3 minggu", { note: "Bukan untuk anak < 6 tahun. Jangan IV/intradermal untuk sediaan 40 mg/mL selain intralesi." }),
			tx(A, "Intralesi (keloid, kalazion, alopesia areata, liken simpleks)", "Intralesi", "Pakai sediaan 10 mg/mL (atau 40 mg/mL diencerkan dengan lidokain/NaCl): 2,5–10 mg/mL untuk dermatosis & alopesia; keloid 10–40 mg/mL. Maks ±1 mL per lokasi, ulang tiap 3–6 minggu. Risiko atrofi kulit & hipopigmentasi."),
			tx(A, "Intraartikular / periartikular", "Intraartikular", "Sendi besar (lutut): 40 mg; sendi sedang (siku, pergelangan): 10–20 mg; sendi kecil: 2,5–10 mg. Maks 3–4x/tahun per sendi; teknik aseptik; singkirkan artritis septik. Jangan suntik ke tendon Achilles/patela."),
		],
		how: "Oral: pagi hari sesudah makan. Injeksi: kocok suspensi sampai rata, jangan IV.",
		ci: ["Infeksi sistemik/jamur tidak terobati", "Vaksin hidup pada dosis imunosupresif", "Injeksi: infeksi di lokasi suntikan, artritis septik, sendi tidak stabil"],
		warn: [...STEROID_WARN, "Injeksi depot: efek sistemik berminggu-minggu (gula darah, supresi adrenal)", "Puyer anak: jangan dipakai rutin untuk batuk-pilek biasa"],
		se: ["Hiperglikemia", "Insomnia, perubahan mood", "Nafsu makan naik", "Atrofi kulit/depigmentasi (intralesi)", "Flare nyeri pascainjeksi 24–48 jam"],
		preg: "Dapat dipakai bila ada indikasi (prednison/prednisolon lebih disukai).", lact: LACT_OK,
		mech: "Glukokortikoid terfluorinasi kerja menengah, praktis tanpa efek mineralokortikoid.",
		tips: ["Ekuivalensi: triamsinolon 4 mg = metilprednisolon 4 mg = prednison 5 mg = deksametason 0,75 mg = hidrokortison 20 mg."],
		edu: ["Minum pagi hari sesudah makan, sesuai jumlah hari yang dituliskan.", "Jangan menghentikan mendadak bila dipakai lebih dari 2 minggu.", "Kontrol bila demam, sangat haus/sering kencing, atau BAB hitam."],
	},
	{
		id: "triamsinolontop", name: "Triamsinolon asetonid topikal (krim / orabase)", alias: ["triamcinolone acetonide cream", "kenalog in orabase", "ketricin", "kenacort-a", "orabase"], cls: "Kortikosteroid topikal potensi sedang", cat: "topikal", tags: ["steroidtop"],
		preps: [L("Krim/salep 0,1%"), L("Pasta gigi/orabase 0,1%")],
		ind: ["Dermatitis atopik & kontak (sedang)", "Dermatitis seboroik badan, liken simpleks, psoriasis ringan", "Stomatitis aftosa (orabase)"],
		regs: [
			tx(A, "Kulit (krim/salep 0,1%)", "Topikal", "Oles tipis 2–3x sehari pada lesi. Maks 2–4 minggu; hindari wajah, lipatan, genital (pakai potensi rendah)."),
			tx(A, "Sariawan (orabase 0,1%)", "Mukosa mulut", "Oleskan sedikit (tanpa digosok) pada ulkus 2–3x sehari setelah makan & sebelum tidur, sampai sembuh (maks ±5–7 hari; kontrol bila > 2 minggu)."),
			tx(C, "Kulit (krim 0,1%)", "Topikal", "Oles tipis 1–2x sehari, maks 1–2 minggu, area terbatas. Hindari popok tertutup (oklusi meningkatkan penyerapan)."),
		],
		how: "Satuan ujung jari (FTU): 1 FTU ≈ 0,5 g untuk area 2 telapak tangan.", ci: ["Infeksi kulit primer (jamur, bakteri, virus) tanpa obat penyerta", "Rosasea, akne, dermatitis perioral", "Orabase: infeksi jamur/virus/bakteri mulut"],
		warn: ["Atrofi kulit, striae, telangiektasis pada pemakaian lama", "Tinea inkognito bila dipakai pada infeksi jamur"], se: ["Rasa terbakar ringan", "Atrofi kulit (lama)"],
		preg: "Penyerapan sistemik kecil; area terbatas.", lact: "Dapat dipakai; jangan di puting.", mech: "Glukokortikoid topikal (antiinflamasi, antipruritus).",
	},
	// ------------------------------------------------------------ Antibiotik
	{
		id: "sefaleksin", name: "Sefaleksin", alias: ["cephalexin", "cefalexin", "ospexin", "theralex", "erphalexin"], cls: "Sefalosporin generasi 1", cat: "antibiotik", tags: ["betalaktam", "sefalo"],
		preps: [kap(250), kap(500), syr(125, 5, "Sirup kering"), syr(250, 5, "Sirup kering forte")],
		ind: ["Infeksi kulit & jaringan lunak (impetigo, selulitis ringan, furunkel)", "Faringitis streptokokus (alergi penisilin non-anafilaksis)", "ISK ringan (termasuk kehamilan)"],
		regs: [
			fx(A, "Infeksi umum", "Oral", [250, 500], 4, "tiap 6 jam (atau 500 mg tiap 12 jam untuk kulit/faringitis)", { maxDay: 4000, dur: "5–10 hari" }),
			kgd(C, "Infeksi umum", "Oral", [25, 50], 3, "dibagi 2–4 dosis", { maxDay: 4000, dur: "5–10 hari", note: "Infeksi berat/osteomielitis: 75–100 mg/kg/hari dibagi 3–4 (maks 4 g)." }),
		],
		how: "Boleh sebelum/sesudah makan. Habiskan sesuai lama terapi.", ci: ["Alergi sefalosporin", "Riwayat anafilaksis penisilin (hati-hati)"],
		warn: ["Reaksi silang dengan penisilin ±1–2%", "Diare terkait antibiotik/C. difficile"], se: ["Diare", "Mual", "Ruam"],
		preg: PREG_SAFE, lact: LACT_OK, renal: "CrCl 10–50: 250–500 mg tiap 8–12 jam; < 10: tiap 12–24 jam.",
		mech: "Menghambat sintesis dinding sel bakteri (gram positif kuat, gram negatif terbatas).",
	},
	{
		id: "tiamfenikol", name: "Tiamfenikol", alias: ["thiamphenicol", "thiamycin", "urfamycin", "biothicol"], cls: "Amfenikol", cat: "antibiotik", tags: [],
		preps: [kap(250), kap(500), syr(125, 5, "Sirup kering")],
		ind: ["Demam tifoid (alternatif kloramfenikol)", "Infeksi saluran napas & kemih oleh kuman sensitif"],
		regs: [
			fx(A, "Demam tifoid", "Oral", 500, 4, "tiap 6 jam", { dur: "5–7 hari setelah bebas demam (umumnya 14 hari)", note: "Infeksi lain: 1,5–3 g/hari dibagi 3." }),
			kgd(C, "Demam tifoid", "Oral", 50, 4, "dibagi 3–4 dosis", { maxDay: 2000, dur: "5–7 hari setelah bebas demam", note: "Rekomendasi IDAI. Lebih jarang menyebabkan anemia aplastik dibanding kloramfenikol, tetapi tetap pantau darah lengkap." }),
		],
		how: "Sebelum atau sesudah makan. Habiskan sesuai lama terapi.", ci: ["Hipersensitivitas amfenikol", "Neonatus & bayi prematur", "Kehamilan trimester 3 & menyusui"],
		warn: ["Depresi sumsum tulang reversibel (dosis terkait) — cek darah lengkap bila > 1 minggu", "Gangguan ginjal: kurangi dosis"], se: ["Mual, diare", "Leukopenia/trombositopenia reversibel"],
		preg: "Hindari, terutama menjelang persalinan (gray baby syndrome).", lact: "Hindari.", renal: "Diekskresi ginjal: CrCl 30–60 — 500 mg 2x; < 30 — 500 mg 1x sehari.",
		mech: "Analog kloramfenikol yang menghambat subunit 50S ribosom (bakteriostatik).",
	},
	// ------------------------------------------------------------ Analgesik
	{
		id: "piroksikam", name: "Piroksikam", alias: ["piroxicam", "feldene", "rexicam", "infeld"], cls: "OAINS kerja panjang (oksikam)", cat: "analgesik", tags: ["nsaid", "nephrotox"],
		preps: [kap(10), kap(20)],
		ind: ["Osteoartritis & artritis reumatoid (simptomatik)", "Spondilitis ankilosa"],
		regs: [fx(A, "Artritis (simptomatik)", "Oral", [10, 20], 1, "sekali sehari sesudah makan", { maxDay: 20, note: "EMA: bukan lini pertama dan bukan untuk nyeri akut; evaluasi setelah 14 hari." })],
		how: "Sesudah makan dengan segelas air.", ci: ["Riwayat perdarahan/ulkus GI", "Gagal jantung berat, CKD berat", "Kehamilan trimester 3", "Anak & remaja < 18 tahun"],
		warn: ["Risiko GI & reaksi kulit berat lebih tinggi dari OAINS lain", "Lansia: tambahkan PPI"], se: ["Dispepsia, ulkus", "Edema", "Ruam"],
		preg: "Hindari (trimester 3 kontraindikasi).", lact: "Dapat dipakai jangka pendek.", renal: "Hindari bila CrCl < 30.", mech: "Penghambat COX non-selektif, waktu paruh ±50 jam.",
	},
	// ------------------------------------------------------------ Endokrin
	{
		id: "akarbose", name: "Akarbose", alias: ["acarbose", "glucobay", "eclid"], cls: "Penghambat alfa-glukosidase", cat: "endo", tags: [],
		preps: [tab(50), tab(100)],
		ind: ["DM tipe 2 (terutama hiperglikemia postprandial), tambahan metformin"],
		regs: [fx(A, "DM tipe 2", "Oral (dikunyah bersama suapan pertama)", [25, 100], 3, "3x sehari bersama suapan pertama makanan", { maxDay: 300, note: "Mulai 25–50 mg 3x, naikkan tiap 4–8 minggu. BB ≤ 60 kg maks 50 mg 3x." })],
		how: "Bersama suapan pertama makan utama. Bila tidak makan, lewati dosis.", ci: ["IBD, obstruksi usus, hernia besar", "Sirosis", "CrCl < 25"],
		warn: ["Hipoglikemia bersama SU/insulin: atasi dengan GLUKOSA (bukan gula pasir/sukrosa)"], se: ["Kembung, flatus, diare (berkurang seiring waktu)"],
		preg: "Hindari; pakai insulin.", lact: "Hindari.", renal: "Hindari bila CrCl < 25.", mech: "Menghambat enzim alfa-glukosidase usus sehingga penyerapan karbohidrat melambat.",
	},
	{
		id: "fenofibrat", name: "Fenofibrat", alias: ["fenofibrate", "lipanthyl", "trolip", "evothyl"], cls: "Fibrat (agonis PPAR-α)", cat: "kardio", tags: [],
		preps: [kap(100), kap(300), tab(160, "Tablet mikronisasi"), kap(200)],
		ind: ["Hipertrigliseridemia berat (TG ≥ 500 mg/dL) — cegah pankreatitis", "Dislipidemia campuran (tambahan statin, selektif)"],
		regs: [fx(A, "Hipertrigliseridemia", "Oral bersama makan", [160, 200], 1, "sekali sehari bersama makan", { note: "Dosis bergantung formulasi: 160 mg (tablet), 200 mg (mikronisasi), atau 100 mg 3x / 300 mg 1x (kapsul standar)." })],
		how: "Bersama makan.", ci: ["Penyakit hati/kandung empedu", "CrCl < 30", "Bersama gemfibrozil"],
		warn: ["Miopati/rabdomiolisis terutama bersama statin", "Kreatinin dapat naik (reversibel)"], se: ["Gangguan GI", "Peningkatan transaminase", "Batu empedu"],
		preg: "Hindari.", lact: "Hindari.", renal: "CrCl 30–59: maks 100 mg/hari (mikronisasi 67–100 mg); < 30: hindari.", mech: "Mengaktifkan PPAR-α → lipoprotein lipase naik, TG turun 30–50%.",
	},
];
