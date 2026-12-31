/**
 * MedPro 8 — penyimpanan bersama alat klinis: data per modul berversi, cadangan sebelum migrasi, riwayat perhitungan,
 * dan jembatan ke CPPT, catatan Obsidian, Markdown, serta PDF. Semua data tinggal di data plugin milik pengguna.
 */
import { Notice, TFile } from "obsidian";
import type { HubView, Page } from "../hub-view";
import { docInfo, isoDay, pdfBuild, pdfSave, store, tgl, uid, type PdfBlock } from "../kit";
import { cppt, cpptPrefill, cpptPrefillFor, type CpptPatient } from "../med-cppt";
import { med } from "../medis";
import { safeName } from "../med-pdf";
import { PT } from "../smart";
import { dsConfirm } from "../ui/ds";
import { nilaiP, teksNilai } from "../padu/pasien";
import { tanganiSisip } from "../padu/sisip";
import { alatById } from "./alat";

// ---------------------------------------------------------------- versi & cadangan
/** Versi skema tiap modul. Naikkan angka & tambahkan langkah di MIGRASI bila bentuk data berubah. */
export const VERSI = { ctUmum: 1, ctEncer: 1, ctBalans: 1, ctTimer: 1, ctHemo: 1, ctTf: 1, ctPed: 1, ctLuka: 1, ctEkg: 1, ctNeuro: 1, ctAusk: 1, ctLapor: 1, ctLab: 1, ctVent: 1, ctElektrolit: 1, ctKalk: 1 } as const;
export type CtKey = keyof typeof VERSI;
type Any = Record<string, unknown>; const MIGRASI: Partial<Record<CtKey, Record<number, (d: Any) => Any>>> = {};
/** Cukup punya plugin: mesin timer berjalan tanpa halaman yang terbuka. */
export type Hp = Pick<HubView, "plugin">;
const akar = (hub: Hp): Any => { const m = med(hub.plugin) as unknown as { x?: Any }; return (m.x ??= {}); };
/** Ambil data modul. Data versi lama dicadangkan utuh sebelum dimigrasikan; data versi lebih baru dibiarkan. */
export function ct<T extends object>(hub: Hp, key: CtKey, def: () => T): T {
	const x = akar(hub), d = x[key] as (Any & { v?: number }) | undefined, v = VERSI[key]; if (d && (d.v ?? 1) < v) { cadangkan(hub, key); let y: Any = d; for (let i = d.v ?? 1; i < v; i++) y = MIGRASI[key]?.[i]?.(y) ?? y; y.v = v; x[key] = y; hub.plugin.requestSave(); }
	return store<T & { v: number }>(hub as HubView, key, () => ({ v, ...def() }) as T & { v: number });
}
interface Cad { t: number; key: string; v: number; d: unknown }
export const cadangan = (hub: Hp) => (akar(hub).ctCadangan ??= []) as Cad[];
export function cadangkan(hub: Hp, key: CtKey) { const d = akar(hub)[key]; if (!d) return; const C = cadangan(hub); C.unshift({ t: Date.now(), key, v: (d as { v?: number }).v ?? 1, d: JSON.parse(JSON.stringify(d)) }); for (const k of new Set(C.map((c) => c.key))) { const S = C.filter((c) => c.key === k); for (const z of S.slice(3)) C.splice(C.indexOf(z), 1); } }
export function pulihkan(hub: Hp, c: Cad) { cadangkan(hub, c.key as CtKey); akar(hub)[c.key] = JSON.parse(JSON.stringify(c.d)); hub.plugin.requestSave(); }
/** Hapus seluruh data alat klinis milik satu pasien (dipanggil saat pasien dihapus dari CPPT). */
export function ctHapusPasien(hub: HubView, pid: string) { const x = akar(hub); for (const k of ["ctBalans", "ctHemo", "ctLuka", "ctNeuro", "ctPed", "ctLapor", "ctTf"]) { const d = x[k] as { p?: Any } | undefined; if (d?.p) delete d.p[pid]; } for (const k of ["ctTimer", "ctTf", "ctEkg", "ctLapor"]) { const d = x[k] as { L?: { pid?: string }[] } | undefined; if (d?.L) d.L = d.L.filter((y) => y.pid !== pid); } const u = x.ctUmum as Umum | undefined; if (u?.riw) u.riw = u.riw.filter((r) => r.pid !== pid); const c = x.ctCadangan as Cad[] | undefined; if (c) x.ctCadangan = c.filter((y) => !JSON.stringify(y.d).includes(`"${pid}"`)); hub.plugin.requestSave(); }

