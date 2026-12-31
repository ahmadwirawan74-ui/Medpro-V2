/**
 * MedPro 3.8 — Inti segmen IGD & Poli Klinik: data kunjungan, pasien (memakai daftar pasien CPPT agar riwayat, tren lab,
 * surat & resep tetap satu), skor peringatan dini (NEWS2 dewasa, PEWS sederhana anak), log kejadian, kirim ke CPPT,
 * dan rekap harian/bulanan (10 besar diagnosis ICD-10, triase, disposisi, tindakan ICD-9-CM).
 * Rujukan: Royal College of Physicians, NEWS2 (2017); Monaghan, Brighton PEWS (2005); Australasian Triage Scale (ACEM);
 * Emergency Severity Index v4 (AHRQ).
 * Semua data tersimpan di data plugin (ikut sinkron PC ↔ HP bila diaktifkan).
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { cppt, CpptDx, CpptNote, CpptPatient, CpptVit } from "./med-cppt";
import { patientAge, lastWeight } from "./f-common";
import { copy, isoDay, store, uid } from "./kit";
import { apls } from "./med-engine";
import { parseAgeMonths } from "./med-rx";

export type Unit = "igd" | "poli";
export interface KVit { t: number; td?: string; n?: number; rr?: number; s?: number; spo2?: number; o2?: boolean; avpu?: "A" | "C" | "V" | "P" | "U"; gcs?: number; gds?: number; nyeri?: number; bb?: number }
export interface KTimer { id: string; k: string; label: string; start: number; min: number; done?: number; rung?: boolean }
export interface KProc { id: string; t: number; k: string; name: string; icd9: string; text: string }
export interface KLog { t: number; txt: string; k?: string }
export type Dispo = "pulang" | "rawat" | "rujuk" | "aps" | "meninggal" | "icu";
export interface Visit {
	id: string; pid: string; unit: Unit; t: number; status: string;
	cc: string; tri?: number; bed?: string;
	abcde?: Record<string, boolean>; vit: KVit[]; timers: KTimer[]; procs: KProc[]; log: KLog[]; bun?: Record<string, number>;
	dispo?: { k: Dispo; t: number; note: string; to?: string };
	q?: number; poli?: string; called?: number; doneAt?: number;
	s?: string; o?: string; a?: string; p?: string; edu?: string; dx: CpptDx[]; ctrl?: string; ctrlWhy?: string; cpptId?: string; /** saat terakhir ditulis dari kunjungan ini */ cpptT?: number;
	sChips?: string[]; oChips?: string[]; kel?: string;
}
export interface KS {
	visits: Visit[]; sel: string; selPoli: string; qDay: string; qN: number; sub: string; psub: string; bw: number;
	rekP: string; rekU: string; rekM: string; filt: string; khusus: string; skr: { age: number; sex: "L" | "P"; flags: string[]; phq: number[] };
	resus: { on: boolean; t0: number; ev: KLog[]; shocks: number; adr: number; lastAdr: number; cyc: number; rhythm: string; bw: number; child: boolean; hst: Record<string, boolean> } | null;
	anc: { hpht: string }; kb: { last: string; kind: string };
}
export const ks = (hub: HubView) => store<KS>(hub, "klinik", () => ({
	visits: [], sel: "", selPoli: "", qDay: "", qN: 0, sub: "abcde", psub: "soap", bw: 60, rekP: "hari", rekU: "semua", rekM: "", filt: "", khusus: "anc",
	skr: { age: 45, sex: "P", flags: [], phq: [0, 0] }, resus: null, anc: { hpht: "" }, kb: { last: "", kind: "3" },
}));
export const sv = (hub: HubView) => hub.plugin.requestSave();

