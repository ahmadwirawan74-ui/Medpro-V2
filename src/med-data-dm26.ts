/**
 * MedPro 8 — obat diabetes modern (pembaruan konsensus ADA/EASD 2026).
 * Sumber utama: Davies MJ, Aroda VR, Bajaj M, dkk. Management of Type 2 Diabetes, 2026. A Consensus Report by the
 * American Diabetes Association (ADA) and the European Association for the Study of Diabetes (EASD).
 * Diabetes Care 2026;49(12):2166–2210. doi:10.2337/dci26-0141 — khususnya Tabel 1 (ringkasan karakteristik obat),
 * Gambar 4 (pemilihan obat) dan Gambar 5 (penggunaan dini).
 * Dosis dan peringatan mengikuti informasi produk resmi masing-masing obat (FDA/EMA, diakses 20 Des 2026);
 * ketersediaan dan nama dagang dapat berbeda di Indonesia — selalu periksa izin edar BPOM setempat.
 */
import type { Drug } from "./med-data";
import { A, LACT_OK, tab, tx } from "./med-helpers";

/** Peringatan kelas untuk terapi berbasis GLP-1 (GLP-1 RA dan agonis ganda GLP-1/GIP). */
const GLP1_CI = [
	"Riwayat pribadi/keluarga karsinoma tiroid meduler atau sindrom MEN tipe 2",
	"Hipersensitivitas terhadap zat aktif",
	"Batasan pemakaian: bukan untuk DM tipe 1 maupun ketoasidosis diabetik, dan bukan pengganti insulin",
];
const GLP1_WARN = [
	"Pankreatitis akut: hentikan bila nyeri perut hebat menetap sampai tersingkir (hubungan sebab-akibat belum pasti)",
	"Penyakit kandung empedu/kolelitiasis — risiko lebih tinggi pada dosis besar, pemakaian lama, dan penurunan berat badan cepat",
	"Retinopati diabetik dapat memburuk sementara bila glukosa turun cepat: periksa mata sebelum dan selama terapi",
	"Risiko aspirasi saat anestesi/sedasi karena pengosongan lambung melambat — beri tahu tim anestesi",
	"Hipoglikemia bila dikombinasi sulfonilurea atau insulin: turunkan dosis obat tersebut",
	"Hindari pada gastroparesis berat atau penyakit saluran cerna berat",
];
const GLP1_SE = ["Mual, muntah, diare, konstipasi (terbanyak saat awal & naik dosis)", "Nafsu makan turun, sendawa, refluks", "Reaksi tempat suntik", "Penurunan berat badan (dikehendaki, pantau massa otot)"];
const GLP1_EDU = [
	"Efek mual biasanya mereda: makan porsi kecil, berhenti sebelum kenyang, kurangi makanan berlemak/pedas.",
	"Jangan menaikkan dosis sendiri; naikkan hanya sesuai jadwal dari dokter.",
	"Jaga asupan protein dan lakukan latihan beban 2–3x/minggu agar massa otot tidak ikut turun.",
	"Hubungi dokter bila nyeri perut hebat menembus ke punggung, muntah terus-menerus, atau mata kabur mendadak.",
];
const GLP1_TIPS = [
	"ADA/EASD 2026: terapi berbasis GLP-1 dan/atau SGLT2i dianjurkan dipakai dini — bahkan sejak diagnosis — untuk proteksi organ, tidak tergantung pemakaian metformin.",
	"Perlindungan jantung-ginjal terbukti per molekul, bukan efek kelas otomatis: pilih sesuai bukti dan izin edar masing-masing obat.",
];
const WANITA_SUBUR = "Konseling kontrasepsi pada perempuan usia subur sebelum memulai; hentikan bila merencanakan kehamilan (semaglutid ≥ 2 bulan sebelumnya sesuai informasi produk).";

