/**
 * MedPro 3.3 — Jadwal Imunisasi Anak 0–18 tahun, rekomendasi IDAI 2027 (terbit 30 Nov 2026), dibuat interaktif:
 *  • Tabel berwarna seperti versi resmi (primer · kejar · booster · daerah endemis · risiko tinggi); ketuk sel untuk penjelasan
 *  • Sorot usia → daftar vaksin yang dianjurkan pada usia itu; saring "program pemerintah" vs IDAI lengkap
 *  • Status per anak dari tanggal lahir: sudah, jatuh tempo, perlu dikejar, terlewat, jadwal berikutnya
 *  • Salin / WhatsApp orang tua / pengingat / PDF kartu imunisasi
 * Catatan per vaksin ditulis ulang dengan bahasa sendiri dari dokumen IDAI 2027; untuk teks resmi buka PDF IDAI.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { addTask } from "./f-common";
import { ikutAnak, tawarAnak } from "./f9/anak";
import { waNum } from "./f-obat2";
import { badge, btn, card, copy, empty, note, pageHead, pdfBuild, pdfSave, seg, select, store, tabs, text, tgl, toggle, uid, isoDay, fmtN } from "./kit";

export const IDAI27_URL = "https://www.idai.or.id/artikel/klinik/imunisasi/jadwal-imunisasi-anak-idai-2027";
type Kind = "p" | "c" | "b" | "e" | "r";
export const KIND: Record<Kind, { l: string; d: string }> = {
	p: { l: "Primer", d: "Usia yang dianjurkan untuk dosis primer" },
	c: { l: "Kejar (catch-up)", d: "Masih boleh diberikan bila dosis sebelumnya terlewat" },
	b: { l: "Booster", d: "Dosis penguat" },
	e: { l: "Daerah endemis", d: "Dianjurkan untuk anak yang tinggal/bepergian ke daerah endemis" },
	r: { l: "Risiko tinggi", d: "Untuk anak dengan risiko tinggi" },
};
/** Kolom usia (bulan) persis seperti tabel IDAI. */
export const COLS: { m: number; l: string }[] = [0, 1, 2, 3, 4, 5, 6, 9, 12, 15, 18, 24].map((m) => ({ m, l: m === 0 ? "Lahir" : String(m) })).concat(Array.from({ length: 16 }, (_, i) => ({ m: (i + 3) * 12, l: String(i + 3) })));
type Span = [from: number, to: number, kind: Kind, label?: string];
export interface Dose { id: string; lbl: string; at: number; until?: number; max?: number; gap?: number; prog?: boolean; only?: "rv5" | "under9"; annual?: boolean }
export interface Vax { id: string; name: string; route: string; prog: string | null; spans: Span[]; doses: Dose[]; notes: string[]; cond?: "je" }
export const VAX27: Vax[] = [
	{ id: "hb", name: "Hepatitis B", route: "IM", prog: "Program: HB-0 saat lahir, lanjut kombinasi 2–3–4 bulan & booster 18 bulan", spans: [[0, 0, "p", "0"], [1, 1, "c"], [2, 2, "p", "1"], [3, 3, "p", "2"], [4, 4, "p", "3"], [5, 9, "c"], [10, 10, "p", "4"], [11, 27, "c"]],
		doses: [{ id: "0", lbl: "HB-0", at: 0, until: 0.25, prog: true }, { id: "1", lbl: "HB-1", at: 2, prog: true }, { id: "2", lbl: "HB-2", at: 3, prog: true }, { id: "3", lbl: "HB-3", at: 4, prog: true }, { id: "4", lbl: "HB-4 (18 bl)", at: 18, until: 18.99, prog: true }],
		notes: ["Dosis lahir: vaksin HB monovalen IM sesegera mungkin (< 24 jam), setelah vitamin K1 diberikan minimal 30 menit sebelumnya.", "Bayi yang sudah > 7 hari tetap diberi, walau efektivitasnya lebih rendah.", "Berat lahir < 2.000 g: tunda sampai usia 1 bulan atau saat pulang — kecuali ibu HBsAg positif dan bayi bugar (berikan segera).", "Ibu HBsAg positif: vaksin HB + HBIg di paha berbeda dalam 24 jam, berapa pun berat bayi. HBIg masih bisa sampai hari ke-7 (efikasi menurun setelah 48 jam). Periksa anti-HBs & HBsAg usia 9–12 bulan atau 1–2 bulan setelah dosis terakhir; bila keduanya negatif, ulangi HB monovalen 0–1–6 bulan.", "Dosis berikutnya lewat vaksin kombinasi (penta/heksavalen) usia 2, 3, 4 bulan dan booster 18 bulan."] },
	{ id: "polio", name: "Polio", route: "oral / IM", prog: "Program: bOPV lahir, 2, 3, 4 bulan + IPV 4 & 9 bulan", spans: [[0, 1, "p", "0"], [2, 2, "p", "1"], [3, 3, "p", "2"], [4, 4, "p", "3"], [5, 9, "c"], [10, 10, "p", "4"], [11, 27, "c"]],
		doses: [{ id: "0", lbl: "bOPV-0", at: 0, until: 1.99, prog: true }, { id: "1", lbl: "bOPV-1", at: 2, prog: true }, { id: "2", lbl: "bOPV-2", at: 3, prog: true }, { id: "3", lbl: "bOPV-3", at: 4, prog: true }, { id: "ipv1", lbl: "IPV-1", at: 4, prog: true, gap: 0 }, { id: "ipv2", lbl: "IPV-2", at: 9, prog: true }, { id: "4", lbl: "Polio-4 (18 bl)", at: 18, until: 18.99, prog: true }],
		notes: ["bOPV (tetes) diberikan saat bayi akan pulang dari tempat lahir.", "Jadwal lengkap: bOPV saat lahir, bOPV 3× usia 2, 3, 4 bulan, ditambah minimal 2 dosis IPV — sesuai Kemenkes usia 4 dan 9 bulan.", "Bila memakai heksavalen (DTP-HB-Hib-IPV): bOPV lahir tetap wajib, dan bOPV ditambahkan bersamaan dengan 3 dosis heksavalen."] },
	{ id: "bcg", name: "BCG", route: "intrakutan", prog: "Program: sebelum usia 1 bulan", spans: [[0, 0, "p", "1"], [1, 8, "c"]],
		doses: [{ id: "1", lbl: "BCG", at: 0, until: 0.99, max: 12, prog: true }],
		notes: ["Segera setelah lahir atau sebelum usia 1 bulan.", "Usia ≥ 3 bulan: berikan bila uji tuberkulin negatif. Bila uji tidak tersedia, BCG tetap diberikan — tetapi reaksi lokal cepat pada minggu pertama harus dievaluasi untuk TB.", "Bayi dari ibu TB aktif: tunda BCG sampai terbukti tidak terinfeksi, dan berikan terapi pencegahan TB.", "Bayi prematur dapat diberi BCG mulai usia gestasi 32–36 minggu bila kondisinya stabil."] },
	{ id: "dtp", name: "DTP", route: "IM", prog: "Program: heksavalen 2–3–4 bulan, booster 18 bulan; BIAS DT kelas 1, Td kelas 2 & 5", spans: [[2, 2, "p", "1"], [3, 3, "p", "2"], [4, 4, "p", "3"], [5, 9, "c"], [10, 10, "p", "4"], [11, 13, "c"], [14, 16, "b", "5"], [17, 18, "c"], [19, 27, "b", "Td / Tdap"]],
		doses: [{ id: "1", lbl: "DTP-1", at: 2, prog: true }, { id: "2", lbl: "DTP-2", at: 3, prog: true }, { id: "3", lbl: "DTP-3", at: 4, prog: true }, { id: "4", lbl: "DTP-4 (18 bl)", at: 18, until: 18.99, prog: true }, { id: "5", lbl: "DTP-5 (5–7 th)", at: 60, until: 95, prog: true }, { id: "6", lbl: "Td/Tdap (10–18 th)", at: 120, until: 216, prog: true }],
		notes: ["DTPw atau DTPa IM, bisa mulai usia 6 minggu.", "DTPa (heksavalen) dapat diberikan usia 2, 3, 4 bulan atau 2, 4, 6 bulan. Kemenkes mulai memakai heksavalen wP menggantikan pentavalen.", "Booster: 18 bulan, 5–7 tahun, dan 10–18 tahun. Mulai usia 7 tahun memakai Td/Tdap.", "BIAS: kelas 1 SD DT, kelas 2 Td, kelas 5 Td."] },
	{ id: "hib", name: "Hib", route: "IM", prog: "Program: bersama heksavalen 2–3–4 bulan, booster 18 bulan", spans: [[2, 2, "p", "1"], [3, 3, "p", "2"], [4, 4, "p", "3"], [5, 9, "c"], [10, 10, "p", "4"], [11, 14, "c"]],
		doses: [{ id: "1", lbl: "Hib-1", at: 2, max: 60, prog: true }, { id: "2", lbl: "Hib-2", at: 3, max: 60, prog: true }, { id: "3", lbl: "Hib-3", at: 4, max: 60, prog: true }, { id: "4", lbl: "Hib-4 (18 bl)", at: 18, until: 18.99, max: 60, prog: true }],
		notes: ["IM dalam bentuk kombinasi (penta/heksavalen DTPw atau DTPa) usia 2, 4, 6 bulan atau 2, 3, 4 bulan.", "Booster usia 18 bulan. Kejar masih dapat diberikan sampai usia 5 tahun."] },
	{ id: "pcv", name: "PCV", route: "IM", prog: "Program (PCV13): 2, 3, dan 12 bulan", spans: [[2, 2, "p", "1"], [3, 3, "c"], [4, 4, "p", "2"], [5, 5, "c"], [6, 6, "p", "3"], [7, 7, "c"], [8, 9, "b", "4"], [10, 14, "c"], [15, 27, "r"]],
		doses: [{ id: "1", lbl: "PCV-1", at: 2, max: 60 }, { id: "2", lbl: "PCV-2", at: 4, max: 60 }, { id: "3", lbl: "PCV-3", at: 6, max: 60 }, { id: "4", lbl: "PCV booster", at: 12, until: 15.99, max: 60, gap: 60 }],
		notes: ["IDAI: usia 2, 4, dan 6 bulan, booster 12–15 bulan. Program nasional saat ini: PCV13 usia 2, 3, dan 12 bulan.", "Belum pernah pada usia 7–12 bulan: 2 dosis jarak minimal 1 bulan + booster 12–15 bulan (≥ 2 bulan dari dosis sebelumnya).", "Belum pernah pada usia 1–2 tahun: 2 dosis jarak minimal 2 bulan.", "Belum pernah pada usia 2–5 tahun: PCV10 2 dosis jarak 2 bulan; PCV13, PCV15, atau PCV20 cukup 1 dosis.", "Anak > 5 tahun risiko tinggi yang belum pernah: 1 dosis PCV13, PCV15, atau PCV20."] },
	{ id: "rota", name: "Rotavirus", route: "oral", prog: "Program: 2, 3, 4 bulan (dosis 3 paling lambat 6 bulan 29 hari)", spans: [[2, 2, "p", "1 · RV1/RV5"], [3, 3, "c"], [4, 4, "p", "2 · RV1/RV5"], [5, 5, "c"], [6, 6, "p", "3 · RV5"]],
		doses: [{ id: "1", lbl: "RV-1", at: 2, max: 2.8 }, { id: "2", lbl: "RV-2", at: 4, max: 5.5 }, { id: "3", lbl: "RV-3 (RV5)", at: 6, max: 7.4, only: "rv5" }],
		notes: ["RV1 (monovalen): 2 dosis oral — dosis 1 usia 6–12 minggu, dosis 2 jarak minimal 4 minggu, paling lambat usia 24 minggu.", "RV5 (pentavalen): 3 dosis — dosis 1 usia 6–12 minggu, jarak antardosis 4–10 minggu, dosis 3 paling lambat usia 32 minggu.", "Program nasional: usia 2, 3, dan 4 bulan; dosis ketiga paling lambat usia 6 bulan 29 hari.", "Lewat batas usia maksimal → dosis yang tertinggal tidak diberikan lagi."] },
	{ id: "flu", name: "Influenza", route: "IM", prog: null, spans: [[6, 27, "p", "6 bulan – < 9 tahun: 2 dosis pertama kali, lalu 1 dosis setiap tahun"]],
		doses: [{ id: "1", lbl: "Influenza-1", at: 6 }, { id: "2", lbl: "Influenza-2 (+4 mgg)", at: 7, gap: 28, only: "under9" }, { id: "y", lbl: "Ulangan tahunan", at: 18, annual: true }],
		notes: ["IM mulai usia 6 bulan.", "Pertama kali pada usia 6 bulan–8 tahun: 2 dosis jarak 4 minggu; usia ≥ 9 tahun cukup 1 dosis. Setelah itu ulang 1 dosis setiap tahun.", "Vaksin yang dianjurkan saat ini trivalen (A/H1N1, A/H3N2, B/Victoria), menggantikan kuadrivalen karena B/Yamagata tidak terdeteksi lagi sejak 2020."] },
	{ id: "mr", name: "MR / MMR", route: "SK", prog: "Program: MR 9 & 18 bulan; BIAS kelas 1", spans: [[7, 7, "p", "MR"], [8, 8, "c"], [9, 10, "b", "MR / MMR"], [11, 13, "c"], [14, 16, "b", "MR / MMR"], [17, 27, "c"]],
		doses: [{ id: "1", lbl: "MR-1 (9 bl)", at: 9, prog: true }, { id: "2", lbl: "MR/MMR-2 (15–18 bl)", at: 15, until: 18.99, prog: true, gap: 180 }, { id: "3", lbl: "MR/MMR-3 (5–7 th)", at: 60, until: 95, prog: true }],
		notes: ["Dosis 1 usia 9 bulan (SK), dosis 2 usia 15–18 bulan, dosis 3 usia 5–7 tahun.", "Belum MR sampai usia 12 bulan: berikan MR/MMR, dosis kedua jarak 6 bulan, dosis ketiga usia 5–7 tahun.", "MMR produk tertentu boleh mulai 9 bulan hanya bila MR tidak tersedia, ada KLB, atau tinggal di daerah endemis — lalu diulang pada usia ≥ 12 bulan. MMR lain diberikan mulai 12 bulan."] },
	{ id: "je", name: "Japanese encephalitis", route: "SK", prog: "Program di daerah endemis (mis. Bali): 9 bulan", cond: "je", spans: [[7, 7, "e", "1"], [8, 10, "c"], [11, 11, "e", "2"], [12, 27, "c"]],
		doses: [{ id: "1", lbl: "JE-1", at: 9, prog: true }, { id: "2", lbl: "JE booster", at: 24, until: 35.99, gap: 365 }],
		notes: ["SK, untuk anak yang tinggal di daerah endemis atau akan tinggal/bepergian ke daerah endemis ≥ 1 bulan: dosis pertama mulai usia 9 bulan.", "Booster untuk yang tinggal di daerah endemis 1–2 tahun kemudian (perlindungan jangka panjang).", "Kasus jarang, tetapi anak di daerah non-endemis yang berisiko terpapar juga dapat divaksin."] },
	{ id: "var", name: "Varisela", route: "SK", prog: null, spans: [[8, 9, "p", "1–2 dosis"], [10, 27, "c"]],
		doses: [{ id: "1", lbl: "Varisela-1", at: 12 }, { id: "2", lbl: "Varisela-2 (bila 2 dosis)", at: 15, gap: 90 }],
		notes: ["SK mulai usia 12 bulan.", "Usia 1–12 tahun: jumlah dosis tergantung produk — ada yang 2 dosis jarak 3 bulan, ada yang cukup 1 dosis, ada yang 1–2 dosis. Usia ≥ 12 tahun: 2 dosis jarak 4–8 minggu.", "Anak ≥ 2 tahun yang belum MR/MMR dan varisela dapat diberi MMRV sebagai dosis primer; anak < 2 tahun yang sudah MR/MMR atau varisela dapat diberi MMRV sebagai booster."] },
	{ id: "hepa", name: "Hepatitis A", route: "IM", prog: null, spans: [[8, 10, "p", "2 dosis"], [11, 27, "c"]],
		doses: [{ id: "1", lbl: "HepA-1", at: 12 }, { id: "2", lbl: "HepA-2", at: 18, gap: 180 }],
		notes: ["IM mulai usia 12 bulan, 2 dosis dengan jarak minimal 6 bulan."] },
	{ id: "tif", name: "Tifoid", route: "IM", prog: null, spans: [[11, 11, "p", "1"], [12, 13, "c"], [14, 27, "b", "Polisakarida diulang tiap 3 tahun · TCV tidak perlu diulang"]],
		doses: [{ id: "1", lbl: "Tifoid", at: 24 }, { id: "y", lbl: "Ulangan (polisakarida, tiap 3 th)", at: 60, annual: true }],
		notes: ["Vaksin polisakarida IM mulai usia 2 tahun, diulang setiap 3 tahun.", "TCV (konjugat) diberikan mulai 2 tahun dan tidak perlu diulang; bila diberikan sebelum 2 tahun, ulangi saat usia 5 tahun."] },
	{ id: "den", name: "Dengue", route: "SK", prog: null, spans: [[13, 27, "p", "2 dosis"]],
		doses: [{ id: "1", lbl: "Dengue-1", at: 48 }, { id: "2", lbl: "Dengue-2 (+3 bl)", at: 51, gap: 90 }],
		notes: ["SK 2 dosis jarak 3 bulan, mulai usia 4 tahun.", "Tidak perlu pemeriksaan serologi sebelum vaksinasi.", "Saat ini tidak perlu booster untuk daerah endemis."] },
	{ id: "hpv", name: "HPV", route: "IM", prog: "Program BIAS: 1 dosis kelas 5 SD", spans: [[18, 23, "p", "2 dosis"], [24, 27, "p", "3 dosis"]],
		doses: [{ id: "1", lbl: "HPV-1", at: 108, prog: true }, { id: "2", lbl: "HPV-2 (+6–12 bl)", at: 114, gap: 180 }],
		notes: ["IM untuk semua anak usia 9–14 tahun: 2 dosis jarak 6–12 bulan. Pada BIAS: 1 dosis di kelas 5 SD.", "Mulai usia 15 tahun sama dengan dosis dewasa: 3 dosis — bivalen 0, 1, 6 bulan; kuadrivalen atau nonavalen 0, 2, 6 bulan."] },
];

