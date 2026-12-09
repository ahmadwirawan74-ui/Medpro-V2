/**
 * MedPro 4.2 — Pusat Internsip (Program Internsip Dokter Indonesia).
 * Kategori mengikuti Buku Log & Kumpulan Borang PIDI (Kemenkes, 2019): kasus UKP kode A–F (medik, bedah,
 * kegawatdaruratan, kebidanan & perinatal, kejiwaan, medikolegal), UKM (promkes, kesling, KIA-KB, gizi, surveilans/P2M,
 * pengobatan dasar — masing-masing minimal 1), persalinan normal, 1 peserta 1 mini project.
 * Target jumlah kasus = target pribadi (ketentuan bisa berbeda per wahana/angkatan — sesuaikan).
 * Data kasus memakai Logbook yang sudah ada (tidak dobel). Nama pasien tidak disimpan — cukup inisial.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { tabHub } from "./tab-hub";
import { btn, card, copy, isoDay, note, num, pdfBuild, pdfSave, seg, store, text, uid } from "./kit";
import { LEVELS, LogEntry, LogLevel, addLogEntry, logbook } from "./f-logbook";
import { DISEASES } from "./med-dis";
import { cppt, cpptPrefillFor } from "./med-cppt";
import { docName } from "./f-common";
import { shareWa } from "./klinik";
import { labsOf } from "./f-labtren";
import { PT } from "./smart";
import { openSurat } from "./f-surat";

const COMMON = ["dispepsia", "faringitis", "hipertensi", "diabetes melitus tipe 2", "diare akut", "demam berdarah", "demam tifoid", "asma", "pneumonia", "infeksi saluran kemih", "vulnus laseratum", "luka bakar", "cedera kepala", "kejang demam", "hipoglikemia", "gastroenteritis", "otitis media", "konjungtivitis", "skabies", "tinea", "dermatitis", "tuberkulosis", "gigitan hewan", "sindrom koroner", "abortus", "preeklamsia"];
export type Code = "A" | "B" | "C" | "D" | "E" | "F";
export const CODES: [Code, string, string, string][] = [
	["A", "Medik", "🩺", "#2563eb"], ["B", "Bedah", "🔪", "#ea580c"], ["C", "Kegawatdaruratan", "🚑", "#dc2626"],
	["D", "Kebidanan & perinatal", "🤰", "#db2777"], ["E", "Kejiwaan", "🧠", "#7c3aed"], ["F", "Medikolegal", "⚖️", "#475569"],
];
const UKM: [string, string, string][] = [["P", "Promosi kesehatan & pemberdayaan masyarakat", "📣"], ["L", "Kesehatan lingkungan", "🌱"], ["K", "KIA & KB", "👩‍🍼"], ["G", "Perbaikan gizi masyarakat", "🥗"], ["S", "Surveilans & P2M", "🦠"], ["D", "Upaya pengobatan dasar", "💊"]];
const MP: [string, string][] = [["idm", "Identifikasi masalah (data puskesmas, cakupan, PWS)"], ["pri", "Penetapan prioritas masalah (USG / Hanlon)"], ["cau", "Analisis penyebab (fishbone / 5 why)"], ["alt", "Alternatif pemecahan & pemilihan solusi"], ["poa", "Rencana kegiatan (POA) & izin kepala puskesmas"], ["exe", "Pelaksanaan intervensi"], ["eva", "Evaluasi (pre–post / indikator)"], ["rep", "Laporan & presentasi mini project"]];
interface Ukm { id: string; date: string; code: string; title: string; place: string; n: number; sum: string }
interface Usg { p: string; u: number; s: number; g: number }
interface IS {
	name: string; str: string; rs: string; pkm: string; start: string; months: number; pend: string;
	stases: { n: string; w: number }[]; target: Record<Code, number>; ukm: Ukm[]; partus: number;
	mp: { title: string; done: Record<string, boolean>; note: Record<string, string>; usg: Usg[] };
	f: { date: string; dx: string; icd: string; code: Code; place: "RS" | "Puskesmas"; pt: string; age: string; sex: "L" | "P"; tx: string; note: string; level: LogLevel; pid: string };
	k: { pid: string; to: string; sp: string; why: string; ask: string; advis: string };
	r: { q: string; did: string; t: boolean; a: boolean; c: boolean; m: boolean; note: string };
	u: { date: string; code: string; title: string; place: string; n: number; sum: string };
	filt: string; sel: string;
}
const newF = (): IS["f"] => ({ date: isoDay(), dx: "", icd: "", code: "A", place: "RS", pt: "", age: "", sex: "L", tx: "", note: "", level: "sup", pid: "" });
export const ints = (hub: HubView) => store<IS>(hub, "intern", () => ({
	name: "", str: "", rs: "", pkm: "", start: "", months: 12, pend: "",
	stases: [{ n: "RS — IGD", w: 16 }, { n: "RS — Rawat inap / bangsal", w: 16 }, { n: "Puskesmas", w: 20 }],
	target: { A: 25, B: 10, C: 15, D: 5, E: 3, F: 2 }, ukm: [], partus: 0,
	mp: { title: "", done: {}, note: {}, usg: [] }, f: newF(), k: { pid: "", to: "", sp: "Penyakit Dalam", why: "advis", ask: "", advis: "" },
	r: { q: "", did: "", t: false, a: false, c: false, m: false, note: "" }, u: { date: isoDay(), code: "P", title: "", place: "", n: 0, sum: "" }, filt: "", sel: "",
}));
const sv = (hub: HubView) => hub.plugin.requestSave();
const cases = (hub: HubView) => logbook(hub).entries.filter((e) => e.kind === "kasus" && (e as LogEntry & { code?: Code }).code) as (LogEntry & { code: Code; pid?: string })[];
/** Tebak kode kasus dari nama diagnosis. */
export function guessCode(dx: string): Code {
	const s = dx.toLowerCase();
	if (/visum|kematian|forensik|kekerasan|perkosaan|keracunan massal|medikolegal/.test(s)) return "F";
	if (/hamil|persalinan|partus|nifas|abortus|eklamsia|preeklamsia|ketuban|plasenta|perdarahan post|neonat|bayi baru|bblr|asfiksia|ikterus neonat/.test(s)) return "D";
	if (/depresi|cemas|ansietas|psikosis|skizofrenia|bipolar|insomnia|panik|gangguan jiwa|mania|somatoform|ptsd|delirium/.test(s)) return "E";
	if (/syok|henti|anafilaksis|status epileptikus|kejang|keracunan|gigitan|sengatan|krisis|cedera kepala|ketoasidosis|kad\b|sesak berat|tenggelam|luka bakar|combustio|stemi|sindrom koroner|stroke/.test(s)) return "C";
	if (/luka|vulnus|fraktur|dislokasi|abses|apendisitis|appendisitis|hernia|trauma|benda asing|lipoma|ateroma|kista|ingrown|unguis|hemoroid|selulitis|sirkumsisi|khitan/.test(s)) return "B";
	return "A";
}

