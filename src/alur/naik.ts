/**
 * MedPro 11 — pembaruan data berversi.
 * Saat versi ini pertama kali membaca data versi lebih lama:
 *  1. berkas data yang lama disalin utuh ke `cadangan/` di folder plugin, sebelum penyimpanan pertama;
 *  2. langkah penyesuaian dijalankan berurutan. Semuanya hanya menambah, dan menjalankannya lagi tidak mengubah apa pun;
 *  3. pengguna bisa mencocokkan hasilnya pada salinan (salinan.ts) dan mengembalikan data ke keadaan sebelum pembaruan.
 * Modul ini dibaca saat Obsidian dibuka, jadi tidak mengimpor modul lain selain yang memang sudah dimuat.
 */
import { normalizePath } from "obsidian"; import type MedProPlugin from "../main"; import { med } from "../medis";
export const SKEMA = 11;
/** Satu pembaruan yang pernah terjadi pada data ini. */
export interface RiwN { dari: string; ke: string; sk: [number, number]; t: number; /** nama berkas cadangan; kosong bila gagal ditulis */ berkas: string; bita: number; langkah: string[]; galat?: string; balik?: number }
interface Sk { v: number; st?: "menunggu" | "setuju"; riw: RiwN[] }
type Obj = Record<string, unknown>; interface DataL { med?: Obj; favPages?: unknown }
const xs = (p: MedProPlugin): Sk => { const m = med(p) as unknown as { x?: Obj }, x = (m.x ??= {}), s = x.skema as Sk | undefined; if (s && typeof s === "object" && Array.isArray(s.riw)) return s; return (x.skema = { v: 0, riw: [] }) as Sk; };
export const dirCadangan = (p: MedProPlugin) => normalizePath(`${p.manifest.dir ?? `.obsidian/plugins/${p.manifest.id}`}/cadangan`);
/** Penyesuaian tiap skema. Syaratnya: hanya mengisi yang belum ada, tidak menghapus, dan aman dijalankan berulang. */
export const LANGKAH: { v: number; n: string; f: (d: DataL) => void }[] = [
	{ v: 11, n: "Wadah data baru disiapkan tanpa menyentuh catatan lama", f: (d) => { const m = (d.med ??= {}), x = (m.x ??= {}) as Obj; if (!x || typeof x !== "object") m.x = {}; } },
	{ v: 11, n: "Halaman favorit yang tercatat dua kali disatukan", f: (d) => { if (Array.isArray(d.favPages)) d.favPages = [...new Set(d.favPages)]; } },
];
/** Jalankan penyesuaian yang belum pernah dijalankan pada data ini. */
export function sesuaikan(d: DataL, dari: number): string[] { const L: string[] = []; for (const q of LANGKAH) if (q.v > dari) { q.f(d); L.push(q.n); } return L; }