// ------------------------------------------------------------------ data anak (dipakai bersama halaman Pediatri)
interface Flags { je: boolean; risk: boolean; rv: "prog" | "rv1" | "rv5"; mode: "idai" | "prog"; phone: string; bblr: boolean; hbsag: boolean; ibutb: boolean; flu9: boolean }
export interface Child { id: string; name: string; sex: "m" | "f"; dob: string; visits: unknown[]; vax: Record<string, string>; ms: Record<string, boolean>; i27?: Flags }
interface PedS { children: Child[]; std: "who" | "cdc" }
const ps = (hub: HubView) => store<PedS>(hub, "ped", () => ({ children: [], std: "who" }));
interface UI { tab: string; child: string; age: number; kind: "" | Kind; prog: boolean; sel: string; edit: string }
const ui = (hub: HubView) => store<UI>(hub, "imun27", () => ({ tab: "tabel", child: "", age: -1, kind: "", prog: false, sel: "", edit: "" }));
export const flagsOf = (c: Child): Flags => (c.i27 ??= { je: false, risk: false, rv: "prog", mode: "idai", phone: "", bblr: false, hbsag: false, ibutb: false, flu9: false });
const D_MO = 30.4375;
const ageM = (dob: string, at = new Date()) => { const a = new Date(dob); return isNaN(a.getTime()) ? NaN : (at.getTime() - a.getTime()) / 864e5 / D_MO; };
const ageTxt = (m: number) => !isFinite(m) ? "–" : m < 1 ? `${Math.max(0, Math.round(m * D_MO))} hari` : m < 24 ? `${Math.floor(m)} bulan ${Math.round((m % 1) * D_MO)} hari` : `${Math.floor(m / 12)} tahun ${Math.floor(m % 12)} bulan`;
const addM = (dob: string, m: number) => new Date(new Date(dob).getTime() + m * D_MO * 864e5);
const colOf = (m: number) => { let k = 0; COLS.forEach((c, i) => { if (m + 1e-6 >= c.m) k = i; }); return k; };
const colTxt = (a: number, b: number) => { const f = (i: number, end = false) => { const c = COLS[i]; if (c.m === 0) return "lahir"; if (c.m < 36) return end && b !== a ? `${c.m} bulan` : `${c.m} bulan`; return `${c.m / 12} tahun`; }; return a === b ? (COLS[a].m === 0 ? "saat lahir" : COLS[a].m < 36 ? `usia ${COLS[a].m} bulan (${COLS[a].m} bulan 0 hari – ${COLS[a].m} bulan 29 hari)` : `usia ${COLS[a].m / 12} tahun`) : `usia ${f(a)} – ${f(b, true)}`; };

