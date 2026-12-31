/**
 * MedPro 1.2 — Logbook internsip / koas: kasus & tindakan dengan tingkat kompetensi, rekap per stase, ekspor PDF portofolio.
 * Tidak menyimpan nama pasien: cukup inisial, usia, jenis kelamin (privasi).
 */
import { Notice } from "obsidian";
import { nsBaris } from "./internship/pintu";
import type { HubView } from "./hub-view";
import { PROCS } from "./f-proc-data";
import { docName } from "./f-common";
import { badge, btn, card, empty, grid, iconBtn, isoDay, kv, listItem, note, num, pageHead, pdfBuild, pdfSave, result, save, searchBox, select, seg, store, table, tabs, text, tgl, uid } from "./kit";
import { med } from "./medis";
import { ambilTab } from "./f9/galeri";
import { logbook9, miripNama } from "./f9/logbook9";
import { tanya } from "./ui/ds";

export type LogLevel = "obs" | "ast" | "sup" | "mand";
export const LEVELS: [LogLevel, string, string][] = [["obs", "Observasi", "#64748b"], ["ast", "Asisten", "#3b82f6"], ["sup", "Mandiri di bawah supervisi", "#8b5cf6"], ["mand", "Mandiri", "#16a34a"]];
export interface LogEntry { id: string; date: string; kind: "kasus" | "tindakan"; title: string; proc?: string; icd?: string; stase: string; level: LogLevel; pt?: string; place?: string; sup?: string; note?: string; /** 9.0: kendala, rencana belajar, rujukan, sudah paham */ kend?: string; ren?: string; ruj?: string; paham?: boolean; t: number }
interface LS { mode: "intern" | "koas"; stases: string[]; cur: string; entries: LogEntry[]; target: Record<string, number>; name: string; nim: string; inst: string; period: string }
const STASE_INTERN = ["IGD", "Rawat inap", "Puskesmas", "Poliklinik"];
const STASE_KOAS = ["Ilmu Penyakit Dalam", "Ilmu Bedah", "Ilmu Kesehatan Anak", "Obstetri & Ginekologi", "Neurologi", "Psikiatri", "Mata", "THT-KL", "Kulit & Kelamin", "Anestesi", "Radiologi", "Forensik", "IKM/Kedokteran Komunitas", "Kardiologi", "Paru"];
const COMMON = ["Pemasangan infus", "Penjahitan luka", "Pemasangan kateter urin", "Pemasangan NGT", "Pertolongan persalinan normal", "Episiotomi & penjahitan perineum", "Resusitasi jantung paru", "Resusitasi neonatus", "Insisi & drainase abses", "Ekstraksi kuku", "Sirkumsisi", "Perawatan luka bakar", "Pemeriksaan EKG", "Pengambilan darah arteri (AGD)", "Nebulisasi", "Bilas lambung", "Pemasangan IUD", "Pemasangan implan", "Imunisasi", "Pemeriksaan visum et repertum"];
const ui = { tab: "catat", q: "", edit: "" };
export const logbook = (hub: HubView) => store<LS>(hub, "logbook", () => ({ mode: "intern", stases: [...STASE_INTERN], cur: STASE_INTERN[0], entries: [], target: {}, name: "", nim: "", inst: "", period: "" }));

/** Dipanggil dari modul lain (prosedur, code blue). */
export function addLogEntry(hub: HubView, e: Partial<LogEntry>) {
	const s = logbook(hub);
	const x: LogEntry = { id: uid(), date: isoDay(), kind: "tindakan", title: "", stase: s.cur || s.stases[0] || "", level: "sup", t: Date.now(), ...e };
	s.entries.unshift(x);
	save(hub);
	new Notice(`📒 Dicatat ke logbook (${x.stase}): ${x.title}`);
	return x;
}

