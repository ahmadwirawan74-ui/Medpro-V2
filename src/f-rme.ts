/**
 * MedPro 2.3 — Ekspor rekam medis elektronik (RME).
 * • SATUSEHAT (Kemenkes): FHIR R4 Bundle transaksi — Encounter (+ statusHistory), Condition ICD-10, Observation tanda vital
 *   (LOINC/UCUM), AllergyIntolerance & MedicationRequest teks. Opsional: cari IHS pasien/dokter via NIK & kirim (beta).
 * • PCare BPJS: payload pendaftaran & kunjungan (bisa disunting), cek peserta, muat referensi, kirim (beta) dengan
 *   tanda tangan HMAC-SHA256 & dekripsi respons AES-256-CBC + LZString.
 * • SIMRS/klinik lain (eClinic, DoctorTool, SIMKlinik, dll): CSV pasien & kunjungan (Excel-friendly) + FHIR JSON umum.
 * Kredensial API disimpan HANYA di perangkat ini (local storage), tidak ikut data.json/sinkronisasi.
 * Data hanya dikirim saat pengguna menekan tombol kirim.
 */
import { isianObjek, penunjukPasien } from "./shell/state";
import { normalizePath, Notice, requestUrl } from "obsidian";
import LZString from "lz-string";
import type { HubView } from "./hub-view";
import { cppt, CpptNote, CpptPatient } from "./med-cppt";
import { docName, patientSelect } from "./f-common";
import { alertBox, btn, card, copy, empty, note, pageHead, select, seg, store, tabs, text, toggle } from "./kit";
import type FlashcardPlugin from "./main";
import { tanya } from "./ui/ds";

// ------------------------------------------------------------------ penyimpanan
interface PtExtra { nik: string; bpjs: string; phone: string; ihs: string; pob: string }
interface RmeState {
	tab: string; pid: string; nids: string[]; ids: Record<string, PtExtra>;
	org: { orgId: string; locId: string; locName: string; pracNik: string; pracIhs: string; env: "dev" | "stg" | "prod"; withPatient: boolean };
	pc: { env: "dev" | "prod"; kdPoli: string; kdDokter: string; kdSadar: string; kdStatusPulang: string; kdPrognosa: string; kdProvider: string; kdTkp: string; tinggi: string; lingkar: string; epKunj: string; epDaftar: string; refs: Record<string, [string, string][]> };
	csv: { sep: ";" | ","; bom: boolean };
	log: { t: number; k: string; ok: boolean; msg: string }[];
}
const st = (hub: HubView) => {
	const s = store<RmeState>(hub, "rme", () => ({ tab: "satusehat", pid: "", nids: [], ids: {}, org: { orgId: "", locId: "", locName: "", pracNik: "", pracIhs: "", env: "stg", withPatient: false }, pc: { env: "dev", kdPoli: "001", kdDokter: "", kdSadar: "01", kdStatusPulang: "3", kdPrognosa: "01", kdProvider: "", kdTkp: "10", tinggi: "", lingkar: "", epKunj: "kunjungan", epDaftar: "pendaftaran", refs: {} }, csv: { sep: ";", bom: true }, log: [] }));
	s.ids ??= {}; s.log ??= []; s.pc.refs ??= {}; return s;
};
const ext = (hub: HubView, pid: string): PtExtra => { const s = st(hub); return (s.ids[pid] ??= { nik: "", bpjs: "", phone: "", ihs: "", pob: "" }); };
interface Creds { ss: { id: string; secret: string }; pc: { cons: string; secret: string; userKey: string; user: string; pass: string; app: string } }
const CK = "medpro-rme-creds-v1";
function creds(p: FlashcardPlugin): Creds {
	const app = p.app as unknown as { loadLocalStorage?: (k: string) => unknown };
	let raw: unknown = null; try { raw = app.loadLocalStorage ? app.loadLocalStorage(CK) : JSON.parse(window.localStorage.getItem(CK) || "null"); } catch { raw = null; }
	const r = (raw ?? {}) as Partial<Creds>;
	return { ss: { id: "", secret: "", ...(r.ss ?? {}) }, pc: { cons: "", secret: "", userKey: "", user: "", pass: "", app: "095", ...(r.pc ?? {}) } };
}
function saveCreds(p: FlashcardPlugin, c: Creds) { const app = p.app as unknown as { saveLocalStorage?: (k: string, v: unknown) => void }; try { if (app.saveLocalStorage) app.saveLocalStorage(CK, c); else window.localStorage.setItem(CK, JSON.stringify(c)); } catch { /* */ } }
function logIt(hub: HubView, k: string, ok: boolean, msg: string) { const s = st(hub); s.log.unshift({ t: Date.now(), k, ok, msg: msg.slice(0, 300) }); s.log = s.log.slice(0, 30); hub.plugin.requestSave(); }