// ------------------------------------------------------------------ status dosis
export type St = "done" | "now" | "late" | "soon" | "later" | "miss" | "na" | "wait";
export const ST: Record<St, { l: string; tone: "green" | "amber" | "red" | "blue" | "" | "slate" }> = { done: { l: "Sudah", tone: "green" }, now: { l: "Jatuh tempo", tone: "amber" }, late: { l: "Perlu dikejar", tone: "red" }, soon: { l: "≤ 1 bulan lagi", tone: "blue" }, later: { l: "Nanti", tone: "" }, miss: { l: "Terlewat (lewat batas usia)", tone: "slate" }, na: { l: "Tidak perlu", tone: "slate" }, wait: { l: "Tunggu dosis sebelumnya", tone: "" } };
export interface DS { v: Vax; d: Dose; st: St; due: Date; given?: string; key: string }
function dosesFor(v: Vax, f: Flags, A: number): Dose[] {
	let ds = v.doses;
	if (v.id === "pcv" && f.mode === "prog") ds = [{ id: "1", lbl: "PCV-1", at: 2, max: 60, prog: true }, { id: "2", lbl: "PCV-2", at: 3, max: 60, prog: true }, { id: "4", lbl: "PCV-3 (12 bl)", at: 12, until: 12.99, max: 60, prog: true, gap: 60 }];
	if (v.id === "rota") ds = f.rv === "prog" ? [{ id: "1", lbl: "RV-1", at: 2, max: 3.5, prog: true }, { id: "2", lbl: "RV-2", at: 3, max: 5.5, prog: true }, { id: "3", lbl: "RV-3", at: 4, max: 6.97, prog: true }] : f.rv === "rv1" ? ds.filter((d) => d.only !== "rv5") : ds;
	if (v.id === "flu" && f.flu9) ds = ds.filter((d) => d.only !== "under9");
	void A;
	return ds;
}
export function statusOf(c: Child, now = new Date()): DS[] {
	const f = flagsOf(c); const A = ageM(c.dob, now); const out: DS[] = [];
	for (const v of VAX27) {
		let prevSt: St | null = null;
		const ds = dosesFor(v, f, A);
		ds.forEach((d, i) => {
			const key = `27:${v.id}:${d.id}`;
			const given = c.vax[key];
			let due = addM(c.dob, d.at);
			const pk = i > 0 ? c.vax[`27:${v.id}:${ds[i - 1].id}`] : undefined;
			if (pk && d.gap !== 0) { const g = new Date(new Date(pk).getTime() + (d.gap ?? 28) * 864e5); if (g > due) due = g; }
			if (d.annual) { const lastAny = Object.entries(c.vax).filter(([k]) => k.startsWith(`27:${v.id}:`)).map(([, t]) => t).sort().pop(); if (lastAny) { const nx = new Date(new Date(lastAny).getTime() + (v.id === "tif" ? 3 * 365 : 365) * 864e5); if (nx > due) due = nx; } }
			let st: St;
			const dueM = (due.getTime() - new Date(c.dob).getTime()) / 864e5 / D_MO;
			if (v.cond === "je" && !f.je) st = "na";
			else if (f.mode === "prog" && !v.prog) st = "na";
			else if (given && !d.annual) st = "done";
			else if (d.max !== undefined && A > d.max) st = "miss";
			else if (v.id === "rota" && prevSt === "miss") st = "miss";
			else if (i > 0 && !pk && !ds[i - 1].annual && ds[i - 1].id !== "0" && A >= dueM && d.gap !== 0) st = "wait";
			else if (A + 1e-6 >= dueM) st = A <= (d.until ?? d.at + 1) + (dueM - d.at) ? "now" : "late";
			else st = dueM - A <= 1 ? "soon" : "later";
			if (d.annual && given && st !== "na") { const nx = due; st = nx.getTime() <= now.getTime() ? "now" : (nx.getTime() - now.getTime()) / 864e5 <= 31 ? "soon" : "later"; }
			out.push({ v, d, st, due, given, key });
			prevSt = st;
		});
	}
	return out;
}