let TUNGGU: Promise<void> | null = null;
/** Penyimpanan pertama menunggu cadangannya selesai ditulis. */
export const siapSimpan = (): Promise<void> | null => TUNGGU;
const versiN = (v: string) => (/^\d+(\.\d+)*/.exec(v)?.[0] ?? "lama").replace(/[^\d.]/g, "");
/** Dipanggil sekali saat plugin dimuat, sebelum apa pun disimpan. `mentah` adalah teks berkas data apa adanya. */
export function naikkanSkema(p: MedProPlugin, raw: { version?: string; med?: Obj } | null, mentah: string | null): void {
	const s = xs(p); if (!raw?.med || !mentah) { s.v = Math.max(s.v, SKEMA); return; } const lama = (raw.med.x as Obj | undefined)?.skema as Sk | undefined, sv = lama?.v ?? 0; if (sv >= SKEMA) return;
	const dari = String(raw.version ?? "sebelum 10"), r: RiwN = { dari, ke: p.manifest.version, sk: [sv, SKEMA], t: Date.now(), berkas: "", bita: mentah.length, langkah: [] }; s.riw.push(r); if (s.riw.length > 12) s.riw.splice(0, s.riw.length - 12); s.st = "menunggu";
	TUNGGU = (async () => {
		try { const A = p.app.vault.adapter, dir = dirCadangan(p); if (!(await A.exists(dir))) await A.mkdir(dir); let f = `sebelum-${versiN(p.manifest.version)}-dari-${versiN(dari)}.json`; for (let n = 2; await A.exists(`${dir}/${f}`); n++) { if ((await A.read(`${dir}/${f}`)) === mentah) break; f = `sebelum-${versiN(p.manifest.version)}-dari-${versiN(dari)}-${n}.json`; } if (!(await A.exists(`${dir}/${f}`))) await A.write(`${dir}/${f}`, mentah); if ((await A.read(`${dir}/${f}`)).length !== mentah.length) throw new Error("ukuran cadangan tidak sama dengan data asli"); r.berkas = f; }
		catch (e) { r.galat = (e as Error).message; console.error("MedPro: cadangan sebelum pembaruan gagal ditulis", e); }
	})(); r.langkah = sesuaikan(p.data as unknown as DataL, sv); s.v = SKEMA;
}
export const riwayatNaik = (p: MedProPlugin): RiwN[] => [...xs(p).riw].reverse();
export const naikKini = (p: MedProPlugin): RiwN | null => (xs(p).st === "menunggu" ? xs(p).riw[xs(p).riw.length - 1] ?? null : null);
export function setujuiNaik(p: MedProPlugin) { const s = xs(p); if (s.st) { s.st = "setuju"; p.requestSave(); } }
export interface Cad { f: string; t: number; bita: number; r?: RiwN }
/** Cadangan pembaruan yang ada di folder plugin. */
export async function daftarCadangan(p: MedProPlugin): Promise<Cad[]> { const A = p.app.vault.adapter, dir = dirCadangan(p), L: Cad[] = []; try { if (!(await A.exists(dir))) return L; for (const q of (await A.list(dir)).files) { const f = q.slice(q.lastIndexOf("/") + 1); if (!/^sebelum-.*\.json$/.test(f)) continue; const s = await A.stat(q); L.push({ f, t: s?.mtime ?? 0, bita: s?.size ?? 0, r: xs(p).riw.find((x) => x.berkas === f) }); } } catch (e) { console.warn("MedPro: folder cadangan tidak terbaca", e); } return L.sort((a, b) => b.t - a.t); }
/**
 * Kembalikan data ke satu cadangan. Data yang sekarang disimpan dulu sebagai berkas tersendiri, jadi langkah ini pun bisa dibatalkan.
 * Mengembalikan nama berkas pengamannya.
 */
export async function kembalikan(p: MedProPlugin, f: string): Promise<string> {
	const A = p.app.vault.adapter, dir = dirCadangan(p), d = JSON.parse(await A.read(`${dir}/${f}`)) as Obj; if (!d || typeof d !== "object" || !d.med) throw new Error("berkas ini bukan data MedPro");
	await p.saveNow(); const w = new Date(), z = (n: number) => String(n).padStart(2, "0"); let aman = `sebelum-kembali-${w.getFullYear()}${z(w.getMonth() + 1)}${z(w.getDate())}-${z(w.getHours())}${z(w.getMinutes())}.json`; for (let n = 2; await A.exists(`${dir}/${aman}`); n++) aman = aman.replace(/(-\d+)?\.json$/, (m, q) => (n > 2 && q ? `-${n}.json` : m.replace(".json", `-${n}.json`)));
	await A.write(`${dir}/${aman}`, JSON.stringify(p.data)); const D = p.data as unknown as Obj; for (const k of Object.keys(D)) delete D[k]; Object.assign(D, d); const s = xs(p); s.v = SKEMA; s.st = undefined; const r = s.riw.find((x) => x.berkas === f); if (r) r.balik = Date.now(); else s.riw.push({ dari: String(d.version ?? ""), ke: p.manifest.version, sk: [0, SKEMA], t: Date.now(), berkas: f, bita: 0, langkah: [], balik: Date.now() });
	await p.saveNow(); return aman;
}
