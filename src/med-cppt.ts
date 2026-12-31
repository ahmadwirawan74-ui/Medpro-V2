/**
 * CPPT (Catatan Perkembangan Pasien Terintegrasi) — versi dokter, format SOAP.
 * Data disimpan di data plugin (data.json, tidak pernah diunggah). Fitur: daftar pasien, catatan SOAP dengan
 * tanda vital terstruktur, pemilih diagnosis + ICD-10 dari database penyakit, sisip resep (dosis menyesuaikan
 * BB/usia), salin dari catatan sebelumnya, grafik tren tanda vital, ekspor PDF (format formulir CPPT) & Markdown.
 */
import { ambilDraf, bacaKursor, buangDraf, pasangKursor, simpanDraf, type DrafC } from "./alur/draf";
import { hapusPasienIP } from "./instruments/core/pasien";
import { hapusPasienA10 } from "./alur/pasien";
import { Notice, TFile, normalizePath, setIcon } from "obsidian";
import { caseStats, followUpCard, isoD, losDays, openLabOcr, patientTodos, wardBoard } from "./cppt-plus";
import { labTrenFor } from "./f-labtren";
import { teamPill, teamReady, teamSync } from "./f-sync";
import type { HubView } from "./hub-view";
import { hapusKonteks, ikutPasien, kunjunganKini, lupakanFakta, nilaiP, pakaiPasien, terapkan } from "./padu/pasien";
import { tandaiAsesmen } from "./padu/laci";
import { siar } from "./padu/peristiwa";
import { pantauKolom, tanganiSisip } from "./padu/sisip";
import { keRuang } from "./padu/ruang";
import { penunjukPasien } from "./shell/state";
import { newPfState, pfPanel } from "./f-pfcppt";
import { openQrFor } from "./f-qr";
import { photoSection } from "./f-foto";
import { archive, ShFolder, TAB_COLORS } from "./f-shelf";
import { DISEASES, Disease } from "./med-dis";
import { apls } from "./med-engine";
import { parseAgeMonths, rxLine } from "./med-rx";
import { copyText, disclaimer, med } from "./medis";
import { acc, chipRow, heroCard, ibtn, nrm } from "./med-ui";
import { footerPages, kop, newPdf, para, pdfSafe, safeName, savePdf } from "./med-pdf";
import { btn } from "./util";
import { play } from "./sound";
import { jagaForPatient } from "./med-jaga";
import { labSummary } from "./f-labtren";
import { setHubTab } from "./tab-hub";
import { autoSev, vitToK } from "./rawat";
import { news2 } from "./klinik"; import { patientAge } from "./f-common";

// ---------------------------------------------------------------- data
export interface CpptVit { td?: string; n?: string; rr?: string; t?: string; spo2?: string; gcs?: string; nyeri?: string; bb?: string; gds?: string }
export interface CpptDx { name: string; icd: string; id?: string }
export interface CpptNote { id: string; pid: string; t: number; s: string; o: string; a: string; p: string; instr: string; vit: CpptVit; dx: CpptDx[]; by: string; edited?: number }
export interface CpptPatient { id: string; name: string; rm: string; sex: "L" | "P" | ""; dob: string; age: string; addr: string; allergy: string; room: string; dpjp: string; created: number; done?: boolean; bed?: string; admit?: string; ctrl?: string; doneAt?: number; demo?: boolean }
export interface CpptHeader { faskes: string; unit: string; addr: string }
export interface CpptState { patients: CpptPatient[]; notes: CpptNote[]; header: CpptHeader }
type Pending = { s?: string; o?: string; a?: string; p?: string; dx?: CpptDx[] };

export function cppt(hub: HubView): CpptState {
	const m = med(hub.plugin) as ReturnType<typeof med> & { cppt?: CpptState };
	m.cppt ??= { patients: [], notes: [], header: { faskes: "", unit: "", addr: "" } };
	const c = m.cppt;
	c.patients ??= []; c.notes ??= []; c.header ??= { faskes: "", unit: "", addr: "" };
	return c;
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const VIT: [keyof CpptVit, string, string, string][] = [
	["td", "TD", "mmHg", "120/80"], ["n", "Nadi", "x/mnt", "80"], ["rr", "RR", "x/mnt", "18"], ["t", "Suhu", "°C", "36,7"], ["spo2", "SpO₂", "%", "98"],
	["gcs", "GCS", "", "E4V5M6"], ["nyeri", "Nyeri", "/10", "0"], ["bb", "BB", "kg", "60"], ["gds", "GDS", "mg/dL", "110"],
];
const fnum = (v?: string) => { const n = parseFloat((v ?? "").replace(",", ".")); return isFinite(n) ? n : NaN; };
/** Tandai tanda vital di luar rentang dewasa yang lazim. */
function vitBad(k: keyof CpptVit, v?: string): boolean {
	if (!v) return false;
	if (k === "td") { const [s, d] = v.split("/").map((x) => fnum(x)); return s >= 140 || s < 90 || d >= 90; }
	const n = fnum(v);
	if (!isFinite(n)) return false;
	return ({ n: n > 100 || n < 60, rr: n > 20 || n < 12, t: n >= 37.5 || n < 35.5, spo2: n < 95, nyeri: n >= 4, gds: n >= 200 || n < 70, bb: false, gcs: false } as Record<string, boolean>)[k] ?? false;
}
const vitLine = (v: CpptVit) => VIT.filter(([k]) => v[k]).map(([k, l, u]) => `${l} ${v[k]}${u && !u.startsWith("/") ? " " + u : u}`).join(", ");
const fmtDT = (t: number) => new Date(t).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const fmtD = (t: number) => new Date(t).toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" });
const fmtT = (t: number) => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
function ageOf(pt: CpptPatient): string {
	if (pt.dob) {
		const b = new Date(pt.dob), n = new Date();
		if (!isNaN(b.getTime())) {
			let mo = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth();
			if (n.getDate() < b.getDate()) mo--;
			return mo >= 24 ? `${Math.floor(mo / 12)} tahun` : mo >= 1 ? `${mo} bulan` : `${Math.max(0, Math.floor((n.getTime() - b.getTime()) / 864e5))} hari`;
		}
	}
	return pt.age;
}
const ago = (t: number) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? "baru saja" : m < 60 ? `${m} mnt lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`; };
export const noAllergy = (a: string) => !a.trim() || /^(tidak ada|tidak|disangkal|negatif|-|tak ada)$/i.test(a.trim());
type Sev6 = { sev: string; score: number | null };
const sevOf6 = (hub: HubView, pid: string): Sev6 => { try { return autoSev(hub, pid); } catch { return { sev: "", score: null }; } };
/** 4.6: lolos saringan daftar (Aktif/Selesai/Semua + ubin Belum SOAP/Hari ini/Kritis). */
function passFilt(hub: HubView, c: CpptState, x: CpptPatient): boolean {
	const today = isoD();
	const hasToday = () => c.notes.some((n) => n.pid === x.id && isoD(new Date(n.t)) === today);
	switch (C.filt) {
		case "semua": return true;
		case "selesai": return !!x.done;
		case "belum": return !x.done && !hasToday();
		case "hari": return hasToday();
		case "kritis": { const v = sevOf6(hub, x.id).sev; return !x.done && (v === "kritis" || v === "waspada"); }
		default: return !x.done;
	}
}
const notesOf = (c: CpptState, pid: string) => c.notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t);
const docName = (hub: HubView) => { const d = med(hub.plugin).doc!; return d.name ? (d.name.toLowerCase().startsWith("dr") ? d.name : `dr. ${d.name}`) : "Dokter"; };

// ---------------------------------------------------------------- state halaman
const C = { view: "list" as "list" | "patient" | "edit" | "pform", pid: "", nid: "", q: "", filt: "aktif", pending: null as Pending | null, draft: null as CpptNote | null, pfOpen: false, pf: newPfState(), arch: false, archOpen: "", mode: "daftar" as "daftar" | "ruang" | "arsip" | "stat", back: "" };

// 10.1: pasien aktif berganti dari halaman lain. Draf yang sedang ditulis sudah tersimpan pada pasiennya; editor tidak boleh tetap terbuka untuk pasien lama.
penunjukPasien("cppt", (_h, pid) => { if (C.pid === pid) return; C.pid = pid; C.view = pid ? "patient" : "list"; C.nid = ""; C.draft = null; C.back = ""; C.pending = null; C.pfOpen = false; C.pf = newPfState(); });
/** Buka pasien di CPPT: selalu lewat konteks pasien, supaya bilah, resep, dan alat ikut berpindah. Isian yang menunggu pasien tetap dibawa. */
function pilihC(hub: HubView, pid: string, view: typeof C.view) { const pd = C.pending; pakaiPasien(hub, pid); C.pending = pd; C.pid = pid; C.view = view; if (view === "edit") { C.nid = ""; C.draft = null; } }

// 4.6: draf SOAP tersimpan otomatis (bertahan walau pindah halaman / aplikasi ditutup)
type CpDraft = DrafC;
const cx = (hub: HubView) => (((med(hub.plugin) as unknown as { x?: Record<string, unknown> }).x ??= {}) as { cpDraft?: CpDraft; cpDrafs?: Record<string, CpDraft> });
export function cpptDraftInfo(hub: HubView): { name: string; t: number; editing: boolean } | null {
	const d = cx(hub).cpDraft; if (!d || Date.now() - d.t > 3 * 864e5) return null;
	const pt = cppt(hub).patients.find((x) => x.id === d.pid); if (!pt) return null;
	return { name: pt.name, t: d.t, editing: hub.page === "medcppt" && C.view === "edit" && C.pid === d.pid };
}
export function cpptResumeDraft(hub: HubView) {
	const d = cx(hub).cpDraft; if (!d) return;
	pilihC(hub, d.pid, "edit"); C.nid = d.nid; C.draft = d.note; C.back = "";
	setHubTab(hub, "rawat", "cppt");
	if (hub.page === "medcppt") hub.renderPage(); else hub.navigate("medcppt");
}

/** 10.1: buka draf tertentu milik satu pasien. Pasien aktif ikut berpindah; isi draf tidak pernah dipindah ke pasien lain. */
export function cpptOpenDraft(hub: HubView, pid: string, nid = "") { const d = ambilDraf(hub, pid, nid); pilihC(hub, pid, "edit"); C.nid = nid; C.draft = null; C.back = ""; C.pending = null; if (!d) C.view = "patient"; setHubTab(hub, "rawat", "cppt"); if (hub.page === "medcppt") hub.renderPage(); else hub.navigate("medcppt"); }

/** 10.1: sunting catatan tersimpan dari ruang pasien. Bila ada suntingan yang belum disimpan, suntingan itu yang dilanjutkan. */
export function cpptEditNote(hub: HubView, pid: string, nid: string) { pilihC(hub, pid, "edit"); C.nid = nid; C.draft = null; C.back = ""; C.pending = null; setHubTab(hub, "rawat", "cppt"); if (hub.page === "medcppt") hub.renderPage(); else hub.navigate("medcppt"); }

/** Dipanggil dari penyakit/PF/resep: buka CPPT dengan isian awal. */
/** Terapi dan edukasi yang diambil dari materi penyakit. Diberi keterangan supaya tidak terbaca sebagai keputusan yang sudah dibuat untuk pasien ini. */
export const dariMateri = (L: string[]): string => ["Panduan dari materi, pilih dan sesuaikan dengan pasien:", ...L.map((x) => `- ${x}`)].join("\n");
export function cpptPrefill(hub: HubView, pre: Pending) {
	if (tanganiSisip(hub, [pre.s, pre.o, pre.a, pre.p, pre.dx?.length ? `Diagnosis: ${pre.dx.map((d) => d.name).join("; ")}` : ""].filter(Boolean).join("\n"), pre.s ? "s" : pre.o ? "o" : pre.p ? "p" : "a")) return;
	C.pending = pre; C.back = "";
	setHubTab(hub, "rawat", "cppt");
	const c = cppt(hub);
	if (C.pid && c.patients.some((x) => x.id === C.pid)) { C.view = "edit"; C.nid = ""; C.draft = null; }
	else C.view = "list";
	if (hub.page === "medcppt") hub.renderPage(); else hub.navigate("medcppt");
	if (C.view === "list") new Notice("Pilih pasien (atau tambah pasien baru) untuk membuat catatan CPPT dengan data ini.");
}