// ------------------------------------------------------------------ pasien
export const ptOf = (hub: HubView, pid: string) => cppt(hub).patients.find((p) => p.id === pid);
export function ageText(pt?: CpptPatient): string {
	if (!pt) return "";
	const a = patientAge(pt);
	if (a) return a.y >= 2 ? `${a.y} th` : `${a.m} bln`;
	return pt.age || "";
}
export function ageYears(pt?: CpptPatient): number {
	if (!pt) return 30;
	const a = patientAge(pt); if (a) return a.y + (a.m % 12) / 12;
	const m = /(\d+[.,]?\d*)\s*(bln|bulan)/i.exec(pt.age); if (m) return parseFloat(m[1].replace(",", ".")) / 12;
	const n = parseFloat((pt.age || "").replace(",", ".")); return isFinite(n) ? n : 30;
}
export function newPatient(hub: HubView, o: { name: string; sex: "L" | "P" | ""; age: string; rm?: string; allergy?: string; addr?: string; room?: string }): CpptPatient {
	const c = cppt(hub);
	const rm = o.rm || nextRm(hub);
	const p: CpptPatient = { id: uid(), name: o.name.trim() || "Tanpa nama", rm, sex: o.sex, dob: "", age: o.age, addr: o.addr ?? "", allergy: o.allergy ?? "", room: o.room ?? "", dpjp: "", created: Date.now(), admit: isoDay() };
	c.patients.unshift(p);
	return p;
}
function nextRm(hub: HubView): string {
	const nums = cppt(hub).patients.map((p) => parseInt(p.rm, 10)).filter((n) => isFinite(n));
	return String((nums.length ? Math.max(...nums) : 0) + 1).padStart(6, "0");
}
export function findPatients(hub: HubView, q: string): CpptPatient[] {
	const n = q.trim().toLowerCase(); if (!n) return [];
	return cppt(hub).patients.filter((p) => p.name.toLowerCase().includes(n) || p.rm.includes(n)).slice(0, 6);
}
export const weightOf = (hub: HubView, v: Visit) => { const w = [...v.vit].reverse().find((x) => x.bb)?.bb; return w ?? lastWeight(hub, v.pid) ?? 0; };
/** Berat untuk dosis di IGD beserta asalnya. Anak tanpa berat memakai perkiraan dari umur, tidak pernah berat dewasa; dewasa tanpa berat memakai berat anggapan. Keduanya selalu ditandai. */
export function beratDosis(hub: HubView, v?: Visit): { w: number; kira: boolean; ket: string } {
	const n1 = (x: number) => x.toLocaleString("id-ID", { maximumFractionDigits: 1 }), w = v ? weightOf(hub, v) : 0; if (w > 0) return { w, kira: false, ket: `${n1(w)} kg` };
	const pt = v ? ptOf(hub, v.pid) : undefined, m = pt ? patientAge(pt)?.m ?? parseAgeMonths(pt.age, "dewasa") : null, e = m !== null && m < 144 ? apls(m) : NaN; if (e > 0) return { w: Math.round(e * 10) / 10, kira: true, ket: `${n1(e)} kg, perkiraan dari umur` };
	const b = ks(hub).bw; return { w: b, kira: true, ket: `${n1(b)} kg, anggapan karena berat belum dicatat` };
}

// ------------------------------------------------------------------ kunjungan
export function newVisit(hub: HubView, pid: string, unit: Unit, o: Partial<Visit> = {}): Visit {
	const s = ks(hub);
	const v: Visit = { id: uid(), pid, unit, t: Date.now(), status: unit === "igd" ? "baru" : "tunggu", cc: "", vit: [], timers: [], procs: [], log: [], dx: [], ...o };
	if (unit === "poli") {
		const d = isoDay(); if (s.qDay !== d) { s.qDay = d; s.qN = 0; }
		v.q = ++s.qN;
	}
	v.log.push({ t: v.t, txt: unit === "igd" ? `Datang ke IGD${v.tri ? ` · triase ${TRI[v.tri - 1].l}` : ""}${v.cc ? ` · ${v.cc}` : ""}` : `Mendaftar ${POLI_NAME[v.poli ?? "umum"] ?? "poli"} · antrean ${v.q}` });
	s.visits.unshift(v);
	return v;
}
export const logEv = (v: Visit, txt: string, k?: string) => v.log.push({ t: Date.now(), txt, k });
export const isToday = (t: number) => isoDay(new Date(t)) === isoDay();
export const activeIgd = (hub: HubView) => ks(hub).visits.filter((v) => v.unit === "igd" && !v.dispo);
export const poliToday = (hub: HubView) => ks(hub).visits.filter((v) => v.unit === "poli" && (isToday(v.t) || (v.status !== "selesai" && Date.now() - v.t < 86400000)));
export const POLI_NAME: Record<string, string> = { umum: "Poli Umum", kia: "Poli KIA/ANC", anak: "Poli Anak/MTBS", lansia: "Poli Lansia", kb: "Poli KB", gigi: "Poli Gigi", ptm: "Poli PTM/Prolanis" };

