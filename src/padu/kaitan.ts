/** MedPro 10.1 — alat kontekstual: dari satu diagnosis atau keluhan ke bagian MedPro yang berhubungan. Sumbernya peta di kaitan-peta.ts dan tautan pada materi penyakit itu sendiri. */
import type { HubView, Page } from "../hub-view";
import { PAGES } from "../hub-view";
import { PROCS } from "../f-proc-data";
import { openProc } from "../f-proc";
import { alatIP } from "../instruments/core/daftar";
import { kalkById } from "../kalk/def";
import { nameOf } from "../anat3d-store";
import { strukturPenyakit } from "../anatomi/kaitan";
import { anatForDisease, anatTopics, openAnat } from "../med-anat";
import { diseaseById, DISEASES, type Disease } from "../med-dis";
import { PF } from "../med-pf";
import { PFM } from "../med-pf-skdi";
import { openPf, openPfMat } from "../med-pfui";
import { openDrug } from "../medis";
import { drugById } from "../medis";
import { openDisease } from "../medis3";
import { SEMUA } from "../rehab/studio/program2";
import { openRehabProgram } from "../rehab/ui";
import { dsDrawer } from "../ui/ds";
import { lineName } from "../ui/ikon";
import { entriDari } from "./katalog";
import { TOPIK, TOPIK_KELUHAN, type Topik } from "./kaitan-peta";
import type { Ref } from "./koleksi";
import { gbr } from "../ui/gbr";
import { alat, alatPenyakit } from "../il/katalog";
import { bukaAlatId } from "../il/pintu";
import { DZ_SK, TEK_NAMA } from "../sk/kait";
import { bukaTek } from "../sk/pintu";
import { TEMUAN } from "../rad/temuan";
import { bukaTemuanId, temuanDz } from "../rad/pintu";
import { bukaOsceId, STASIUN } from "../rl/stasiun";
import { ik } from "./ubin";
export type JKait = "pf" | "alat" | "medis" | "kalk" | "lab" | "radio" | "anat" | "obat" | "rehab" | "edu" | "belajar" | "pantau" | "gizi" | "tindakan" | "rujuk" | "hal";
export interface Kait { r: string; j: JKait; t: string; ic: string; go: (h: HubView) => void }
export const NAMA_JK: Record<JKait, [string, string]> = { pf: ["Pemeriksaan fisik", "stethoscope"], alat: ["Alat pemeriksaan", "scan-search"], medis: ["Alat medis 3D", "briefcase-medical"], kalk: ["Kalkulator dan skor", "calculator"], lab: ["Laboratorium", "flask-conical"], radio: ["Radiologi dan EKG", "scan"], anat: ["Anatomi", "person-standing"], obat: ["Obat", "pill"], pantau: ["Pemantauan", "activity"], tindakan: ["Tindakan", "syringe"], rehab: ["Rehabilitasi", "heart-handshake"], gizi: ["Gizi", "salad"], edu: ["Edukasi", "book-open"], belajar: ["Belajar", "graduation-cap"], rujuk: ["Rujukan", "send"], hal: ["Panduan", "book-marked"] };
/** Terjemahkan satu butir peta. Butir yang tujuannya tidak ada menghasilkan `null`, dan pemeriksaan otomatis menganggapnya galat. */
export function butirKait(s: string): Kait | null {
	const e = s.indexOf("="), nama = e > 0 ? s.slice(e + 1).trim() : "", x = e > 0 ? s.slice(0, e).trim() : s, m = /^(\w+)([:@])(.+)$/.exec(x); if (!m) return null; const [, j, d, id] = m; if (d === "@") { const p = PAGES[id as Page]; return p && j in NAMA_JK ? { r: "hal:" + id, j: j as JKait, t: nama || p.label, ic: j === "hal" ? lineName(p.icon) : NAMA_JK[j as JKait][1], go: (h) => h.navigate(id as Page) } : null; }
	switch (j) {
		case "pf": { const q = PFM.find((y) => y.id === id); return q ? { r: x, j: "pf", t: nama || q.name.replace(/\s*\(.*\)\s*$/, "").split(":")[0], ic: "stethoscope", go: (h) => openPfMat(h, id) } : null; }
		case "pff": { const q = PF.find((y) => y.id === id); return q ? { r: x, j: "pf", t: nama || q.name, ic: "stethoscope", go: (h) => openPf(h, id) } : null; }
		case "alat": { const a = alatIP(id); return a ? { r: x, j: "alat", t: nama || a.t, ic: "scan-search", go: (h) => entriDari(h, `alat:${id}` as Ref)?.buka(h) } : null; }
		case "kalk": { const k = kalkById(id); return k ? { r: x, j: "kalk", t: nama || k.t, ic: "calculator", go: (h) => void import("../kalk/ruang").then((q) => q.openKalk(h, id)) } : null; }
		case "anat": { const t = anatTopics().find((y) => y.id === id); return t ? { r: x, j: "anat", t: nama || t.name, ic: "person-standing", go: (h) => openAnat(h, "", id) } : null; }
		case "proc": { const p = PROCS.find((y) => y.id === id); return p ? { r: x, j: "tindakan", t: nama || p.name.replace(/\s*\(.*\)\s*$/, ""), ic: "syringe", go: (h) => openProc(h, id) } : null; }
		case "medis": { const a = alat(id); return a ? { r: x, j: "medis", t: nama || a.n.replace(/\s*\(.*\)\s*$/, ""), ic: "briefcase-medical", go: (h) => bukaAlatId(h, id) } : null; }
		case "citra": { const t = TEMUAN.find((y) => y.id === id); return t ? { r: x, j: "radio", t: nama || t.t, ic: "scan", go: (h) => bukaTemuanId(h, id) } : null; }
		case "jahit": { const n = TEK_NAMA[id]; return n ? { r: x, j: "tindakan", t: nama || `Latihan jahit: ${n.toLowerCase()}`, ic: "scissors", go: (h) => bukaTek(h, id) } : null; }
		case "osce": { const s = STASIUN.find((y) => y.id === id); return s ? { r: x, j: "belajar", t: nama || `OSCE ${s.t.toLowerCase()}`, ic: "clipboard-check", go: (h) => bukaOsceId(h, id) } : null; }
		case "rehab": { const p = SEMUA().find((y) => y.id === id); return p ? { r: x, j: "rehab", t: nama || p.t.replace(/\s*\(.*\)\s*$/, ""), ic: "heart-handshake", go: (h) => openRehabProgram(h, id) } : null; }
	}
	return null;
}
/** Penyakit dari diagnosis: lewat id materi, atau kode ICD-10 yang sama persis. Nama tidak pernah dicocokkan sebagian. */
export function penyakitDari(d: { id?: string; icd?: string; name: string }): Disease | undefined { if (d.id) { const x = diseaseById(d.id); if (x) return x; } const t = DISEASES.find((x) => x.name === d.name); if (t) return t; const k = d.icd?.trim().toUpperCase(); return k ? DISEASES.find((x) => (x.icd ?? "").split(/[\s/–,]+/).some((y) => y === k)) : undefined; }
export const topikDari = (d: { id?: string; icd?: string; name: string }): Topik[] => { const z = penyakitDari(d), a = z ? TOPIK.filter((t) => t.dz.includes(z.id)) : []; if (a.length) return a; const k = (d.icd || z?.icd || "").toUpperCase().split(/[\s/–,]+/).filter(Boolean); return k.length ? TOPIK.map((t) => ({ t, n: Math.max(0, ...t.icd.filter((i) => k.some((c) => c === i || c.startsWith(i + ".") || (i.length === 3 && c.startsWith(i)))).map((i) => i.length)) })).filter((x) => x.n).sort((x, y) => y.n - x.n).slice(0, 2).map((x) => x.t) : []; };
/** Gambar berwarna tiap jenis hubungan. */
const GBR_J: Record<JKait, string> = { pf: "fisik", alat: "fisik", medis: "kotakalat", kalk: "calculator", lab: "flask", radio: "radiologi", anat: "anatomi", obat: "farmasi", pantau: "statistik", tindakan: "syringe", rehab: "rehab", gizi: "gizi", edu: "book", belajar: "toga", rujuk: "ambulans", hal: "dokumen" };
const ING = new Map<string, Kait[]>();
/** Semua yang terkait satu diagnosis, yang paling penting di depan. */
export function kaitanDx(d: { id?: string; icd?: string; name: string }): Kait[] {
	const kunci = `${d.id ?? ""}|${d.icd ?? ""}|${d.name}`, ada = ING.get(kunci); if (ada) return ada; const M = new Map<string, Kait>(), add = (k: Kait | null) => { if (k && !M.has(k.r) && ![...M.values()].some((x) => x.t === k.t && x.j === k.j)) M.set(k.r, k); }; for (const t of topikDari(d)) for (const s of t.isi) add(butirKait(s)); const z = penyakitDari(d); if (z) { for (const { t } of temuanDz(z.id).slice(0, 2)) add(butirKait("citra:" + t.id)); for (const f of z.pfMod) add(butirKait("pff:" + f)); for (const a of alatPenyakit(z.id).slice(0, 3)) add(butirKait("medis:" + a.id)); if (DZ_SK[z.id]) add(butirKait("jahit:" + DZ_SK[z.id].t[0])); for (const a of anatForDisease(z.id).slice(0, 6)) add({ r: "anat:" + a.p.id, j: "anat", t: a.p.name, ic: "person-standing", go: (h) => openAnat(h, "", a.p.id) }); for (const b of strukturPenyakit(z.id).slice(0, 4)) add({ r: "anat:obj:" + b, j: "anat", t: nameOf(b).replace(/\s*\([^)]*\)\s*$/, ""), ic: "person-standing", go: (h) => openAnat(h, "", "obj:" + b) }); if (z.rx.length || z.drugs.length) add({ r: "dzrx:" + z.id, j: "obat", t: "Obat dan resep panduan", ic: "pill", go: (h) => openDisease(h, z.id, "rx") }); add({ r: "dz:" + z.id, j: "belajar", t: "Materi penyakit", ic: "book-open", go: (h) => openDisease(h, z.id) }); add({ r: "kartu:" + z.id, j: "belajar", t: "Kartu dan kuis penyakit ini", ic: "layers", go: (h) => void import("../rn/tools").then((m) => m.openDzSession(h, z.id)) }); }
	const L = [...M.values()]; ING.set(kunci, L); if (ING.size > 60) ING.delete(ING.keys().next().value as string); return L;
}
export const kaitanKeluhan = (id: string): Kait[] => (TOPIK_KELUHAN[id] ?? []).map(butirKait).filter((x): x is Kait => !!x);
/** Obat pada materi satu penyakit, untuk ditautkan ke Drug Explorer. */
export const obatPenyakit = (h: HubView, z: Disease) => [...new Set([...z.drugs, ...z.rx.flatMap((r) => r.items.map((i) => i.d).filter((v): v is string => !!v))])].map((id) => drugById(h.plugin, id)).filter((x): x is NonNullable<typeof x> => !!x).map((x) => ({ id: x.id, t: x.name, go: () => openDrug(h, x.id) }));
/** Deret pintasan: beberapa yang paling relevan, sisanya di balik satu tombol. */
export function deretKaitan(h: HubView, w: HTMLElement, L: Kait[], o: { judul?: string; maks?: number; semua?: Kait[] } = {}) {
	if (!L.length) return; const n = o.maks ?? 6, A = o.semua ?? L, d = w.createDiv({ cls: "mp-pd-pi", attr: { role: "group", "aria-label": o.judul ?? "Terkait" } }); d.createSpan({ cls: "l", text: o.judul ?? "Terkait" }); for (const x of L.slice(0, n)) { const b = d.createEl("button", { cls: "mp-pd-kp", attr: { type: "button", title: NAMA_JK[x.j][0] } }); gbr(b, GBR_J[x.j], 20); b.createSpan({ text: x.t }); b.onclick = () => x.go(h); } if (A.length > Math.min(n, L.length)) { const b = d.createEl("button", { cls: "mp-pd-kp is-sm", attr: { type: "button" } }); b.createSpan({ text: `Lihat semua terkait (${A.length})` }); b.onclick = () => semuaKaitan(h, o.judul ?? "Semua yang terkait", A); }
}
export function semuaKaitan(h: HubView, judul: string, L: Kait[]) { dsDrawer(h.contentEl, judul, (b, tutup) => { b.addClass("mp-pd-kt0"); for (const j of Object.keys(NAMA_JK) as JKait[]) { const X = L.filter((x) => x.j === j); if (!X.length) continue; const s = b.createEl("section"), t = s.createEl("h3"); gbr(t, GBR_J[j], 24); t.createSpan({ text: NAMA_JK[j][0] }); for (const x of X) { const q = s.createEl("button", { attr: { type: "button" } }); q.createSpan({ text: x.t }); ik(q, "chevron-right"); q.onclick = () => { tutup(); x.go(h); }; } } b.createEl("p", { cls: "kt", text: "Hubungan ini disusun dari peta yang dirawat di MedPro dan tautan pada materi penyakit. Bukan anjuran pemeriksaan atau terapi." }); }); }