/** 4.1: prefill SOAP langsung untuk pasien tertentu (mis. pasien aktif). */
export function cpptPrefillFor(hub: HubView, pid: string, pre: Pending) { if ((hub as { sisipkan?: unknown }).sisipkan) { cpptPrefill(hub, pre); return; } if (pid && cppt(hub).patients.some((x) => x.id === pid)) pilihC(hub, pid, C.view); cpptPrefill(hub, pre); }

let lastViewKey = "";
export function renderMedCppt(hub: HubView, el: HTMLElement) {
	const c = cppt(hub);
	el.addClass("mp-cp-page");
	// 4.6: berpindah tampilan (daftar ↔ pasien ↔ editor) selalu mulai dari atas
	const vk = `${C.view}|${C.pid}|${C.nid}`;
	if (lastViewKey && vk !== lastViewKey) hub.scrollTopNext = true;
	lastViewKey = vk;
	const pt = c.patients.find((x) => x.id === C.pid);
	if ((C.view === "patient" || C.view === "edit") && !pt) C.view = "list"; else if (pt && C.view !== "list") ikutPasien(hub, pt.id);
	if (C.view === "pform") return patientForm(hub, el, c, C.pid ? pt : undefined);
	if (C.view === "edit" && pt) return editor(hub, el, c, pt);
	if (C.view === "patient" && pt) return patientView(hub, el, c, pt);
	return listView(hub, el, c);
}

// ================================================================ daftar pasien
function drawArchive(hub: HubView, host: HTMLElement, c: CpptState) {
	const q = nrm(C.q);
	let xs = c.patients.filter((x) => passFilt(hub, c, x));
	const last = (x: CpptPatient) => notesOf(c, x.id)[0];
	if (q) xs = xs.filter((x) => nrm([x.name, x.rm, x.room, ...(last(x)?.dx.map((d) => d.name + " " + d.icd) ?? [])].join(" ")).includes(q));
	xs.sort((a, b) => (last(b)?.t ?? b.created) - (last(a)?.t ?? a.created));
	const folders: ShFolder[] = xs.map((x, i) => {
		const ns = notesOf(c, x.id); const ln = ns[0];
		return { id: x.id, title: x.name || "(tanpa nama)", code: x.rm ? `RM ${x.rm}` : x.room || `P-${String(i + 1).padStart(3, "0")}`, color: x.done ? "#94a3b8" : TAB_COLORS[i % TAB_COLORS.length], date: x.created,
			summary: [ln?.dx.length ? `A: ${ln.dx.map((d) => d.name).join("; ")}` : ln?.a ? `A: ${ln.a}` : "Belum ada asesmen", ln ? `Terakhir ${fmtDT(ln.t)} · ${ns.length} catatan` : "", x.allergy ? `⚠ alergi ${x.allergy}` : ""].filter(Boolean).join(" · "),
			items: ns.slice(0, 6).map((n) => ({ id: n.id, title: fmtDT(n.t), sub: n.dx.map((d) => d.name).join("; ") || n.a.slice(0, 60), summary: noteText(n).slice(0, 140), open: () => { pilihC(hub, x.id, "patient"); hub.renderPage(); } })),
			open: () => { pilihC(hub, x.id, C.pending ? "edit" : "patient"); hub.renderPage(); } };
	});
	archive(host, folders, { openId: C.archOpen, onToggle: (id) => { C.archOpen = id; hub.renderPage(); }, empty: "Tidak ada pasien" });
}

let lastAuto = 0;
function listView(hub: HubView, el: HTMLElement, c: CpptState) {
	const p = hub.plugin;
	if (teamReady(p) && Date.now() - lastAuto > 20000) { lastAuto = Date.now(); void teamSync(p); }
	const today = isoD();
	const act = c.patients.filter((x) => !x.done);
	const todayNotes = c.notes.filter((n) => isoD(new Date(n.t)) === today);
	const hasToday = (x: CpptPatient) => todayNotes.some((n) => n.pid === x.id);
	const sevMap = new Map(c.patients.map((x) => [x.id, sevOf6(hub, x.id)] as const));
	const crit = act.filter((x) => { const v = sevMap.get(x.id)?.sev; return v === "kritis" || v === "waspada"; });
	const belum = act.filter((x) => !hasToday(x));
	const newPt = () => { C.pid = ""; C.view = "pform"; hub.renderPage(); };

	// 4.6: hero CPPT — tanggal, aksi, dan ubin status yang sekaligus menjadi saringan
	const hero = el.createDiv("mp-cp6-hero");
	const ht = hero.createDiv("mp-cp6-htop");
	setIcon(ht.createDiv("mp-cp6-hic"), "clipboard-list");
	const tt = ht.createDiv("mp-grow");
	tt.createDiv({ cls: "mp-cp6-hk", text: new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) });
	tt.createEl("h2", { cls: "mp-cp6-ht", text: "CPPT" });
	tt.createDiv({ cls: "mp-cp6-hs", text: `Catatan Perkembangan Pasien Terintegrasi · ${c.notes.length} catatan SOAP` });
	const ha = hero.createDiv("mp-cp6-hact");
	ibtn(ha, "user-plus", "Pasien baru", newPt, "mp-cp-newpt is-primary");
	teamPill(hub, ha);
	const stats = hero.createDiv("mp-cp6-stats");
	const tile = (id: string, ic: string, n: number, l: string, tone = "") => {
		const b = stats.createEl("button", { cls: `mp-cp6-st${tone ? " is-" + tone : ""}${C.filt === id ? " is-on" : ""}`, attr: { "data-f": id } });
		b.createSpan({ cls: "mp-cp6-sti", text: ic });
		const t = b.createDiv(); t.createDiv({ cls: "mp-cp6-stv", text: String(n) }); t.createDiv({ cls: "mp-cp6-stl", text: l });
		b.onclick = () => { C.filt = C.filt === id && id !== "aktif" ? "aktif" : id; C.mode = "daftar"; hub.renderPage(); };
	};
	tile("aktif", "🛏️", act.length, "pasien aktif");
	tile("belum", "✍️", belum.length, "belum SOAP hari ini", belum.length ? "amber" : "");
	tile("hari", "📝", todayNotes.length, "catatan hari ini", todayNotes.length ? "green" : "");
	tile("kritis", "🚨", crit.length, "kritis/waspada", crit.length ? "red" : "");

	if (C.pending) {
		const bn = el.createDiv("mp-cp-banner");
		bn.createDiv({ text: `✍️ Ada isian dari ${C.pending.dx?.length ? `diagnosis “${C.pending.dx[0].name}”` : C.pending.o ? "pemeriksaan fisik" : "resep"} — pilih pasien di bawah atau tambah pasien baru.` });
		btn(bn, { text: "Batalkan", cls: "mp-btn-sm mp-btn-ghost", onClick: () => { C.pending = null; hub.renderPage(); } });
	}
	const box = el.createDiv("mp-md-search mp-mx-search");
	box.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const inp = box.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari nama, No. RM, ruang, atau diagnosis…" } });
	inp.value = C.q;
	const FL: Record<string, string> = { belum: "✍️ Belum SOAP hari ini", hari: "📝 Dicatat hari ini", kritis: "🚨 Kritis/waspada" };
	chipRow(el, [{ id: "aktif", label: "Aktif", icon: "🟢", n: act.length }, { id: "selesai", label: "Selesai/pulang", icon: "✅", n: c.patients.length - act.length }, { id: "semua", label: "Semua", icon: "👥", n: c.patients.length }], C.filt in FL ? "" : C.filt, (v) => { C.filt = v; hub.renderPage(); });
	if (C.filt in FL) { const fb = el.createDiv("mp-cp6-fon"); fb.createSpan({ text: `Saringan: ${FL[C.filt]}` }); const x = fb.createEl("button", { text: "✕ hapus saringan" }); x.onclick = () => { C.filt = "aktif"; hub.renderPage(); }; }
	if (C.arch && C.mode === "daftar") { C.mode = "arsip"; C.arch = false; }
	const vt = el.createDiv("mp-cpx-views");
	for (const [id, ic, l] of [["daftar", "list", "Daftar"], ["ruang", "bed-double", "Visite per ruangan"], ["arsip", "folder-archive", "Arsip map"], ["stat", "bar-chart-3", "Statistik kasus"]] as [typeof C.mode, string, string][]) {
		const b = vt.createEl("button", { cls: "mp-cpx-view" + (C.mode === id ? " is-on" : ""), attr: { "data-mode": id } }); setIcon(b.createSpan(), ic); b.createSpan({ text: l });
		b.onclick = () => { C.mode = id; hub.renderPage(); };
	}
	const list = el.createDiv("mp-cp-list");
	const draw = () => {
		list.empty();
		if (C.mode === "arsip") { drawArchive(hub, list, c); return; }
		if (C.mode === "ruang") { wardBoard(hub, list, c, (pid) => { pilihC(hub, pid, "patient"); hub.renderPage(); }); return; }
		if (C.mode === "stat") { caseStats(hub, list, c); return; }
		const q = nrm(C.q);
		let xs = c.patients.filter((x) => passFilt(hub, c, x));
		const last = (x: CpptPatient) => notesOf(c, x.id)[0];
		if (q) xs = xs.filter((x) => nrm([x.name, x.rm, x.room, ...(last(x)?.dx.map((d) => d.name + " " + d.icd) ?? [])].join(" ")).includes(q));
		// urutan: yang perlu perhatian & belum dicatat hari ini lebih dulu, lalu catatan terbaru
		const rank = (x: CpptPatient) => { const v = sevMap.get(x.id)?.sev; return (x.done ? 10 : 0) + (v === "kritis" ? 0 : v === "waspada" ? 1 : 2) + (hasToday(x) ? 3 : 0); };
		xs.sort((a, b) => rank(a) - rank(b) || (last(b)?.t ?? b.created) - (last(a)?.t ?? a.created));
		if (!c.patients.length) {
			const e = list.createDiv("mp-cp-empty mp-cp6-empty");
			e.createDiv({ cls: "mp-cp-empty-ic", text: "📋" });
			e.createDiv({ cls: "mp-strong", text: "Belum ada pasien" });
			e.createDiv({ cls: "mp-small mp-muted", text: "Tambahkan pasien, lalu tulis catatan SOAP harian. Semua data tersimpan lokal di perangkat ini (data plugin) dan bisa diekspor ke PDF." });
			btn(e, { text: "Tambah pasien pertama", icon: "user-plus", cls: "mp-btn-primary", onClick: newPt });
			return;
		}
		if (!xs.length) list.createDiv({ cls: "mp-md-empty", text: C.filt === "belum" ? "🎉 Semua pasien aktif sudah punya SOAP hari ini." : "Tidak ada pasien yang cocok." });
		xs.forEach((x, i) => {
			const ln = last(x);
			const ns = notesOf(c, x.id);
			const sv = sevMap.get(x.id) ?? { sev: "", score: null };
			const card = list.createDiv({ cls: "mp-cp-card mp-cp6-card" + (x.done ? " is-done" : "") + (sv.sev ? " is-sev-" + sv.sev : ""), attr: { role: "button", tabindex: "0" } });
			card.style.setProperty("--i", String(Math.min(i, 12)));
			const av = card.createDiv({ cls: "mp-cp-av", text: (x.name.replace(/^(tn|ny|nn|an|by|sdr|sdri)\.?\s+/i, "").trim()[0] ?? "?").toUpperCase() });
			av.toggleClass("is-p", x.sex === "P");
			const t = card.createDiv("mp-grow mp-cp6-cm");
			const nr = t.createDiv("mp-cp6-nrow");
			nr.createSpan({ cls: "mp-cp-name", text: x.name || "(tanpa nama)" });
			if (sv.sev && sv.score !== null) nr.createSpan({ cls: "mp-cp6-sev is-" + sv.sev, text: `NEWS2 ${sv.score}` });
			t.createDiv({ cls: "mp-small mp-muted", text: [x.rm ? `RM ${x.rm}` : "", [x.sex, ageOf(x)].filter(Boolean).join(", "), [x.room, x.bed ? `bed ${x.bed}` : ""].filter(Boolean).join(" ")].filter(Boolean).join(" · ") });
			if (ln?.dx.length) t.createDiv({ cls: "mp-cp-dxline", text: `A: ${ln.dx.map((d) => d.name).join("; ")}` });
			else if (ln?.a.trim()) t.createDiv({ cls: "mp-cp-dxline", text: `A: ${ln.a.trim().split("\n")[0]}` });
			const tg = t.createDiv("mp-cp6-tags");
			if (!x.done) tg.createSpan({ cls: "mp-cp6-tag " + (hasToday(x) ? "is-ok" : "is-due"), text: hasToday(x) ? "✓ SOAP hari ini" : "✍️ Belum SOAP hari ini" });
			else tg.createSpan({ cls: "mp-cp6-tag", text: "✅ Pulang/selesai" });
			tg.createSpan({ cls: "mp-cp6-tag", text: `🛏️ Hari ke-${losDays(x)}` });
			if (!noAllergy(x.allergy)) tg.createSpan({ cls: "mp-cp6-tag is-al", text: `⚠ ${x.allergy.length > 18 ? "alergi" : x.allergy}` });
			tg.createSpan({ cls: "mp-cp6-tag is-mut", text: ln ? `🕘 ${ago(ln.t)} · ${ns.length} catatan` : "belum ada catatan" });
			const qa = card.createEl("button", { cls: "mp-cp6-qa", attr: { "aria-label": `Tulis SOAP untuk ${x.name}`, title: "Tulis SOAP baru" } });
			setIcon(qa.createSpan(), "square-pen"); qa.createSpan({ cls: "mp-cp6-qal", text: "SOAP" });
			qa.onclick = (e) => { e.stopPropagation(); pilihC(hub, x.id, "edit"); hub.renderPage(); };
			const open = () => { pilihC(hub, x.id, C.pending ? "edit" : "patient"); hub.renderPage(); };
			card.onclick = open;
			card.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
		});
	};
	inp.oninput = () => { C.q = inp.value; draw(); };
	draw();
	headerSettings(hub, el, c);
	const pv = el.createDiv("mp-cp-privacy");
	pv.setText("🔒 Data pasien hanya disimpan di data plugin pada perangkat ini (tidak di catatan vault, tidak diunggah). Ekspor PDF/Markdown akan membuat file di vault Anda — jaga kerahasiaannya sesuai UU Praktik Kedokteran & PMK Rekam Medis.");
}