export function renderLogbook(hub: HubView, el: HTMLElement) {
	const t9 = ambilTab(hub, "mlogbook"); if (t9) ui.tab = t9;
	const s = logbook(hub);
	const act = pageHead(el, { icon: "notebook-pen", title: "Logbook " + (s.mode === "intern" ? "internsip" : "koas"), sub: "Catat kasus & tindakan dengan tingkat kompetensi; rekap per stase dan ekspor PDF untuk portofolio internsip atau STR", color: "#7c3aed" });
	btn(act, "Ekspor PDF", "file-down", () => void exportPdf(hub, s), "primary");
	nsBaris(hub, el, [["Draf otomatis", "sparkles", "log", ""], ["Verifikasi", "badge-check", "log", "verif"], ["Target kinerja", "target", "log", "target"], ["Kompetensi", "radar", "log", "kompetensi"], ["Ekspor", "download", "log", "ekspor"]]);
	tabs(el, [{ id: "catat", label: "Catat", icon: "plus" }, { id: "daftar", label: "Daftar", icon: "list", n: s.entries.length }, { id: "kalender", label: "Kalender", icon: "calendar-days" }, { id: "linimasa", label: "Garis waktu", icon: "history" }, { id: "tabel", label: "Tabel", icon: "table" }, { id: "analisis", label: "Analisis", icon: "chart-line" }, { id: "rekap", label: "Rekap", icon: "chart-column" }, { id: "atur", label: "Pengaturan", icon: "settings" }], ui.tab, (id) => { ui.tab = id; ui.edit = ""; hub.renderPage(); });
	if (ui.tab === "catat") form(hub, el, s);
	else if (["kalender", "linimasa", "tabel", "analisis"].includes(ui.tab)) logbook9(hub, el.createDiv(), ui.tab, (id) => { ui.edit = id; ui.tab = "daftar"; hub.renderPage(); });
	else if (ui.tab === "daftar") list(hub, el, s);
	else if (ui.tab === "rekap") rekap(hub, el, s);
	else settings(hub, el, s);
}

function form(hub: HubView, el: HTMLElement, s: LS, ed?: LogEntry) {
	const e: LogEntry = ed ?? { id: uid(), date: isoDay(), kind: "tindakan", title: "", stase: s.cur, level: "sup", t: Date.now() };
	const b = card(el, { title: ed ? "Ubah catatan" : "Catatan baru", icon: ed ? "pencil" : "plus" });
	const r1 = b.createDiv("mp-k-row");
	seg(r1, [["tindakan", "Tindakan"], ["kasus", "Kasus"]], e.kind, (v) => { e.kind = v; }, "Jenis");
	text(r1, "Tanggal", e.date, (v) => (e.date = v), { type: "date", w: "150px" });
	select(r1, "Stase", s.stases.map((x) => [x, x] as [string, string]), e.stase, (v) => { e.stase = v; s.cur = v; save(hub); }, { w: "180px" });
	const titleIn = text(b, "Nama tindakan / diagnosis kasus", e.title, (v) => (e.title = v), { ph: "mis. Penjahitan luka, Pneumonia komunitas" });
	const sug = b.createDiv("mp-k-chips");
	const names = [...new Set([...PROCS.map((p) => p.name), ...COMMON])].slice(0, 26);
	for (const n of names) { const c = sug.createEl("button", { cls: "mp-k-chip", text: n }); c.onclick = () => { e.title = n; titleIn.value = n; e.kind = "tindakan"; const p = PROCS.find((x) => x.name === n); if (p) { e.proc = p.id; e.icd = p.icd9; } }; }
	b.createEl("label", { cls: "mp-k-label", text: "Tingkat kompetensi" });
	const lv = b.createDiv("mp-k-chips");
	for (const [id, l, c] of LEVELS) { const x = lv.createEl("button", { cls: "mp-k-chip" + (e.level === id ? " is-on" : ""), text: l }); x.style.setProperty("--c", c); x.onclick = () => { e.level = id; lv.querySelectorAll(".mp-k-chip").forEach((y) => y.removeClass("is-on")); x.addClass("is-on"); }; }
	const r2 = b.createDiv("mp-k-row");
	text(r2, "Pasien (inisial/usia/JK)", e.pt, (v) => (e.pt = v), { ph: "Tn. B, 54 th, L" });
	text(r2, "Kode ICD", e.icd, (v) => (e.icd = v), { ph: "86.59 / J18.9", w: "120px" });
	const r3 = b.createDiv("mp-k-row");
	text(r3, "Tempat", e.place, (v) => (e.place = v), { ph: "IGD RSUD …" });
	text(r3, "Supervisor / pendamping", e.sup, (v) => (e.sup = v), { ph: "dr. …" });
	text(b, "Catatan / refleksi", e.note, (v) => (e.note = v), { area: true, rows: 2, ph: "Pelajaran, umpan balik pembimbing" });
	text(b, "Kendala", e.kend, (v) => (e.kend = v), { ph: "Yang masih sulit atau belum dipahami" });
	const r4 = b.createDiv("mp-k-row");
	text(r4, "Rencana belajar", e.ren, (v) => (e.ren = v), { ph: "Mis. ulangi langkah jahit matras" });
	text(r4, "Rujukan", e.ruj, (v) => (e.ruj = v), { ph: "Buku atau pedoman yang dibaca" });
	const a = b.createDiv("mp-k-row");
	btn(a, ed ? "Simpan perubahan" : "Simpan ke logbook", "save", () => {
		if (!e.title.trim()) { new Notice("Isi nama tindakan/kasus."); return; }
		if (miripNama(e.pt)) { new Notice("Kolom pasien tampak seperti nama lengkap. Pakai inisial, umur, dan jenis kelamin saja."); return; }
		if (!ed) s.entries.unshift(e);
		save(hub); new Notice("📒 Tersimpan"); ui.edit = ""; ui.tab = ed ? "daftar" : "catat"; hub.renderPage();
	}, "primary");
	if (ed) btn(a, "Batal", null, () => { ui.edit = ""; hub.renderPage(); }, "ghost");
	if (!ed) {
		const last = s.entries.slice(0, 5);
		if (last.length) { el.createDiv({ cls: "mp-k-h3", text: "Terakhir dicatat" }); for (const x of last) entryRow(hub, el, s, x); }
	}
}

