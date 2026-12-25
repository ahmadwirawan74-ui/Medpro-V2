/**
 * MedPro 4.0 — Rekam pasien terpadu.
 * Satu profil per pasien yang menyatukan CPPT (SOAP & TTV), kunjungan IGD/Poli, resep, lab, foto klinis, tugas jaga,
 * dan surat — lengkap dengan garis waktu, daftar masalah, obat aktif, dan skor klinis yang terhitung otomatis dari
 * data yang sudah tercatat (NEWS2, qSOFA, SIRS, CURB-65, indeks syok, MAP, eGFR CKD-EPI 2021, CrCl Cockcroft-Gault, IMT).
 */
import { panelAlur } from "./alur/ui";
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { CpptNote, CpptPatient, cppt, cpptNewNote, cpptNewPatient, cpptOpenPatient } from "./med-cppt";
import { patientAge } from "./f-common";
import { ks, news2 } from "./klinik";
import { igdOpen } from "./igd";
import { rxFromVisit, rxs } from "./rx-pro";
import { LABP, flag, labsOf, labTrenFor } from "./f-labtren";
import { PT, setActiveFromCppt } from "./smart";
import { photosOf } from "./f-foto";
import { jaga } from "./med-jaga";
import { openSurat } from "./f-surat";
import { ckdEpi, crcl } from "./med-engine";
import { copy, store } from "./kit";
import { losDays } from "./cppt-plus";
import { renalPanel } from "./renal-dose";

