/**
 * MedPro 8 — mesin pemilihan terapi DM tipe 2 menurut konsensus ADA/EASD 2026.
 * Sumber: Davies MJ, Aroda VR, Bajaj M, dkk. Management of Type 2 Diabetes, 2026. A Consensus Report by the ADA and
 * the EASD. Diabetes Care 2026;49(12):2166–2210. doi:10.2337/dci26-0141 — Gambar 4 (pemilihan obat), Gambar 5
 * (penggunaan dini), Tabel 1 (karakteristik obat), serta rekomendasi konsensus pada tiap bagian.
 *
 * Berkas ini murni logika (tanpa Obsidian) agar dapat diuji otomatis: lihat scripts/test-klinis.mjs.
 * Keluarannya adalah bahan pertimbangan, bukan perintah: keputusan akhir tetap pada klinisi.
 */

/** Profil pasien yang dipakai untuk memilih terapi. Semua opsional — saran hanya keluar dari data yang terisi. */
export interface ProfilDm {
	/** eGFR mL/menit/1,73 m² */
	egfr?: number;
	/** rasio albumin-kreatinin urin, mg/g */
	uacr?: number;
	hba1c?: number;
	imt?: number;
	/** keturunan Asia → ambang IMT bedah metabolik lebih rendah */
	asia?: boolean;
	ascvd?: boolean;
	/** ≥ 2 faktor risiko kardiovaskular tambahan pada usia ≥ 55 tahun */
	risikoTinggi?: boolean;
	gagalJantung?: "" | "hfref" | "hfpef";
	hati?: "" | "masld" | "mash" | "sirosis";
	osa?: boolean;
	fibrilasi?: boolean;
	frail?: boolean;
	/** DM awitan dini (< 40 tahun) */
	awitanDini?: boolean;
	/** perempuan usia subur */
	usiaSubur?: boolean;
	kalium?: number;
	usia?: number;
	/** id obat yang sedang dipakai (lihat med-data) */
	obat?: string[];
}

export type Tingkat = "fondasi" | "pertimbangkan" | "hati-hati" | "info";
export interface Saran {
	id: string;
	/** urutan tampil; makin kecil makin atas */
	urut: number;
	tingkat: Tingkat;
	judul: string;
	isi: string;
	/** contoh obat (id pada basis data obat) */
	obat?: string[];
	dasar: string;
}

export const SUMBER_DM26 = "ADA/EASD 2026 — Diabetes Care 2026;49:2166–2210 (doi:10.2337/dci26-0141)";

/** Efikasi penurunan glukosa menurut Gambar 4 konsensus. */
export const EFIKASI_GLUKOSA: [string, string][] = [
	["Sangat tinggi", "Tirzepatid, semaglutid (suntik & oral), dulaglutid dosis tinggi, insulin, terapi kombinasi"],
	["Tinggi", "GLP-1 RA lain, metformin, pioglitazon, SGLT2i, sulfonilurea"],
	["Sedang", "DPP-4i, penghambat α-glukosidase"],
];
/** Efikasi penurunan berat badan menurut Gambar 4 konsensus. */
export const EFIKASI_BERAT: [string, string][] = [
	["Sangat tinggi", "Tirzepatid, semaglutid dosis tinggi"],
	["Tinggi", "Dulaglutid, liraglutid"],
	["Sedang", "GLP-1 RA lain, SGLT2i"],
	["Netral", "Metformin, DPP-4i"],
];

const GLP1 = ["semaglutid", "semaglutid-oral", "dulaglutid", "liraglutid", "tirzepatid"];
const SGLT2 = ["empagliflozin", "dapagliflozin", "canagliflozin"];
const pakai = (p: ProfilDm, ids: string[]) => (p.obat ?? []).some((o) => ids.includes(o));

/** PGK bila eGFR < 60 atau UACR ≥ 30 mg/g (perlu konfirmasi ulang). */
export const adaPgk = (p: ProfilDm) => (p.egfr !== undefined && p.egfr < 60) || (p.uacr !== undefined && p.uacr >= 30);
/** Albuminuria bermakna: UACR > 30 mg/g (> 3,0 mg/mmol). */
export const adaAlbuminuria = (p: ProfilDm) => p.uacr !== undefined && p.uacr > 30;
/** Indikasi mempertimbangkan kombinasi dini SGLT2i + terapi berbasis GLP-1. */
export const perluKombinasi = (p: ProfilDm) => [!!p.ascvd, adaPgk(p), !!p.gagalJantung].filter(Boolean).length >= 2;

