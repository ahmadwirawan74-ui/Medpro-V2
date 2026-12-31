/**
 * Alat Medis — gambar kecil alat: potret model 3D yang dibuat saat plugin dirakit, atau gambar vektor lama untuk alat yang belum punya model.
 * Alamat gambar berupa blob acak, jadi nama alat tidak bocor pada soal.
 */
import { svgAlat, SEMUA_ALAT } from "../f9/instrumen";
import MINI from "./data/mini.bin";
import { MODEL_ID, alat } from "./katalog";
let IX: Record<string, [number, number]> | null = null, mulai = 0; const U = new Map<string, string>();
const indeks = () => { if (!IX) { const n = new DataView(MINI.buffer, MINI.byteOffset).getUint32(4, true); IX = JSON.parse(new TextDecoder().decode(MINI.subarray(8, 8 + n))) as Record<string, [number, number]>; mulai = 8 + n; } return IX; };
export const adaPotret = (id: string) => id !== "gips" && !!indeks()[MODEL_ID[id] ?? id];
/** Alamat potret kecil; kosong bila tidak ada. */
export function urlAlat(id: string): string { if (id === "gips") return ""; const k = MODEL_ID[id] ?? id, x = indeks()[k]; if (!x) return ""; let u = U.get(k); if (!u) { u = URL.createObjectURL(new Blob([MINI.slice(mulai + x[0], mulai + x[0] + x[1])], { type: "image/webp" })); U.set(k, u); } return u; }
/** Pasang gambar alat. Teks alternatif kosong kecuali diminta, supaya kuis tidak membocorkan nama. */
export function gbrAlat(h: HTMLElement, id: string, cls = "", alt = ""): HTMLElement {
	const w = h.createSpan({ cls: `mp-il-g ${cls}`.trim() }), u = urlAlat(id); if (u) { const i = w.createEl("img", { attr: { alt, draggable: "false", loading: "lazy", decoding: "async" } }); i.src = u; return w; }
	const s = alat(id)?.set; if (s) { w.addClass("is-set"); for (const x of s.slice(0, 4)) { const i = w.createEl("img", { attr: { alt: "", draggable: "false" } }); i.src = urlAlat(x); } return w; }
	if (SEMUA_ALAT.includes(id)) { w.addClass("is-2d"); w.innerHTML = svgAlat(id, .3, -24); w.querySelectorAll("title,desc").forEach((x) => x.remove()); } return w;
}
export const lepasPotret = () => { for (const u of U.values()) URL.revokeObjectURL(u); U.clear(); };
