/**
 * MedPro 3.12 — Data resusitasi bergambar & interaktif.
 *
 * Neonatus: Alur Resusitasi Neonatus IDAI 2022 (UKK Neonatologi IDAI) + pembaruan AHA/AAP 2025 (Part 5: Neonatal
 * Resuscitation) & NRP 9th ed. Anak: AHA/AAP 2025 Pediatric Advanced Life Support (Part 8) & Pediatric BLS (Part 6),
 * yang juga diacu IDAI. Dewasa: AHA 2025 Adult Advanced Life Support (Part 9) & Adult BLS (Part 7).
 * Diagram digambar ulang oleh MedPro (bukan salinan grafis asli) — isi klinis mengikuti pedoman di atas.
 */

// ------------------------------------------------------------------ diagram
export type DKind = "start" | "box" | "ask" | "ok" | "red" | "blue" | "note" | "warn" | "teal" | "shock";
export interface DNode { id: string; x: number; y: number; w: number; h: number; k: DKind; t: string; s?: string }
export interface DEdge { a: string; b: string; l?: string; from?: "t" | "b" | "l" | "r"; to?: "t" | "b" | "l" | "r"; via?: [number, number][]; lx?: number; ly?: number }
export interface DTable { x: number; y: number; w: number; title: string; rows: [string, string][]; head?: [string, string] }
export interface DText { x: number; y: number; w: number; h: number; title: string; lines: string[]; k?: DKind }
export interface Diagram { id: string; title: string; sub: string; W: number; H: number; nodes: DNode[]; edges: DEdge[]; tables?: DTable[]; texts?: DText[]; band?: { x: number; y0: number; y1: number; text: string }; bracket?: { x: number; y0: number; y1: number; text: string }; src: string }