function headerSettings(hub: HubView, el: HTMLElement, c: CpptState) {
	const p = hub.plugin;
	const m = med(p);
	const d = m.doc!;
	const body = acc(el, "🏥", `Kop & identitas dokter${c.header.faskes ? ` — ${c.header.faskes}` : ""}`, false);
	const f = body.createDiv("mp-cp-form");
	const inp = (label: string, val: string, on: (v: string) => void, ph = "") => { const w = f.createDiv("mp-md-field"); w.createEl("label", { text: label }); const i = w.createEl("input", { type: "text", cls: "mp-md-in", attr: { placeholder: ph } }); i.value = val; i.oninput = () => { on(i.value); p.requestSave(); }; return i; };
	inp("Nama fasilitas kesehatan", c.header.faskes, (v) => (c.header.faskes = v), "RSUD / Puskesmas / Klinik …");
	inp("Unit/ruang", c.header.unit, (v) => (c.header.unit = v), "IGD / Rawat inap / Poli umum");
	inp("Alamat fasilitas", c.header.addr, (v) => (c.header.addr = v), "Jl. …");
	inp("Nama dokter", d.name, (v) => (d.name = v), "dr. Nama Anda");
	inp("No. SIP", d.sip, (v) => (d.sip = v), "SIP …");
	body.createDiv({ cls: "mp-small mp-muted", text: "Nama dokter & SIP dipakai bersama dengan kop resep." });
}

// ================================================================ form pasien
const PFX: [string, "L" | "P" | ""][] = [["Tn.", "L"], ["Ny.", "P"], ["Nn.", "P"], ["Sdr.", "L"], ["An.", ""], ["By.", ""]];
const ALG = ["Tidak ada", "Penisilin", "Sulfa", "OAINS", "Seafood", "Telur", "Susu sapi", "Lateks"];
function patientForm(hub: HubView, el: HTMLElement, c: CpptState, pt?: CpptPatient) {
	const p = hub.plugin;
	const x: CpptPatient = pt ? { ...pt } : { id: uid(), name: "", rm: "", sex: "", dob: "", age: "", addr: "", allergy: "", room: "", dpjp: docName(hub), created: Date.now() };
	const top = el.createDiv("mp-dz-dtop mp-mx-top");
	btn(top, { icon: "arrow-left", text: pt ? "Kembali" : "Daftar pasien", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { if (C.back === "ruang") { C.back = ""; C.view = pt ? "patient" : "list"; keRuang(hub, pt ? pt.id : C.pid); return; } C.view = pt ? "patient" : "list"; hub.renderPage(); } });
	el.createEl("h2", { cls: "mp-cp6-ftitle", text: pt ? "✏️ Edit identitas pasien" : "👤 Pasien baru" });
	// kartu pratinjau identitas — ikut berubah saat mengetik
	const pv = el.createDiv("mp-cp6-pv");
	const pav = pv.createDiv("mp-cp-av mp-cp6-pvav");
	const pvt = pv.createDiv("mp-grow");
	const pvn = pvt.createDiv("mp-cp6-pvn"); const pvm = pvt.createDiv("mp-cp6-pvm");
	pv.createDiv({ cls: "mp-cp6-pvk", text: pt ? "EDIT" : "BARU" });
	const upd = () => {
		pav.setText((x.name.replace(/^(tn|ny|nn|an|by|sdr|sdri)\.?\s+/i, "").trim()[0] ?? "?").toUpperCase());
		pav.toggleClass("is-p", x.sex === "P");
		pvn.setText(x.name.trim() || "Nama pasien");
		pvm.setText([x.rm && `RM ${x.rm}`, [x.sex === "L" ? "Laki-laki" : x.sex === "P" ? "Perempuan" : "", ageOf(x)].filter(Boolean).join(", "), [x.room, x.bed && `bed ${x.bed}`].filter(Boolean).join(" "), !noAllergy(x.allergy) && `⚠ ${x.allergy}`].filter(Boolean).join(" · ") || "Isi identitas di bawah — tersimpan lokal di perangkat ini");
	};
	const sec = (ic: string, t: string, sub = "") => { const s0 = el.createDiv("mp-cp6-fsec"); const h = s0.createDiv("mp-cp6-fsh"); h.createSpan({ cls: "mp-cp6-fsi", text: ic }); const ht = h.createDiv(); ht.createDiv({ cls: "mp-cp6-fst", text: t }); if (sub) ht.createDiv({ cls: "mp-cp6-fss", text: sub }); return s0.createDiv("mp-cp-form mp-cp-pform"); };
	const field = (f: HTMLElement, label: string, k: keyof CpptPatient, ph = "", type = "text", wide = false) => {
		const w = f.createDiv("mp-md-field" + (wide ? " is-wide" : ""));
		w.createEl("label", { text: label });
		const i = w.createEl("input", { type, cls: "mp-md-in mp-cp-in-" + k, attr: { placeholder: ph } });
		i.value = String(x[k] ?? "");
		i.oninput = () => { (x as unknown as Record<string, string>)[k] = i.value; if (k === "dob") ageHint.setText(i.value ? `Umur: ${ageOf(x)}` : ""); upd(); };
		return { i, w };
	};
	const chips = (w: HTMLElement, items: string[], on: (v: string) => void, isOn: (v: string) => boolean = () => false) => {
		const r = w.createDiv("mp-cp6-chips");
		const paint = () => r.querySelectorAll<HTMLElement>(".mp-cp6-chip").forEach((b) => b.toggleClass("is-on", isOn(b.dataset.v ?? "")));
		for (const v of items) { const b = r.createEl("button", { cls: "mp-cp6-chip", text: v, attr: { "data-v": v } }); b.onclick = (e) => { e.preventDefault(); on(v); paint(); upd(); }; }
		paint();
		return paint;
	};
	// 1. Identitas
	const f1 = sec("🪪", "Identitas", "Ketuk sapaan untuk menambahkannya di depan nama");
	const nm = field(f1, "Nama pasien *", "name", "Tn./Ny./An. …", "text", true);
	chips(nm.w, PFX.map(([v]) => v), (v) => {
		const base = x.name.replace(/^(tn|ny|nn|an|by|sdr|sdri)\.?\s*/i, "");
		x.name = `${v} ${base}`.trimEnd() + (base ? "" : " "); nm.i.value = x.name;
		const sx = PFX.find(([q]) => q === v)?.[1]; if (sx) { x.sex = sx; paintSex(); }
		nm.i.focus();
	}, (v) => x.name.toLowerCase().startsWith(v.toLowerCase()));
	field(f1, "No. rekam medis", "rm", "00-12-34");
	const sw = f1.createDiv("mp-md-field");
	sw.createEl("label", { text: "Jenis kelamin" });
	const seg = sw.createDiv("mp-cp-sex");
	const paintSex = () => seg.querySelectorAll<HTMLElement>("button").forEach((z) => z.toggleClass("is-on", z.dataset.v === x.sex));
	for (const [v, l] of [["L", "♂ Laki-laki"], ["P", "♀ Perempuan"]] as const) { const b = seg.createEl("button", { cls: "mp-mx-chip", text: l, attr: { "data-v": v } }); b.onclick = () => { x.sex = v; paintSex(); upd(); }; }
	paintSex();
	field(f1, "Tanggal lahir", "dob", "", "date");
	const ageHint = f1.createDiv({ cls: "mp-small mp-muted mp-cp-agehint", text: x.dob ? `Umur: ${ageOf(x)}` : "" });
	field(f1, "Umur (bila tgl lahir tak diketahui)", "age", "mis. 45 tahun");
	// 2. Perawatan
	const f2 = sec("🛏️", "Perawatan", "Pilihan cepat diambil dari pasien Anda sebelumnya");
	const recent = (k: "room" | "dpjp", def: string[]) => [...new Set([...[...c.patients].sort((a, b) => b.created - a.created).map((y) => (y[k] ?? "").trim()).filter(Boolean), ...def])].slice(0, 7);
	const rm = field(f2, "Ruang / bangsal", "room", "Melati / IGD / ICU");
	chips(rm.w, recent("room", ["IGD", "ICU", "HCU", "Rawat inap", "Poli"]), (v) => { x.room = v; rm.i.value = v; }, (v) => x.room === v);
	field(f2, "No. bed", "bed", "3");
	if (!pt && !x.admit) x.admit = isoD();
	field(f2, "Tanggal masuk", "admit", "", "date");
	const dp = field(f2, "DPJP", "dpjp", "dr. …");
	const dps = recent("dpjp", []);
	if (dps.length) chips(dp.w, dps, (v) => { x.dpjp = v; dp.i.value = v; }, (v) => x.dpjp === v);
	// 3. Klinis
	const f3 = sec("⚠️", "Alergi & alamat");
	const al = field(f3, "Alergi", "allergy", "Tulis obat atau makanan. Pilih Tidak ada bila sudah ditanyakan", "text", true);
	chips(al.w, ALG, (v) => {
		if (v === "Tidak ada") x.allergy = x.allergy === v ? "" : v;
		else { const cur = x.allergy.split(/\s*[,;]\s*/).filter((q) => q && !noAllergy(q)); x.allergy = (cur.includes(v) ? cur.filter((q) => q !== v) : [...cur, v]).join(", "); }
		al.i.value = x.allergy;
	}, (v) => (v === "Tidak ada" ? x.allergy === v : x.allergy.split(/\s*[,;]\s*/).includes(v)));
	field(f3, "Alamat", "addr", "opsional", "text", true);
	upd();
	// 10.1: nomor rekam medis atau nama yang sudah ada langsung terlihat, supaya satu orang tidak tercatat dua kali
	const mirip = el.createDiv("mp-cp6-mirip"); const cekMirip = () => { mirip.empty(); const rm0 = x.rm.trim(), n0 = nrm(x.name.replace(/^(tn|ny|nn|an|by|sdr|sdri)\.?\s+/i, "")).trim(), q = c.patients.find((y) => y.id !== x.id && ((rm0 && y.rm.trim() === rm0) || (n0.length > 3 && nrm(y.name.replace(/^(tn|ny|nn|an|by|sdr|sdri)\.?\s+/i, "")).trim() === n0 && (!x.dob || !y.dob || x.dob === y.dob)))); if (!q) return; mirip.createSpan({ text: `${rm0 && q.rm.trim() === rm0 ? `Nomor rekam medis ${rm0} sudah dipakai` : "Nama ini sudah ada"}: ${q.name}${q.rm ? `, RM ${q.rm}` : ""}${q.room ? `, ${q.room}` : ""}.` }); const b = mirip.createEl("button", { cls: "mp-md-rchip is-link", text: "Buka pasien itu", attr: { type: "button" } }); b.onclick = () => { C.back = ""; keRuang(hub, q.id); }; }; el.addEventListener("input", cekMirip);
	const act = el.createDiv("mp-dz-links mp-cp6-fbar");
	const savePt = (ruang = false) => {
		x.name = x.name.trim();
		if (!x.name || /^(tn|ny|nn|an|by|sdr|sdri)\.?$/i.test(x.name)) { new Notice("Nama pasien wajib diisi"); nm.i.focus(); return; }
		if (pt) Object.assign(pt, x); else c.patients.push(x);
		p.requestSave(); lupakanFakta();
		if (ruang || C.back === "ruang") { C.back = ""; pilihC(hub, x.id, "patient"); terapkan(hub, x.id); keRuang(hub, x.id); new Notice(pt ? "Data pasien disimpan" : "Pasien ditambahkan"); return; }
		pilihC(hub, x.id, pt ? "patient" : "edit"); if (pt) terapkan(hub, x.id);
		hub.renderPage(); new Notice(pt ? "💾 Data pasien disimpan" : "👤 Pasien ditambahkan — tulis catatan SOAP pertama");
	};
	if (!pt) btn(act, { text: "Simpan dan buka ruang pasien", icon: "contact", cls: "mp-btn-primary mp-cp-savert", onClick: () => savePt(true) });
	btn(act, { text: pt ? "Simpan perubahan" : "Simpan & tulis catatan pertama", icon: "save", cls: (pt ? "mp-btn-primary " : "") + "mp-cp-savept", onClick: () => savePt() });
	hub.pageSave = () => savePt();
	if (pt) btn(act, { text: "Hapus pasien & semua catatan", icon: "trash", cls: "mp-btn-danger mp-btn-sm", onClick: () => {
		if (!confirmTwice(act, `hapus-${pt.id}`)) return;
		c.patients = c.patients.filter((y) => y.id !== pt.id); c.notes = c.notes.filter((n) => n.pid !== pt.id); hapusPasienIP(hub, pt.id); hapusPasienA10(hub, pt.id); hapusKonteks(hub, pt.id);
		p.requestSave(); C.pid = ""; C.view = "list"; hub.renderPage(); new Notice("Pasien dihapus");
	} });
	if (!pt) window.setTimeout(() => nm.i.focus(), 30);
}
/** Konfirmasi tanpa dialog bawaan (dialog memblokir di Obsidian mobile): ketuk dua kali dalam 4 detik. */
const armed = new Map<string, number>();
function confirmTwice(parent: HTMLElement, key: string): boolean {
	const t = armed.get(key);
	if (t && Date.now() - t < 4000) { armed.delete(key); return true; }
	armed.set(key, Date.now());
	new Notice("Ketuk sekali lagi untuk mengonfirmasi");
	
	return false;
}