export const DRUGS_DM26: Drug[] = [
	// ============================================================ GLP-1 RA
	{
		id: "semaglutid", name: "Semaglutid injeksi", alias: ["ozempic", "wegovy", "semaglutide", "GLP-1"], cls: "Agonis reseptor GLP-1 (mingguan)", cat: "endo", tags: ["antidiab", "glp1"],
		preps: [{ label: "Pen 0,25/0,5 mg per dosis", form: "inj", mgMl: 1.34 }, { label: "Pen 1 mg per dosis", form: "inj", mgMl: 1.34 }, { label: "Pen 2 mg per dosis", form: "inj", mgMl: 2.68 }],
		ind: [
			"DM tipe 2 (efikasi glikemik tinggi, penurunan berat badan besar)",
			"DM tipe 2 dengan penyakit kardiovaskular aterosklerotik: menurunkan risiko MACE",
			"DM tipe 2 dengan penyakit ginjal kronik: memperlambat penurunan eGFR, gagal ginjal, dan kematian kardiovaskular",
			"Obesitas/berat badan berlebih dengan komorbiditas (sediaan khusus, dosis lebih tinggi)",
			"MASH non-sirosis dengan fibrosis sedang–lanjut (indikasi khusus, sediaan subkutan)",
		],
		regs: [
			tx(A, "DM tipe 2", "SC sekali seminggu", "0,25 mg sekali seminggu selama 4 minggu (dosis awal, belum untuk kendali glukosa) → 0,5 mg seminggu; bila perlu naik ke 1 mg setelah ≥ 4 minggu, lalu maksimal 2 mg seminggu."),
			tx(A, "Proteksi ginjal (DM tipe 2 + PGK)", "SC sekali seminggu", "Naikkan ke 1 mg sekali seminggu setelah ≥ 4 minggu pada 0,5 mg — dosis yang dipakai pada studi luaran ginjal."),
		],
		how: "Suntik SC di perut, paha, atau lengan atas, hari yang sama tiap minggu, dengan atau tanpa makanan; rotasi lokasi. Dosis terlewat masih dapat diberikan dalam 5 hari; bila lebih, lewati dan kembali ke jadwal.",
		ci: GLP1_CI, warn: [...GLP1_WARN, "Neuropati optik iskemik anterior non-arteritik (NAION) dilaporkan sangat jarang; hubungan sebab-akibat belum pasti"],
		se: GLP1_SE, preg: WANITA_SUBUR, lact: "Hindari (data terbatas).",
		renal: "Tanpa penyesuaian dosis; justru terbukti memperlambat perburukan PGK. Pantau fungsi ginjal bila muntah/diare berat.",
		hepar: "Tanpa penyesuaian rutin; aman pada sirosis kompensata, bukti efikasi pada sirosis dekompensata belum ada (insulin lebih dipilih).",
		mech: "Agonis reseptor GLP-1: meningkatkan sekresi insulin bergantung glukosa, menekan glukagon, memperlambat pengosongan lambung, menurunkan nafsu makan.",
		monitor: "HbA1c tiap 3 bulan, berat badan & lingkar pinggang, fungsi ginjal, pemeriksaan mata (retinopati), gejala pankreatitis.",
		tips: [...GLP1_TIPS, "Semaglutid subkutan adalah satu-satunya obat glukosa/berat badan dengan bukti histologis pada MASH non-sirosis fibrosis F2–F3 (ADA/EASD 2026)."], edu: GLP1_EDU,
	},
	{
		id: "semaglutid-oral", name: "Semaglutid oral", alias: ["rybelsus", "semaglutide oral", "GLP-1 oral"], cls: "Agonis reseptor GLP-1 (tablet)", cat: "endo", tags: ["antidiab", "glp1"],
		preps: [tab(3), tab(7), tab(14)],
		ind: ["DM tipe 2 — pilihan GLP-1 tanpa suntikan", "DM tipe 2 risiko kardiovaskular tinggi: menurunkan risiko MACE (studi SOUL)"],
		regs: [tx(A, "DM tipe 2", "Oral", "3 mg sekali sehari selama 30 hari (dosis awal, belum untuk kendali glukosa) → 7 mg sekali sehari; bila perlu naik ke 14 mg setelah ≥ 30 hari. Jangan menggabung dua tablet 7 mg untuk mencapai 14 mg.")],
		how: "Pagi saat perut kosong, ditelan utuh dengan air putih maksimal ±120 mL (4 ons); jangan dibelah/dikunyah. Tunggu minimal 30 menit sebelum makan, minum, atau obat oral lain.",
		ci: GLP1_CI, warn: [...GLP1_WARN, "Penyerapan sangat bergantung cara minum: salah aturan membuat obat tidak efektif"],
		se: GLP1_SE, preg: WANITA_SUBUR, lact: "Hindari (data terbatas).",
		renal: "Tanpa penyesuaian dosis.", mech: "Semaglutid dengan penyerap SNAC sehingga dapat diserap di lambung.",
		monitor: "HbA1c, berat badan, kepatuhan cara minum (sering jadi sebab 'gagal terapi').",
		tips: [...GLP1_TIPS, "Berguna bila pasien menolak suntikan; jelaskan aturan minum secara rinci sejak awal."], edu: [...GLP1_EDU, "Tablet diminum begitu bangun tidur, sebelum sikat gigi/sarapan, hanya dengan air putih sedikit."],
	},
	{
		id: "liraglutid", name: "Liraglutid", alias: ["victoza", "saxenda", "liraglutide"], cls: "Agonis reseptor GLP-1 (harian)", cat: "endo", tags: ["antidiab", "glp1"],
		preps: [{ label: "Pen 6 mg/mL (dosis 0,6 / 1,2 / 1,8 mg)", form: "inj", mgMl: 6 }],
		ind: ["DM tipe 2", "DM tipe 2 dengan penyakit kardiovaskular: menurunkan risiko MACE", "Obesitas (sediaan 3,0 mg/hari, indikasi terpisah)"],
		regs: [tx(A, "DM tipe 2", "SC sekali sehari", "0,6 mg sekali sehari selama 1 minggu (untuk mengurangi keluhan saluran cerna, belum efektif untuk glukosa) → 1,2 mg sehari; bila perlu naik ke 1,8 mg setelah ≥ 1 minggu. Maksimal 1,8 mg/hari.")],
		how: "Suntik SC sekali sehari pada jam bebas, tidak tergantung makan; bila dikombinasi insulin, suntik terpisah dan jangan dicampur.",
		ci: GLP1_CI, warn: GLP1_WARN, se: GLP1_SE, preg: WANITA_SUBUR, lact: "Hindari (data terbatas).",
		renal: "Tanpa penyesuaian dosis; data pada gagal ginjal berat terbatas.", mech: "Analog GLP-1 kerja panjang (albumin-binding).",
		monitor: "HbA1c, berat badan, gejala pankreatitis.", tips: [...GLP1_TIPS, "Harian, sehingga titrasi lebih luwes bila pasien sangat sensitif terhadap mual."], edu: GLP1_EDU,
	},
	{
		id: "dulaglutid", name: "Dulaglutid", alias: ["trulicity", "dulaglutide"], cls: "Agonis reseptor GLP-1 (mingguan)", cat: "endo", tags: ["antidiab", "glp1"],
		preps: [{ label: "Pen 0,75 mg/0,5 mL", form: "inj", mgMl: 1.5 }, { label: "Pen 1,5 mg/0,5 mL", form: "inj", mgMl: 3 }, { label: "Pen 3 mg/0,5 mL", form: "inj", mgMl: 6 }, { label: "Pen 4,5 mg/0,5 mL", form: "inj", mgMl: 9 }],
		ind: ["DM tipe 2", "DM tipe 2 dengan penyakit kardiovaskular atau banyak faktor risiko kardiovaskular: menurunkan risiko MACE"],
		regs: [tx(A, "DM tipe 2", "SC sekali seminggu", "0,75 mg sekali seminggu; bila perlu naik 1,5 mg setelah ≥ 4 minggu, lalu bertahap 1,5 mg tiap ≥ 4 minggu sampai maksimal 4,5 mg seminggu.")],
		how: "Suntik SC hari yang sama tiap minggu, kapan saja, dengan/tanpa makanan. Dosis terlewat dapat diberikan bila masih ≥ 3 hari (72 jam) menuju jadwal berikutnya.",
		ci: GLP1_CI, warn: [...GLP1_WARN, "Tidak dianjurkan pada penyakit saluran cerna berat termasuk gastroparesis berat"],
		se: GLP1_SE, preg: WANITA_SUBUR, lact: "Hindari (data terbatas).",
		renal: "Tanpa penyesuaian dosis; pantau fungsi ginjal bila muntah/diare berat.", mech: "Analog GLP-1 berikatan Fc, waktu paruh panjang.",
		monitor: "HbA1c, berat badan, fungsi ginjal saat sakit akut.", tips: [...GLP1_TIPS, "Dosis 3 mg dan 4,5 mg memberi tambahan penurunan HbA1c dan berat badan (ADA/EASD 2026)."], edu: GLP1_EDU,
	},
	// ============================================================ AGONIS GANDA GIP/GLP-1
	{
		id: "tirzepatid", name: "Tirzepatid", alias: ["mounjaro", "zepbound", "tirzepatide", "GIP/GLP-1"], cls: "Agonis ganda reseptor GIP/GLP-1 (mingguan)", cat: "endo", tags: ["antidiab", "glp1"],
		preps: [{ label: "Pen 2,5 mg/0,5 mL", form: "inj", mgMl: 5 }, { label: "Pen 5 mg/0,5 mL", form: "inj", mgMl: 10 }, { label: "Pen 7,5 mg/0,5 mL", form: "inj", mgMl: 15 }, { label: "Pen 10 mg/0,5 mL", form: "inj", mgMl: 20 }, { label: "Pen 12,5 mg/0,5 mL", form: "inj", mgMl: 25 }, { label: "Pen 15 mg/0,5 mL", form: "inj", mgMl: 30 }],
		ind: [
			"DM tipe 2 — efikasi glikemik dan penurunan berat badan tertinggi saat ini",
			"DM tipe 2 risiko kardiovaskular tinggi: menurunkan risiko MACE",
			"Obesitas/berat badan berlebih dengan komorbiditas (sediaan terpisah)",
			"Apnea tidur obstruktif sedang–berat dengan obesitas (indikasi terpisah)",
		],
		regs: [tx(A, "DM tipe 2", "SC sekali seminggu", "2,5 mg sekali seminggu selama 4 minggu (dosis awal, bukan untuk kendali glukosa) → 5 mg seminggu; bila perlu naik 2,5 mg tiap ≥ 4 minggu. Maksimal dewasa 15 mg seminggu (anak ≥ 10 tahun maksimal 10 mg seminggu).")],
		how: "Suntik SC di perut/paha/lengan atas, hari yang sama tiap minggu, dengan atau tanpa makanan; rotasi lokasi.",
		ci: GLP1_CI, warn: GLP1_WARN, se: GLP1_SE, preg: WANITA_SUBUR, lact: "Hindari (data terbatas).",
		renal: "Tanpa penyesuaian dosis; pantau fungsi ginjal bila terjadi muntah/diare berat.",
		mech: "Agonis ganda reseptor GIP dan GLP-1: efek inkretin gabungan pada sekresi insulin, glukagon, pengosongan lambung, dan nafsu makan.",
		monitor: "HbA1c, berat badan & komposisi tubuh, fungsi ginjal, mata, gejala pankreatitis.",
		tips: [
			...GLP1_TIPS,
			"SURPASS-CVOT: tirzepatid non-inferior terhadap dulaglutid untuk luaran kardiovaskular pada DM tipe 2 dengan ASCVD (ADA/EASD 2026).",
			"Pada HFpEF dengan obesitas, tirzepatid memperbaiki gejala gagal jantung (SUMMIT) — termasuk pilihan bersama semaglutid.",
		], edu: GLP1_EDU,
	},
	// ============================================================ SGLT2 TAMBAHAN
	{
		id: "canagliflozin", name: "Kanagliflozin", alias: ["invokana", "canagliflozin", "SGLT2"], cls: "Penghambat SGLT2", cat: "endo", tags: ["antidiab", "sglt2", "diuretik"],
		preps: [tab(100), tab(300)],
		ind: ["DM tipe 2", "DM tipe 2 dengan PGK albuminurik: memperlambat perburukan ginjal (CREDENCE)", "DM tipe 2 dengan penyakit kardiovaskular: menurunkan MACE dan rawat inap gagal jantung"],
		regs: [
			tx(A, "DM tipe 2", "Oral", "100 mg sekali sehari sebelum makan pertama; dapat dinaikkan ke 300 mg sekali sehari bila 100 mg ditoleransi, eGFR ≥ 60, dan masih perlu tambahan kendali glukosa."),
			tx(A, "Indikasi jantung-ginjal", "Oral", "100 mg sekali sehari. eGFR 30 sampai < 60: maksimal 100 mg sekali sehari."),
		],
		how: "Pagi, sebelum makan pertama. Jaga hidrasi dan kebersihan genital.",
		ci: ["DM tipe 1 / riwayat ketoasidosis", "Dialisis"],
		warn: ["Ketoasidosis euglikemik — tahan minimal 3 hari sebelum operasi atau tindakan dengan puasa lama, juga saat diet sangat rendah karbohidrat atau sakit berat", "Infeksi jamur genital, fasiitis nekrotikans perineum (sangat jarang)", "Deplesi volume & hipotensi (lansia, diuretik)", "Perhatian pada riwayat amputasi/ulkus kaki: periksa kaki rutin"],
		se: ["Infeksi jamur genital", "Poliuria, haus", "Hipotensi ortostatik"], preg: "Hindari.", lact: "Hindari.",
		renal: "Periksa fungsi ginjal sebelum mulai. eGFR ≥ 60: boleh sampai 300 mg. eGFR 30–59: maksimal 100 mg. eGFR < 30: tidak dianjurkan untuk kendali glukosa, tetapi dapat diteruskan untuk indikasi ginjal sesuai informasi produk setempat.",
		mech: "Menghambat SGLT2 tubulus proksimal → glukosuria & natriuresis.",
		monitor: "eGFR dan kalium 2–4 minggu setelah mulai, status volume, tanda infeksi genital, pemeriksaan kaki.",
		tips: ["Tabel 1 ADA/EASD 2026 mencantumkan manfaat MACE untuk kanagliflozin dan empagliflozin, manfaat gagal jantung untuk kanagliflozin, dapagliflozin, empagliflozin, dan ertugliflozin, serta manfaat perlambatan PGK untuk kanagliflozin, dapagliflozin, dan empagliflozin."],
		edu: ["Minum air cukup; hentikan sementara bila muntah/diare berat atau tidak bisa makan (aturan hari sakit).", "Segera ke IGD bila mual-muntah, napas cepat, dan nyeri perut meski gula darah tidak tinggi."],
	},
	// ============================================================ MRA NON-STEROID
	{
		id: "finerenon", name: "Finerenon", alias: ["kerendia", "finerenone", "MRA non-steroid"], cls: "Antagonis reseptor mineralokortikoid non-steroid", cat: "kardio", tags: ["mra", "ginjal", "antihtn"],
		preps: [tab(10), tab(20), tab(40)],
		ind: [
			"Penyakit ginjal kronik dengan DM tipe 2 dan albuminuria: memperlambat penurunan eGFR, gagal ginjal, kematian kardiovaskular, infark miokard, dan rawat inap gagal jantung",
			"Gagal jantung dengan fraksi ejeksi ≥ 40% (indikasi tambahan)",
		],
		regs: [
			tx(A, "PGK pada DM tipe 2 — dosis awal", "Oral", "eGFR ≥ 60: 20 mg sekali sehari. eGFR ≥ 25 sampai < 60: 10 mg sekali sehari. eGFR < 25: tidak dianjurkan memulai. Jangan mulai bila kalium > 5,0 mmol/L."),
			tx(A, "Titrasi setelah 4 minggu (target 20 mg/hari)", "Oral", "Kalium ≤ 4,8: naikkan 10 → 20 mg (atau pertahankan 20 mg). Kalium > 4,8–5,5: pertahankan dosis. Kalium > 5,5: hentikan sementara, mulai lagi 10 mg bila kalium ≤ 5,0."),
		],
		how: "Sekali sehari, dengan atau tanpa makanan; tablet dapat dihaluskan bila sulit menelan. Periksa kalium dan eGFR sebelum mulai, 4 minggu setelah mulai/naik dosis, lalu berkala.",
		ci: ["Pemakaian bersama penghambat CYP3A4 kuat (mis. ketokonazol, itrakonazol, klaritromisin, ritonavir)", "Hipersensitivitas", "Insufisiensi adrenal"],
		warn: ["Hiperkalemia — risiko naik pada eGFR rendah, kalium awal tinggi, kombinasi ACEI/ARB/suplemen kalium", "Hindari jus grapefruit (penghambat CYP3A4)", "Bukan pengganti ACEI/ARB: diberikan sebagai tambahan di atas RAS blocker dosis maksimal yang ditoleransi"],
		se: ["Hiperkalemia", "Hipotensi", "Hiponatremia", "Penurunan eGFR awal yang umumnya reversibel"],
		preg: "Hindari (data pada manusia tidak memadai).", lact: "Hindari.",
		renal: "Dasar pemilihan dosis; tidak dimulai bila eGFR < 25. Lanjutkan sampai terapi pengganti ginjal bila ditoleransi.",
		hepar: "Hindari pada gangguan hati berat (Child-Pugh C).",
		mech: "Menghambat reseptor mineralokortikoid secara selektif & non-steroid: menurunkan inflamasi dan fibrosis ginjal/jantung, efek antiandrogen jauh lebih kecil dari spironolakton.",
		monitor: "Kalium & eGFR sebelum mulai, 4 minggu setelah mulai/naik dosis, kemudian tiap 4 bulan; tekanan darah.",
		tips: [
			"ADA/EASD 2026: pada PGK dengan DM tipe 2 dan UACR > 3,0 mg/mmol (> 30 mg/g), tambahkan MRA non-steroid dengan bukti manfaat bila eGFR > 25.",
			"Manfaat jantung-ginjal finerenon tampak tidak tergantung pemakaian SGLT2i; kombinasi finerenon + empagliflozin menurunkan UACR lebih besar daripada obat tunggal (CONFIDENCE).",
		],
		edu: ["Obat ini melindungi ginjal, bukan menurunkan gula darah.", "Hindari suplemen kalium dan pengganti garam berkalium tanpa sepengetahuan dokter; periksa darah sesuai jadwal."],
	},
	// ============================================================ DPP-4 TAMBAHAN
	{
		id: "linagliptin", name: "Linagliptin", alias: ["trajenta", "linagliptin", "DPP-4"], cls: "Penghambat DPP-4", cat: "endo", tags: ["antidiab", "dpp4"],
		preps: [tab(5)],
		ind: ["DM tipe 2 — pilihan oral pada gangguan ginjal karena tanpa penyesuaian dosis", "DM tipe 2 pada lansia atau risiko hipoglikemia tinggi"],
		regs: [tx(A, "DM tipe 2", "Oral", "5 mg sekali sehari, dengan atau tanpa makanan; tanpa penyesuaian pada gangguan ginjal maupun hati.")],
		how: "Sekali sehari pada jam yang sama.", ci: ["DM tipe 1, ketoasidosis", "Hipersensitivitas"],
		warn: ["Pankreatitis akut (jarang) — hentikan bila dicurigai", "Nyeri sendi berat", "Pemfigoid bulosa (jarang, pascapemasaran)", "Hipoglikemia bila dikombinasi sulfonilurea/insulin: turunkan dosis obat tersebut"],
		se: ["Nasofaringitis", "Nyeri sendi", "Ruam"], preg: "Insulin lebih dipilih.", lact: "Hindari.",
		renal: "Tanpa penyesuaian dosis (ekskresi terutama lewat empedu).", hepar: "Tanpa penyesuaian rutin.",
		mech: "Menghambat DPP-4 → kadar GLP-1 & GIP endogen bertahan → sekresi insulin bergantung glukosa naik, glukagon turun.",
		monitor: "HbA1c tiap 3 bulan.",
		tips: ["ADA/EASD 2026: DPP-4i berefikasi sedang, netral terhadap berat badan dan luaran kardiovaskular; saksagliptin dikaitkan dengan peningkatan rawat inap gagal jantung.", "Jangan dikombinasi dengan GLP-1 RA/tirzepatid (mekanisme bertumpuk, tanpa manfaat tambahan)."],
		edu: ["Obat tidak menyebabkan hipoglikemia bila dipakai sendiri.", "Laporkan nyeri perut hebat atau lepuh di kulit."],
	},
	// ============================================================ INSULIN BASAL BARU
	{
		id: "degludec", name: "Insulin degludec (basal ultra-panjang)", alias: ["tresiba", "degludec"], cls: "Insulin analog basal kerja ultra-panjang", cat: "endo", tags: ["antidiab", "hypoglyc", "insulin"],
		preps: [{ label: "Pen 100 unit/mL (U-100)", form: "inj", mgMl: 100 }, { label: "Pen 200 unit/mL (U-200)", form: "inj", mgMl: 200 }],
		ind: ["DM tipe 2 yang belum terkontrol dengan obat non-insulin", "DM tipe 1 (komponen basal)", "Pilihan bila hipoglikemia nokturnal menjadi masalah dengan insulin basal lain"],
		regs: [
			tx(A, "DM tipe 2 — belum pernah insulin", "SC sekali sehari", "Mulai 10 unit sekali sehari; naikkan sesuai gula darah puasa dengan jarak 3–4 hari antar kenaikan."),
			tx(A, "Ganti dari insulin basal lain", "SC sekali sehari", "Dewasa DM tipe 2: mulai dengan jumlah unit yang sama dengan total insulin kerja panjang/menengah harian. Pada terapi basal-bolus atau anak: mulai 80% dosis untuk menurunkan risiko hipoglikemia."),
		],
		how: "Suntik SC sekali sehari, pada dewasa boleh jam berbeda asal jarak ≥ 8 jam; rotasi lokasi. Jangan dicampur atau diencerkan. Jangan konversi angka pada pen U-200 — jendela dosis sudah menunjukkan jumlah unit.",
		ci: ["Episode hipoglikemia", "Hipersensitivitas"],
		warn: ["Hipoglikemia — risiko naik bila dikombinasi sulfonilurea", "Masa kerja > 42 jam: efek penyesuaian dosis baru terlihat setelah 3–4 hari, jangan menaikkan terlalu cepat", "Hipokalemia", "Lipodistrofi bila lokasi tidak dirotasi"],
		se: ["Hipoglikemia", "Kenaikan berat badan", "Reaksi tempat suntik", "Edema saat awal"],
		preg: "Dapat dipakai bila diperlukan.", lact: LACT_OK,
		renal: "Tanpa batas eGFR, tetapi kebutuhan insulin turun saat fungsi ginjal menurun — titrasi sesuai respons.",
		mech: "Multiheksamer subkutan yang terurai perlahan: profil hampir datar, masa kerja > 42 jam.",
		monitor: "Gula darah puasa untuk titrasi, episode hipoglikemia (terutama malam), berat badan, HbA1c.",
		tips: [
			"ADA/EASD 2026: bila insulin diperlukan, mulai dengan insulin basal saja — biasanya setelah terapi berbasis GLP-1 — sambil mempertahankan obat pelindung jantung-ginjal seperti SGLT2i.",
			"Insulin mingguan (icodec, efsitora alfa) sudah dikembangkan; icodec disetujui di beberapa negara, efsitora alfa belum disetujui per Juni 2026 — periksa izin edar setempat.",
		],
		edu: ["Dosis dinaikkan perlahan; efek penuh baru terlihat setelah 3–4 hari.", "Simpan pen cadangan di kulkas, pen yang sedang dipakai di suhu ruang sesuai petunjuk kemasan.", "Tetap bawa gula/permen untuk mengatasi hipoglikemia."],
	},
];