// ================================================================== NEONATUS (IDAI 2022)
export const DG_NEO: Diagram = {
	id: "neo", title: "Alur Resusitasi Neonatus", sub: "Mengikuti alur IDAI 2022 · pembaruan AHA/AAP 2025", W: 1180, H: 1490,
	src: "Digambar ulang MedPro dari Alur Resusitasi Neonatus IDAI 2022 (UKK Neonatologi) dengan pembaruan AHA/AAP 2025. Bukan pengganti pelatihan resusitasi neonatus.",
	band: { x: 8, y0: 100, y1: 1460, text: "PERTAHANKAN SUHU PADA SETIAP LANGKAH" },
	bracket: { x: 522, y0: 100, y1: 637, text: "± 60 detik (golden minute)" },
	nodes: [
		{ id: "n0", x: 40, y: 18, w: 1100, h: 60, k: "blue", t: "Konseling antenatal · pembagian tugas tim · persiapan alat", s: "Penolong 1 (kepala): jalan napas & VTP · penolong 2 (kiri): kompresi & SpO₂ · penolong 3 (kanan): akses & obat · cek alat VTP, isap, O₂, laringoskop, lampu pemanas" },
		{ id: "n1", x: 140, y: 100, w: 320, h: 54, k: "start", t: "Bayi lahir", s: "Nyalakan pencatat waktu / APGAR" },
		{ id: "n2", x: 100, y: 178, w: 400, h: 96, k: "ask", t: "Prematur? Napas ireguler / menangis lemah? Tonus otot lemah?" },
		{ id: "r1", x: 560, y: 178, w: 400, h: 96, k: "ok", t: "Rawat bersama ibu", s: "IMD (boleh pada 34–36 minggu), jaga kehangatan & jalan napas · pantau napas, aktivitas, warna kulit, SpO₂" },
		{ id: "n3", x: 100, y: 300, w: 400, h: 100, k: "box", t: "Langkah awal (≤ 30 detik)", s: "Hangatkan* · posisikan kepala sedikit ekstensi · bersihkan jalan napas bila perlu · keringkan & stimulasi · posisikan kembali" },
		{ id: "r3", x: 560, y: 300, w: 400, h: 96, k: "ask", t: "Sianosis tanpa distres napas atau target SpO₂ tidak tercapai?" },
		{ id: "r4", x: 990, y: 300, w: 170, h: 96, k: "teal", t: "O₂ aliran bebas", s: "CPAP bila prematur. Tak membaik → pikirkan PJB sianotik" },
		{ id: "n4", x: 100, y: 425, w: 400, h: 90, k: "ask", t: "Nilai usaha napas & LDJ", s: "Pasang SpO₂ preduktal (tangan kanan)" },
		{ id: "r2", x: 560, y: 425, w: 400, h: 90, k: "ask", t: "Retraksi, merintih, atau takipnea?" },
		{ id: "n5", x: 100, y: 545, w: 400, h: 92, k: "red", t: "VTP** 40–60 x/menit", s: "PIP 20–30, PEEP 5 cmH₂O · O₂ 21–30% · monitor SpO₂, pertimbangkan EKG" },
		{ id: "r5", x: 560, y: 545, w: 400, h: 92, k: "blue", t: "CPAP**", s: "PEEP 5–7 cmH₂O · FiO₂ sesuai target SpO₂ (mulai 21–30%) · monitor SpO₂" },
		{ id: "n6", x: 150, y: 665, w: 300, h: 70, k: "ask", t: "LDJ?" },
		{ id: "r6", x: 560, y: 665, w: 400, h: 96, k: "ask", t: "Masih distres / SpO₂ tak tercapai dengan PEEP 8 & FiO₂ > 40%?" },
		{ id: "n7", x: 100, y: 765, w: 400, h: 100, k: "warn", t: "Pastikan VTP efektif", s: "Dada mengembang? Bila tidak → koreksi SRIBTA. Setelah dada mengembang, VTP 30 detik lalu nilai LDJ" },
		{ id: "r7", x: 560, y: 790, w: 400, h: 96, k: "red", t: "Gagal CPAP → VTP / intubasi", s: "Prematur dengan distres napas: pertimbangkan surfaktan" },
		{ id: "n8", x: 150, y: 890, w: 300, h: 70, k: "ask", t: "LDJ?" },
		{ id: "r8", x: 560, y: 915, w: 400, h: 64, k: "ok", t: "Perawatan pasca-resusitasi", s: "Suhu, gula darah, SpO₂, pantau ketat di NICU/peristi" },
		{ id: "n9", x: 100, y: 990, w: 400, h: 112, k: "red", t: "VTP + kompresi dada 3:1 · 60 detik", s: "Intubasi / LMA · O₂ 100% · pasang akses vena umbilikal / IO · pasang OGT · monitor EKG" },
		{ id: "n10", x: 150, y: 1128, w: 300, h: 70, k: "ask", t: "LDJ?" },
		{ id: "n11", x: 100, y: 1225, w: 400, h: 120, k: "red", t: "VTP + kompresi + adrenalin", s: "IV/IO 0,01–0,03 mg/kg (0,1–0,3 mL/kg larutan 0,1 mg/mL) tiap 3–5 menit · ETT 0,05–0,1 mg/kg sambil menunggu akses · NaCl 0,9% 10 mL/kg bila hipovolemia" },
		{ id: "n12", x: 100, y: 1372, w: 400, h: 92, k: "note", t: "LDJ tetap < 60?", s: "Cek ulang ventilasi & kompresi · pneumotoraks (auskultasi, transiluminasi) · hipovolemia · obstruksi jalan napas" },
	],
	edges: [
		{ a: "n0", b: "n1" },
		{ a: "n1", b: "n2" },
		{ a: "n2", b: "r1", from: "r", to: "l", l: "Tidak" },
		{ a: "n2", b: "n3", l: "Ya" },
		{ a: "n3", b: "n4" },
		{ a: "n4", b: "r2", from: "r", to: "l", l: "Napas & LDJ ≥ 100", lx: 468, ly: 458 },
		{ a: "n4", b: "n5", l: "Apnea / megap-megap atau LDJ < 100" },
		{ a: "r2", b: "r3", from: "t", to: "b", l: "Tidak" },
		{ a: "r3", b: "r1", from: "t", to: "b", l: "Tidak" },
		{ a: "r3", b: "r4", from: "r", to: "l", l: "Ya" },
		{ a: "r2", b: "r5", l: "Ya" },
		{ a: "n5", b: "n6" },
		{ a: "n6", b: "n4", from: "l", to: "l", via: [[70, 700], [70, 470]], l: "≥ 100: nilai ulang", lx: 74, ly: 600 },
		{ a: "n6", b: "n7", l: "< 100" },
		{ a: "r5", b: "r6" },
		{ a: "r6", b: "r1", from: "r", to: "r", via: [[976, 713], [976, 226]], l: "Tidak", lx: 940, ly: 470 },
		{ a: "r6", b: "r7", l: "Ya" },
		{ a: "r7", b: "r8" },
		{ a: "n7", b: "n8" },
		{ a: "n8", b: "n5", from: "l", to: "l", via: [[54, 925], [54, 591]], l: "≥ 60: lanjut VTP", lx: 58, ly: 860 },
		{ a: "n8", b: "n9", l: "< 60" },
		{ a: "n9", b: "n10" },
		{ a: "n10", b: "n8", from: "l", to: "l", via: [[38, 1163], [38, 925], [150, 925]], l: "≥ 60: hentikan kompresi", lx: 42, ly: 1110 },
		{ a: "n10", b: "n11", l: "< 60" },
		{ a: "n11", b: "n12" },
	],
	tables: [{ x: 560, y: 1010, w: 400, title: "Target SpO₂ preduktal", head: ["Usia", "SpO₂"], rows: [["1 menit", "60–65%"], ["2 menit", "65–70%"], ["3 menit", "70–75%"], ["4 menit", "75–80%"], ["5 menit", "80–85%"], ["10 menit", "85–95%"], ["≥ 15 menit", "90–95%"]] }],
	texts: [{ x: 560, y: 1262, w: 600, h: 218, title: "Catatan", k: "note", lines: [
		"* UG < 32 minggu atau BL < 1.500 g: langsung bungkus plastik tanpa dikeringkan (kecuali wajah), pakai topi, suhu ruang 23–25 °C.",
		"** FiO₂ awal: ≥ 35 minggu 21%; < 35 minggu 21–30% (IDAI 2022). AHA 2025: < 32 minggu dapat mulai 30–100%. Kompresi → naikkan O₂ 100%.",
		"LDJ dihitung dengan stetoskop 6 detik × 10 (jangan meraba tali pusat). EKG lebih akurat bila LDJ rendah.",
		"Tunda penjepitan tali pusat ≥ 60 detik bila bayi tidak butuh resusitasi segera (AHA 2025).",
		"SRIBTA: Sungkup melekat · Reposisi kepala · Isap mulut-hidung · Buka mulut · Tekanan dinaikkan · Alternatif jalan napas (intubasi/LMA).",
	] }],
};