// ------------------------------------------------------------------ triase
export const TRI = [
	{ l: "1 · Resusitasi", s: "Segera", c: "#dc2626", min: 0, ex: "Henti jantung/napas, syok berat, GCS ≤ 8, SpO₂ < 85%" },
	{ l: "2 · Emergensi", s: "≤ 10 mnt", c: "#f97316", min: 10, ex: "Nyeri dada khas, stroke < 4,5 jam, sesak berat, sepsis, nyeri hebat ≥ 8" },
	{ l: "3 · Urgen", s: "≤ 30 mnt", c: "#eab308", min: 30, ex: "Sesak sedang, nyeri sedang, muntah terus, dehidrasi sedang, demam pada risiko" },
	{ l: "4 · Semi-urgen", s: "≤ 60 mnt", c: "#22c55e", min: 60, ex: "Cedera ringan, nyeri ringan, luka robek kecil, keluhan stabil" },
	{ l: "5 · Tidak urgen", s: "≤ 120 mnt", c: "#3b82f6", min: 120, ex: "Keluhan kronik, kontrol, minta surat, ganti balut" },
];

// ------------------------------------------------------------------ NEWS2 & PEWS
export interface Ews { score: number; tone: "green" | "amber" | "red"; label: string; any3: boolean; parts: [string, number][]; kind: "NEWS2" | "PEWS"; recheck: number }
export function news2(v: KVit): Ews {
	const parts: [string, number][] = [];
	const add = (k: string, p: number) => parts.push([k, p]);
	if (v.rr !== undefined) add("RR", v.rr <= 8 ? 3 : v.rr <= 11 ? 1 : v.rr <= 20 ? 0 : v.rr <= 24 ? 2 : 3);
	if (v.spo2 !== undefined) add("SpO₂", v.spo2 <= 91 ? 3 : v.spo2 <= 93 ? 2 : v.spo2 <= 95 ? 1 : 0);
	add("O₂", v.o2 ? 2 : 0);
	const sys = v.td ? parseInt(v.td, 10) : NaN;
	if (isFinite(sys)) add("Sistolik", sys <= 90 ? 3 : sys <= 100 ? 2 : sys <= 110 ? 1 : sys <= 219 ? 0 : 3);
	if (v.n !== undefined) add("Nadi", v.n <= 40 ? 3 : v.n <= 50 ? 1 : v.n <= 90 ? 0 : v.n <= 110 ? 1 : v.n <= 130 ? 2 : 3);
	const conf = v.avpu ? v.avpu !== "A" : v.gcs !== undefined ? v.gcs < 15 : false;
	add("Kesadaran", conf ? 3 : 0);
	if (v.s !== undefined) add("Suhu", v.s <= 35 ? 3 : v.s <= 36 ? 1 : v.s <= 38 ? 0 : v.s <= 39 ? 1 : 2);
	const score = parts.reduce((a, b) => a + b[1], 0);
	const any3 = parts.some((p) => p[1] === 3);
	const tone = score >= 7 ? "red" : score >= 5 || any3 ? "amber" : "green";
	const label = score >= 7 ? "Risiko tinggi — respons darurat, pertimbangkan resusitasi/ICU" : score >= 5 ? "Risiko sedang — evaluasi dokter segera, monitor ketat" : any3 ? "Satu parameter ekstrem (3) — evaluasi dokter segera" : score >= 1 ? "Risiko rendah — evaluasi perawat, monitor 4–6 jam" : "Stabil — monitor rutin";
	return { score, tone, label, any3, parts, kind: "NEWS2", recheck: score >= 7 ? 15 : score >= 5 || any3 ? 30 : score >= 1 ? 60 : 120 };
}
/** PEWS sederhana (Brighton/Monaghan) — perilaku, kardiovaskular, respirasi; batas sesuai usia. */
export function pews(v: KVit, ageY: number): Ews {
	const parts: [string, number][] = [];
	const beh = v.avpu === "U" || v.avpu === "P" || (v.gcs !== undefined && v.gcs <= 8) ? 3 : v.avpu === "V" || (v.gcs !== undefined && v.gcs < 13) ? 2 : v.avpu === "C" || (v.gcs !== undefined && v.gcs < 15) ? 1 : 0;
	parts.push(["Perilaku", beh]);
	const [hrHi, rrHi] = ageY < 1 ? [160, 50] : ageY < 5 ? [140, 40] : ageY < 12 ? [120, 30] : [100, 20];
	const n = v.n ?? 0; const cv = !v.n ? 0 : n >= hrHi + 30 ? 3 : n >= hrHi + 20 ? 2 : n > hrHi ? 1 : 0;
	parts.push(["Kardiovaskular", cv]);
	const rr = v.rr ?? 0; let re = !v.rr ? 0 : rr >= rrHi + 20 ? 3 : rr >= rrHi + 10 ? 2 : rr > rrHi ? 1 : 0;
	if (v.spo2 !== undefined && v.spo2 < 92) re = Math.max(re, 3); else if (v.o2) re = Math.max(re, 2);
	parts.push(["Respirasi", re]);
	const score = parts.reduce((a, b) => a + b[1], 0);
	const any3 = parts.some((p) => p[1] === 3);
	const tone = score >= 5 || any3 ? "red" : score >= 3 ? "amber" : "green";
	const label = score >= 5 || any3 ? "Kritis — panggil tim/dokter segera" : score >= 3 ? "Waspada — evaluasi dokter, monitor tiap 30–60 menit" : "Stabil";
	return { score, tone, label, any3, parts, kind: "PEWS", recheck: score >= 5 ? 15 : score >= 3 ? 30 : 120 };
}
export function ewsOf(hub: HubView, v: Visit, x?: KVit): Ews | null {
	const r = x ?? v.vit[v.vit.length - 1]; if (!r) return null;
	const a = ageYears(ptOf(hub, v.pid));
	return a < 16 ? pews(r, a) : news2(r);
}
export const vitLine = (r: KVit) => [r.td && `TD ${r.td}`, r.n && `N ${r.n}`, r.rr && `RR ${r.rr}`, r.s && `S ${String(r.s).replace(".", ",")}`, r.spo2 && `SpO₂ ${r.spo2}%${r.o2 ? " (O₂)" : ""}`, r.gcs && `GCS ${r.gcs}`, r.avpu && r.avpu !== "A" && `AVPU ${r.avpu}`, r.gds && `GDS ${r.gds}`, r.nyeri !== undefined && `nyeri ${r.nyeri}/10`, r.bb && `BB ${r.bb} kg`].filter(Boolean).join(", ");
const toCpptVit = (r?: KVit): CpptVit => !r ? {} : { td: r.td, n: r.n ? String(r.n) : undefined, rr: r.rr ? String(r.rr) : undefined, t: r.s ? String(r.s).replace(".", ",") : undefined, spo2: r.spo2 ? String(r.spo2) : undefined, gcs: r.gcs ? String(r.gcs) : undefined, nyeri: r.nyeri !== undefined ? String(r.nyeri) : undefined, bb: r.bb ? String(r.bb) : undefined, gds: r.gds ? String(r.gds) : undefined };