export function renderIntern(hub: HubView, el: HTMLElement) {
	const s = ints(hub);
	tabHub(hub, el, {
		key: "intern", title: "Internsip (PIDI)", sub: "Portofolio kasus A–F, UKM puskesmas, mini project, konsul DPJP & keputusan rujuk", icon: "graduation-cap", color: "#0f766e",
		tabs: [
			{ id: "dash", emoji: "🧭", label: "Dasbor", desc: "Progres & stase", icon: "layout-dashboard", render: dash },
			{ id: "kasus", emoji: "📋", label: "Portofolio kasus", desc: "Kode A–F", icon: "clipboard-list", badge: cases(hub).length ? String(cases(hub).length) : undefined, render: kasus },
			{ id: "ukm", emoji: "🏘️", label: "UKM puskesmas", desc: "6 kegiatan wajib", icon: "users", render: ukm },
			{ id: "mp", emoji: "🧩", label: "Mini project", desc: "Lingkaran masalah", icon: "puzzle", render: mini },
			{ id: "konsul", emoji: "📞", label: "Konsul DPJP", desc: "SBAR + TBaK", icon: "phone-call", render: konsul },
			{ id: "rujuk", emoji: "↗️", label: "Rujuk atau tuntas?", desc: "SKDI + TACC", icon: "route", render: rujuk },
			{ id: "lap", emoji: "🖨️", label: "Laporan", desc: "Rekap & PDF", icon: "printer", render: laporan },
		],
		patient: (bar) => { if (s.rs || s.pkm) bar.createSpan({ cls: "mp-in-wah", text: `🏥 ${[s.rs, s.pkm].filter(Boolean).join(" · ")}` }); },
	});
}

