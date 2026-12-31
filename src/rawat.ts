/**
 * MedPro 3.11 — Rawat & serah terima: satu alur kerja harian dokter jaga/ruangan.
 *   Visite (papan pasien + status klinis otomatis dari TTV/NEWS2, belum-divisit, tugas) → CPPT (SOAP) → Tugas jaga →
 *   Serah terima SBAR + IPASS (tingkat keparahan, S/B/A/R per blok yang bisa diedit, rencana "jika… maka…",
 *   tugas tertunda, tanda sudah diserahkan & read-back penerima, mode presentasi kartu, riwayat serah terima).
 * Rujukan: Starmer AJ et al. I-PASS Handoff Program (NEJM 2014); WHO Patient Safety Solutions — Communication during
 * patient hand-overs; KARS SNARS/STARKES — komunikasi efektif SBAR & read-back.
 */
import { Notice, setIcon } from "obsidian";
import { nsBaris } from "./internship/pintu";
import type { HubView } from "./hub-view";
import { tabHub, setHubTab } from "./tab-hub";
import { CpptNote, CpptPatient, CpptVit, cppt, cpptNewNote, cpptOpenPatient, renderMedCppt } from "./med-cppt";
import { ambilTab } from "./f9/galeri";
import { papanOperan } from "./f9/operan";
import { seg } from "./ui/kit8";
import { handoverPdf, jaga, renderJagaTasks, sbarText } from "./med-jaga";
import { losDays } from "./cppt-plus";
import { KVit, activeIgd, news2, sbar as igdSbar, ptOf } from "./klinik";
import { igdOpen } from "./igd";
import { copy, docInfo, store } from "./kit";
import { play } from "./sound";
import { ring } from "./klinik-ui";
import { renderLapJaga, startRonde } from "./ronde";

type Sev = "kritis" | "waspada" | "stabil" | "";
interface HO { sev: Record<string, Sev>; cont: Record<string, string>; read: Record<string, number>; ed: Record<string, number>; rb: Record<string, number>; log: { t: number; from: string; to: string; n: number; crit: number; shift: string }[]; to: string; from: string; room: string; sort: string; igd: boolean }
const ho = (hub: HubView) => store<HO>(hub, "handover", () => ({ sev: {}, cont: {}, read: {}, ed: {}, rb: {}, log: [], to: "", from: "", room: "", sort: "sev", igd: true }));
const sv = (hub: HubView) => hub.plugin.requestSave();
const isoToday = () => new Date().toDateString();