// ------------------------------------------------------------------ waktu
export const hm = (t: number) => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
export function dur(ms: number): string {
	const m = Math.max(0, Math.floor(ms / 60000));
	if (m < 60) return `${m} mnt`;
	const h = Math.floor(m / 60); return h < 24 ? `${h} j ${m % 60} m` : `${Math.floor(h / 24)} h ${h % 24} j`;
}
export const losOf = (v: Visit) => (v.dispo?.t ?? v.doneAt ?? Date.now()) - v.t;

// ------------------------------------------------------------------ kirim ke CPPT
export function toCppt(hub: HubView, v: Visit, extra = ""): CpptNote {
	const c = cppt(hub);
	const last = v.vit[v.vit.length - 1];
	const procTxt = v.procs.map((p) => `• ${p.name}${p.icd9 ? ` (ICD-9-CM ${p.icd9})` : ""}: ${p.text}`).join("\n");
	const ews = ewsOf(hub, v);
	const o = [v.o, last && !(v.o ?? "").includes(vitLine(last)) && vitLine(last), ews && `${ews.kind} ${ews.score}`].filter(Boolean).join("\n");
	const p = [v.p, procTxt && `Tindakan:\n${procTxt}`, v.dispo && `Disposisi: ${DISPO_NAME[v.dispo.k]}${v.dispo.to ? " → " + v.dispo.to : ""}${v.dispo.note ? ". " + v.dispo.note : ""}`, v.ctrl && `Kontrol: ${new Date(v.ctrl).toLocaleDateString("id-ID", { day: "numeric", month: "long" })}${v.ctrlWhy ? " (" + v.ctrlWhy + ")" : ""}`, extra].filter(Boolean).join("\n");
	const note: CpptNote = { id: v.cpptId ?? uid(), pid: v.pid, t: Date.now(), s: v.s || v.cc || "", o, a: v.a || v.dx.map((d) => d.name).join(", "), p, instr: v.edu ?? "", vit: toCpptVit(last), dx: v.dx, by: v.unit === "igd" ? "IGD" : POLI_NAME[v.poli ?? "umum"] ?? "Poli" };
	const i = c.notes.findIndex((n) => n.id === note.id), lama = c.notes[i];
	/* 11.0: catatan yang sudah diubah tangan di CPPT tidak ditimpa dari kunjungan; versi baru ditulis sebagai catatan tersendiri */
	if (lama && (lama.edited ?? 0) > (v.cpptT ?? Infinity) + 1500) { note.id = uid(); c.notes.push(note); } else if (i >= 0) c.notes[i] = { ...lama, ...note, edited: Date.now() }; else c.notes.push(note);
	v.cpptId = note.id; v.cpptT = Date.now();
	const pt = ptOf(hub, v.pid);
	if (pt && v.ctrl) pt.ctrl = v.ctrl;
	sv(hub);
	return note;
}
export const DISPO_NAME: Record<Dispo, string> = { pulang: "Pulang", rawat: "Rawat inap", icu: "ICU/HCU", rujuk: "Rujuk", aps: "Pulang atas permintaan sendiri (APS)", meninggal: "Meninggal" };