// ---------------------------------------------------------------- umum: favorit, pemakaian, riwayat
export interface Riw { id: string; t: number; alat: Page; judul: string; teks: string; pid?: string; d?: unknown; /** id kalkulator bila berasal dari Kalkulator klinis */ kalk?: string; /** 10.1: angka pasien yang dipakai hitungan ini, supaya koreksinya bisa ditelusuri */ f?: Record<string, string> }
interface Umum { riw: Riw[]; n: Record<string, number>; akhir: string[]; fav: string[]; pin: string[] }
export const umum = (hub: HubView) => ct<Umum>(hub, "ctUmum", () => ({ riw: [], n: {}, akhir: [], fav: [], pin: [] }));
export function pakai(hub: HubView, id: Page) { const u = umum(hub); if (u.akhir[0] === id) return; u.n[id] = (u.n[id] ?? 0) + 1; u.akhir = [id, ...u.akhir.filter((x) => x !== id)].slice(0, 14); hub.plugin.requestSave(); }
export const favAlat = (hub: HubView, id: string) => { const u = umum(hub), on = !u.fav.includes(id); u.fav = on ? [...u.fav, id] : u.fav.filter((x) => x !== id); hub.plugin.requestSave(); return on; };
/** Angka pasien mana yang benar-benar muncul pada isian atau teks hasilnya. Tidak menebak: hanya yang nilainya sama persis dengan yang tercatat. */
function pakaiFakta(hub: HubView, pid: string, teks: string, d: unknown): Record<string, string> | undefined { const o: Record<string, string> = {}, A = d && typeof d === "object" ? Object.entries(d as Record<string, unknown>) : [], N: Record<string, string[]> = { bb: ["w", "bb", "berat"], tb: ["h", "tb", "tinggi"], "lab:cr": ["scr", "cr", "kreatinin"], "lab:na": ["na"], "lab:k": ["k"], "lab:alb": ["alb"], "lab:hb": ["hb"] }; for (const k in N) { const v = nilaiP(hub, pid, k); if (!v || v.f.a === undefined) continue; if (teks.includes(teksNilai(v.f)) || A.some(([q, x]) => N[k].includes(q.toLowerCase()) && parseFloat(String(x).replace(",", ".")) === v.f.a)) o[k] = v.f.id; } return Object.keys(o).length ? o : undefined; }
/** Simpan satu hasil ke riwayat (maks. 200, terbaru dulu). Hasil identik berturut-turut tidak digandakan. */
export function riwayat(hub: HubView, r: Omit<Riw, "id" | "t">) { const u = umum(hub), a = u.riw[0]; if (a && a.judul === r.judul && a.teks === r.teks && a.pid === r.pid && Date.now() - a.t < 6e5) { a.t = Date.now(); hub.plugin.requestSave(); return a; } const x: Riw = { id: uid(), t: Date.now(), ...r }; if (x.pid) x.f = pakaiFakta(hub, x.pid, x.teks, x.d); u.riw.unshift(x); u.riw.length = Math.min(u.riw.length, 200); hub.plugin.requestSave(); return x; }

// ---------------------------------------------------------------- pasien
export const pasienAktif = (hub: HubView): CpptPatient | undefined => { const id = PT(hub).pid; return id ? cppt(hub).patients.find((x) => x.id === id) : undefined; };
/** 10.1: pasien untuk halaman alat selalu pasien yang sedang dikerjakan. Dulu, tanpa pasien aktif, alat memilihkan pasien pertama di bangsal. */
export const pidKini = (hub: HubView): string => pasienAktif(hub)?.id ?? "";
export const pasien = (hub: HubView, pid: string | undefined) => (pid ? cppt(hub).patients.find((x) => x.id === pid) : undefined);
export const pasienDirawat = (hub: HubView) => cppt(hub).patients.filter((x) => !x.done).sort((a, b) => (a.room || "~").localeCompare(b.room || "~") || a.name.localeCompare(b.name));
/** Inisial untuk mode privasi & anonimisasi: "Ny. Sitti Aminah" → "Ny. S. A.". */
export const inisial = (n: string) => n.split(/\s+/).map((w) => (/^(tn|ny|nn|an|by|sdr|sdri)\.?$/i.test(w) ? w : w[0] ? `${w[0].toUpperCase()}.` : "")).join(" ").trim();
export const namaP = (hub: HubView, p: CpptPatient) => (hub.contentEl.hasClass("mp-privacy") ? inisial(p.name) : p.name);
export const identitas = (p: CpptPatient) => [p.age, p.sex === "L" ? "laki-laki" : p.sex === "P" ? "perempuan" : "", p.room && `ruang ${p.room}${p.bed ? ` bed ${p.bed}` : ""}`].filter(Boolean).join(", ");