interface PS { pid: string; q: string; tab: string; tf: string; filt: string }
const ps = (hub: HubView) => store<PS>(hub, "pasien", () => ({ pid: "", q: "", tab: "ring", tf: "semua", filt: "aktif" }));
const sv = (hub: HubView) => hub.plugin.requestSave();
const num = (x?: string) => { const n = parseFloat(String(x ?? "").replace(",", ".")); return isFinite(n) ? n : NaN; };
const fmt = (n: number, d = 1) => (isFinite(n) ? n.toLocaleString("id-ID", { maximumFractionDigits: d }) : "–");
const dt = (t: number) => new Date(t).toLocaleString("id-ID", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" });
const day = (t: number) => new Date(t).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export function openPasien(hub: HubView, pid = "") { const s = ps(hub); s.pid = pid; s.tab = "ring"; hub.navigate("mpasien"); }

// ------------------------------------------------------------------ data terkumpul
interface Ev { t: number; k: "cppt" | "igd" | "poli" | "rx" | "lab" | "foto" | "tugas"; title: string; sub: string; on?: () => void }
const EVK: Record<Ev["k"], [string, string, string]> = { cppt: ["📋", "CPPT", "#0ea5e9"], igd: ["🚑", "IGD", "#dc2626"], poli: ["🩺", "Poli", "#16a34a"], rx: ["💊", "Resep", "#7c3aed"], lab: ["🧪", "Lab", "#d97706"], foto: ["📷", "Foto", "#db2777"], tugas: ["✅", "Tugas", "#0d9488"] };
const notesOf = (hub: HubView, pid: string) => cppt(hub).notes.filter((n) => n.pid === pid).sort((a, b) => b.t - a.t);
function events(hub: HubView, pt: CpptPatient): Ev[] {
	const out: Ev[] = [];
	for (const n of notesOf(hub, pt.id)) out.push({ t: n.t, k: "cppt", title: n.dx.map((d) => d.name).join("; ") || n.a.split("\n")[0] || "Catatan SOAP", sub: [n.s && `S: ${n.s}`, vitLine(n)].filter(Boolean).join(" · ").slice(0, 180), on: () => cpptOpenPatient(hub, pt.id) });
	for (const v of ks(hub).visits.filter((x) => x.pid === pt.id)) out.push({ t: v.t, k: v.unit === "igd" ? "igd" : "poli", title: `${v.unit === "igd" ? "IGD" : "Poli"}: ${v.cc || "kunjungan"}`, sub: [v.dx.map((d) => d.name).join("; "), v.dispo ? `Disposisi: ${v.dispo.k}` : v.status].filter(Boolean).join(" · "), on: () => (v.unit === "igd" ? igdOpen(hub, { tab: "pasien" }) : hub.navigate("mpoli")) });
	for (const h of rxs(hub).hist.filter((x) => x.pid === pt.id)) out.push({ t: h.t, k: "rx", title: `Resep${h.dx ? ": " + h.dx : ""}`, sub: h.lines.map((l) => (l as { name?: string }).name ?? "").filter(Boolean).join(", ").slice(0, 160) || h.txt.split("\n").slice(0, 2).join(" ").slice(0, 160) });
	for (const e of labsOf(hub, pt.id)) { const ab = Object.entries(e.v).map(([k, v]) => { const p = LABP.find((x) => x.k === k); if (!p) return ""; const f = flag(p, v, pt.sex); return `${p.l} ${fmt(v, p.d ?? 1)}${f ? " " + f : ""}`; }).filter(Boolean); out.push({ t: e.t, k: "lab", title: `Lab (${ab.length} pemeriksaan)`, sub: ab.join(" · ").slice(0, 180), on: () => labTrenFor(hub, pt.id) }); }
	for (const f of photosOf(hub, pt.id)) out.push({ t: f.t, k: "foto", title: `Foto: ${f.label || f.kind}`, sub: f.kind });
	for (const t of jaga(hub.plugin).tasks.filter((x) => x.pid === pt.id)) out.push({ t: t.doneAt ?? t.t, k: "tugas", title: `${t.done ? "✓ " : ""}${t.text}`, sub: t.done ? "selesai" : "belum selesai" });
	return out.sort((a, b) => b.t - a.t);
}
function vitLine(n: CpptNote) { const v = n.vit ?? {}; return [v.td && `TD ${v.td}`, v.n && `N ${v.n}`, v.rr && `RR ${v.rr}`, v.t && `S ${v.t}`, v.spo2 && `SpO₂ ${v.spo2}`].filter(Boolean).join(" "); }
function gcsOf(s?: string): number { if (!s) return NaN; const m = /E\s*(\d)\s*V\s*(\d|T)\s*M\s*(\d)/i.exec(s); if (m) return +m[1] + (m[2] === "T" ? 1 : +m[2]) + +m[3]; return num(s); }
const lastLab = (hub: HubView, pid: string, k: string) => { const E = labsOf(hub, pid).filter((e) => e.v[k] !== undefined); const e = E[E.length - 1]; return e ? { v: e.v[k], t: e.t } : null; };

// ------------------------------------------------------------------ skor otomatis
export interface Score { k: string; name: string; val: string; cat: string; tone: "green" | "amber" | "red" | "slate"; miss: string[]; why: string[] }
export function autoScores(hub: HubView, pt: CpptPatient): Score[] {
	const ns = notesOf(hub, pt.id);
	const vn = ns.find((n) => Object.keys(n.vit ?? {}).length) ;
	const v = vn?.vit ?? {};
	const sbp = num(v.td?.split("/")[0]), dbp = num(v.td?.split("/")[1]), hr = num(v.n), rr = num(v.rr), tmp = num(v.t), spo2 = num(v.spo2), gcs = gcsOf(v.gcs);
	const a = patientAge(pt); const age = a ? a.y : NaN;
	const sex: "L" | "P" = pt.sex === "P" ? "P" : "L";
	const w = (() => { const n = ns.find((x) => x.vit?.bb); return n ? num(n.vit.bb) : NaN; })();
	const cr = lastLab(hub, pt.id, "cr"), ur = lastLab(hub, pt.id, "ur"), leu = lastLab(hub, pt.id, "leu"), lak = lastLab(hub, pt.id, "lak");
	const out: Score[] = [];
	const has = (...x: number[]) => x.every((y) => isFinite(y));
	// NEWS2
	if (has(rr) || has(hr) || has(sbp)) {
		const e = news2({ t: 0, td: v.td, n: hr, rr, s: tmp, spo2, gcs: isFinite(gcs) ? gcs : undefined });
		out.push({ k: "news2", name: "NEWS2", val: String(e.score), cat: e.score >= 7 ? "Risiko tinggi — respons darurat" : e.score >= 5 || e.any3 ? "Risiko sedang — nilai segera" : "Risiko rendah", tone: e.score >= 7 ? "red" : e.score >= 5 || e.any3 ? "amber" : "green", miss: [!has(spo2) && "SpO₂", !has(tmp) && "suhu", !has(gcs) && "kesadaran"].filter(Boolean) as string[], why: [`Dari TTV ${vn ? dt(vn.t) : ""}`] });
	}
	// qSOFA
	{ const m: string[] = []; let s = 0; const why: string[] = [];
		if (has(rr)) { if (rr >= 22) { s++; why.push(`RR ${rr} ≥ 22`); } } else m.push("RR");
		if (has(sbp)) { if (sbp <= 100) { s++; why.push(`TD sistolik ${sbp} ≤ 100`); } } else m.push("TD");
		if (has(gcs)) { if (gcs < 15) { s++; why.push(`GCS ${gcs} < 15`); } } else m.push("GCS");
		if (m.length < 3) out.push({ k: "qsofa", name: "qSOFA", val: `${s}/3`, cat: s >= 2 ? "Risiko luaran buruk pada infeksi — nilai SOFA, laktat" : "Tidak memenuhi (≥ 2)", tone: s >= 2 ? "red" : s === 1 ? "amber" : "green", miss: m, why }); }
	// SIRS
	{ const m: string[] = []; let s = 0; const why: string[] = [];
		if (has(tmp)) { if (tmp > 38 || tmp < 36) { s++; why.push(`Suhu ${tmp}`); } } else m.push("suhu");
		if (has(hr)) { if (hr > 90) { s++; why.push(`Nadi ${hr} > 90`); } } else m.push("nadi");
		if (has(rr)) { if (rr > 20) { s++; why.push(`RR ${rr} > 20`); } } else m.push("RR");
		if (leu) { if (leu.v > 12 || leu.v < 4) { s++; why.push(`Leukosit ${fmt(leu.v)}`); } } else m.push("leukosit");
		if (m.length < 4) out.push({ k: "sirs", name: "SIRS", val: `${s}/4`, cat: s >= 2 ? "Memenuhi kriteria SIRS" : "Tidak memenuhi", tone: s >= 2 ? "amber" : "green", miss: m, why }); }
	// CURB-65
	if (isFinite(age) && (has(rr) || has(sbp))) { const m: string[] = []; let s = 0; const why: string[] = [];
		if (has(gcs)) { if (gcs < 15) { s++; why.push("Konfusi (GCS < 15)"); } } else m.push("kesadaran");
		if (ur) { const bun = ur.v / 2.14; if (bun > 19) { s++; why.push(`BUN ${fmt(bun)} mg/dL (> 19; dari ureum ${fmt(ur.v, 0)})`); } } else m.push("ureum");
		if (has(rr)) { if (rr >= 30) { s++; why.push(`RR ${rr} ≥ 30`); } } else m.push("RR");
		if (has(sbp)) { if (sbp < 90 || (has(dbp) && dbp <= 60)) { s++; why.push(`TD ${v.td}`); } } else m.push("TD");
		if (age >= 65) { s++; why.push(`Usia ${age} ≥ 65`); }
		out.push({ k: "curb", name: "CURB-65 (pneumonia)", val: `${s}/5`, cat: s >= 3 ? "Berat — rawat inap, pertimbangkan ICU" : s === 2 ? "Sedang — rawat inap singkat / pengawasan ketat" : "Ringan — dapat rawat jalan", tone: s >= 3 ? "red" : s === 2 ? "amber" : "green", miss: m, why }); }
	// indeks syok & MAP
	if (has(hr, sbp)) { const si = hr / sbp; out.push({ k: "si", name: "Indeks syok", val: fmt(si, 2), cat: si >= 1 ? "Tinggi — curigai syok/perdarahan" : si >= 0.7 ? "Batas atas" : "Normal", tone: si >= 1 ? "red" : si >= 0.7 ? "amber" : "green", miss: [], why: [`Nadi ${hr} ÷ TD sistolik ${sbp}`] }); }
	if (has(sbp, dbp)) { const map = (sbp + 2 * dbp) / 3; out.push({ k: "map", name: "MAP", val: `${fmt(map, 0)} mmHg`, cat: map < 65 ? "Rendah (< 65) — perfusi organ terancam" : "Adekuat", tone: map < 65 ? "red" : "green", miss: [], why: [`(TD sistolik + 2 × diastolik) ÷ 3`] }); }
	if (lak) out.push({ k: "lak", name: "Laktat", val: `${fmt(lak.v)} mmol/L`, cat: lak.v >= 4 ? "Sangat tinggi — resusitasi agresif" : lak.v >= 2 ? "Meningkat — hipoperfusi?" : "Normal", tone: lak.v >= 4 ? "red" : lak.v >= 2 ? "amber" : "green", miss: [], why: [dt(lak.t)] });
	// fungsi ginjal
	if (cr && isFinite(age) && age >= 18) {
		const e = ckdEpi(cr.v, age, sex);
		out.push({ k: "egfr", name: "eGFR CKD-EPI 2021", val: `${fmt(e, 0)}`, cat: e < 15 ? "G5 — gagal ginjal" : e < 30 ? "G4 — berat" : e < 45 ? "G3b" : e < 60 ? "G3a" : e < 90 ? "G2" : "G1 — normal", tone: e < 30 ? "red" : e < 60 ? "amber" : "green", miss: [], why: [`Kreatinin ${fmt(cr.v, 2)} mg/dL (${dt(cr.t)})`] });
		if (isFinite(w)) { const c = crcl(age, w, cr.v, sex); out.push({ k: "crcl", name: "CrCl Cockcroft-Gault", val: `${fmt(c, 0)} mL/mnt`, cat: c < 30 ? "Sesuaikan dosis banyak obat" : c < 60 ? "Periksa penyesuaian dosis" : "Normal", tone: c < 30 ? "red" : c < 60 ? "amber" : "green", miss: [], why: [`BB ${fmt(w)} kg, usia ${age}`] }); }
	}
	if (isFinite(w)) { const h = (() => { const n = ns.find((x) => (x.vit as Record<string, string>)?.tb); return n ? num((n.vit as Record<string, string>).tb) : NaN; })(); if (isFinite(h) && h > 50) { const b = w / Math.pow(h / 100, 2); out.push({ k: "bmi", name: "IMT", val: fmt(b), cat: b < 18.5 ? "Berat badan kurang" : b < 23 ? "Normal (Asia)" : b < 25 ? "Berisiko" : b < 30 ? "Obesitas I" : "Obesitas II", tone: b < 18.5 || b >= 25 ? "amber" : "green", miss: [], why: [] }); } }
	return out;
}

// ================================================================== HALAMAN
export function renderPasien(hub: HubView, el: HTMLElement) {
	const s = ps(hub); const c = cppt(hub);
	el.addClass("mp-pr");
	const pt = c.patients.find((x) => x.id === s.pid);
	if (pt) return profile(hub, el, pt);
	listView(hub, el);
}

function initials(n: string) { return n.replace(/^(tn|ny|nn|an|by)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("") || "?"; }
const hue = (id: string) => [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 360, 7);

function listView(hub: HubView, el: HTMLElement) {
	const s = ps(hub); const c = cppt(hub); const K = ks(hub);
	const hero = el.createDiv("mp-pr-hero");
	const ht = hero.createDiv(); ht.createDiv({ cls: "mp-pr-kick", text: "REKAM PASIEN TERPADU" }); ht.createDiv({ cls: "mp-pr-h1", text: "Semua data pasien dalam satu profil" });
	ht.createDiv({ cls: "mp-pr-lead", text: "CPPT, IGD, Poli, resep, lab, foto & tugas jaga tersusun di garis waktu — lengkap dengan skor klinis otomatis." });
	const st = hero.createDiv("mp-pr-hstats");
	const act = c.patients.filter((x) => !x.done);
	const igd = new Set(K.visits.filter((v) => v.unit === "igd" && !v.dispo).map((v) => v.pid));
	const stat = (n: number, l: string) => { const d = st.createDiv("mp-pr-hs"); d.createDiv({ cls: "mp-pr-hs-n", text: String(n) }); d.createDiv({ cls: "mp-pr-hs-l", text: l }); };
	stat(c.patients.length, "pasien"); stat(act.length, "aktif"); stat(igd.size, "di IGD");
	const bar = el.createDiv("mp-pr-search");
	setIcon(bar.createSpan("mp-pr-search-ic"), "search");
	const qi = bar.createEl("input", { type: "text", attr: { placeholder: "Cari nama, No. RM, ruang, diagnosis…" } }); qi.value = s.q;
	const nb = bar.createEl("button", { cls: "mp-pr-new", text: "＋ Pasien" }); nb.onclick = () => cpptNewPatient(hub);
	const fl = el.createDiv("mp-pr-filt");
	for (const [k, l] of [["aktif", "Aktif"], ["igd", "Di IGD"], ["semua", "Semua"], ["selesai", "Selesai/pulang"]] as const) { const b = fl.createEl("button", { cls: "mp-pr-fc" + (s.filt === k ? " is-on" : ""), text: l }); b.onclick = () => { s.filt = k; sv(hub); hub.renderPage(); }; }
	const grid = el.createDiv("mp-pr-grid");
	const draw = () => {
		grid.empty();
		const q = qi.value.trim().toLowerCase();
		let xs = c.patients.filter((x) => s.filt === "semua" ? true : s.filt === "selesai" ? x.done : s.filt === "igd" ? igd.has(x.id) : !x.done);
		const lastT = (x: CpptPatient) => Math.max(x.created, ...notesOf(hub, x.id).slice(0, 1).map((n) => n.t), ...K.visits.filter((v) => v.pid === x.id).map((v) => v.t));
		if (q) xs = xs.filter((x) => [x.name, x.rm, x.room, ...notesOf(hub, x.id).slice(0, 1).flatMap((n) => n.dx.map((d) => d.name))].join(" ").toLowerCase().includes(q));
		xs.sort((a, b) => lastT(b) - lastT(a));
		if (!xs.length) { const e = grid.createDiv("mp-kl-empty"); e.createDiv({ cls: "mp-kl-empty-e", text: "🗂️" }); e.createDiv({ text: "Belum ada pasien yang cocok." }); return; }
		xs.forEach((x, i) => {
			const card = grid.createDiv("mp-pr-card"); card.style.animationDelay = `${Math.min(i, 12) * 25}ms`;
			const av = card.createDiv({ cls: "mp-pr-av", text: initials(x.name) }); av.style.setProperty("--h", String(hue(x.id)));
			const tx = card.createDiv("mp-pr-ct");
			tx.createDiv({ cls: "mp-pr-cn", text: x.name || "(tanpa nama)" });
			tx.createDiv({ cls: "mp-pr-cm", text: [[x.sex, x.age].filter(Boolean).join(" "), x.rm && `RM ${x.rm}`, x.room].filter(Boolean).join(" · ") });
			const ln = notesOf(hub, x.id)[0];
			tx.createDiv({ cls: "mp-pr-cd", text: ln?.dx.map((d) => d.name).join("; ") || ln?.a.split("\n")[0] || "—" });
			const tags = card.createDiv("mp-pr-tags");
			if (igd.has(x.id)) tags.createSpan({ cls: "mp-pr-tag is-red", text: "IGD" });
			if (!x.done && x.room) tags.createSpan({ cls: "mp-pr-tag is-blue", text: "Rawat" });
			if (x.done) tags.createSpan({ cls: "mp-pr-tag", text: "Pulang" });
			if (x.allergy) tags.createSpan({ cls: "mp-pr-tag is-amber", text: "⚠ alergi" });
			tags.createSpan({ cls: "mp-pr-when", text: new Date(lastT(x)).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) });
			card.onclick = () => { s.pid = x.id; s.tab = "ring"; sv(hub); hub.scrollTopNext = true; hub.renderPage(); };
		});
	};
	qi.oninput = () => { s.q = qi.value; draw(); };
	draw();
}

function profile(hub: HubView, el: HTMLElement, pt: CpptPatient) {
	const s = ps(hub); const K = ks(hub);
	const back = el.createEl("button", { cls: "mp-pr-back" }); setIcon(back.createSpan(), "arrow-left"); back.createSpan({ text: "Semua pasien" });
	back.onclick = () => { s.pid = ""; sv(hub); hub.renderPage(); };
	// ---- hero profil
	const hero = el.createDiv("mp-pr-phero"); hero.style.setProperty("--h", String(hue(pt.id)));
	hero.createDiv({ cls: "mp-pr-pav", text: initials(pt.name) });
	const ht = hero.createDiv("mp-pr-pt");
	ht.createDiv({ cls: "mp-pr-pname", text: pt.name || "(tanpa nama)" });
	const a = patientAge(pt);
	ht.createDiv({ cls: "mp-pr-pmeta", text: [pt.sex === "L" ? "Laki-laki" : pt.sex === "P" ? "Perempuan" : "", a ? (a.y >= 2 ? `${a.y} tahun` : `${a.m} bulan`) : pt.age, pt.rm && `RM ${pt.rm}`, pt.dpjp && `DPJP ${pt.dpjp}`].filter(Boolean).join(" · ") });
	const chips = ht.createDiv("mp-pr-pchips");
	const igdV = K.visits.find((v) => v.pid === pt.id && v.unit === "igd" && !v.dispo);
	if (igdV) chips.createSpan({ cls: "mp-pr-pchip is-red", text: `🚑 IGD: ${igdV.cc || "aktif"}` });
	if (!pt.done && pt.room) chips.createSpan({ cls: "mp-pr-pchip", text: `🛏️ ${pt.room}${pt.bed ? " / " + pt.bed : ""} · hari ke-${losDays(pt)}` });
	if (pt.done) chips.createSpan({ cls: "mp-pr-pchip", text: "Pulang / selesai" });
	if (pt.ctrl) chips.createSpan({ cls: "mp-pr-pchip", text: `📅 Kontrol ${pt.ctrl}` });
	if (pt.allergy) { const al = el.createDiv("mp-pr-allergy"); al.createSpan({ text: "⚠️ ALERGI" }); al.createSpan({ cls: "mp-pr-allergy-t", text: pt.allergy }); }
	// ---- aksi cepat
	const qa = el.createDiv("mp-pr-qa");
	const lastN = notesOf(hub, pt.id)[0];
	const dx = lastN?.dx ?? [];
	const w = (() => { const n = notesOf(hub, pt.id).find((x) => x.vit?.bb); return n?.vit.bb ?? ""; })();
	const qb = (e: string, l: string, on: () => void, c = "") => { const b = qa.createEl("button", { cls: "mp-pr-qb " + c }); b.createSpan({ cls: "mp-pr-qe", text: e }); b.createSpan({ text: l }); b.onclick = on; };
	const isAct = PT(hub).pid === pt.id && !!PT(hub).setAt;
	qb(isAct ? "✅" : "👤", isAct ? "Pasien aktif" : "Jadikan aktif", () => { setActiveFromCppt(hub, pt.id); hub.renderPage(); }, isAct ? "is-act" : "");
	qb("✍️", "SOAP baru", () => cpptNewNote(hub, pt.id, true), "is-pri");
	qb("💊", "Resep", () => rxFromVisit(hub, { pid: pt.id, name: pt.name, age: pt.age, sex: pt.sex === "P" ? "P" : "L", w, allergy: pt.allergy, dx }));
	qb("🧪", "Lab & tren", () => labTrenFor(hub, pt.id));
	qb("🚑", "Ke IGD", () => igdOpen(hub, { add: true, cc: "" }));
	qb("📨", "Rujukan", () => openSurat(hub, "rujukan", pt.id));
	qb("📄", "Resume", () => openSurat(hub, "resume", pt.id));
	qb("📋", "Salin ringkasan", () => void copy(summaryText(hub, pt), "Ringkasan pasien disalin"));
	panelAlur(hub, el, pt.id);
	// ---- tab
	const tabs = el.createDiv("mp-pr-tabs");
	const T: [string, string, string][] = [["ring", "🧾", "Ringkasan"], ["waktu", "🕘", "Garis waktu"], ["skor", "📊", "Skor otomatis"], ["obat", "💊", "Dosis ginjal"]];
	for (const [k, e, l] of T) { const b = tabs.createEl("button", { cls: "mp-pr-tab" + (s.tab === k ? " is-on" : "") }); b.createSpan({ text: e }); b.createSpan({ text: l }); b.onclick = () => { s.tab = k; sv(hub); hub.renderPage(); }; }
	const body = el.createDiv("mp-pr-body");
	if (s.tab === "waktu") timeline(hub, body, pt);
	else if (s.tab === "skor") scores(hub, body, pt);
	else if (s.tab === "obat") renalPanel(hub, body, pt);
	else ringkas(hub, body, pt);
}

function ringkas(hub: HubView, el: HTMLElement, pt: CpptPatient) {
	const ns = notesOf(hub, pt.id);
	const g = el.createDiv("mp-pr-cols");
	// TTV terakhir
	const v = ns.find((n) => Object.keys(n.vit ?? {}).length);
	const box = (t: string, ic: string) => { const b = g.createDiv("mp-pr-box"); const h = b.createDiv("mp-pr-boxh"); setIcon(h.createSpan(), ic); h.createSpan({ text: t }); return b; };
	const b1 = box("Tanda vital terakhir", "heart-pulse");
	if (v) {
		const vg = b1.createDiv("mp-pr-vit");
		const it = (l: string, x?: string, u = "") => { if (!x) return; const d = vg.createDiv("mp-pr-vi"); d.createDiv({ cls: "mp-pr-vl", text: l }); d.createDiv({ cls: "mp-pr-vv", text: x + (u ? " " + u : "") }); };
		it("TD", v.vit.td, "mmHg"); it("Nadi", v.vit.n, "x/mnt"); it("RR", v.vit.rr, "x/mnt"); it("Suhu", v.vit.t, "°C"); it("SpO₂", v.vit.spo2, "%"); it("GCS", v.vit.gcs); it("BB", v.vit.bb, "kg"); it("GDS", v.vit.gds, "mg/dL");
		b1.createDiv({ cls: "mp-pr-mut", text: dt(v.t) });
	} else b1.createDiv({ cls: "mp-pr-mut", text: "Belum ada TTV tercatat." });
	// daftar masalah
	const b2 = box("Daftar masalah", "list");
	const probs = new Map<string, number>();
	for (const n of ns) for (const d of n.dx) if (!probs.has(d.name)) probs.set(d.name, n.t);
	for (const vv of ks(hub).visits.filter((x) => x.pid === pt.id)) for (const d of vv.dx) if (!probs.has(d.name)) probs.set(d.name, vv.t);
	if (!probs.size) b2.createDiv({ cls: "mp-pr-mut", text: "Belum ada diagnosis." });
	for (const [p, t] of [...probs.entries()].slice(0, 10)) { const r = b2.createDiv("mp-pr-prob"); r.createSpan({ text: p }); r.createSpan({ cls: "mp-pr-mut", text: new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) }); }
	// skor ringkas
	const b3 = box("Skor otomatis", "gauge");
	const sc = autoScores(hub, pt).slice(0, 5);
	if (!sc.length) b3.createDiv({ cls: "mp-pr-mut", text: "Isi TTV/lab di CPPT agar skor terhitung." });
	for (const x of sc) { const r = b3.createDiv("mp-pr-sm is-" + x.tone); r.createSpan({ cls: "mp-pr-smn", text: x.name }); r.createSpan({ cls: "mp-pr-smv", text: x.val }); }
	// lab abnormal
	const b4 = box("Lab terakhir", "flask-conical");
	const E = labsOf(hub, pt.id); const L = E[E.length - 1];
	if (!L) b4.createDiv({ cls: "mp-pr-mut", text: "Belum ada hasil lab." });
	else { for (const [k, val] of Object.entries(L.v)) { const p = LABP.find((x) => x.k === k); if (!p) continue; const f = flag(p, val, pt.sex); const r = b4.createDiv("mp-pr-lab" + (f ? " is-ab" : "")); r.createSpan({ text: p.l }); r.createSpan({ cls: "mp-pr-labv", text: `${fmt(val, p.d ?? 1)} ${p.u}${f ? " " + (f === "H" ? "↑" : "↓") : ""}` }); } b4.createDiv({ cls: "mp-pr-mut", text: dt(L.t) }); }
	// obat terakhir
	const b5 = box("Resep terakhir", "pill");
	const H = rxs(hub).hist.filter((x) => x.pid === pt.id).sort((a, b) => b.t - a.t)[0];
	if (!H) b5.createDiv({ cls: "mp-pr-mut", text: "Belum ada resep tersimpan." });
	else { const pre = b5.createEl("pre", { cls: "mp-pr-pre", text: H.txt.slice(0, 700) }); void pre; b5.createDiv({ cls: "mp-pr-mut", text: dt(H.t) }); }
	// tugas
	const b6 = box("Tugas jaga", "list-checks");
	const tk = jaga(hub.plugin).tasks.filter((t) => t.pid === pt.id && !t.done);
	if (!tk.length) b6.createDiv({ cls: "mp-pr-mut", text: "Tidak ada tugas tertunda." });
	for (const t of tk) b6.createDiv({ cls: "mp-pr-prob", text: `• ${t.text}` });
}

