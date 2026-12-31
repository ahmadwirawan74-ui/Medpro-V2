/**
 * MedPro 1.3 — Serah terima tanpa internet: data pasien (identitas, CPPT, SBAR, lab, rujukan) dipadatkan
 * (zlib + Base45, seperti sertifikat digital) menjadi kode QR — dipecah otomatis menjadi beberapa QR bila besar —
 * atau teks SMS. Penerima memindai/menempel → pratinjau → digabung TANPA duplikasi (cocokkan pasien & catatan).
 * Termasuk pemeriksa data pasien ganda di CPPT.
 *
 * 2.3: payload dinormalisasi saat dibaca (kolom kosong yang dibuang pengirim diisi kembali — sebelumnya membuat
 * pratinjau penerima crash), QR lebih renggang (≤ 320 karakter/QR) & diputar otomatis, kamera tidak mati di
 * tengah pemindaian multi-QR, cek CRC32 per paket, file serah terima .mpx, kirim WA, dan riwayat serah terima.
 */
import { gabungPasienIP } from "./instruments/core/pasien";
import { gabungPasienA10 } from "./alur/pasien";
import { normalizePath, Notice } from "obsidian";
import qrcode from "qrcode-generator";
import jsQR from "jsqr";
import { strFromU8, strToU8, unzlibSync, zlibSync } from "fflate";
import type { HubView } from "./hub-view";
import { gabungKonteks, gabungRekam, pakaiPasien } from "./padu/pasien";
import { penunjukPasien } from "./shell/state";
import { cppt, cpptOpenPatient, CpptNote, CpptPatient, noteText } from "./med-cppt";
import { sbarText } from "./med-jaga";
import { setOpenTeam, syncPanel } from "./f-sync";
import { docName } from "./f-common";
import { nrm } from "./med-ui";
import { alertBox, btn, card, copy, empty, note, pageHead, seg, store, tabs, text, tgl, toggle, uid } from "./kit";
import { tanya } from "./ui/ds";

// ------------------------------------------------------------------ Base45 (RFC 9285)
const B45 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
export function b45enc(u: Uint8Array): string {
	let o = "";
	for (let i = 0; i < u.length; i += 2) {
		if (i + 1 < u.length) { let n = u[i] * 256 + u[i + 1]; const c = n % 45; n = (n - c) / 45; const d = n % 45; const e = (n - d) / 45; o += B45[c] + B45[d] + B45[e]; }
		else { const n = u[i]; const c = n % 45; o += B45[c] + B45[(n - c) / 45]; }
	}
	return o;
}
export function b45dec(s: string): Uint8Array {
	const out: number[] = [];
	for (let i = 0; i < s.length; i += 3) {
		const ch = s.slice(i, i + 3).split("").map((c) => { const k = B45.indexOf(c); if (k < 0) throw new Error("Karakter Base45 tidak valid"); return k; });
		if (ch.length === 3) { const n = ch[0] + ch[1] * 45 + ch[2] * 2025; out.push(n >> 8, n & 255); } else out.push(ch[0] + ch[1] * 45);
	}
	return new Uint8Array(out);
}