// ---------------------------------------------------------------- keluar: CPPT, catatan, PDF
/** Kirim ke CPPT setelah pengguna melihat pasien tujuan & isi teksnya. Pasien tujuan wajib sama dengan pemilik data. */
export async function keCppt(hub: HubView, teks: string, o: { pid?: string; bagian?: "o" | "p" | "a"; judul?: string } = {}): Promise<boolean> {
	if (tanganiSisip(hub, teks, o.bagian)) return true;
	const a = pasienAktif(hub), c = pasien(hub, o.pid) ?? (o.pid ? undefined : a), beda = !!(o.pid && a && a.id !== o.pid); if (o.pid && !c) { new Notice("Pasien pemilik data ini sudah tidak ada di CPPT"); return false; }
	const ok = await dsConfirm(hub.contentEl, { title: c ? `Simpan ke CPPT ${namaP(hub, c)}?` : "Simpan ke CPPT?", message: `${beda ? `Perhatian: pasien aktif saat ini ${namaP(hub, a!)}, sedangkan data ini milik ${namaP(hub, c!)}.\n\n` : ""}${teks}\n\n${c ? `${identitas(c)}. Masuk ke bagian ${o.bagian === "p" ? "Planning" : o.bagian === "a" ? "Assessment" : "Objektif"} catatan baru; masih bisa diubah sebelum disimpan.` : "Belum ada pasien aktif; pilih pasiennya di langkah berikutnya."}`, confirm: c ? "Masukkan ke catatan" : "Pilih pasien", danger: beda }); if (!ok) return false;
	const pre = { [o.bagian ?? "o"]: teks } as { o?: string }; if (c) cpptPrefillFor(hub, c.id, pre); else cpptPrefill(hub, pre); return true;
}
/** Catatan Obsidian baru di folder MedPro/Alat klinis. Tidak menimpa berkas yang sudah ada. */
export async function keCatatan(hub: HubView, judul: string, md: string) {
	const A = hub.app, f = `${hub.plugin.data.settings.noteFolder || "MedPro"}/Alat klinis`; for (const p of [f.split("/")[0], f]) if (!A.vault.getAbstractFileByPath(p)) await A.vault.createFolder(p).catch(() => undefined); const base = safeName(`${isoDay()} ${judul}`); let p = `${f}/${base}.md`; for (let i = 2; A.vault.getAbstractFileByPath(p); i++) p = `${f}/${base} ${i}.md`;
	const file = await A.vault.create(p, `---\nsumber: MedPro\ndibuat: ${new Date().toISOString()}\n---\n\n# ${judul}\n\n${md}\n`); new Notice(`Catatan dibuat: ${p}`); if (file instanceof TFile) void A.workspace.getLeaf("tab").openFile(file);
}
export async function kePdf(hub: HubView, judul: string, blocks: PdfBlock[], o: { pid?: string; orient?: "p" | "l"; nama?: string } = {}) {
	const d = docInfo(hub), p = pasien(hub, o.pid), priv = hub.contentEl.hasClass("mp-privacy"), c = pdfBuild({ title: judul, kop: d.name ? { title: d.name, lines: [d.sip && `SIP ${d.sip}`, d.addr].filter((x): x is string => !!x) } : undefined, blocks: [...(p ? [{ kv: [["Pasien", `${priv ? inisial(p.name) : p.name}${p.rm && !priv ? ` (RM ${p.rm})` : ""}`], ["Identitas", identitas(p)]] as [string, string][] }] : []), ...blocks], footer: `MedPro, ${tgl(Date.now(), true)}. Alat bantu; verifikasi sebelum dipakai.`, orient: o.orient }); await pdfSave(hub, c, "Alat klinis", o.nama ?? `${judul}${p ? ` ${priv ? inisial(p.name) : p.name}` : ""}`);
}
export const namaAlat = (id: string) => alatById(id)?.t ?? id;