// ================================================================ halaman pasien
function patientView(hub: HubView, el: HTMLElement, c: CpptState, pt: CpptPatient) {
	const p = hub.plugin;
	const ns = notesOf(c, pt.id);
	const top = el.createDiv("mp-dz-dtop mp-mx-top");
	btn(top, { icon: "arrow-left", text: "Daftar pasien", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { C.view = "list"; hub.renderPage(); } });
	const acts = el.createDiv("mp-cp6-acts");
	const ib = (_p: HTMLElement, ic: string, l: string, on: () => void, cls = "") => { const b = acts.createEl("button", { cls: "mp-cp6-act " + cls, attr: { title: l } }); setIcon(b.createSpan(), ic); b.createSpan({ text: l }); b.onclick = on; return b; };
	ib(acts, "file-down", "PDF", () => void exportPdf(hub, c, pt), "mp-cp-pdf");
	ib(acts, "file-text", "Markdown", () => void exportMd(hub, c, pt));
	ib(acts, "list-checks", "Tugas jaga", () => jagaForPatient(hub, pt.id), "mp-cp-tojaga");
	ib(acts, "qr-code", "QR / SMS", () => openQrFor(hub, pt.id), "mp-cp-qr");
	ib(acts, "pencil", "Edit", () => { C.view = "pform"; hub.renderPage(); });
	ib(acts, "flask-conical", "Grafik lab", () => labTrenFor(hub, pt.id));
	ib(acts, pt.done ? "rotate-ccw" : "check-circle", pt.done ? "Aktifkan lagi" : "Pulang/selesai", () => { pt.done = !pt.done; pt.doneAt = pt.done ? Date.now() : undefined; p.requestSave(); if (pt.done) new Notice("✅ Pasien ditandai pulang/selesai — atur jadwal kontrol di bawah agar muncul di kalender"); hub.renderPage(); });

	const { chips } = heroCard(el, { color: pt.sex === "P" ? "#db2777" : "#0ea5e9", emoji: pt.sex === "P" ? "👩" : pt.sex === "L" ? "👨" : "🧑", kicker: [pt.rm ? `No. RM ${pt.rm}` : "", pt.room, pt.bed ? `Bed ${pt.bed}` : ""].filter(Boolean).join(" · ") || "Pasien", title: pt.name, titleCls: "mp-cp-title", sub: [pt.sex === "L" ? "Laki-laki" : pt.sex === "P" ? "Perempuan" : "", ageOf(pt), pt.dob ? `lahir ${fmtD(new Date(pt.dob).getTime())}` : "", pt.dpjp ? `DPJP ${pt.dpjp}` : ""].filter(Boolean).join(" · ") });
	chips.createSpan({ cls: "mp-mx-pill", text: `📝 ${ns.length} catatan` });
	chips.createSpan({ cls: "mp-mx-pill", text: `🛏️ Hari rawat ke-${losDays(pt)}` });
	if (pt.ctrl) chips.createSpan({ cls: "mp-mx-pill", text: `📅 Kontrol ${new Date(pt.ctrl).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}` });
	if (pt.done) chips.createSpan({ cls: "mp-mx-pill", text: "✅ Selesai" });
	if (pt.allergy) el.createDiv({ cls: "mp-cp-allergy", text: `⚠ Alergi: ${pt.allergy}` });
	{ // 4.6: status ringkas — SOAP hari ini, NEWS2 terakhir, TTV terakhir
		const ss = el.createDiv("mp-cp6-sstrip");
		const td = ns.some((n) => isoD(new Date(n.t)) === isoD());
		ss.createDiv({ cls: "mp-cp6-ss " + (td ? "is-ok" : "is-due"), text: td ? "✓ SOAP hari ini sudah ada" : pt.done ? "✅ Pasien sudah pulang" : "✍️ Belum ada SOAP hari ini" });
		const lv = ns.find((n) => Object.keys(n.vit).length);
		if (lv) {
			const k = vitToK(lv.vit);
			if (k.rr || k.n || k.spo2 || k.td || k.s) { const e = news2(k); ss.createDiv({ cls: "mp-cp6-ss is-" + e.tone, text: `NEWS2 ${e.score} · ${ago(lv.t)}` }); }
			const bad = VIT.filter(([kk]) => vitBad(kk, lv.vit[kk])).map(([kk, l]) => `${l} ${lv.vit[kk]}`);
			if (bad.length) ss.createDiv({ cls: "mp-cp6-ss is-red", text: `⚠ ${bad.slice(0, 3).join(" · ")}` });
		}
	}

	const add = el.createDiv("mp-cp-addbar");
	btn(add, { text: "Catatan SOAP baru", icon: "plus", cls: "mp-btn-primary mp-cp-addnote", onClick: () => { C.view = "edit"; C.nid = ""; C.draft = null; hub.renderPage(); } });
	if (ns.length) btn(add, { text: "Lanjutkan dari catatan terakhir", icon: "copy-plus", cls: "mp-cp-carry", onClick: () => { C.view = "edit"; C.nid = ""; C.draft = carry(ns[0]); hub.renderPage(); } });

	const ocr = add.createEl("button", { cls: "mp-btn mp-cpx-ocrbtn" }); setIcon(ocr.createSpan(), "camera"); ocr.createSpan({ text: "Foto hasil lab" });
	ocr.onclick = () => openLabOcr(hub, pt.id, () => hub.renderPage());
	const two = el.createDiv("mp-cpx-two");
	patientTodos(hub, two, pt, () => hub.renderPage());
	followUpCard(hub, two, pt, () => hub.renderPage());
	if (ns.length >= 2) trends(el, ns);
	photoSection(hub, el, pt);
	const th = el.createDiv("mp-cp6-tlh");
	th.createDiv({ cls: "mp-cp6-tlt", text: `🗂️ Riwayat catatan (${ns.length})` });
	const tq = th.createDiv({ cls: "mp-md-search mp-cp6-tlq", attr: { "data-no-save": "1" } });
	tq.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const tqi = tq.createEl("input", { type: "text", cls: "mp-md-search-in", attr: { placeholder: "Cari di catatan (mis. demam, ceftriaxone)…" } });
	const tl = el.createDiv("mp-cp-timeline");
	const drawTl = () => {
		tl.empty();
		const q = nrm(tqi.value);
		const xs = q ? ns.filter((n) => nrm(noteText(n)).includes(q)) : ns;
		if (!ns.length) tl.createDiv({ cls: "mp-md-empty", text: "Belum ada catatan. Ketuk “Catatan SOAP baru”." });
		else if (!xs.length) tl.createDiv({ cls: "mp-md-empty", text: "Tidak ada catatan yang cocok." });
		let lastDay = "";
		xs.forEach((n, i) => {
			const day = new Date(n.t).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
			if (day !== lastDay) { tl.createDiv({ cls: "mp-cp-day", text: day }); lastDay = day; }
			noteCard(hub, tl, c, pt, n, !q && i >= 3);
		});
	};
	tqi.oninput = drawTl;
	drawTl();
	disclaimer(el);
}