// ================================================================== HENTI JANTUNG (anak & dewasa)
interface ArrestCfg { id: string; title: string; sub: string; shock1: string; shock2: string; shock3: string; epi: string; anti: string; cpr: string[]; src: string }
function arrest(c: ArrestCfg): Diagram {
	return {
		id: c.id, title: c.title, sub: c.sub, W: 1000, H: 1225, src: c.src,
		nodes: [
			{ id: "a0", x: 300, y: 18, w: 400, h: 70, k: "start", t: "Mulai RJP berkualitas", s: "Beri O₂ · pasang monitor/defibrilator · panggil bantuan/tim" },
			{ id: "a1", x: 330, y: 115, w: 340, h: 70, k: "ask", t: "Irama dapat dikejut?" },
			{ id: "a2", x: 40, y: 215, w: 400, h: 56, k: "red", t: "VF / VT tanpa nadi" },
			{ id: "b1", x: 560, y: 215, w: 400, h: 56, k: "box", t: "Asistol / PEA" },
			{ id: "a3", x: 40, y: 296, w: 400, h: 60, k: "shock", t: `⚡ Kejut — ${c.shock1}` },
			{ id: "b2", x: 560, y: 296, w: 400, h: 86, k: "red", t: "Epinefrin SESEGERA mungkin", s: c.epi },
			{ id: "a4", x: 40, y: 381, w: 400, h: 76, k: "blue", t: "RJP 2 menit", s: "Akses IV (IO bila IV gagal)" },
			{ id: "b3", x: 560, y: 407, w: 400, h: 86, k: "blue", t: "RJP 2 menit", s: "Akses IV/IO · epinefrin tiap 3–5 menit · pertimbangkan jalan napas lanjut, kapnografi" },
			{ id: "a5", x: 70, y: 482, w: 340, h: 64, k: "ask", t: "Dapat dikejut?" },
			{ id: "a6", x: 40, y: 571, w: 400, h: 60, k: "shock", t: `⚡ Kejut — ${c.shock2}` },
			{ id: "b4", x: 590, y: 518, w: 340, h: 64, k: "ask", t: "Dapat dikejut?" },
			{ id: "a7", x: 40, y: 656, w: 400, h: 86, k: "blue", t: "RJP 2 menit", s: "Epinefrin tiap 3–5 menit (setelah kejut ke-2) · pertimbangkan jalan napas lanjut, kapnografi" },
			{ id: "b5", x: 560, y: 607, w: 400, h: 76, k: "blue", t: "RJP 2 menit", s: "Tangani penyebab reversibel (H & T)" },
			{ id: "a8", x: 70, y: 767, w: 340, h: 64, k: "ask", t: "Dapat dikejut?" },
			{ id: "b6", x: 590, y: 708, w: 340, h: 64, k: "ask", t: "Dapat dikejut?" },
			{ id: "a9", x: 40, y: 856, w: 400, h: 60, k: "shock", t: `⚡ Kejut — ${c.shock3}` },
			{ id: "a10", x: 40, y: 941, w: 400, h: 96, k: "blue", t: "RJP 2 menit", s: `${c.anti} · tangani penyebab reversibel` },
			{ id: "b7", x: 560, y: 800, w: 400, h: 100, k: "ok", t: "Tanda ROSC?", s: "Nadi & TD teraba, ETCO₂ naik mendadak (≥ 40 mmHg), gelombang tekanan arteri → perawatan pasca-henti jantung" },
		],
		edges: [
			{ a: "a0", b: "a1" },
			{ a: "a1", b: "a2", from: "l", to: "t", l: "Ya" },
			{ a: "a1", b: "b1", from: "r", to: "t", l: "Tidak" },
			{ a: "a2", b: "a3" }, { a: "a3", b: "a4" }, { a: "a4", b: "a5" },
			{ a: "a5", b: "a6", l: "Ya" },
			{ a: "a5", b: "b5", from: "r", to: "l", via: [[500, 514], [500, 645]], l: "Tidak", lx: 452, ly: 508 },
			{ a: "a6", b: "a7" }, { a: "a7", b: "a8" },
			{ a: "a8", b: "a9", l: "Ya" },
			{ a: "a8", b: "b5", from: "r", to: "l", via: [[520, 799], [520, 660]], l: "Tidak", lx: 452, ly: 793 },
			{ a: "a9", b: "a10" },
			{ a: "a10", b: "a5", from: "l", to: "l", via: [[22, 989], [22, 514]], l: "ulang", lx: 26, ly: 760 },
			{ a: "b1", b: "b2" }, { a: "b2", b: "b3" }, { a: "b3", b: "b4" },
			{ a: "b4", b: "b5", l: "Tidak" },
			{ a: "b4", b: "a6", from: "l", to: "r", via: [[540, 550], [540, 601]], l: "Ya", lx: 548, ly: 545 },
			{ a: "b5", b: "b6" },
			{ a: "b6", b: "b3", from: "r", to: "r", via: [[978, 740], [978, 450]], l: "Tidak", lx: 940, ly: 600 },
			{ a: "b6", b: "a9", from: "l", to: "r", via: [[540, 740], [540, 886]], l: "Ya", lx: 548, ly: 760 },
		],
		texts: [
			{ x: 560, y: 925, w: 400, h: 290, title: "RJP berkualitas", k: "note", lines: c.cpr },
			{ x: 40, y: 1062, w: 400, h: 153, title: "Penyebab reversibel (H & T)", k: "warn", lines: ["Hipovolemia · Hipoksia · Hidrogen ion (asidosis)", "Hipo-/hiperkalemia · Hipotermia · Hipoglikemia", "Tension pneumotoraks · Tamponade jantung", "Toksin (keracunan/overdosis)", "Trombosis paru · Trombosis koroner"] },
		],
	};
}
export const DG_PEDS = arrest({
	id: "anak", title: "Henti Jantung Anak (PALS)", sub: "AHA/AAP 2025 · diacu IDAI", src: "Digambar ulang MedPro dari algoritma henti jantung anak AHA/AAP 2025 (PALS). Bukan pengganti pelatihan PALS.",
	shock1: "2 J/kg", shock2: "4 J/kg", shock3: "≥ 4 J/kg (maks 10 J/kg atau dosis dewasa)",
	epi: "0,01 mg/kg IV/IO (0,1 mL/kg larutan 0,1 mg/mL), maks 1 mg · ETT 0,1 mg/kg · ulangi tiap 3–5 menit",
	anti: "Amiodaron 5 mg/kg bolus (ulang hingga 3×) atau lidokain 1 mg/kg",
	cpr: ["Tekan ≥ ⅓ diameter AP dada (± 4 cm bayi, ± 5 cm anak), 100–120 x/menit, rekoil penuh", "Bayi: tumit 1 tangan atau 2 ibu jari melingkar (teknik 2 jari tidak dianjurkan lagi, 2025)", "Jeda < 10 detik · ganti kompresor tiap 2 menit", "Tanpa jalan napas lanjut: 15:2 (2 penolong), 30:2 (1 penolong)", "Jalan napas lanjut: 1 napas tiap 2–3 detik (20–30 x/menit) + kompresi kontinu", "Kapnografi/tekanan arteri untuk menilai kualitas RJP"],
});
export const DG_ADULT = arrest({
	id: "dewasa", title: "Henti Jantung Dewasa (ACLS)", sub: "AHA 2025 Adult Advanced Life Support", src: "Digambar ulang MedPro dari algoritma henti jantung dewasa AHA 2025. Bukan pengganti pelatihan ACLS.",
	shock1: "bifasik 120–200 J (sesuai pabrik) / monofasik 360 J", shock2: "dosis sama atau lebih tinggi", shock3: "dosis sama atau lebih tinggi",
	epi: "1 mg IV/IO, ulangi tiap 3–5 menit (IV lebih dulu, IO bila IV gagal)",
	anti: "Amiodaron 300 mg bolus (dosis ke-2 150 mg) atau lidokain 1–1,5 mg/kg (lalu 0,5–0,75 mg/kg)",
	cpr: ["Tekan 5–6 cm, 100–120 x/menit, rekoil penuh, jeda < 10 detik", "Ganti kompresor tiap 2 menit (lebih cepat bila lelah)", "Tanpa jalan napas lanjut: 30:2", "Jalan napas lanjut: 1 napas tiap 6 detik (10 x/menit) + kompresi kontinu", "ETCO₂ < 10 mmHg → perbaiki kualitas RJP", "2025: kejut ganda berurutan (DSED) & perubahan vektor belum terbukti — tidak dianjurkan rutin; RJP mekanik tidak rutin"],
});