function entryRow(hub: HubView, el: HTMLElement, s: LS, x: LogEntry) {
	const lv = LEVELS.find((l) => l[0] === x.level)!;
	const r = listItem(el, { icon: x.kind === "tindakan" ? "hand" : "stethoscope", color: lv[2], title: x.title, sub: `${tgl(new Date(x.date))} · ${x.stase}${x.pt ? " · " + x.pt : ""}${x.icd ? " · " + x.icd : ""}`, right: lv[1] });
	const tools = r.createDiv("mp-k-row");
	iconBtn(tools, "pencil", "Ubah", () => { ui.edit = x.id; ui.tab = "daftar"; hub.renderPage(); });
	iconBtn(tools, "trash-2", "Hapus", async () => { if (await tanya("Hapus catatan ini?")) { s.entries = s.entries.filter((y) => y.id !== x.id); save(hub); hub.renderPage(); } });
}

function list(hub: HubView, el: HTMLElement, s: LS) {
	const ed = s.entries.find((x) => x.id === ui.edit);
	if (ed) return form(hub, el, s, ed);
	if (!s.entries.length) { empty(el, "notebook-pen", "Logbook masih kosong", "Catat tindakan dari tab Catat atau dari Atlas prosedur."); return; }
	searchBox(el, "Cari di logbook…", ui.q, (q) => { ui.q = q; draw(); });
	const body = el.createDiv();
	const draw = () => {
		body.empty();
		const q = ui.q.toLowerCase();
		const xs = s.entries.filter((x) => !q || (x.title + x.stase + (x.pt ?? "") + (x.note ?? "")).toLowerCase().includes(q));
		let month = "";
		for (const x of xs) {
			const m = new Date(x.date).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
			if (m !== month) { month = m; body.createDiv({ cls: "mp-k-h3", text: m }); }
			entryRow(hub, body, s, x);
		}
	};
	draw();
}

function rekap(hub: HubView, el: HTMLElement, s: LS) {
	const E = s.entries;
	const g = grid(el, 150);
	result(g, { label: "Total catatan", value: String(E.length), icon: "notebook-pen" });
	result(g, { label: "Tindakan", value: String(E.filter((x) => x.kind === "tindakan").length), icon: "hand", tone: "violet" });
	result(g, { label: "Kasus", value: String(E.filter((x) => x.kind === "kasus").length), icon: "stethoscope", tone: "blue" });
	result(g, { label: "Mandiri", value: String(E.filter((x) => x.level === "mand").length), icon: "badge-check", tone: "green" });
	const b = card(el, { title: "Per stase", icon: "layers" });
	table(b, ["Stase", "Kasus", "Tindakan", "Mandiri"], s.stases.map((st) => { const xs = E.filter((x) => x.stase === st); return [st, xs.filter((x) => x.kind === "kasus").length, xs.filter((x) => x.kind === "tindakan").length, xs.filter((x) => x.level === "mand").length]; }));
	const by = new Map<string, LogEntry[]>();
	for (const x of E.filter((y) => y.kind === "tindakan")) { const k = x.title.trim(); by.set(k, [...(by.get(k) ?? []), x]); }
	const t = card(el, { title: "Per tindakan & target", icon: "target", sub: "Isi target jumlah di Pengaturan" });
	if (!by.size) t.createDiv({ cls: "mp-k-muted", text: "Belum ada tindakan." });
	for (const [k, xs] of [...by.entries()].sort((a, b) => b[1].length - a[1].length)) {
		const r = t.createDiv("mp-lb-prog");
		const h = r.createDiv("mp-lb-prog-h");
		h.createSpan({ text: k });
		const tg = s.target[k];
		h.createSpan({ cls: "mp-k-muted", text: tg ? `${xs.length}/${tg}` : `${xs.length}×` });
		const bar = r.createDiv("mp-lb-bar");
		for (const [id, , c] of LEVELS) { const n = xs.filter((x) => x.level === id).length; if (!n) continue; const seg = bar.createDiv("mp-lb-seg"); seg.style.background = c; seg.style.flex = String(n); seg.title = `${LEVELS.find((l) => l[0] === id)![1]}: ${n}`; }
		if (tg && xs.length < tg) { const rest = bar.createDiv("mp-lb-seg is-rest"); rest.style.flex = String(tg - xs.length); }
	}
	const lg = el.createDiv("mp-k-chips");
	for (const [, l, c] of LEVELS) { const x = badge(lg, l); x.style.borderColor = c; x.style.color = c; }
}

