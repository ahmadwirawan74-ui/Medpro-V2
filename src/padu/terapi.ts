/**
 * MedPro 10.1 — obat dan resep satu pasien. Daftar obat aktif disusun dari resep yang tersimpan, bukan salinan;
 * menghentikan obat hanya menambah catatan henti dengan alasan dan waktu, resepnya sendiri tidak berubah.
 */
import type { HubView } from "../hub-view";
import { saya } from "../alur/inti";
import { allergyHits, cppt, noAllergy } from "../med-cppt";
import type { Drug } from "../med-data";
import { checkIx, type IxHit } from "../med-engine";
import { store } from "../kit";
import { allDrugs } from "../medis";
import { isEmptyDraft, parkAndNew } from "../rx/drafts";
import { addDx, cloneLines, ctxOf, fillFromActive, layLine, lineOut, rxs, sv, type Hist, type PLine } from "../rx-pro";
import { dxKerja } from "./bahan";
import { dariHist } from "./dampak";
import { pakaiPasien } from "./pasien";
import { siar } from "./peristiwa";
export interface Henti { t: number; oleh: string; alasan: string }
export interface ObatA { id: string; n: string; d?: string; aturan: string; mulai: number; habis?: number; st: "aktif" | "habis" | "henti"; henti?: Henti; rx: Hist; l: PLine }
const dt = (h: HubView) => store<{ henti: Record<string, Henti> }>(h, "terapi101", () => ({ henti: {} }));
const kunci = (r: Hist, l: PLine) => `${r.id}|${l.k}`;
export const resepP = (h: HubView, pid: string): Hist[] => rxs(h).hist.filter((r) => r.pid === pid).sort((a, b) => b.t - a.t);
/** Obat dari resep tersimpan. Obat yang sama pada resep yang lebih baru menggantikan yang lama. Yang masa pakainya sudah lewat tetap terlihat, tetapi tidak dihitung aktif. */
export function daftarObat(h: HubView, pid: string): ObatA[] {
	const H = dt(h).henti, out: ObatA[] = [], ada = new Set<string>(); for (const r of resepP(h, pid)) { if (Date.now() - r.t > 365 * 864e5) break; const c = ctxOf(h, dariHist(r)); for (const l of r.lines) { const k = l.d || l.name.toLowerCase(); if (ada.has(k)) continue; ada.add(k); let aturan = l.s ?? ""; try { aturan = layLine(lineOut(h, l, c)); } catch { /* obat lama yang sudah tidak ada di database */ } const id = kunci(r, l), z = l.days > 0 ? r.t + l.days * 864e5 : r.t + 30 * 864e5, q = H[id]; out.push({ id, n: l.name, d: l.d, aturan, mulai: r.t, habis: l.days > 0 ? z : undefined, st: q ? "henti" : Date.now() > z ? "habis" : "aktif", henti: q, rx: r, l }); } } return out;
}
export const obatAktif = (h: HubView, pid: string): ObatA[] => daftarObat(h, pid).filter((o) => o.st === "aktif");
export function hentikan(h: HubView, pid: string, o: ObatA, alasan: string): string { if (!alasan.trim()) return "Tulis alasan penghentian."; dt(h).henti[o.id] = { t: Date.now(), oleh: saya(h), alasan: alasan.trim() }; h.plugin.requestSave(); siar("prescription:updated", { pid, vid: "", id: o.rx.id }); return ""; }
export function lanjutkanObat(h: HubView, pid: string, o: ObatA) { delete dt(h).henti[o.id]; h.plugin.requestSave(); siar("prescription:updated", { pid, vid: "", id: o.rx.id }); }
export interface PeriksaO { ix: IxHit[]; ganda: string[]; alergi: string[]; /** obat yang tidak ada di database, jadi tidak dapat diperiksa */ buta: string[]; adaAlergi: boolean | null }
/** Pemeriksaan obat aktif memakai database dan aturan interaksi yang sama dengan resep. */
export function periksaObat(h: HubView, pid: string, L = obatAktif(h, pid)): PeriksaO { const p = cppt(h).patients.find((x) => x.id === pid), D = allDrugs(h.plugin), A = L.map((o) => D.find((d) => d.id === o.d)).filter((d): d is Drug => !!d), r = checkIx(A), al = p?.allergy?.trim() ?? ""; return { ix: r.hits, ganda: r.dupes.map((x) => `${x.label}: ${x.drugs.map((d) => d.name).join(" dan ")}`), alergi: al && !noAllergy(al) ? allergyHits(al, A) : [], buta: L.filter((o) => !o.d || !D.some((d) => d.id === o.d)).map((o) => o.n), adaAlergi: !al ? null : !noAllergy(al) }; }
/** Buka lembar resep untuk pasien ini dengan diagnosisnya. Tidak ada obat yang dimuat sendiri. */
export function tulisResep(h: HubView, pid: string) { pakaiPasien(h, pid, { diam: true }); const s = rxs(h); if (s.draft.pid !== pid && !isEmptyDraft(s.draft)) parkAndNew(h); fillFromActive(h, s.draft); s.draft.pid = pid; if (!s.draft.dx) for (const d of dxKerja(h, pid).slice(0, 3)) addDx(s.draft, { name: d.name, id: d.id ?? "", icd: d.icd }); s.tab = "tulis"; sv(h); h.navigate("medresep"); }
/** Salin resep lama menjadi draf baru. Dosis otomatis dihitung ulang dengan berat yang berlaku sekarang; yang ditulis sendiri tetap. */
export function salinResep(h: HubView, pid: string, r: Hist) { pakaiPasien(h, pid, { diam: true }); const s = rxs(h); parkAndNew(h); fillFromActive(h, s.draft); s.draft.pid = pid; s.draft.dx = r.dx; s.draft.dxId = r.dxId; s.draft.lines = cloneLines(r.lines); s.tab = "tulis"; sv(h); h.navigate("medresep"); }
