/**
 * Anatomy Lab — pengelola paket model.
 * Model ringan wajib ada satu kali; HD dan model perempuan hanya dipasang atas permintaan, dengan ukuran yang ditampilkan lebih dulu.
 * Setiap paket diperiksa strukturnya dan, bila berasal dari rilis yang sama, sidik jari SHA-256-nya, sebelum disimpan. Paket bisa dihapus dan dipasang lagi.
 */
import { Notice } from "obsidian";
import type { HubView } from "../hub-view";
import { checkSource, head, isFemale, isFemaleHD, isHD, setSource } from "../anat3d-store";
import { pakaiAnatomi } from "../paket-dasar";
import { downloadPack, importPack, packExists, packPath, PAKET_LAMA, readPack, ukuranPaket } from "../packs";
import { dsConfirm } from "../ui/ds";
import { disposeAnat3D } from "./mesin";
import { PAKET_DATA } from "./paket-data";

export type KP = "m" | "mhd" | "f" | "fhd";
export interface Paket { id: KP; f: string; n: string; d: string; b: number; sha: string; t: number; o: number }
export const PAKET = PAKET_DATA as unknown as Paket[];
export const paket = (id: KP) => PAKET.find((x) => x.id === id)!;
export const mb = (b: number) => `${(b / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} MB`;
export const jt = (t: number) => `${(t / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} juta segitiga`;
export interface StatusP { ada: boolean; ukur: number; /** paket versi sebelum 11.0 masih tersimpan */ lama: number; sibuk: boolean; pesan: string }
const KERJA = new Map<KP, string>(), dengar = new Set<() => void>();
export const saatPaket = (f: () => void) => { dengar.add(f); return () => { dengar.delete(f); }; };
const kabari = () => { for (const f of [...dengar]) f(); };
export async function statusPaket(h: HubView): Promise<Record<KP, StatusP>> {
	const O = {} as Record<KP, StatusP>; for (const p of PAKET) { const u = await ukuranPaket(h.plugin, p.f), l = PAKET_LAMA[p.f] ? await ukuranPaket(h.plugin, PAKET_LAMA[p.f]) : 0; O[p.id] = { ada: u > 0, ukur: u, lama: l, sibuk: KERJA.has(p.id), pesan: KERJA.get(p.id) ?? "" }; } return O;
}
async function sidik(b: Uint8Array): Promise<string> { try { const d = await crypto.subtle.digest("SHA-256", b.slice().buffer as ArrayBuffer); return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join(""); } catch { return ""; } }
/** Alasan paket ditolak, atau null bila sah. */
export function periksaPaket(id: KP, b: Uint8Array): string | null {
	const c = checkSource(b); if (!c.ok) return "berkasnya rusak atau bukan paket anatomi MedPro"; const p = id === "f" || id === "fhd", hd = id === "mhd" || id === "fhd"; if ((c.profile === "female") !== p) return p ? "bukan model perempuan" : "bukan model laki-laki"; if ((c.gen ?? 1) < 4) return "paketnya versi lama";
	if (hd !== ((c.tris ?? 0) > 2.2e6)) return hd ? "bukan model HD" : "bukan model ringan"; return b.length > 1e6 ? null : "berkasnya terpotong";
}
/** Model yang sedang dipakai. */
export const modelAktif = (): KP => (isFemale() ? (isFemaleHD() ? "fhd" : "f") : isHD() ? "mhd" : "m");
export const modelLama = () => (head().gen ?? 1) < 4;
/** Pasang satu paket. Tanpa `diam`, ukuran dan akibatnya ditanyakan dulu. */
export async function pasangPaket(h: HubView, id: KP, diam = false): Promise<boolean> {
	const p = paket(id); if (KERJA.has(id)) return false; if (!diam && !(await dsConfirm(h.contentEl, { title: `Unduh model ${p.n}?`, message: `Ukurannya ${mb(p.b)}, sekali saja. Setelah itu dipakai tanpa internet dan bisa dihapus kapan pun dari Pengelola model. ${id === "mhd" || id === "fhd" ? "Model HD memerlukan memori lebih besar; di HP lama model ringan lebih lancar." : p.d}`, confirm: `Unduh ${mb(p.b)}`, icon: "download" }))) return false;
	KERJA.set(id, `Mengunduh ${p.n}, ${mb(p.b)}`); kabari(); const b = await downloadPack(h.plugin, p.f, `model ${p.n} (${mb(p.b)})`, async (x, url) => { const g = periksaPaket(id, x); if (g) return g; if (url.includes(`/${h.plugin.manifest.version}/`) && x.length === p.b) { KERJA.set(id, "Memeriksa keutuhan berkas"); kabari(); const s = await sidik(x); if (s && s !== p.sha) return "sidik jari berkas tidak cocok"; } return null; }, (t) => { KERJA.set(id, t); kabari(); }); KERJA.delete(id);
	if (b && id === "m") { pakaiAnatomi(b); if (modelAktif() === "m") pakai(h, null); } if (b) new Notice(`Model ${p.n} terpasang.`); else new Notice(`Model ${p.n} belum bisa diunduh. Periksa internet, atau pasang dari berkas ${p.f}.`, 8000); kabari(); return !!b;
}
export function imporPaket(h: HubView, id: KP, selesai?: () => void) { importPack(h.plugin, paket(id).f, (b) => periksaPaket(id, b), (b) => { if (id === "m") { pakaiAnatomi(b); if (modelAktif() === "m") pakai(h, null); } new Notice(`Model ${paket(id).n} terpasang dari berkas.`); kabari(); selesai?.(); }); }
export async function hapusPaket(h: HubView, id: KP): Promise<boolean> {
	const p = paket(id), aktif = modelAktif() === id; if (!(await dsConfirm(h.contentEl, { title: `Hapus model ${p.n}?`, message: `Ruang ${mb(p.b)} dibebaskan. Kemajuan belajar, catatan, dan penanda Anda tidak ikut terhapus. Model ini bisa diunduh lagi kapan saja.`, confirm: "Hapus", danger: true }))) return false;
	for (const f of [p.f, PAKET_LAMA[p.f]]) try { if (f && (await packExists(h.plugin, f))) await h.plugin.app.vault.adapter.remove(packPath(h.plugin, f)); } catch { /* berkas sedang dipakai */ } if (aktif) pakai(h, null); new Notice(`Model ${p.n} dihapus.`); kabari(); return true;
}
export const jenisDiminta = (h: HubView): "m" | "f" => (h.plugin.data.settings.anatModel === "f" ? "f" : "m");
const hdDiminta = (h: HubView) => h.plugin.data.settings.anatHD !== false;
/** Ganti sumber model yang digambar. Mesin 3D dibuat ulang supaya memorinya lepas. */
function pakai(h: HubView, b: Uint8Array | null) { disposeAnat3D(); setSource(b); }
const TIDAK = new Set<string>();
/** Paket HD sebelum 11.0 memakai format lama tanpa penanda dan perlekatan; model ringan yang baru lebih rapi, jadi yang lama tidak dipakai lagi. */
async function baca(h: HubView, id: KP): Promise<Uint8Array | null> { const p = paket(id); if (!(await packExists(h.plugin, p.f))) return null; const b = await readPack(h.plugin, p.f); return b && !periksaPaket(id, b) ? b : (TIDAK.add(id), null); }
let muat: Promise<KP> | null = null;
/** Pastikan model yang diminta sudah dipakai. Bila paketnya belum ada, dipakai pilihan terdekat yang terpasang. Hasilnya model yang akhirnya aktif. */
export function pastikanModel(h: HubView): Promise<KP> {
	if (muat) return muat; muat = (async () => {
		const j = jenisDiminta(h), urut: KP[] = j === "f" ? (hdDiminta(h) ? ["fhd", "f", "m"] : ["f", "fhd", "m"]) : hdDiminta(h) ? ["mhd", "m"] : ["m"], kini = modelAktif();
		for (const id of urut) { if (id === kini) return id; if (id === "m") { pakai(h, null); return "m"; } if (TIDAK.has(id)) continue; const b = await baca(h, id); if (b) { pakai(h, b); return id; } } return kini;
	})().finally(() => { muat = null; }); return muat;
}
export async function gantiModel(h: HubView, o: { jenis?: "m" | "f"; hd?: boolean }): Promise<KP | null> {
	const s = h.plugin.data.settings, j = o.jenis ?? jenisDiminta(h), hd = o.hd ?? hdDiminta(h), id: KP = j === "f" ? (hd ? "fhd" : "f") : hd ? "mhd" : "m", st = await statusPaket(h);
	if (id !== "m" && !st[id].ada) { if (o.hd === undefined && hd && st[j === "f" ? "f" : "m"].ada) { /* jenis diganti dan HD-nya belum ada: cukup pakai yang ringan */ } else { const perlu: KP = o.hd === undefined && j === "f" ? "f" : id; if (!st[perlu].ada && !(await pasangPaket(h, perlu))) return null; TIDAK.delete(perlu); } }
	s.anatModel = j; if (o.hd !== undefined) s.anatHD = o.hd; h.plugin.requestSave(); return pastikanModel(h);
}
