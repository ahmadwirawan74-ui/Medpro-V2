/**
 * MedPro 1.3 — Serah terima tanpa internet: data pasien (identitas, CPPT, SBAR, lab, rujukan) dipadatkan
 * (zlib + Base45, seperti sertifikat digital) menjadi kode QR — dipecah otomatis menjadi beberapa QR bila besar —
 * atau teks SMS. Penerima memindai/menempel → pratinjau → digabung TANPA duplikasi (cocokkan pasien & catatan).
 * Termasuk pemeriksa data pasien ganda di CPPT.
 */
import { Notice } from "obsidian";
import qrcode from "qrcode-generator";
import jsQR from "jsqr";
import { strFromU8, strToU8, unzlibSync, zlibSync } from "fflate";
import type { HubView } from "./hub-view";
import { cppt, CpptNote, CpptPatient, noteText } from "./med-cppt";
import { sbarText } from "./med-jaga";
import { docName } from "./f-common";
import { nrm } from "./med-ui";
import { alertBox, btn, card, copy, empty, note, pageHead, seg, store, tabs, text, tgl, toggle, uid } from "./kit";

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
	const p: Payload = { v: 1, k: "pt", from: docName(hub), t: Date.now(), dev: devId(hub), p: { id: pt.id, name: pt.name, rm: pt.rm, sex: pt.sex, dob: pt.dob, age: pt.age, addr: pt.addr, allergy: pt.allergy, room: pt.room, dpjp: pt.dpjp, created: pt.created }, n: pick.map((n) => ({ ...n })) };
	if (o.sbar) p.sbar = sbarText(hub, c, pt);
	if (o.labs) { const l = labStore(hub).labs[pid]; if (l?.length) p.labs = l.slice(-10); }
	if (o.ref?.to || o.ref?.why) p.ref = o.ref;
	return p;
}
const strip = (o: unknown): unknown => JSON.parse(JSON.stringify(o, (_k, v) => (v === "" || v === null || (Array.isArray(v) && !v.length) || (typeof v === "object" && v && !Array.isArray(v) && !Object.keys(v).length) ? undefined : v)));
const packBytes = (p: Payload) => zlibSync(strToU8(JSON.stringify(strip(p))), { level: 9 });
export const encodePayload = (p: Payload) => b45enc(packBytes(p));
export const decodePayload = (s: string): Payload => JSON.parse(strFromU8(unzlibSync(b45dec(s)))) as Payload;
/** Kode teks untuk SMS/WA (Base64url, tanpa spasi — aman disalin). */
export function textCode(p: Payload): string { const u = packBytes(p); let b = ""; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode(...u.subarray(i, i + 0x8000)); return "MPT1:" + btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
export function fromTextCode(s: string): Payload { const m = s.match(/MPT1:([A-Za-z0-9_-]+)/); if (!m) throw new Error("Bukan kode MedPro"); const b = atob(m[1].replace(/-/g, "+").replace(/_/g, "/") + "===".slice((m[1].length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return JSON.parse(strFromU8(unzlibSync(u))) as Payload; }
/** Pecah menjadi beberapa QR: "MP1*ID*i*n*data". */
export function chunkCodes(data: string, size = 900): string[] {
	const id = uid().slice(-4).toUpperCase().replace(/[^0-9A-Z]/g, "X"); const n = Math.max(1, Math.ceil(data.length / size));
	return Array.from({ length: n }, (_, i) => `MP1*${id}*${i + 1}*${n}*${data.slice(i * size, (i + 1) * size)}`);
}
export function parseCode(s: string): { id: string; i: number; n: number; d: string } | null {
	const m = s.replace(/^\s+/, "").replace(/[\r\n]+$/, "").match(/^MP1\*([0-9A-Z]{4})\*(\d+)\*(\d+)\*([\s\S]+)$/); if (!m) return null;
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
export interface MergeRep { patient: "baru" | "gabung"; name: string; notesAdded: number; notesSkipped: number; labsAdded: number; fields: string[] }
export function mergePayload(hub: HubView, p: Payload, target: CpptPatient | null, updateId = false): MergeRep {
	const c = cppt(hub);
	let pt = target; const rep: MergeRep = { patient: target ? "gabung" : "baru", name: "", notesAdded: 0, notesSkipped: 0, labsAdded: 0, fields: [] };
	if (!pt) {
		const id = c.patients.some((x) => x.id === p.p.id) ? uid() : p.p.id;
		pt = { id, name: p.p.name, rm: p.p.rm ?? "", sex: (p.p.sex as CpptPatient["sex"]) ?? "", dob: p.p.dob ?? "", age: p.p.age ?? "", addr: p.p.addr ?? "", allergy: p.p.allergy ?? "", room: p.p.room ?? "", dpjp: p.p.dpjp ?? "", created: Date.now() };
		c.patients.push(pt);
	} else {
		for (const k of ["rm", "dob", "age", "addr", "room", "dpjp"] as const) { const v = (p.p[k] as string | undefined) ?? ""; if (v && (!pt[k] || updateId) && pt[k] !== v) { pt[k] = v; rep.fields.push(k); } }
		if (p.p.sex && !pt.sex) { pt.sex = p.p.sex as CpptPatient["sex"]; rep.fields.push("sex"); }
		if (p.p.allergy) { const all = new Set([...pt.allergy.split(/[,;]/), ...p.p.allergy.split(/[,;]/)].map((x) => x.trim()).filter(Boolean)); const nv = [...all].join(", "); if (nv !== pt.allergy) { pt.allergy = nv; rep.fields.push("alergi"); } }
	}
	rep.name = pt.name;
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
	c.patients = c.patients.filter((x) => x.id !== drop.id);
	hub.plugin.requestSave();
}

// ------------------------------------------------------------------ UI
const ui = { tab: "kirim", pid: "", notes: "3" as "last" | "3" | "all" | "none", sbar: true, labs: true, refTo: "", refWhy: "", page: 0, codes: [] as string[], got: {} as Record<string, Record<number, string>>, pending: null as Payload | null, target: "" as string, upd: false, paste: "" };
export function openQrFor(hub: HubView, pid: string) { ui.pid = pid; ui.tab = "kirim"; ui.codes = []; hub.navigate("mqr" as never); }

export function renderQr(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	pageHead(el, { icon: "qr-code", title: "Serah terima QR & SMS", sub: "Kirim identitas, CPPT, SBAR, lab, dan rujukan lewat kode QR atau SMS tanpa internet — penerima menggabungkan tanpa data ganda", color: "#0f766e" });
	tabs(el, [{ id: "kirim", label: "Kirim", icon: "send" }, { id: "terima", label: "Terima / pindai", icon: "scan" }, { id: "ganda", label: "Cek data ganda", icon: "copy-check" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "kirim") send(hub, el); else if (ui.tab === "terima") receive(hub, el); else dupes(hub, el);
	note(el, "Data pasien bersifat rahasia: tunjukkan QR hanya kepada tenaga kesehatan penerima. Kode berisi data terkompresi (bukan terenkripsi).", "amber");
}

function send(hub: HubView, el: HTMLElement) {
	const c = cppt(hub);
	const pts = [...c.patients].sort((a, b) => Number(!!a.done) - Number(!!b.done) || b.created - a.created);
	if (!pts.length) { empty(el, "users", "Belum ada pasien CPPT", "Tambahkan pasien di CPPT terlebih dahulu."); return; }
	if (!pts.some((p) => p.id === ui.pid)) ui.pid = pts[0].id;
	const f = card(el, { title: "Apa yang dikirim", icon: "package" });
	const r = f.createDiv("mp-k-row");
	const sel = r.createEl("select", { cls: "mp-k-sel dropdown" }); for (const p of pts) sel.createEl("option", { text: `${p.name}${p.rm ? " · RM " + p.rm : ""}`, value: p.id }); sel.value = ui.pid; sel.onchange = () => { ui.pid = sel.value; ui.codes = []; hub.renderPage(); };
	seg(r, [["none", "Tanpa CPPT"], ["last", "CPPT terakhir"], ["3", "3 terakhir"], ["all", "Semua"]], ui.notes, (v) => { ui.notes = v; ui.codes = []; hub.renderPage(); }, "Catatan CPPT");
	const r2 = f.createDiv("mp-k-row");
	toggle(r2, "Sertakan SBAR", ui.sbar, (v) => { ui.sbar = v; ui.codes = []; });
	toggle(r2, "Sertakan lab serial", ui.labs, (v) => { ui.labs = v; ui.codes = []; });
	const r3 = f.createDiv("mp-k-row");
	text(r3, "Rujuk/konsul ke", ui.refTo, (v) => { ui.refTo = v; ui.codes = []; }, { ph: "opsional, mis. RSUD …" });
	text(r3, "Alasan", ui.refWhy, (v) => { ui.refWhy = v; ui.codes = []; }, { ph: "opsional" });
	const a = f.createDiv("mp-k-row");
	btn(a, "Buat kode QR", "qr-code", () => { const p = buildPayload(hub, ui.pid, { notes: ui.notes, sbar: ui.sbar, labs: ui.labs, ref: { to: ui.refTo, why: ui.refWhy } }); if (!p) return; ui.codes = chunkCodes(encodePayload(p)); ui.page = 0; hub.renderPage(); }, "primary");
	if (ui.codes.length) {
		const q = card(el, { title: ui.codes.length > 1 ? `QR ${ui.page + 1} dari ${ui.codes.length}` : "Kode QR", icon: "qr-code", sub: "Penerima: MedPro → Serah terima QR → Terima/pindai" });
		const box = q.createDiv("mp-qr-box"); box.innerHTML = qrSvg(ui.codes[ui.page], 340);
		if (ui.codes.length > 1) { const nv = q.createDiv("mp-k-row"); btn(nv, "Sebelumnya", "chevron-left", () => { ui.page = (ui.page - 1 + ui.codes.length) % ui.codes.length; hub.renderPage(); }, "ghost"); btn(nv, "Berikutnya", "chevron-right", () => { ui.page = (ui.page + 1) % ui.codes.length; hub.renderPage(); }, "soft"); }
		const tot = ui.codes.reduce((a2, x) => a2 + x.length, 0);
		q.createDiv({ cls: "mp-k-muted", text: `${tot} karakter terkompresi · ${ui.codes.length} QR. Bisa juga salin sebagai teks lalu kirim lewat SMS/WA/Bluetooth.` });
		const b = q.createDiv("mp-k-row");
		const tc = textCode(buildPayload(hub, ui.pid, { notes: ui.notes, sbar: ui.sbar, labs: ui.labs, ref: { to: ui.refTo, why: ui.refWhy } })!);
		btn(b, "Salin kode teks", "copy", () => void copy(tc), "soft");
		b.createEl("a", { cls: "mp-k-btn", text: "Kirim kode via SMS/WA", attr: { href: `sms:?body=${encodeURIComponent(tc)}` } });
	}
	const sm = smsSummary(hub, ui.pid, ui.refWhy);
	const s = card(el, { title: "SMS ringkas (dibaca manusia)", icon: "message-square", sub: `${sm.length} karakter · ${Math.ceil(sm.length / 153)} SMS` });
	s.createDiv({ cls: "mp-tri-sms", text: sm });
	const sr = s.createDiv("mp-k-row");
	btn(sr, "Salin", "copy", () => void copy(sm), "soft");
	sr.createEl("a", { cls: "mp-k-btn is-primary", text: "Buka SMS", attr: { href: `sms:?body=${encodeURIComponent(sm)}` } });
}

function collect(hub: HubView, raw: string) {
	if (/MPT1:/.test(raw)) { try { ui.pending = fromTextCode(raw); } catch (e) { new Notice("Kode teks rusak/terpotong: " + (e as Error).message); } hub.renderPage(); return; }
	const lines = raw.split(/\r?\n/).filter((x) => x.trim());
	let added = 0;
	for (const ln of lines) { const k = parseCode(ln); if (!k) continue; (ui.got[k.id] ??= {})[k.i] = k.d; added++; const parts = ui.got[k.id]; if (Object.keys(parts).length === k.n) { try { ui.pending = decodePayload(Array.from({ length: k.n }, (_, i) => parts[i + 1]).join("")); delete ui.got[k.id]; } catch (e) { new Notice("Kode rusak: " + (e as Error).message); } } }
	if (!added) new Notice("Tidak ada kode MedPro (MP1*…) yang dikenali.");
	hub.renderPage();
}
async function decodeImage(file: File): Promise<string | null> {
	const url = URL.createObjectURL(file);
	try {
		const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
		for (const maxW of [1600, 1000, 2400]) {
			const k = Math.min(1, maxW / img.width); const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
			const g = cv.getContext("2d")!; g.drawImage(img, 0, 0, cv.width, cv.height);
			const d = g.getImageData(0, 0, cv.width, cv.height); const r = jsQR(d.data, d.width, d.height, { inversionAttempts: "attemptBoth" });
			if (r?.data) return r.data;
		}
		return null;
	} finally { URL.revokeObjectURL(url); }
}
let STREAM: MediaStream | null = null;
function stopCam() { STREAM?.getTracks().forEach((t) => t.stop()); STREAM = null; }
function receive(hub: HubView, el: HTMLElement) {
	const c = card(el, { title: "Pindai QR", icon: "scan" });
	const r = c.createDiv("mp-k-row");
	const fi = r.createEl("input", { type: "file", attr: { accept: "image/*", capture: "environment" }, cls: "mp-hidden" });
	btn(r, "Foto / pilih gambar QR", "camera", () => fi.click(), "primary");
	fi.onchange = async () => { const f = fi.files?.[0]; if (!f) return; const t = await decodeImage(f); fi.value = ""; if (!t) { new Notice("QR tidak terbaca — dekatkan, pastikan terang & tidak buram."); return; } collect(hub, t); };
	btn(r, STREAM ? "Matikan kamera" : "Pindai langsung (kamera)", "video", () => void live(hub, c), "soft");
	const wait = Object.entries(ui.got);
	if (wait.length) for (const [id, parts] of wait) c.createDiv({ cls: "mp-qr-wait", text: `Kode ${id}: ${Object.keys(parts).length} bagian diterima — pindai bagian lainnya.` });
	const t = card(el, { title: "Atau tempel kode teks (dari SMS/WA)", icon: "clipboard-paste" });
	text(t, "Kode MPT1:… atau MP1*…", ui.paste, (v) => (ui.paste = v), { area: true, rows: 3 });
	btn(t, "Proses kode", "check", () => { collect(hub, ui.paste); ui.paste = ""; }, "soft");
	if (ui.pending) preview(hub, el, ui.pending);
}
async function live(hub: HubView, host: HTMLElement) {
	if (STREAM) { stopCam(); hub.renderPage(); return; }
	try { STREAM = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); } catch { new Notice("Kamera tidak dapat diakses — pakai tombol Foto / pilih gambar."); return; }
	const v = host.createEl("video", { cls: "mp-qr-video", attr: { playsinline: "true" } }); v.srcObject = STREAM; void v.play();
	const cv = document.createElement("canvas"); const g = cv.getContext("2d")!;
	const loop = () => {
		if (!STREAM || !v.isConnected) { stopCam(); return; }
		if (v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; g.drawImage(v, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height); const r = jsQR(d.data, d.width, d.height); if (r?.data && parseCode(r.data)) { const k = parseCode(r.data)!; if (!ui.got[k.id]?.[k.i]) { new Notice(`Bagian ${k.i}/${k.n} terbaca`); collect(hub, r.data); if (ui.pending) { stopCam(); return; } } } }
		window.setTimeout(loop, 250);
	};
	loop();
}
function preview(hub: HubView, el: HTMLElement, p: Payload) {
	const c = cppt(hub);
	const ms = findMatches(c.patients, p.p);
	const b = card(el, { title: `Data diterima: ${p.p.name}`, icon: "inbox", tone: "blue", sub: `dari ${p.from} · ${tgl(p.t, true)}` });
	b.createDiv({ text: [p.p.rm && `RM ${p.p.rm}`, p.p.sex, p.p.age, p.p.dob && `lahir ${tgl(new Date(p.p.dob))}`, p.p.allergy && `⚠ alergi ${p.p.allergy}`].filter(Boolean).join(" · ") });
	b.createDiv({ cls: "mp-k-muted", text: `${p.n?.length ?? 0} catatan CPPT${p.sbar ? " · SBAR" : ""}${p.labs?.length ? ` · ${p.labs.length} hasil lab` : ""}${p.ref ? ` · rujukan${p.ref.to ? " ke " + p.ref.to : ""}` : ""}` });
	for (const n of (p.n ?? []).slice(0, 3)) b.createDiv({ cls: "mp-qr-note", text: `${tgl(n.t, true)} — ${noteText(n).slice(0, 220)}` });
	const opts: [string, string][] = [["", "➕ Buat pasien baru"], ...ms.map((m) => [m.pt.id, `🔗 Gabung ke ${m.pt.name}${m.pt.rm ? " (RM " + m.pt.rm + ")" : ""} — ${m.rule}`] as [string, string])];
	if (ui.target === "" && ms[0]?.score >= 70) ui.target = ms[0].pt.id;
	if (ms.length) alertBox(b, ms[0].score >= 70 ? "amber" : "slate", ms[0].score >= 70 ? "Pasien yang sama kemungkinan sudah ada" : "Ada pasien bernama mirip", ms.slice(0, 3).map((m) => `${m.pt.name}${m.pt.rm ? " · RM " + m.pt.rm : ""} — ${m.rule}`));
	const r = b.createDiv("mp-k-row");
	const sel = r.createEl("select", { cls: "mp-k-sel dropdown" }); for (const [v, l] of opts) sel.createEl("option", { value: v, text: l }); sel.value = ui.target; sel.onchange = () => (ui.target = sel.value);
	toggle(b, "Perbarui identitas yang berbeda dengan data kiriman", ui.upd, (v) => (ui.upd = v), "Bawaan: hanya mengisi kolom yang masih kosong; alergi selalu digabung");
	const a = b.createDiv("mp-k-row");
	btn(a, "Gabungkan", "git-merge", () => {
		const tgt = c.patients.find((x) => x.id === ui.target) ?? null;
		const rep = mergePayload(hub, p, tgt, ui.upd);
		ui.pending = null; ui.target = "";
		new Notice(`✅ ${rep.patient === "baru" ? "Pasien baru" : "Digabung ke"} ${rep.name}: +${rep.notesAdded} catatan${rep.notesSkipped ? `, ${rep.notesSkipped} duplikat dilewati` : ""}${rep.labsAdded ? `, +${rep.labsAdded} lab` : ""}${rep.fields.length ? `, diperbarui: ${rep.fields.join(", ")}` : ""}`, 8000);
		hub.renderPage();
	}, "primary");
	btn(a, "Batal", "x", () => { ui.pending = null; hub.renderPage(); }, "ghost");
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
		btn(r, "Gabung ke A", "git-merge", () => { if (window.confirm(`Pindahkan catatan ${b.name} (B) ke A lalu hapus B?`)) { mergePatients(hub, a, b); hub.renderPage(); } }, "soft");
		btn(r, "Gabung ke B", "git-merge", () => { if (window.confirm(`Pindahkan catatan ${a.name} (A) ke B lalu hapus A?`)) { mergePatients(hub, b, a); hub.renderPage(); } }, "soft");
	}
}