// ------------------------------------------------------------------ dasbor
function timeline(s: IS) {
	if (!s.start) return null;
	const t0 = new Date(s.start + "T00:00:00").getTime(); const end = new Date(t0); end.setMonth(end.getMonth() + (s.months || 12));
	const total = Math.max(1, Math.round((end.getTime() - t0) / 864e5)); const day = Math.floor((Date.now() - t0) / 864e5) + 1;
	let acc = 0; const st = s.stases.map((x) => { const a = acc; acc += x.w * 7; return { ...x, a, b: acc }; });
	const cur = st.find((x) => day > x.a && day <= x.b);
	return { total, day: Math.max(0, Math.min(total, day)), end, st, cur, span: Math.max(acc, 1) };
}
function ring(host: HTMLElement, v: number, max: number, c: string, top: string, sub: string, on?: () => void) {
	const r = host.createDiv("mp-in-ring" + (on ? " is-btn" : "")); r.style.setProperty("--c", c); r.style.setProperty("--p", String(Math.min(1, max ? v / max : 0)));
	const i = r.createDiv("mp-in-rin"); i.createDiv({ cls: "mp-in-rv", text: `${v}` }); i.createDiv({ cls: "mp-in-rm", text: `/${max}` });
	r.createDiv({ cls: "mp-in-rt", text: top }); r.createDiv({ cls: "mp-in-rs", text: sub });
	if (v >= max && max > 0) r.addClass("is-done");
	if (on) r.onclick = on;
}
function dash(hub: HubView, el: HTMLElement) {
	const s = ints(hub); const T = timeline(s);
	if (!s.start || !s.name) {
		const c = card(el, { title: "Mulai — data internsip Anda", icon: "user-check", tone: "teal" });
		note(c, "Diisi sekali. Dipakai di semua borang, laporan & pesan konsul.", "", "info");
		const g = c.createDiv("mp-in-g2");
		text(g, "Nama peserta", s.name, (v) => { s.name = v; sv(hub); }, { ph: "dr. …" });
		text(g, "No. STR internsip", s.str, (v) => { s.str = v; sv(hub); });
		text(g, "Wahana RS", s.rs, (v) => { s.rs = v; sv(hub); }, { ph: "RSUD …" });
		text(g, "Wahana Puskesmas", s.pkm, (v) => { s.pkm = v; sv(hub); }, { ph: "Puskesmas …" });
		text(g, "Tanggal mulai", s.start, (v) => { s.start = v; sv(hub); }, { type: "date" });
		num(g, "Lama program", s.months, (v) => { if (isFinite(v) && v > 0) { s.months = v; sv(hub); } }, { unit: "bulan", step: 1, min: 1, max: 24 });
		text(g, "Dokter pendamping", s.pend, (v) => { s.pend = v; sv(hub); }, { ph: "dr. …" });
		btn(c, "Simpan & lihat dasbor", "check", () => { if (!s.name) s.name = docName(hub); if (!s.start) s.start = isoDay(); sv(hub); hub.renderPage(); }, "primary");
		return;
	}
	// hero progres
	const h = el.createDiv("mp-in-hero");
	const pct = T ? T.day / T.total : 0;
	const l = h.createDiv("mp-in-hl");
	l.createDiv({ cls: "mp-in-hk", text: "PROGRAM INTERNSIP" });
	l.createDiv({ cls: "mp-in-hn", text: s.name });
	l.createDiv({ cls: "mp-in-hs", text: T ? `Hari ke-${T.day} dari ${T.total} · selesai ${T.end.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` : "" });
	if (T?.cur) l.createDiv({ cls: "mp-in-hst", text: `📍 Stase sekarang: ${T.cur.n} (minggu ${Math.ceil((T.day - T.cur.a) / 7)} dari ${T.cur.w})` });
	const pr = h.createDiv("mp-in-big"); pr.style.setProperty("--p", String(pct)); pr.createDiv({ cls: "mp-in-bigv", text: `${Math.round(pct * 100)}%` }); pr.createDiv({ cls: "mp-in-bigl", text: "waktu berjalan" });
	// garis stase
	if (T) {
		const tl = el.createDiv("mp-in-tl");
		for (const x of T.st) { const seg2 = tl.createDiv("mp-in-tls" + (x === T.cur ? " is-cur" : T.day > x.b ? " is-done" : "")); seg2.style.flex = String(x.w); seg2.createDiv({ cls: "mp-in-tln", text: x.n }); seg2.createDiv({ cls: "mp-in-tlw", text: `${x.w} mgg` }); }
		const mk = tl.createDiv("mp-in-tlm"); mk.style.left = `${Math.min(100, (T.day / T.span) * 100)}%`;
	}
	// cincin kasus
	el.createDiv({ cls: "mp-pz-sec", text: "Portofolio kasus (UKP) — ketuk untuk menambah" });
	const rg = el.createDiv("mp-in-rings");
	const C = cases(hub);
	for (const [k, l2, e, c] of CODES) ring(rg, C.filter((x) => x.code === k).length, s.target[k] ?? 0, c, `${e} ${k}`, l2, () => { s.f = { ...newF(), code: k, place: s.f.place }; s.sel = "add"; setTab(hub, "kasus"); });
	// UKM & mini project
	const g2 = el.createDiv("mp-in-g2");
	const u = card(g2, { title: "UKM puskesmas", icon: "users" });
	const ug = u.createDiv("mp-in-ukmg");
	for (const [k, l2, e] of UKM) { const n = s.ukm.filter((x) => x.code === k).length; const b = ug.createEl("button", { cls: "mp-in-ukm" + (n ? " is-ok" : "") }); b.createSpan({ text: n ? "✅" : e }); b.createSpan({ cls: "mp-in-ukml", text: l2 }); b.createSpan({ cls: "mp-in-ukmn", text: String(n) }); b.onclick = () => { s.u.code = k; setTab(hub, "ukm"); }; }
	const m = card(g2, { title: "Mini project & persalinan", icon: "puzzle" });
	const done = MP.filter(([k]) => s.mp.done[k]).length;
	const bar = m.createDiv("mp-in-bar"); bar.createDiv().style.width = `${(done / MP.length) * 100}%`;
	m.createDiv({ cls: "mp-in-mut", text: `${done}/${MP.length} tahap${s.mp.title ? ` · ${s.mp.title}` : ""}` });
	const pc = m.createDiv("mp-in-partus");
	pc.createSpan({ text: "👶 Pertolongan persalinan normal" });
	const mi = pc.createEl("button", { text: "−" }); pc.createSpan({ cls: "mp-in-pn", text: String(s.partus) }); const pl = pc.createEl("button", { text: "+" });
	mi.onclick = () => { s.partus = Math.max(0, s.partus - 1); sv(hub); hub.renderPage(); }; pl.onclick = () => { s.partus++; sv(hub); hub.renderPage(); };
	btn(m, "Buka mini project", "arrow-right", () => setTab(hub, "mp"), "soft");
	// aksi cepat
	const qa = el.createDiv("mp-in-qa");
	const Q = (e: string, t: string, on: () => void) => { const b = qa.createEl("button"); b.createSpan({ cls: "mp-in-qae", text: e }); b.createSpan({ text: t }); b.onclick = on; };
	Q("➕", "Catat kasus", () => { s.sel = "add"; setTab(hub, "kasus"); });
	Q("📞", "Konsul DPJP", () => setTab(hub, "konsul"));
	Q("↗️", "Rujuk / tuntas?", () => setTab(hub, "rujuk"));
	Q("🏘️", "Kegiatan UKM", () => setTab(hub, "ukm"));
	Q("🖨️", "Laporan PDF", () => setTab(hub, "lap"));
	// kasus tersering — langsung ke materi
	el.createDiv({ cls: "mp-pz-sec", text: "Kasus tersering internsip — ketuk untuk materi & tatalaksana" });
	const sp = el.createDiv("mp-in-starter");
	const seen = new Set<string>();
	for (const w of COMMON) { const ok = (x: { id: string; name: string }) => !seen.has(x.id) && !/kehamilan|mata|vulva/i.test(x.name); const d = DISEASES.find((x) => ok(x) && x.name.toLowerCase().startsWith(w)) ?? DISEASES.find((x) => ok(x) && x.name.toLowerCase().includes(w)); if (!d) continue; seen.add(d.id); const b = sp.createEl("button", { cls: "mp-in-stc" }); b.createSpan({ text: d.name.replace(/\s*\(.*?\)\s*/g, " ").trim() }); b.createSpan({ cls: "mp-in-stl", text: `SKDI ${d.lvl}` }); b.onclick = () => { void import("./medis3").then((m) => m.openDisease(hub, d.id)); }; }
	// pengaturan stase & target
	const st = card(el, { title: "Atur stase & target pribadi", icon: "settings-2", cls: "mp-in-set" });
	note(st, "Target jumlah kasus di sini adalah target pribadi — ketentuan bisa berbeda tiap wahana/angkatan, sesuaikan dengan buku log Anda.", "amber", "info");
	const tg = st.createDiv("mp-in-g3");
	for (const [k, l2] of CODES) num(tg, `Target ${k} · ${l2}`, s.target[k], (v) => { if (isFinite(v) && v >= 0) { s.target[k] = Math.round(v); sv(hub); } }, { step: 1, min: 0 });
	s.stases.forEach((x, i) => { const r = st.createDiv("mp-in-strow"); text(r, `Stase ${i + 1}`, x.n, (v) => { x.n = v; sv(hub); }); num(r, "Lama", x.w, (v) => { if (isFinite(v) && v > 0) { x.w = v; sv(hub); } }, { unit: "mgg", step: 1, w: "150px" }); const d = r.createEl("button", { cls: "mp-in-x", attr: { "aria-label": "Hapus stase" } }); setIcon(d, "trash-2"); d.onclick = () => { s.stases.splice(i, 1); sv(hub); hub.renderPage(); }; });
	btn(st, "Tambah stase", "plus", () => { s.stases.push({ n: "Stase baru", w: 4 }); sv(hub); hub.renderPage(); }, "ghost");
	btn(st, "Ubah data peserta", "user-cog", () => { s.name = ""; sv(hub); hub.renderPage(); }, "ghost");
}
const setTab = (hub: HubView, id: string) => { void import("./tab-hub").then((m) => { m.setHubTab(hub, "intern", id); hub.scrollTopNext = true; if (hub.page === "minternsip") hub.renderPage(); else hub.navigate("minternsip"); }); };