// ------------------------------------------------------------------ status klinis
const num = (x?: string) => { const n = parseFloat(String(x ?? "").replace(",", ".")); return isFinite(n) ? n : undefined; };
export function vitToK(v: CpptVit): KVit { return { t: 0, td: v.td, n: num(v.n), rr: num(v.rr), s: num(v.t), spo2: num(v.spo2), gcs: num(v.gcs) }; }
const notesOf = (hub: HubView, pid: string): CpptNote[] => cppt(hub).notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t);
export function autoSev(hub: HubView, pid: string): { sev: Sev; score: number | null } {
	const pt = cppt(hub).patients.find((x) => x.id === pid);
	const age = parseFloat(pt?.age ?? ""); if (isFinite(age) && age < 16) return { sev: "", score: null };
	const ln = notesOf(hub, pid).find((n) => Object.keys(n.vit ?? {}).length);
	if (!ln) return { sev: "", score: null };
	const k = vitToK(ln.vit); if (!(k.rr || k.n || k.spo2 || k.td || k.s)) return { sev: "", score: null };
	const e = news2(k);
	return { sev: e.score >= 7 ? "kritis" : e.score >= 5 || e.any3 ? "waspada" : "stabil", score: e.score };
}
const isKid = (pt: CpptPatient) => { const a = parseFloat(pt.age); return isFinite(a) && a < 16; };
const sevOf = (hub: HubView, pid: string): Sev => ho(hub).sev[pid] || autoSev(hub, pid).sev;
const SEV: Record<Exclude<Sev, "">, [string, string, string]> = { kritis: ["🔴", "Kritis", "#dc2626"], waspada: ["🟡", "Waspada", "#d97706"], stabil: ["🟢", "Stabil", "#16a34a"] };
const sevRank = (s: Sev) => (s === "kritis" ? 0 : s === "waspada" ? 1 : s === "stabil" ? 2 : 3);
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${m} mnt lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`; };
const shiftNow = () => { const h = new Date().getHours(); return h >= 7 && h < 14 ? "pagi" : h >= 14 && h < 21 ? "siang" : "malam"; };

export function renderRawat(hub: HubView, el: HTMLElement) {
	const c = cppt(hub); const j = jaga(hub.plugin);
	const act = c.patients.filter((x) => !x.done);
	const visited = act.filter((x) => notesOf(hub, x.id).some((n) => new Date(n.t).toDateString() === isoToday())).length;
	const openT = j.tasks.filter((t) => !t.done); const late = openT.filter((t) => t.due && t.due < Date.now()).length;
	tabHub(hub, el, {
		key: "rawat", title: "Rawat & serah terima", icon: "clipboard-list", color: "#0ea5e9",
		sub: "Visite → CPPT (SOAP) → tugas jaga → serah terima SBAR, dalam satu alur",
		tabs: [
			{ id: "visite", emoji: "🛏️", label: "Visite", desc: `${visited}/${act.length} sudah hari ini`, icon: "bed-double", badge: act.length - visited > 0 ? String(act.length - visited) : undefined, render: visite },
			{ id: "cppt", emoji: "📋", label: "CPPT", desc: "SOAP & riwayat", icon: "clipboard-list", render: (h, e) => renderMedCppt(h, e) },
			{ id: "tugas", emoji: "✅", label: "Tugas jaga", desc: `${openT.length} terbuka`, icon: "list-checks", badge: late ? `${late}!` : openT.length ? String(openT.length) : undefined, render: (h, e) => renderJagaTasks(h, e) },
			{ id: "serah", emoji: "🔁", label: "Serah terima", desc: "SBAR + IPASS", icon: "repeat", render: serah },
			{ id: "lapor", emoji: "📝", label: "Laporan jaga", desc: "Rekap shift → WA/PDF", icon: "file-bar-chart", render: (h, e) => renderLapJaga(h, e) },
		],
	});
}

// ================================================================== VISITE
function visite(hub: HubView, el: HTMLElement) {
	const c = cppt(hub); const j = jaga(hub.plugin); const H = ho(hub);
	let act = c.patients.filter((x) => !x.done);
	const rooms = [...new Set(act.map((x) => x.room).filter(Boolean))].sort();
	if (H.room && !rooms.includes(H.room)) H.room = "";
	const today = (pid: string) => notesOf(hub, pid).some((n) => new Date(n.t).toDateString() === isoToday());
	const done = act.filter((x) => today(x.id));
	const crit = act.filter((x) => sevOf(hub, x.id) === "kritis").length;
	const warn = act.filter((x) => sevOf(hub, x.id) === "waspada").length;
	const top = el.createDiv("mp-rw-top");
	ring(top, act.length ? done.length / act.length : 0, "#0ea5e9", `${done.length}/${act.length}`, "visite", 78);
	const st = top.createDiv("mp-rw-stats");
	const s1 = (e: string, n: number, l: string, cls = "") => { const x = st.createDiv("mp-rw-st " + cls); x.createSpan({ cls: "mp-rw-st-n", text: `${e} ${n}` }); x.createSpan({ cls: "mp-rw-st-l", text: l }); };
	s1("🔴", crit, "kritis", crit ? "is-red" : ""); s1("🟡", warn, "waspada", warn ? "is-amber" : ""); s1("✅", j.tasks.filter((t) => !t.done).length, "tugas");
	const pending = act.filter((x) => !today(x.id)).sort((a, b) => sevRank(sevOf(hub, a.id)) - sevRank(sevOf(hub, b.id)));
	const go = top.createEl("button", { cls: "mp-rw-go" + (pending.length ? "" : " is-done") });
	go.createDiv({ cls: "mp-rw-go-t", text: pending.length ? "▶ Visite berikutnya" : "🎉 Visite selesai" });
	go.createDiv({ cls: "mp-rw-go-s", text: pending.length ? `${pending[0].name}${pending[0].room ? " · " + pending[0].room : ""} — ${pending.length} belum` : "Semua pasien sudah dicatat hari ini" });
	go.onclick = () => { if (pending[0]) { play("click"); cpptNewNote(hub, pending[0].id, true, "visite"); } else setHubTab(hub, "rawat", "serah"), hub.renderPage(); };
	if (act.length) { const rb = top.createEl("button", { cls: "mp-rw-ronde" }); rb.createDiv({ cls: "mp-rw-rt", text: "🚶 Mode ronde" }); rb.createDiv({ cls: "mp-rw-rs", text: "Kartu per pasien + FAST HUGS BID → CPPT" }); rb.onclick = () => startRonde(hub); }
	if (!act.length) {
		const e = el.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "🛏️" }); e.createDiv({ text: "Belum ada pasien aktif." });
		const b = e.createEl("button", { cls: "mp-kl-cta", text: "＋ Pasien baru di CPPT" }); b.onclick = () => { setHubTab(hub, "rawat", "cppt"); hub.renderPage(); };
		return;
	}
	const fl = el.createDiv("mp-rw-filter");
	for (const r of ["", ...rooms]) { const b = fl.createEl("button", { cls: "mp-rw-fc" + (H.room === r ? " is-on" : ""), text: r || `Semua (${act.length})` }); b.onclick = () => { H.room = r; sv(hub); hub.renderPage(); }; }
	const so = fl.createEl("select", { cls: "mp-rw-sort" });
	for (const [v, l] of [["sev", "Urut: prioritas"], ["room", "Urut: ruang/bed"], ["name", "Urut: nama"], ["visit", "Urut: belum visite"]]) { const o = so.createEl("option", { text: l, value: v }); if (H.sort === v) o.selected = true; }
	so.onchange = () => { H.sort = so.value; sv(hub); hub.renderPage(); };
	if (H.room) act = act.filter((x) => x.room === H.room);
	act.sort((a, b) => H.sort === "name" ? a.name.localeCompare(b.name) : H.sort === "room" ? `${a.room}${a.bed}`.localeCompare(`${b.room}${b.bed}`) : H.sort === "visit" ? Number(today(a.id)) - Number(today(b.id)) : sevRank(sevOf(hub, a.id)) - sevRank(sevOf(hub, b.id)) || Number(today(a.id)) - Number(today(b.id)) || (autoSev(hub, b.id).score ?? -1) - (autoSev(hub, a.id).score ?? -1));
	const g = el.createDiv("mp-rw-grid");
	act.forEach((pt, i) => pcard(hub, g, pt, today(pt.id), i));
}
function pcard(hub: HubView, el: HTMLElement, pt: CpptPatient, visitedToday: boolean, i: number) {
	const j = jaga(hub.plugin);
	const ns = notesOf(hub, pt.id); const ln = ns[0];
	const sev = sevOf(hub, pt.id); const auto = autoSev(hub, pt.id);
	const col = sev ? SEV[sev][2] : "#94a3b8";
	const c = el.createDiv("mp-rw-card" + (visitedToday ? " is-done" : ""));
	c.style.setProperty("--c", col); c.style.animationDelay = `${i * 30}ms`;
	const h = c.createDiv("mp-rw-ch");
	h.createSpan({ cls: "mp-rw-sev", text: sev ? `${SEV[sev][0]} ${SEV[sev][1]}${auto.score !== null ? ` · NEWS2 ${auto.score}` : ""}` : isKid(pt) ? "⚪ Anak · nilai manual di serah terima" : "⚪ Belum ada TTV" });
	h.createSpan({ cls: "mp-rw-vis" + (visitedToday ? " is-ok" : ""), text: visitedToday ? "✓ divisit" : "belum visite" });
	const nm = c.createDiv("mp-rw-name"); nm.setText(pt.name || "(tanpa nama)");
	c.createDiv({ cls: "mp-rw-meta", text: [[pt.sex, pt.age].filter(Boolean).join(" "), pt.room && `${pt.room}${pt.bed ? " · bed " + pt.bed : ""}`, `hari ke-${losDays(pt)}`].filter(Boolean).join(" · ") });
	if (pt.allergy) c.createDiv({ cls: "mp-igd-allergy is-sm", text: `⚠ ${pt.allergy}` });
	const dx = ln?.dx.map((d) => d.name).join("; ") || ln?.a?.split("\n")[0] || "Belum ada asesmen";
	c.createDiv({ cls: "mp-rw-dx", text: dx });
	if (ln) {
		const v = ln.vit ?? {};
		const vl = [v.td && `TD ${v.td}`, v.n && `N ${v.n}`, v.rr && `RR ${v.rr}`, v.t && `S ${v.t}`, v.spo2 && `SpO₂ ${v.spo2}`].filter(Boolean).join(" · ");
		if (vl) c.createDiv({ cls: "mp-rw-vit", text: vl });
		c.createDiv({ cls: "mp-rw-last", text: `📝 ${ago(ln.t)} · ${ns.length} catatan` });
	}
	const tk = j.tasks.filter((t) => t.pid === pt.id && !t.done);
	if (tk.length) { const tl = c.createDiv("mp-rw-tasks"); for (const t of tk.slice(0, 3)) { const r = tl.createEl("label", { cls: "mp-rw-task" + (t.due && t.due < Date.now() ? " is-late" : "") }); const cb = r.createEl("input", { type: "checkbox" }); r.createSpan({ text: t.text }); cb.onchange = () => { t.done = true; t.doneAt = Date.now(); play("coin"); sv(hub); hub.renderPage(); }; } if (tk.length > 3) tl.createDiv({ cls: "mp-kl-muted", text: `+${tk.length - 3} tugas lagi` }); }
	const a = c.createDiv("mp-rw-act");
	const ab = (ic: string, l: string, on: () => void, cls = "") => { const b = a.createEl("button", { cls: "mp-rw-ab " + cls }); setIcon(b.createSpan(), ic); b.createSpan({ text: l }); b.onclick = (e) => { e.stopPropagation(); on(); }; };
	ab("pencil-line", visitedToday ? "SOAP lagi" : "Tulis SOAP", () => cpptNewNote(hub, pt.id, true, "visite"), "is-pri");
	ab("history", "Riwayat", () => cpptOpenPatient(hub, pt.id));
	ab("list-plus", "Tugas", () => {
		if (c.querySelector(".mp-rw-tadd")) return;
		const r = c.createDiv("mp-rw-tadd"); const i = r.createEl("input", { type: "text", attr: { placeholder: `Tugas untuk ${pt.name}… (Enter)` } });
		const q = r.createDiv("mp-ho-chips");
		for (const x of ["Cek lab ulang", "Evaluasi TTV 1 jam", "Konsul", "Cek hasil foto", "Edukasi keluarga", "Rencana pulang"]) { const b = q.createEl("button", { cls: "mp-ho-chip", text: x }); b.onclick = () => { i.value = x + " "; i.focus(); }; }
		const add = () => { const t = i.value.trim(); if (!t) return; j.tasks.push({ id: Math.random().toString(36).slice(2), text: t, pid: pt.id, t: Date.now(), pri: "normal" }); play("click"); sv(hub); hub.renderPage(); };
		i.onkeydown = (e) => { if (e.key === "Enter") add(); else if (e.key === "Escape") r.remove(); };
		const ok = r.createEl("button", { cls: "mp-rw-fc is-on", text: "＋ Tambah" }); ok.onclick = add;
		i.focus();
	});
	ab("repeat", "SBAR", () => { const H = ho(hub); H.room = ""; setHubTab(hub, "rawat", "serah"); hub.renderPage(); window.setTimeout(() => document.querySelector(`[data-ho="${pt.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120); });
}

