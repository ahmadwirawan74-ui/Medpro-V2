/**
 * Surgical Skills Lab — satu tempat untuk riwayat, pengaturan, dan kemajuan latihan. Semua disimpan di laci belajar MedPro yang sama dengan modul lain;
 * XP dan buku kesalahan memakai pencatat bersama, jadi tidak ada sistem kemajuan kedua.
 */
import { catatJawab, gudang, simpan, type HubView } from "../f9/dasar";
import type { Bobot, Nilai } from "./inti/nilai";
import type { Rekaman } from "./inti/rekam";
import type { Skenario } from "./inti/luka";
import { ATUR, type AturSk, type ModeId } from "./atur";
import type { HasilSk, JedaSk } from "./ui/ruang";

export interface RiwSk { id: string; t: number; m: ModeId; tek: string; n: number; w: number; j: number; u: number; /** kelompok nilai dalam persen */ k: Partial<Record<keyof Bobot, number>>; /** butir terlemah */ l: string[]; sk: string; bn: string; /** pemain pada main bergantian */ p?: string; /** nilai mentah latihan dasar */ x?: number }
/** Ringkasan latihan yang dihentikan, cukup untuk membuka lagi sesi yang sama. */
export interface JedaD { t: number; judul: string; ke: number; dari: number; o: { mode: ModeId; tek: string; sk: Skenario; maks: number; benang: string; judul?: string; ket?: string; batas?: number; tugas?: string } }
export interface GSk { v: 1; atur: AturSk; R: RiwSk[]; /** hasil terbaik per teknik dan mode */ B: Record<string, number>; /** tahap jenjang yang sudah lulus: id latihan → nilai terbaik */ L: Record<string, number>; lencana: Record<string, number>; harian: Record<string, number>; minggu: Record<string, number>; tantang: Record<string, number>; simpul: Record<string, { n: number; b: number }>; bahan: Record<string, { n: number; b: number }>; pilih: { tek: string; bentuk: string; bahan: string; benang: string; maks: number; sulit: number; jarum?: string }; kasus: number; streak: boolean; /** latihan yang dihentikan sementara; keadaannya ada di berkas rekaman */ jeda?: JedaD; lama?: { tk: string; n: number; t: number }; pindah?: 1; pemain: string[] }
export const gSk = (h: HubView): GSk => { const g = gudang<GSk>(h, "belajar", "sk", () => ({ v: 1, atur: { ...ATUR }, R: [], B: {}, L: {}, lencana: {}, harian: {}, minggu: {}, tantang: {}, simpul: {}, bahan: {}, pilih: { tek: "putus", bentuk: "lurus", bahan: "kulit", benang: "nilon", maks: 3, sulit: 2 }, kasus: 0, streak: false, pemain: ["Pemain 1", "Pemain 2"] })); g.atur = { ...ATUR, ...g.atur }; return g; };
export const simpanSk = (h: HubView) => simpan(h);

/** Riwayat simulator jahit lama dibaca sekali dan dirangkum. Data lama tidak dihapus. */
export function pindahSk(h: HubView): boolean {
	const g = gSk(h); if (g.pindah) return false; const X = ((h.plugin.data.med as unknown as { x?: Record<string, unknown> })?.x ?? {}) as { f9_simulasi?: { jahit?: { tk?: string; J?: { g?: unknown[] }[] } }; f9_belajar?: { catatan?: { log?: { t: number; m: string; b: 0 | 1 }[] } } }, S = X.f9_simulasi?.jahit, B = X.f9_belajar?.catatan?.log?.filter((x) => x.m === "Simulator jahit") ?? []; const PT: Record<string, string> = { putus: "putus", jelujur: "jelujur", mv: "matrasv", mh: "matrash", sub: "sub" };
	if (S?.tk && PT[S.tk]) g.pilih.tek = PT[S.tk]; if (B.length || S?.J?.length) g.lama = { tk: PT[S?.tk ?? ""] ?? "putus", n: B.length, t: B[B.length - 1]?.t ?? 0 }; g.pindah = 1; simpanSk(h); return !!g.lama;
}
const kunciB = (m: string, tek: string) => `${m}|${tek}`;
export const terbaik = (h: HubView, m: string, tek: string): number | undefined => gSk(h).B[kunciB(m, tek)];
export const terakhir = (h: HubView, tek: string, m?: string): RiwSk | undefined => gSk(h).R.find((x) => x.tek === tek && (!m || x.m === m));
/** Penguasaan teknik 0..4 dari hasil nyata: jumlah latihan bernilai cukup dan hasil tanpa bantuan. */
export function mahir(h: HubView, tek: string): { n: number; b: number; tk: 0 | 1 | 2 | 3 | 4 } { const L = gSk(h).R.filter((x) => x.tek === tek && x.n > 0), b = L.reduce((a, x) => Math.max(a, x.n), 0), baik = L.filter((x) => x.n >= 75).length, uji = L.some((x) => x.n >= 80 && (x.m === "osce" || x.m === "buta" || x.m === "tantang" || x.m === "acak" || x.m === "harian")); return { n: L.length, b, tk: !L.length ? 0 : uji && baik >= 3 ? 4 : baik >= 3 ? 3 : baik ? 2 : 1 }; }
export const NAMA_MAHIR = ["Belum dicoba", "Mulai", "Berhasil", "Konsisten", "Teruji"];