// ------------------------------------------------------------------ portofolio kasus
function kasus(hub: HubView, el: HTMLElement) {
	const s = ints(hub); const f = s.f; const C = cases(hub);
	const add = card(el, { title: "Catat kasus ke portofolio", icon: "plus-circle", tone: "teal", cls: "mp-in-add" });
	// sumber cepat
	const src = add.createDiv("mp-in-src");
	const fill = (pid: string) => {
		const p = cppt(hub).patients.find((x) => x.id === pid); if (!p) return;
		const n = cppt(hub).notes.filter((x) => x.pid === pid).sort((a, b) => b.t - a.t);
		const dx = n.find((x) => x.dx?.length)?.dx[0];
		f.pid = pid; f.pt = p.name.replace(/^(tn|ny|nn|an|by)\.?\s*/i, "").split(/\s+/).map((w) => w[0]?.toUpperCase() ?? "").join(".") + "."; f.age = p.age; f.sex = p.sex === "P" ? "P" : "L";
		if (dx) { f.dx = dx.name; f.icd = dx.icd; f.code = guessCode(dx.name); }
		const last = n[0]; if (last) f.tx = [last.p, last.instr].filter(Boolean).join(" · ").slice(0, 400);
		sv(hub); hub.renderPage();
	};
	const A = PT(hub);
	if (A.setAt && A.pid) { const b = src.createEl("button", { cls: "mp-in-srcb is-act", text: `👤 Pasien aktif: ${A.name ?? ""}` }); b.onclick = () => fill(A.pid ?? ""); }
	for (const p of cppt(hub).patients.filter((x) => !x.done && x.id !== A.pid).slice(0, 6)) { const b = src.createEl("button", { cls: "mp-in-srcb", text: p.name }); b.onclick = () => fill(p.id); }
	if (!src.childElementCount) src.remove();
	const g = add.createDiv("mp-in-g2");
	const dxw = g.createDiv("mp-in-dxw");
	const dxi = text(dxw, "Diagnosis", f.dx, (v) => { f.dx = v; f.icd = ""; sv(hub); sug(); }, { ph: "ketik diagnosis… (saran dari 960 penyakit)" }) as unknown as HTMLInputElement | null;
	const sl = dxw.createDiv("mp-in-sug");
	const sug = () => {
		sl.empty(); const q = f.dx.trim().toLowerCase(); if (q.length < 3 || f.icd) return;
		for (const d of DISEASES.filter((x) => x.name.toLowerCase().includes(q)).slice(0, 5)) { const b = sl.createEl("button", { text: `${d.name}${d.icd ? ` · ${d.icd}` : ""} · SKDI ${d.lvl}` }); b.onclick = () => { f.dx = d.name; f.icd = d.icd ?? ""; f.code = guessCode(d.name); sv(hub); hub.renderPage(); }; }
	};
	void dxi; sug();
	text(g, "Tanggal", f.date, (v) => { f.date = v; sv(hub); }, { type: "date" });
	const cs = add.createDiv("mp-in-codes"); cs.createDiv({ cls: "mp-k-label", text: "Kode kasus" + (f.dx ? ` (saran: ${guessCode(f.dx)})` : "") });
	const cr = cs.createDiv("mp-in-coder");
	for (const [k, l2, e, c] of CODES) { const b = cr.createEl("button", { cls: "mp-in-code" + (f.code === k ? " is-on" : "") }); b.style.setProperty("--c", c); b.createSpan({ cls: "mp-in-codek", text: `${e} ${k}` }); b.createSpan({ text: l2 }); b.onclick = () => { f.code = k; sv(hub); hub.renderPage(); }; }
	const g2 = add.createDiv("mp-in-g3");
	seg(g2, [["RS", "🏥 RS"], ["Puskesmas", "🏘️ Puskesmas"]], f.place, (v) => { f.place = v; sv(hub); }, "Wahana");
	text(g2, "Inisial pasien", f.pt, (v) => { f.pt = v; sv(hub); }, { ph: "mis. B.S." });
	text(g2, "Usia", f.age, (v) => { f.age = v; sv(hub); }, { ph: "mis. 45 th" });
	seg(g2, [["L", "♂ L"], ["P", "♀ P"]], f.sex, (v) => { f.sex = v; sv(hub); }, "JK");
	seg(add, LEVELS.map(([k, l2]) => [k, l2] as [LogLevel, string]), f.level, (v) => { f.level = v; sv(hub); }, "Peran / kompetensi");
	text(add, "Tatalaksana singkat", f.tx, (v) => { f.tx = v; sv(hub); }, { area: true, rows: 3, ph: "Terapi, tindakan, edukasi, disposisi" });
	text(add, "Catatan / pembahasan (untuk laporan kasus)", f.note, (v) => { f.note = v; sv(hub); }, { area: true, rows: 2 });
	const ar = add.createDiv("mp-in-arow");
	btn(ar, "Simpan ke portofolio", "save", () => {
		if (!f.dx.trim()) { new Notice("Isi diagnosis dulu"); return; }
		const e = addLogEntry(hub, { kind: "kasus", title: f.dx.trim(), icd: f.icd, date: f.date, level: f.level, pt: [f.pt, f.age, f.sex].filter(Boolean).join(" · "), place: f.place === "RS" ? s.rs || "RS" : s.pkm || "Puskesmas", sup: s.pend, note: [f.tx, f.note].filter(Boolean).join("\n"), stase: (timeline(s)?.cur?.n) ?? (f.place === "RS" ? "RS" : "Puskesmas") }) as LogEntry & { code?: Code; pid?: string };
		e.code = f.code; if (f.pid) e.pid = f.pid; sv(hub);
		s.f = { ...newF(), place: f.place }; sv(hub); hub.renderPage();
	}, "primary");
	btn(ar, "Kosongkan", "eraser", () => { s.f = newF(); sv(hub); hub.renderPage(); }, "ghost");
	// daftar
	const fl = el.createDiv("mp-in-filt");
	const F = (k: string, l2: string, n: number) => { const b = fl.createEl("button", { cls: "mp-in-fb" + (s.filt === k ? " is-on" : ""), text: `${l2} ${n}` }); b.onclick = () => { s.filt = k; sv(hub); hub.renderPage(); }; };
	F("", "Semua", C.length); for (const [k, , e] of CODES) F(k, `${e} ${k}`, C.filter((x) => x.code === k).length);
	const list = C.filter((x) => !s.filt || x.code === s.filt);
	if (!list.length) { el.createDiv({ cls: "mp-md-empty", text: "Belum ada kasus. Catat kasus pertama Anda — bisa langsung dari pasien rawat/pasien aktif." }); return; }
	const L = el.createDiv("mp-in-list");
	for (const x of list.slice(0, 80)) {
		const meta = CODES.find((c) => c[0] === x.code)!;
		const r = L.createDiv("mp-in-case"); r.style.setProperty("--c", meta[3]);
		r.createDiv({ cls: "mp-in-cc", text: x.code });
		const t = r.createDiv("mp-in-ct"); t.createDiv({ cls: "mp-in-cn", text: x.title + (x.icd ? ` · ${x.icd}` : "") }); t.createDiv({ cls: "mp-in-cs", text: [new Date(x.date + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" }), x.pt, x.place, LEVELS.find((l2) => l2[0] === x.level)?.[1]].filter(Boolean).join(" · ") });
		const a = r.createDiv("mp-in-ca");
		const pd = a.createEl("button", { attr: { "aria-label": "Laporan kasus PDF", title: "Laporan kasus (PDF)" } }); setIcon(pd, "file-text"); pd.onclick = () => void caseReport(hub, x);
		const del = a.createEl("button", { attr: { "aria-label": "Hapus", title: "Hapus" } }); setIcon(del, "trash-2");
		del.onclick = () => { if (!del.hasClass("is-armed")) { del.addClass("is-armed"); window.setTimeout(() => del.removeClass("is-armed"), 2500); return; } const lb = logbook(hub); lb.entries = lb.entries.filter((e) => e.id !== x.id); sv(hub); hub.renderPage(); };
	}
}
async function caseReport(hub: HubView, x: LogEntry & { code: Code; pid?: string }) {
	const s = ints(hub); const meta = CODES.find((c) => c[0] === x.code)!;
	const N = x.pid ? cppt(hub).notes.filter((n) => n.pid === x.pid).sort((a, b) => a.t - b.t) : [];
	const first = N[0], last = N[N.length - 1];
	const vit = last?.vit ? Object.entries(last.vit).filter(([, v]) => v).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(", ") : "";
	const lab = x.pid ? labsOf(hub, x.pid).slice(-1)[0] : undefined;
	const c = pdfBuild({ title: "Laporan Kasus", kop: { title: "LAPORAN KASUS — PROGRAM INTERNSIP DOKTER INDONESIA", lines: [[s.rs, s.pkm].filter(Boolean).join(" · ") || "Wahana internsip"] }, blocks: [
		{ kv: [["Peserta", s.name || docName(hub)], ["No. STR internsip", s.str || "—"], ["Pendamping", s.pend || "—"], ["Tanggal", new Date(x.date + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })], ["Kode kasus", `${x.code} — ${meta[1]}`], ["Wahana / stase", `${x.place ?? ""} ${x.stase ? "· " + x.stase : ""}`]] },
		{ h2: "Identitas pasien" }, { p: x.pt || "—" },
		{ h2: "Anamnesis (S)" }, { p: first?.s || last?.s || "—" },
		{ h2: "Pemeriksaan fisik & penunjang (O)" }, { p: [last?.o, vit && `TTV: ${vit}`, lab && `Lab: ${Object.entries(lab.v).map(([k, v]) => `${k} ${v}`).join(", ")}`].filter(Boolean).join("\n") || "—" },
		{ h2: "Diagnosis (A)" }, { p: `${x.title}${x.icd ? ` (${x.icd})` : ""}` },
		{ h2: "Tatalaksana (P)" }, { p: (x.note ?? "").split("\n")[0] || last?.p || "—" },
		{ h2: "Pembahasan" }, { p: (x.note ?? "").split("\n").slice(1).join("\n") || "……………………………………………………………………" },
		{ space: 8 }, { table: { head: ["Peserta", "Pendamping"], rows: [["\n\n\n" + (s.name || docName(hub)), "\n\n\n" + (s.pend || "………………………")]] } },
	], footer: "MedPro — Laporan kasus internsip" });
	await pdfSave(hub, c, "Internsip", `Laporan kasus ${x.code} ${x.title} ${x.date}`);
}

// ------------------------------------------------------------------ UKM
function ukm(hub: HubView, el: HTMLElement) {
	const s = ints(hub); const u = s.u;
	note(el, "Buku log PIDI di puskesmas: tiap kode kegiatan UKM sekurang-kurangnya 1 kasus/kegiatan.", "", "info");
	const g = el.createDiv("mp-in-ukmg is-big");
	for (const [k, l2, e] of UKM) { const n = s.ukm.filter((x) => x.code === k).length; const b = g.createEl("button", { cls: "mp-in-ukm" + (n ? " is-ok" : "") + (u.code === k ? " is-sel" : "") }); b.createSpan({ text: n ? "✅" : e }); b.createSpan({ cls: "mp-in-ukml", text: l2 }); b.createSpan({ cls: "mp-in-ukmn", text: String(n) }); b.onclick = () => { u.code = k; sv(hub); hub.renderPage(); }; }
	const c = card(el, { title: `Catat kegiatan — ${UKM.find((x) => x[0] === u.code)?.[1] ?? ""}`, icon: "plus-circle", tone: "teal" });
	const gg = c.createDiv("mp-in-g2");
	text(gg, "Judul kegiatan", u.title, (v) => { u.title = v; sv(hub); }, { ph: "mis. Penyuluhan PHBS di SDN 1" });
	text(gg, "Tanggal", u.date, (v) => { u.date = v; sv(hub); }, { type: "date" });
	text(gg, "Lokasi", u.place, (v) => { u.place = v; sv(hub); });
	num(gg, "Jumlah sasaran/peserta", u.n, (v) => { u.n = isFinite(v) ? v : 0; sv(hub); }, { unit: "orang", step: 1, min: 0 });
	text(c, "Ringkasan (tujuan, kegiatan, hasil, evaluasi)", u.sum, (v) => { u.sum = v; sv(hub); }, { area: true, rows: 3 });
	btn(c, "Simpan kegiatan", "save", () => { if (!u.title.trim()) { new Notice("Isi judul kegiatan"); return; } s.ukm.unshift({ id: uid(), date: u.date, code: u.code, title: u.title.trim(), place: u.place, n: u.n, sum: u.sum }); s.u = { date: isoDay(), code: u.code, title: "", place: "", n: 0, sum: "" }; sv(hub); new Notice("🏘️ Kegiatan UKM dicatat"); hub.renderPage(); }, "primary");
	if (!s.ukm.length) return;
	const L = el.createDiv("mp-in-list");
	for (const x of s.ukm) {
		const m = UKM.find((y) => y[0] === x.code);
		const r = L.createDiv("mp-in-case"); r.style.setProperty("--c", "#16a34a");
		r.createDiv({ cls: "mp-in-cc", text: m?.[2] ?? "•" });
		const t = r.createDiv("mp-in-ct"); t.createDiv({ cls: "mp-in-cn", text: x.title }); t.createDiv({ cls: "mp-in-cs", text: [new Date(x.date + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" }), m?.[1], x.place, x.n ? `${x.n} peserta` : ""].filter(Boolean).join(" · ") });
		const a = r.createDiv("mp-in-ca");
		const pd = a.createEl("button", { attr: { title: "Laporan kegiatan (PDF)" } }); setIcon(pd, "file-text");
		pd.onclick = () => void pdfSave(hub, pdfBuild({ title: "Laporan Kegiatan UKM", kop: { title: "LAPORAN KEGIATAN UKM — PROGRAM INTERNSIP DOKTER INDONESIA", lines: [s.pkm || "Puskesmas"] }, blocks: [{ kv: [["Peserta", s.name || docName(hub)], ["Pendamping", s.pend || "—"], ["Kegiatan", `${m?.[1] ?? ""}`], ["Judul", x.title], ["Tanggal", new Date(x.date + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })], ["Lokasi", x.place || "—"], ["Jumlah sasaran", x.n ? `${x.n} orang` : "—"]] }, { h2: "Uraian kegiatan & hasil" }, { p: x.sum || "—" }, { space: 8 }, { table: { head: ["Peserta", "Pendamping"], rows: [["\n\n\n" + (s.name || docName(hub)), "\n\n\n" + (s.pend || "………………………")]] } }] }), "Internsip", `UKM ${x.code} ${x.title} ${x.date}`);
		const del = a.createEl("button", { attr: { title: "Hapus" } }); setIcon(del, "trash-2");
		del.onclick = () => { if (!del.hasClass("is-armed")) { del.addClass("is-armed"); window.setTimeout(() => del.removeClass("is-armed"), 2500); return; } s.ukm = s.ukm.filter((y) => y.id !== x.id); sv(hub); hub.renderPage(); };
	}
}

// ------------------------------------------------------------------ mini project
function mini(hub: HubView, el: HTMLElement) {
	const s = ints(hub); const M = s.mp;
	const c = card(el, { title: "Judul mini project", icon: "puzzle" });
	text(c, "", M.title, (v) => { M.title = v; sv(hub); }, { ph: "mis. Peningkatan kepatuhan minum obat pasien hipertensi di …" });
	const done = MP.filter(([k]) => M.done[k]).length;
	const bar = c.createDiv("mp-in-bar"); bar.createDiv().style.width = `${(done / MP.length) * 100}%`;
	c.createDiv({ cls: "mp-in-mut", text: `${done} dari ${MP.length} tahap · 1 peserta 1 mini project` });
	const st = el.createDiv("mp-in-steps");
	MP.forEach(([k, l2], i) => {
		const r = st.createDiv("mp-in-step" + (M.done[k] ? " is-done" : ""));
		const b = r.createEl("button", { cls: "mp-in-stepn", text: M.done[k] ? "✓" : String(i + 1) }); b.onclick = () => { M.done[k] = !M.done[k]; sv(hub); hub.renderPage(); };
		const t = r.createDiv("mp-in-stept"); t.createDiv({ cls: "mp-in-stepl", text: l2 });
		const ta = t.createEl("textarea", { attr: { rows: "1", placeholder: "Catatan / hasil tahap ini…" } }); ta.value = M.note[k] ?? ""; ta.oninput = () => { M.note[k] = ta.value; sv(hub); };
	});
	// USG
	const u = card(el, { title: "Prioritas masalah — metode USG", icon: "list-ordered", sub: "Urgency · Seriousness · Growth, skor 1–5" });
	const tb = u.createDiv("mp-in-usg");
	const rows = [...M.usg].map((x, i) => ({ x, i, t: x.u + x.s + x.g })).sort((a, b) => b.t - a.t);
	const rank = new Map(rows.map((r, j) => [r.i, j + 1]));
	M.usg.forEach((x, i) => {
		const r = tb.createDiv("mp-in-usgr" + (rank.get(i) === 1 && x.p ? " is-top" : ""));
		r.createSpan({ cls: "mp-in-usgk", text: x.p ? `#${rank.get(i)}` : "" });
		const inp = r.createEl("input", { attr: { placeholder: "Masalah…", value: x.p } }); inp.oninput = () => { x.p = inp.value; sv(hub); };
		for (const key of ["u", "s", "g"] as const) { const sel = r.createEl("select"); for (let v = 1; v <= 5; v++) { const o = sel.createEl("option", { text: `${key.toUpperCase()} ${v}`, value: String(v) }); if (x[key] === v) o.selected = true; } sel.onchange = () => { x[key] = +sel.value; sv(hub); hub.renderPage(); }; }
		r.createSpan({ cls: "mp-in-usgt", text: String(x.u + x.s + x.g) });
		const d = r.createEl("button", { attr: { "aria-label": "Hapus" } }); setIcon(d, "x"); d.onclick = () => { M.usg.splice(i, 1); sv(hub); hub.renderPage(); };
	});
	btn(u, "Tambah masalah", "plus", () => { M.usg.push({ p: "", u: 3, s: 3, g: 3 }); sv(hub); hub.renderPage(); }, "soft");
}

// ------------------------------------------------------------------ konsul DPJP
const SPES = ["Penyakit Dalam", "Bedah", "Anak", "Obstetri & Ginekologi", "Saraf", "Jantung", "Paru", "Anestesi", "Jiwa", "Mata", "THT-KL", "Kulit & Kelamin", "Orthopedi", "Urologi", "Radiologi", "Patologi Klinik"];
const WHY: [string, string][] = [["advis", "Mohon advis tatalaksana"], ["visite", "Mohon visite/rawat bersama"], ["rujuk", "Mohon ACC rujuk"], ["ops", "Mohon ACC tindakan/operasi"], ["lab", "Lapor hasil penunjang kritis"], ["burk", "Lapor perburukan"]];
function konsul(hub: HubView, el: HTMLElement) {
	const s = ints(hub); const k = s.k; const A = PT(hub);
	if (!k.pid && A.pid) k.pid = A.pid;
	const c = card(el, { title: "Pasien yang dikonsulkan", icon: "user" });
	const src = c.createDiv("mp-in-src");
	for (const p of cppt(hub).patients.filter((x) => !x.done).slice(0, 8)) { const b = src.createEl("button", { cls: "mp-in-srcb" + (k.pid === p.id ? " is-act" : ""), text: p.name }); b.onclick = () => { k.pid = p.id; sv(hub); hub.renderPage(); }; }
	if (!src.childElementCount) c.createDiv({ cls: "mp-in-mut", text: "Belum ada pasien rawat. Pesan tetap bisa disusun — lengkapi secara manual setelah disalin." });
	const g = c.createDiv("mp-in-g2");
	text(g, "Kepada", k.to, (v) => { k.to = v; sv(hub); upd(); }, { ph: "dr. … Sp.…" });
	const sf = g.createDiv("mp-k-field"); sf.createEl("label", { cls: "mp-k-label", text: "Bagian" }); const sel = sf.createEl("select"); for (const x of SPES) { const o = sel.createEl("option", { text: x, value: x }); if (x === k.sp) o.selected = true; } sel.onchange = () => { k.sp = sel.value; sv(hub); upd(); };
	const wr = c.createDiv("mp-in-why"); for (const [v, l2] of WHY) { const b = wr.createEl("button", { cls: k.why === v ? "is-on" : "", text: l2 }); b.onclick = () => { k.why = v; sv(hub); hub.renderPage(); }; }
	text(c, "Pertanyaan spesifik / permintaan", k.ask, (v) => { k.ask = v; sv(hub); upd(); }, { area: true, rows: 2, ph: "mis. apakah antibiotik dilanjutkan / ganti? perlu transfusi?" });
	const out = card(el, { title: "Pesan SBAR siap kirim", icon: "message-square", tone: "teal" });
	const pre = out.createEl("pre", { cls: "mp-in-msg" });
	const msg = () => {
		const p = cppt(hub).patients.find((x) => x.id === k.pid);
		const N = p ? cppt(hub).notes.filter((n) => n.pid === p.id).sort((a, b) => b.t - a.t) : [];
		const ln = N[0]; const vn = N.find((n) => n.vit && Object.values(n.vit).some(Boolean));
		const dx = N.find((n) => n.dx?.length)?.dx.map((d) => d.name).join(", ") || ln?.a || "…";
		const v = vn?.vit ?? {}; const vit = [v.td && `TD ${v.td}`, v.n && `N ${v.n}`, v.rr && `RR ${v.rr}`, v.t && `S ${v.t}`, v.spo2 && `SpO₂ ${v.spo2}%`, v.gcs && `GCS ${v.gcs}`, v.gds && `GDS ${v.gds}`].filter(Boolean).join(", ");
		const lab = p ? labsOf(hub, p.id).slice(-1)[0] : undefined;
		const h = new Date().getHours(); const sal = h < 11 ? "pagi" : h < 15 ? "siang" : h < 18 ? "sore" : "malam";
		const who = s.name || docName(hub);
		return [`Selamat ${sal} ${k.to || "dokter"}${k.to ? "" : ` Sp. ${k.sp}`}, mohon maaf mengganggu. Saya ${who}, dokter internsip jaga${s.rs ? ` ${s.rs}` : ""}, ingin konsul pasien:`, "",
			`*S:* ${p ? `${p.name}, ${p.sex || ""} ${p.age}${p.rm ? `, RM ${p.rm}` : ""}${p.room ? `, ${p.room}${p.bed ? ` bed ${p.bed}` : ""}` : ""}` : "(identitas pasien)"} — ${WHY.find((w) => w[0] === k.why)?.[1].toLowerCase() ?? ""}. Keluhan: ${ln?.s || "…"}`,
			`*B:* Dx kerja: ${dx}.${p?.allergy ? ` Alergi: ${p.allergy}.` : ""} Terapi saat ini: ${ln?.p || "…"}`,
			`*A:* ${vit ? `TTV ${vit}.` : ""}${ln?.o ? ` ${ln.o}.` : ""}${lab ? ` Lab: ${Object.entries(lab.v).map(([a, b]) => `${a} ${b}`).join(", ")}.` : ""}`,
			`*R:* ${WHY.find((w) => w[0] === k.why)?.[1] ?? ""}${k.ask ? ` — ${k.ask}` : ""}.`, "", "Terima kasih dok 🙏"].join("\n");
	};
	const upd = () => { pre.setText(msg()); };
	upd();
	const ar = out.createDiv("mp-in-arow");
	btn(ar, "Salin", "copy", () => void copy(msg(), "Pesan konsul disalin"), "primary");
	btn(ar, "WhatsApp", "send", () => void shareWa(msg()), "soft");
	const ad = card(el, { title: "Catat advis DPJP (TBaK)", icon: "clipboard-check", sub: "Tulis · Baca ulang · Konfirmasi" });
	text(ad, "Advis yang diterima", k.advis, (v) => { k.advis = v; sv(hub); }, { area: true, rows: 3, ph: "mis. Ceftriaxone 2×1 g IV, cek DL ulang besok, rawat bersama Sp.PD" });
	btn(ad, "Masukkan ke CPPT pasien", "clipboard-plus", () => {
		if (!k.advis.trim()) { new Notice("Isi advis dulu"); return; }
		const jam = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
		cpptPrefillFor(hub, k.pid, { p: `Advis ${k.to || "DPJP"} (${k.sp}) via telepon/WA jam ${jam} — TBaK (ditulis, dibaca ulang, dikonfirmasi):\n${k.advis.trim()}` });
		k.advis = ""; sv(hub);
	}, "primary");
}

// ------------------------------------------------------------------ rujuk atau tuntas
const LVL: Record<string, [string, string, string]> = {
	"1": ["1", "Mengenali & menjelaskan", "Kenali gambaran klinis, jelaskan ke pasien/keluarga, lalu RUJUK."],
	"2": ["2", "Mendiagnosis & merujuk", "Tegakkan diagnosis klinik, lalu RUJUK ke spesialis yang sesuai."],
	"3A": ["3A", "Terapi pendahuluan (bukan gawat darurat)", "Diagnosis klinik + terapi pendahuluan, lalu RUJUK."],
	"3B": ["3B", "Gawat darurat", "Diagnosis klinik + terapi pendahuluan untuk menyelamatkan nyawa/mencegah kecacatan, lalu RUJUK."],
	"4": ["4A", "Tuntas di layanan primer", "Diagnosis & tatalaksana mandiri sampai tuntas. Dirujuk hanya bila ada kriteria TACC."],
	"4A": ["4A", "Tuntas di layanan primer", "Diagnosis & tatalaksana mandiri sampai tuntas. Dirujuk hanya bila ada kriteria TACC."],
};
function rujuk(hub: HubView, el: HTMLElement) {
	const s = ints(hub); const r = s.r;
	const c = card(el, { title: "Diagnosis", icon: "search" });
	const box = c.createDiv("mp-in-rq");
	const inp = box.createEl("input", { type: "search", attr: { placeholder: "Ketik diagnosis… (mis. dispepsia, faringitis, DM tipe 2)" } }); inp.value = r.q;
	const res = c.createDiv("mp-in-sug is-open");
	const drawSug = () => { res.empty(); const q = r.q.trim().toLowerCase(); if (q.length < 3) return; for (const d of DISEASES.filter((x) => x.name.toLowerCase().includes(q)).slice(0, 6)) { const b = res.createEl("button", { cls: r.did === d.id ? "is-on" : "", text: `${d.name} · SKDI ${d.lvl}` }); b.onclick = () => { r.did = d.id; r.q = d.name; sv(hub); hub.renderPage(); }; } };
	inp.oninput = () => { r.q = inp.value; r.did = ""; sv(hub); drawSug(); };
	drawSug();
	const d = DISEASES.find((x) => x.id === r.did);
	if (!d) { note(el, "SKDI 4A = wajib tuntas di FKTP (dasar daftar diagnosis non-spesialistik BPJS). Rujukan diagnosis 4A hanya dibenarkan bila memenuhi kriteria TACC: Time, Age, Complication, Comorbidity.", "", "info"); return; }
	const L = LVL[d.lvl] ?? [d.lvl, "", ""];
	const four = L[0] === "4A";
	const anyT = r.t || r.a || r.c || r.m;
	const v = el.createDiv("mp-in-verd " + (four ? (anyT ? "is-amber" : "is-green") : "is-blue"));
	v.createDiv({ cls: "mp-in-vl", text: `SKDI ${L[0]} — ${L[1]}` });
	v.createDiv({ cls: "mp-in-vt", text: four ? (anyT ? "Boleh dirujuk — ada kriteria TACC" : "Tangani tuntas di sini (tidak dirujuk)") : "Rujuk setelah langkah awal" });
	v.createDiv({ cls: "mp-in-vd", text: L[2] });
	if (four) {
		const t = card(el, { title: "Kriteria TACC", icon: "list-checks", sub: "Centang yang ada pada pasien ini" });
		const T: [keyof IS["r"], string, string][] = [["t", "Time", "Perjalanan penyakit sudah lama/kronis atau melewati golden time penanganan"], ["a", "Age", "Usia pasien meningkatkan risiko komplikasi atau perburukan"], ["c", "Complication", "Ada komplikasi yang memperberat kondisi"], ["m", "Comorbidity", "Ada penyakit penyerta yang memperberat kondisi"]];
		for (const [key, l2, desc] of T) { const b = t.createEl("button", { cls: "mp-in-tacc" + (r[key] ? " is-on" : "") }); b.createSpan({ cls: "mp-in-taccb", text: r[key] ? "✓" : l2[0] }); const tt = b.createSpan(); tt.createSpan({ cls: "mp-in-taccl", text: l2 }); tt.createSpan({ cls: "mp-in-taccd", text: desc }); b.onclick = () => { (r[key] as boolean) = !r[key]; sv(hub); hub.renderPage(); }; }
		text(t, "Uraian singkat", r.note, (v2) => { r.note = v2; sv(hub); }, { area: true, rows: 2, ph: "mis. DM tipe 2 dengan ulkus kaki (komplikasi) & CKD (komorbid)" });
	}
	const why = four ? `Diagnosis ${d.name} (SKDI 4A) dirujuk atas kriteria TACC: ${[r.t && "Time", r.a && "Age", r.c && "Complication", r.m && "Comorbidity"].filter(Boolean).join(", ") || "—"}${r.note ? ` (${r.note})` : ""}.` : `Diagnosis ${d.name} (SKDI ${L[0]}) memerlukan penanganan spesialistik; telah diberikan terapi pendahuluan sesuai kompetensi layanan primer.`;
	const ar = el.createDiv("mp-in-arow");
	if (!four || anyT) { btn(ar, "Salin alasan rujukan", "copy", () => void copy(why, "Alasan rujukan disalin"), "soft"); btn(ar, "Buat surat rujukan", "file-output", () => { void copy(why, "Alasan rujukan disalin — tempel di surat"); openSurat(hub, "rujukan", PT(hub).pid ?? ""); }, "primary"); }
	btn(ar, "Buka materi penyakit", "book-open", () => { void import("./medis3").then((m) => m.openDisease(hub, d.id)); }, "ghost");
	r.t = r.t ?? false;
}

// ------------------------------------------------------------------ laporan
function laporan(hub: HubView, el: HTMLElement) {
	const s = ints(hub); const C = cases(hub);
	const months = [...new Set(C.map((x) => x.date.slice(0, 7)))].sort();
	const c = card(el, { title: "Rekap kasus per bulan", icon: "table" });
	const tb = c.createEl("table", { cls: "mp-in-tbl" });
	const hr = tb.createEl("tr"); hr.createEl("th", { text: "Bulan" }); for (const [k] of CODES) hr.createEl("th", { text: k }); hr.createEl("th", { text: "Total" });
	for (const m of months) { const tr = tb.createEl("tr"); tr.createEl("td", { text: new Date(m + "-01T00:00").toLocaleDateString("id-ID", { month: "short", year: "numeric" }) }); for (const [k] of CODES) tr.createEl("td", { text: String(C.filter((x) => x.date.startsWith(m) && x.code === k).length) }); tr.createEl("td", { text: String(C.filter((x) => x.date.startsWith(m)).length) }); }
	const tr = tb.createEl("tr", { cls: "is-tot" }); tr.createEl("td", { text: "Total / target" }); for (const [k] of CODES) tr.createEl("td", { text: `${C.filter((x) => x.code === k).length}/${s.target[k]}` }); tr.createEl("td", { text: String(C.length) });
	if (!months.length) c.createDiv({ cls: "mp-in-mut", text: "Belum ada kasus tercatat." });
	btn(el, "Unduh laporan kinerja (PDF)", "printer", () => {
		const blocks: Parameters<typeof pdfBuild>[0]["blocks"] = [
			{ kv: [["Peserta", s.name || docName(hub)], ["No. STR internsip", s.str || "—"], ["Wahana", [s.rs, s.pkm].filter(Boolean).join(" · ") || "—"], ["Pendamping", s.pend || "—"], ["Periode", s.start ? `${new Date(s.start + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} · ${s.months} bulan` : "—"]] },
			{ h2: "Pelayanan kesehatan perorangan (UKP)" },
			{ table: { head: ["Kode", "Kategori", "Jumlah", "Target"], rows: CODES.map(([k, l2]) => [k, l2, String(C.filter((x) => x.code === k).length), String(s.target[k])]) } },
			{ p: `Pertolongan persalinan normal: ${s.partus}` },
			{ h2: "Upaya kesehatan masyarakat (UKM)" },
			{ table: { head: ["Kegiatan", "Jumlah", "Status"], rows: UKM.map(([k, l2]) => { const n = s.ukm.filter((x) => x.code === k).length; return [l2, String(n), n ? "Terpenuhi" : "Belum"]; }) } },
			{ h2: "Mini project" }, { p: `${s.mp.title || "—"} — ${MP.filter(([k]) => s.mp.done[k]).length}/${MP.length} tahap` },
			{ h2: "Daftar kasus" },
			{ table: { head: ["Tgl", "Kode", "Diagnosis", "Pasien", "Peran"], rows: C.slice(0, 200).map((x) => [x.date, x.code, x.title, x.pt ?? "", LEVELS.find((l2) => l2[0] === x.level)?.[1] ?? ""]), widths: [22, 12, 70, 36, 40] } },
			{ space: 8 }, { table: { head: ["Peserta", "Pendamping"], rows: [["\n\n\n" + (s.name || docName(hub)), "\n\n\n" + (s.pend || "………………………")]] } },
		];
		void pdfSave(hub, pdfBuild({ title: "Laporan Kinerja Internsip", kop: { title: "LAPORAN KINERJA — PROGRAM INTERNSIP DOKTER INDONESIA", lines: [[s.rs, s.pkm].filter(Boolean).join(" · ")] }, blocks }), "Internsip", `Laporan kinerja internsip ${isoDay()}`);
	}, "primary");
	note(el, "Format mengikuti kategori Buku Log & Kumpulan Borang PIDI (Kemenkes). Sesuaikan dengan borang resmi wahana bila berbeda.", "", "info");
}
