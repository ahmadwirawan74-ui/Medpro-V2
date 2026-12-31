/**
 * MedPro 11.0 — butir kuesioner yang jujur: belum dijawab tidak sama dengan "Tidak". Dipakai skrining jiwa dan geriatri.
 * Dulu butir yang belum disentuh tampil dan tercatat sebagai "Tidak", 0, atau nilai tertinggi, sehingga skor bisa masuk CPPT tanpa pernah ditanyakan.
 */
import { Notice } from "obsidian";
import type { HubView } from "../hub-view";
import { addCpptNote } from "../f-common";
import { btn } from "../kit";
import { dsConfirm } from "./ds";

/** Satu pertanyaan dengan dua jawaban. Mengetuk jawaban yang sama sekali lagi mengosongkannya. */
export function jawab2(h: HTMLElement, o: { no?: number; q: string; v: boolean | undefined; ya?: string; tidak?: string; on: (v: boolean | undefined) => void }): HTMLElement {
	const r = h.createDiv("mp-yn is-dua"); if (o.no) r.createSpan({ cls: "mp-yn-n", text: String(o.no) }); r.createSpan({ cls: "mp-grow", text: o.q }); const g = r.createSpan({ cls: "mp-yn-p", attr: { role: "group", "aria-label": o.q } }); let v = o.v;
	const B = ([[true, o.ya ?? "Ya"], [false, o.tidak ?? "Tidak"]] as const).map(([n, t]) => { const b = g.createEl("button", { text: t, attr: { type: "button" } }); b.onclick = () => { v = v === n ? undefined : n; segar(); o.on(v); }; return [n, b] as const; }), segar = () => { r.toggleClass("is-on", v === true); for (const [n, b] of B) { b.toggleClass("is-on", v === n); b.setAttr("aria-pressed", String(v === n)); } }; segar(); return r;
}
/** Berapa butir yang sudah dijawab. */
export const terjawab = (r: Record<string | number, unknown>, k: (string | number)[]) => k.filter((x) => r[x] !== undefined).length;
/** Tombol catat ke CPPT yang tahu berapa butir belum dijawab, dan tidak pernah mencatat skor yang belum ada isinya. */
export function catatSkor(hub: HubView, h: HTMLElement, o: { pid: () => string; n: () => number; dari: number; teks: () => string; gaya?: "primary" | "soft" }): void {
	const r = h.createDiv("mp-k-row"); btn(r, "Simpan ke CPPT", "clipboard-plus", () => void (async () => {
		const n = o.n(); if (!n) { new Notice("Belum ada butir yang dijawab."); return; }
		if (n < o.dari && !(await dsConfirm(hub.contentEl, { title: `${o.dari - n} butir belum dijawab`, message: `Catatan akan menyebut baru ${n} dari ${o.dari} butir yang dinilai. Skor yang belum lengkap tidak dikelompokkan.`, confirm: "Catat yang ada" }))) return;
		addCpptNote(hub, o.pid(), { o: o.teks() + (n < o.dari ? ` Belum lengkap: ${n} dari ${o.dari} butir dinilai.` : "") });
	})(), o.gaya ?? "primary");
}