export interface Catatan { lama?: number; terbaik?: number; xp: number; lencana: string[]; rekor: boolean }
/** Simpan satu hasil. XP diberikan sekali per hari untuk teknik dan mode yang sama supaya pengulangan tidak menggandakan XP. */
export function simpanHasil(h: HubView, x: HasilSk, o: { skor?: number; modul?: string; pemain?: string; tanpaXp?: boolean; judul: string; kode: string }): Catatan {
	const g = gSk(h), N = x.n, n = o.skor ?? N.total, k = kunciB(x.mode, x.tek), lama = g.R.find((r) => r.tek === x.tek && r.m === x.mode)?.n, tb = g.B[k], id = `${x.t.toString(36)}${Math.round(n)}`; if (g.R.some((r) => r.id === id)) return { xp: 0, lencana: [], rekor: false }; const hari = new Date(x.t).toDateString(), sudah = g.R.some((r) => r.tek === x.tek && r.m === x.mode && r.n >= 60 && new Date(r.t).toDateString() === hari);
	g.R.unshift({ id, t: x.t, m: x.mode, tek: x.tek, n: Math.round(n), w: Math.round(x.waktu), j: N.jahitan, u: x.urung, k: Object.fromEntries(N.kel.filter((q) => q.b).map((q) => [q.id, Math.round(q.n * 100)])), l: N.perbaiki.slice(0, 3).map((q) => q.id), sk: o.kode, bn: x.benang, ...(o.pemain ? { p: o.pemain } : {}) }); if (g.R.length > 400) g.R.length = 400; const rekor = n > 0 && (tb === undefined || n > tb); if (rekor) g.B[k] = Math.round(n);
	const lulus = n >= 60 && N.jahitan > 0, xp = o.tanpaXp || !lulus || sudah ? 0 : Math.round(8 + n / 10 + (rekor && tb !== undefined ? 4 : 0)), lemah = N.perbaiki[0]; if (!o.tanpaXp) catatJawab(h, { modul: "Surgical Skills Lab", topik: o.judul, benar: lulus, soal: `${o.judul}: ${lemah ? lemah.t.toLowerCase() : "latihan menjahit"}`, jawab: lemah ? lemah.ukur : `${n}`, kunci: lemah ? lemah.sasaran : "", bahas: lemah?.saran, detik: Math.round(x.waktu), xp }); else simpanSk(h); return { lama, terbaik: tb, xp, lencana: [], rekor };
}
/** Hasil ruang simpul dan kuis benang: memakai riwayat, XP, dan buku kesalahan yang sama. */
export function simpanLatihan(h: HubView, x: { tek: string; m: ModeId; t: number; n: number; waktu: number; judul: string; lulus?: number; sub?: string; lemah?: { t: string; ukur: string; saran: string } | null; u?: number; j?: number }): Catatan {
	const g = gSk(h), k = kunciB(x.sub ?? x.m, x.tek), lama = g.R.find((r) => r.tek === x.tek && (r.k as Record<string, unknown>).c === undefined)?.n, tb = g.B[k], hari = new Date(x.t).toDateString(), sudah = g.R.some((r) => r.tek === x.tek && r.n >= 60 && new Date(r.t).toDateString() === hari), n = Math.round(x.n); g.R.unshift({ id: `${x.t.toString(36)}${n}`, t: x.t, m: x.m, tek: x.tek, n, w: Math.round(x.waktu), j: x.j ?? 0, u: x.u ?? 0, k: {}, l: [], sk: "", bn: "" }); if (g.R.length > 400) g.R.length = 400; const rekor = n > 0 && (tb === undefined || n > tb); if (rekor) g.B[k] = n; const lulus = n >= (x.lulus ?? 60), xp = !lulus || sudah ? 0 : Math.round(6 + n / 12); catatJawab(h, { modul: "Surgical Skills Lab", topik: x.judul, benar: lulus, soal: `${x.judul}${x.lemah ? `: ${x.lemah.t.toLowerCase()}` : ""}`, jawab: x.lemah?.ukur ?? String(n), kunci: x.lemah?.saran ?? "", bahas: x.lemah?.saran, detik: Math.round(x.waktu), xp }); return { lama, terbaik: tb, xp, lencana: [], rekor };
}
export type { Nilai };

