/**
 * Radiologi — paket citra: membaca berkas `MPRAD1`, membuka gambar dan volume saat diperlukan, serta memasang, memeriksa, dan menghapus paket.
 * Menghapus paket hanya menghapus berkas gambar; progres, catatan, dan kartu tidak tersentuh.
 */
import MULA from "./data/mula.bin";
import INFO from "./data/paket-info.json";
import { downloadPack, importPack, packExists, readPack, removePack } from "../packs";
import { dsToast, type HubView } from "../rl/dasar";

export type IdPaket = "mula" | "inti" | "lanjut";
export interface InfoPaket { id: Exclude<IdPaket, "mula">; f: string; n: string; d: string; b: number; sha: string }
const I = INFO as Record<IdPaket, { b: number; sha: string; n: number }>;
export const PAKET_R: InfoPaket[] = [
	{ id: "inti", f: "medpro-radiologi.bin", n: "Citra inti", d: "Foto toraks asli, CT kepala, dan USG paru", b: I.inti.b, sha: I.inti.sha },
	{ id: "lanjut", f: "medpro-radiologi-lanjut.bin", n: "CT dan MRI lanjutan", d: "CT perut berkontras dan MRI otak berseri", b: I.lanjut.b, sha: I.lanjut.sha },
];
interface Butir { id: string; j: "gb" | "vol" | "sine"; w?: number; h?: number; n?: [number, number, number]; mm?: [number, number, number]; hu?: number; fps?: number; o: [number, number][] }
interface Isi { H: { id: string; versi: string; lengkung?: { hu: number[]; kode: number[] }; butir: Butir[] }; B: Uint8Array; awal: number; M: Map<string, Butir> }
const P = new Map<IdPaket, Isi>(); const TANDA = "MPRAD1\n";
export function bukaIsi(b: Uint8Array): Isi {
	for (let i = 0; i < 7; i++) if (b[i] !== TANDA.charCodeAt(i)) throw new Error("Berkas ini bukan paket Radiologi MedPro"); const n = b[7] | (b[8] << 8) | (b[9] << 16) | (b[10] << 24); if (n <= 0 || 11 + n > b.length) throw new Error("Paket terpotong");
	const H = JSON.parse(new TextDecoder().decode(b.subarray(11, 11 + n))) as Isi["H"], awal = 11 + n; let akhir = 0; for (const x of H.butir) for (const [o, l] of x.o) akhir = Math.max(akhir, o + l); if (awal + akhir > b.length) throw new Error("Paket terpotong"); return { H, B: b, awal, M: new Map(H.butir.map((x) => [x.id, x])) };
}
const mula = () => { let q = P.get("mula"); if (!q) P.set("mula", (q = bukaIsi(MULA as unknown as Uint8Array))); return q; };
const STAT = new Map<Exclude<IdPaket, "mula">, boolean>(); let cek: Promise<void> | null = null;
/** Baca paket yang sudah terpasang. Tidak pernah mengunduh. */
export function siapkanPaket(h: HubView): Promise<void> {
	return (cek ??= (async () => { for (const p of PAKET_R) { if (P.has(p.id)) continue; try { const b = (await packExists(h.plugin, p.f)) ? await readPack(h.plugin, p.f) : null; if (b) P.set(p.id, bukaIsi(b)); STAT.set(p.id, !!b); } catch (e) { console.warn("MedPro radiologi:", p.f, e); STAT.set(p.id, false); } } })());
}
export const terpasang = (id: IdPaket) => id === "mula" || P.has(id);
/** Lepaskan salinan paket dari memori saat halaman radiologi ditutup; berkasnya tetap ada. */
export function lepasPaket() { for (const p of PAKET_R) P.delete(p.id); cek = null; }
const cariB = (id: string): [Isi, Butir] | null => { for (const k of ["inti", "lanjut", "mula"] as IdPaket[]) { const q = k === "mula" ? mula() : P.get(k), b = q?.M.get(id); if (q && b) return [q, b]; } return null; };
export const adaButirR = (id: string) => !!cariB(id);
export const paketButir = (id: string): IdPaket => (/^[pm]/.test(id) ? "lanjut" : mula().M.has(id) ? "mula" : "inti");