/** Target HbA1c yang disarankan; dilonggarkan pada kerapuhan atau usia lanjut dengan komorbiditas. */
export function targetHba1c(p: ProfilDm): { nilai: number; teks: string } {
	if (p.frail) return { nilai: 8, teks: "< 8% — longgarkan pada kerapuhan; hindari hipoglikemia lebih penting daripada angka" };
	if ((p.usia ?? 0) >= 75 && (adaPgk(p) || p.ascvd)) return { nilai: 8, teks: "< 8% — usia lanjut dengan komorbiditas" };
	return { nilai: 7, teks: "< 7% — target umum, disesuaikan dengan usia, kerapuhan, dan komorbiditas" };
}

/** Ambang IMT bedah metabolik (Gambar/rekomendasi konsensus): dipertimbangkan vs sebaiknya dipertimbangkan. */
export const ambangBedah = (asia?: boolean) => (asia ? { pertimbangkan: 27.5, dianjurkan: 32.5 } : { pertimbangkan: 30, dianjurkan: 35 });

/**
 * Daftar saran terapi berdasarkan profil. Urutan: fondasi → pertimbangkan → hati-hati → info.
 * Tidak ada saran yang keluar dari data yang belum diisi.
 */
export function saranDm(p: ProfilDm): Saran[] {
	const out: Saran[] = [];
	const add = (s: Saran) => out.push(s);
	const pgk = adaPgk(p), hf = p.gagalJantung;

	// ---------------------------------------------------------------- fondasi menurut komorbiditas
	if (p.ascvd) add({
		id: "ascvd", urut: 10, tingkat: "fondasi", judul: "ASCVD — terapi berbasis GLP-1 dan/atau SGLT2i dengan bukti manfaat",
		isi: "Pada penyakit kardiovaskular aterosklerotik, gunakan terapi berbasis GLP-1 dengan bukti manfaat untuk menurunkan MACE dan mortalitas total, atau SGLT2i dengan bukti manfaat untuk menurunkan MACE, gagal jantung, dan mortalitas sekaligus memperbaiki luaran ginjal. Manfaat ini tidak bergantung pada pemakaian metformin maupun kadar HbA1c.",
		obat: ["semaglutid", "dulaglutid", "liraglutid", "tirzepatid", "empagliflozin", "dapagliflozin"], dasar: SUMBER_DM26,
	});
	else if (p.risikoTinggi) add({
		id: "risiko", urut: 12, tingkat: "pertimbangkan", judul: "Banyak faktor risiko kardiovaskular tanpa ASCVD",
		isi: "Terapi berbasis GLP-1 dengan bukti manfaat dapat dipakai untuk menurunkan MACE dan memperbaiki luaran ginjal, atau SGLT2i dengan bukti manfaat untuk menurunkan MACE serta gagal jantung. Tingkat kepastian lebih rendah dibanding kelompok dengan ASCVD, dan manfaat absolutnya lebih kecil.",
		obat: ["semaglutid", "dulaglutid", "empagliflozin", "dapagliflozin"], dasar: SUMBER_DM26,
	});

	if (hf) add({
		id: "hf", urut: 14, tingkat: "fondasi", judul: hf === "hfref" ? "Gagal jantung EF turun — SGLT2i" : "Gagal jantung EF terjaga — SGLT2i",
		isi: "SGLT2i dengan bukti manfaat dipakai untuk memperbaiki luaran gagal jantung dan ginjal, pada EF turun maupun EF terjaga.",
		obat: ["empagliflozin", "dapagliflozin"], dasar: SUMBER_DM26,
	});
	if (hf === "hfpef" && (p.imt ?? 0) >= 30) add({
		id: "hfpef-obes", urut: 15, tingkat: "pertimbangkan", judul: "HFpEF dengan obesitas — semaglutid atau tirzepatid",
		isi: "Pada obesitas dengan gagal jantung EF terjaga, semaglutid atau tirzepatid memperbaiki gejala dan kapasitas fungsional gagal jantung.",
		obat: ["semaglutid", "tirzepatid"], dasar: SUMBER_DM26,
	});
	if (hf === "hfpef") add({
		id: "hfpef-mra", urut: 16, tingkat: "pertimbangkan", judul: "HFpEF/HFmrEF — MRA non-steroid",
		isi: "MRA non-steroid dengan bukti manfaat menurunkan perburukan gagal jantung dan mortalitas pada EF ≥ 40%.",
		obat: ["finerenon"], dasar: SUMBER_DM26,
	});

	if (pgk) {
		add({
			id: "pgk-sglt2", urut: 18, tingkat: "fondasi", judul: "PGK — SGLT2i sebagai fondasi proteksi ginjal",
			isi: "Mulai SGLT2i dengan bukti manfaat untuk memperbaiki luaran ginjal dan gagal jantung serta menurunkan MACE, tanpa memandang kadar albuminuria, dan teruskan sampai terapi pengganti ginjal diperlukan. Konfirmasi PGK dengan pemeriksaan ulang.",
			obat: ["empagliflozin", "dapagliflozin", "canagliflozin"], dasar: SUMBER_DM26,
		});
		add({
			id: "pgk-glp1", urut: 19, tingkat: "pertimbangkan", judul: "PGK — tambahkan terapi berbasis GLP-1 dengan bukti manfaat",
			isi: "Terapi berbasis GLP-1 dengan bukti manfaat memperbaiki luaran ginjal dan gagal jantung serta menurunkan MACE; semaglutid memiliki indikasi memperlambat perburukan PGK.",
			obat: ["semaglutid"], dasar: SUMBER_DM26,
		});
	}
	if (adaAlbuminuria(p) && (p.egfr === undefined || p.egfr > 25)) add({
		id: "mra", urut: 20, tingkat: p.kalium !== undefined && p.kalium > 5 ? "hati-hati" : "pertimbangkan",
		judul: "Albuminuria — tambahkan MRA non-steroid (finerenon)",
		isi: p.kalium !== undefined && p.kalium > 5
			? "Indikasi ada (UACR > 30 mg/g, eGFR > 25), tetapi kalium > 5,0 mmol/L: jangan memulai dulu. Perbaiki kalium lebih dahulu, lalu nilai ulang."
			: "Pada UACR > 30 mg/g dengan eGFR > 25, tambahkan MRA non-steroid dengan bukti manfaat di atas ACEI/ARB dosis maksimal yang ditoleransi untuk memperbaiki luaran ginjal dan gagal jantung. Periksa kalium dan eGFR sebelum mulai serta 4 minggu setelahnya.",
		obat: ["finerenon"], dasar: SUMBER_DM26,
	});
	if (perluKombinasi(p)) add({
		id: "kombinasi", urut: 22, tingkat: "pertimbangkan", judul: "Kombinasi dini SGLT2i + terapi berbasis GLP-1",
		isi: "Bila penyakit kardiovaskular, PGK, dan gagal jantung menyertai, kombinasi keduanya dapat dipertimbangkan tanpa memandang HbA1c karena manfaatnya saling menambah. Bukti tidak mendukung memulai keduanya serentak — mulai berurutan.",
		obat: ["empagliflozin", "semaglutid"], dasar: SUMBER_DM26,
	});

	// ---------------------------------------------------------------- hati & berat badan
	if (p.hati === "sirosis") add({
		id: "sirosis", urut: 24, tingkat: "hati-hati", judul: "Sirosis dekompensata — insulin",
		isi: "Pada sirosis dekompensata, insulin adalah pilihan utama karena data keamanan obat lain terbatas; terapi berbasis GLP-1 tampak aman pada sirosis kompensata tetapi belum terbukti efektif.",
		obat: ["glargin", "degludec"], dasar: SUMBER_DM26,
	});
	else if (p.hati === "mash" || p.hati === "masld") add({
		id: "mash", urut: 24, tingkat: "pertimbangkan", judul: p.hati === "mash" ? "MASH — terapi berbasis GLP-1 atau pioglitazon" : "MASLD — turunkan berat badan, utamakan obat dengan manfaat hati",
		isi: p.hati === "mash"
			? "Pada MASH yang terbukti biopsi, utamakan terapi berbasis GLP-1 dengan bukti manfaat (semaglutid memiliki bukti histologis pada fibrosis F2–F3); pioglitazon juga bermanfaat, dan kombinasinya dengan GLP-1/SGLT2i menekan kenaikan berat badan. SGLT2i diteruskan untuk manfaat glikemik, jantung, dan ginjal, bukan sebagai terapi utama hati."
			: "Penurunan berat badan adalah sasaran utama (≥ 5% memperbaiki steatosis, ≥ 7–10% dikaitkan dengan resolusi MASH). Gunakan terapi berbasis GLP-1 dengan bukti manfaat; pioglitazon atau tirzepatid dapat dipakai. Nilai risiko fibrosis (mis. FIB-4) dan rujuk bila F2–F3.",
		obat: ["semaglutid", "tirzepatid", "pioglitazon"], dasar: SUMBER_DM26,
	});
	if (p.osa && (p.imt ?? 0) >= 30) add({
		id: "osa", urut: 26, tingkat: "pertimbangkan", judul: "Apnea tidur obstruktif dengan obesitas",
		isi: "Tirzepatid atau terapi berbasis GLP-1 dipilih sebagai pelengkap CPAP; tirzepatid memberi perbaikan indeks apnea-hipopnea paling besar.",
		obat: ["tirzepatid", "semaglutid"], dasar: SUMBER_DM26,
	});
	if (p.fibrilasi) add({
		id: "af", urut: 27, tingkat: "info", judul: "Risiko tinggi aritmia atrium",
		isi: "Semaglutid atau SGLT2i dengan bukti manfaat dapat dipertimbangkan karena dikaitkan dengan penurunan kejadian fibrilasi atrium.",
		obat: ["semaglutid", "empagliflozin"], dasar: SUMBER_DM26,
	});
	if (p.imt !== undefined && p.imt >= 25) {
		const amb = ambangBedah(p.asia);
		add({
			id: "berat", urut: 28, tingkat: "pertimbangkan", judul: "Berat badan berlebih — pilih obat yang menurunkan berat badan",
			isi: `Pada IMT ${p.imt.toFixed(1)}, utamakan obat glukosa yang sekaligus menurunkan berat badan. Sasaran penurunan ≥ 5% memberi manfaat metabolik; ≥ 10–15% membuka peluang remisi, terutama bila dikerjakan dini. Efikasi penurunan berat badan tertinggi: tirzepatid dan semaglutid dosis tinggi.`,
			obat: ["tirzepatid", "semaglutid", "dulaglutid", "liraglutid"], dasar: SUMBER_DM26,
		});
		if (p.imt >= amb.pertimbangkan) add({
			id: "bedah", urut: 29, tingkat: p.imt >= amb.dianjurkan ? "pertimbangkan" : "info",
			judul: p.imt >= amb.dianjurkan ? "Bedah metabolik sebaiknya dipertimbangkan" : "Bedah metabolik dapat dipertimbangkan",
			isi: `Ambang untuk pasien ${p.asia ? "keturunan Asia" : "umum"}: dapat dipertimbangkan pada IMT ≥ ${amb.pertimbangkan} dan sebaiknya dipertimbangkan pada IMT ≥ ${amb.dianjurkan}. Perlu evaluasi psikologis, pusat dengan tim berpengalaman, dan pendampingan jangka panjang.`,
			dasar: SUMBER_DM26,
		});
	}

	// ---------------------------------------------------------------- dasar untuk semua
	if (!p.ascvd && !pgk && !hf && !p.risikoTinggi) add({
		id: "dini", urut: 30, tingkat: "pertimbangkan", judul: "Tanpa komorbiditas penekan — tetap pertimbangkan SGLT2i dan/atau GLP-1 sejak dini",
		isi: "Sebagian besar pasien DM tipe 2 tetap diuntungkan oleh pemberian dini SGLT2i dan/atau terapi berbasis GLP-1, berpotensi sejak diagnosis, untuk menurunkan glukosa tanpa hipoglikemia, mengelola berat badan, dan melindungi organ. Pada risiko rendah (hiperglikemia ringan, kelebihan berat sedikit, tanpa kerusakan organ) atau harapan hidup terbatas, pendekatan bertahap masih wajar.",
		obat: ["empagliflozin", "dapagliflozin", "semaglutid"], dasar: SUMBER_DM26,
	});
	add({
		id: "metformin", urut: 32, tingkat: "info", judul: "Posisi metformin",
		isi: (p.egfr !== undefined && p.egfr < 30)
			? "eGFR < 30: metformin tidak boleh dipakai."
			: (p.egfr !== undefined && p.egfr < 45)
				? "eGFR < 45: pertimbangkan menurunkan dosis metformin dan jangan memulai baru pada eGFR 30–45."
				: "Metformin tetap bernilai (efikasi tinggi, murah, hipoglikemia minimal) dan dapat diteruskan, tetapi bukan lagi syarat sebelum memakai SGLT2i atau terapi berbasis GLP-1. Pantau vitamin B12 pada pemakaian lama.",
		obat: ["metformin"], dasar: SUMBER_DM26,
	});
	add({
		id: "gayahidup", urut: 34, tingkat: "fondasi", judul: "Gaya hidup & edukasi mandiri — bukan pelengkap",
		isi: "Terapi nutrisi medis perorangan, perilaku 24 jam '5 S' (kurangi duduk, tambah langkah, aktivitas sedang–berat ≥ 150 menit/minggu, latihan kekuatan 2–3×/minggu, tidur 7–8 jam teratur), berhenti merokok, dukungan psikologis, dan DSMES diberikan sejak diagnosis dan ditinjau berkala.",
		dasar: SUMBER_DM26,
	});

	// ---------------------------------------------------------------- kewaspadaan
	if (p.frail) add({
		id: "frail", urut: 40, tingkat: "hati-hati", judul: "Kerapuhan — deintensifikasi lebih dulu",
		isi: "Hentikan atau kurangi obat yang menimbulkan hipoglikemia dan kenaikan berat badan (terutama sulfonilurea), pertahankan obat yang tidak menyebabkan hipoglikemia, dan longgarkan target. Nilai juga risiko kehilangan massa otot bila memakai obat yang menurunkan berat badan kuat.",
		dasar: SUMBER_DM26,
	});
	if (pakai(p, ["glibenklamid", "glimepirid", "gliklazid"]) && (pakai(p, GLP1) || pakai(p, ["glargin", "degludec", "insulin"]))) add({
		id: "su-hipo", urut: 41, tingkat: "hati-hati", judul: "Sulfonilurea bersama GLP-1/insulin",
		isi: "Turunkan dosis sulfonilurea saat memulai atau menaikkan terapi berbasis GLP-1 atau insulin untuk mencegah hipoglikemia.",
		dasar: SUMBER_DM26,
	});
	if (pakai(p, ["sitagliptin", "linagliptin"]) && pakai(p, GLP1)) add({
		id: "dpp4-glp1", urut: 42, tingkat: "hati-hati", judul: "DPP-4i bersama terapi berbasis GLP-1",
		isi: "Mekanismenya bertumpuk tanpa manfaat tambahan — hentikan DPP-4i saat memulai GLP-1 RA atau tirzepatid.",
		dasar: SUMBER_DM26,
	});
	if (pakai(p, SGLT2)) add({
		id: "sick-day", urut: 43, tingkat: "hati-hati", judul: "Aturan hari sakit untuk SGLT2i",
		isi: "Ajarkan tanda ketoasidosis (termasuk euglikemik) dan penghentian sementara saat puasa lama, diet sangat rendah karbohidrat, sakit akut, atau 3–4 hari sebelum operasi terjadwal.",
		dasar: SUMBER_DM26,
	});
	if (p.usiaSubur && (pakai(p, GLP1) || pakai(p, SGLT2))) add({
		id: "kontrasepsi", urut: 44, tingkat: "hati-hati", judul: "Perempuan usia subur",
		isi: "Beri konseling kontrasepsi efektif sebelum memakai obat yang belum disetujui untuk kehamilan, dan rencanakan penghentian bila hendak hamil.",
		dasar: SUMBER_DM26,
	});
	if (p.awitanDini) add({
		id: "awitan", urut: 45, tingkat: "pertimbangkan", judul: "DM awitan dini",
		isi: "Perburukan glikemik lebih cepat dan komplikasi muncul lebih awal: dahulukan penurunan berat badan serta pemberian dini SGLT2i dan/atau terapi berbasis GLP-1, sendiri maupun kombinasi.",
		dasar: SUMBER_DM26,
	});
	if ((p.hba1c ?? 0) > 7.5 && (p.obat?.length ?? 0) >= 3) add({
		id: "sekunder", urut: 46, tingkat: "info", judul: "Hiperglikemia resistan terapi",
		isi: "HbA1c tetap di atas 7,5% meski beberapa obat: pertimbangkan skrining penyebab sekunder, antara lain hiperkortisolisme, serta tinjau ulang diagnosis subtipe diabetes dan kepatuhan.",
		dasar: SUMBER_DM26,
	});
	if (pakai(p, ["glargin", "degludec", "insulin"])) add({
		id: "insulin", urut: 47, tingkat: "info", judul: "Pasien sudah memakai insulin",
		isi: "Menambahkan terapi berbasis GLP-1 dan/atau SGLT2i dibenarkan untuk menekan dosis insulin dan berat badan sekaligus memperoleh proteksi organ; turunkan dosis insulin dan perketat pemantauan, terutama bila HbA1c sudah mendekati target.",
		dasar: SUMBER_DM26,
	});

	const rank: Record<Tingkat, number> = { fondasi: 0, pertimbangkan: 1, "hati-hati": 2, info: 3 };
	return out.sort((a, b) => rank[a.tingkat] - rank[b.tingkat] || a.urut - b.urut);
}
