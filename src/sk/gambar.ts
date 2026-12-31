/** Surgical Skills Lab — gambar kecil hasil render mesin simulator (teknik, simpul, benang), dikemas dalam satu berkas. */
import ISI from "./data/gambar.bin";
let H: Record<string, [number, number]> | null = null, awal = 0; const U = new Map<string, string>();
export function gambarSk(id: string): string { if (!H) { const n = new DataView(ISI.buffer, ISI.byteOffset, 4).getUint32(0, true); H = JSON.parse(new TextDecoder().decode(ISI.subarray(4, 4 + n))) as Record<string, [number, number]>; awal = 4 + n; } const q = H[id]; if (!q) return ""; let u = U.get(id); if (!u) { u = URL.createObjectURL(new Blob([ISI.slice(awal + q[0], awal + q[0] + q[1])], { type: "image/webp" })); U.set(id, u); } return u; }
export function pasangGambar(h: HTMLElement, id: string, alt = ""): HTMLImageElement | null { const u = gambarSk(id); if (!u) return null; const i = h.createEl("img", { attr: { alt, draggable: "false", decoding: "async" } }); i.src = u; return i; }