// ================================================================== RUNNER (mode interaktif)
export interface RNode {
	id: string; t: string; d: string[];
	/** Hitung mundur (detik) sebelum penilaian ulang. */
	timer?: number;
	/** Pilihan / cabang: [label, id tujuan, nada]. */
	ask?: [string, string, "ok" | "bad" | "mid"][];
	next?: string;
	/** Tindakan yang dapat dicentang & dicatat. */
	acts?: string[];
	/** Metronom kompresi aktif pada langkah ini. */
	cpr?: boolean;
	/** Tampilkan kartu dosis. */
	dose?: "epiNeo" | "volNeo" | "epiPeds" | "antiPeds" | "shockPeds" | "epiAdult" | "antiAdult";
	end?: boolean;
}
export const RUN_NEO: Record<string, RNode> = {
	n1: { id: "n1", t: "Bayi lahir", d: ["Nyalakan pencatat waktu.", "Tunda penjepitan tali pusat ≥ 60 detik bila bayi bugar."], next: "n2" },
	n2: { id: "n2", t: "Penilaian awal", d: ["Prematur?", "Napas ireguler / menangis lemah?", "Tonus otot lemah?"], ask: [["Ya (salah satu)", "n3", "bad"], ["Tidak — bugar", "r1", "ok"]] },
	r1: { id: "r1", t: "Rawat bersama ibu", d: ["Kontak kulit-ke-kulit & IMD (boleh pada 34–36 minggu).", "Jaga kehangatan & jalan napas.", "Pantau napas, aktivitas, warna kulit, SpO₂."], end: true },
	n3: { id: "n3", t: "Langkah awal", d: ["Hangatkan (UG < 32 minggu / < 1.500 g: plastik + topi).", "Posisikan kepala sedikit ekstensi.", "Bersihkan jalan napas bila perlu.", "Keringkan & stimulasi, posisikan kembali."], timer: 30, acts: ["Dihangatkan", "Posisi kepala", "Isap jalan napas", "Dikeringkan & distimulasi"], next: "n4" },
	n4: { id: "n4", t: "Nilai usaha napas & LDJ", d: ["Pasang SpO₂ preduktal (tangan kanan).", "Hitung LDJ dengan stetoskop 6 detik × 10."], ask: [["Apnea / megap-megap atau LDJ < 100", "n5", "bad"], ["Napas spontan & LDJ ≥ 100", "r2", "ok"]] },
	r2: { id: "r2", t: "Ada distres napas?", d: ["Retraksi, merintih, atau takipnea?"], ask: [["Ya", "r5", "bad"], ["Tidak", "r3", "ok"]] },
	r3: { id: "r3", t: "Sianosis / SpO₂ di bawah target?", d: ["Bandingkan SpO₂ dengan target menit ini (lihat kanan atas)."], ask: [["Ya", "r4", "mid"], ["Tidak", "r1", "ok"]] },
	r4: { id: "r4", t: "Oksigen aliran bebas", d: ["Titrasi O₂ sesuai target SpO₂.", "Prematur: pertimbangkan CPAP.", "Tidak membaik → pikirkan penyakit jantung bawaan sianotik."], ask: [["Membaik", "r1", "ok"], ["Mulai distres napas", "r5", "bad"]] },
	r5: { id: "r5", t: "CPAP", d: ["PEEP 5–7 cmH₂O.", "FiO₂ sesuai target SpO₂ (mulai 21–30%).", "Bayi retraksi: naikkan PEEP bertahap."], timer: 60, acts: ["CPAP terpasang", "SpO₂ terpantau"], ask: [["Membaik", "r8", "ok"], ["Masih distres / FiO₂ > 40% dengan PEEP 8", "r7", "bad"]] },
	r7: { id: "r7", t: "Gagal CPAP → VTP / intubasi", d: ["Siapkan intubasi.", "Prematur dengan distres napas: pertimbangkan surfaktan (beraktan 4 mL/kg dibagi 2–4 aliquot, hangatkan dulu), lalu VTP 3–10 menit."], acts: ["Intubasi", "Surfaktan diberikan"], next: "r8" },
	r8: { id: "r8", t: "Perawatan pasca-resusitasi", d: ["Jaga normotermia (36,5–37,5 °C), cek gula darah.", "Pantau SpO₂, napas, LDJ; rawat di NICU/peristi.", "Dokumentasikan & komunikasikan dengan keluarga."], end: true },
	n5: { id: "n5", t: "Ventilasi tekanan positif (VTP)", d: ["40–60 x/menit (\"napas – dua – tiga\").", "PIP 20–30 cmH₂O (aterm ± 30, prematur ± 25), PEEP 5, aliran 5–10 L/menit.", "O₂ awal 21% (≥ 35 mgg) / 21–30% (< 35 mgg).", "Lihat dada mengembang; pasang monitor SpO₂ (± EKG)."], timer: 30, acts: ["VTP dimulai", "Dada mengembang", "SpO₂ terpasang", "EKG terpasang"], ask: [["Dada tidak mengembang", "n7", "bad"], ["Nilai LDJ", "n6", "mid"]] },
	n6: { id: "n6", t: "Nilai LDJ setelah 30 detik VTP", d: ["LDJ naik adalah tanda VTP berhasil."], ask: [["≥ 100", "n4", "ok"], ["60–99", "n7", "mid"], ["< 60", "n7", "bad"]] },
	n7: { id: "n7", t: "Pastikan VTP efektif (SRIBTA)", d: ["S: sungkup melekat · R: reposisi kepala", "I: isap mulut-hidung · B: buka mulut", "T: tekanan naik bertahap (maks 40 cmH₂O aterm)", "A: alternatif jalan napas — intubasi/LMA (mekonium menyumbat: isap dengan aspirator mekonium)"], timer: 30, acts: ["Sungkup", "Reposisi", "Isap", "Buka mulut", "Tekanan dinaikkan", "Intubasi / LMA"], ask: [["Dada mengembang → nilai LDJ", "n8", "mid"]] },
	n8: { id: "n8", t: "Nilai LDJ (VTP efektif 30 detik)", d: ["Setelah intubasi: VTP 30 detik baru evaluasi."], ask: [["≥ 100", "n4", "ok"], ["60–99 → lanjut VTP", "n5", "mid"], ["< 60", "n9", "bad"]] },
	n9: { id: "n9", t: "VTP + kompresi dada 3:1", d: ["Kompresi ⅓ diameter AP, sepertiga bawah sternum di atas prosesus xifoideus, 2 ibu jari melingkar.", "90 kompresi + 30 napas/menit (\"satu–dua–tiga–pompa\").", "Intubasi/LMA bila belum · O₂ 100%.", "Pasang akses vena umbilikal / IO, OGT, monitor EKG."], timer: 60, cpr: true, acts: ["Intubasi / LMA", "O₂ 100%", "Akses vena umbilikal / IO", "OGT", "Monitor EKG"], next: "n10" },
	n10: { id: "n10", t: "Nilai LDJ setelah 60 detik", d: ["Hentikan kompresi bila LDJ ≥ 60."], ask: [["≥ 60 → hentikan kompresi, lanjut VTP", "n8", "ok"], ["< 60", "n11", "bad"]] },
	n11: { id: "n11", t: "VTP + kompresi + adrenalin", d: ["Adrenalin IV/IO tiap 3–5 menit; via ETT sambil menunggu akses.", "Bilas NaCl 0,9% 0,5–1 mL (neonatus) / 3 mL setelah IV.", "Hipovolemia (perdarahan, syok): NaCl 0,9% 10 mL/kg dalam 5–10 menit."], timer: 60, cpr: true, dose: "epiNeo", acts: ["Adrenalin IV/IO", "Adrenalin ETT", "NaCl 0,9% 10 mL/kg"], ask: [["LDJ ≥ 60", "n8", "ok"], ["LDJ tetap < 60", "n12", "bad"]] },
	n12: { id: "n12", t: "LDJ tetap < 60", d: ["Cek ulang: dada mengembang? kompresi benar? O₂ 100%?", "Pneumotoraks: auskultasi asimetris, transiluminasi → dekompresi.", "Hipovolemia: ulangi cairan; perdarahan → transfusi O negatif.", "Pertimbangkan obstruksi jalan napas, kelainan kongenital.", "Diskusikan dengan tim & keluarga bila tidak ada respons ≥ 20 menit."], cpr: true, dose: "volNeo", ask: [["Kembali ke siklus adrenalin", "n11", "mid"], ["LDJ ≥ 60", "n8", "ok"]] },
};
const arrestRun = (kind: "peds" | "adult"): Record<string, RNode> => {
	const P = kind === "peds";
	return {
		a0: { id: "a0", t: "Mulai RJP berkualitas", d: P ? ["Tekan ⅓ diameter AP dada, 100–120 x/menit.", "Bayi: tumit 1 tangan atau 2 ibu jari melingkar.", "15:2 (2 penolong) · beri O₂ · pasang monitor/defibrilator."] : ["Tekan 5–6 cm, 100–120 x/menit, rekoil penuh.", "30:2 · beri O₂ · pasang monitor/defibrilator."], cpr: true, acts: ["RJP dimulai", "O₂", "Monitor/defibrilator"], next: "a1" },
		a1: { id: "a1", t: "Cek irama", d: ["Jeda kompresi < 10 detik."], ask: [["VF / VT tanpa nadi", "a3", "bad"], ["Asistol / PEA", "b2", "mid"]] },
		a3: { id: "a3", t: "⚡ Kejut pertama", d: [P ? "2 J/kg (lihat dosis per BB)." : "Bifasik 120–200 J (sesuai pabrik) / monofasik 360 J.", "Segera lanjutkan RJP setelah kejut tanpa cek nadi."], dose: P ? "shockPeds" : undefined, acts: ["Kejut diberikan"], next: "a4" },
		a4: { id: "a4", t: "RJP 2 menit", d: ["Pasang akses IV (IO bila IV gagal).", "Ganti kompresor saat cek irama."], timer: 120, cpr: true, acts: ["Akses IV", "Akses IO"], next: "a5" },
		a5: { id: "a5", t: "Cek irama", d: ["Masih dapat dikejut?"], ask: [["Ya", "a6", "bad"], ["Tidak (asistol/PEA)", "b5", "mid"], ["Tanda ROSC", "rosc", "ok"]] },
		a6: { id: "a6", t: "⚡ Kejut kedua", d: [P ? "4 J/kg." : "Dosis sama atau lebih tinggi."], dose: P ? "shockPeds" : undefined, acts: ["Kejut diberikan"], next: "a7" },
		a7: { id: "a7", t: "RJP 2 menit + epinefrin", d: ["Epinefrin tiap 3–5 menit (mulai setelah kejut ke-2 gagal).", "Pertimbangkan jalan napas lanjut & kapnografi."], timer: 120, cpr: true, dose: P ? "epiPeds" : "epiAdult", acts: ["Epinefrin", "Jalan napas lanjut", "Kapnografi"], next: "a8" },
		a8: { id: "a8", t: "Cek irama", d: ["Masih dapat dikejut?"], ask: [["Ya", "a9", "bad"], ["Tidak (asistol/PEA)", "b5", "mid"], ["Tanda ROSC", "rosc", "ok"]] },
		a9: { id: "a9", t: "⚡ Kejut berikutnya", d: [P ? "≥ 4 J/kg (maks 10 J/kg atau dosis dewasa)." : "Dosis sama atau lebih tinggi.", P ? "" : "2025: DSED/perubahan vektor tidak dianjurkan rutin."].filter(Boolean), dose: P ? "shockPeds" : undefined, acts: ["Kejut diberikan"], next: "a10" },
		a10: { id: "a10", t: "RJP 2 menit + antiaritmia", d: [P ? "Amiodaron 5 mg/kg (ulang hingga 3×) atau lidokain 1 mg/kg." : "Amiodaron 300 mg (ke-2: 150 mg) atau lidokain 1–1,5 mg/kg (lalu 0,5–0,75 mg/kg).", "Tangani penyebab reversibel (H & T).", "Epinefrin tetap tiap 3–5 menit."], timer: 120, cpr: true, dose: P ? "antiPeds" : "antiAdult", acts: ["Amiodaron", "Lidokain", "Epinefrin"], next: "a8" },
		b2: { id: "b2", t: "Epinefrin SESEGERA mungkin", d: [P ? "0,01 mg/kg IV/IO (maks 1 mg); ETT 0,1 mg/kg." : "1 mg IV/IO (IV lebih dulu)."], dose: P ? "epiPeds" : "epiAdult", acts: ["Epinefrin"], next: "b3" },
		b3: { id: "b3", t: "RJP 2 menit", d: ["Akses IV/IO · epinefrin tiap 3–5 menit.", "Pertimbangkan jalan napas lanjut & kapnografi."], timer: 120, cpr: true, acts: ["Akses IV/IO", "Epinefrin", "Jalan napas lanjut"], next: "b4" },
		b4: { id: "b4", t: "Cek irama", d: ["Dapat dikejut?"], ask: [["Ya", "a6", "bad"], ["Tidak", "b5", "mid"], ["Tanda ROSC", "rosc", "ok"]] },
		b5: { id: "b5", t: "RJP 2 menit + cari penyebab", d: ["Hipovolemia · Hipoksia · H⁺ · Hipo/hiperkalemia · Hipotermia · Hipoglikemia", "Tension pneumotoraks · Tamponade · Toksin · Trombosis paru/koroner", "Epinefrin tiap 3–5 menit."], timer: 120, cpr: true, acts: ["Epinefrin", "Cairan", "Dekompresi jarum", "Glukosa", "Koreksi K⁺"], next: "b4" },
		rosc: { id: "rosc", t: "ROSC — perawatan pasca-henti jantung", d: P ? ["SpO₂ 94–99%, ventilasi normokapnia.", "Cegah hipotensi (TD sistolik/MAP > P10 usia), EKG 12 sadapan.", "Kontrol suhu (hindari demam), cek glukosa & elektrolit.", "Rujuk/rawat PICU."] : ["SpO₂ 92–98%, PaCO₂ 35–45 mmHg.", "MAP ≥ 65 mmHg / TD sistolik ≥ 90 mmHg; EKG 12 sadapan (STEMI → kateterisasi).", "Kontrol suhu terarah, hindari demam ≥ 36 jam; cek glukosa.", "Cari & tangani penyebab, rawat ICU."], end: true },
	};
};
export const RUN_PEDS = arrestRun("peds");
export const RUN_ADULT = arrestRun("adult");