function carry(n: CpptNote): CpptNote {
	return { ...n, id: "", t: Date.now(), vit: {}, s: "", o: n.o, a: n.a, p: n.p, instr: n.instr, dx: n.dx.map((d) => ({ ...d })), edited: undefined };
}

function noteCard(hub: HubView, parent: HTMLElement, c: CpptState, pt: CpptPatient, n: CpptNote, folded = false) {
	const p = hub.plugin;
	const card = parent.createDiv("mp-cp-note" + (folded ? " is-folded" : ""));
	const h = card.createDiv("mp-cp-note-h");
	h.onclick = (e) => { if ((e.target as HTMLElement).closest("button")) return; card.toggleClass("is-folded", !card.hasClass("is-folded")); };
	{ const sm = card.createDiv("mp-cp6-nsum"); sm.setText([n.dx.map((d) => d.name).join("; ") || n.a.trim().split("\n")[0], n.s.trim().split("\n")[0]].filter(Boolean).join(" — ") || "Catatan tanpa ringkasan"); }
	h.createSpan({ cls: "mp-cp-time", text: fmtT(n.t) });
	h.createSpan({ cls: "mp-small mp-muted", text: `${n.by || "Dokter"}${n.edited ? " · disunting" : ""}` });
	h.createDiv("mp-grow");
	ibtn(h, "pencil", "Edit", () => { C.view = "edit"; C.nid = n.id; C.draft = null; hub.renderPage(); }, "mp-mx-only-ic mp-cp-edit");
	ibtn(h, "copy-plus", "Salin ke catatan baru", () => { C.view = "edit"; C.nid = ""; C.draft = carry(n); hub.renderPage(); }, "mp-mx-only-ic");
	ibtn(h, "copy", "Salin teks", () => copyText(noteText(n), "Catatan disalin"), "mp-mx-only-ic");
	ibtn(h, "trash", "Hapus", () => { if (!confirmTwice(h, n.id)) return; c.notes = c.notes.filter((x) => x.id !== n.id); p.requestSave(); hub.renderPage(); }, "mp-mx-only-ic mp-cp-del");
	const vs = VIT.filter(([k]) => n.vit[k]);
	if (vs.length) {
		const vr = card.createDiv("mp-cp-vits");
		for (const [k, l, u] of vs) { const chip = vr.createSpan({ cls: "mp-cp-vit" + (vitBad(k, n.vit[k]) ? " is-bad" : "") }); chip.createSpan({ cls: "mp-cp-vit-l", text: l }); chip.createSpan({ text: ` ${n.vit[k]}${u ? (u.startsWith("/") ? u : " " + u) : ""}` }); }
	}
	const sec = (k: string, label: string, text: string) => { if (!text.trim()) return; const r = card.createDiv("mp-cp-soap is-" + k); r.createSpan({ cls: "mp-cp-soap-k", text: label }); r.createDiv({ cls: "mp-cp-soap-v", text }); };
	sec("s", "S", n.s);
	sec("o", "O", n.o);
	if (n.dx.length || n.a.trim()) {
		const r = card.createDiv("mp-cp-soap is-a");
		r.createSpan({ cls: "mp-cp-soap-k", text: "A" });
		const v = r.createDiv("mp-cp-soap-v");
		if (n.dx.length) { const w = v.createDiv("mp-cp-dxs"); for (const d of n.dx) w.createSpan({ cls: "mp-cp-dx", text: d.icd ? `${d.name} (${d.icd})` : d.name }); }
		if (n.a.trim()) v.createDiv({ text: n.a });
	}
	sec("p", "P", n.p);
	sec("i", "Instruksi", n.instr);
	
}

export function noteText(n: CpptNote): string {
	const L = [`${fmtDT(n.t)} — ${n.by || "Dokter"}`];
	const v = vitLine(n.vit);
	if (n.s.trim()) L.push(`S: ${n.s.trim()}`);
	if (n.o.trim() || v) L.push(`O: ${[v ? `TTV: ${v}` : "", n.o.trim()].filter(Boolean).join("\n")}`);
	const a = [n.dx.map((d) => (d.icd ? `${d.name} (${d.icd})` : d.name)).join("; "), n.a.trim()].filter(Boolean).join("\n");
	if (a) L.push(`A: ${a}`);
	if (n.p.trim()) L.push(`P: ${n.p.trim()}`);
	if (n.instr.trim()) L.push(`Instruksi: ${n.instr.trim()}`);
	return L.join("\n");
}