function timeline(hub: HubView, el: HTMLElement, pt: CpptPatient) {
	const s = ps(hub);
	const ev = events(hub, pt);
	const fl = el.createDiv("mp-pr-filt");
	const cnt = (k: string) => ev.filter((e) => k === "semua" || e.k === k).length;
	for (const k of ["semua", "cppt", "igd", "poli", "rx", "lab", "foto", "tugas"]) {
		if (k !== "semua" && !cnt(k)) continue;
		const b = fl.createEl("button", { cls: "mp-pr-fc" + (s.tf === k ? " is-on" : ""), text: `${k === "semua" ? "Semua" : EVK[k as Ev["k"]][0] + " " + EVK[k as Ev["k"]][1]} (${cnt(k)})` });
		b.onclick = () => { s.tf = k; sv(hub); hub.renderPage(); };
	}
	const xs = ev.filter((e) => s.tf === "semua" || e.k === s.tf);
	if (!xs.length) { el.createDiv({ cls: "mp-pr-mut", text: "Belum ada kejadian tercatat." }); return; }
	const tl = el.createDiv("mp-pr-tl");
	let curDay = "";
	for (const e of xs) {
		const d = day(e.t); if (d !== curDay) { curDay = d; tl.createDiv({ cls: "mp-pr-tday", text: d }); }
		const [em, l, col] = EVK[e.k];
		const r = tl.createDiv("mp-pr-ti" + (e.on ? " is-link" : "")); r.style.setProperty("--c", col);
		r.createDiv({ cls: "mp-pr-tdot", text: em });
		const c = r.createDiv("mp-pr-tc");
		const h = c.createDiv("mp-pr-th"); h.createSpan({ cls: "mp-pr-tk", text: l }); h.createSpan({ cls: "mp-pr-tt", text: new Date(e.t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) });
		c.createDiv({ cls: "mp-pr-ttl", text: e.title });
		if (e.sub) c.createDiv({ cls: "mp-pr-tsub", text: e.sub });
		if (e.on) r.onclick = e.on;
	}
}