// ------------------------------------------------------------------ util
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); }));
const iso = (t: number) => new Date(t).toISOString().replace(/\.\d{3}Z$/, "+00:00");
const dmy = (t: number | Date) => { const d = new Date(t); const z = (n: number) => String(n).padStart(2, "0"); return `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()}`; };
const numv = (s?: string) => { const n = parseFloat(String(s ?? "").replace(",", ".")); return isFinite(n) ? n : null; };
const td = (s?: string): [number | null, number | null] => { const m = /(\d{2,3})\s*\/\s*(\d{2,3})/.exec(s ?? ""); return m ? [+m[1], +m[2]] : [null, null]; };
const notesOf = (hub: HubView, pid: string) => cppt(hub).notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t);
async function saveVault(hub: HubView, name: string, content: string): Promise<string> {
	const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/RME");
	if (!v.getAbstractFileByPath(dir)) { try { await v.createFolder(dir); } catch { /* ada */ } }
	let path = normalizePath(`${dir}/${name}`); const dot = name.lastIndexOf(".");
	for (let i = 2; v.getAbstractFileByPath(path); i++) path = normalizePath(`${dir}/${name.slice(0, dot)} (${i})${name.slice(dot)}`);
	await v.create(path, content); new Notice(`💾 Disimpan: ${path}`, 6000); return path;
}
const fname = (s: string) => s.replace(/[\\/:*?"<>|#^[\]()]/g, "").replace(/\s+/g, " ").trim().slice(0, 40) || "pasien";

// ------------------------------------------------------------------ FHIR (SATUSEHAT)
const NIK = "https://fhir.kemkes.go.id/id/nik";
const VIT: { k: keyof CpptNote["vit"] | "sys" | "dia"; code: string; display: string; unit: string; ucum: string }[] = [
	{ k: "sys", code: "8480-6", display: "Systolic blood pressure", unit: "mm[Hg]", ucum: "mm[Hg]" },
	{ k: "dia", code: "8462-4", display: "Diastolic blood pressure", unit: "mm[Hg]", ucum: "mm[Hg]" },
	{ k: "n", code: "8867-4", display: "Heart rate", unit: "beats/minute", ucum: "/min" },
	{ k: "rr", code: "9279-1", display: "Respiratory rate", unit: "breaths/minute", ucum: "/min" },
	{ k: "t", code: "8310-5", display: "Body temperature", unit: "C", ucum: "Cel" },
	{ k: "spo2", code: "59408-5", display: "Oxygen saturation in Arterial blood by Pulse oximetry", unit: "%", ucum: "%" },
	{ k: "bb", code: "29463-7", display: "Body weight", unit: "kg", ucum: "kg" },
	{ k: "gds", code: "2339-0", display: "Glucose [Mass/volume] in Blood", unit: "mg/dL", ucum: "mg/dL" },
];
export function buildFhir(hub: HubView, pid: string, notes: CpptNote[]): { bundle: Record<string, unknown>; warn: string[] } {
	const s = st(hub); const o = s.org; const pt = cppt(hub).patients.find((x) => x.id === pid)!; const x = ext(hub, pid);
	const warn: string[] = [];
	if (!o.orgId) warn.push("Organization ID SATUSEHAT belum diisi (Pengaturan).");
	if (!o.locId) warn.push("Location ID belum diisi.");
	if (!o.pracIhs) warn.push("IHS dokter (Practitioner) belum diisi — cari lewat NIK dokter.");
	if (!x.ihs) warn.push(x.nik ? "IHS pasien belum dicari — tekan “Cari IHS pasien”." : "NIK pasien belum diisi.");
	const patRef = x.ihs ? `Patient/${x.ihs}` : `Patient/ISI-IHS-PASIEN`;
	const pracRef = `Practitioner/${o.pracIhs || "ISI-IHS-DOKTER"}`;
	const subj = { reference: patRef, display: pt.name };
	const entries: { fullUrl: string; resource: Record<string, unknown>; request: { method: string; url: string } }[] = [];
	const add = (resource: Record<string, unknown>) => { const fu = `urn:uuid:${uuid()}`; entries.push({ fullUrl: fu, resource, request: { method: "POST", url: String(resource.resourceType) } }); return fu; };
	if (o.withPatient) add({ resourceType: "Patient", identifier: x.nik ? [{ use: "official", system: NIK, value: x.nik }] : [], active: true, name: [{ use: "official", text: pt.name }], gender: pt.sex === "L" ? "male" : pt.sex === "P" ? "female" : "unknown", ...(pt.dob ? { birthDate: pt.dob } : {}), ...(x.phone ? { telecom: [{ system: "phone", value: x.phone, use: "mobile" }] } : {}), ...(pt.addr ? { address: [{ use: "home", text: pt.addr, country: "ID" }] } : {}) });
	for (const n of notes) {
		const start = n.t - 30 * 60000, mid = n.t - 10 * 60000, end = n.t;
		const encUrl = `urn:uuid:${uuid()}`;
		const condUrls: { url: string; display: string }[] = [];
		const dxs = n.dx.filter((d) => d.icd);
		if (!dxs.length) warn.push(`Kunjungan ${dmy(n.t)}: belum ada diagnosis ICD-10.`);
		for (const d of dxs) {
			const fu = add({ resourceType: "Condition", clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: "active", display: "Active" }] }, category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-category", code: "encounter-diagnosis", display: "Encounter Diagnosis" }] }], code: { coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: d.icd, display: d.name }] }, subject: subj, encounter: { reference: encUrl }, recordedDate: iso(end) });
			condUrls.push({ url: fu, display: d.name });
		}
		entries.push({ fullUrl: encUrl, resource: {
			resourceType: "Encounter", identifier: [{ system: `http://sys-ids.kemkes.go.id/encounter/${o.orgId || "ORG"}`, value: n.id }], status: "finished",
			class: { system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: pt.room ? "IMP" : "AMB", display: pt.room ? "inpatient encounter" : "ambulatory" },
			subject: subj, participant: [{ type: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/v3-ParticipationType", code: "ATND", display: "attender" }] }], individual: { reference: pracRef, display: n.by || docName(hub) } }],
			period: { start: iso(start), end: iso(end) }, location: [{ location: { reference: `Location/${o.locId || "ISI-LOCATION"}`, display: o.locName || "Ruang pemeriksaan" } }],
			diagnosis: condUrls.map((c, i) => ({ condition: { reference: c.url, display: c.display }, use: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/diagnosis-role", code: "DD", display: "Discharge diagnosis" }] }, rank: i + 1 })),
			statusHistory: [{ status: "arrived", period: { start: iso(start), end: iso(mid) } }, { status: "in-progress", period: { start: iso(mid), end: iso(end) } }, { status: "finished", period: { start: iso(end), end: iso(end) } }],
			serviceProvider: { reference: `Organization/${o.orgId || "ISI-ORG"}` },
		}, request: { method: "POST", url: "Encounter" } });
		const [sys, dia] = td(n.vit.td);
		for (const v of VIT) {
			const val = v.k === "sys" ? sys : v.k === "dia" ? dia : numv(n.vit[v.k as keyof CpptNote["vit"]]);
			if (val == null) continue;
			add({ resourceType: "Observation", status: "final", category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: v.k === "gds" ? "laboratory" : "vital-signs", display: v.k === "gds" ? "Laboratory" : "Vital Signs" }] }], code: { coding: [{ system: "http://loinc.org", code: v.code, display: v.display }] }, subject: subj, performer: [{ reference: pracRef }], encounter: { reference: encUrl, display: `Kunjungan ${pt.name} ${dmy(n.t)}` }, effectiveDateTime: iso(end), issued: iso(end), valueQuantity: { value: val, unit: v.unit, system: "http://unitsofmeasure.org", code: v.ucum } });
		}
		if (n.s.trim()) add({ resourceType: "Observation", status: "final", category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "survey", display: "Survey" }] }], code: { coding: [{ system: "http://loinc.org", code: "10154-3", display: "Chief complaint Narrative - Reported" }] }, subject: subj, encounter: { reference: encUrl }, effectiveDateTime: iso(end), valueString: n.s.trim().slice(0, 2000) });
		if (n.p.trim()) add({ resourceType: "MedicationRequest", status: "completed", intent: "order", medicationCodeableConcept: { text: n.p.trim().slice(0, 1000) }, subject: subj, encounter: { reference: encUrl }, authoredOn: iso(end), requester: { reference: pracRef }, note: [{ text: "Teks rencana terapi dari MedPro — kode KFA belum dipetakan" }] });
	}
	if (pt.allergy.trim()) for (const a of pt.allergy.split(/[,;]/).map((z) => z.trim()).filter(Boolean)) add({ resourceType: "AllergyIntolerance", clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical", code: "active", display: "Active" }] }, verificationStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification", code: "confirmed", display: "Confirmed" }] }, category: ["medication"], code: { text: a }, patient: subj, recordedDate: iso(Date.now()) });
	return { bundle: { resourceType: "Bundle", type: "transaction", entry: entries }, warn: [...new Set(warn)] };
}