// ------------------------------------------------------------------ payload
export interface Payload { v: 1; k: "pt"; from: string; t: number; dev: string; p: Partial<CpptPatient> & { id: string; name: string }; n: CpptNote[]; sbar?: string; labs?: { id: string; t: number; v: Record<string, number> }[]; ref?: { to: string; why: string } }
const devId = (hub: HubView) => { const m = hub.plugin.data as unknown as { deviceId?: string }; if (!m.deviceId) { m.deviceId = uid().slice(-6).toUpperCase(); hub.plugin.requestSave(); } return m.deviceId; };
const labStore = (hub: HubView) => store<{ labs: Record<string, { id: string; t: number; v: Record<string, number> }[]>; pid: string; sel: string[] }>(hub, "labs", () => ({ labs: {}, pid: "", sel: ["hb", "cr", "k"] }));
export function buildPayload(hub: HubView, pid: string, o: { notes: "last" | "3" | "all" | "none"; sbar: boolean; labs: boolean; ref?: { to: string; why: string } }): Payload | null {
	const c = cppt(hub); const pt = c.patients.find((x) => x.id === pid); if (!pt) return null;
	const ns = c.notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t);
	const pick = o.notes === "all" ? ns : o.notes === "3" ? ns.slice(0, 3) : o.notes === "last" ? ns.slice(0, 1) : [];
	const p: Payload = { v: 1, k: "pt", from: docName(hub), t: Date.now(), dev: devId(hub), p: { id: pt.id, name: pt.name, rm: pt.rm, sex: pt.sex, dob: pt.dob, age: pt.age, addr: pt.addr, allergy: pt.allergy, room: pt.room, bed: pt.bed, admit: pt.admit, dpjp: pt.dpjp, created: pt.created }, n: pick.map((n) => ({ ...n })) };
	if (o.sbar) p.sbar = sbarText(hub, c, pt);
	if (o.labs) { const l = labStore(hub).labs[pid]; if (l?.length) p.labs = l.slice(-10); }
	if (o.ref?.to || o.ref?.why) p.ref = o.ref;
	return p;
}
const strip = (o: unknown): unknown => JSON.parse(JSON.stringify(o, (_k, v) => (v === "" || v === null || (Array.isArray(v) && !v.length) || (typeof v === "object" && v && !Array.isArray(v) && !Object.keys(v).length) ? undefined : v)));
const packBytes = (p: Payload) => zlibSync(strToU8(JSON.stringify(strip(p))), { level: 9 });
export const encodePayload = (p: Payload) => b45enc(packBytes(p));
const S = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
/** Lengkapi kolom yang dibuang `strip()` pengirim agar aman dipakai (noteText, merge, pratinjau). */
export function normPayload(raw: unknown): Payload {
	const p = (raw ?? {}) as Partial<Payload>;
	if (!p.p || !S(p.p.name)) throw new Error("Data pasien tidak lengkap");
	const pt = p.p as Payload["p"];
	const P: Payload["p"] = { ...pt, id: S(pt.id) || uid(), name: S(pt.name), rm: S(pt.rm), sex: (pt.sex === "L" || pt.sex === "P" ? pt.sex : "") as CpptPatient["sex"], dob: S(pt.dob), age: S(pt.age), addr: S(pt.addr), allergy: S(pt.allergy), room: S(pt.room), dpjp: S(pt.dpjp) };
	const n: CpptNote[] = (Array.isArray(p.n) ? p.n : []).map((x) => { const o = (x ?? {}) as Partial<CpptNote>; return { id: S(o.id) || uid(), pid: P.id, t: Number(o.t) || Number(p.t) || Date.now(), s: S(o.s), o: S(o.o), a: S(o.a), p: S(o.p), instr: S(o.instr), vit: (o.vit && typeof o.vit === "object" ? o.vit : {}) as CpptNote["vit"], dx: Array.isArray(o.dx) ? o.dx.filter((d) => d && d.name) : [], by: S(o.by) || S(p.from) }; });
	return { v: 1, k: "pt", from: S(p.from) || "Pengirim", t: Number(p.t) || Date.now(), dev: S(p.dev), p: P, n, sbar: p.sbar ? S(p.sbar) : undefined, labs: Array.isArray(p.labs) ? p.labs.filter((l) => l && l.v) : undefined, ref: p.ref && (p.ref.to || p.ref.why) ? { to: S(p.ref.to), why: S(p.ref.why) } : undefined };
}
export const decodePayload = (s: string): Payload => normPayload(JSON.parse(strFromU8(unzlibSync(b45dec(s)))));
/** Kode teks untuk SMS/WA (Base64url, tanpa spasi — aman disalin). */
export function textCode(p: Payload): string { const u = packBytes(p); let b = ""; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode(...u.subarray(i, i + 0x8000)); return "MPT1:" + btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
export function fromTextCode(s: string): Payload { const m = s.match(/MPT1:([A-Za-z0-9_-]+)/); if (!m) throw new Error("Bukan kode MedPro"); const b = atob(m[1].replace(/-/g, "+").replace(/_/g, "/") + "===".slice((m[1].length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return normPayload(JSON.parse(strFromU8(unzlibSync(u)))); }
const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(s: string): string { let c = 0xffffffff; for (let i = 0; i < s.length; i++) c = CRCT[(c ^ s.charCodeAt(i)) & 255] ^ (c >>> 8); return ((c ^ 0xffffffff) >>> 0).toString(16).toUpperCase().padStart(8, "0"); }
/** Pecah menjadi beberapa QR: "MP2*ID*i*n*CRC32*data" (CRC = seluruh data). ≤ 320 karakter/QR agar mudah dipindai dari layar HP. */
export function chunkCodes(data: string, size = 320): string[] {
	const id = uid().slice(-4).toUpperCase().replace(/[^0-9A-Z]/g, "X"); const n = Math.max(1, Math.ceil(data.length / size)); const crc = crc32(data);
	return Array.from({ length: n }, (_, i) => `MP2*${id}*${i + 1}*${n}*${crc}*${data.slice(i * size, (i + 1) * size)}`);
}
export function parseCode(s: string): { id: string; i: number; n: number; d: string; crc?: string } | null {
	const t = s.replace(/^\s+/, "").replace(/[\r\n]+$/, ""); // jangan trim spasi di akhir: spasi termasuk alfabet Base45
	const m2 = t.match(/^MP2\*([0-9A-Z]{4})\*(\d+)\*(\d+)\*([0-9A-F]{8})\*([\s\S]+)$/); if (m2) { const i = +m2[2], n = +m2[3]; return i >= 1 && i <= n ? { id: m2[1], i, n, crc: m2[4], d: m2[5] } : null; }
	const m = t.match(/^MP1\*([0-9A-Z]{4})\*(\d+)\*(\d+)\*([\s\S]+)$/); if (!m) return null;
	return { id: m[1], i: +m[2], n: +m[3], d: m[4] };
}
export function qrSvg(text: string, px = 300): string {
	const q = qrcode(0, "L"); q.addData(text, "Alphanumeric"); q.make();
	const n = q.getModuleCount(); const m = 4; const s = px / (n + 2 * m);
	let d = "";
	for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${((c + m) * s).toFixed(2)} ${((r + m) * s).toFixed(2)}h${s.toFixed(2)}v${s.toFixed(2)}h-${s.toFixed(2)}z`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}"><rect width="${px}" height="${px}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
/** SMS ringkas yang dibaca manusia (≤ 3 segmen). */
export function smsSummary(hub: HubView, pid: string, why = ""): string {
	const c = cppt(hub); const pt = c.patients.find((x) => x.id === pid); if (!pt) return "";
	const n = c.notes.filter((x) => x.pid === pid).sort((a, b) => b.t - a.t)[0];
	const v = n?.vit ?? {};
	const vit = [v.td && `TD${v.td}`, v.n && `N${v.n}`, v.rr && `RR${v.rr}`, v.t && `S${v.t}`, v.spo2 && `Sat${v.spo2}`, v.gcs && `GCS${v.gcs}`].filter(Boolean).join(" ");
	const s = `KONSUL/RUJUK ${pt.name}${pt.age ? " " + pt.age : ""}${pt.sex ? " " + pt.sex : ""}${pt.rm ? " RM" + pt.rm : ""}. Dx: ${n?.dx.map((d) => d.name).join("; ") || n?.a || "-"}. ${vit ? "TTV " + vit + ". " : ""}${n?.p ? "Tx: " + n.p.replace(/\s+/g, " ").slice(0, 120) + ". " : ""}${pt.allergy ? "ALERGI " + pt.allergy + ". " : ""}${why ? "Alasan: " + why + ". " : ""}${docName(hub)}`;
	return s.slice(0, 459);
}

// ------------------------------------------------------------------ pencocokan & penggabungan
export interface MatchRes { pt: CpptPatient; rule: string; score: number }
export function findMatches(pts: CpptPatient[], p: Payload["p"]): MatchRes[] {
	const out: MatchRes[] = [];
	for (const x of pts) {
		if (x.id === p.id) { out.push({ pt: x, rule: "ID pasien sama (pernah ditukar sebelumnya)", score: 100 }); continue; }
		if (p.rm && x.rm && nrm(x.rm) === nrm(p.rm)) { out.push({ pt: x, rule: `No. RM sama (${x.rm})`, score: 90 }); continue; }
		const sameName = nrm(x.name) === nrm(p.name);
		if (sameName && p.dob && x.dob && x.dob === p.dob) { out.push({ pt: x, rule: "Nama & tanggal lahir sama", score: 85 }); continue; }
		if (sameName && (p.sex ?? "") === x.sex && (p.age ?? "") && nrm(p.age ?? "") === nrm(x.age)) { out.push({ pt: x, rule: "Nama, jenis kelamin & umur sama", score: 70 }); continue; }
		if (sameName) out.push({ pt: x, rule: "Nama sama (periksa identitas lain)", score: 40 });
	}
	return out.sort((a, b) => b.score - a.score);
}
const noteKey = (n: Pick<CpptNote, "t" | "s" | "o" | "a" | "p">) => `${Math.round(n.t / 60000)}|${nrm(n.s).slice(0, 40)}|${nrm(n.o).slice(0, 40)}|${nrm(n.a).slice(0, 30)}|${nrm(n.p).slice(0, 30)}`;
export interface MergeRep { patient: "baru" | "gabung"; pid: string; name: string; notesAdded: number; notesSkipped: number; labsAdded: number; fields: string[] }
export function mergePayload(hub: HubView, p: Payload, target: CpptPatient | null, updateId = false): MergeRep {
	const c = cppt(hub);
	let pt = target; const rep: MergeRep = { patient: target ? "gabung" : "baru", pid: "", name: "", notesAdded: 0, notesSkipped: 0, labsAdded: 0, fields: [] };
	if (!pt) {
		const id = c.patients.some((x) => x.id === p.p.id) ? uid() : p.p.id;
		pt = { id, name: p.p.name, rm: p.p.rm ?? "", sex: (p.p.sex as CpptPatient["sex"]) ?? "", dob: p.p.dob ?? "", age: p.p.age ?? "", addr: p.p.addr ?? "", allergy: p.p.allergy ?? "", room: p.p.room ?? "", dpjp: p.p.dpjp ?? "", created: Date.now() };
		c.patients.push(pt);
	} else {
		for (const k of ["rm", "dob", "age", "addr", "room", "dpjp"] as const) { const v = (p.p[k] as string | undefined) ?? ""; if (v && (!pt[k] || updateId) && pt[k] !== v) { pt[k] = v; rep.fields.push(k); } }
		if (p.p.sex && !pt.sex) { pt.sex = p.p.sex as CpptPatient["sex"]; rep.fields.push("sex"); }
		if (p.p.allergy) { const all = new Set([...pt.allergy.split(/[,;]/), ...p.p.allergy.split(/[,;]/)].map((x) => x.trim()).filter(Boolean)); const nv = [...all].join(", "); if (nv !== pt.allergy) { pt.allergy = nv; rep.fields.push("alergi"); } }
	}
	rep.name = pt.name; rep.pid = pt.id;
	const have = c.notes.filter((n) => n.pid === pt!.id); const ids = new Set(c.notes.map((n) => n.id)); const keys = new Set(have.map(noteKey));
	for (const n of p.n ?? []) {
		const nn: CpptNote = { id: n.id, pid: pt.id, t: n.t, s: n.s ?? "", o: n.o ?? "", a: n.a ?? "", p: n.p ?? "", instr: n.instr ?? "", vit: n.vit ?? {}, dx: n.dx ?? [], by: n.by ?? p.from };
		if (ids.has(nn.id) || keys.has(noteKey(nn))) { rep.notesSkipped++; continue; }
		c.notes.push(nn); ids.add(nn.id); keys.add(noteKey(nn)); rep.notesAdded++;
	}
	if (p.sbar || p.ref) {
		const extra: CpptNote = { id: `x${p.t.toString(36)}${pt.id.slice(-3)}`, pid: pt.id, t: p.t, s: p.ref ? `Rujukan/serah terima dari ${p.from}${p.ref.to ? " ke " + p.ref.to : ""}.` : `Serah terima dari ${p.from}.`, o: "", a: p.ref?.why ? `Alasan: ${p.ref.why}` : "", p: "", instr: p.sbar ? `SBAR:\n${p.sbar}` : "", vit: {}, dx: [], by: p.from };
		if (!ids.has(extra.id)) { c.notes.push(extra); rep.notesAdded++; } else rep.notesSkipped++;
	}
	if (p.labs?.length) { const L = labStore(hub); const arr = (L.labs[pt.id] ??= []); const lid = new Set(arr.map((x) => x.id)); const lt = new Set(arr.map((x) => Math.round(x.t / 60000))); for (const l of p.labs) { if (lid.has(l.id) || lt.has(Math.round(l.t / 60000))) continue; arr.push(l); rep.labsAdded++; } }
	hub.plugin.requestSave();
	return rep;
}
/** Pasangan pasien yang kemungkinan ganda di CPPT. */
export function duplicatePairs(pts: CpptPatient[]): [CpptPatient, CpptPatient, string][] {
	const out: [CpptPatient, CpptPatient, string][] = [];
	for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const m = findMatches([pts[j]], pts[i]).find((x) => x.score >= 70); if (m) out.push([pts[i], pts[j], m.rule]); }
	return out;
}
export function mergePatients(hub: HubView, keep: CpptPatient, drop: CpptPatient) {
	const c = cppt(hub);
	for (const k of ["rm", "dob", "age", "addr", "room", "dpjp"] as const) if (!keep[k] && drop[k]) keep[k] = drop[k];
	if (drop.allergy) keep.allergy = [...new Set([...keep.allergy.split(/[,;]/), ...drop.allergy.split(/[,;]/)].map((x) => x.trim()).filter(Boolean))].join(", ");
	const keys = new Set(c.notes.filter((n) => n.pid === keep.id).map(noteKey));
	c.notes = c.notes.filter((n) => { if (n.pid !== drop.id) return true; if (keys.has(noteKey(n))) return false; n.pid = keep.id; return true; });
	const L = labStore(hub); if (L.labs[drop.id]) { L.labs[keep.id] = [...(L.labs[keep.id] ?? []), ...L.labs[drop.id]].sort((a, b) => a.t - b.t); delete L.labs[drop.id]; }
	gabungPasienIP(hub, drop.id, keep.id); gabungPasienA10(hub, drop.id, keep.id); gabungRekam(hub, drop.id, keep.id); c.patients = c.patients.filter((x) => x.id !== drop.id); gabungKonteks(hub, drop.id, keep.id);
	hub.plugin.requestSave();
}

// ------------------------------------------------------------------ riwayat
interface LogItem { t: number; dir: "kirim" | "terima"; name: string; info: string }
const qlog = (hub: HubView) => store<{ log: LogItem[] }>(hub, "qrlog", () => ({ log: [] }));
function addLog(hub: HubView, it: LogItem) { const L = qlog(hub); L.log.unshift(it); L.log = L.log.slice(0, 40); hub.plugin.requestSave(); }

// ------------------------------------------------------------------ UI
penunjukPasien("qr", (_h, pid) => { ui.pid = pid; ui.codes = []; ui.tc = ""; ui.refTo = ""; ui.refWhy = ""; ui.paste = ""; });
const ui = { tab: "kirim", pid: "", notes: "3" as "last" | "3" | "all" | "none", sbar: true, labs: true, refTo: "", refWhy: "", page: 0, auto: true, codes: [] as string[], tc: "", got: {} as Record<string, { n: number; crc?: string; parts: Record<number, string> }>, pending: null as Payload | null, target: "__auto", upd: false, paste: "", done: null as null | { rep: MergeRep; pid: string } };
export function openQrFor(hub: HubView, pid: string) { pakaiPasien(hub, pid, { diam: true }); ui.pid = pid; ui.tab = "kirim"; ui.codes = []; ui.tc = ""; hub.navigate("mqr" as never); }

export function renderQr(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	pageHead(el, { icon: "qr-code", title: "Serah terima QR & SMS", sub: "Kirim identitas, CPPT, SBAR, lab, dan rujukan lewat QR, kode teks (WA/SMS), atau file — penerima menggabungkan tanpa data ganda", color: "#0f766e" });
	tabs(el, [{ id: "kirim", label: "Kirim", icon: "send" }, { id: "terima", label: "Terima / pindai", icon: "scan" }, { id: "riwayat", label: "Riwayat", icon: "history" }, { id: "ganda", label: "Cek data ganda", icon: "copy-check" }, { id: "server", label: "CPPT tim (server)", icon: "users" }], ui.tab, (id) => { ui.tab = id; if (id !== "terima") stopCam(); hub.renderPage(); });
	if (ui.tab === "server") syncPanel(hub, el); else if (ui.tab === "kirim") send(hub, el); else if (ui.tab === "terima") receive(hub, el); else if (ui.tab === "riwayat") history(hub, el); else dupes(hub, el);
	note(el, "Data pasien bersifat rahasia: tunjukkan QR / kirim kode hanya kepada tenaga kesehatan penerima. Kode berisi data terkompresi (bukan terenkripsi).", "amber");
}

const flow = (el: HTMLElement, steps: string[]) => { const o = el.createEl("ol", { cls: "mp-qr-flow" }); steps.forEach((t) => o.createEl("li", { text: t })); };
const opts = () => ({ notes: ui.notes, sbar: ui.sbar, labs: ui.labs, ref: { to: ui.refTo, why: ui.refWhy } });
const reset = () => { ui.codes = []; ui.tc = ""; };
let TIMER = 0;

function send(hub: HubView, el: HTMLElement) {
	const c = cppt(hub);
	const pts = [...c.patients].sort((a, b) => Number(!!a.done) - Number(!!b.done) || b.created - a.created);
	if (!pts.length) { empty(el, "users", "Belum ada pasien CPPT", "Tambahkan pasien di CPPT terlebih dahulu, lalu kembali ke sini."); return; }
	if (!pts.some((p) => p.id === ui.pid)) ui.pid = pts[0].id;
	flow(el, ["Pilih pasien & isi yang dikirim", "Tekan “Buat kode”", "Penerima membuka MedPro → Serah terima → Terima / pindai → Pindai dengan kamera (QR berganti otomatis) — atau kirim kode teks / file"]);
	const f = card(el, { title: "1. Apa yang dikirim", icon: "package" });
	const r = f.createDiv("mp-k-row");
	const sel = r.createEl("select", { cls: "mp-k-sel dropdown" }); for (const p of pts) sel.createEl("option", { text: `${p.name}${p.rm ? " · RM " + p.rm : ""}${p.done ? " (selesai)" : ""}`, value: p.id }); sel.value = ui.pid; sel.onchange = () => { ui.pid = sel.value; reset(); hub.renderPage(); };
	seg(r, [["none", "Tanpa CPPT"], ["last", "CPPT terakhir"], ["3", "3 terakhir"], ["all", "Semua"]], ui.notes, (v) => { ui.notes = v; reset(); hub.renderPage(); }, "Catatan CPPT");
	const r2 = f.createDiv("mp-k-row");
	toggle(r2, "Sertakan SBAR", ui.sbar, (v) => { ui.sbar = v; reset(); });
	toggle(r2, "Sertakan lab serial", ui.labs, (v) => { ui.labs = v; reset(); });
	const r3 = f.createDiv("mp-k-row");
	text(r3, "Rujuk/konsul ke", ui.refTo, (v) => { ui.refTo = v; reset(); }, { ph: "opsional, mis. RSUD …" });
	text(r3, "Alasan", ui.refWhy, (v) => { ui.refWhy = v; reset(); }, { ph: "opsional" });
	const a = f.createDiv("mp-k-row");
	btn(a, ui.codes.length ? "Buat ulang kode" : "2. Buat kode", "qr-code", () => {
		const p = buildPayload(hub, ui.pid, opts()); if (!p) return;
		ui.codes = chunkCodes(encodePayload(p)); ui.tc = textCode(p); ui.page = 0;
		addLog(hub, { t: Date.now(), dir: "kirim", name: p.p.name, info: `${p.n.length} CPPT${p.sbar ? " · SBAR" : ""}${p.labs?.length ? ` · ${p.labs.length} lab` : ""} · ${ui.codes.length} QR` });
		hub.renderPage();
	}, "primary");
	if (ui.codes.length) {
		const n = ui.codes.length;
		const q = card(el, { title: n > 1 ? `3. Tunjukkan QR ke penerima (${n} bagian)` : "3. Tunjukkan QR ke penerima", icon: "qr-code", sub: n > 1 ? "QR berganti otomatis — penerima cukup mengarahkan kamera sampai semua bagian terkumpul" : "Penerima: Serah terima → Terima / pindai → Pindai dengan kamera" });
		const box = q.createDiv("mp-qr-box");
		const cap = q.createDiv({ cls: "mp-qr-cap" });
		const draw = () => { box.innerHTML = qrSvg(ui.codes[ui.page], 560); cap.setText(n > 1 ? `Bagian ${ui.page + 1} / ${n}` : ""); };
		draw();
		window.clearInterval(TIMER);
		if (n > 1 && ui.auto) TIMER = window.setInterval(() => { if (!box.isConnected) { window.clearInterval(TIMER); return; } ui.page = (ui.page + 1) % n; draw(); }, 900);
		if (n > 1) {
			const nv = q.createDiv("mp-k-row");
			btn(nv, ui.auto ? "Jeda" : "Putar otomatis", ui.auto ? "pause" : "play", () => { ui.auto = !ui.auto; hub.renderPage(); }, "soft");
			btn(nv, "Sebelumnya", "chevron-left", () => { ui.auto = false; ui.page = (ui.page - 1 + n) % n; hub.renderPage(); }, "ghost");
			btn(nv, "Berikutnya", "chevron-right", () => { ui.auto = false; ui.page = (ui.page + 1) % n; hub.renderPage(); }, "ghost");
		}
		const t = card(el, { title: "Tanpa kamera? Kirim kode teks atau file", icon: "message-circle", sub: `${ui.tc.length} karakter · penerima menempel kodenya di tab Terima` });
		const b = t.createDiv("mp-k-row");
		btn(b, "Salin kode teks", "copy", () => void copy(ui.tc), "soft");
		b.createEl("a", { cls: "mp-k-btn is-primary", text: "Kirim via WhatsApp", attr: { href: `https://wa.me/?text=${encodeURIComponent("Serah terima pasien MedPro — buka MedPro → Serah terima → Terima, lalu tempel kode ini:\n" + ui.tc)}` } });
		b.createEl("a", { cls: "mp-k-btn", text: "Kirim via SMS", attr: { href: `sms:?body=${encodeURIComponent(ui.tc)}` } });
		btn(b, "Simpan file .mpx", "file-down", () => void saveMpx(hub), "soft");
		if (ui.tc.length > 1500) t.createDiv({ cls: "mp-k-muted", text: "Kode cukup panjang — SMS bisa terpotong; lebih aman lewat WhatsApp, file .mpx, atau QR." });
	}
	const sm = smsSummary(hub, ui.pid, ui.refWhy);
	const s = card(el, { title: "SMS ringkas (dibaca manusia)", icon: "message-square", sub: `${sm.length} karakter · ${Math.ceil(sm.length / 153)} SMS` });
	s.createDiv({ cls: "mp-tri-sms", text: sm });
	const sr = s.createDiv("mp-k-row");
	btn(sr, "Salin", "copy", () => void copy(sm), "soft");
	sr.createEl("a", { cls: "mp-k-btn is-primary", text: "Buka SMS", attr: { href: `sms:?body=${encodeURIComponent(sm)}` } });
}

async function saveMpx(hub: HubView) {
	const pt = cppt(hub).patients.find((x) => x.id === ui.pid); if (!pt || !ui.tc) return;
	const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/Serah terima");
	if (!v.getAbstractFileByPath(dir)) { try { await v.createFolder(dir); } catch { /* ada */ } }
	const d = new Date(); const z = (x: number) => String(x).padStart(2, "0");
	const name = `${pt.name.replace(/[\\/:*?"<>|#^[\]()]/g, "").slice(0, 40)} ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}${z(d.getMinutes())}`;
	let path = normalizePath(`${dir}/${name}.mpx`); for (let i = 2; v.getAbstractFileByPath(path); i++) path = normalizePath(`${dir}/${name} (${i}).mpx`);
	await v.create(path, `MedPro — file serah terima pasien (rahasia)\nImpor: MedPro → Serah terima → Terima → Impor file\n\n${ui.tc}\n`);
	new Notice(`📦 File disimpan: ${path} — bagikan lewat WA/Bluetooth/Drive`, 7000);
}

// ---------- penerima
function collect(hub: HubView, raw: string, quiet = false): "done" | "part" | "none" {
	if (/MPT1:/.test(raw)) { try { ui.pending = fromTextCode(raw); ui.done = null; ui.target = "__auto"; hub.renderPage(); return "done"; } catch (e) { new Notice("Kode teks rusak/terpotong — minta pengirim menyalin ulang seluruh kode. (" + (e as Error).message + ")"); return "none"; } }
	let added = 0; let res: "done" | "part" | "none" = "none";
	for (const ln of raw.split(/\r?\n/)) {
		const k = parseCode(ln); if (!k) continue;
		const g = (ui.got[k.id] ??= { n: k.n, crc: k.crc, parts: {} });
		if (g.parts[k.i] === undefined) { g.parts[k.i] = k.d; added++; }
		res = "part";
		if (Object.keys(g.parts).length >= g.n) {
			const data = Array.from({ length: g.n }, (_, i) => g.parts[i + 1]).join("");
			delete ui.got[k.id];
			if (g.crc && crc32(data) !== g.crc) { new Notice("Ada bagian QR yang rusak (CRC tidak cocok) — pindai ulang dari awal."); res = "none"; continue; }
			try { ui.pending = decodePayload(data); ui.done = null; ui.target = "__auto"; res = "done"; } catch (e) { new Notice("Kode rusak: " + (e as Error).message); res = "none"; }
		}
	}
	if (!added && res === "none" && !quiet) new Notice("Tidak ada kode MedPro (MP2*… / MP1*… / MPT1:…) yang dikenali.");
	if (!quiet || res === "done") hub.renderPage();
	return res;
}
async function decodeImage(file: File): Promise<string | null> {
	const url = URL.createObjectURL(file);
	try {
		const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
		for (const maxW of [1200, 800, 1800, 2600]) {
			const k = Math.min(1, maxW / img.width); const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
			const g = cv.getContext("2d", { willReadFrequently: true })!; g.drawImage(img, 0, 0, cv.width, cv.height);
			const d = g.getImageData(0, 0, cv.width, cv.height); const r = jsQR(d.data, d.width, d.height, { inversionAttempts: "attemptBoth" });
			if (r?.data) return r.data;
		}
		return null;
	} finally { URL.revokeObjectURL(url); }
}
let STREAM: MediaStream | null = null; let VIDEO: HTMLVideoElement | null = null; let PROG: HTMLElement | null = null;
function stopCam() { STREAM?.getTracks().forEach((t) => t.stop()); STREAM = null; if (VIDEO) { VIDEO.srcObject = null; VIDEO.remove(); } VIDEO = null; }
function progText(): string {
	const w = Object.entries(ui.got);
	if (!w.length) return STREAM ? "Arahkan kamera ke QR pengirim…" : "";
	return w.map(([id, g]) => `Paket ${id}: ${Object.keys(g.parts).length}/${g.n} bagian — ${Array.from({ length: g.n }, (_, i) => (g.parts[i + 1] !== undefined ? "●" : "○")).join(" ")}`).join("\n");
}
function receive(hub: HubView, el: HTMLElement) {
	if (ui.done) { doneCard(hub, el); }
	if (ui.pending) { preview(hub, el, ui.pending); return; }
	flow(el, ["Tekan “Pindai dengan kamera” lalu arahkan ke QR pengirim (QR multi-bagian terkumpul otomatis)", "Periksa pratinjau & pilih pasien tujuan", "Tekan “Simpan ke CPPT”"]);
	const c = card(el, { title: "Pindai QR", icon: "scan" });
	const r = c.createDiv("mp-k-row");
	btn(r, STREAM ? "Matikan kamera" : "Pindai dengan kamera", "video", () => void live(hub), "primary");
	const fi = r.createEl("input", { type: "file", attr: { accept: "image/*" }, cls: "mp-hidden" });
	btn(r, "Foto / pilih gambar QR", "camera", () => fi.click(), "soft");
	fi.onchange = async () => { const f = fi.files?.[0]; fi.value = ""; if (!f) return; const t = await decodeImage(f); if (!t) { new Notice("QR tidak terbaca — dekatkan, pastikan terang, tidak buram, dan seluruh kotak QR masuk foto."); return; } const k = parseCode(t); const res = collect(hub, t, true); if (res === "part" && k) new Notice(`Bagian ${k.i}/${k.n} diterima — foto bagian berikutnya.`); else if (res === "none") new Notice("Bukan QR MedPro."); hub.renderPage(); };
	const vhost = c.createDiv("mp-qr-cam");
	if (STREAM && VIDEO) vhost.appendChild(VIDEO);
	PROG = c.createDiv({ cls: "mp-qr-wait", text: progText() }); if (!PROG.textContent) PROG.style.display = "none";
	if (Object.keys(ui.got).length) btn(c, "Ulangi dari awal", "rotate-ccw", () => { ui.got = {}; hub.renderPage(); }, "ghost");
	const t = card(el, { title: "Atau tempel kode teks / impor file", icon: "clipboard-paste", sub: "Kode dari WhatsApp/SMS (MPT1:…) atau file .mpx dari pengirim" });
	text(t, "Tempel kode di sini", ui.paste, (v) => (ui.paste = v), { area: true, rows: 3, ph: "MPT1:…" });
	const tr = t.createDiv("mp-k-row");
	btn(tr, "Proses kode", "check", () => { const v = ui.paste; ui.paste = ""; collect(hub, v); }, "primary");
	btn(tr, "Tempel dari clipboard", "clipboard", () => void navigator.clipboard.readText().then((v) => collect(hub, v)).catch(() => new Notice("Clipboard tidak bisa dibaca — tempel manual.")), "soft");
	const ff = tr.createEl("input", { type: "file", attr: { accept: ".mpx,.txt,text/plain" }, cls: "mp-hidden" });
	btn(tr, "Impor file .mpx", "file-up", () => ff.click(), "soft");
	ff.onchange = async () => { const f = ff.files?.[0]; ff.value = ""; if (!f) return; collect(hub, await f.text()); };
}
async function live(hub: HubView) {
	if (STREAM) { stopCam(); hub.renderPage(); return; }
	try { STREAM = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } }); }
	catch { new Notice("Kamera tidak dapat diakses — izinkan kamera untuk Obsidian, atau pakai “Foto / pilih gambar QR”."); STREAM = null; return; }
	VIDEO = document.createElement("video"); VIDEO.className = "mp-qr-video"; VIDEO.setAttribute("playsinline", "true"); VIDEO.muted = true; VIDEO.srcObject = STREAM; void VIDEO.play();
	hub.renderPage();
	const cv = document.createElement("canvas"); const g = cv.getContext("2d", { willReadFrequently: true })!;
	let miss = 0, flip = false;
	const loop = () => {
		if (!STREAM || !VIDEO) return;
		if (!VIDEO.isConnected) { if (++miss > 12) { stopCam(); return; } window.setTimeout(loop, 200); return; }
		miss = 0;
		const vw = VIDEO.videoWidth, vh = VIDEO.videoHeight;
		if (vw) {
			flip = !flip;
			let d: ImageData;
			if (flip) { const k = Math.min(1, 960 / vw); cv.width = Math.round(vw * k); cv.height = Math.round(vh * k); g.drawImage(VIDEO, 0, 0, cv.width, cv.height); d = g.getImageData(0, 0, cv.width, cv.height); }
			else { const s = Math.min(vw, vh) * 0.8; const out = Math.min(720, Math.round(s)); cv.width = cv.height = out; g.drawImage(VIDEO, (vw - s) / 2, (vh - s) / 2, s, s, 0, 0, out, out); d = g.getImageData(0, 0, out, out); }
			const r = jsQR(d.data, d.width, d.height, { inversionAttempts: "dontInvert" });
			if (r?.data) {
				const k = parseCode(r.data);
				if (k || /MPT1:/.test(r.data)) {
					const isNew = k ? ui.got[k.id]?.parts[k.i] === undefined : true;
					if (isNew) {
						const res = collect(hub, r.data, true);
						if (res === "done") { stopCam(); new Notice("✅ Semua bagian diterima"); hub.renderPage(); return; }
						if (PROG) { PROG.textContent = progText(); PROG.style.display = ""; }
						try { navigator.vibrate?.(40); } catch { /* */ }
					}
				}
			}
		}
		window.setTimeout(loop, 120);
	};
	loop();
}
function preview(hub: HubView, el: HTMLElement, p: Payload) {
	const c = cppt(hub);
	const ms = findMatches(c.patients, p.p);
	if (ui.target === "__auto") ui.target = ms[0]?.score >= 70 ? ms[0].pt.id : "";
	const b = card(el, { title: `Data diterima: ${p.p.name}`, icon: "inbox", tone: "blue", sub: `dari ${p.from} · ${tgl(p.t, true)}` });
	b.createDiv({ text: [p.p.rm && `RM ${p.p.rm}`, p.p.sex, p.p.age, p.p.dob && `lahir ${tgl(new Date(p.p.dob))}`, p.p.room && `ruang ${p.p.room}`].filter(Boolean).join(" · ") || "Identitas minimal" });
	if (p.p.allergy) alertBox(b, "red", `Alergi: ${p.p.allergy}`, []);
	b.createDiv({ cls: "mp-k-muted", text: `${p.n.length} catatan CPPT${p.sbar ? " · SBAR" : ""}${p.labs?.length ? ` · ${p.labs.length} hasil lab` : ""}${p.ref ? ` · rujukan${p.ref.to ? " ke " + p.ref.to : ""}${p.ref.why ? " — " + p.ref.why : ""}` : ""}` });
	for (const n of p.n.slice(0, 3)) b.createDiv({ cls: "mp-qr-note", text: noteText(n).slice(0, 260) });
	if (p.sbar) { const d = b.createEl("details"); d.createEl("summary", { text: "Lihat SBAR" }); d.createDiv({ cls: "mp-qr-note", text: p.sbar }); }
	if (ms.length) alertBox(b, ms[0].score >= 70 ? "amber" : "slate", ms[0].score >= 70 ? "Pasien yang sama kemungkinan sudah ada — dipilih otomatis untuk digabung" : "Ada pasien bernama mirip — periksa sebelum menggabung", ms.slice(0, 3).map((m) => `${m.pt.name}${m.pt.rm ? " · RM " + m.pt.rm : ""} — ${m.rule}`));
	const r = b.createDiv("mp-k-row");
	const sel = r.createEl("select", { cls: "mp-k-sel dropdown" });
	sel.createEl("option", { value: "", text: "➕ Simpan sebagai pasien baru" });
	for (const m of ms) sel.createEl("option", { value: m.pt.id, text: `🔗 Gabung ke ${m.pt.name}${m.pt.rm ? " (RM " + m.pt.rm + ")" : ""} — ${m.rule}` });
	sel.value = ui.target; sel.onchange = () => (ui.target = sel.value);
	toggle(b, "Perbarui identitas yang berbeda dengan data kiriman", ui.upd, (v) => (ui.upd = v), "Bawaan: hanya mengisi kolom yang masih kosong; alergi selalu digabung");
	const a = b.createDiv("mp-k-row");
	btn(a, "Simpan ke CPPT", "download", () => {
		const tgt = c.patients.find((x) => x.id === ui.target) ?? null;
		try {
			const rep = mergePayload(hub, p, tgt, ui.upd);
			const pid = rep.pid;
			addLog(hub, { t: Date.now(), dir: "terima", name: rep.name, info: `dari ${p.from} · +${rep.notesAdded} CPPT${rep.notesSkipped ? `, ${rep.notesSkipped} duplikat` : ""}${rep.labsAdded ? `, +${rep.labsAdded} lab` : ""}` });
			ui.pending = null; ui.target = "__auto"; ui.done = { rep, pid };
			new Notice(`✅ ${rep.patient === "baru" ? "Pasien baru" : "Digabung ke"} ${rep.name}`, 5000);
		} catch (e) { console.error(e); new Notice("Gagal menyimpan: " + (e as Error).message); }
		hub.renderPage();
	}, "primary");
	btn(a, "Batal", "x", () => { ui.pending = null; ui.target = "__auto"; hub.renderPage(); }, "ghost");
}
function doneCard(hub: HubView, el: HTMLElement) {
	const d = ui.done!; const rep = d.rep;
	const k = card(el, { title: `✅ Tersimpan: ${rep.name}`, icon: "check-circle", tone: "green", sub: rep.patient === "baru" ? "Pasien baru dibuat di CPPT" : "Digabung ke pasien yang sudah ada" });
	k.createDiv({ text: `+${rep.notesAdded} catatan${rep.notesSkipped ? ` · ${rep.notesSkipped} duplikat dilewati` : ""}${rep.labsAdded ? ` · +${rep.labsAdded} lab` : ""}${rep.fields.length ? ` · diperbarui: ${rep.fields.join(", ")}` : ""}` });
	const r = k.createDiv("mp-k-row");
	btn(r, "Buka di CPPT", "clipboard-list", () => { ui.done = null; cpptOpenPatient(hub, d.pid); }, "primary");
	btn(r, "Terima pasien lain", "scan", () => { ui.done = null; hub.renderPage(); }, "ghost");
}
function history(hub: HubView, el: HTMLElement) {
	const L = qlog(hub).log;
	if (!L.length) { empty(el, "history", "Belum ada riwayat", "Setiap kode yang dibuat dan data yang diterima tercatat di sini (tanpa isi data klinis)."); return; }
	const k = card(el, { title: "Riwayat serah terima", icon: "history", sub: `${L.length} terakhir` });
	for (const it of L) k.createDiv({ cls: "mp-qr-log", text: `${it.dir === "kirim" ? "📤 Kirim" : "📥 Terima"} · ${it.name} · ${tgl(it.t, true)}\n${it.info}` });
	btn(k, "Hapus riwayat", "trash", () => { qlog(hub).log = []; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
}
function dupes(hub: HubView, el: HTMLElement) {
	const c = cppt(hub); const prs = duplicatePairs(c.patients);
	if (!prs.length) { alertBox(el, "green", "Tidak ditemukan pasien ganda", ["Pencocokan: ID sama, No. RM sama, nama + tanggal lahir, atau nama + JK + umur."]); return; }
	for (const [a, b, rule] of prs) {
		const k = card(el, { title: `${a.name} ↔ ${b.name}`, icon: "copy", sub: rule, tone: "amber" });
		const cnt = (x: CpptPatient) => c.notes.filter((n) => n.pid === x.id).length;
		k.createDiv({ text: `A: ${a.rm ? "RM " + a.rm + " · " : ""}${cnt(a)} catatan · dibuat ${tgl(a.created)}` });
		k.createDiv({ text: `B: ${b.rm ? "RM " + b.rm + " · " : ""}${cnt(b)} catatan · dibuat ${tgl(b.created)}` });
		const r = k.createDiv("mp-k-row");
		btn(r, "Gabung ke A", "git-merge", async () => { if (await tanya(`Pindahkan catatan ${b.name} (B) ke A lalu hapus B?`)) { mergePatients(hub, a, b); hub.renderPage(); } }, "soft");
		btn(r, "Gabung ke B", "git-merge", async () => { if (await tanya(`Pindahkan catatan ${a.name} (A) ke B lalu hapus A?`)) { mergePatients(hub, b, a); hub.renderPage(); } }, "soft");
	}
}

/** Buka halaman serah terima pada tab server. */
export function openSyncTab(hub: HubView) { ui.tab = "server"; hub.navigate("mqr" as never); }
setOpenTeam(openSyncTab);
