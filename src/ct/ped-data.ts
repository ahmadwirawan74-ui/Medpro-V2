/**
 * MedPro 8 — data kegawatan anak. Baris yang sudah dicocokkan dengan sumber daring diberi ref; sisanya ditandai "belum"
 * dan tampil apa adanya di antarmuka serta masuk daftar telaah medis. Tidak ada angka yang dikarang sebagai pengganti.
 */
export type RefSt = "isi" | "belum";
/** Persentil laju napas & laju jantung menurut usia (Fleming 2011). kol: [p1, p10, p25, p50, p75, p90, p99] */
export interface BarisVital { bln: number; t: string; rr: number[]; hr: number[]; rrSt: RefSt; hrSt: RefSt }
export const VITAL: BarisVital[] = [
	{ bln: 0, t: "0–3 bulan", rr: [25, 34, 40, 43, 52, 57, 66], hr: [107, 123, 133, 143, 154, 164, 181], rrSt: "isi", hrSt: "belum" },
	{ bln: 3, t: "3–6 bulan", rr: [24, 33, 38, 41, 49, 55, 64], hr: [104, 120, 129, 140, 150, 159, 175], rrSt: "isi", hrSt: "belum" },
	{ bln: 6, t: "6–9 bulan", rr: [23, 31, 36, 39, 47, 52, 61], hr: [98, 114, 123, 134, 143, 152, 168], rrSt: "isi", hrSt: "belum" },
	{ bln: 9, t: "9–12 bulan", rr: [22, 30, 35, 37, 45, 50, 58], hr: [93, 109, 118, 128, 137, 145, 161], rrSt: "isi", hrSt: "belum" },
	{ bln: 12, t: "12–18 bulan", rr: [21, 28, 32, 35, 42, 46, 53], hr: [88, 103, 112, 123, 132, 140, 156], rrSt: "isi", hrSt: "belum" },
	{ bln: 18, t: "18–24 bulan", rr: [19, 25, 29, 31, 36, 40, 46], hr: [82, 98, 106, 116, 126, 135, 149], rrSt: "isi", hrSt: "belum" },
	{ bln: 24, t: "2–3 tahun", rr: [18, 22, 25, 28, 31, 34, 38], hr: [76, 92, 100, 110, 119, 128, 142], rrSt: "isi", hrSt: "belum" },
	{ bln: 36, t: "3–4 tahun", rr: [17, 21, 23, 25, 27, 29, 33], hr: [70, 86, 94, 104, 113, 123, 136], rrSt: "isi", hrSt: "belum" },
	{ bln: 48, t: "4–6 tahun", rr: [17, 20, 21, 23, 25, 27, 29], hr: [65, 81, 89, 98, 108, 117, 131], rrSt: "isi", hrSt: "belum" },
	{ bln: 72, t: "6–8 tahun", rr: [16, 18, 20, 21, 23, 24, 27], hr: [59, 74, 82, 91, 101, 111, 123], rrSt: "isi", hrSt: "belum" },
	{ bln: 96, t: "8–12 tahun", rr: [14, 16, 18, 19, 21, 22, 25], hr: [52, 67, 75, 84, 93, 103, 115], rrSt: "belum", hrSt: "belum" },
	{ bln: 144, t: "12–15 tahun", rr: [12, 15, 16, 18, 19, 21, 23], hr: [47, 62, 69, 78, 87, 96, 108], rrSt: "belum", hrSt: "belum" },
	{ bln: 180, t: "15–18 tahun", rr: [11, 13, 15, 16, 18, 19, 22], hr: [43, 58, 65, 73, 83, 92, 104], rrSt: "belum", hrSt: "belum" },
];
export const vitalUsia = (bln: number) => [...VITAL].reverse().find((v) => bln >= v.bln) ?? VITAL[0];
/** Alat menurut berat/usia. n = catatan, st = status pemeriksaan sumber. */
export interface Alat { id: string; t: string; satuan: string; f: (bln: number, bb: number) => string | null; n: string; st: RefSt; ref?: string }
const r5 = (x: number) => Math.round(x * 2) / 2;
export const ALAT: Alat[] = [
	{ id: "ettc", t: "ETT ber-cuff", satuan: "mm (diameter dalam)", f: (b, bb) => (b < 1 ? (bb >= 3 ? "3,0" : null) : b < 12 ? "3,0" : b < 24 ? "3,5" : b <= 120 ? String(r5(b / 12 / 4 + 3.5)).replace(".", ",") : "6,0–7,0 (ukuran dewasa kecil)"), n: "Rumus usia hanya untuk 2–10 tahun; di luar itu memakai tabel atau ukuran dewasa. Sediakan satu ukuran di atas dan di bawahnya.", st: "isi", ref: "pals25" },
	{ id: "ettu", t: "ETT tanpa cuff", satuan: "mm (diameter dalam)", f: (b, bb) => (b < 1 ? (bb < 1 ? "2,5" : bb < 2 ? "3,0" : "3,5") : b < 12 ? "3,5" : b < 24 ? "4,0" : b <= 120 ? String(r5(b / 12 / 4 + 4)).replace(".", ",") : null), n: "Neonatus menurut berat badan.", st: "belum", ref: "nrp" },
	{ id: "ettd", t: "Kedalaman ETT di bibir", satuan: "cm", f: (b, bb) => (b < 1 ? String(Math.round((bb + 6) * 10) / 10).replace(".", ",") : b >= 24 && b <= 144 ? String(Math.round((b / 24 + 12) * 10) / 10).replace(".", ",") : null), n: "Neonatus: berat + 6. Anak 2–12 tahun: usia ÷ 2 + 12. Alternatif 3 × diameter ETT. Pastikan dengan auskultasi dan foto toraks.", st: "belum", ref: "palsbuku" },
	{ id: "lma", t: "LMA", satuan: "ukuran", f: (_b, bb) => (bb < 5 ? "1" : bb < 10 ? "1,5" : bb < 20 ? "2" : bb < 30 ? "2,5" : bb < 50 ? "3" : bb < 70 ? "4" : "5"), n: "Ukuran menurut berat badan; volume balon mengikuti petunjuk produk.", st: "belum", ref: "palsbuku" },
	{ id: "blade", t: "Bilah laringoskop", satuan: "ukuran", f: (b) => (b < 1 ? "0 lurus (prematur 00)" : b < 12 ? "1 lurus" : b < 24 ? "1 lurus/melengkung" : b < 60 ? "2" : b < 144 ? "2–3" : "3"), n: "Bayi umumnya memakai bilah lurus.", st: "belum", ref: "palsbuku" },
	{ id: "opa", t: "OPA (orofaring)", satuan: "ukuran", f: (b) => (b < 1 ? "000–00" : b < 12 ? "0" : b < 24 ? "1" : b < 60 ? "2" : b < 144 ? "3" : "4"), n: "Ukur dari sudut mulut ke sudut rahang bawah; ukuran tabel hanya titik awal.", st: "belum" },
	{ id: "npa", t: "NPA (nasofaring)", satuan: "Fr", f: (_b, bb) => (bb < 10 ? null : bb < 20 ? "20" : bb < 30 ? "24" : bb < 50 ? "26" : "28"), n: "Ukur dari lubang hidung ke tragus; hindari pada trauma wajah atau dasar tengkorak.", st: "belum" },
	{ id: "suction", t: "Kateter isap", satuan: "Fr", f: (b, bb) => (b < 1 ? "6–8" : bb < 10 ? "8" : bb < 20 ? "10" : bb < 40 ? "10–12" : "12–14"), n: "Patokan umum: 2 × diameter ETT.", st: "belum" },
	{ id: "ngt", t: "NGT", satuan: "Fr", f: (b, bb) => (b < 1 ? "5–8" : bb < 10 ? "8" : bb < 20 ? "10" : bb < 40 ? "12" : "14–16"), n: "Panjang diukur dari hidung ke telinga ke prosesus xifoideus.", st: "belum" },
	{ id: "kateter", t: "Kateter urine", satuan: "Fr", f: (b, bb) => (b < 1 ? "5–6" : bb < 10 ? "6–8" : bb < 20 ? "8" : bb < 40 ? "10" : "12"), n: "Ukuran mengikuti ketersediaan dan anatomi.", st: "belum" },
	{ id: "iv", t: "Kanula intravena", satuan: "G", f: (b) => (b < 1 ? "24" : b < 24 ? "24–22" : b < 72 ? "22–20" : "20–18"), n: "Pada henti jantung, akses intraoseus bila IV gagal dalam waktu singkat.", st: "belum" },
];
/** Obat kegawatan anak. mgkg = dosis per kg; maks dalam satuan yang sama. */
export interface ObatP { id: string; t: string; mgkg: number; u: string; maks?: number; kons: string; via: string; n: string; st: RefSt; ref?: string; ulang?: string }
export const OBATP: ObatP[] = [
	{ id: "epi", t: "Epinefrin (henti jantung)", mgkg: .01, u: "mg", maks: 1, kons: "0,1 mg/mL (1:10.000)", via: "IV atau intraoseus", n: "Diberikan segera pada irama yang tidak dapat dikejut, dan setelah kejutan pada irama yang dapat dikejut.", ulang: "tiap 3–5 menit", st: "isi", ref: "pals25" },
	{ id: "amio", t: "Amiodaron (VF/VT tanpa nadi)", mgkg: 5, u: "mg", maks: 300, kons: "50 mg/mL", via: "IV atau intraoseus, bolus", n: "Ulangan maksimal 150 mg, sampai tiga kali total.", ulang: "sampai 3 dosis", st: "isi", ref: "pals25" },
	{ id: "lido", t: "Lidokain (VF/VT tanpa nadi)", mgkg: 1, u: "mg", kons: "20 mg/mL (2%)", via: "IV atau intraoseus, bolus", n: "Alternatif amiodaron.", st: "isi", ref: "pals25" },
	{ id: "cairan", t: "Bolus kristaloid", mgkg: 10, u: "mL", kons: "NaCl 0,9% atau Ringer laktat", via: "IV atau intraoseus", n: "10–20 mL/kg; pada anak dengan penyakit jantung, gizi buruk, atau malaria berat, bolus diberikan lebih hati-hati dan lebih kecil.", st: "belum", ref: "aplsbuku" },
	{ id: "glukosa", t: "Dekstrosa (hipoglikemia)", mgkg: 5, u: "mL", kons: "D10 (0,5 g/kg = 5 mL/kg)", via: "IV atau intraoseus", n: "Periksa gula darah sebelum dan sesudah.", st: "belum", ref: "aplsbuku" },
];
export interface Energi { id: string; t: string; jkg: number; maks: number; n: string }
export const ENERGI: Energi[] = [
	{ id: "def1", t: "Defibrilasi, kejutan pertama", jkg: 2, maks: 200, n: "2 J/kg" }, { id: "def2", t: "Defibrilasi, kejutan kedua", jkg: 4, maks: 200, n: "4 J/kg" }, { id: "def3", t: "Defibrilasi, kejutan berikutnya", jkg: 4, maks: 200, n: "4 J/kg atau lebih, maksimal 10 J/kg atau dosis dewasa" },
	{ id: "kardio1", t: "Kardioversi tersinkronisasi, awal", jkg: .5, maks: 100, n: "0,5–1 J/kg" }, { id: "kardio2", t: "Kardioversi tersinkronisasi, berikutnya", jkg: 2, maks: 200, n: "2 J/kg" },
];
export const PEWS: { t: string; o: [string, number][] }[] = [
	{ t: "Perilaku", o: [["Bermain, sesuai usia", 0], ["Tidur", 1], ["Rewel", 2], ["Lesu, bingung, atau nyeri berkurang responsnya", 3]] },
	{ t: "Kardiovaskular", o: [["Merah muda, pengisian kapiler 1–2 detik", 0], ["Pucat, pengisian kapiler 3 detik", 1], ["Kelabu, pengisian kapiler 4 detik, nadi di atas normal 20", 2], ["Kelabu dan berbintik, pengisian kapiler 5 detik atau lebih, nadi di atas normal 30 atau bradikardia", 3]] },
	{ t: "Pernapasan", o: [["Normal, tanpa retraksi", 0], ["Laju di atas normal 10, memakai otot bantu, FiO₂ 30% atau 3 L/menit", 1], ["Laju di atas normal 20, retraksi, FiO₂ 40% atau 6 L/menit", 2], ["Laju di bawah normal dengan retraksi dan merintih, FiO₂ 50% atau 8 L/menit", 3]] },
];
export const PEWS_REF = { st: "belum" as RefSt, ref: "monaghan", n: "Skor peringatan dini anak memiliki banyak versi lokal. Versi ini mengikuti bentuk Brighton; sesuaikan dengan kebijakan rumah sakit." };