// ---------------------------------------------------------------- membuka gambar
async function bitmap(b: Uint8Array): Promise<ImageBitmap | HTMLImageElement> {
	const B = new Blob([b as BlobPart], { type: "image/webp" }); if (typeof createImageBitmap === "function") try { return await createImageBitmap(B, { colorSpaceConversion: "none", premultiplyAlpha: "none" }); } catch { /* peranti lama: pakai elemen gambar */ }
	return new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(B); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error("Gambar dalam paket rusak")); }; i.src = u; });
}
let cv: HTMLCanvasElement | null = null;
/** Nilai abu-abu 8 bit dari satu gumpalan WebP. */
async function abu(b: Uint8Array, w: number, h: number, ke: Uint8Array, dari = 0) {
	const m = await bitmap(b); cv ??= document.createElement("canvas"); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext("2d", { willReadFrequently: true })!; g.globalCompositeOperation = "copy"; g.drawImage(m as CanvasImageSource, 0, 0); if ("close" in m) m.close(); const d = g.getImageData(0, 0, w, h).data; for (let i = 0, j = dari; i < d.length; i += 4, j++) ke[j] = d[i];
}
const potong = (q: Isi, [o, l]: [number, number]) => q.B.subarray(q.awal + o, q.awal + o + l);
export interface GambarR { w: number; h: number; n: number; fps?: number; px: Uint8Array }
/** Foto tunggal atau rangkaian bingkai. */
export async function ambilGambar(id: string): Promise<GambarR> { const c = cariB(id); if (!c) throw new Error("Paket citra untuk kasus ini belum terpasang"); const [q, b] = c, w = b.w!, h = b.h!, px = new Uint8Array(w * h * b.o.length); for (let i = 0; i < b.o.length; i++) await abu(potong(q, b.o[i]), w, h, px, i * w * h); return { w, h, n: b.o.length, fps: b.fps, px }; }
export interface VolR { n: [number, number, number]; mm: [number, number, number]; /** nilai: HU bila `hu`, selain itu 0..255 */ v: Int16Array; hu: boolean }
/** Volume penuh; `maju` dipanggil 0..1. */
export async function ambilVolume(id: string, maju?: (f: number) => void): Promise<VolR> {
	const c = cariB(id); if (!c) throw new Error("Paket citra untuk kasus ini belum terpasang"); const [q, b] = c, [w, h, n] = b.n!, T = new Int16Array(256), L = q.H.lengkung; for (let i = 0; i < 256; i++) { if (!b.hu || !L) { T[i] = i; continue; } let k = 1; while (k < L.kode.length - 1 && i > L.kode[k]) k++; const f = (i - L.kode[k - 1]) / (L.kode[k] - L.kode[k - 1]); T[i] = Math.round(L.hu[k - 1] + f * (L.hu[k] - L.hu[k - 1])); }
	const v = new Int16Array(w * h * n), s = new Uint8Array(w * h); for (let i = 0; i < n; i++) { await abu(potong(q, b.o[i]), w, h, s); for (let j = 0, k = i * w * h; j < s.length; j++, k++) v[k] = T[s[j]]; if (maju && i % 4 === 3) { maju((i + 1) / n); await new Promise((r) => window.setTimeout(r)); } } return { n: [w, h, n], mm: b.mm!, v, hu: !!b.hu };
}

// ---------------------------------------------------------------- memasang dan menghapus
export const mbR = (b: number) => `${(b / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} MB`;
async function periksa(p: InfoPaket, b: Uint8Array): Promise<string | null> {
	try { bukaIsi(b); } catch (e) { return (e as Error).message; } try { const s = [...new Uint8Array(await crypto.subtle.digest("SHA-256", b as BufferSource))].map((x) => x.toString(16).padStart(2, "0")).join(""); if (s !== p.sha) return "Sidik berkas tidak cocok dengan rilis ini"; } catch { /* crypto.subtle tidak ada: pemeriksaan struktur sudah cukup menolak berkas terpotong */ } return null;
}
export async function pasangR(h: HubView, p: InfoPaket, kabar?: (t: string) => void): Promise<boolean> { const b = await downloadPack(h.plugin, p.f, `Radiologi: ${p.n}`, (x) => periksa(p, x), kabar); if (!b) return false; P.set(p.id, bukaIsi(b)); STAT.set(p.id, true); return true; }
export function imporR(h: HubView, p: InfoPaket, usai: () => void) { importPack(h.plugin, p.f, (b) => { try { bukaIsi(b); return b.length === p.b ? null : "Ukuran berkas berbeda dari paket versi ini"; } catch (e) { return (e as Error).message; } }, (b) => { P.set(p.id, bukaIsi(b)); STAT.set(p.id, true); dsToast(h.contentEl, `${p.n} terpasang`, { kind: "success" }); usai(); }); }
export async function hapusR(h: HubView, p: InfoPaket) { await removePack(h.plugin, p.f); P.delete(p.id); STAT.set(p.id, false); }
