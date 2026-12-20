/** MedPro 8 — inti timer klinis (fungsi murni). Sumber waktu hanya timestamp absolut; hitung mundur selalu diturunkan dari jam sekarang. */
export type Pri = 1 | 2 | 3;
export type StT = "jalan" | "jeda" | "selesai" | "batal";
export interface Log { t: number; a: "buat" | "jeda" | "lanjut" | "tunda" | "ubah" | "selesai" | "batal" | "terlewat"; c?: string }
export interface Tm {
	id: string; patientId?: string; title: string; jenis: string; createdAt: number; startedAt: number; /** kosong untuk stopwatch */ dueAt?: number; completedAt?: number; status: StT; priority: Pri;
	/** pengulangan: tiap n menit; sampai = batas waktu; sisa = jumlah kali lagi */ repeatRule?: { tiap: number; sampai?: number; sisa?: number }; notes?: string; sourceModule?: string; pic?: string;
	/** saat dijeda: sisa ms (mundur) atau lama berjalan ms (stopwatch) */ simpan?: number; notifiedAt?: number; log: Log[];
}
export interface JenisT { id: string; t: string; ic: string; m: number[]; jeda: boolean }
/** m = pilihan menit di antarmuka (bukan rekomendasi klinis). jeda = boleh dijeda; pemantauan pasien tidak, karena jam terus berjalan. */
export const JENIS: JenisT[] = [
	{ id: "ttv", t: "Evaluasi ulang tanda vital", ic: "jantung", m: [5, 15, 30, 60], jeda: false }, { id: "gds", t: "GDS ulang", ic: "darah", m: [15, 30, 60, 120], jeda: false }, { id: "lab", t: "Laboratorium ulang", ic: "lab", m: [60, 120, 240, 360], jeda: false }, { id: "tf", t: "Pemantauan transfusi", ic: "kantong", m: [15, 60, 120, 240], jeda: false }, { id: "pasca", t: "Evaluasi pascatindakan", ic: "bedah", m: [15, 30, 60, 120], jeda: false }, { id: "respons", t: "Evaluasi respons terapi", ic: "obat", m: [15, 30, 60, 120], jeda: false },
	{ id: "urin", t: "Monitoring urine", ic: "ginjal", m: [60, 120, 180], jeda: false }, { id: "cairan", t: "Monitoring cairan", ic: "infus", m: [60, 120, 240], jeda: false }, { id: "obs", t: "Observasi pasien", ic: "bed", m: [15, 30, 60, 120], jeda: false }, { id: "tugas", t: "Pengingat tugas", ic: "kuis", m: [10, 30, 60, 120], jeda: true }, { id: "bebas", t: "Timer bebas", ic: "jamklinis", m: [1, 5, 10, 20], jeda: true },
];
export const jenisT = (id: string) => JENIS.find((j) => j.id === id) ?? JENIS[JENIS.length - 1];
export interface Baru { judul?: string; jenis?: string; pid?: string; menit?: number; jatuh?: number; pri?: Pri; ulang?: number; sampai?: number; kali?: number; catatan?: string; pic?: string; sumber?: string; stopwatch?: boolean }
export function buat(o: Baru, id: string, kini: number): Tm { const j = jenisT(o.jenis ?? "bebas"), due = o.stopwatch ? undefined : o.jatuh ?? kini + Math.max(0, o.menit ?? 15) * 6e4; return { id, patientId: o.pid || undefined, title: o.judul?.trim() || (o.stopwatch ? "Stopwatch" : j.t), jenis: j.id, createdAt: kini, startedAt: kini, dueAt: due, status: "jalan", priority: o.pri ?? 2, repeatRule: o.ulang && o.ulang > 0 && !o.stopwatch ? { tiap: o.ulang, sampai: o.sampai, sisa: o.kali } : undefined, notes: o.catatan?.trim() || undefined, sourceModule: o.sumber, pic: o.pic?.trim() || undefined, log: [{ t: kini, a: "buat" }] }; }
/** Sisa waktu (ms, negatif bila terlambat) atau lama berjalan untuk stopwatch. */
export function sisa(t: Tm, kini: number): number { if (t.dueAt === undefined) return t.status === "jeda" ? t.simpan ?? 0 : (t.completedAt ?? kini) - t.startedAt; return t.status === "jeda" ? t.simpan ?? 0 : t.dueAt - kini; }
export type Keadaan = "terlambat" | "segera" | "jalan" | "jeda" | "stopwatch" | "selesai" | "batal";
/** "segera" = kurang dari 5 menit atau 10% durasi awal (mana yang lebih kecil, minimal 30 detik). */
export function keadaan(t: Tm, kini: number): Keadaan { if (t.status === "selesai" || t.status === "batal") return t.status; if (t.status === "jeda") return "jeda"; if (t.dueAt === undefined) return "stopwatch"; const s = t.dueAt - kini; return s <= 0 ? "terlambat" : s <= Math.max(3e4, Math.min(3e5, (t.dueAt - t.startedAt) * .1)) ? "segera" : "jalan"; }
const L = (t: Tm, kini: number, a: Log["a"], c?: string): Log[] => [...t.log, { t: kini, a, ...(c ? { c } : {}) }];
export const jeda = (t: Tm, kini: number): Tm => (t.status !== "jalan" || (t.dueAt !== undefined && !jenisT(t.jenis).jeda) ? t : { ...t, status: "jeda", simpan: sisa(t, kini), log: L(t, kini, "jeda") });
export function lanjut(t: Tm, kini: number): Tm { if (t.status !== "jeda") return t; const s = t.simpan ?? 0; return { ...t, status: "jalan", simpan: undefined, notifiedAt: undefined, ...(t.dueAt === undefined ? { startedAt: kini - s } : { dueAt: kini + s }), log: L(t, kini, "lanjut") }; }
/** Tunda wajib menyebut alasan; jatuh tempo baru dihitung dari sekarang. */
export function tunda(t: Tm, kini: number, menit: number, alasan: string): Tm | null { if (t.dueAt === undefined || t.status !== "jalan" || !(menit > 0) || !alasan.trim()) return null; return { ...t, dueAt: kini + menit * 6e4, notifiedAt: undefined, log: L(t, kini, "tunda", `${menit} menit: ${alasan.trim()}`) }; }
export const ubahJatuh = (t: Tm, kini: number, due: number): Tm => ({ ...t, dueAt: due, notifiedAt: due > kini ? undefined : t.notifiedAt, log: L(t, kini, "ubah", new Date(due).toISOString()) });
export const batal = (t: Tm, kini: number, alasan = ""): Tm => ({ ...t, status: "batal", completedAt: kini, log: L(t, kini, "batal", alasan) });
/**
 * Selesaikan timer. Bila berulang, hasilkan putaran berikutnya pada kelipatan jadwal semula (bukan dari saat diselesaikan),
 * sehingga jadwal tidak bergeser; putaran yang sudah terlewat dihitung dan dicatat, tidak dibuat bertumpuk.
 */
