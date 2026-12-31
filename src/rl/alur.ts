/**
 * MedPro 12 — alur belajar satu penyakit: alat, citra, lalu stasiun OSCE. Nilai tiap langkah tetap terpisah dan posisinya tersimpan,
 * jadi menutup aplikasi di tengah jalan tidak mengulang dari awal.
 */
import { gRL, simpanRL } from "./inti";
import { kecil, btn, icon, type HubView } from "./dasar";
import { keDz, namaDz } from "./buka";
import { bukaOsceId, stasiunPenyakit } from "./stasiun";
export type LangkahA = "alat" | "citra" | "osce"; export const NAMA_LA: Record<LangkahA, [string, string]> = { alat: ["Alat", "briefcase-medical"], citra: ["Citra", "scan"], osce: ["Stasiun", "clipboard-check"] };
export interface AlurB { dz: string; t: number; L: LangkahA[]; s: Partial<Record<LangkahA, { n: number; b: number; id: string; t: number }>>; usai?: number }
export const alurKini = (h: HubView): AlurB | undefined => gRL(h).milik.alur as AlurB | undefined;
export const berikutA = (a: AlurB): LangkahA | undefined => a.L.find((x) => !a.s[x]);
export function mulaiAlur(h: HubView, dz: string, L: LangkahA[]) { gRL(h).milik.alur = { dz, t: Date.now(), L, s: {} } satisfies AlurB; simpanRL(h); jalanA(h); }
/** Buka langkah berikutnya, atau kembali ke materi bila semua selesai. */
export function jalanA(h: HubView) { const a = alurKini(h); if (!a) return; const l = berikutA(a), asal = { p: "medpenyakit" as const, t: `Kembali ke ${namaDz(a.dz)}`, dz: a.dz }; if (!l) { keDz(h, a.dz); return; } if (l === "alat") void Promise.all([import("../il/pintu"), import("../il/katalog")]).then(([p, k]) => p.latihAlat(h, urutAlat(k.alatPenyakit(a.dz)).slice(0, 3).map((x) => x.id), `Alat pada ${kecil(namaDz(a.dz))}`, asal)); else if (l === "citra") void import("../rad/mulai").then((m) => m.latihPenyakit(h, a.dz, asal)); else bukaOsceId(h, stasiunPenyakit(a.dz)?.id); }
/** Alat pemeriksaan lebih dulu, lalu alat tindakan; yang punya model 3D didahulukan. */
export const urutAlat = <T extends { kel: string; tiga: boolean }>(L: T[]): T[] => [...L].sort((a, b) => Number(b.tiga) - Number(a.tiga) || Number(b.kel === "pf") - Number(a.kel === "pf"));
/** Catat hasil satu langkah. Sesi yang sama tidak dihitung dua kali. */
export function catatA(h: HubView, l: LangkahA, dz: string | undefined, r: { n: number; b: number; id: string }) { const a = alurKini(h); if (!a || !dz || a.dz !== dz || !a.L.includes(l) || a.s[l]?.id === r.id) return; a.s[l] = { ...r, t: Date.now() }; if (!berikutA(a)) a.usai ??= Date.now(); simpanRL(h); }
/** Bilah langkah pada ringkasan sesi: hasil yang sudah ada dan tombol ke langkah berikutnya. */
export function bilahAlur(h: HubView, el: HTMLElement, dz?: string) {
	const a = alurKini(h); if (!a || !dz || a.dz !== dz) return; const w = el.createDiv({ cls: "mp-rl-al", attr: { role: "group", "aria-label": `Alur belajar ${namaDz(a.dz)}` } }), l = berikutA(a); w.createEl("b", { text: `Alur ${kecil(namaDz(a.dz))}` }); const g = w.createDiv("g"); a.L.forEach((x, i) => { const s = a.s[x], d = g.createDiv(`l${s ? " is-ok" : l === x ? " is-kn" : ""}`); icon(d, s ? "check" : NAMA_LA[x][1], 15); d.createSpan({ text: NAMA_LA[x][0] }); if (s) d.createEl("small", { text: `${s.b} dari ${s.n}` }); if (i < a.L.length - 1) icon(g, "chevron-right", 14); });
	if (l) btn(w, `Lanjut: ${kecil(NAMA_LA[l][0])}`, "arrow-right", () => jalanA(h), "primary", { sm: true }); else btn(w, "Kembali ke materi", "book-open", () => keDz(h, a.dz), "primary", { sm: true }); if (a.usai) w.createEl("small", { cls: "k", text: `Selesai. Nilai alat, citra, dan stasiun tidak digabung karena mengukur hal yang berbeda.` });
}