// ================================================================== SERAH TERIMA
const CONT = ["Jika demam > 38,5 °C → parasetamol, cek kultur bila menetap", "Jika TD sistolik < 90 → bolus 500 mL & lapor DPJP", "Jika SpO₂ < 92% → naikkan O₂ & lapor", "Jika GDS < 70 → D40% & ulang 15 menit", "Jika urin < 0,5 mL/kg/jam → evaluasi cairan", "Jika gelisah/nyeri ≥ 7 → analgesik & evaluasi", "Jika kejang → diazepam & amankan jalan napas", "Jika memburuk → panggil dokter jaga segera"];
function sections(txt: string): Record<"S" | "B" | "A" | "R", string> {
	const o = { S: "", B: "", A: "", R: "" };
	let k: keyof typeof o | "" = "";
	for (const line of txt.split("\n")) { const m = /^\s*([SBAR]):\s?(.*)$/.exec(line); if (m) { k = m[1] as keyof typeof o; o[k] = m[2]; } else if (k) o[k] += (o[k] ? "\n" : "") + line; }
	if (!o.S && !o.B && !o.A && !o.R) o.S = txt;
	return o;
}
const SB: [keyof ReturnType<typeof sections>, string, string, string][] = [["S", "Situation", "Siapa & masalah utama sekarang", "#0ea5e9"], ["B", "Background", "Riwayat, diagnosis, alergi, terapi", "#7c3aed"], ["A", "Assessment", "TTV, tren, penilaian Anda", "#f59e0b"], ["R", "Recommendation", "Yang perlu dilakukan / dipantau", "#16a34a"]];
let papan = false;
function serah(hub: HubView, el: HTMLElement) {
	if (ambilTab(hub, "medjaga") === "papan") papan = true;
	seg(el, [["", "SBAR per pasien", "repeat"], ["papan", "Papan operan", "columns-3"]], papan ? "papan" : "", (v) => { papan = v === "papan"; hub.renderPage(); }, "Tampilan serah terima");
	nsBaris(hub, el, [["Papan tindak lanjut", "columns-3", "rs", "papan"], ["Jaga malam", "moon-star", "rs", "malam"], ["Operan per pasien", "repeat", "rs", "operan"], ["Catat kegiatan", "plus", "+", ""]]);
	if (papan) { papanOperan(hub, el.createDiv()); return; }
	const c = cppt(hub); const j = jaga(hub.plugin); const H = ho(hub);
	const act = c.patients.filter((x) => !x.done).sort((a, b) => sevRank(sevOf(hub, a.id)) - sevRank(sevOf(hub, b.id)) || (autoSev(hub, b.id).score ?? -1) - (autoSev(hub, a.id).score ?? -1));
	const igd = H.igd ? activeIgd(hub) : [];
	if (!H.from) H.from = docInfo(hub).name || "";
	// ---- kepala shift
	const hd = el.createDiv("mp-ho-head");
	const sh = shiftNow();
	const hl = hd.createDiv("mp-ho-hl");
	hl.createDiv({ cls: "mp-ho-kick", text: `SERAH TERIMA JAGA ${sh.toUpperCase()}` });
	hl.createDiv({ cls: "mp-ho-date", text: new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) });
	const n = act.length; const readN = act.filter((x) => H.read[x.id]).length;
	ring(hd, n ? readN / n : 0, "#fff", `${readN}/${n}`, "", 64);
	hl.createDiv({ cls: "mp-ho-sub", text: n ? (readN === n ? "Semua pasien sudah diserahkan ✓" : `${n - readN} pasien belum diserahkan`) : "Tidak ada pasien rawat" });
	const who = el.createDiv("mp-ho-who");
	const inp = (l: string, k: "from" | "to", ph: string) => { const b = who.createDiv("mp-kl-in mp-kl-grow"); b.createEl("label", { text: l }); const i = b.createEl("input", { type: "text", attr: { placeholder: ph } }); i.value = H[k]; i.oninput = () => { H[k] = i.value; sv(hub); }; };
	inp("Yang menyerahkan", "from", "dr. …"); inp("Yang menerima", "to", "dr. … (jaga berikutnya)");
	const gn = el.createDiv("mp-kl-in"); gn.createEl("label", { text: "🗒️ Catatan umum shift" });
	const ta = gn.createEl("textarea", { attr: { rows: "2", placeholder: "Bed kosong, pasien rencana masuk, obat/alat kosong, info penting lain…" } }); ta.value = j.shift; ta.oninput = () => { j.shift = ta.value; sv(hub); };
	const bar = el.createDiv("mp-ho-bar");
	const bb = (ic: string, l: string, on: () => void, cls = "") => { const b = bar.createEl("button", { cls: "mp-ho-b " + cls }); setIcon(b.createSpan(), ic); b.createSpan({ text: l }); b.onclick = on; };
	bb("presentation", "Mode presentasi", () => present(hub, act), "is-pri");
	bb("copy", "Salin semua", () => void copy(allText(hub, act, igd), "Serah terima disalin"));
	bb("message-circle", "WhatsApp", () => { const t = allText(hub, act, igd); void copy(t); try { window.open("https://wa.me/?text=" + encodeURIComponent(t)); } catch { /* */ } });
	bb("file-down", "PDF", () => void handoverPdf(hub, act.map((x) => x.id)));
	const it = bar.createEl("label", { cls: "mp-ho-tg" }); const cb = it.createEl("input", { type: "checkbox" }); cb.checked = H.igd; it.createSpan({ text: "Sertakan pasien IGD" }); cb.onchange = () => { H.igd = cb.checked; sv(hub); hub.renderPage(); };
	if (!act.length && !igd.length) { const e = el.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "🔁" }); e.createDiv({ text: "Belum ada pasien aktif untuk diserahterimakan." }); return; }
	// ---- kartu pasien
	for (const pt of act) hcard(hub, el, pt);
	if (igd.length) {
		el.createDiv({ cls: "mp-ho-sec", text: `🚨 Pasien IGD (${igd.length})` });
		for (const v of igd) {
			const p = ptOf(hub, v.pid);
			const k = el.createDiv("mp-ho-igd");
			const t = igdSbar(hub, v).split("\n");
			k.createDiv({ cls: "mp-strong", text: t[0].replace(/\*/g, "") });
			for (const l of t.slice(1)) k.createDiv({ cls: "mp-ho-igd-l", text: l });
			const b = k.createEl("button", { cls: "mp-ho-b", text: "Buka di IGD" }); b.onclick = () => { if (p) igdOpen(hub, { tab: "sbar" }); };
		}
	}
	// ---- selesai
	const fin = el.createEl("button", { cls: "mp-ho-fin" + (readN === n && n ? " is-ready" : "") });
	fin.createDiv({ cls: "mp-ho-fin-t", text: readN === n && n ? "✅ Selesaikan serah terima" : `Selesaikan serah terima (${readN}/${n} diserahkan)` });
	fin.createDiv({ cls: "mp-ho-fin-s", text: "Tercatat di riwayat dengan nama penyerah & penerima" });
	fin.onclick = () => {
		if (!H.to.trim()) { new Notice("Isi nama penerima dulu"); return; }
		H.log.unshift({ t: Date.now(), from: H.from, to: H.to, n, crit: act.filter((x) => sevOf(hub, x.id) === "kritis").length, shift: sh });
		H.log = H.log.slice(0, 60); H.read = {}; H.rb = {};
		play("achievement"); new Notice(`🔁 Serah terima ke ${H.to} tercatat`); sv(hub); hub.renderPage();
	};
	if (H.log.length) {
		const lg = el.createDiv("mp-ho-log"); lg.createDiv({ cls: "mp-strong", text: "🕘 Riwayat serah terima" });
		for (const l of H.log.slice(0, 8)) lg.createDiv({ cls: "mp-ho-logi", text: `${new Date(l.t).toLocaleString("id-ID", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · jaga ${l.shift} · ${l.from || "?"} → ${l.to} · ${l.n} pasien${l.crit ? ` (${l.crit} kritis)` : ""}` });
	}
}
function textOf(hub: HubView, pt: CpptPatient): string { return sbarText(hub, cppt(hub), pt); }
function hcard(hub: HubView, el: HTMLElement, pt: CpptPatient) {
	const j = jaga(hub.plugin); const H = ho(hub);
	const sev = sevOf(hub, pt.id); const auto = autoSev(hub, pt.id);
	const c = el.createDiv({ cls: "mp-ho-card" + (H.read[pt.id] ? " is-read" : ""), attr: { "data-ho": pt.id } });
	c.style.setProperty("--c", sev ? SEV[sev][2] : "#94a3b8");
	const h = c.createDiv("mp-ho-ch");
	const nm = h.createDiv("mp-ho-name");
	const a = nm.createEl("a", { text: pt.name || "(tanpa nama)" }); a.onclick = () => cpptOpenPatient(hub, pt.id);
	nm.createSpan({ cls: "mp-kl-muted", text: ` ${[pt.sex, pt.age].filter(Boolean).join(" ")}${pt.room ? " · " + pt.room : ""}${pt.bed ? "/" + pt.bed : ""}` });
	if (pt.allergy) nm.createSpan({ cls: "mp-igd-allergy is-sm", text: `⚠ ${pt.allergy}` });
	const sp = h.createDiv("mp-ho-sev");
	for (const k of ["kritis", "waspada", "stabil"] as const) {
		const b = sp.createEl("button", { cls: "mp-ho-sevb" + (sev === k ? " is-on" : ""), text: `${SEV[k][0]} ${SEV[k][1]}` }); b.style.setProperty("--sc", SEV[k][2]);
		b.onclick = () => { H.sev[pt.id] = H.sev[pt.id] === k ? "" : k; sv(hub); hub.renderPage(); };
	}
	if (auto.score !== null) sp.createSpan({ cls: "mp-ho-auto", text: `NEWS2 ${auto.score}${H.sev[pt.id] ? "" : " (otomatis)"}` });
	const txt = textOf(hub, pt); const S = sections(txt);
	const lastT = notesOf(hub, pt.id)[0]?.t ?? 0;
	if (j.sbar[pt.id] && lastT > (H.ed?.[pt.id] ?? 0)) {
		const w = c.createDiv("mp-ho-stale"); w.createSpan({ text: "🔄 Ada catatan CPPT yang lebih baru dari SBAR yang Anda edit." });
		const b = w.createEl("button", { cls: "mp-ho-chip", text: "Susun ulang" }); b.onclick = () => { delete j.sbar[pt.id]; sv(hub); hub.renderPage(); };
	}
	const g = c.createDiv("mp-ho-sbar");
	for (const [k, t, ph, col] of SB) {
		const b = g.createDiv("mp-ho-blk"); b.style.setProperty("--bc", col);
		const bh = b.createDiv("mp-ho-blk-h"); bh.createSpan({ cls: "mp-ho-k", text: k }); bh.createSpan({ text: t });
		const ta = b.createEl("textarea", { attr: { placeholder: ph, rows: "2" } }); ta.value = S[k];
		const fit = () => { ta.style.height = "auto"; ta.style.height = Math.min(260, ta.scrollHeight + 2) + "px"; };
		ta.oninput = () => { S[k] = ta.value; j.sbar[pt.id] = SB.map(([kk]) => `${kk}: ${S[kk]}`).join("\n"); (H.ed ??= {})[pt.id] = Date.now(); sv(hub); fit(); };
		window.setTimeout(fit, 0);
	}
	const ct = c.createDiv("mp-ho-cont");
	ct.createDiv({ cls: "mp-ho-cont-h", text: "⚡ Rencana jika… maka… (antisipasi)" });
	const ci = ct.createEl("textarea", { attr: { rows: "2", placeholder: "Ketuk saran di bawah atau tulis sendiri" } }); ci.value = H.cont[pt.id] ?? "";
	ci.oninput = () => { H.cont[pt.id] = ci.value; sv(hub); };
	const cc = ct.createDiv("mp-ho-chips");
	for (const x of CONT) { if ((H.cont[pt.id] ?? "").includes(x)) continue; const b = cc.createEl("button", { cls: "mp-ho-chip", text: x.replace(/^Jika /, "") }); b.onclick = () => { H.cont[pt.id] = [(H.cont[pt.id] ?? "").trim(), x].filter(Boolean).join("\n"); sv(hub); hub.renderPage(); }; }
	const tk = j.tasks.filter((t) => t.pid === pt.id && !t.done);
	if (tk.length) { const tl = c.createDiv("mp-ho-tasks"); tl.createSpan({ cls: "mp-strong", text: "✅ Tugas tertunda: " }); tl.createSpan({ text: tk.map((t) => `${t.due ? `[${new Date(t.due).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}] ` : ""}${t.text}`).join(" · ") }); }
	const f = c.createDiv("mp-ho-foot");
	const rd = f.createEl("button", { cls: "mp-ho-rd" + (H.read[pt.id] ? " is-on" : ""), text: H.read[pt.id] ? "✓ Sudah diserahkan" : "Tandai sudah diserahkan" });
	rd.onclick = () => { if (H.read[pt.id]) delete H.read[pt.id]; else { H.read[pt.id] = Date.now(); play("coin"); } sv(hub); hub.renderPage(); };
	const rb = f.createEl("button", { cls: "mp-ho-rd is-rb" + (H.rb[pt.id] ? " is-on" : ""), text: H.rb[pt.id] ? "✓ Read-back penerima" : "Penerima mengulang (read-back)" });
	rb.onclick = () => { if (H.rb[pt.id]) delete H.rb[pt.id]; else H.rb[pt.id] = Date.now(); sv(hub); hub.renderPage(); };
	const re = f.createEl("button", { cls: "mp-ho-small", text: "↺ susun ulang dari CPPT" });
	re.onclick = () => { delete j.sbar[pt.id]; sv(hub); hub.renderPage(); };
}
function cardText(hub: HubView, pt: CpptPatient): string {
	const H = ho(hub); const sev = sevOf(hub, pt.id);
	return [`${sev ? SEV[sev][0] + " " : ""}*${pt.name}*${pt.room ? ` (${pt.room}${pt.bed ? "/" + pt.bed : ""})` : ""}${pt.allergy ? ` ⚠ alergi ${pt.allergy}` : ""}`, textOf(hub, pt), H.cont[pt.id] ? `Antisipasi:\n${H.cont[pt.id]}` : ""].filter(Boolean).join("\n");
}
function allText(hub: HubView, act: CpptPatient[], igd: ReturnType<typeof activeIgd>): string {
	const H = ho(hub); const j = jaga(hub.plugin);
	return [`*SERAH TERIMA JAGA ${shiftNow().toUpperCase()}* — ${new Date().toLocaleString("id-ID", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}`, H.from || H.to ? `${H.from || "?"} → ${H.to || "?"}` : "", j.shift.trim() ? `_${j.shift.trim()}_` : "", "", ...act.map((pt) => cardText(hub, pt) + "\n"), ...(igd.length ? ["*Pasien IGD*", ...igd.map((v) => igdSbar(hub, v) + "\n")] : [])].filter((x, i) => x !== "" || i === 3).join("\n");
}

