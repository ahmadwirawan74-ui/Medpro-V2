/**
 * MedPro 10.1 — memasukkan hasil alat ke draf CPPT tanpa meninggalkan draf itu.
 * Bila editor CPPT sedang terbuka, teks masuk tepat di posisi kursor terakhir. Bila tidak, teks masuk ke draf tersimpan milik pasien yang sama.
 */
import type { HubView } from "../hub-view";
import { ambilDraf, drafPasien, simpanDraf } from "../alur/draf";
import { docName } from "../f-common";
import { cppt, cpptOpenDraft, type CpptNote } from "../med-cppt";
import { dsToast } from "../ui/ds";
import { pidAktif } from "./pasien";
export type Bag = "s" | "o" | "a" | "p" | "instr";
export const NAMA_BAG: [Bag, string][] = [["s", "Subjektif"], ["o", "Objektif"], ["a", "Asesmen"], ["p", "Rencana"], ["instr", "Instruksi"]];
/** Kolom CPPT yang terakhir disentuh. Posisi kursornya tetap terbaca walau fokus sudah pindah ke panel. */
const AKHIR: { el: HTMLTextAreaElement | null } = { el: null };
export function pantauKolom(t: HTMLTextAreaElement, b: Bag) { t.dataset.b = b; const f = () => { AKHIR.el = t; }; t.addEventListener("focus", f); t.addEventListener("input", f); }
const kolom = (h: HubView, b: Bag): HTMLTextAreaElement | null => h.mainEl?.querySelector<HTMLTextAreaElement>(`textarea[data-b="${b}"]`) ?? null;
export interface Tujuan { pid: string; nid: string; hidup: boolean; b: Bag; /** ada posisi kursor yang bisa dipakai */ kursor: boolean; nama: string }
/** Ke mana hasil akan masuk sekarang; `null` bila belum ada pasien. `h` harus hub utama, bukan panel. */
export function tujuanSisip(h: HubView): Tujuan | null {
	const live = h.page === "medcppt" && !!kolom(h, "s"), pid = pidAktif(h), p = cppt(h).patients.find((x) => x.id === pid); if (!p) return null;
	if (live) { const e = AKHIR.el?.isConnected && h.mainEl.contains(AKHIR.el) ? AKHIR.el : null; return { pid, nid: "", hidup: true, b: (e?.dataset.b as Bag) ?? "o", kursor: !!e, nama: p.name }; } const d = drafPasien(h, pid)[0], b = d?.kur?.b as Bag | undefined; return { pid, nid: d?.nid ?? "", hidup: false, b: b ?? "o", kursor: !!b, nama: p.name };
}
/** Teks satu baris menyatu dengan kalimatnya; teks beberapa baris selalu mendapat baris sendiri. */
const rapikan = (v: string, i: number, t: string): string => { const a = v.slice(0, i), z = v.slice(i); if (t.includes("\n")) return (!a.trim() || /\n\s*$/.test(a) ? "" : "\n") + t + (!z.trim() || /^\s*\n/.test(z) ? "" : "\n"); const dp = !a || /\n$/.test(a) ? "" : /\s$/.test(a) ? "" : z.trim() ? " " : "\n"; return dp + t + (z && !/^\s/.test(z) ? " " : ""); };
/** Mengembalikan kalimat hasilnya, atau kosong bila gagal. */
export function sisipCppt(h: HubView, teks: string, b: Bag): string {
	const t = teks.trim(), T = tujuanSisip(h); if (!t || !T) return "";
	if (T.hidup) { const e = kolom(h, b); if (!e) return ""; let d: HTMLElement | null = e; while (d) { if (d instanceof HTMLDetailsElement) d.open = true; d = d.parentElement; } const pakai = AKHIR.el === e, i = pakai ? e.selectionStart : e.value.length, j = pakai ? e.selectionEnd : e.value.length, x = rapikan(e.value.slice(0, i) + e.value.slice(j), i, t), y = h.mainEl.scrollTop; e.setRangeText(x, i, j, "end"); e.dispatchEvent(new Event("input", { bubbles: true })); e.focus({ preventScroll: true }); h.mainEl.scrollTop = y; const r = e.getBoundingClientRect(), g = h.mainEl.getBoundingClientRect(); if (r.bottom < g.top + 60 || r.top > g.bottom - 40) e.scrollIntoView({ block: "center" }); e.addClass("mp-pd-kilat"); window.setTimeout(() => e.removeClass("mp-pd-kilat"), 1400); return "Dimasukkan ke draf yang sedang terbuka"; }
	const d = ambilDraf(h, T.pid, T.nid), n: CpptNote = d?.note ?? { id: "", pid: T.pid, t: Date.now(), s: "", o: "", a: "", p: "", instr: "", vit: {}, dx: [], by: docName(h) }, v = n[b] ?? "", k = d?.kur, i = k?.b === b ? Math.min(k.z, v.length) : v.length, x = rapikan(v, i, t); n[b] = v.slice(0, i) + x + v.slice(i); simpanDraf(h, T.pid, T.nid, n, k ? { ...k, ...(k.b === b ? { a: i + x.length, z: i + x.length } : {}) } : null); h.plugin.requestSave(); return d ? "Ditambahkan ke draf CPPT" : "Draf CPPT baru dibuat";
}
/** Dipasang panel cepat pada hub-nya: tombol "Simpan ke CPPT" di dalam panel menyisipkan, bukan berpindah halaman. */
export interface HubSisip { sisipkan?: (teks: string, b?: Bag) => void }
export function tanganiSisip(h: HubView, teks: string, b?: Bag): boolean { const f = (h as unknown as HubSisip).sisipkan; if (!f || !teks.trim()) return false; f(teks, b); return true; }
export function kabarSisip(h: HubView, s: string) { const T = tujuanSisip(h); dsToast(h.contentEl, s, { kind: "success", ...(T && !T.hidup ? { action: { label: "Buka draf", on: () => cpptOpenDraft(h, T.pid, T.nid) } } : {}) }); }