function scores(hub: HubView, el: HTMLElement, pt: CpptPatient) {
	const sc = autoScores(hub, pt);
	el.createDiv({ cls: "mp-pr-lead2", text: "Skor dihitung otomatis dari TTV terakhir di CPPT dan hasil lab terakhir. Lengkapi data yang kurang agar skor lebih akurat." });
	if (!sc.length) { el.createDiv({ cls: "mp-kl-empty", text: "Belum ada data TTV/lab. Tulis SOAP dengan tanda vital atau isi lab terlebih dahulu." }); return; }
	const g = el.createDiv("mp-pr-scg");
	for (const x of sc) {
		const c = g.createDiv("mp-pr-sc is-" + x.tone);
		const h = c.createDiv("mp-pr-sch"); h.createSpan({ cls: "mp-pr-scn", text: x.name }); h.createSpan({ cls: "mp-pr-auto", text: "otomatis" });
		c.createDiv({ cls: "mp-pr-scv", text: x.val });
		c.createDiv({ cls: "mp-pr-scc", text: x.cat });
		if (x.why.length) c.createDiv({ cls: "mp-pr-scw", text: x.why.join(" · ") });
		if (x.miss.length) c.createDiv({ cls: "mp-pr-scm", text: `Data belum ada: ${x.miss.join(", ")}` });
	}
	const more = el.createEl("button", { cls: "mp-pr-more", text: "Skor lain (Wells, HEART, CHA₂DS₂-VASc, GCS…) di Kalkulator klinis →" });
	more.onclick = () => hub.navigate("medtools");
}

function summaryText(hub: HubView, pt: CpptPatient): string {
	const ns = notesOf(hub, pt.id); const ln = ns[0];
	const a = patientAge(pt);
	const sc = autoScores(hub, pt).map((x) => `${x.name} ${x.val}`).join(", ");
	return [
		`*${pt.name}* (${[pt.sex, a ? `${a.y} th` : pt.age].filter(Boolean).join("/")}${pt.rm ? `, RM ${pt.rm}` : ""})`,
		pt.allergy ? `⚠ Alergi: ${pt.allergy}` : "Alergi: tidak ada",
		ln ? `Dx: ${ln.dx.map((d) => d.name).join("; ") || ln.a}` : "",
		ln ? `TTV ${dt(ln.t)}: ${vitLine(ln)}` : "",
		sc ? `Skor: ${sc}` : "",
		...((): string[] => { const E = labsOf(hub, pt.id); const L = E[E.length - 1]; if (!L) return []; return [`Lab ${dt(L.t)}: ` + Object.entries(L.v).map(([k, v]) => { const p = LABP.find((x) => x.k === k); return p ? `${p.l} ${fmt(v, p.d ?? 1)}` : ""; }).filter(Boolean).join(", ")]; })(),
	].filter(Boolean).join("\n");
}