function settings(hub: HubView, el: HTMLElement, s: LS) {
	const b = card(el, { title: "Identitas untuk PDF", icon: "id-card" });
	const r = b.createDiv("mp-k-row");
	text(r, "Nama", s.name || med(hub.plugin).doc?.name, (v) => { s.name = v; save(hub); });
	text(r, "NIM / No. STR", s.nim, (v) => { s.nim = v; save(hub); });
	const r2 = b.createDiv("mp-k-row");
	text(r2, "Wahana / institusi", s.inst, (v) => { s.inst = v; save(hub); });
	text(r2, "Periode", s.period, (v) => { s.period = v; save(hub); }, { ph: "Feb 2026 – Feb 2027" });
	const m = card(el, { title: "Mode & stase", icon: "layers" });
	seg(m, [["intern", "Internsip"], ["koas", "Koas / kepaniteraan"]], s.mode, async (v) => { s.mode = v; if (await tanya("Ganti daftar stase ke bawaan " + (v === "intern" ? "internsip" : "koas") + "?")) { s.stases = v === "intern" ? [...STASE_INTERN] : [...STASE_KOAS]; s.cur = s.stases[0]; } save(hub); hub.renderPage(); }, "Mode");
	text(m, "Daftar stase (satu per baris)", s.stases.join("\n"), (v) => { s.stases = v.split("\n").map((x) => x.trim()).filter(Boolean); save(hub); }, { area: true, rows: 5 });
	const tg = card(el, { title: "Target jumlah tindakan", icon: "target", sub: "Kosongkan bila tidak ada target" });
	const names = [...new Set([...COMMON, ...s.entries.filter((x) => x.kind === "tindakan").map((x) => x.title)])];
	const gg = grid(tg, 220);
	for (const n of names) num(gg, n, s.target[n], (v) => { if (isFinite(v) && v > 0) s.target[n] = v; else delete s.target[n]; save(hub); }, { unit: "×" });
	note(el, "Logbook tersimpan di data plugin perangkat ini. Jangan menulis nama lengkap pasien.", "blue", "lock");
	kv(el, [["Total catatan", String(s.entries.length)]]);
}

async function exportPdf(hub: HubView, s: LS) {
	if (!s.entries.length) { new Notice("Logbook masih kosong."); return; }
	const blocks: Parameters<typeof pdfBuild>[0]["blocks"] = [{ kv: [["Nama", s.name || docName(hub)], ["NIM / STR", s.nim], ["Wahana / institusi", s.inst], ["Periode", s.period], ["Total", `${s.entries.length} catatan (${s.entries.filter((x) => x.kind === "tindakan").length} tindakan, ${s.entries.filter((x) => x.kind === "kasus").length} kasus)`]] }];
	blocks.push({ h: "Rekap per stase" }, { table: { head: ["Stase", "Kasus", "Tindakan", "Mandiri"], rows: s.stases.map((st) => { const xs = s.entries.filter((x) => x.stase === st); return [st, String(xs.filter((x) => x.kind === "kasus").length), String(xs.filter((x) => x.kind === "tindakan").length), String(xs.filter((x) => x.level === "mand").length)]; }), widths: [80, 34, 34, 34] } });
	for (const st of s.stases) {
		const xs = s.entries.filter((x) => x.stase === st).sort((a, b) => a.date.localeCompare(b.date));
		if (!xs.length) continue;
		blocks.push({ h: "Stase " + st }, { table: { head: ["Tanggal", "Jenis", "Tindakan / kasus", "Pasien", "Kompetensi", "Supervisor"], rows: xs.map((x) => [x.date, x.kind, x.title + (x.icd ? ` (${x.icd})` : ""), x.pt ?? "", LEVELS.find((l) => l[0] === x.level)![1], x.sup ?? ""]), widths: [20, 18, 58, 28, 30, 28] } });
	}
	blocks.push({ sign: { city: med(hub.plugin).doc?.city, name: "Pembimbing / pendamping", sub: "" } });
	await pdfSave(hub, pdfBuild({ title: "Logbook " + (s.mode === "intern" ? "Internsip Dokter Indonesia" : "Kepaniteraan Klinik"), blocks }), "Logbook", "Logbook " + (s.name || ""));
}