// ------------------------------------------------------------------ halaman
export function renderImun27(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const act = pageHead(el, { icon: "syringe", title: "Jadwal Imunisasi IDAI 2027", sub: "Anak 0–18 tahun · rekomendasi IDAI (terbit 30 November 2026) · ketuk sel atau nama vaksin untuk penjelasan", color: "#0f766e", badge: "2027" });
	const lk = act.createEl("a", { cls: "mp-k-btn is-soft", text: "PDF resmi IDAI", attr: { href: IDAI27_URL } }); void lk;
	imunBody(hub, el);
}
/** Dipakai juga di tab Imunisasi halaman Pediatri. */
export function imunBody(hub: HubView, el: HTMLElement) {
	const u = ui(hub);
	const kids = ps(hub).children;
	tabs(el, [{ id: "tabel", label: "Tabel interaktif", icon: "table" }, { id: "anak", label: "Status anak", icon: "baby", n: kids.length }, { id: "vaksin", label: "Catatan per vaksin", icon: "book-open" }], u.tab, (id) => { u.tab = id; hub.plugin.requestSave(); hub.renderPage(); }, "mp-im-tabs");
	if (u.tab === "anak") return childTab(hub, el);
	if (u.tab === "vaksin") return notesTab(hub, el);
	tableTab(hub, el);
}