// ================================================================ rekaman terbaik
/** Rekaman disimpan sebagai berkas kecil di folder plugin, bukan di data utama, supaya data MedPro tetap ringan. */
const BERKAS = "sk-rekaman.json"; interface SimpanR { v: 1; R: Record<string, { n: number; t: number; r: Rekaman; sk: Skenario }>; J?: { t: number; j: JedaSk } } let CACHE: SimpanR | null = null;
const jalur = (h: HubView) => `${h.plugin.manifest.dir ?? `${h.app.vault.configDir}/plugins/${h.plugin.manifest.id}`}/${BERKAS}`;
export async function bacaRekaman(h: HubView): Promise<SimpanR> { if (CACHE) return CACHE; try { const a = h.app.vault.adapter, p = jalur(h); if (await a.exists(p)) { const x = JSON.parse(await a.read(p)) as SimpanR; if (x?.v === 1 && x.R) return (CACHE = x); } } catch { /* berkas rusak: mulai baru, riwayat nilai tetap ada */ } return (CACHE = { v: 1, R: {} }); }
/** Simpan rekaman bila lebih baik daripada yang lama. Paling banyak 24 rekaman. */
export async function simpanRekaman(h: HubView, kunci: string, x: { n: number; r: Rekaman; sk: Skenario }): Promise<void> { const C = await bacaRekaman(h), l = C.R[kunci]; if (l && l.n > x.n) return; if (JSON.stringify(x.r).length > 220_000) return; C.R[kunci] = { ...x, t: Date.now() }; const K = Object.entries(C.R).sort((a, b) => b[1].t - a[1].t); if (K.length > 24) for (const [k] of K.slice(24)) delete C.R[k]; try { await h.app.vault.adapter.write(jalur(h), JSON.stringify(C)); } catch { /* penyimpanan penuh atau terkunci: rekaman hanya tinggal di memori */ } }
/** Simpan atau hapus latihan yang dihentikan sementara. Hanya satu yang disimpan. */
export async function simpanJeda(h: HubView, d: JedaD | null, j: JedaSk | null): Promise<void> { const g = gSk(h), ada = !!g.jeda; /* ringkasannya langsung berlaku supaya halaman yang dibuka lagi sudah menampilkannya */ if (d && j) g.jeda = d; else delete g.jeda; const C = await bacaRekaman(h); if (d && j) C.J = { t: d.t, j }; else { if (!ada && !C.J) return; delete C.J; } simpanSk(h); try { await h.app.vault.adapter.write(jalur(h), JSON.stringify(C)); } catch { /* penyimpanan penuh atau terkunci */ } }
export async function bacaJeda(h: HubView): Promise<JedaSk | null> { const g = gSk(h), C = await bacaRekaman(h); return g.jeda && C.J && C.J.t === g.jeda.t ? C.J.j : null; }