// ------------------------------------------------------------------ teks ringkas & SBAR
const idTag = (pt?: CpptPatient) => { const x = [pt?.sex, ageText(pt)].filter(Boolean).join(", "); return x ? ` (${x})` : ""; };
export function visitSummary(hub: HubView, v: Visit): string {
	const pt = ptOf(hub, v.pid); const last = v.vit[v.vit.length - 1]; const e = ewsOf(hub, v);
	return [
		`${pt?.name ?? "?"}${idTag(pt)} · RM ${pt?.rm ?? "-"}${v.bed ? " · bed " + v.bed : ""}`,
		v.tri ? `Triase ${TRI[v.tri - 1].l} · datang ${hm(v.t)} · lama ${dur(losOf(v))}` : `Datang ${hm(v.t)}`,
		v.cc && `Keluhan: ${v.cc}`, pt?.allergy && `Alergi: ${pt.allergy}`,
		last && `TTV terakhir (${hm(last.t)}): ${vitLine(last)}`, e && `${e.kind}: ${e.score} — ${e.label}`,
		v.dx.length ? `Diagnosis: ${v.dx.map((d) => `${d.name}${d.icd ? " (" + d.icd + ")" : ""}`).join("; ")}` : "",
		v.procs.length ? `Tindakan: ${v.procs.map((p) => p.name).join(", ")}` : "",
		v.dispo && `Disposisi: ${DISPO_NAME[v.dispo.k]}${v.dispo.to ? " → " + v.dispo.to : ""}`,
	].filter(Boolean).join("\n");
}
export function sbar(hub: HubView, v: Visit): string {
	const pt = ptOf(hub, v.pid); const last = v.vit[v.vit.length - 1]; const e = ewsOf(hub, v);
	const pend = v.timers.filter((t) => !t.done).map((t) => `${t.label} (${t.start + t.min * 60000 < Date.now() ? "TERLAMBAT" : "jatuh tempo " + hm(t.start + t.min * 60000)})`);
	const lastLog = v.log.filter((l) => !/^Datang|^⏱️ Timer/.test(l.txt)).slice(-2).map((l) => `${hm(l.t)} ${l.txt}`);
	return [
		`*${pt?.name ?? "?"}*${idTag(pt)}${v.bed ? " · bed " + v.bed : ""}${v.tri ? " · " + TRI[v.tri - 1].l : ""}`,
		`S: ${v.cc || "-"}; di IGD ${dur(losOf(v))}; status ${STATUS_NAME[v.status] ?? v.status}`,
		`B: ${pt?.allergy ? "alergi " + pt.allergy + "; " : ""}${v.dx.map((d) => d.name).join(", ") || "diagnosis kerja belum"}${v.procs.length ? "; tindakan: " + v.procs.map((p) => p.name).join(", ") : ""}`,
		`A: ${last ? vitLine(last) : "TTV belum diukur"}${e ? ` · ${e.kind} ${e.score}` : ""}${lastLog.length ? ` · terakhir: ${lastLog.join("; ")}` : ""}`,
		`R: ${pend.length ? pend.join("; ") : "lanjut observasi"}${e && e.tone !== "green" ? "; " + e.label.toLowerCase() : ""}`,
	].join("\n");
}
export const STATUS_NAME: Record<string, string> = { baru: "Baru/triase", obs: "Observasi", lab: "Tunggu penunjang", konsul: "Konsul/menunggu kamar", siap: "Siap pulang/rujuk", tunggu: "Menunggu", periksa: "Diperiksa", selesai: "Selesai" };

