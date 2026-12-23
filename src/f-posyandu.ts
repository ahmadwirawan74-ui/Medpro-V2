/**
 * MedPro 2.4 — Posyandu digital (ditulis ulang).
 * Penimbangan & pengukuran (BB, TB/PB, LiLA, lingkar kepala, edema), status N/T dari KBM, indeks antropometri
 * BB/U, TB/U, BB/TB (z-score WHO, kategori Permenkes 2/2020), LiLA, vitamin A, ASI eksklusif, imunisasi,
 * grafik KMS per balita, rekap SKDN & laporan bulanan (PDF + CSV).
 * Perbaikan 2.4: input desimal menerima koma ("9,6") — sebelumnya `type=number` menolak koma di HP berbahasa
 * Indonesia sehingga BB tidak tersimpan; tidak ada render ulang saat mengetik; balita bisa diedit; data lama dimigrasikan.
 */
import { normalizePath, Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { alertBox, btn, card, copy, empty, fmtN, note, pdfBuild, pdfSave, result, seg, select, store, table, tabs, text, toggle } from "./kit";
import { md } from "./f-ref";
import { agenda } from "./agenda";
import { bestChart, gInterp, gTab } from "./f-growth";
import { tanya } from "./ui/ds";

// ------------------------------------------------------------------ data
interface Rec { bb?: number; tb?: number; cara?: "B" | "T"; lila?: number; lk?: number; vitA?: boolean; asi?: boolean; edema?: boolean; note?: string }
interface Balita { id: string; nama: string; nik?: string; sex: "L" | "P"; dob: string; ortu: string; alamat?: string; bbl?: number; kms: boolean; imun?: Record<string, string>; rec: Record<string, Rec>; w?: Record<string, number> }
interface PosState { nama: string; desa: string; kader: string; bulan: string; list: Balita[]; sasaran: number; tab: string; sel: string; q: string }
const ym0 = () => new Date().toISOString().slice(0, 7);
function ps(hub: HubView): PosState {
	const s = store<PosState>(hub, "posyandu", () => ({ nama: "", desa: "", kader: "", bulan: ym0(), list: [], sasaran: 0, tab: "timbang", sel: "", q: "" }));
	s.tab ??= "timbang"; s.sel ??= ""; s.q ??= ""; s.kader ??= "";
	for (const b of s.list) { b.rec ??= {}; if (b.w) { for (const [k, v] of Object.entries(b.w)) (b.rec[k] ??= {}).bb ??= v; delete b.w; } b.imun ??= {}; }
	return s;
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/** Angka desimal dari input Indonesia: "9,6" → 9.6; kosong/tidak valid → undefined. */
export const dec = (s: string): number | undefined => { const v = parseFloat(String(s).trim().replace(/\s/g, "").replace(",", ".")); return isFinite(v) && v > 0 ? v : undefined; };
const prevMonth = (ym: string) => { const [y, m] = ym.split("-").map(Number); const d = new Date(y, m - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const atMonth = (ym: string) => (ym === ym0() ? new Date() : new Date(ym + "-15"));
export const ageM = (dob: string, at: Date) => { const d = new Date(dob); return isNaN(+d) ? NaN : (+at - +d) / (30.4375 * 864e5); };
const ageTxt = (m: number) => (m < 1 ? `${Math.max(0, Math.round(m * 30.4))} hr` : m < 24 ? `${Math.floor(m)} bln` : `${Math.floor(m / 12)} th ${Math.floor(m % 12)} bln`);
const MON = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const ymTxt = (ym: string) => { const [y, m] = ym.split("-").map(Number); return `${MON[m - 1]} ${y}`; };

// ------------------------------------------------------------------ antropometri
function lms(ind: "wfa" | "lhfa" | "wfh", sex: "L" | "P", x: number, age: number): [number, number, number] | null {
	const ch = bestChart("who", ind, age, ind === "wfh" ? x : 0); if (!ch) return null;
	return gInterp(gTab(ch, sex === "L" ? "m" : "f"), x) ?? null;
}
const zOf = (l: [number, number, number] | null, v: number) => { if (!l || !(v > 0)) return null; const [L, M, S] = l; return L === 0 ? Math.log(v / M) / S : (Math.pow(v / M, L) - 1) / (L * S); };
const atZ = (l: [number, number, number], z: number) => { const [L, M, S] = l; return L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L); };
/** Panjang/tinggi terkoreksi: < 24 bln diukur berdiri +0,7 cm; ≥ 24 bln diukur telentang −0,7 cm. */
const hAdj = (tb: number, cara: "B" | "T" | undefined, age: number) => (age < 24 && cara === "B" ? tb + 0.7 : age >= 24 && cara === "T" ? tb - 0.7 : tb);
export interface Gizi { bbu: number | null; tbu: number | null; bbtb: number | null; lila: "merah" | "kuning" | "hijau" | null; age: number }
export function gizi(b: Balita, ym: string): Gizi {
	const r = b.rec[ym] ?? {}; const age = ageM(b.dob, atMonth(ym));
	const h = r.tb ? hAdj(r.tb, r.cara, age) : 0;
	return {
		age,
		bbu: r.bb ? zOf(lms("wfa", b.sex, age, age), r.bb) : null,
		tbu: h ? zOf(lms("lhfa", b.sex, age, age), h) : null,
		bbtb: r.bb && h >= 45 && h <= 120 ? zOf(lms("wfh", b.sex, h, age), r.bb) : null,
		lila: r.lila && age >= 6 ? (r.lila < 11.5 ? "merah" : r.lila < 12.5 ? "kuning" : "hijau") : null,
	};
}
const catBBU = (z: number) => (z < -3 ? ["Sangat kurang", "red"] : z < -2 ? ["Kurang", "amber"] : z <= 1 ? ["Normal", "green"] : ["Risiko BB lebih", "amber"]) as [string, string];
const catTBU = (z: number) => (z < -3 ? ["Sangat pendek", "red"] : z < -2 ? ["Pendek", "amber"] : z <= 3 ? ["Normal", "green"] : ["Tinggi", "blue"]) as [string, string];
const catBBTB = (z: number) => (z < -3 ? ["Gizi buruk", "red"] : z < -2 ? ["Gizi kurang", "amber"] : z <= 1 ? ["Gizi baik", "green"] : z <= 2 ? ["Berisiko gizi lebih", "amber"] : z <= 3 ? ["Gizi lebih", "amber"] : ["Obesitas", "red"]) as [string, string];
/** Kenaikan Berat Minimal (gram) per usia bulan — KMS Kemenkes. */
const KBM = (m: number) => (m <= 1 ? 800 : m === 2 ? 900 : m === 3 ? 800 : m === 4 ? 600 : m === 5 ? 500 : m <= 7 ? 400 : m <= 10 ? 300 : 200);
export type NT = "N" | "T" | "B" | "O" | "-";
export function statusNT(b: Balita, ym: string): NT {
	const now = b.rec[ym]?.bb; if (!now) return "-";
	const prev = b.rec[prevMonth(ym)]?.bb;
	if (!Object.keys(b.rec).some((k) => k < ym && b.rec[k].bb)) return "B";
	if (!prev) return "O";
	const age = Math.round(ageM(b.dob, atMonth(ym)));
	return (now - prev) * 1000 >= KBM(age) ? "N" : "T";
}
function flags(b: Balita, ym: string): string[] {
	const g = gizi(b, ym); const r = b.rec[ym] ?? {}; const f: string[] = [];
	if (statusNT(b, ym) === "T" && statusNT(b, prevMonth(ym)) === "T") f.push("2T (tidak naik 2 bulan berturut-turut)");
	if (r.edema) f.push("Edema bilateral → gizi buruk");
	if (g.bbtb != null && g.bbtb < -3) f.push("BB/TB < −3 SD (gizi buruk)"); else if (g.lila === "merah") f.push("LiLA < 11,5 cm (gizi buruk)");
	if (g.bbu != null && g.bbu < -3) f.push("BB/U < −3 SD (BB sangat kurang)");
	if (g.tbu != null && g.tbu < -2) f.push(`TB/U ${fmtN(g.tbu, 1)} SD (${g.tbu < -3 ? "sangat pendek" : "pendek"}) → konfirmasi stunting`);
	if (g.bbtb != null && g.bbtb >= -3 && g.bbtb < -2) f.push("Gizi kurang (BB/TB −3 s/d < −2 SD)");
	if (g.bbtb != null && g.bbtb > 2) f.push("Gizi lebih/obesitas");
	return f;
}

// ------------------------------------------------------------------ imunisasi
const IMUN: [string, string, number][] = [["HB0", "Hepatitis B-0 (< 24 jam)", 0], ["BCG", "BCG", 1], ["OPV1", "Polio tetes 1", 1], ["DPT1", "DPT-HB-Hib 1", 2], ["OPV2", "Polio tetes 2", 2], ["PCV1", "PCV 1", 2], ["RV1", "Rotavirus 1", 2], ["DPT2", "DPT-HB-Hib 2", 3], ["OPV3", "Polio tetes 3", 3], ["PCV2", "PCV 2", 3], ["RV2", "Rotavirus 2", 3], ["DPT3", "DPT-HB-Hib 3", 4], ["OPV4", "Polio tetes 4", 4], ["IPV1", "Polio suntik (IPV) 1", 4], ["RV3", "Rotavirus 3", 4], ["MR1", "Campak-Rubela (MR) 1", 9], ["IPV2", "Polio suntik (IPV) 2", 9], ["PCV3", "PCV 3", 12], ["DPT4", "DPT-HB-Hib lanjutan", 18], ["MR2", "Campak-Rubela (MR) lanjutan", 18]];
const IDL = IMUN.filter((x) => x[2] <= 9).map((x) => x[0]);
const idlDone = (b: Balita) => IDL.every((k) => b.imun?.[k]);

// ------------------------------------------------------------------ UI
export function renderPosyandu(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = ps(hub);
	const head = el.createDiv("mp-ref-head");
	const hk = card(head, { title: "🏠 Posyandu digital", icon: "home", sub: "Penimbangan, status gizi (BB/U, TB/U, BB/TB, LiLA), KMS, imunisasi & laporan SKDN bulanan" });
	const ag = agenda(hub.plugin);
	if (UIP.idEdit === null) UIP.idEdit = !s.nama;
	if (!UIP.idEdit) {
		const v = hk.createDiv("mp-pos-id");
		const t = v.createDiv("mp-grow"); t.createDiv({ cls: "mp-pos-idn", text: `Posyandu ${s.nama}` });
		t.createDiv({ cls: "mp-small mp-muted", text: [s.desa, s.kader ? `Kader: ${s.kader}` : "", ag.posDay ? `Jadwal: tanggal ${ag.posDay} tiap bulan` : "Jadwal belum diatur", s.sasaran ? `Sasaran ${s.sasaran} balita` : ""].filter(Boolean).join(" · ") });
		btn(v, "Edit", "pencil", () => { UIP.idEdit = true; hub.renderPage(); }, "soft");
	} else {
		const D = { nama: s.nama, desa: s.desa, kader: s.kader, day: ag.posDay, sasaran: s.sasaran };
		const r = hk.createDiv("mp-k-row");
		text(r, "Nama posyandu", D.nama, (v) => (D.nama = v), { ph: "mis. Melati 3" }); text(r, "Desa/kelurahan", D.desa, (v) => (D.desa = v));
		const r3 = hk.createDiv("mp-k-row");
		text(r3, "Nama kader/petugas", D.kader, (v) => (D.kader = v));
		text(r3, "Tanggal posyandu tiap bulan", D.day ? String(D.day) : "", (v) => (D.day = Math.max(0, Math.min(31, Number(v) || 0))), { type: "number", w: "190px", ph: "mis. 12" });
		text(r3, "Sasaran balita (S)", D.sasaran ? String(D.sasaran) : "", (v) => (D.sasaran = Math.max(0, Number(v) || 0)), { type: "number", w: "160px" });
		const a = hk.createDiv("mp-k-row");
		const sv = () => { s.nama = D.nama.trim(); s.desa = D.desa.trim(); s.kader = D.kader.trim(); s.sasaran = D.sasaran; ag.posDay = D.day; hub.plugin.requestSave(); UIP.idEdit = !s.nama; new Notice(`💾 Identitas posyandu disimpan${D.day ? ` — jadwal tanggal ${D.day} masuk kalender` : ""}`); hub.renderPage(); };
		btn(a, "Simpan", "save", sv, "primary"); hub.pageSave = sv;
		if (s.nama) btn(a, "Batal", "x", () => { UIP.idEdit = false; hub.renderPage(); }, "ghost");
	}
	const r2 = hk.createDiv("mp-k-row");
	text(r2, "Bulan", s.bulan, (v) => { if (/^\d{4}-\d{2}$/.test(v)) { s.bulan = v; hub.plugin.requestSave(); hub.renderPage(); } }, { type: "month", w: "170px" });
	btn(r2, "‹", null, () => { s.bulan = prevMonth(s.bulan); hub.renderPage(); }, "ghost");
	btn(r2, "Bulan ini", null, () => { s.bulan = ym0(); hub.renderPage(); }, "ghost");
	tabs(el, [{ id: "timbang", label: "Penimbangan", icon: "scale" }, { id: "balita", label: `Balita (${s.list.length})`, icon: "baby" }, { id: "laporan", label: "Laporan SKDN", icon: "bar-chart-3" }, { id: "panduan", label: "Panduan", icon: "book-open" }], s.tab, (v) => { s.tab = v; s.sel = ""; hub.plugin.requestSave(); hub.renderPage(); });
	if (s.tab === "balita") return balitaTab(hub, el, s);
	if (s.tab === "laporan") return laporan(hub, el, s);
	if (s.tab === "panduan") { md(el, PANDUAN); return; }
	timbang(hub, el, s);
}

const UIP = { idEdit: null as boolean | null };
const active = (s: PosState, ym: string) => s.list.filter((b) => { const a = ageM(b.dob, atMonth(ym)); return a >= 0 && a <= 60; }).sort((a, b) => a.nama.localeCompare(b.nama));

function decIn(parent: HTMLElement, label: string, val: number | undefined, unit: string, on: (v: number | undefined) => void) {
	const f = parent.createDiv("mp-pos-f");
	f.createDiv({ cls: "mp-pos-fl", text: label });
	const w = f.createDiv("mp-pos-fw");
	const i = w.createEl("input", { type: "text", cls: "mp-pos-in", attr: { inputmode: "decimal", placeholder: "–", autocomplete: "off" } });
	i.value = val != null ? String(val).replace(".", ",") : "";
	w.createSpan({ cls: "mp-pos-u", text: unit });
	const commit = () => { const v = dec(i.value); if (i.value.trim() && v === undefined) { i.addClass("is-bad"); return; } i.removeClass("is-bad"); on(v); };
	i.addEventListener("change", commit); i.addEventListener("blur", commit);
	i.addEventListener("keydown", (e) => { if (e.key === "Enter") { commit(); (i.closest(".mp-pos-card")?.nextElementSibling?.querySelector("input.mp-pos-in") as HTMLInputElement | null)?.focus(); } });
	return i;
}
function chips(box: HTMLElement, b: Balita, ym: string) {
	box.empty();
	const st = statusNT(b, ym); const g = gizi(b, ym);
	const chip = (t: string, tone: string) => box.createSpan({ cls: `mp-pos-chip is-${tone}`, text: t });
	if (st !== "-") chip({ N: "N · naik", T: "T · tidak naik", B: "B · baru", O: "O · tdk timbang bln lalu" }[st], st === "N" ? "green" : st === "T" ? "red" : "blue");
	if (g.bbu != null) { const [t, c] = catBBU(g.bbu); chip(`BB/U ${fmtN(g.bbu, 1)} · ${t}`, c); }
	if (g.tbu != null) { const [t, c] = catTBU(g.tbu); chip(`TB/U ${fmtN(g.tbu, 1)} · ${t}`, c); }
	if (g.bbtb != null) { const [t, c] = catBBTB(g.bbtb); chip(`BB/TB ${fmtN(g.bbtb, 1)} · ${t}`, c); }
	if (g.lila) chip(`LiLA ${g.lila}`, g.lila === "merah" ? "red" : g.lila === "kuning" ? "amber" : "green");
	if (b.rec[ym]?.edema) chip("Edema", "red");
	const f = flags(b, ym); if (f.length) chip("⚠ rujuk", "red");
}
function timbang(hub: HubView, el: HTMLElement, s: PosState) {
	const ym = s.bulan; const list = active(s, ym);
	if (!list.length) { empty(el, "baby", "Belum ada balita 0–59 bulan", "Tambahkan balita di tab Balita."); btn(el, "Tambah balita", "plus", () => { s.tab = "balita"; s.sel = "baru"; hub.renderPage(); }, "primary"); return; }
	const done = list.filter((b) => b.rec[ym]?.bb).length;
	const k = card(el, { title: `Penimbangan ${ymTxt(ym)}`, icon: "scale", sub: `${done}/${list.length} balita ditimbang · ketik angka dengan koma atau titik · Enter = balita berikutnya` });
	text(k, "", s.q, (v) => { s.q = v; const q = v.toLowerCase(); el.querySelectorAll<HTMLElement>(".mp-pos-card").forEach((c) => (c.style.display = !q || (c.dataset.n ?? "").includes(q) ? "" : "none")); }, { ph: "Cari nama balita…" });
	const vitAMonth = /-(02|08)$/.test(ym);
	for (const b of list) {
		const rec = (b.rec[ym] ??= {}); const age = ageM(b.dob, atMonth(ym));
		const c = el.createDiv({ cls: "mp-pos-card", attr: { "data-n": b.nama.toLowerCase() } });
		const h = c.createDiv("mp-pos-h");
		h.createDiv({ cls: "mp-pos-nm", text: `${b.nama} ${b.sex === "L" ? "♂" : "♀"}` });
		h.createDiv({ cls: "mp-pos-age", text: `${ageTxt(age)}${b.rec[prevMonth(ym)]?.bb ? ` · bln lalu ${fmtN(b.rec[prevMonth(ym)].bb!, 1)} kg` : ""}` });
		const lk = h.createEl("button", { cls: "mp-pos-open", text: "KMS ›" }); lk.onclick = () => { s.tab = "balita"; s.sel = b.id; hub.renderPage(); };
		const g = c.createDiv("mp-pos-grid");
		const box = c.createDiv("mp-pos-chips");
		const ok = h.createSpan({ cls: "mp-pos-saved" + (b.rec[ym]?.bb ? " is-on" : ""), text: "✓ tersimpan" });
		const upd = () => { const empty_ = !rec.bb && !rec.tb && !rec.lila && !rec.lk && !rec.vitA && !rec.asi && !rec.edema; if (empty_) delete b.rec[ym]; else b.rec[ym] = rec; hub.plugin.requestSave(); chips(box, b, ym); ok.toggleClass("is-on", !empty_); ok.removeClass("is-flash"); void ok.offsetWidth; ok.addClass("is-flash"); };
		decIn(g, "BB", rec.bb, "kg", (v) => { rec.bb = v; upd(); });
		decIn(g, age < 24 ? "PB" : "TB", rec.tb, "cm", (v) => { rec.tb = v; rec.cara ??= age < 24 ? "T" : "B"; upd(); });
		if (age >= 6) decIn(g, "LiLA", rec.lila, "cm", (v) => { rec.lila = v; upd(); });
		if (age < 24) decIn(g, "LK", rec.lk, "cm", (v) => { rec.lk = v; upd(); });
		const t = c.createDiv("mp-pos-tg");
		if (rec.tb) { const cr = t.createEl("select", { cls: "dropdown mp-pos-cara" }); cr.createEl("option", { value: "T", text: "diukur telentang" }); cr.createEl("option", { value: "B", text: "diukur berdiri" }); cr.value = rec.cara ?? (age < 24 ? "T" : "B"); cr.onchange = () => { rec.cara = cr.value as "B" | "T"; upd(); }; }
		if (vitAMonth && age >= 6) toggle(t, `Vit. A ${age < 12 ? "biru" : "merah"}`, !!rec.vitA, (v) => { rec.vitA = v; upd(); });
		if (age < 6) toggle(t, "ASI saja", !!rec.asi, (v) => { rec.asi = v; upd(); });
		toggle(t, "Edema", !!rec.edema, (v) => { rec.edema = v; upd(); });
		chips(box, b, ym);
		if (!Object.keys(rec).length) delete b.rec[ym];
	}
	const sb = el.createDiv("mp-pos-savebar");
	const saveAll = async () => { const a = document.activeElement as HTMLElement | null; if (a && el.contains(a)) { a.dispatchEvent(new Event("change", { bubbles: true })); a.blur(); } await hub.plugin.saveNow(); const n = list.filter((x) => x.rec[ym]?.bb).length; new Notice(`💾 Penimbangan ${ymTxt(ym)} disimpan — ${n}/${list.length} balita ditimbang`); hub.renderPage(); };
	btn(sb, "Simpan penimbangan", "save", () => void saveAll(), "primary");
	sb.createSpan({ cls: "mp-small mp-muted", text: "Data juga tersimpan otomatis setiap kolom selesai diisi." });
	hub.pageSave ??= () => void saveAll();
	note(el, "Status N/T memakai Kenaikan Berat Minimal (KBM) KMS; BB/U, TB/U, BB/TB memakai z-score WHO (Permenkes 2/2020). Panjang badan diukur telentang < 24 bulan, tinggi berdiri ≥ 24 bulan (koreksi ±0,7 cm otomatis).", "slate");
}

// ---------------------------------------------------------------- balita
function balitaTab(hub: HubView, el: HTMLElement, s: PosState) {
	if (s.sel === "baru") return editBalita(hub, el, s, null);
	if (s.sel.startsWith("edit:")) { const e = s.list.find((x) => x.id === s.sel.slice(5)); if (e) return editBalita(hub, el, s, e); }
	const b = s.list.find((x) => x.id === s.sel);
	if (b) return detail(hub, el, s, b);
	btn(el, "Tambah balita", "plus", () => { s.sel = "baru"; hub.renderPage(); }, "primary");
	if (!s.list.length) { empty(el, "baby", "Belum ada balita", "Tambahkan balita sasaran posyandu."); return; }
	const k = card(el, { title: "Daftar balita", icon: "baby" });
	for (const x of [...s.list].sort((a, c) => a.nama.localeCompare(c.nama))) {
		const a = ageM(x.dob, new Date()); const last = Object.keys(x.rec).filter((m) => x.rec[m].bb).sort().pop();
		const row = k.createDiv("mp-pos-li");
		const t = row.createDiv("mp-grow"); t.createDiv({ cls: "mp-pos-nm", text: `${x.nama} ${x.sex === "L" ? "♂" : "♀"}` }); t.createDiv({ cls: "mp-k-muted", text: `${a > 60 ? "> 5 th (lulus)" : ageTxt(a)} · ${x.ortu || "-"}${last ? ` · terakhir ${ymTxt(last)} ${fmtN(x.rec[last].bb!, 1)} kg` : ""}${idlDone(x) ? " · IDL ✓" : ""}` });
		const f = last ? flags(x, last) : []; if (f.length) row.createSpan({ cls: "mp-pos-chip is-red", text: "⚠" });
		row.onclick = () => { s.sel = x.id; hub.renderPage(); };
	}
}
function editBalita(hub: HubView, el: HTMLElement, s: PosState, b: Balita | null) {
	const v: Balita = b ? b : { id: uid(), nama: "", sex: "L", dob: "", ortu: "", kms: true, rec: {}, imun: {} };
	const tmp = { ...v };
	const k = card(el, { title: b ? `Edit ${b.nama}` : "Balita baru", icon: "user-plus" });
	const r = k.createDiv("mp-k-row");
	text(r, "Nama balita", tmp.nama, (x) => (tmp.nama = x)); select(r, "Jenis kelamin", [["L", "Laki-laki"], ["P", "Perempuan"]], tmp.sex, (x) => (tmp.sex = x), { w: "150px" }); text(r, "Tanggal lahir", tmp.dob, (x) => (tmp.dob = x), { type: "date", w: "170px" });
	const r2 = k.createDiv("mp-k-row");
	text(r2, "Nama orang tua", tmp.ortu, (x) => (tmp.ortu = x)); text(r2, "NIK balita (opsional)", tmp.nik ?? "", (x) => (tmp.nik = x.replace(/\D/g, "")), { w: "200px" });
	const r3 = k.createDiv("mp-k-row");
	text(r3, "Alamat/RT", tmp.alamat ?? "", (x) => (tmp.alamat = x)); text(r3, "Berat lahir (kg)", tmp.bbl ? String(tmp.bbl).replace(".", ",") : "", (x) => (tmp.bbl = dec(x)), { w: "150px", ph: "mis. 3,1" });
	toggle(k, "Memiliki KMS / buku KIA", tmp.kms, (x) => (tmp.kms = x));
	const a = k.createDiv("mp-k-row");
	btn(a, "Simpan", "save", () => {
		if (!tmp.nama.trim()) { new Notice("Isi nama balita"); return; }
		if (!tmp.dob || isNaN(+new Date(tmp.dob)) || new Date(tmp.dob) > new Date()) { new Notice("Tanggal lahir belum benar"); return; }
		Object.assign(v, tmp); if (!b) s.list.push(v); s.sel = v.id; hub.plugin.requestSave(); new Notice(`✅ ${v.nama} disimpan`); hub.renderPage();
	}, "primary");
	btn(a, "Batal", "x", () => { s.sel = b ? b.id : ""; hub.renderPage(); }, "ghost");
	if (b) btn(a, "Hapus balita", "trash", async () => { if (await tanya(`Hapus ${b.nama} beserta semua data penimbangannya?`)) { s.list = s.list.filter((x) => x.id !== b.id); s.sel = ""; hub.plugin.requestSave(); hub.renderPage(); } }, "ghost");
}
function detail(hub: HubView, el: HTMLElement, s: PosState, b: Balita) {
	const top = el.createDiv("mp-k-row");
	btn(top, "‹ Daftar", null, () => { s.sel = ""; hub.renderPage(); }, "ghost");
	btn(top, "Edit data", "pencil", () => { s.sel = "edit:" + b.id; hub.renderPage(); }, "soft");
	const a = ageM(b.dob, new Date());
	const k = card(el, { title: `${b.nama} ${b.sex === "L" ? "♂" : "♀"}`, icon: "baby", sub: `${ageTxt(a)} · lahir ${new Date(b.dob).toLocaleDateString("id-ID", { dateStyle: "long" })}${b.bbl ? ` · BBL ${fmtN(b.bbl, 2)} kg` : ""} · ${b.ortu || "-"}` });
	const months = Object.keys(b.rec).filter((m) => b.rec[m].bb || b.rec[m].tb).sort();
	k.createDiv({ cls: "mp-kms" }).innerHTML = kmsSvg(b, "wfa");
	if (months.some((m) => b.rec[m].tb)) k.createDiv({ cls: "mp-kms" }).innerHTML = kmsSvg(b, "lhfa");
	const last = months[months.length - 1];
	if (last) { const f = flags(b, last); if (f.length) alertBox(k, "red", `Perlu rujukan ke puskesmas (${ymTxt(last)})`, f); }
	if (months.length) table(card(el, { title: "Riwayat pengukuran", icon: "table" }), ["Bulan", "BB", "TB/PB", "LiLA", "N/T", "BB/U", "TB/U", "BB/TB"], months.slice().reverse().map((m) => { const r = b.rec[m]; const g = gizi(b, m); return [ymTxt(m), r.bb ? fmtN(r.bb, 1) : "–", r.tb ? fmtN(r.tb, 1) : "–", r.lila ? fmtN(r.lila, 1) : "–", statusNT(b, m), g.bbu != null ? fmtN(g.bbu, 1) : "–", g.tbu != null ? fmtN(g.tbu, 1) : "–", g.bbtb != null ? fmtN(g.bbtb, 1) : "–"]; }));
	const im = card(el, { title: `Imunisasi ${idlDone(b) ? "· Imunisasi Dasar Lengkap ✓" : ""}`, icon: "syringe", sub: "Centang & isi tanggal pemberian (jadwal program imunisasi rutin nasional)" });
	for (const [key, name, mo] of IMUN) {
		const row = im.createDiv("mp-pos-imun");
		const due = a >= mo && !b.imun?.[key];
		row.createSpan({ cls: "mp-grow" + (due ? " mp-pos-due" : ""), text: `${name} · usia ${mo === 0 ? "0" : mo} bln${due ? " — belum" : ""}` });
		const d = row.createEl("input", { type: "date", cls: "mp-pos-date" }); d.value = b.imun?.[key] ?? "";
		d.onchange = () => { b.imun ??= {}; if (d.value) b.imun[key] = d.value; else delete b.imun[key]; hub.plugin.requestSave(); };
	}
	note(el, "Jadwal mengikuti program imunisasi rutin nasional terbaru (Kemenkes); JE di daerah endemis dan jadwal khusus BBLR/prematur mengikuti juknis setempat.", "slate");
}
function kmsSvg(b: Balita, ind: "wfa" | "lhfa"): string {
	const pts = Object.keys(b.rec).sort().map((m) => { const r = b.rec[m]; const age = ageM(b.dob, atMonth(m)); const v = ind === "wfa" ? r.bb : r.tb ? hAdj(r.tb, r.cara, age) : undefined; return v ? [age, v] as [number, number] : null; }).filter((x): x is [number, number] => !!x && x[0] >= 0 && x[0] <= 60);
	const xMax = Math.min(60, Math.max(24, Math.ceil(((pts[pts.length - 1]?.[0] ?? 0) + 6) / 6) * 6));
	const Z = ind === "wfa" ? [-3, -2, 0, 1] : [-3, -2, 0, 3];
	const lines: [number, number][][] = Z.map(() => []);
	for (let m = 0; m <= xMax; m += 0.5) { const l = lms(ind, b.sex, m, m); if (!l) continue; Z.forEach((z, i) => lines[i].push([m, atZ(l, z)])); }
	const ys = [...lines.flat().map((p) => p[1]), ...pts.map((p) => p[1])]; const yMin = Math.floor(Math.min(...ys) * 0.95), yMax = Math.ceil(Math.max(...ys) * 1.02);
	const W = 640, H = 360, L = 46, R = 14, T = 26, B = 34;
	const X = (m: number) => L + (m / xMax) * (W - L - R), Y = (v: number) => H - B - ((v - yMin) / (yMax - yMin)) * (H - T - B);
	const path = (p: [number, number][]) => p.map((q, i) => `${i ? "L" : "M"}${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join(" ");
	const band = (a: [number, number][], c: [number, number][], fill: string) => `<path d="${path(a)} ${c.slice().reverse().map((q) => `L${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join(" ")} Z" fill="${fill}"/>`;
	let g = "";
	if (ind === "wfa") g += band(lines[2], lines[3], "rgba(34,197,94,.22)") + band(lines[1], lines[2], "rgba(34,197,94,.32)") + band(lines[0], lines[1], "rgba(250,204,21,.35)");
	else g += band(lines[1], lines[3], "rgba(34,197,94,.25)") + band(lines[0], lines[1], "rgba(250,204,21,.35)");
	const col = ["#dc2626", "#d97706", "#16a34a", ind === "wfa" ? "#d97706" : "#2563eb"];
	Z.forEach((z, i) => { g += `<path d="${path(lines[i])}" fill="none" stroke="${col[i]}" stroke-width="${z === 0 ? 2 : 1.4}"${z === 0 ? "" : ' stroke-dasharray="5 4"'}/><text x="${W - R - 2}" y="${Y(lines[i][lines[i].length - 1][1]) - 3}" font-size="11" text-anchor="end" fill="${col[i]}">${z > 0 ? "+" : ""}${z} SD</text>`; });
	for (let m = 0; m <= xMax; m += 6) g += `<line x1="${X(m)}" x2="${X(m)}" y1="${T}" y2="${H - B}" stroke="currentColor" stroke-opacity=".12"/><text x="${X(m)}" y="${H - B + 16}" font-size="11" text-anchor="middle" fill="currentColor" fill-opacity=".7">${m}</text>`;
	const step = ind === "wfa" ? (yMax - yMin > 12 ? 2 : 1) : 5;
	for (let v = Math.ceil(yMin / step) * step; v <= yMax; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" stroke-opacity=".08"/><text x="${L - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="currentColor" fill-opacity=".7">${v}</text>`;
	if (pts.length > 1) g += `<path d="${path(pts)}" fill="none" stroke="#1d4ed8" stroke-width="2.4"/>`;
	for (const p of pts) g += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4.5" fill="#1d4ed8" stroke="#fff" stroke-width="1.5"/>`;
	return `<svg viewBox="0 0 ${W} ${H}" class="mp-kms-svg" role="img"><text x="${L}" y="16" font-size="13" font-weight="700" fill="currentColor">${ind === "wfa" ? "Berat badan menurut umur (kg)" : "Panjang/tinggi badan menurut umur (cm)"} · ${b.sex === "L" ? "laki-laki" : "perempuan"}</text>${g}<text x="${(L + W - R) / 2}" y="${H - 4}" font-size="11" text-anchor="middle" fill="currentColor" fill-opacity=".7">umur (bulan)</text></svg>`;
}

// ---------------------------------------------------------------- laporan
interface Rekap { S: number; K: number; D: number; N: number; T: number; O: number; B: number; T2: number; bgm: number; bbu: number[]; tbu: number[]; bbtb: number[]; vitAb: number; vitAm: number; vitAbS: number; vitAmS: number; asi: number; asiS: number; idl: number; rujuk: [string, string[]][] }
export function rekap(s: PosState, ym: string): Rekap {
	const L = active(s, ym); const R: Rekap = { S: s.sasaran || L.length, K: L.filter((b) => b.kms).length, D: 0, N: 0, T: 0, O: 0, B: 0, T2: 0, bgm: 0, bbu: [0, 0, 0, 0], tbu: [0, 0, 0, 0], bbtb: [0, 0, 0, 0, 0, 0], vitAb: 0, vitAm: 0, vitAbS: 0, vitAmS: 0, asi: 0, asiS: 0, idl: 0, rujuk: [] };
	for (const b of L) {
		const r = b.rec[ym]; const age = ageM(b.dob, atMonth(ym)); const st = statusNT(b, ym);
		if (age >= 6 && age < 12) { R.vitAbS++; if (r?.vitA) R.vitAb++; } else if (age >= 12) { R.vitAmS++; if (r?.vitA) R.vitAm++; }
		if (age >= 12 && age < 24 && idlDone(b)) R.idl++;
		if (!r?.bb) continue;
		R.D++; if (st === "N") R.N++; else if (st === "T") R.T++; else if (st === "O") R.O++; else if (st === "B") R.B++;
		if (st === "T" && statusNT(b, prevMonth(ym)) === "T") R.T2++;
		const g = gizi(b, ym);
		if (g.bbu != null) { R.bbu[g.bbu < -3 ? 0 : g.bbu < -2 ? 1 : g.bbu <= 1 ? 2 : 3]++; if (g.bbu < -3) R.bgm++; }
		if (g.tbu != null) R.tbu[g.tbu < -3 ? 0 : g.tbu < -2 ? 1 : g.tbu <= 3 ? 2 : 3]++;
		if (g.bbtb != null) R.bbtb[g.bbtb < -3 ? 0 : g.bbtb < -2 ? 1 : g.bbtb <= 1 ? 2 : g.bbtb <= 2 ? 3 : g.bbtb <= 3 ? 4 : 5]++;
		if (age < 6) { R.asiS++; if (r.asi) R.asi++; }
		const f = flags(b, ym); if (f.length) R.rujuk.push([`${b.nama} (${ageTxt(age)}, ${b.ortu || "-"})`, f]);
	}
	return R;
}
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
function laporan(hub: HubView, el: HTMLElement, s: PosState) {
	const ym = s.bulan; const R = rekap(s, ym);
	const k = card(el, { title: `Rekap SKDN ${ymTxt(ym)}`, icon: "bar-chart-3" });
	const r = k.createDiv("mp-k-row");
	text(r, "S: jumlah seluruh balita di wilayah (kosong = jumlah terdaftar)", s.sasaran ? String(s.sasaran) : "", (v) => { s.sasaran = Math.max(0, Math.round(dec(v) ?? 0)); hub.plugin.requestSave(); }, { w: "260px", ph: String(active(s, ym).length) });
	btn(r, "Hitung ulang", "refresh-cw", () => hub.renderPage(), "ghost");
	const g = k.createDiv("mp-skdn");
	for (const [l, v] of [["S", R.S], ["K", R.K], ["D", R.D], ["N", R.N]] as [string, number][]) { const b = g.createDiv("mp-skdn-b"); b.createDiv({ cls: "mp-skdn-v", text: String(v) }); b.createDiv({ cls: "mp-skdn-l", text: l }); }
	table(k, ["Indikator", "Nilai", "Makna"], [["K/S", pct(R.K, R.S), "Cakupan program (punya KMS/buku KIA)"], ["D/S", pct(R.D, R.S), "Partisipasi masyarakat menimbang"], ["N/D", pct(R.N, R.D), "Keberhasilan penimbangan"], ["N/S", pct(R.N, R.S), "Tingkat pencapaian program"], ["T · O · B", `${R.T} · ${R.O} · ${R.B}`, "Tidak naik · tidak ditimbang bulan lalu · baru"], ["2T", String(R.T2), "Tidak naik 2× berturut-turut"], ["BB/U < −3 SD", String(R.bgm), "BB sangat kurang"]]);
	const z = card(el, { title: "Status gizi (anak yang diukur)", icon: "activity" });
	table(z, ["Indeks", "Kategori & jumlah"], [["BB/U", `Sangat kurang ${R.bbu[0]} · Kurang ${R.bbu[1]} · Normal ${R.bbu[2]} · Risiko lebih ${R.bbu[3]}`], ["TB/U", `Sangat pendek ${R.tbu[0]} · Pendek ${R.tbu[1]} · Normal ${R.tbu[2]} · Tinggi ${R.tbu[3]} → stunting ${R.tbu[0] + R.tbu[1]}`], ["BB/TB", `Gizi buruk ${R.bbtb[0]} · Kurang ${R.bbtb[1]} · Baik ${R.bbtb[2]} · Berisiko lebih ${R.bbtb[3]} · Lebih ${R.bbtb[4]} · Obesitas ${R.bbtb[5]}`], ["ASI eksklusif 0–5 bln", `${R.asi}/${R.asiS} (${pct(R.asi, R.asiS)})`], ...(/-(02|08)$/.test(ym) ? [["Vitamin A", `Biru 6–11 bln ${R.vitAb}/${R.vitAbS} (${pct(R.vitAb, R.vitAbS)}) · Merah 12–59 bln ${R.vitAm}/${R.vitAmS} (${pct(R.vitAm, R.vitAmS)})`]] : []), ["IDL usia 12–23 bln", String(R.idl)]]);
	if (R.rujuk.length) alertBox(el, "red", `Balita perlu dirujuk ke puskesmas (${R.rujuk.length})`, R.rujuk.map(([n, f]) => `${n}: ${f.join("; ")}`));
	const a = el.createDiv("mp-k-row");
	btn(a, "Laporan PDF", "file-down", () => {
		const pdf = pdfBuild({ title: `LAPORAN POSYANDU ${s.nama.toUpperCase()} — ${ymTxt(ym).toUpperCase()}`, kop: { title: s.nama || "Posyandu", lines: [s.desa] }, blocks: [
			{ kv: [["Posyandu", s.nama || "-"], ["Desa/kelurahan", s.desa || "-"], ["Bulan", ymTxt(ym)]] },
			{ h: "Rekap SKDN" }, { table: { head: ["S", "K", "D", "N", "T", "O", "B", "2T", "BB/U<−3SD"], rows: [[R.S, R.K, R.D, R.N, R.T, R.O, R.B, R.T2, R.bgm].map(String)] } },
			{ table: { head: ["K/S", "D/S", "N/D", "N/S"], rows: [[pct(R.K, R.S), pct(R.D, R.S), pct(R.N, R.D), pct(R.N, R.S)]] } },
			{ h: "Status gizi" }, { table: { head: ["Indeks", "Hasil"], rows: [["BB/U", `Sangat kurang ${R.bbu[0]}, kurang ${R.bbu[1]}, normal ${R.bbu[2]}, risiko lebih ${R.bbu[3]}`], ["TB/U", `Sangat pendek ${R.tbu[0]}, pendek ${R.tbu[1]}, normal ${R.tbu[2]}, tinggi ${R.tbu[3]}`], ["BB/TB", `Buruk ${R.bbtb[0]}, kurang ${R.bbtb[1]}, baik ${R.bbtb[2]}, berisiko lebih ${R.bbtb[3]}, lebih ${R.bbtb[4]}, obesitas ${R.bbtb[5]}`], ["ASI eksklusif 0–5 bln", `${R.asi}/${R.asiS}`]] } },
			{ h: "Daftar penimbangan" }, { table: { head: ["Nama", "JK", "Umur", "BB", "TB", "N/T", "BB/U", "TB/U", "BB/TB"], rows: active(s, ym).filter((b) => b.rec[ym]?.bb || b.rec[ym]?.tb).map((b) => { const g = gizi(b, ym); const rr = b.rec[ym]; return [b.nama, b.sex, ageTxt(g.age), rr.bb ? fmtN(rr.bb, 1) : "-", rr.tb ? fmtN(rr.tb, 1) : "-", statusNT(b, ym), g.bbu != null ? fmtN(g.bbu, 1) : "-", g.tbu != null ? fmtN(g.tbu, 1) : "-", g.bbtb != null ? fmtN(g.bbtb, 1) : "-"]; }) } },
			...(R.rujuk.length ? [{ h: "Balita dirujuk" }, { table: { head: ["Balita", "Alasan"], rows: R.rujuk.map(([n, f]) => [n, f.join("; ")]) } }] : []),
			{ sign: { name: s.kader || "Kader posyandu", sub: "Pelapor" } },
		], footer: `Laporan Posyandu ${s.nama} ${ymTxt(ym)}` });
		void pdfSave(hub, pdf, "Posyandu", `Laporan Posyandu ${s.nama || ""} ${ym}`);
	}, "primary");
	btn(a, "Ekspor CSV", "table", async () => {
		const rows = [["Nama", "JK", "Tgl lahir", "Orang tua", "Umur (bln)", "BB", "TB/PB", "Cara ukur", "LiLA", "LK", "Edema", "Vit A", "ASI", "N/T", "BB/U", "TB/U", "BB/TB", "Rujuk"], ...active(s, ym).map((b) => { const rr = b.rec[ym] ?? {}; const g = gizi(b, ym); return [b.nama, b.sex, b.dob, b.ortu, fmtN(g.age, 1), rr.bb ?? "", rr.tb ?? "", rr.cara ?? "", rr.lila ?? "", rr.lk ?? "", rr.edema ? "ya" : "", rr.vitA ? "ya" : "", rr.asi ? "ya" : "", statusNT(b, ym), g.bbu != null ? fmtN(g.bbu, 2) : "", g.tbu != null ? fmtN(g.tbu, 2) : "", g.bbtb != null ? fmtN(g.bbtb, 2) : "", flags(b, ym).join(" | ")]; })];
		const csv = "﻿" + rows.map((r0) => r0.map((v) => { const x = String(v ?? ""); return /[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }).join(";")).join("\r\n");
		const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/Posyandu"); if (!v.getAbstractFileByPath(dir)) { try { await v.createFolder(dir); } catch { /* */ } }
		let p = normalizePath(`${dir}/Posyandu ${s.nama || ""} ${ym}.csv`); for (let i = 2; v.getAbstractFileByPath(p); i++) p = normalizePath(`${dir}/Posyandu ${s.nama || ""} ${ym} (${i}).csv`);
		await v.create(p, csv); new Notice("💾 " + p);
	}, "soft");
	btn(a, "Salin ringkasan", "copy", () => void copy(`Rekap Posyandu ${s.nama} ${s.desa ? "– " + s.desa : ""} ${ymTxt(ym)}\nS=${R.S} K=${R.K} D=${R.D} N=${R.N} T=${R.T} 2T=${R.T2} BB/U<−3SD=${R.bgm}\nK/S ${pct(R.K, R.S)} · D/S ${pct(R.D, R.S)} · N/D ${pct(R.N, R.D)} · N/S ${pct(R.N, R.S)}\nStunting ${R.tbu[0] + R.tbu[1]} · Wasting ${R.bbtb[0] + R.bbtb[1]} · Rujuk ${R.rujuk.length}`), "soft");
	text(el, "Nama kader pelapor (untuk PDF)", s.kader, (v) => { s.kader = v; hub.plugin.requestSave(); });
	void result; void seg;
}

const PANDUAN = `## Arti SKDN
| Simbol | Arti |
| S | Seluruh balita di wilayah posyandu |
| K | Balita yang memiliki KMS / buku KIA |
| D | Balita yang ditimbang bulan ini |
| N | Ditimbang 2 bulan berturut-turut dan BB naik ≥ KBM |
| T | Ditimbang 2 bulan berturut-turut, BB tidak naik / naik < KBM |
| O | Ditimbang bulan ini tetapi tidak ditimbang bulan lalu |
| B | Baru pertama kali ditimbang |
## Kenaikan Berat Minimal (KBM) KMS
| Usia | KBM | Usia | KBM |
| 1 bulan | 800 g | 6–7 bulan | 400 g |
| 2 bulan | 900 g | 8–10 bulan | 300 g |
| 3 bulan | 800 g | 11 bulan – 5 tahun | 200 g |
| 4 bulan | 600 g | | |
| 5 bulan | 500 g | | |
## Kategori status gizi (Permenkes 2/2020)
| Indeks | Kategori |
| BB/U | < −3 SD sangat kurang · −3 s/d < −2 kurang · −2 s/d +1 normal · > +1 risiko BB lebih |
| PB/U atau TB/U | < −3 SD sangat pendek · −3 s/d < −2 pendek (stunting) · −2 s/d +3 normal · > +3 tinggi |
| BB/PB atau BB/TB | < −3 SD gizi buruk · −3 s/d < −2 gizi kurang · −2 s/d +1 gizi baik · > +1 s/d +2 berisiko gizi lebih · > +2 s/d +3 gizi lebih · > +3 obesitas |
| LiLA 6–59 bln | < 11,5 cm (merah) gizi buruk · 11,5–< 12,5 cm (kuning) gizi kurang |
! Rujuk ke puskesmas :: 2T, BB/U < −3 SD, BB/TB < −3 SD, LiLA < 11,5 cm, edema bilateral, TB/U < −2 SD (konfirmasi stunting), atau anak sakit
## Pengukuran
- Panjang badan (PB) telentang untuk < 24 bulan; tinggi badan (TB) berdiri untuk ≥ 24 bulan — bila tidak sesuai, MedPro mengoreksi ±0,7 cm otomatis
- Vitamin A: Februari & Agustus — kapsul biru (100.000 IU) 6–11 bulan, kapsul merah (200.000 IU) 12–59 bulan
## Kegiatan 5 meja
1. Pendaftaran
2. Penimbangan & pengukuran (BB, PB/TB, LiLA, lingkar kepala)
3. Pencatatan di KMS/buku KIA
4. Penyuluhan & konseling sesuai hasil penimbangan
5. Pelayanan kesehatan (imunisasi, vitamin A, KB, rujukan) oleh tenaga kesehatan`;