// ------------------------------------------------------------------ PCare
export function buildPcare(hub: HubView, pid: string, n: CpptNote | undefined) {
	const s = st(hub).pc; const x = ext(hub, pid); const v = n?.vit ?? {}; const [sys, dia] = td(v.td);
	const dx = (n?.dx ?? []).filter((d) => d.icd);
	const tgl = dmy(n?.t ?? Date.now());
	const daftar = { kdProviderPeserta: s.kdProvider || null, tglDaftar: tgl, noKartu: x.bpjs, kdPoli: s.kdPoli, keluhan: n?.s.slice(0, 300) || null, kunjSakit: true, sistole: sys ?? 0, diastole: dia ?? 0, beratBadan: numv(v.bb) ?? 0, tinggiBadan: numv(s.tinggi) ?? 0, respRate: numv(v.rr) ?? 0, lingkarPerut: numv(s.lingkar) ?? 0, heartRate: numv(v.n) ?? 0, rujukBalik: 0, kdTkp: s.kdTkp };
	const kunj = { noKunjungan: null, noKartu: x.bpjs, tglDaftar: tgl, kdPoli: null, keluhan: n?.s.slice(0, 300) || "-", kdSadar: s.kdSadar, sistole: sys ?? 0, diastole: dia ?? 0, beratBadan: numv(v.bb) ?? 0, tinggiBadan: numv(s.tinggi) ?? 0, respRate: numv(v.rr) ?? 0, heartRate: numv(v.n) ?? 0, lingkarPerut: numv(s.lingkar) ?? 0, kdStatusPulang: s.kdStatusPulang, tglPulang: tgl, kdDokter: s.kdDokter, kdDiag1: dx[0]?.icd ?? null, kdDiag2: dx[1]?.icd ?? null, kdDiag3: dx[2]?.icd ?? null, kdPoliRujukInternal: null, rujukLanjut: null, kdTacc: -1, alasanTacc: null, anamnesa: [n?.s, n?.o].filter(Boolean).join(" | ").slice(0, 500) || "-", alergiMakan: "00", alergiObat: "00", kdPrognosa: s.kdPrognosa, terapiObat: n?.p.slice(0, 500) || "-", terapiNonObat: n?.instr.slice(0, 300) || "-", bmhp: "-", suhu: v.t ?? "" };
	const warn: string[] = [];
	if (!x.bpjs) warn.push("No. kartu BPJS pasien belum diisi.");
	if (!s.kdDokter) warn.push("Kode dokter PCare belum diisi (muat referensi dokter).");
	if (!dx.length) warn.push("Belum ada diagnosis ICD-10 di CPPT.");
	if (!sys) warn.push("Tekanan darah belum tercatat di CPPT.");
	return { daftar, kunj, warn };
}
const PC_BASE = { dev: "https://apijkn-dev.bpjs-kesehatan.go.id/pcare-rest-dev", prod: "https://apijkn.bpjs-kesehatan.go.id/pcare-rest" };
const b64 = (u: ArrayBuffer | Uint8Array) => { const a = u instanceof Uint8Array ? u : new Uint8Array(u); let s = ""; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function pcHeaders(c: Creds["pc"]) {
	const ts = String(Math.floor(Date.now() / 1000));
	const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(c.secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	const sig = b64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${c.cons}&${ts}`)));
	return { ts, h: { "X-cons-id": c.cons, "X-timestamp": ts, "X-signature": sig, "X-authorization": "Basic " + btoa(`${c.user}:${c.pass}:${c.app || "095"}`), user_key: c.userKey, "Content-Type": "text/plain" } };
}
/** Dekripsi respons PCare: AES-256-CBC (kunci = SHA256(consId+secret+timestamp), IV = 16 byte pertama) lalu LZString. */
export async function pcDecrypt(enc: string, c: Creds["pc"], ts: string): Promise<unknown> {
	const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(c.cons + c.secret + ts)));
	const key = await crypto.subtle.importKey("raw", hash, { name: "AES-CBC" }, false, ["decrypt"]);
	const plain = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-CBC", iv: hash.slice(0, 16) }, key, unb64(enc)));
	const txt = LZString.decompressFromEncodedURIComponent(plain) ?? plain;
	try { return JSON.parse(txt); } catch { return txt; }
}
async function pcCall(hub: HubView, method: "GET" | "POST", path: string, body?: unknown): Promise<{ ok: boolean; meta: string; data: unknown }> {
	const c = creds(hub.plugin).pc; const s = st(hub).pc;
	if (!c.cons || !c.secret || !c.userKey || !c.user) return { ok: false, meta: "Kredensial PCare belum lengkap (tab Pengaturan).", data: null };
	const { ts, h } = await pcHeaders(c);
	try {
		const r = await requestUrl({ url: `${PC_BASE[s.env]}/${path.replace(/^\//, "")}`, method, headers: h, body: body ? JSON.stringify(body) : undefined, throw: false });
		const j = (r.json ?? {}) as { metaData?: { code?: number | string; message?: string }; metadata?: { code?: number | string; message?: string }; response?: unknown };
		const md = j.metaData ?? j.metadata ?? {}; const code = Number(md.code ?? r.status);
		let data: unknown = j.response ?? null;
		if (typeof data === "string" && data.length > 16) { try { data = await pcDecrypt(data, c, ts); } catch { /* biarkan */ } }
		return { ok: code >= 200 && code < 300, meta: `${md.code ?? r.status} ${md.message ?? ""}`.trim(), data };
	} catch (e) { return { ok: false, meta: "Gagal terhubung: " + (e as Error).message, data: null }; }
}

// ------------------------------------------------------------------ SATUSEHAT client
const SS_BASE = { dev: "https://api-satusehat-dev.dto.kemkes.go.id", stg: "https://api-satusehat-stg.dto.kemkes.go.id", prod: "https://api-satusehat.kemkes.go.id" };
let TOKEN: { v: string; exp: number; env: string } | null = null;
async function ssToken(hub: HubView): Promise<string> {
	const s = st(hub).org; const c = creds(hub.plugin).ss;
	if (!c.id || !c.secret) throw new Error("Client ID/Secret SATUSEHAT belum diisi (tab Pengaturan).");
	if (TOKEN && TOKEN.env === s.env && TOKEN.exp > Date.now() + 60000) return TOKEN.v;
	const r = await requestUrl({ url: `${SS_BASE[s.env]}/oauth2/v1/accesstoken?grant_type=client_credentials`, method: "POST", contentType: "application/x-www-form-urlencoded", body: `client_id=${encodeURIComponent(c.id)}&client_secret=${encodeURIComponent(c.secret)}`, throw: false });
	const j = r.json as { access_token?: string; expires_in?: string | number; issue?: unknown };
	if (!j?.access_token) throw new Error(`Token gagal (${r.status}) — periksa Client ID/Secret & lingkungan.`);
	TOKEN = { v: j.access_token, exp: Date.now() + Number(j.expires_in ?? 3599) * 1000, env: s.env };
	return TOKEN.v;
}
async function ssFhir(hub: HubView, method: "GET" | "POST", path: string, body?: unknown): Promise<{ status: number; json: Record<string, unknown> }> {
	const tok = await ssToken(hub); const s = st(hub).org;
	const r = await requestUrl({ url: `${SS_BASE[s.env]}/fhir-r4/v1${path}`, method, headers: { Authorization: `Bearer ${tok}` }, contentType: "application/json", body: body ? JSON.stringify(body) : undefined, throw: false });
	return { status: r.status, json: (r.json ?? {}) as Record<string, unknown> };
}
async function ssLookup(hub: HubView, type: "Patient" | "Practitioner", nik: string): Promise<{ id: string; name: string } | null> {
	const r = await ssFhir(hub, "GET", `/${type}?identifier=${encodeURIComponent(`${NIK}|${nik}`)}`);
	const e = (r.json.entry as { resource?: { id?: string; name?: { text?: string }[] } }[] | undefined)?.[0]?.resource;
	return e?.id ? { id: e.id, name: e.name?.[0]?.text ?? "" } : null;
}

// ------------------------------------------------------------------ CSV
const csvEsc = (v: unknown, sep: string) => { const s = String(v ?? "").replace(/\r?\n/g, " "); return s.includes(sep) || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s; };
function toCsv(rows: unknown[][], sep: string, bom: boolean) { return (bom ? "﻿" : "") + rows.map((r) => r.map((v) => csvEsc(v, sep)).join(sep)).join("\r\n") + "\r\n"; }
function csvPatients(hub: HubView, pts: CpptPatient[]) {
	const rows: unknown[][] = [["no_rm", "nama", "nik", "no_bpjs", "jenis_kelamin", "tempat_lahir", "tanggal_lahir", "umur", "alamat", "no_hp", "alergi", "ruang", "dpjp"]];
	for (const p of pts) { const x = ext(hub, p.id); rows.push([p.rm, p.name, x.nik, x.bpjs, p.sex, x.pob, p.dob, p.age, p.addr, x.phone, p.allergy, p.room, p.dpjp]); }
	return rows;
}
function csvVisits(hub: HubView, pts: CpptPatient[]) {
	const rows: unknown[][] = [["no_rm", "nama", "nik", "no_bpjs", "tanggal", "jam", "subjektif_keluhan", "objektif", "sistole", "diastole", "nadi", "napas", "suhu", "spo2", "berat_badan", "gula_darah", "diagnosis", "icd10", "assessment", "terapi_plan", "instruksi", "dokter"]];
	for (const p of pts) { const x = ext(hub, p.id); for (const n of notesOf(hub, p.id).reverse()) { const d = new Date(n.t); const [s, di] = td(n.vit.td); rows.push([p.rm, p.name, x.nik, x.bpjs, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, d.toTimeString().slice(0, 5), n.s, n.o, s ?? "", di ?? "", n.vit.n ?? "", n.vit.rr ?? "", n.vit.t ?? "", n.vit.spo2 ?? "", n.vit.bb ?? "", n.vit.gds ?? "", n.dx.map((z) => z.name).join("; "), n.dx.map((z) => z.icd).filter(Boolean).join("; "), n.a, n.p, n.instr, n.by]); } }
	return rows;
}

// ------------------------------------------------------------------ UI
const ui = { json: "", jsonKind: "", daftarTxt: "", kunjTxt: "", res: "" }; isianObjek("rme", ui);
/* pasien yang diekspor selalu pasien yang sedang dikerjakan; kunjungan dan data tambahan PCare milik pasien sebelumnya tidak ikut */
penunjukPasien("rme", (h, pid) => { const s = st(h); if (!pid || s.pid === pid) return; s.pid = pid; s.nids = []; Object.assign(s.pc, { tinggi: "", lingkar: "", kdSadar: "01", kdStatusPulang: "3", kdPrognosa: "01" }); });
export function renderRme(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = st(hub);
	pageHead(el, { icon: "database", title: "Ekspor RME, SATUSEHAT & PCare", sub: "Format data pasien untuk rekam medis elektronik nasional (FHIR SATUSEHAT), bridging PCare BPJS, dan impor ke SIMRS/klinik lain (CSV)", color: "#0e7490" });
	tabs(el, [{ id: "satusehat", label: "SATUSEHAT", icon: "heart-pulse" }, { id: "pcare", label: "PCare BPJS", icon: "shield-check" }, { id: "csv", label: "SIMRS lain / CSV", icon: "table" }, { id: "set", label: "Pengaturan", icon: "settings" }, { id: "log", label: "Log", icon: "list" }], s.tab, (id) => { s.tab = id; ui.json = ""; ui.res = ""; hub.renderPage(); });
	if (s.tab === "set") return settings(hub, el);
	if (s.tab === "log") return logView(hub, el);
	if (s.tab === "csv") return csvView(hub, el);
	const c = cppt(hub);
	if (!c.patients.length) { empty(el, "users", "Belum ada pasien CPPT", "Data RME diambil dari pasien & catatan CPPT."); return; }
	if (!c.patients.some((p) => p.id === s.pid)) s.pid = c.patients[0].id;
	const pc = card(el, { title: "1. Pasien & identitas", icon: "user" });
	patientSelect(pc, hub, s.pid, (v) => { s.pid = v || s.pid; s.nids = []; ui.json = ""; hub.renderPage(); }, "Pasien CPPT", false);
	const x = ext(hub, s.pid);
	const r = pc.createDiv("mp-k-row");
	text(r, "NIK", x.nik, (v) => { x.nik = v.replace(/\D/g, ""); if (x.ihs) x.ihs = ""; hub.plugin.requestSave(); }, { ph: "16 digit", w: "220px" });
	text(r, "No. kartu BPJS", x.bpjs, (v) => { x.bpjs = v.replace(/\D/g, ""); hub.plugin.requestSave(); }, { ph: "13 digit", w: "200px" });
	text(r, "No. HP", x.phone, (v) => { x.phone = v; hub.plugin.requestSave(); }, { w: "170px" });
	if (s.tab === "satusehat") text(r, "IHS pasien", x.ihs, (v) => { x.ihs = v.trim(); hub.plugin.requestSave(); }, { ph: "P0…", w: "170px" });
	const ns = notesOf(hub, s.pid);
	const vc = card(el, { title: "2. Kunjungan (catatan CPPT)", icon: "calendar", sub: ns.length ? "Setiap catatan CPPT = satu kunjungan/Encounter" : "Belum ada catatan CPPT" });
	if (!s.nids.length && ns[0]) s.nids = [ns[0].id];
	for (const n of ns.slice(0, 12)) toggle(vc, `${new Date(n.t).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })} — ${n.dx.map((d) => d.icd ? `${d.name} (${d.icd})` : d.name).join("; ") || n.a.slice(0, 60) || "tanpa diagnosis"}`, s.nids.includes(n.id), (on) => { s.nids = on ? [...new Set([...s.nids, n.id])] : s.nids.filter((z) => z !== n.id); if (s.tab === "pcare") s.nids = on ? [n.id] : []; ui.json = ""; hub.renderPage(); });
	const sel = ns.filter((n) => s.nids.includes(n.id));
	if (s.tab === "satusehat") satusehat(hub, el, sel); else pcare(hub, el, sel[0]);
}

function satusehat(hub: HubView, el: HTMLElement, sel: CpptNote[]) {
	const s = st(hub); const x = ext(hub, s.pid); const pt = cppt(hub).patients.find((p) => p.id === s.pid)!;
	const { bundle, warn } = buildFhir(hub, s.pid, sel);
	const k = card(el, { title: "3. FHIR Bundle SATUSEHAT", icon: "braces", sub: `${(bundle.entry as unknown[]).length} resource · Encounter, Condition (ICD-10), Observation (tanda vital LOINC), AllergyIntolerance, MedicationRequest` });
	if (warn.length) alertBox(k, "amber", "Lengkapi sebelum dikirim", warn);
	const r = k.createDiv("mp-k-row");
	btn(r, "Cari IHS pasien (NIK)", "search", async () => { if (!x.nik) { new Notice("Isi NIK pasien dulu"); return; } try { const f = await ssLookup(hub, "Patient", x.nik); if (f) { x.ihs = f.id; hub.plugin.requestSave(); new Notice(`IHS ditemukan: ${f.id} ${f.name}`); logIt(hub, "SATUSEHAT cari pasien", true, `${pt.name} → ${f.id}`); } else { new Notice("Pasien tidak ditemukan di SATUSEHAT"); logIt(hub, "SATUSEHAT cari pasien", false, "tidak ditemukan"); } hub.renderPage(); } catch (e) { new Notice((e as Error).message); logIt(hub, "SATUSEHAT cari pasien", false, (e as Error).message); } }, "soft");
	btn(r, "Salin JSON", "copy", () => void copy(JSON.stringify(bundle, null, 2)), "soft");
	btn(r, "Simpan .json", "file-down", () => void saveVault(hub, `SATUSEHAT ${fname(pt.name)} ${dmy(Date.now())}.json`, JSON.stringify(bundle, null, 2)), "soft");
	btn(r, "Kirim ke SATUSEHAT (beta)", "send", async () => {
		if (!sel.length) { new Notice("Pilih minimal satu kunjungan"); return; }
		if (warn.length && !await tanya("Masih ada data yang belum lengkap:\n• " + warn.join("\n• ") + "\n\nTetap kirim?")) return;
		if (!await tanya(`Kirim ${sel.length} kunjungan ${pt.name} ke SATUSEHAT (${s.org.env.toUpperCase()})?`)) return;
		try { const res = await ssFhir(hub, "POST", "", bundle); const ok = res.status >= 200 && res.status < 300; ui.res = JSON.stringify(res.json, null, 2).slice(0, 6000); logIt(hub, "SATUSEHAT kirim bundle", ok, `${pt.name} · HTTP ${res.status}`); new Notice(ok ? "✅ Terkirim ke SATUSEHAT" : `Gagal (HTTP ${res.status}) — lihat respons`); }
		catch (e) { ui.res = (e as Error).message; logIt(hub, "SATUSEHAT kirim bundle", false, (e as Error).message); new Notice((e as Error).message); }
		hub.renderPage();
	}, "primary");
	const pre = k.createEl("details"); pre.createEl("summary", { text: "Lihat JSON" }); pre.createEl("pre", { cls: "mp-rme-pre", text: JSON.stringify(bundle, null, 2).slice(0, 20000) });
	if (ui.res) { const rr = card(el, { title: "Respons server", icon: "terminal" }); rr.createEl("pre", { cls: "mp-rme-pre", text: ui.res }); }
	note(el, "Pengiriman memerlukan registrasi fasilitas di SATUSEHAT Platform (Organization ID, Client ID & Secret) — uji dulu di lingkungan Staging. Obat dikirim sebagai teks; pemetaan kode KFA belum didukung.", "blue");
}

function pcare(hub: HubView, el: HTMLElement, n: CpptNote | undefined) {
	const s = st(hub); const x = ext(hub, s.pid); const pt = cppt(hub).patients.find((p) => p.id === s.pid)!;
	if (!x.bpjs) { alertBox(el, "slate", "Pasien bukan peserta BPJS?", ["Isi No. kartu BPJS di atas bila pasien memakai BPJS. Pasien umum tidak perlu di-bridging ke PCare."]); }
	const o = card(el, { title: "3. Data tambahan PCare", icon: "sliders" });
	const r = o.createDiv("mp-k-row");
	const sl = (label: string, key: keyof RmeState["pc"], ref: string, def: [string, string][]) => {
		const opts = s.pc.refs[ref]?.length ? s.pc.refs[ref] : def; const cur = String(s.pc[key] ?? "");
		const all = opts.some(([v]) => v === cur) ? opts : [[cur, cur || "—"] as [string, string], ...opts];
		select(r, label, all, cur, (v) => { (s.pc as unknown as Record<string, string>)[key] = v; ui.json = ""; hub.plugin.requestSave(); hub.renderPage(); }, { w: "210px" });
	};
	sl("Poli", "kdPoli", "poli", [["001", "001 · Umum"], ["002", "002 · Gigi"], ["003", "003 · KIA"], ["008", "008 · KB"]]);
	sl("Dokter", "kdDokter", "dokter", [["", "— muat referensi —"]]);
	sl("Kesadaran", "kdSadar", "sadar", [["01", "01 · Compos mentis"], ["02", "02 · Somnolen"], ["03", "03 · Sopor"], ["04", "04 · Koma"]]);
	sl("Status pulang", "kdStatusPulang", "pulang", [["3", "3 · Berobat jalan"], ["4", "4 · Rujuk vertikal"], ["0", "0 · Sembuh"], ["1", "1 · Meninggal"]]);
	const r2 = o.createDiv("mp-k-row");
	text(r2, "Tinggi badan (cm)", s.pc.tinggi, (v) => { s.pc.tinggi = v; hub.plugin.requestSave(); }, { w: "150px" });
	text(r2, "Lingkar perut (cm)", s.pc.lingkar, (v) => { s.pc.lingkar = v; hub.plugin.requestSave(); }, { w: "150px" });
	const rb = o.createDiv("mp-k-row");
	btn(rb, "Muat referensi PCare", "download-cloud", async () => {
		const map: [string, string, (d: Record<string, string>) => [string, string]][] = [["poli", "poli/fktp/0/100", (d) => [d.kdPoli, `${d.kdPoli} · ${d.nmPoli}`]], ["dokter", "dokter/0/100", (d) => [d.kdDokter, `${d.kdDokter} · ${d.nmDokter}`]], ["sadar", "kesadaran", (d) => [d.kdSadar, `${d.kdSadar} · ${d.nmSadar}`]], ["pulang", "statuspulang/rawatInap/false", (d) => [d.kdStatusPulang, `${d.kdStatusPulang} · ${d.nmStatusPulang}`]]];
		let okc = 0;
		for (const [k, path, f] of map) { const res = await pcCall(hub, "GET", path); const list = (res.data as { list?: Record<string, string>[] } | null)?.list; if (res.ok && list?.length) { s.pc.refs[k] = list.map(f); okc++; } else logIt(hub, `PCare ref ${k}`, false, res.meta); }
		hub.plugin.requestSave(); new Notice(okc ? `✅ ${okc}/4 referensi dimuat` : "Referensi gagal dimuat — periksa kredensial & lingkungan"); hub.renderPage();
	}, "soft");
	btn(rb, "Cek peserta", "user-check", async () => {
		if (!x.bpjs) { new Notice("Isi No. kartu BPJS"); return; }
		const res = await pcCall(hub, "GET", `peserta/${x.bpjs}`); const d = res.data as Record<string, unknown> | null;
		ui.res = `${res.meta}\n${JSON.stringify(d, null, 2)}`.slice(0, 5000); logIt(hub, "PCare cek peserta", res.ok, `${pt.name} · ${res.meta}`);
		new Notice(res.ok ? `Peserta: ${String(d?.nama ?? "")} · ${d?.aktif ? "AKTIF" : String(d?.ketAktif ?? "")}` : res.meta); hub.renderPage();
	}, "soft");
	const { daftar, kunj, warn } = buildPcare(hub, s.pid, n);
	if (ui.jsonKind !== s.pid + (n?.id ?? "") || !ui.kunjTxt) { ui.daftarTxt = JSON.stringify(daftar, null, 2); ui.kunjTxt = JSON.stringify(kunj, null, 2); ui.jsonKind = s.pid + (n?.id ?? ""); }
	const k = card(el, { title: "4. Payload PCare", icon: "braces", sub: "Bisa disunting sebelum dikirim · format PCare Web Service v4" });
	if (warn.length) alertBox(k, "amber", "Lengkapi dulu", warn);
	text(k, "Pendaftaran", ui.daftarTxt, (v) => (ui.daftarTxt = v), { area: true, rows: 7, cls: "mp-rme-code" });
	text(k, "Kunjungan", ui.kunjTxt, (v) => (ui.kunjTxt = v), { area: true, rows: 10, cls: "mp-rme-code" });
	const a = k.createDiv("mp-k-row");
	const send = async (kind: "daftar" | "kunj") => {
		let body: unknown; try { body = JSON.parse(kind === "daftar" ? ui.daftarTxt : ui.kunjTxt); } catch { new Notice("JSON tidak valid"); return; }
		if (!await tanya(`Kirim ${kind === "daftar" ? "pendaftaran" : "kunjungan"} ${pt.name} ke PCare (${s.pc.env.toUpperCase()})?`)) return;
		const res = await pcCall(hub, "POST", kind === "daftar" ? s.pc.epDaftar : s.pc.epKunj, body);
		ui.res = `${res.meta}\n${JSON.stringify(res.data, null, 2)}`.slice(0, 5000); logIt(hub, `PCare ${kind === "daftar" ? "pendaftaran" : "kunjungan"}`, res.ok, `${pt.name} · ${res.meta}`);
		new Notice(res.ok ? "✅ Diterima PCare" : `PCare: ${res.meta}`, 7000); hub.renderPage();
	};
	btn(a, "Kirim pendaftaran", "send", () => void send("daftar"), "soft");
	btn(a, "Kirim kunjungan", "send", () => void send("kunj"), "primary");
	btn(a, "Reset dari CPPT", "rotate-ccw", () => { ui.kunjTxt = ""; hub.renderPage(); }, "ghost");
	btn(a, "Salin kunjungan", "copy", () => void copy(ui.kunjTxt), "ghost");
	if (ui.res) { const rr = card(el, { title: "Respons PCare", icon: "terminal" }); rr.createEl("pre", { cls: "mp-rme-pre", text: ui.res }); }
	note(el, "Bridging PCare memerlukan Cons ID, Secret key, user key, serta username & password PCare dari BPJS Kesehatan untuk FKTP Anda. Uji di lingkungan Development terlebih dahulu; kode referensi (poli, dokter, kesadaran, status pulang) sebaiknya dimuat dari server PCare.", "blue");
}

function csvView(hub: HubView, el: HTMLElement) {
	const s = st(hub); const pts = cppt(hub).patients;
	const k = card(el, { title: "Ekspor untuk SIMRS / aplikasi klinik lain", icon: "table", sub: "eClinic, DoctorTool, SIMKlinik, SIMRS Khanza, dan lainnya" });
	k.createDiv({ cls: "mp-k-muted", text: "Format impor tiap aplikasi berbeda dan tidak dipublikasikan, jadi MedPro menyediakan CSV standar (bisa dibuka & dipetakan di Excel/Google Sheets) serta FHIR JSON yang didukung banyak SIMRS modern. Kolom dapat disesuaikan di Excel sebelum diimpor." });
	const r = k.createDiv("mp-k-row");
	seg(r, [[";", "Pemisah ; (Excel Indonesia)"], [",", "Pemisah ,"]], s.csv.sep, (v) => { s.csv.sep = v; hub.plugin.requestSave(); hub.renderPage(); }, "Format CSV");
	toggle(r, "UTF-8 BOM (huruf tidak rusak di Excel)", s.csv.bom, (v) => { s.csv.bom = v; hub.plugin.requestSave(); });
	const a = k.createDiv("mp-k-row");
	const day = dmy(Date.now());
	btn(a, `Pasien.csv (${pts.length})`, "users", () => void saveVault(hub, `Pasien MedPro ${day}.csv`, toCsv(csvPatients(hub, pts), s.csv.sep, s.csv.bom)), "primary");
	btn(a, `Kunjungan.csv (${cppt(hub).notes.length})`, "calendar", () => void saveVault(hub, `Kunjungan MedPro ${day}.csv`, toCsv(csvVisits(hub, pts), s.csv.sep, s.csv.bom)), "primary");
	btn(a, "Semua data FHIR (.json)", "braces", () => {
		const all = { resourceType: "Bundle", type: "collection", timestamp: iso(Date.now()), entry: [] as unknown[] };
		const o = s.org.withPatient; s.org.withPatient = true;
		for (const p of pts) { const b = buildFhir(hub, p.id, notesOf(hub, p.id)).bundle as { entry: { fullUrl: string; resource: unknown }[] }; all.entry.push(...b.entry.map((e) => ({ fullUrl: e.fullUrl, resource: e.resource }))); }
		s.org.withPatient = o;
		void saveVault(hub, `FHIR MedPro ${day}.json`, JSON.stringify(all, null, 2));
	}, "soft");
	const t = card(el, { title: "Kolom CSV", icon: "columns" });
	t.createDiv({ cls: "mp-rme-cols", text: `Pasien: ${(csvPatients(hub, []))[0].join(", ")}\n\nKunjungan: ${(csvVisits(hub, []))[0].join(", ")}` });
	note(el, "File disimpan di folder MedPro/RME di vault. Berisi data pasien rahasia — hapus setelah diimpor dan jangan dibagikan sembarangan.", "amber");
}

function settings(hub: HubView, el: HTMLElement) {
	const s = st(hub); const c = creds(hub.plugin); const sv = () => saveCreds(hub.plugin, c);
	const a = card(el, { title: "SATUSEHAT", icon: "heart-pulse", sub: "Dari SATUSEHAT Platform (satusehat.kemkes.go.id/platform) setelah fasilitas terdaftar" });
	seg(a, [["dev", "Development"], ["stg", "Staging"], ["prod", "Production"]], s.org.env, (v) => { s.org.env = v; TOKEN = null; hub.plugin.requestSave(); hub.renderPage(); }, "Lingkungan");
	const r = a.createDiv("mp-k-row");
	text(r, "Organization ID", s.org.orgId, (v) => { s.org.orgId = v.trim(); hub.plugin.requestSave(); });
	text(r, "Location ID", s.org.locId, (v) => { s.org.locId = v.trim(); hub.plugin.requestSave(); });
	text(r, "Nama lokasi", s.org.locName, (v) => { s.org.locName = v; hub.plugin.requestSave(); }, { ph: "mis. Poli Umum" });
	const r2 = a.createDiv("mp-k-row");
	text(r2, "NIK dokter", s.org.pracNik, (v) => { s.org.pracNik = v.replace(/\D/g, ""); hub.plugin.requestSave(); });
	text(r2, "IHS dokter (Practitioner ID)", s.org.pracIhs, (v) => { s.org.pracIhs = v.trim(); hub.plugin.requestSave(); });
	toggle(a, "Sertakan resource Patient di bundle (untuk SIMRS non-SATUSEHAT)", s.org.withPatient, (v) => { s.org.withPatient = v; hub.plugin.requestSave(); }, "SATUSEHAT memakai IHS pasien hasil pencarian NIK — biasanya dimatikan");
	const r3 = a.createDiv("mp-k-row");
	text(r3, "Client ID", c.ss.id, (v) => { c.ss.id = v.trim(); sv(); });
	text(r3, "Client secret", c.ss.secret, (v) => { c.ss.secret = v.trim(); sv(); }, { type: "password" });
	const ab = a.createDiv("mp-k-row");
	btn(ab, "Uji koneksi", "plug", async () => { try { TOKEN = null; await ssToken(hub); new Notice("✅ Token SATUSEHAT berhasil"); logIt(hub, "SATUSEHAT token", true, s.org.env); } catch (e) { new Notice((e as Error).message); logIt(hub, "SATUSEHAT token", false, (e as Error).message); } }, "soft");
	btn(ab, "Cari IHS dokter", "search", async () => { if (!s.org.pracNik) { new Notice("Isi NIK dokter"); return; } try { const f = await ssLookup(hub, "Practitioner", s.org.pracNik); if (f) { s.org.pracIhs = f.id; hub.plugin.requestSave(); new Notice(`IHS dokter: ${f.id} ${f.name}`); hub.renderPage(); } else new Notice("Dokter tidak ditemukan"); } catch (e) { new Notice((e as Error).message); } }, "soft");
	const b = card(el, { title: "PCare BPJS Kesehatan", icon: "shield-check", sub: "Kredensial bridging FKTP dari BPJS Kesehatan" });
	seg(b, [["dev", "Development"], ["prod", "Production"]], s.pc.env, (v) => { s.pc.env = v; hub.plugin.requestSave(); hub.renderPage(); }, "Lingkungan");
	const p1 = b.createDiv("mp-k-row");
	text(p1, "Cons ID", c.pc.cons, (v) => { c.pc.cons = v.trim(); sv(); });
	text(p1, "Secret key", c.pc.secret, (v) => { c.pc.secret = v.trim(); sv(); }, { type: "password" });
	text(p1, "User key", c.pc.userKey, (v) => { c.pc.userKey = v.trim(); sv(); }, { type: "password" });
	const p2 = b.createDiv("mp-k-row");
	text(p2, "Username PCare", c.pc.user, (v) => { c.pc.user = v.trim(); sv(); });
	text(p2, "Password PCare", c.pc.pass, (v) => { c.pc.pass = v; sv(); }, { type: "password" });
	text(p2, "Kode aplikasi", c.pc.app, (v) => { c.pc.app = v.trim() || "095"; sv(); }, { w: "120px" });
	const p3 = b.createDiv("mp-k-row");
	text(p3, "Kode provider (FKTP)", s.pc.kdProvider, (v) => { s.pc.kdProvider = v.trim(); hub.plugin.requestSave(); });
	text(p3, "Endpoint kunjungan", s.pc.epKunj, (v) => { s.pc.epKunj = v.trim() || "kunjungan"; hub.plugin.requestSave(); });
	text(p3, "Endpoint pendaftaran", s.pc.epDaftar, (v) => { s.pc.epDaftar = v.trim() || "pendaftaran"; hub.plugin.requestSave(); });
	btn(b, "Uji koneksi (kesadaran)", "plug", async () => { const res = await pcCall(hub, "GET", "kesadaran"); logIt(hub, "PCare uji", res.ok, res.meta); new Notice(res.ok ? "✅ Terhubung ke PCare" : res.meta, 7000); }, "soft");
	note(el, "Kredensial disimpan hanya di perangkat ini (tidak ikut file data plugin/sinkronisasi). Isi ulang di setiap perangkat. Alamat server: SATUSEHAT api-satusehat(-stg/-dev).kemkes.go.id; PCare apijkn(-dev).bpjs-kesehatan.go.id.", "slate");
	// identitas dokter dipakai lewat docName()
}

function logView(hub: HubView, el: HTMLElement) {
	const L = st(hub).log;
	if (!L.length) { empty(el, "list", "Belum ada aktivitas", "Pencarian IHS, uji koneksi, dan pengiriman tercatat di sini."); return; }
	const k = card(el, { title: "Log integrasi", icon: "list" });
	for (const it of L) k.createDiv({ cls: "mp-qr-log", text: `${it.ok ? "✅" : "⚠️"} ${it.k} · ${new Date(it.t).toLocaleString("id-ID")}\n${it.msg}` });
	btn(k, "Hapus log", "trash", () => { st(hub).log = []; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
}