function legend(hub: HubView, el: HTMLElement, onPick: (k: "" | Kind) => void) {
	const u = ui(hub);
	const l = el.createDiv("mp-im-legend");
	for (const k of Object.keys(KIND) as Kind[]) {
		const b = l.createEl("button", { cls: `mp-im-lg is-${k}` + (u.kind === k ? " is-on" : u.kind ? " is-dim" : "") });
		b.createSpan({ cls: `mp-im-sw is-${k}` }); b.createSpan({ text: KIND[k].l });
		b.setAttr("title", KIND[k].d);
		b.onclick = () => onPick(u.kind === k ? "" : k);
	}
}
function tableTab(hub: HubView, el: HTMLElement) {
	const u = ui(hub); ikutAnak(hub, "imun27", u.child, (id) => { u.child = id; });
	const kids = ps(hub).children.filter((c) => c.dob);
	const child = kids.find((c) => c.id === u.child);
	const nowM = child ? ageM(child.dob) : u.age;
	const nowCol = nowM >= 0 ? colOf(nowM) : -1;
	const ctl = card(el, { cls: "mp-im-ctl" });
	const r = ctl.createDiv("mp-k-row");
	if (kids.length) select(r, "Sorot usia anak", [["", "— pilih anak —"], ...kids.map((c) => [c.id, `${c.name} (${ageTxt(ageM(c.dob))})`] as [string, string])], u.child, (v) => { u.child = v; u.age = -1; hub.plugin.requestSave(); hub.renderPage(); }, { w: "260px" });
	select(r, "atau pilih usia", [["-1", "—"], ...COLS.map((c, i) => [String(c.m), i < 12 ? (c.m === 0 ? "Lahir" : `${c.m} bulan`) : `${c.m / 12} tahun`] as [string, string])], child ? "-1" : String(u.age), (v) => { u.age = +v; u.child = ""; hub.plugin.requestSave(); hub.renderPage(); }, { w: "160px" });
	toggle(r, "Program pemerintah saja", u.prog, (v) => { u.prog = v; hub.plugin.requestSave(); hub.renderPage(); }, "vaksin gratis di Puskesmas/posyandu");
	legend(hub, ctl, (k) => { u.kind = k; hub.plugin.requestSave(); hub.renderPage(); });
	// tabel
	const wrap = el.createDiv("mp-im-wrap");
	const t = wrap.createEl("table", { cls: "mp-im-t" + (u.kind ? ` is-only-${u.kind}` : "") });
	const th = t.createEl("thead");
	const h1 = th.createEl("tr");
	h1.createEl("th", { cls: "mp-im-vh", text: "Vaksin", attr: { rowspan: "2" } });
	h1.createEl("th", { cls: "mp-im-grp", text: "Bulan", attr: { colspan: "12" } });
	h1.createEl("th", { cls: "mp-im-grp is-y", text: "Tahun", attr: { colspan: "16" } });
	const h2 = th.createEl("tr");
	COLS.forEach((c, i) => { const x = h2.createEl("th", { cls: "mp-im-ch" + (i === nowCol ? " is-now" : "") + (i >= 12 ? " is-y" : ""), text: c.l }); x.onclick = () => { u.age = c.m; u.child = ""; hub.plugin.requestSave(); hub.renderPage(); }; });
	const tb = t.createEl("tbody");
	const detail = el.createDiv("mp-im-detail");
	const showCell = (v: Vax, sp: Span | null) => {
		u.sel = sp ? `${v.id}:${sp[0]}` : v.id; hub.plugin.requestSave();
		detail.empty();
		const k = card(detail, { title: v.name, icon: "syringe", tone: sp ? (sp[2] === "e" ? "red" : sp[2] === "r" ? "amber" : sp[2] === "c" ? "amber" : sp[2] === "b" ? "green" : "teal") : "teal", sub: `${v.route}${v.prog ? " · program pemerintah" : " · dianjurkan IDAI (mandiri)"}` });
		if (sp) {
			const row = k.createDiv("mp-k-chips");
			badge(row, KIND[sp[2]].l, sp[2] === "p" ? "teal" : sp[2] === "c" ? "amber" : sp[2] === "b" ? "green" : sp[2] === "e" ? "red" : "amber");
			badge(row, colTxt(sp[0], sp[1]), "blue");
			if (sp[3]) badge(row, sp[3].length <= 12 ? `Dosis ${sp[3]}` : sp[3], "");
			k.createDiv({ cls: "mp-small mp-muted", text: KIND[sp[2]].d + "." });
		}
		if (v.prog) k.createDiv({ cls: "mp-small", text: `🏛️ ${v.prog}` });
		const ul = k.createEl("ul", { cls: "mp-im-notes" });
		for (const n of v.notes) ul.createEl("li", { text: n });
		detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
	};
	for (const v of VAX27) {
		const tr = tb.createEl("tr", { cls: u.prog && !v.prog ? "is-dim" : "" });
		const nm = tr.createEl("th", { cls: "mp-im-vn" });
		nm.createSpan({ text: v.name });
		if (!v.prog) nm.createSpan({ cls: "mp-im-vtag", text: "IDAI" });
		nm.onclick = () => showCell(v, null);
		let c = 0;
		for (const sp of v.spans) {
			while (c < sp[0]) { tr.createEl("td", { cls: "mp-im-e" + (c === nowCol ? " is-now" : "") }); c++; }
			const td = tr.createEl("td", { cls: `mp-im-c is-${sp[2]}` + (nowCol >= sp[0] && nowCol <= sp[1] ? " is-now" : "") + (u.sel === `${v.id}:${sp[0]}` ? " is-sel" : ""), attr: { colspan: String(sp[1] - sp[0] + 1) } });
			if (sp[3]) td.createSpan({ cls: "mp-im-cl", text: sp[3] });
			td.setAttr("title", `${v.name} — ${KIND[sp[2]].l}, ${colTxt(sp[0], sp[1])}`);
			td.onclick = () => { tb.querySelectorAll(".is-sel").forEach((x) => x.removeClass("is-sel")); td.addClass("is-sel"); showCell(v, sp); };
			c = sp[1] + 1;
		}
		while (c < COLS.length) { tr.createEl("td", { cls: "mp-im-e" + (c === nowCol ? " is-now" : "") }); c++; }
	}
	if (nowCol >= 0) window.setTimeout(() => { const h = t.querySelector(".mp-im-ch.is-now") as HTMLElement | null; const v = t.querySelector(".mp-im-vh") as HTMLElement | null; if (h) wrap.scrollLeft = Math.max(0, h.offsetLeft - (v?.offsetWidth ?? 100) - 40); }, 0);
	el.createDiv({ cls: "mp-small mp-muted mp-im-cap", text: "Cara membaca kolom: \"2\" berarti mulai usia 2 bulan (60 hari) sampai 2 bulan 29 hari (89 hari). Geser tabel ke samping di HP." });
	// vaksin pada usia tersorot
	if (nowCol >= 0) {
		const at = VAX27.map((v) => ({ v, sp: v.spans.find((s) => nowCol >= s[0] && nowCol <= s[1]) })).filter((x) => x.sp && !(u.prog && !x.v.prog) && (!u.kind || x.sp[2] === u.kind)).sort((a, b) => Number(a.sp![2] === "c") - Number(b.sp![2] === "c"));
		const k = card(el, { title: `Pada ${child ? `${child.name} (${ageTxt(nowM)})` : COLS[nowCol].m === 0 ? "saat lahir" : COLS[nowCol].m < 36 ? `usia ${COLS[nowCol].m} bulan` : `usia ${COLS[nowCol].m / 12} tahun`}`, icon: "calendar-check", sub: `${at.length} vaksin pada kolom ini` });
		if (!at.length) k.createDiv({ cls: "mp-small mp-muted", text: "Tidak ada vaksin pada kolom usia ini." });
		for (const { v, sp } of at) {
			const row = k.createDiv("mp-im-atrow");
			row.createSpan({ cls: `mp-im-sw is-${sp![2]}` });
			const tx = row.createDiv("mp-grow"); tx.createDiv({ cls: "mp-strong", text: `${v.name}${sp![3] && sp![3].length <= 12 ? ` — dosis ${sp![3]}` : ""}` }); tx.createDiv({ cls: "mp-small mp-muted", text: `${KIND[sp![2]].l}${v.prog ? " · program" : ""}` });
			row.onclick = () => showCell(v, sp!);
		}
		if (child) btn(k, `Lihat status lengkap ${child.name}`, "arrow-right", () => { u.tab = "anak"; hub.plugin.requestSave(); hub.renderPage(); }, "soft");
	}
	if (u.sel) { const [vid, s0] = u.sel.split(":"); const v = VAX27.find((x) => x.id === vid); if (v) { const sp = s0 !== undefined ? v.spans.find((x) => String(x[0]) === s0) ?? null : null; el.appendChild(detail); showCell(v, sp); } }
	else el.appendChild(detail);
	note(el, "Jadwal ini ringkasan interaktif dari rekomendasi IDAI 2027. Keputusan akhir mengikuti kondisi anak, ketersediaan vaksin, dan petunjuk produk. Teks resmi: PDF di situs IDAI.", "slate");
}