/** Grafik tren tanda vital kecil (SVG) dari catatan-catatan pasien. */
function trends(el: HTMLElement, ns: CpptNote[]) {
	const asc = [...ns].reverse();
	const series: [string, string, (n: CpptNote) => number, string, [number, number]][] = [
		["TD sistolik", "mmHg", (n) => fnum(n.vit.td?.split("/")[0]), "#6366f1", [90, 140]],
		["Nadi", "x/mnt", (n) => fnum(n.vit.n), "#f59e0b", [60, 100]],
		["Suhu", "°C", (n) => fnum(n.vit.t), "#0d9488", [35.5, 37.5]],
		["SpO₂", "%", (n) => fnum(n.vit.spo2), "#0ea5e9", [95, 100]],
		["GDS", "mg/dL", (n) => fnum(n.vit.gds), "#65a30d", [70, 200]],
		["Nyeri", "/10", (n) => fnum(n.vit.nyeri), "#8b5cf6", [0, 3]],
	];
	const shown = series.filter(([, , f]) => asc.filter((n) => isFinite(f(n))).length >= 2);
	if (!shown.length) return;
	const box = acc(el, "📈", "Tren tanda vital", true);
	const g = box.createDiv("mp-cp-trends");
	const NS = "http://www.w3.org/2000/svg";
	for (const [label, unit, f, color, [lo, hi]] of shown) {
		const pts = asc.map((n) => [n.t, f(n)] as const).filter(([, v]) => isFinite(v));
		const c = g.createDiv("mp-cp-trend");
		c.style.setProperty("--c", color);
		const last = pts[pts.length - 1][1];
		const hd = c.createDiv("mp-cp-trend-h");
		hd.createSpan({ cls: "mp-small mp-muted", text: label });
		hd.createSpan({ cls: "mp-cp-trend-v" + (last < lo || last > hi ? " is-bad" : ""), text: `${String(last).replace(".", ",")}${unit.startsWith("/") ? "" : " "}${unit}` });
		const W = 220, H = 56, P = 5;
		const vs = pts.map(([, v]) => v);
		const mn = Math.min(...vs, lo), mx = Math.max(...vs, hi);
		const t0 = pts[0][0], t1 = pts[pts.length - 1][0];
		const X = (t: number) => P + (t1 === t0 ? (W - 2 * P) / 2 : ((t - t0) / (t1 - t0)) * (W - 2 * P));
		const Y = (v: number) => H - P - ((v - mn) / (mx - mn || 1)) * (H - 2 * P);
		const svg = document.createElementNS(NS, "svg");
		svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
		svg.setAttribute("class", "mp-cp-spark");
		svg.setAttribute("preserveAspectRatio", "none");
		const band = document.createElementNS(NS, "rect");
		band.setAttribute("x", "0"); band.setAttribute("width", String(W));
		band.setAttribute("y", String(Y(hi))); band.setAttribute("height", String(Math.max(0, Y(lo) - Y(hi))));
		band.setAttribute("class", "mp-cp-band");
		svg.appendChild(band);
		const path = document.createElementNS(NS, "polyline");
		path.setAttribute("points", pts.map(([t, v]) => `${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(" "));
		path.setAttribute("class", "mp-cp-line");
		svg.appendChild(path);
		for (const [t, v] of pts) { const d = document.createElementNS(NS, "line"); d.setAttribute("x1", X(t).toFixed(1)); d.setAttribute("y1", Y(v).toFixed(1)); d.setAttribute("x2", X(t).toFixed(1)); d.setAttribute("y2", Y(v).toFixed(1)); d.setAttribute("class", "mp-cp-dot" + (v < lo || v > hi ? " is-bad" : "")); const tt = document.createElementNS(NS, "title"); tt.textContent = `${fmtDT(t)}: ${v} ${unit}`; d.appendChild(tt); svg.appendChild(d); }
		c.appendChild(svg);
	}
}

// ================================================================ editor SOAP
const O_TPL: [string, string][] = [
	["KU", "KU: tampak sakit ringan, kompos mentis (GCS E4V5M6)."],
	["Kepala-leher", "Kepala: konjungtiva anemis (−/−), sklera ikterik (−/−). Leher: JVP tidak meningkat, KGB tidak membesar."],
	["Toraks", "Paru: simetris, vesikuler +/+, ronki −/−, wheezing −/−. Jantung: BJ I–II reguler, murmur (−), gallop (−)."],
	["Abdomen", "Abdomen: datar, supel, bising usus (+) normal, nyeri tekan (−), hepar/lien tidak teraba."],
	["Ekstremitas", "Ekstremitas: akral hangat, CRT < 2 detik, edema (−)."],
	["Neurologis", "Neurologis: pupil isokor 3 mm/3 mm, RC +/+, motorik 5555/5555, refleks fisiologis +2, patologis (−)."],
];
const S_TPL = ["Keluhan membaik.", "Demam (−), mual (−), muntah (−).", "Makan-minum baik, BAB/BAK normal.", "Nyeri berkurang.", "Sesak (−), batuk berkurang.", "Tidur cukup."];
const I_TPL = ["Observasi TTV tiap 4 jam.", "Cek DL ulang besok pagi.", "Diet lunak.", "Mobilisasi bertahap.", "Rencana pulang bila klinis stabil.", "Konsul spesialis terkait.", "Edukasi pasien & keluarga."];

function editor(hub: HubView, el: HTMLElement, c: CpptState, pt: CpptPatient) {
	const p = hub.plugin;
	const old = C.nid ? c.notes.find((n) => n.id === C.nid) : undefined;
	const X = cx(hub);
	let restored = 0;
	const dr = ambilDraf(hub, pt.id, C.nid || "");
	// 10.1: isian dari alat ditambahkan ke draf yang sudah ada. Dulu drafnya tidak dibuka, lalu tertimpa begitu mulai mengetik.
	if (!C.draft && dr && Date.now() - dr.t < 30 * 864e5) { C.draft = dr.note; restored = dr.t; }
	const n: CpptNote = C.draft ?? (old ? { ...old, vit: { ...old.vit }, dx: old.dx.map((d) => ({ ...d })) } : { id: "", pid: pt.id, t: Date.now(), s: "", o: "", a: "", p: "", instr: "", vit: {}, dx: [], by: docName(hub) });
	n.pid = pt.id;
	C.draft = n;
	if (C.pending) {
		const pe = C.pending;
		const join = (a: string, b?: string) => (b ? (a.trim() ? `${a.trimEnd()}\n${b}` : b) : a);
		n.s = join(n.s, pe.s); n.o = join(n.o, pe.o); n.a = join(n.a, pe.a); n.p = join(n.p, pe.p);
		for (const d of pe.dx ?? []) if (!n.dx.some((x) => x.name === d.name)) n.dx.push(d);
		C.pending = null;
	}
	const top = el.createDiv("mp-dz-dtop mp-mx-top mp-cp6-etop");
	const topBar = top;
	btn(top, { icon: "x", text: C.back === "visite" ? "Kembali ke visite" : "Batal", cls: "mp-btn-ghost mp-btn-sm", onClick: () => { buangDraf(hub, pt.id, C.nid || ""); C.draft = null; C.view = "patient"; if (C.back === "visite") { C.back = ""; C.view = "list"; setHubTab(hub, "rawat", "visite"); } hub.renderPage(); } });
	top.createDiv({ cls: "mp-grow mp-cp-edtitle", text: `${old ? "Edit catatan" : "Catatan baru"} · ${pt.name}` });
	const save = () => {
		if (!n.s.trim() && !n.o.trim() && !n.a.trim() && !n.p.trim() && !n.dx.length && !Object.values(n.vit).some(Boolean)) { new Notice("Isi minimal satu bagian SOAP"); return; }
		for (const k of Object.keys(n.vit) as (keyof CpptVit)[]) if (!n.vit[k]?.trim()) delete n.vit[k];
		// 10.0: catatan yang sudah tersimpan tidak ditimpa diam-diam; versi sebelumnya ikut disimpan.
		if (old) { const L9 = cppt(hub).notes, kini9 = L9.find((x) => x.id === old.id); if (!kini9) L9.push(old); /* catatan bisa diganti sinkronisasi selagi disunting */ const o = (kini9 ?? old) as CpptNote & { hist?: unknown[] }, q = o as unknown as Record<string, unknown>, m = n as unknown as Record<string, unknown>; if (["s", "o", "a", "p", "instr", "vit", "dx"].some((k) => JSON.stringify(q[k]) !== JSON.stringify(m[k]))) (o.hist ??= []).push({ t: Date.now(), by: o.by, s: o.s, o: o.o, a: o.a, p: o.p, instr: o.instr, vit: { ...o.vit }, dx: o.dx.map((d) => ({ ...d })) }); const h9 = o.hist; Object.assign(o, n, { edited: Date.now() }); if (h9) o.hist = h9; }
		else c.notes.push({ ...n, id: uid() });
		buangDraf(hub, pt.id, C.nid || "");
		p.requestSave(); play("chime"); tandaiAsesmen(hub); lupakanFakta(); siar("document:saved", { pid: pt.id, vid: kunjunganKini(hub, pt.id)?.id ?? "", id: C.nid || "cppt", st: "draf" }); siar("observation:recorded", { pid: pt.id, vid: kunjunganKini(hub, pt.id)?.id ?? "", k: "cppt", id: C.nid });
		C.draft = null; C.view = "patient"; if (C.back === "ruang") { C.back = ""; keRuang(hub, pt.id, "kembang", "cppt"); new Notice("Catatan CPPT disimpan"); return; }
		if (C.back === "visite") { C.back = ""; C.view = "list"; setHubTab(hub, "rawat", "visite"); new Notice("💾 Disimpan — lanjut ke pasien berikutnya"); hub.renderPage(); return; }
		hub.renderPage();
		new Notice("💾 Catatan CPPT disimpan");
	};
	const al9 = btn(top, { icon: "panel-right", text: hub.contentEl.hasClass("mp-narrow") ? "" : "Alat", cls: "mp-btn-ghost mp-btn-sm mp-cp-alat", onClick: () => hub.panel() }); al9.setAttribute("aria-label", "Alat di panel cepat"); al9.title = "Buka kalkulator, obat, atau alat tanpa meninggalkan catatan";
	btn(top, { icon: "save", text: "Simpan", cls: "mp-btn-primary mp-btn-sm mp-cp-save", onClick: save });
	hub.pageSave = save;
	if (pt.allergy) el.createDiv({ cls: "mp-cp-allergy", text: `⚠ Alergi: ${pt.allergy}` });

	// waktu & PPA
	const meta = el.createDiv("mp-cp-form mp-cp-meta");
	const w1 = meta.createDiv("mp-md-field");
	w1.createEl("label", { text: "Tanggal & jam" });
	const dt = w1.createEl("input", { type: "datetime-local", cls: "mp-md-in mp-cp-dt" });
	const z = (x: number) => String(x).padStart(2, "0");
	const d0 = new Date(n.t);
	dt.value = `${d0.getFullYear()}-${z(d0.getMonth() + 1)}-${z(d0.getDate())}T${z(d0.getHours())}:${z(d0.getMinutes())}`;
	dt.onchange = () => { const t = new Date(dt.value).getTime(); if (isFinite(t)) n.t = t; };
	const w2 = meta.createDiv("mp-md-field");
	w2.createEl("label", { text: "PPA (dokter)" });
	const by = w2.createEl("input", { type: "text", cls: "mp-md-in" });
	by.value = n.by; by.oninput = () => (n.by = by.value);

	// tanda vital
	const vb = acc(el, "💓", "Tanda vital", true, "is-accent mp-cp6-vit");
	const newsEl = vb.createDiv("mp-cp6-news");
	const vg = vb.createDiv("mp-cp-vitform");
	for (const [k, l, u, ph] of VIT) {
		const w = vg.createDiv("mp-cp-vf");
		w.createEl("label", { text: `${l}${u ? ` (${u})` : ""}` });
		const i = w.createEl("input", { type: "text", cls: "mp-md-in mp-cp-v-" + k, attr: { placeholder: ph, inputmode: k === "td" || k === "gcs" ? "text" : "decimal" } });
		i.value = n.vit[k] ?? "";
		const chk = () => i.toggleClass("is-bad", vitBad(k, i.value));
		i.oninput = () => { n.vit[k] = i.value; chk(); };
		chk();
	}
	const prevN = notesOf(c, pt.id).find((x) => x.id !== n.id && Object.keys(x.vit).length);
	if (prevN) {
		const pr0 = vb.createDiv("mp-cp6-prevv");
		pr0.createDiv({ cls: "mp-small mp-muted", text: `Sebelumnya (${fmtDT(prevN.t)}): ${vitLine(prevN.vit)}` });
		const cp = pr0.createEl("button", { cls: "mp-md-rchip is-link", text: "↺ Salin TTV terakhir" });
		cp.onclick = () => { for (const [k] of VIT) { const v = prevN.vit[k]; if (!v || k === "nyeri") continue; n.vit[k] = v; const i = vg.querySelector<HTMLInputElement>(".mp-cp-v-" + k); if (i) { i.value = v; i.toggleClass("is-bad", vitBad(k, v)); } } refreshSoon(); };
	}
	const refreshSoon = () => el.dispatchEvent(new Event("input"));

	const area = (k: "s" | "o" | "a" | "p" | "instr", icon: string, title: string, ph: string, tpl?: (ta: HTMLTextAreaElement) => void) => {
		const b = acc(el, icon, title, true, "mp-cp-sec-" + k);
		if (tpl) { const t = b.createDiv("mp-cp-tpl"); tpl(t as unknown as HTMLTextAreaElement); }
		const ta = b.createEl("textarea", { cls: "mp-md-note mp-cp-ta mp-cp-ta-" + k, attr: { placeholder: ph, rows: "3" } });
		ta.value = n[k];
		const fit = () => { ta.style.height = "auto"; ta.style.height = `${Math.min(420, ta.scrollHeight + 2)}px`; };
		ta.oninput = () => { n[k] = ta.value; fit(); }; pantauKolom(ta, k);
		window.setTimeout(fit, 0);
		return { b, ta };
	};
	const addTo = (ta: HTMLTextAreaElement, txt: string) => { ta.value = ta.value.trim() ? `${ta.value.trimEnd()}\n${txt}` : txt; ta.dispatchEvent(new Event("input")); };
	const chipsFor = (host: HTMLElement, items: [string, string][], getTa: () => HTMLTextAreaElement) => { for (const [l, t] of items) { const b = host.createEl("button", { cls: "mp-md-rchip is-link", text: `+ ${l}` }); b.onclick = () => addTo(getTa(), t); } };

	let sTa!: HTMLTextAreaElement, oTa!: HTMLTextAreaElement, pTa!: HTMLTextAreaElement, iTa!: HTMLTextAreaElement;
	sTa = area("s", "🗣️", "S — Subjektif", "Keluhan, riwayat singkat sejak catatan terakhir…", (h) => chipsFor(h as unknown as HTMLElement, S_TPL.map((x) => [x.replace(/\.$/, ""), x]), () => sTa)).ta;
	const oArea = area("o", "🩺", "O — Objektif", "Pemeriksaan fisik & penunjang (TTV terisi otomatis di atas)…", (h) => chipsFor(h as unknown as HTMLElement, O_TPL, () => oTa));
	oTa = oArea.ta;
	{ const tg = oArea.b.createEl("button", { cls: "mp-md-rchip is-link mp-pfx-toggle", text: C.pfOpen ? "▾ Tutup PF terstruktur" : "🩺 PF terstruktur (per sistem)" }); oArea.b.insertBefore(tg, oTa); const holder = oArea.b.createDiv(); oArea.b.insertBefore(holder, oTa); const show = () => { holder.empty(); if (C.pfOpen) pfPanel(hub, holder, C.pf, (t) => addTo(oTa, t)); tg.setText(C.pfOpen ? "▾ Tutup PF terstruktur" : "🩺 PF terstruktur (per sistem)"); }; tg.onclick = () => { C.pfOpen = !C.pfOpen; show(); }; show(); }

	// A — diagnosis
	const ab = acc(el, "🎯", "A — Asesmen / diagnosis", true, "mp-cp-sec-a");
	const dxw = ab.createDiv("mp-cp-dxs mp-cp-dxedit");
	const drawDx = () => {
		dxw.empty();
		if (!n.dx.length) dxw.createSpan({ cls: "mp-small mp-muted", text: "Belum ada diagnosis — cari di bawah atau ketik bebas." });
		n.dx.forEach((d, i) => { const ch = dxw.createSpan({ cls: "mp-cp-dx is-edit", text: d.icd ? `${d.name} (${d.icd})` : d.name }); const x = ch.createEl("button", { cls: "mp-cp-dx-x", text: "✕", attr: { "aria-label": "Hapus" } }); x.onclick = () => { n.dx.splice(i, 1); drawDx(); drawRx(); }; });
	};
	const pick = ab.createDiv("mp-md-pick");
	const sbox = pick.createDiv("mp-md-search");
	sbox.createSpan({ cls: "mp-md-search-ic", text: "🔎" });
	const dIn = sbox.createEl("input", { type: "text", cls: "mp-md-search-in mp-cp-dxin", attr: { placeholder: "Cari diagnosis atau kode ICD-10… (Enter = tambah teks bebas)" } });
	const sug = pick.createDiv("mp-md-sug");
	let hits: Disease[] = [];
	const addDx = (d: CpptDx) => { if (!n.dx.some((x) => x.name === d.name)) n.dx.push(d); dIn.value = ""; sug.empty(); sug.removeClass("is-open"); drawDx(); drawRx(); };
	dIn.oninput = () => {
		sug.empty();
		const q = nrm(dIn.value);
		if (q.length < 2) { sug.removeClass("is-open"); return; }
		const ws = q.split(" ");
		hits = DISEASES.filter((d) => { const t = nrm(`${d.name} ${d.en ?? ""} ${d.icd ?? ""}`); return ws.every((w) => t.includes(w)); }).slice(0, 8);
		sug.toggleClass("is-open", hits.length > 0);
		for (const d of hits) { const r = sug.createDiv("mp-md-sug-row"); const t = r.createDiv("mp-grow"); t.createDiv({ cls: "mp-strong", text: d.name }); t.createDiv({ cls: "mp-small mp-muted", text: [d.icd, d.en].filter(Boolean).join(" · ") }); r.onmousedown = (e) => e.preventDefault(); r.onclick = () => { addDx({ name: d.name, icd: d.icd ?? "", id: d.id }); }; }
	};
	dIn.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); if (hits[0] && sug.hasClass("is-open")) addDx({ name: hits[0].name, icd: hits[0].icd ?? "", id: hits[0].id }); else if (dIn.value.trim()) addDx({ name: dIn.value.trim(), icd: "" }); } };
	dIn.onblur = () => window.setTimeout(() => sug.removeClass("is-open"), 150);
	const aTa = ab.createEl("textarea", { cls: "mp-md-note mp-cp-ta mp-cp-ta-a", attr: { placeholder: "Catatan asesmen: masalah aktif, derajat, perkembangan…", rows: "2" } });
	aTa.value = n.a; aTa.oninput = () => (n.a = aTa.value); pantauKolom(aTa, "a");
	drawDx();

	// P — rencana + sisip resep
	const pr = area("p", "💊", "P — Rencana / terapi", "Terapi, pemeriksaan lanjutan, edukasi…");
	pTa = pr.ta;
	const rxBox = pr.b.createDiv("mp-cp-rx");
	const drawRx = () => {
		rxBox.empty();
		const ds = n.dx.map((d) => (d.id ? DISEASES.find((x) => x.id === d.id) : undefined)).filter((d): d is Disease => !!d && d.rx.length > 0);
		if (!ds.length) { rxBox.createDiv({ cls: "mp-small mp-muted", text: "💡 Pilih diagnosis dari database untuk menyisipkan resep standar (dosis menyesuaikan umur & BB pasien)." }); return; }
		rxBox.createDiv({ cls: "mp-small mp-strong", text: "Sisipkan resep:" });
		const w = rxBox.createDiv("mp-dz-links");
		for (const d of ds) for (const rx of d.rx) {
			const b = w.createEl("button", { cls: "mp-md-rchip is-link mp-cp-rxchip", text: `📝 ${d.name}: ${rx.label}` });
			b.onclick = () => addTo(pTa, rxForPatient(hub, pt, n, rx));
		}
	};
	drawRx();
	iTa = area("instr", "📌", "Instruksi & tindak lanjut", "Instruksi untuk perawat/PPA lain, rencana kontrol…", (h) => chipsFor(h as unknown as HTMLElement, I_TPL.map((x) => [x.replace(/\.$/, ""), x]), () => iTa)).ta;
	

	const act = el.createDiv("mp-dz-links mp-cp-actbar");
	btn(act, { text: "Simpan catatan", icon: "save", cls: "mp-btn-primary mp-cp-save2", onClick: save });
	const prevAny = notesOf(c, pt.id).find((x) => x.id !== n.id);
	if (prevAny && !old) btn(act, { text: "Salin S/O/A/P dari catatan terakhir", icon: "copy-plus", onClick: () => { C.draft = { ...carry(prevAny), vit: n.vit, t: n.t, s: n.s || prevAny.s }; hub.renderPage(); } });
	btn(act, { text: "Batal", cls: "mp-btn-ghost", onClick: () => { buangDraf(hub, pt.id, C.nid || ""); C.draft = null; C.view = "patient"; hub.renderPage(); } });

	// 4.6: pratinjau, navigasi bagian, NEWS2 langsung, simpan draf otomatis
	const pvb = acc(el, "👁️", "Pratinjau catatan (format CPPT)", false, "mp-cp6-prev");
	const pre = pvb.createEl("pre", { cls: "mp-cp6-pre" });
	btn(pvb, { text: "Salin teks catatan", icon: "copy", cls: "mp-btn-sm", onClick: () => copyText(noteText(n), "Catatan disalin") });
	const SEC: [string, string, string, () => boolean][] = [
		["mp-cp6-vit", "💓", "TTV", () => Object.values(n.vit).some((v) => !!v?.trim())],
		["mp-cp-sec-s", "S", "Subjektif", () => !!n.s.trim()],
		["mp-cp-sec-o", "O", "Objektif", () => !!n.o.trim()],
		["mp-cp-sec-a", "A", "Asesmen", () => !!(n.dx.length || n.a.trim())],
		["mp-cp-sec-p", "P", "Rencana", () => !!n.p.trim()],
		["mp-cp-sec-instr", "I", "Instruksi", () => !!n.instr.trim()],
	];
	const navEl = topBar.createDiv("mp-cp6-snav");
	const prog = navEl.createDiv("mp-cp6-snp");
	const pills = SEC.map(([cls, k, l]) => {
		const b = navEl.createEl("button", { cls: "mp-cp6-sn", attr: { title: l, "aria-label": `Ke bagian ${l}` } });
		b.createSpan({ cls: "mp-cp6-snk", text: k }); b.createSpan({ cls: "mp-cp6-snl", text: l });
		b.onclick = () => {
			const t = el.querySelector<HTMLDetailsElement>("details." + cls); if (!t) return;
			t.open = true;
			const main = hub.mainEl; const y = t.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop - 128;
			main.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
			t.addClass("mp-v3-flash"); window.setTimeout(() => t.removeClass("mp-v3-flash"), 1100);
		};
		return b;
	});
	if (restored) {
		const rb = el.createDiv("mp-cp6-restored");
		rb.createSpan({ text: `↺ Draf dipulihkan — tersimpan otomatis ${ago(restored)}` });
		const x = rb.createEl("button", { text: "Buang draf" });
		x.onclick = () => { buangDraf(hub, pt.id, C.nid || ""); C.draft = null; hub.renderPage(); };
		topBar.insertAdjacentElement("afterend", rb);
	}
	let tSave = 0;
	const refresh = (persist: boolean) => {
		let done = 0;
		SEC.forEach(([, , , f], i) => { const on = f(); if (on) done++; pills[i].toggleClass("is-fill", on); });
		prog.setText(`${done}/${SEC.length}`);
		prog.style.setProperty("--p", String(Math.round((done / SEC.length) * 100)));
		pre.setText(noteText({ ...n, t: n.t }));
		const k = vitToK(n.vit);
		const cnt = [k.rr, k.n, k.spo2, k.td, k.s].filter((v) => v !== undefined && v !== "").length;
		newsEl.empty(); newsEl.className = "mp-cp6-news";
		const u9 = patientAge(pt)?.y ?? null; if (cnt >= 3 && u9 !== null && u9 < 16) newsEl.createDiv({ cls: "mp-cp6-newsl", text: "NEWS2 hanya untuk usia 16 tahun ke atas. Skor anak ada di Ruang pasien, tab Asesmen." });
		else if (cnt >= 3) {
			const e = news2(k);
			newsEl.addClass("is-" + e.tone);
			newsEl.createDiv({ cls: "mp-cp6-newsv", text: String(e.score) });
			const t = newsEl.createDiv("mp-grow"); t.createDiv({ cls: "mp-cp6-newsk", text: "NEWS2 (dewasa)" }); t.createDiv({ cls: "mp-cp6-newsl", text: `${e.label} · nilai ulang tiap ${e.recheck} mnt` });
		} else newsEl.createDiv({ cls: "mp-cp6-newsl", text: "Isi ≥ 3 dari RR, nadi, SpO₂, TD, suhu → skor NEWS2 dihitung otomatis." });
		// 10.0: draf disimpan per pasien pada saat itu juga, jadi berpindah pasien tidak pernah menghapusnya
		if (persist && C.draft === n) { simpanDraf(hub, pt.id, nid0, n, bacaKursor(el, hub.mainEl)); window.clearTimeout(tSave); tSave = window.setTimeout(() => p.requestSave(), 500); }
	};
	const nid0 = C.nid || "", letak = () => { const k = bacaKursor(el, hub.mainEl), d = X.cpDrafs?.[pt.id + "|" + nid0]; if (k && d) d.kur = k; };
	el.addEventListener("keyup", letak); el.addEventListener("click", letak); el.addEventListener("focusin", letak);
	el.addEventListener("input", () => refresh(true));
	el.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest(".mp-md-rchip, .mp-cp-dx-x, .mp-md-sug-row")) window.setTimeout(() => refresh(true), 0); });
	refresh(false);
	if (dr?.kur && restored) window.setTimeout(() => { if (el.isConnected) pasangKursor(el, hub.mainEl, dr.kur!); }, 60);
}

/** Teks resep untuk ditempel di P, dosis dihitung dari umur & BB terbaru pasien. */
/** Terapi dari materi penyakit untuk pasien ini. Berat diambil dari catatan yang sedang ditulis, lalu dari pengukuran pasien yang tercatat; dewasa tanpa berat tidak pernah dianggap 60 kg. */
function rxForPatient(hub: HubView, pt: CpptPatient, n: CpptNote, rx: Disease["rx"][number]): string {
	const ageTxt = ageOf(pt);
	const am0 = parseAgeMonths(ageTxt, rx.who);
	const ageM = am0 ?? (rx.who === "anak" ? 48 : 360);
	const type: "anak" | "dewasa" = am0 !== null ? (ageM < 216 ? "anak" : "dewasa") : rx.who;
	const wIn = fnum(n.vit.bb);
	const est = type === "anak" ? apls(ageM) : NaN, cat = wIn > 0 ? null : nilaiP(hub, pt.id, "bb"), wC = cat ? fnum(cat.f.v) : NaN;
	const w = wIn > 0 ? wIn : wC > 0 ? wC : type === "anak" && isFinite(est) ? Math.round(est * 10) / 10 : 0, kira = !(wIn > 0) && !(wC > 0) && w > 0;
	const ptx = { type, w, ageY: Math.floor(ageM / 12), ageM: ageM % 12, h: 0, sex: pt.sex === "P" ? "P" : "L", scr: 0, preg: false, lact: false, wAuto: kira } as unknown as Parameters<typeof rxLine>[1];
	const lines = rx.items.map((it) => rxLine(it, ptx));
	const head = `${rx.label}${kira ? ` (BB perkiraan ${w} kg)` : wC > 0 ? ` (BB ${String(wC).replace(".", ",")} kg, dicatat ${new Date(cat!.f.at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })})` : ""}:`;
	const al = allergyHits(pt.allergy, lines.map((l) => l.d).filter((d): d is NonNullable<typeof d> => !!d));
	if (al.length) new Notice(`⚠ PERHATIAN ALERGI: pasien alergi “${pt.allergy}” — resep berisi ${al.join(", ")}. Periksa ulang/ganti obat!`, 9000);
	return [head, ...lines.map((l) => `- R/ ${l.r.replace(/\n/g, " ")} — ${l.s}${l.d && al.includes(l.d.name) ? " ⚠ ALERGI" : ""}${l.warn ? ` ⚠ ${l.warn}` : ""}`)].join("\n");
}

/** Obat dalam resep yang cocok dengan teks alergi pasien (nama obat atau golongannya, mis. "penisilin"). */
export function allergyHits(allergy: string, drugs: { name: string; cls: string; alias?: string[] }[]): string[] {
	const a = nrm(allergy);
	if (!a || /^(tidak ada|tidak|disangkal|negatif|-)$/.test(a)) return [];
	const aw = a.split(" ").filter((w) => w.length >= 5);
	const hits: string[] = [];
	for (const d of drugs) {
		const dn = nrm([d.name, ...(d.alias ?? [])].join(" "));
		const dc = nrm(d.cls);
		const nameW = dn.split(" ").filter((w) => w.length >= 5);
		const sulfa = /sulfa|kotrimoksazol/.test(a) && /sulfa|kotrimoksazol/.test(dn + " " + dc);
		const pen = /penisilin|penicillin/.test(a) && /penisilin|amoksisilin|ampisilin|amoxicillin/.test(dn + " " + dc);
		const nsaid = /oains|nsaid/.test(a) && /oains|nsaid/.test(dc);
		if (sulfa || pen || nsaid || nameW.some((w) => a.includes(w)) || aw.some((w) => dn.includes(w) || dc.includes(w))) hits.push(d.name);
	}
	return [...new Set(hits)];
}

// ================================================================ ekspor
async function exportMd(hub: HubView, c: CpptState, pt: CpptPatient) {
	const p = hub.plugin;
	const ns = notesOf(c, pt.id).reverse();
	const L = [`# CPPT — ${pt.name}`, "", `- No. RM: ${pt.rm || "-"}`, `- Jenis kelamin / umur: ${pt.sex || "-"} / ${ageOf(pt) || "-"}`, `- Ruang: ${pt.room || "-"} · DPJP: ${pt.dpjp || "-"}`, `- Alergi: ${pt.allergy || "tidak ada"}`, `- Diekspor: ${fmtDT(Date.now())}`, ""];
	for (const n of ns) L.push(`## ${fmtDT(n.t)}`, "", "```text", noteText(n), "```", "");
	const dir = "CPPT";
	if (!p.app.vault.getAbstractFileByPath(dir)) { try { await p.app.vault.createFolder(dir); } catch { /* ada */ } }
	const path = normalizePath(`${dir}/${safeName(pt.name)}${pt.rm ? ` RM ${safeName(pt.rm)}` : ""}.md`);
	const ex = p.app.vault.getAbstractFileByPath(path);
	if (ex instanceof TFile) await p.app.vault.modify(ex, L.join("\n"));
	else await p.app.vault.create(path, L.join("\n"));
	new Notice(`📝 CPPT diekspor ke ${path}`);
}

/** PDF format formulir CPPT (A4 tegak): kop, identitas pasien, tabel Tgl/Jam | PPA | SOAP | Instruksi | Verifikasi. */
export function cpptPdfDoc(hub: HubView, c: CpptState, pt: CpptPatient) {
	const d = med(hub.plugin).doc!;
	const ns = notesOf(c, pt.id).reverse();
	const cx = newPdf("a4");
	const { doc, W, H, M } = cx;
	kop(cx, c.header.faskes || "Fasilitas Kesehatan", [c.header.addr, c.header.unit ? `Unit: ${c.header.unit}` : ""], "RM-CPPT");
	doc.setFont("helvetica", "bold"); doc.setFontSize(12);
	doc.text("CATATAN PERKEMBANGAN PASIEN TERINTEGRASI (CPPT)", W / 2, cx.y + 3, { align: "center" });
	cx.y += 7;
	// identitas
	const idL: [string, string][] = [["Nama", pt.name], ["No. RM", pt.rm || "-"], ["Tgl lahir / umur", `${pt.dob ? fmtD(new Date(pt.dob).getTime()) : "-"} / ${ageOf(pt) || "-"}`], ["Jenis kelamin", pt.sex === "L" ? "Laki-laki" : pt.sex === "P" ? "Perempuan" : "-"]];
	const idR: [string, string][] = [["Ruang/bed", pt.room || "-"], ["DPJP", pt.dpjp || "-"], ["Alergi", pt.allergy || "Tidak ada"], ["Alamat", pt.addr || "-"]];
	const bx = cx.y, bh = 4 * 5 + 3;
	doc.setLineWidth(0.3); doc.rect(M, bx, W - 2 * M, bh);
	const half = (W - 2 * M) / 2;
	const kv = (x: number, y: number, k: string, v: string, red = false) => { doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.text(k, x + 2, y); doc.setFont("helvetica", "normal"); if (red) doc.setTextColor(200, 0, 0); doc.text(pdfSafe(": " + v).slice(0, 60), x + 27, y); doc.setTextColor(0); };
	idL.forEach(([k, v], i) => kv(M, bx + 5 + i * 5, k, v));
	idR.forEach(([k, v], i) => kv(M + half, bx + 5 + i * 5, k, v, k === "Alergi" && !!pt.allergy));
	cx.y = bx + bh + 4;
	// tabel
	const cols = [{ t: "Tgl / Jam", w: 21 }, { t: "PPA", w: 22 }, { t: "Hasil Asesmen Pasien (SOAP)", w: 79 }, { t: "Instruksi PPA", w: 36 }, { t: "Review & Verifikasi DPJP", w: 24 }];
	const tw = cols.reduce((a, x) => a + x.w, 0);
	const sc = (W - 2 * M) / tw;
	cols.forEach((x) => (x.w *= sc));
	const FS = 8.2, LH = FS * 0.3528 * 1.32, PAD = 1.6;
	const header = () => {
		const HH = 9;
		doc.setDrawColor(90); doc.setLineWidth(0.25);
		let x = M;
		for (const col of cols) {
			doc.setFillColor(226, 238, 235);
			doc.rect(x, cx.y, col.w, HH, "FD");
			doc.setFont("helvetica", "bold"); doc.setFontSize(7.6); doc.setTextColor(20);
			const ls = doc.splitTextToSize(col.t, col.w - 2) as string[];
			ls.forEach((l, i) => doc.text(l, x + col.w / 2, cx.y + HH / 2 + 1 + (i - (ls.length - 1) / 2) * 3.1, { align: "center" }));
			x += col.w;
		}
		doc.setTextColor(0);
		cx.y += HH;
	};
	type Ln = { t: string; b?: boolean; i?: number; lab?: string };
	const wrap = (text: string, w: number, bold = false, indent = 0): Ln[] => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(FS); return text.split("\n").flatMap((s) => (doc.splitTextToSize(pdfSafe(s), w - indent) as string[]).map((t) => ({ t, b: bold, i: indent }))); };
	const soap = (n: CpptNote, w: number): Ln[] => {
		const out: Ln[] = [];
		const blk = (k: string, txt: string) => { if (!txt.trim()) return; wrap(txt.trim(), w - 2 * PAD, false, 5.5).forEach((l, j) => out.push(j === 0 ? { ...l, lab: k } : l)); };
		const v = vitLine(n.vit);
		blk("S:", n.s);
		blk("O:", [v ? `TTV: ${v}` : "", n.o.trim()].filter(Boolean).join("\n"));
		blk("A:", [n.dx.map((x) => (x.icd ? `${x.name} (${x.icd})` : x.name)).join("; "), n.a.trim()].filter(Boolean).join("\n"));
		blk("P:", n.p);
		return out;
	};
	header();
	const bottom = H - 26;
	for (const n of ns) {
		const cells: Ln[][] = [
			[{ t: fmtD(n.t) }, { t: fmtT(n.t), b: true }],
			wrap(n.by || docName(hub), cols[1].w - 2 * PAD).concat([{ t: "(Dokter)" }]),
			soap(n, cols[2].w),
			wrap(n.instr || "", cols[3].w - 2 * PAD),
			[],
		];
		const rows = Math.max(3, ...cells.map((x) => x.length));
		let start = 0;
		while (start < rows) {
			let avail = Math.floor((bottom - cx.y - 2 * PAD) / LH);
			if (avail < 3) { doc.addPage(); cx.y = M; header(); avail = Math.floor((bottom - cx.y - 2 * PAD) / LH); }
			const k = Math.min(avail, rows - start);
			const h = k * LH + 2 * PAD;
			let x = M;
			doc.setDrawColor(90); doc.setLineWidth(0.25);
			cells.forEach((cell, ci) => {
				doc.rect(x, cx.y, cols[ci].w, h);
				for (let j = 0; j < k; j++) {
					const ln = cell[start + j];
					if (!ln) continue;
					const yy = cx.y + PAD + (j + 0.78) * LH;
					if (ln.lab) { doc.setFont("helvetica", "bold"); doc.setFontSize(FS); doc.text(ln.lab, x + PAD, yy); }
					doc.setFont("helvetica", ln.b ? "bold" : "normal"); doc.setFontSize(FS);
					doc.text(ln.t, x + PAD + (ln.i ?? 0), yy);
				}
				x += cols[ci].w;
			});
			cx.y += h; start += k;
			if (start < rows) { doc.addPage(); cx.y = M; header(); }
		}
	}
	if (!ns.length) { doc.setFont("helvetica", "italic"); doc.setFontSize(9); doc.text("Belum ada catatan.", M + 2, cx.y + 5); cx.y += 8; }
	// ringkasan tren lab (MedPro 1.2)
	const labs = labSummary(hub, pt.id, 14);
	if (labs.length) {
		if (cx.y > bottom - 30) { doc.addPage(); cx.y = M; }
		cx.y += 5; doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.text("Ringkasan tren laboratorium", M, cx.y); cx.y += 1.5;
		for (const l of labs) { if (cx.y > bottom - 8) { doc.addPage(); cx.y = M; } cx.y += para(cx, "- " + l, M + 2, W - 2 * M - 2, 8.5); }
	}
	// tanda tangan
	if (cx.y > bottom - 30) { doc.addPage(); cx.y = M; }
	cx.y += 8;
	const sx = W - M - 62;
	doc.setFont("helvetica", "normal"); doc.setFontSize(9);
	doc.text(pdfSafe(`Dicetak ${fmtDT(Date.now())}`), sx, cx.y);
	doc.text("Dokter Penanggung Jawab,", sx, cx.y + 5);
	doc.setFont("helvetica", "bold");
	doc.text(pdfSafe(pt.dpjp || docName(hub)), sx, cx.y + 24);
	doc.setLineWidth(0.2); doc.line(sx, cx.y + 25, sx + 55, cx.y + 25);
	doc.setFont("helvetica", "normal"); doc.setFontSize(8);
	if (d.sip) doc.text(pdfSafe(`SIP: ${d.sip}`), sx, cx.y + 29);
	footerPages(cx, `CPPT · ${pt.name}${pt.rm ? ` · RM ${pt.rm}` : ""} · RAHASIA — dokumen rekam medis`);
	
	return cx;
}
async function exportPdf(hub: HubView, c: CpptState, pt: CpptPatient) {
	const cx = cpptPdfDoc(hub, c, pt);
	await savePdf(hub.plugin, cx, "CPPT", `CPPT ${pt.name}${pt.rm ? ` RM ${pt.rm}` : ""}`);
}

/** Buka halaman pasien CPPT tertentu (dari beranda/pencarian). */
export function cpptOpenPatient(hub: HubView, pid: string) {
	pilihC(hub, pid, "patient"); C.draft = null; C.back = "";
	setHubTab(hub, "rawat", "cppt");
	if (hub.page === "medcppt") hub.renderPage(); else hub.navigate("medcppt");
}
/** 10.1: ekspor CPPT dari ruang pasien. */
export function cpptEkspor(hub: HubView, pid: string, ke: "pdf" | "md") { const c = cppt(hub), pt = c.patients.find((x) => x.id === pid); if (!pt) return; if (ke === "pdf") void exportPdf(hub, c, pt); else void exportMd(hub, c, pt); }
/** 3.11: buka editor SOAP baru untuk pasien (dari papan visite). carry = lanjutkan dari catatan terakhir. */
export function cpptNewNote(hub: HubView, pid: string, carryLast = false, back = "") {
	const c = cppt(hub); const ns = c.notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t);
	pilihC(hub, pid, "edit"); C.draft = carryLast && ns[0] ? carry(ns[0]) : null; C.back = back;
	setHubTab(hub, "rawat", "cppt"); hub.scrollTopNext = true;
	if (hub.page === "medcppt") hub.renderPage(); else hub.navigate("medcppt");
}
/** 4.0: formulir pasien baru. */
export function cpptNewPatient(hub: HubView) { C.pid = ""; C.view = "pform"; C.back = ""; setHubTab(hub, "rawat", "cppt"); if (hub.page === "medcppt") hub.renderPage(); else hub.navigate("medcppt"); }
/** 10.1: ubah identitas dari ruang pasien, lalu kembali ke sana. */
export function cpptEditPatient(hub: HubView, pid: string) { pilihC(hub, pid, "pform"); C.back = "ruang"; setHubTab(hub, "rawat", "cppt"); hub.scrollTopNext = true; if (hub.page === "medcppt") hub.renderPage(); else hub.navigate("medcppt"); }
/** 3.11: kembali ke daftar CPPT. */
export function cpptToList() { C.view = "list"; C.pid = ""; }