// ------------------------------------------------------------------ mode presentasi (bedside)
function present(hub: HubView, act: CpptPatient[]) {
	if (!act.length) return;
	const H = ho(hub);
	let i = Math.max(0, act.findIndex((x) => !H.read[x.id]));
	const ov = document.body.createDiv("mp-ho-pres");
	const close = () => { ov.remove(); document.removeEventListener("keydown", key, true); hub.renderPage(); };
	const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
	document.addEventListener("keydown", key, true);
	const go = (d: number) => { i = Math.min(act.length - 1, Math.max(0, i + d)); draw(); };
	let sx = 0; ov.ontouchstart = (e) => { sx = e.touches[0].clientX; }; ov.ontouchend = (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 70) go(dx < 0 ? 1 : -1); };
	const draw = () => {
		ov.empty();
		const pt = act[i]; const sev = sevOf(hub, pt.id); const col = sev ? SEV[sev][2] : "#64748b";
		ov.style.setProperty("--c", col);
		const top = ov.createDiv("mp-ho-pres-top");
		top.createDiv({ cls: "mp-ho-pres-n", text: `${i + 1} / ${act.length}` });
		const dots = top.createDiv("mp-ho-pres-dots"); act.forEach((x, k) => { const d = dots.createSpan({ cls: "mp-ho-pres-dot" + (k === i ? " is-on" : "") + (H.read[x.id] ? " is-read" : "") }); d.onclick = () => { i = k; draw(); }; });
		const x = top.createEl("button", { cls: "mp-ho-pres-x", attr: { "aria-label": "Tutup" } }); setIcon(x, "x"); x.onclick = close;
		const card = ov.createDiv("mp-ho-pres-card");
		card.createDiv({ cls: "mp-ho-pres-sev", text: sev ? `${SEV[sev][0]} ${SEV[sev][1].toUpperCase()}` : isKid(pt) ? "⚪ ANAK · BELUM DINILAI" : "⚪ BELUM ADA TTV" });
		card.createDiv({ cls: "mp-ho-pres-name", text: pt.name });
		card.createDiv({ cls: "mp-ho-pres-meta", text: [[pt.sex, pt.age].filter(Boolean).join(" "), pt.room && `${pt.room}${pt.bed ? " · bed " + pt.bed : ""}`, `hari ke-${losDays(pt)}`, pt.allergy && `⚠ alergi ${pt.allergy}`].filter(Boolean).join("  ·  ") });
		const S = sections(textOf(hub, pt));
		for (const [k, t, , c2] of SB) { if (!S[k].trim()) continue; const b = card.createDiv("mp-ho-pres-b"); b.style.setProperty("--bc", c2); b.createDiv({ cls: "mp-ho-pres-k", text: `${k} · ${t}` }); b.createDiv({ cls: "mp-ho-pres-t", text: S[k] }); }
		if (H.cont[pt.id]) { const b = card.createDiv("mp-ho-pres-b"); b.style.setProperty("--bc", "#e11d48"); b.createDiv({ cls: "mp-ho-pres-k", text: "⚡ Jika… maka…" }); b.createDiv({ cls: "mp-ho-pres-t", text: H.cont[pt.id] }); }
		const nav = ov.createDiv("mp-ho-pres-nav");
		const pv = nav.createEl("button", { cls: "is-arrow", text: "←", attr: { "aria-label": "Sebelumnya" } }); pv.disabled = i === 0; pv.onclick = () => go(-1);
		const ok = nav.createEl("button", { cls: "is-ok", text: H.read[pt.id] ? "✓ Sudah diserahkan" : "✓ Diserahkan & lanjut" });
		ok.onclick = () => { H.read[pt.id] = Date.now(); play("coin"); sv(hub); if (i < act.length - 1) go(1); else { draw(); new Notice("🎉 Semua pasien sudah diserahkan"); } };
		const nx = nav.createEl("button", { cls: "is-arrow", text: "→", attr: { "aria-label": "Berikutnya" } }); nx.disabled = i === act.length - 1; nx.onclick = () => go(1);
	};
	draw();
}