export function selesai(t: Tm, kini: number, idBaru: string): { t: Tm; next?: Tm; lewat: number } {
	const s = t.dueAt === undefined ? (t.status === "jeda" ? t.simpan ?? 0 : kini - t.startedAt) : undefined, done: Tm = { ...t, status: "selesai", completedAt: kini, ...(s !== undefined ? { startedAt: kini - s } : {}), log: L(t, kini, "selesai") }, r = t.repeatRule; if (!r || t.dueAt === undefined) return { t: done, lewat: 0 };
	const st = r.tiap * 6e4; let d = t.dueAt + st, lewat = 0; if (d <= kini) { lewat = Math.floor((kini - d) / st) + 1; d += lewat * st; } const n = r.sisa === undefined ? undefined : r.sisa - 1 - lewat; if ((n !== undefined && n < 0) || (r.sampai !== undefined && d > r.sampai)) return { t: done, lewat };
	return { t: done, lewat, next: { ...t, id: idBaru, createdAt: kini, startedAt: kini, dueAt: d, completedAt: undefined, status: "jalan", simpan: undefined, notifiedAt: undefined, repeatRule: { ...r, sisa: n }, log: [{ t: kini, a: "buat", c: "ulangan" }, ...(lewat ? [{ t: kini, a: "terlewat" as const, c: `${lewat} kali` }] : [])] } };
}
/** Timer yang perlu diberitahukan sekarang. Timer prioritas tinggi diingatkan ulang tiap `ulangMnt` menit sampai ditangani. */
export const jatuhTempo = (T: Tm[], kini: number, ulangMnt = 5): Tm[] => T.filter((t) => t.status === "jalan" && t.dueAt !== undefined && t.dueAt <= kini && (t.notifiedAt === undefined || (t.priority === 1 && kini - t.notifiedAt >= ulangMnt * 6e4)));
/** Jeda (ms) sampai pemeriksaan berikutnya; dipakai setTimeout, bukan sebagai penghitung waktu. */
export function berikut(T: Tm[], kini: number): number | null { const D = T.filter((t) => t.status === "jalan" && t.dueAt !== undefined && t.notifiedAt === undefined).map((t) => t.dueAt! - kini); return D.length ? Math.max(0, Math.min(...D)) : null; }
/** "mm.dd" → 12:05 · 1:02:05 · terlambat diawali tanda minus oleh pemanggil. */
export function durasi(ms: number): string { const s = Math.floor(Math.abs(ms) / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), d = s % 60, z = (n: number) => String(n).padStart(2, "0"); return h ? `${h}:${z(m)}:${z(d)}` : `${z(m)}:${z(d)}`; }
/** Baca isian cepat: "GDS ulang 30m", "cek lab 2 jam", "ttv 1j 30m tiap". Mengembalikan judul, menit, dan apakah berulang. */
export function bacaCepat(s: string): { judul: string; menit?: number; ulang: boolean; jenis?: string } { let m = 0, j = s, ada = false; j = j.replace(/(\d+(?:[.,]\d+)?)\s*(jam|j|menit|mnt|m)\b/gi, (_x, n: string, u: string) => { const v = parseFloat(n.replace(",", ".")); m += /^j/i.test(u) ? v * 60 : v; ada = true; return " "; }); const ulang = /\b(tiap|setiap|berulang|ulangi)\b/i.test(j); j = j.replace(/\b(tiap|setiap|berulang|ulangi|dalam|lagi)\b/gi, " ").replace(/\s+/g, " ").trim(); const l = j.toLowerCase(), jenis = /\bgds|gula\b/.test(l) ? "gds" : /\blab|kalium|troponin|agd\b/.test(l) ? "lab" : /transfusi|prc/.test(l) ? "tf" : /\bttv|tanda vital|tensi\b/.test(l) ? "ttv" : /urin/.test(l) ? "urin" : /cairan|balans/.test(l) ? "cairan" : /observasi/.test(l) ? "obs" : undefined; return { judul: j, menit: ada ? Math.round(m * 100) / 100 : undefined, ulang, jenis }; }