// ------------------------------------------------------------------ status anak
function childTab(hub: HubView, el: HTMLElement) {
	const u = ui(hub); const P = ps(hub); ikutAnak(hub, "imun27", u.child, (id) => { u.child = id; });
	const kids = P.children;
	const top = card(el, { title: "Anak", icon: "baby" });
	tawarAnak(hub, top, (id) => { u.child = id; hub.plugin.requestSave(); hub.renderPage(); });
	const r = top.createDiv("mp-k-row");
	if (kids.length) select(r, "Pilih anak", [["", "— pilih —"], ...kids.map((c) => [c.id, `${c.name}${c.dob ? ` (${ageTxt(ageM(c.dob))})` : " (tgl lahir kosong)"}`] as [string, string])], u.child, (v) => { u.child = v; hub.plugin.requestSave(); hub.renderPage(); }, { w: "280px" });
	const add = top.createEl("details", { cls: "mp-md-det" });
	if (!kids.length) add.open = true;
	add.createEl("summary", { text: "＋ Tambah anak" });
	const nw = { name: "", sex: "m" as "m" | "f", dob: "" };
	const ar = add.createDiv("mp-k-row");
	text(ar, "Nama", "", (v) => (nw.name = v), { ph: "An. …" });
	seg(ar, [["m", "Laki-laki"], ["f", "Perempuan"]], "m", (v) => (nw.sex = v), "Jenis kelamin");
	text(ar, "Tanggal lahir", "", (v) => (nw.dob = v), { type: "date", w: "170px" });
	btn(add, "Simpan anak", "save", () => { if (!nw.name.trim() || !nw.dob) { new Notice("Isi nama dan tanggal lahir"); return; } const c: Child = { id: uid(), name: nw.name.trim(), sex: nw.sex, dob: nw.dob, visits: [], vax: {}, ms: {} }; P.children.push(c); u.child = c.id; hub.plugin.requestSave(); hub.renderPage(); }, "primary");
	const c = kids.find((x) => x.id === u.child);
	if (!c) { if (kids.length) empty(el, "baby", "Pilih anak", "Status imunisasi dihitung dari tanggal lahir dan dosis yang sudah dicentang."); return; }
	if (!c.dob) { const r2 = top.createDiv("mp-k-row"); text(r2, `Tanggal lahir ${c.name}`, "", (v) => { c.dob = v; hub.plugin.requestSave(); }, { type: "date", w: "200px" }); btn(r2, "Simpan", "check", () => hub.renderPage(), "primary"); return; }
	const f = flagsOf(c);
	const A = ageM(c.dob);
	// pengaturan
	const set = el.createEl("details", { cls: "mp-md-det mp-im-set" });
	set.createEl("summary", { text: "⚙️ Kondisi anak & pilihan vaksin" });
	const sr = set.createDiv("mp-k-row");
	seg(sr, [["idai", "IDAI lengkap"], ["prog", "Program pemerintah"]], f.mode, (v) => { f.mode = v; hub.plugin.requestSave(); hub.renderPage(); }, "Jadwal");
	seg(sr, [["prog", "Program 2-3-4 bl"], ["rv1", "RV1 (2 dosis)"], ["rv5", "RV5 (3 dosis)"]], f.rv, (v) => { f.rv = v; hub.plugin.requestSave(); hub.renderPage(); }, "Rotavirus");
	const sr2 = set.createDiv("mp-k-row mp-im-flags");
	toggle(sr2, "Tinggal/bepergian ke daerah endemis JE", f.je, (v) => { f.je = v; hub.plugin.requestSave(); hub.renderPage(); });
	toggle(sr2, "Risiko tinggi (PCV > 5 th)", f.risk, (v) => { f.risk = v; hub.plugin.requestSave(); hub.renderPage(); });
	toggle(sr2, "Influenza pertama kali saat ≥ 9 th (1 dosis)", f.flu9, (v) => { f.flu9 = v; hub.plugin.requestSave(); hub.renderPage(); });
	toggle(sr2, "Berat lahir < 2.000 g", f.bblr, (v) => { f.bblr = v; hub.plugin.requestSave(); hub.renderPage(); });
	toggle(sr2, "Ibu HBsAg positif", f.hbsag, (v) => { f.hbsag = v; hub.plugin.requestSave(); hub.renderPage(); });
	toggle(sr2, "Ibu TB aktif", f.ibutb, (v) => { f.ibutb = v; hub.plugin.requestSave(); hub.renderPage(); });
	const pr = set.createDiv("mp-k-row");
	text(pr, "No. WhatsApp orang tua", f.phone, (v) => { f.phone = v; hub.plugin.requestSave(); }, { ph: "08…", w: "200px" });
	// ringkasan
	const S = statusOf(c);
	const active = S.filter((x) => x.st !== "na");
	const now = active.filter((x) => x.st === "now"), late = active.filter((x) => x.st === "late"), wait = active.filter((x) => x.st === "wait");
	const up = active.filter((x) => x.st === "soon" || x.st === "later").sort((a, b) => a.due.getTime() - b.due.getTime());
	const next = up[0];
	const nextGroup = next ? up.filter((x) => Math.abs(x.due.getTime() - next.due.getTime()) < 20 * 864e5) : [];
	const hero = el.createDiv("mp-im-hero");
	const h1 = hero.createDiv("mp-im-hc"); h1.createDiv({ cls: "mp-small mp-muted", text: "Usia" }); h1.createDiv({ cls: "mp-im-hv", text: ageTxt(A) }); h1.createDiv({ cls: "mp-small", text: `Lahir ${tgl(new Date(c.dob))}` });
	const h2 = hero.createDiv("mp-im-hc" + (now.length + late.length ? " is-warn" : " is-ok")); h2.createDiv({ cls: "mp-small mp-muted", text: "Perlu diberikan sekarang" }); h2.createDiv({ cls: "mp-im-hv", text: String(now.length + late.length) }); h2.createDiv({ cls: "mp-small", text: late.length ? `${late.length} perlu dikejar` : "sesuai jadwal" });
	const h3 = hero.createDiv("mp-im-hc"); h3.createDiv({ cls: "mp-small mp-muted", text: "Jadwal berikutnya" }); h3.createDiv({ cls: "mp-im-hv", text: next ? tgl(next.due) : "–" }); h3.createDiv({ cls: "mp-small", text: next ? nextGroup.map((x) => x.d.lbl).join(", ") : "tidak ada" });
	const h4 = hero.createDiv("mp-im-hc"); const done = active.filter((x) => x.st === "done").length; h4.createDiv({ cls: "mp-small mp-muted", text: "Kelengkapan s.d. usia ini" }); const due0 = active.filter((x) => x.st === "done" || x.st === "now" || x.st === "late" || x.st === "wait").length; h4.createDiv({ cls: "mp-im-hv", text: due0 ? `${Math.round((done / due0) * 100)}%` : "–" }); h4.createDiv({ cls: "mp-small", text: `${done} dari ${due0} dosis` });
	// peringatan khusus
	const al: string[] = [];
	if (f.hbsag) al.push("Ibu HBsAg positif: HB-0 + HBIg di paha berbeda dalam 24 jam; periksa anti-HBs & HBsAg usia 9–12 bulan.");
	if (f.bblr && !f.hbsag) al.push("Berat lahir < 2.000 g: HB-0 ditunda sampai usia 1 bulan atau saat pulang (kecuali ibu HBsAg positif).");
	if (f.ibutb) al.push("Ibu TB aktif: tunda BCG sampai bayi terbukti tidak terinfeksi; berikan terapi pencegahan TB.");
	if (A >= 3 && !c.vax["27:bcg:1"] && A <= 12) al.push("Usia ≥ 3 bulan belum BCG: lakukan uji tuberkulin dahulu bila tersedia.");
	if (A >= 7 && A < 12 && !c.vax["27:pcv:1"] && f.mode === "idai") al.push("PCV belum pernah pada usia 7–12 bulan: 2 dosis jarak ≥ 1 bulan + booster 12–15 bulan.");
	if (A >= 12 && A < 24 && !c.vax["27:pcv:1"]) al.push("PCV belum pernah pada usia 1–2 tahun: 2 dosis jarak ≥ 2 bulan.");
	if (A >= 24 && A <= 60 && !c.vax["27:pcv:1"]) al.push("PCV belum pernah pada usia 2–5 tahun: PCV13/15/20 cukup 1 dosis (PCV10: 2 dosis).");
	if (A > 60 && f.risk && !c.vax["27:pcv:1"]) al.push("Anak > 5 tahun risiko tinggi belum PCV: 1 dosis PCV13/15/20.");
	if (A >= 12 && !c.vax["27:mr:1"]) al.push("Belum MR sampai 12 bulan: berikan MR/MMR, dosis kedua jarak 6 bulan.");
	if (al.length) { const k = card(el, { title: "Catatan khusus", icon: "alert-triangle", tone: "amber" }); const ul = k.createEl("ul", { cls: "mp-im-notes" }); for (const a of al) ul.createEl("li", { text: a }); }
	// perlu sekarang
	if (now.length || late.length) {
		const k = card(el, { title: "Perlu diberikan", icon: "syringe", tone: late.length ? "red" : "amber" });
		for (const x of [...late, ...now]) doseRow(hub, k, c, x);
		if (wait.length) k.createDiv({ cls: "mp-small mp-muted", text: `${wait.length} dosis lanjutan (${[...new Set(wait.map((x) => x.v.name))].join(", ")}) menyusul setelah dosis sebelumnya — jarak minimal sesuai jenis vaksin (umumnya 4 minggu).` });
		const a = k.createDiv("mp-k-row");
		btn(a, "Tandai semua diberikan hari ini", "check-check", () => { for (const x of [...late, ...now]) c.vax[x.key] = isoDay(); hub.plugin.requestSave(); hub.renderPage(); new Notice("✓ Dicatat"); }, "primary");
	}
	// per vaksin
	const k = card(el, { title: "Semua vaksin", icon: "list-checks", sub: "Ketuk dosis untuk mencatat/mengubah tanggal pemberian" });
	for (const v of VAX27) {
		const xs = S.filter((x) => x.v === v);
		if (xs.every((x) => x.st === "na")) continue;
		const row = k.createDiv("mp-im-vrow");
		const nm = row.createDiv("mp-im-vrn"); nm.createDiv({ cls: "mp-strong", text: v.name }); nm.createDiv({ cls: "mp-small mp-muted", text: v.prog ? "program" : "IDAI" });
		const chips = row.createDiv("mp-im-doses");
		for (const x of xs) {
			if (x.st === "na") continue;
			const b = chips.createEl("button", { cls: `mp-im-dose is-${x.st}` + (u.edit === x.key ? " is-edit" : "") });
			b.createSpan({ cls: "mp-im-dl", text: x.d.lbl });
			b.createSpan({ cls: "mp-im-dd", text: x.st === "done" ? `✓ ${tgl(new Date(x.given!))}` : x.st === "miss" ? "terlewat" : x.st === "wait" ? "tunggu" : tgl(x.due) });
			b.setAttr("title", ST[x.st].l);
			b.onclick = () => { u.edit = u.edit === x.key ? "" : x.key; hub.plugin.requestSave(); hub.renderPage(); };
		}
		const ed = xs.find((x) => x.key === u.edit);
		if (ed) editRow(hub, k, c, ed);
	}
	const lg = el.createDiv("mp-k-chips mp-im-stlg");
	for (const s of ["done", "now", "late", "soon", "later", "miss"] as St[]) badge(lg, ST[s].l, ST[s].tone);
	// bagikan
	const sh = card(el, { title: "Bagikan & ingatkan", icon: "share-2" });
	const msg = waMsg(c, S);
	const a = sh.createDiv("mp-k-row");
	const ph = f.phone ? waNum(f.phone) : "";
	a.createEl("a", { cls: "mp-k-btn is-primary", text: ph ? `WhatsApp ${f.phone}` : "Kirim WhatsApp", attr: { href: `https://wa.me/${ph}?text=${encodeURIComponent(msg)}` } });
	btn(a, "Salin ringkasan", "copy", () => void copy(msg), "soft");
	if (next) btn(a, "Tambah pengingat", "alarm-clock", () => { addTask(hub, `Imunisasi ${c.name}: ${nextGroup.map((x) => x.d.lbl).join(", ")}`, { due: next.due.getTime() }); new Notice(`⏰ Pengingat ${tgl(next.due)} ditambahkan ke Tugas`); }, "soft");
	btn(a, "PDF kartu imunisasi", "file-down", () => void cardPdf(hub, c, S), "soft");
	sh.createDiv({ cls: "mp-jw-msg", text: msg });
}
function doseRow(hub: HubView, el: HTMLElement, c: Child, x: DS) {
	const r = el.createDiv("mp-im-need is-" + x.st);
	const t = r.createDiv("mp-grow");
	t.createDiv({ cls: "mp-strong", text: `${x.v.name} — ${x.d.lbl}` });
	t.createDiv({ cls: "mp-small mp-muted", text: x.st === "wait" ? "Berikan dosis sebelumnya dahulu" : `${ST[x.st].l} · sejak ${tgl(x.due)}${x.d.max !== undefined ? ` · batas usia ${ageTxt(x.d.max)}` : ""}` });
	if (x.st !== "wait") btn(r, "Sudah hari ini", "check", () => { c.vax[x.key] = isoDay(); hub.plugin.requestSave(); hub.renderPage(); }, "soft");
}
function editRow(hub: HubView, el: HTMLElement, c: Child, x: DS) {
	const u = ui(hub);
	const r = el.createDiv("mp-im-edit");
	r.createDiv({ cls: "mp-small mp-strong", text: `${x.v.name} — ${x.d.lbl}: ${ST[x.st].l}${x.st !== "done" ? ` (jadwal ${tgl(x.due)})` : ""}` });
	const row = r.createDiv("mp-k-row");
	const inp = text(row, "Tanggal diberikan", x.given ?? isoDay(), () => undefined, { type: "date", w: "180px" }) as HTMLInputElement;
	btn(row, "Simpan", "check", () => { if (!inp.value) return; c.vax[x.key] = inp.value; u.edit = ""; hub.plugin.requestSave(); hub.renderPage(); }, "primary");
	if (x.given) btn(row, "Hapus catatan", "x", () => { delete c.vax[x.key]; u.edit = ""; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
	btn(row, "Tutup", null, () => { u.edit = ""; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
}
function waMsg(c: Child, S: DS[]): string {
	const A = ageM(c.dob);
	const act = S.filter((x) => x.st !== "na");
	const need = act.filter((x) => x.st === "now" || x.st === "late");
	const up = act.filter((x) => x.st === "soon" || x.st === "later").sort((a, b) => a.due.getTime() - b.due.getTime()).slice(0, 5);
	const L = [`Halo Ayah/Bunda ${c.name} 👋`, `Usia ${c.name} sekarang ${ageTxt(A)}. Ringkasan imunisasi (jadwal IDAI 2027):`, ""];
	if (need.length) { L.push("💉 *Perlu diberikan sekarang:*"); for (const x of need) L.push(`• ${x.v.name} (${x.d.lbl})${x.st === "late" ? " — terlambat, perlu dikejar" : ""}`); L.push(""); }
	if (up.length) { L.push("📅 *Jadwal berikutnya:*"); for (const x of up) L.push(`• ${tgl(x.due)} — ${x.v.name} (${x.d.lbl})`); L.push(""); }
	const done = act.filter((x) => x.st === "done").length;
	L.push(`✅ Sudah tercatat ${done} dosis.`, "", "Bawa buku KIA saat imunisasi. Demam ringan atau nyeri di bekas suntikan sesudah imunisasi biasanya hilang dalam 1–2 hari.", "Semoga sehat selalu 🙏");
	return L.join("\n");
}
async function cardPdf(hub: HubView, c: Child, S: DS[]) {
	const rows = S.filter((x) => x.st !== "na").map((x) => [x.v.name, x.d.lbl, tgl(x.due), x.given ? tgl(new Date(x.given)) : x.st === "miss" ? "terlewat" : "", ST[x.st].l]);
	const pdf = pdfBuild({ title: `Kartu Imunisasi — ${c.name}`, blocks: [{ kv: [["Nama", c.name], ["Jenis kelamin", c.sex === "m" ? "Laki-laki" : "Perempuan"], ["Tanggal lahir", tgl(new Date(c.dob))], ["Usia", ageTxt(ageM(c.dob))], ["Jadwal", flagsOf(c).mode === "prog" ? "Program pemerintah" : "IDAI 2027 lengkap"]] }, { table: { head: ["Vaksin", "Dosis", "Jadwal", "Diberikan", "Status"], rows, widths: [38, 46, 30, 30, 36] } }, { p: "Disusun dari rekomendasi Jadwal Imunisasi Anak IDAI 2027. Tanggal jadwal adalah usia paling awal yang dianjurkan; sesuaikan dengan kondisi anak dan ketersediaan vaksin.", size: 8, style: "italic" }] });
	await pdfSave(hub, pdf, "Imunisasi", `Kartu imunisasi ${c.name}`);
	void fmtN;
}

function notesTab(hub: HubView, el: HTMLElement) {
	note(el, "Catatan ditulis ulang secara ringkas dari Jadwal Imunisasi Anak IDAI 2027. Untuk teks resmi lengkap buka PDF di situs IDAI.", "blue");
	for (const v of VAX27) {
		const k = card(el, { title: v.name, icon: "syringe", sub: `${v.route}${v.prog ? ` · ${v.prog}` : " · dianjurkan IDAI (belum program pemerintah)"}` });
		const sp = k.createDiv("mp-k-chips");
		for (const s of v.spans) badge(sp, `${KIND[s[2]].l}: ${colTxt(s[0], s[1]).replace(/ \(.*\)$/, "")}${s[3] && s[3].length <= 12 ? ` · ${s[3]}` : ""}`, s[2] === "p" ? "teal" : s[2] === "c" ? "amber" : s[2] === "b" ? "green" : s[2] === "e" ? "red" : "amber");
		const ul = k.createEl("ul", { cls: "mp-im-notes" });
		for (const n of v.notes) ul.createEl("li", { text: n });
	}
	void hub;
}