// ------------------------------------------------------------------ rekap
export interface Rekap { n: number; igd: number; poli: number; tri: number[]; dispo: Record<string, number>; dx: [string, string, number][]; proc: [string, string, number][]; los: number; wait: number; poliN: Record<string, number>; rujuk: number; from: number; to: number }
export function rekapRange(p: string, month = ""): [number, number, string] {
	const now = new Date(); const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
	if (p === "hari") return [d0.getTime(), Date.now() + 1, "Hari ini, " + now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })];
	if (p === "7") return [d0.getTime() - 6 * 86400000, Date.now() + 1, "7 hari terakhir"];
	const [y, m] = (month || `${now.getFullYear()}-${now.getMonth() + 1}`).split("-").map(Number);
	const a = new Date(y, m - 1, 1), b = new Date(y, m, 1);
	return [a.getTime(), b.getTime(), a.toLocaleDateString("id-ID", { month: "long", year: "numeric" })];
}
export function rekap(hub: HubView, from: number, to: number, unit: string): Rekap {
	const vs = ks(hub).visits.filter((v) => v.t >= from && v.t < to && (unit === "semua" || v.unit === unit));
	const tri = [0, 0, 0, 0, 0]; const dispo: Record<string, number> = {}; const dx = new Map<string, [string, string, number]>(); const proc = new Map<string, [string, string, number]>(); const poliN: Record<string, number> = {};
	let los = 0, nl = 0, wait = 0, nw = 0, rujuk = 0;
	for (const v of vs) {
		if (v.tri) tri[v.tri - 1]++;
		if (v.dispo) { dispo[v.dispo.k] = (dispo[v.dispo.k] ?? 0) + 1; if (v.dispo.k === "rujuk") rujuk++; }
		for (const d of v.dx) { const k = (d.icd || d.name).toUpperCase(); const e = dx.get(k) ?? [d.name, d.icd, 0]; e[2]++; dx.set(k, e); }
		for (const p of v.procs) { const k = p.icd9 || p.name; const e = proc.get(k) ?? [p.name, p.icd9, 0]; e[2]++; proc.set(k, e); }
		if (v.unit === "igd" && v.dispo) { los += v.dispo.t - v.t; nl++; }
		if (v.unit === "poli") { poliN[v.poli ?? "umum"] = (poliN[v.poli ?? "umum"] ?? 0) + 1; if (v.called) { wait += v.called - v.t; nw++; } if (v.dispo?.k === "rujuk" || /rujuk/i.test(v.p ?? "")) rujuk += v.dispo ? 0 : 1; }
	}
	return { n: vs.length, igd: vs.filter((v) => v.unit === "igd").length, poli: vs.filter((v) => v.unit === "poli").length, tri, dispo, dx: [...dx.values()].sort((a, b) => b[2] - a[2]), proc: [...proc.values()].sort((a, b) => b[2] - a[2]), los: nl ? los / nl : 0, wait: nw ? wait / nw : 0, poliN, rujuk, from, to };
}
export function rekapText(r: Rekap, label: string, unit: string): string {
	const L = [`*REKAP ${unit === "semua" ? "IGD & POLI" : unit.toUpperCase()}* — ${label}`, `Total kunjungan: ${r.n} (IGD ${r.igd} · Poli ${r.poli})`];
	if (r.igd) L.push(`Triase: ${r.tri.map((n, i) => `T${i + 1}=${n}`).join(", ")}`, `Rerata lama di IGD: ${dur(r.los)}`);
	if (Object.keys(r.dispo).length) L.push(`Disposisi: ${Object.entries(r.dispo).map(([k, n]) => `${DISPO_NAME[k as Dispo]} ${n}`).join(", ")}`);
	if (r.poli) L.push(`Poli: ${Object.entries(r.poliN).map(([k, n]) => `${POLI_NAME[k] ?? k} ${n}`).join(", ")}${r.wait ? ` · rerata tunggu ${dur(r.wait)}` : ""}`);
	L.push(`Rujukan: ${r.rujuk}`);
	if (r.dx.length) { L.push("", "10 besar diagnosis (ICD-10):"); r.dx.slice(0, 10).forEach((d, i) => L.push(`${i + 1}. ${d[1] ? d[1] + " " : ""}${d[0]} — ${d[2]}`)); }
	if (r.proc.length) { L.push("", "Tindakan (ICD-9-CM):"); r.proc.slice(0, 10).forEach((d) => L.push(`• ${d[1] ? d[1] + " " : ""}${d[0]} — ${d[2]}`)); }
	return L.join("\n");
}
export function rekapCsv(hub: HubView, from: number, to: number, unit: string): string {
	const rows = [["tanggal", "jam", "unit", "poli", "rm", "nama", "jk", "umur", "triase", "keluhan", "icd10", "diagnosis", "icd9", "tindakan", "disposisi", "lama_menit"]];
	for (const v of ks(hub).visits.filter((x) => x.t >= from && x.t < to && (unit === "semua" || x.unit === unit))) {
		const pt = ptOf(hub, v.pid);
		rows.push([isoDay(new Date(v.t)), hm(v.t), v.unit, v.poli ?? "", pt?.rm ?? "", pt?.name ?? "", pt?.sex ?? "", ageText(pt), v.tri ? String(v.tri) : "", v.cc, v.dx.map((d) => d.icd).join("|"), v.dx.map((d) => d.name).join("|"), v.procs.map((p) => p.icd9).join("|"), v.procs.map((p) => p.name).join("|"), v.dispo ? v.dispo.k : v.status, String(Math.round(losOf(v) / 60000))]);
	}
	return rows.map((r) => r.map((c) => /[",\n;]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join(",")).join("\n");
}
export async function shareWa(txt: string) {
	await copy(txt, "Teks disalin — tempel di WhatsApp");
	try { window.open("https://wa.me/?text=" + encodeURIComponent(txt)); } catch { new Notice("Buka WhatsApp dan tempel teks."); }
}