// ------------------------------------------------------------------ dosis & alat
const r1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString("id-ID");
const r2 = (x: number) => (Math.round(x * 100) / 100).toLocaleString("id-ID");
export function neoDoses(w: number): [string, string][] {
	return [
		["Adrenalin IV/IO", `${r2(0.01 * w)}–${r2(0.03 * w)} mg = ${r2(0.1 * w)}–${r2(0.3 * w)} mL (larutan 0,1 mg/mL; anjuran 0,2 mL/kg = ${r2(0.2 * w)} mL) + bilas NaCl`],
		["Adrenalin ETT", `${r2(0.05 * w)}–${r2(0.1 * w)} mg = ${r2(0.5 * w)}–${r2(1 * w)} mL (0,1 mg/mL) — tanpa bilas, lanjut VTP`],
		["Cara buat 0,1 mg/mL", "Adrenalin 1 mg/mL 1 ampul + 9 mL NaCl 0,9% = 10 mL (1:10.000)"],
		["NaCl 0,9% (hipovolemia)", `${r1(10 * w)} mL dalam 5–10 menit (10 mL/kg), boleh diulang`],
		["Dekstrosa 10% (hipoglikemia)", `${r1(2 * w)} mL IV pelan (2 mL/kg)`],
		["Pipa ETT", w < 1 ? "2,5 mm" : w <= 2 ? "3,0 mm" : "3,5 mm (aterm besar 3,5–4,0)"],
		["Kedalaman ETT (ujung-bibir)", `± ${r1(6 + w)} cm (6 + BB kg)`],
		["Kateter vena umbilikal", "3,5–5 Fr; darurat: masuk 2–4 cm hingga darah mengalir lancar"],
		["LMA", "Ukuran 1 (≥ 2 kg / ≥ 34 minggu)"],
		["Surfaktan (prematur)", `Beraktan 4 mL/kg = ${r1(4 * w)} mL (atau poraktan 1,25–2,5 mL/kg), dibagi 2–4 aliquot`],
	];
}
export function pedsDoses(w: number): [string, string][] {
	const cap = (x: number, m: number) => Math.min(x, m);
	const ett = (age: number) => r1(age / 4 + 3.5);
	void ett;
	return [
		["Epinefrin IV/IO", `${r2(cap(0.01 * w, 1))} mg = ${r1(cap(0.1 * w, 10))} mL (0,1 mg/mL), tiap 3–5 menit`],
		["Epinefrin ETT", `${r2(cap(0.1 * w, 2.5))} mg = ${r2(cap(0.1 * w, 2.5))} mL (1 mg/mL)`],
		["Kejut 1 / 2 / berikutnya", `${Math.round(2 * w)} J / ${Math.round(4 * w)} J / ${Math.round(cap(4 * w, 200))}–${Math.round(cap(10 * w, 200))} J`],
		["Kardioversi tersinkron", `${r1(0.5 * w)}–${Math.round(w)} J, lalu ${Math.round(2 * w)} J`],
		["Amiodaron", `${Math.round(cap(5 * w, 300))} mg IV/IO bolus (5 mg/kg, maks 300 mg), ulang hingga total 15 mg/kg`],
		["Lidokain", `${r1(cap(1 * w, 100))} mg IV/IO (1 mg/kg)`],
		["Adenosin (SVT)", `${r2(cap(0.1 * w, 6))} mg lalu ${r2(cap(0.2 * w, 12))} mg, bolus cepat + bilas`],
		["Atropin (bradikardia vagal)", `${r2(Math.max(0.1, cap(0.02 * w, 0.5)))} mg (0,02 mg/kg, maks 0,5 mg)`],
		["Bolus cairan", `${Math.round(10 * w)}–${Math.round(20 * w)} mL kristaloid, nilai ulang tiap bolus`],
		["Dekstrosa 10%", `${Math.round(5 * w)} mL (0,5 g/kg)`],
		["Kalsium glukonat 10%", `${r1(cap(0.6 * w, 30))} mL (60 mg/kg; hiperkalemia/hipokalsemia)`],
	];
}
export const ADULT_DOSES: [string, string][] = [
	["Epinefrin", "1 mg IV/IO tiap 3–5 menit (nonshockable: segera; shockable: setelah kejut ke-2)"],
	["Amiodaron", "300 mg bolus, dosis ke-2 150 mg"],
	["Lidokain", "1–1,5 mg/kg, lalu 0,5–0,75 mg/kg (maks 3 mg/kg)"],
	["Defibrilasi", "Bifasik 120–200 J (sesuai pabrik; bila tak tahu pakai maksimal) · monofasik 360 J"],
	["Magnesium sulfat", "1–2 g IV (torsades de pointes)"],
	["Kalsium klorida 10%", "10 mL (hiperkalemia, overdosis CCB)"],
	["Natrium bikarbonat", "1 mEq/kg (hiperkalemia, overdosis TCA)"],
	["Dekstrosa 40%", "50–100 mL (hipoglikemia)"],
	["Pasca-ROSC norepinefrin", "0,05–0,5 mcg/kg/menit, target MAP ≥ 65 mmHg"],
];
/** Target SpO₂ preduktal per menit sejak lahir. */
export function spo2Target(sec: number): string {
	const m = sec / 60;
	if (m < 1) return "—";
	if (m < 2) return "60–65%"; if (m < 3) return "65–70%"; if (m < 4) return "70–75%"; if (m < 5) return "75–80%"; if (m < 10) return "80–85%"; if (m < 15) return "85–95%";
	return "90–95%";
}
