/**
 * MedPro 3.9 — Materi pendalaman untuk penyakit muskuloskeletal & layanan primer baru (LBP, nyeri leher, CTS, bahu beku,
 * fasiitis plantaris, konstipasi, dismenore, prediabetes). Ditulis ulang dengan bahasa sendiri (CMDT 2026, NICE NG59, Rome IV,
 * ACOG, ADA 2025, PERKENI 2021).
 */
import type { DzPlus } from "./dz-plus";

export const PLUS_Q: Record<string, DzPlus> = {
	lbp: {
		rf: ["Gangguan BAK/BAB atau baal sadel (kauda ekuina)", "Kelemahan tungkai progresif", "Demam, imunosupresi, napza suntik (infeksi)", "Riwayat kanker, BB turun, nyeri malam (keganasan)", "Trauma/osteoporosis/steroid lama (fraktur)", "Usia < 20 atau > 50 th onset baru"],
		ktrl: ["Evaluasi 2–4 minggu: nyeri, fungsi (bisa kerja?), red flags baru", "Bila > 6 minggu tidak membaik → fisioterapi terstruktur, pertimbangkan rontgen", "STarT Back tinggi → rehabilitasi + pendekatan psikologis"],
		cegah: ["Olahraga penguatan core & aerobik rutin", "Teknik angkat beban yang benar", "Jaga BB ideal, ergonomi duduk & istirahat tiap 30–45 menit"],
		prog: "Mayoritas membaik dalam 4–6 minggu; kekambuhan dalam 1 tahun pada sekitar separuh pasien.",
		hy: ["Tirah baring tidak dianjurkan — tetap aktif", "Pencitraan tidak rutin tanpa red flags", "SLR positif → iritasi radiks L5/S1", "L4: refleks patela & ekstensi lutut; L5: dorsofleksi ibu jari; S1: refleks Achilles & jinjit"],
		mn: "Red flags LBP — TUNA FISH: Trauma, Unexplained weight loss, Neurologic deficit, Age > 50, Fever, IV drug use, Steroid use, History of cancer.",
	},
	"nyeri-leher": {
		rf: ["Tanda mielopati (kikuk, gangguan jalan, hiperrefleksia)", "Trauma dengan nyeri garis tengah", "Demam + kaku kuduk (meningitis)", "Nyeri dada/keringat dingin (angina)"],
		cegah: ["Layar setinggi mata, ponsel diangkat sejajar wajah", "Peregangan leher-bahu tiap jam"],
		hy: ["Tes Spurling positif → radikulopati servikal", "Canadian C-spine rule untuk keputusan rontgen pasca trauma"],
	},
	cts: {
		rf: ["Atrofi tenar", "Kelemahan abduksi ibu jari"],
		hy: ["Distribusi saraf medianus: jari 1–3 & setengah radial jari 4", "Phalen & Tinel", "Kehamilan, DM, hipotiroid, AR sebagai faktor risiko"],
		mn: "Penyebab CTS — MEDIAN TRAPS: Myxedema, Edema premenstrual, Diabetes, Idiopatik, Akromegali, Neoplasma, Trauma, Rheumatoid, Amyloid, Pregnancy, Sarcoid.",
	},
	"frozen-shoulder": {
		hy: ["ROM aktif DAN pasif terbatas (beda dengan rotator cuff)", "Rotasi eksterna paling terbatas", "DM sering terkait, bisa bilateral"],
		prog: "Sembuh bertahap dalam 1–3 tahun; sebagian kecil menyisakan keterbatasan ringan.",
	},
	"fasiitis-plantaris": {
		hy: ["Nyeri langkah pertama di pagi hari khas", "Taji kalkaneus (heel spur) bukan penyebab nyeri"],
		cegah: ["Sepatu dengan bantalan & penyangga lengkung", "Peregangan betis sebelum olahraga"],
	},
	konstipasi: {
		rf: ["Usia > 50 th onset baru", "BAB berdarah/melena, anemia", "BB turun", "Riwayat keluarga kanker kolorektal", "Perubahan pola BAB mendadak"],
		hy: ["Rome IV: ≥ 2 kriteria pada > 25% defekasi selama ≥ 3 bulan", "Skala feses Bristol tipe 1–2 = konstipasi", "Obat penyebab: opioid, antikolinergik, besi, kalsium, verapamil"],
	},
	"dismenore-primer": {
		rf: ["Onset setelah usia 25 tahun", "Nyeri makin berat tiap siklus", "Dispareunia, haid banyak/tidak teratur", "Nyeri di luar haid"],
		hy: ["Prostaglandin F2α → kontraksi & iskemia uterus", "OAINS dimulai saat awal haid/sebelumnya paling efektif"],
	},
	prediabetes: {
		lab: [["GDP 100–125 mg/dL", "TTGO 2 jam 140–199 mg/dL", "HbA1c 5,7–6,4%"], ["Normal: GDP < 100, TTGO < 140, HbA1c < 5,7%"]],
		cegah: ["Turun BB 5–7%", "Aktivitas fisik ≥ 150 menit/minggu", "Kurangi gula & karbohidrat olahan"],
		ktrl: ["Cek GDP/HbA1c tiap tahun", "Evaluasi BB, TD, lipid tiap 3–6 bulan"],
		prog: "Perubahan gaya hidup intensif menurunkan risiko DM tipe 2 hingga 58% (Diabetes Prevention Program).",
		hy: ["Metformin dipertimbangkan bila IMT ≥ 35, usia < 60 th, atau riwayat DM gestasional"],
	},
};
