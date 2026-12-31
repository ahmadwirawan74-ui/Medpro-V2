/**
 * MedPro 1.2 — Pemantauan penyakit kronis gaya Prolanis: kartu pasien DM, hipertensi, PGK dengan grafik HbA1c, TD, eGFR,
 * status target, jadwal kontrol & cek lab berkala yang tersambung ke Tugas jaga.
 * Target: PERKENI 2021 (DM), PERHI 2021/ESH 2023 (HT), KDIGO 2024 (PGK), PERKI 2022 (dislipidemia).
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { addTask, patientById, patientSelect } from "./f-common";
import { alertBox, backBar, badge, btn, card, empty, fmtN, grid, isoDay, kv, lineChart, listItem, note, num, pageHead, result, save, seg, store, table, tabs, text, tgl, toggle, Tone, uid } from "./kit";
import { EFIKASI_BERAT, EFIKASI_GLUKOSA, SUMBER_DM26, saranDm, targetHba1c, type ProfilDm, type Saran } from "./dm26";
import { DRUGS } from "./med-data";
import { openDrug } from "./medis";
import { tanya } from "./ui/ds";

interface KV { id: string; date: string; sbp?: number; dbp?: number; gdp?: number; gd2pp?: number; hba1c?: number; cr?: number; bb?: number; ldl?: number; acr?: number; note?: string }
interface KP {
	id: string; pid: string; name: string; sex: "L" | "P"; dob: string; dm: boolean; ht: boolean; ckd: boolean; elderly: boolean; visits: KV[]; next: string; created: number;
	/** Ditambahkan v8 (ADA/EASD 2026) — semuanya opsional agar data lama tetap terbaca. */
	tb?: number; ascvd?: boolean; hf?: "" | "hfref" | "hfpef"; hati?: "" | "masld" | "mash" | "sirosis"; osa?: boolean; af?: boolean; frail?: boolean; asia?: boolean; obat?: string[];
}
interface KS { pts: KP[] }
const ks = (hub: HubView) => store<KS>(hub, "kronis", () => ({ pts: [] }));
const ui = { open: "", tab: "ringkas", chart: "hba1c" };
const ageOf = (p: KP) => { const d = new Date(p.dob); return isNaN(d.getTime()) ? 60 : (Date.now() - d.getTime()) / 864e5 / 365.25; };
/** Kelompok obat yang bisa dicentang pada tab Terapi DM; nilai = id obat wakil kelas. */
const OBAT_DM: [string, string][] = [["metformin", "Metformin"], ["gliklazid", "Sulfonilurea"], ["sitagliptin", "DPP-4i"], ["empagliflozin", "SGLT2i"], ["semaglutid", "GLP-1 RA / tirzepatid"], ["pioglitazon", "Pioglitazon"], ["finerenon", "Finerenon"], ["glargin", "Insulin basal"]];
/** Susun profil ADA/EASD dari kartu pasien kronis; hanya memakai data yang benar-benar terisi. */
function profilDm(p: KP): ProfilDm {
	const cr = lastOf(p, "cr"), bb = lastOf(p, "bb"), a1 = lastOf(p, "hba1c"), ac = lastOf(p, "acr"), usia = ageOf(p);
	const imt = bb?.bb && p.tb ? bb.bb / Math.pow(p.tb / 100, 2) : undefined;
	return {
		egfr: cr?.cr ? egfr(cr.cr, usia, p.sex) : undefined, uacr: ac?.acr, hba1c: a1?.hba1c, imt, asia: p.asia !== false,
		ascvd: p.ascvd, gagalJantung: p.hf ?? "", hati: p.hati ?? "", osa: p.osa, fibrilasi: p.af, frail: p.frail || p.elderly,
		awitanDini: usia < 40, usiaSubur: p.sex === "P" && usia >= 15 && usia <= 49, usia, obat: p.obat ?? [],
	};
}
export function egfr(scr: number, age: number, sex: "L" | "P") { const k = sex === "P" ? 0.7 : 0.9, a = sex === "P" ? -0.241 : -0.302; return 142 * Math.pow(Math.min(scr / k, 1), a) * Math.pow(Math.max(scr / k, 1), -1.2) * Math.pow(0.9938, age) * (sex === "P" ? 1.012 : 1); }
const gStage = (g: number) => g >= 90 ? "G1" : g >= 60 ? "G2" : g >= 45 ? "G3a" : g >= 30 ? "G3b" : g >= 15 ? "G4" : "G5";
const lastOf = <K extends keyof KV>(p: KP, k: K) => [...p.visits].reverse().find((v) => v[k] !== undefined && v[k] !== null && !(typeof v[k] === "number" && isNaN(v[k] as number)));

function status(p: KP): { k: string; label: string; ok: boolean | null; val: string; tone: Tone }[] {
	const out: { k: string; label: string; ok: boolean | null; val: string; tone: Tone }[] = [];
	const add = (k: string, label: string, ok: boolean | null, val: string) => out.push({ k, label, ok, val, tone: ok === null ? "slate" : ok ? "green" : "red" });
	if (p.dm) { const v = lastOf(p, "hba1c"); const tg = p.elderly ? 8 : 7; add("hba1c", `HbA1c < ${tg}%`, v ? v.hba1c! < tg : null, v ? fmtN(v.hba1c!, 1) + "%" : "–"); const g = lastOf(p, "gdp"); add("gdp", "GDP 80–130", g ? g.gdp! >= 80 && g.gdp! <= 130 : null, g ? fmtN(g.gdp!, 0) : "–"); }
	if (p.ht || p.dm || p.ckd) { const v = lastOf(p, "sbp"); const tg: [number, number] = p.elderly && !p.dm && !p.ckd ? [140, 90] : [130, 80]; add("td", `TD < ${tg[0]}/${tg[1]}`, v ? v.sbp! < tg[0] && (v.dbp ?? 0) < tg[1] : null, v ? `${v.sbp}/${v.dbp ?? "?"}` : "–"); }
	if (p.ckd || p.dm) { const v = lastOf(p, "cr"); if (v) { const g = egfr(v.cr!, ageOf(p), p.sex); add("egfr", "eGFR (stadium)", g >= 60, `${fmtN(g, 0)} · ${gStage(g)}`); } else add("egfr", "eGFR", null, "–"); const a = lastOf(p, "acr"); add("acr", "Albuminuria (ACR < 30)", a ? a.acr! < 30 : null, a ? fmtN(a.acr!, 0) + " mg/g" : "–"); }
	if (p.dm || p.ckd) { const v = lastOf(p, "ldl"); add("ldl", "LDL < 100 (risiko tinggi < 70)", v ? v.ldl! < 100 : null, v ? fmtN(v.ldl!, 0) : "–"); }
	return out;
}
function schedule(p: KP): [string, string, boolean][] {
	const due = (k: keyof KV, months: number): [string, boolean] => { const v = lastOf(p, k); if (!v) return ["belum pernah", true]; const d = new Date(v.date); d.setMonth(d.getMonth() + months); return [tgl(d), d.getTime() < Date.now()]; };
	const out: [string, string, boolean][] = [];
	if (p.dm) { const a1 = lastOf(p, "hba1c"); const m = a1 && a1.hba1c! < (p.elderly ? 8 : 7) ? 6 : 3; const [d, o] = due("hba1c", m); out.push([`HbA1c (tiap ${m} bulan)`, d, o]); }
	if (p.dm || p.ckd) { const c = lastOf(p, "cr"); const g = c ? egfr(c.cr!, ageOf(p), p.sex) : 90; const m = g < 30 ? 3 : g < 60 ? 6 : 12; const [d, o] = due("cr", m); out.push([`Kreatinin/eGFR (tiap ${m} bulan)`, d, o]); const [d2, o2] = due("acr", 12); out.push(["Albumin urin (ACR) tahunan", d2, o2]); const [d3, o3] = due("ldl", 12); out.push(["Profil lipid tahunan", d3, o3]); }
	if (p.dm) out.push(["Funduskopi / skrining retinopati", "tiap tahun", false], ["Pemeriksaan kaki (monofilamen, nadi)", "tiap kunjungan / tahun", false]);
	if (p.ht) out.push(["EKG & kreatinin, kalium (HT)", "tiap tahun", false]);
	return out;
}

const TONE: Record<Saran["tingkat"], Tone> = { fondasi: "green", pertimbangkan: "blue", "hati-hati": "amber", info: "slate" };
const LABEL: Record<Saran["tingkat"], string> = { fondasi: "Fondasi", pertimbangkan: "Pertimbangkan", "hati-hati": "Perhatian", info: "Catatan" };
/** Tab Terapi DM: menyusun saran ADA/EASD 2026 dari data kartu kronis. Saran, bukan perintah. */
function terapiDm(hub: HubView, el: HTMLElement, p: KP) {
	const pr = profilDm(p), tg = targetHba1c(pr), list = saranDm(pr);
	const kurang: string[] = [];
	if (pr.egfr === undefined) kurang.push("kreatinin (untuk eGFR)");
	if (pr.uacr === undefined) kurang.push("UACR urin");
	if (pr.imt === undefined) kurang.push(p.tb ? "berat badan" : "tinggi badan");
	if (pr.hba1c === undefined) kurang.push("HbA1c");
	const g = grid(el, 170);
	result(g, { label: "Target HbA1c", value: `< ${tg.nilai}%`, sub: pr.hba1c ? `Terakhir ${fmtN(pr.hba1c, 1)}%` : "Belum ada data", tone: pr.hba1c === undefined ? "slate" : pr.hba1c < tg.nilai ? "green" : "red", icon: "target" });
	result(g, { label: "eGFR", value: pr.egfr === undefined ? "–" : fmtN(pr.egfr, 0), sub: pr.egfr === undefined ? "Isi kreatinin" : pr.egfr < 60 ? "PGK menurut eGFR" : "≥ 60", tone: pr.egfr === undefined ? "slate" : pr.egfr < 60 ? "amber" : "green", icon: "droplet" });
	result(g, { label: "UACR", value: pr.uacr === undefined ? "–" : `${fmtN(pr.uacr, 0)} mg/g`, sub: pr.uacr === undefined ? "Belum diperiksa" : pr.uacr > 30 ? "Albuminuria" : "Normal", tone: pr.uacr === undefined ? "slate" : pr.uacr > 30 ? "amber" : "green", icon: "flask-conical" });
	result(g, { label: "IMT", value: pr.imt === undefined ? "–" : fmtN(pr.imt, 1), sub: pr.imt === undefined ? "Isi TB & BB" : pr.imt >= 30 ? "Obesitas" : pr.imt >= 25 ? "Berat berlebih" : "Normal", tone: pr.imt === undefined ? "slate" : pr.imt >= 25 ? "amber" : "green", icon: "scale" });
	if (kurang.length) note(el, `Data berikut belum lengkap sehingga sebagian saran tidak ditampilkan: ${kurang.join(", ")}. Lengkapi di tab Kunjungan atau Data pasien.`, "blue");
	for (const s of list) {
		const c = card(el, { title: s.judul, icon: s.tingkat === "hati-hati" ? "triangle-alert" : s.tingkat === "fondasi" ? "circle-check" : "lightbulb", right: (h) => badge(h, LABEL[s.tingkat], TONE[s.tingkat]) });
		c.createEl("p", { text: s.isi, cls: "mp-k-p" });
		if (s.obat?.length) {
			const r = c.createDiv("mp-k-row");
			for (const id of s.obat) { const d = DRUGS.find((x) => x.id === id); if (d) btn(r, d.name, "pill", () => openDrug(hub, id), "ghost"); }
		}
	}
	const t = card(el, { title: "Peringkat efikasi (Gambar 4 konsensus)", icon: "chart-no-axes-column" });
	table(t, ["Tingkat", "Penurunan glukosa"], EFIKASI_GLUKOSA.map(([a, b]) => [a, b]));
	table(t, ["Tingkat", "Penurunan berat badan"], EFIKASI_BERAT.map(([a, b]) => [a, b]));
	alertBox(el, "slate", "Cara memakai daftar ini", [
		"Saran disusun otomatis dari data yang Anda isi dan merupakan bahan pertimbangan, bukan perintah terapi.",
		"Periksa ketersediaan, izin edar, dan pembiayaan obat setempat; beberapa obat pada daftar ini belum tentu tersedia di semua fasilitas.",
		`Sumber: ${SUMBER_DM26}.`,
	]);
}

export function renderKronis(hub: HubView, el: HTMLElement) {
	const s = ks(hub);
	const p = s.pts.find((x) => x.id === ui.open);
	if (p) return detail(hub, el, s, p);
	const act = pageHead(el, { icon: "heart-handshake", title: "Penyakit kronis (Prolanis)", sub: "Kartu pasien DM, hipertensi, dan penyakit ginjal kronis: grafik HbA1c, TD, eGFR, status target, pengingat kontrol & lab berkala", color: "#be123c" });
	btn(act, "Pasien baru", "user-plus", () => { const x: KP = { id: uid(), pid: "", name: "", sex: "L", dob: "", dm: true, ht: true, ckd: false, elderly: false, visits: [], next: "", created: Date.now() }; s.pts.unshift(x); ui.open = x.id; ui.tab = "data"; save(hub); hub.renderPage(); }, "primary");
	if (!s.pts.length) { empty(el, "heart-handshake", "Belum ada pasien kronis", "Tambahkan pasien DM/hipertensi/PGK untuk memantau target dan jadwal kontrol."); return; }
	const today = isoDay();
	const overdue = s.pts.filter((x) => x.next && x.next < today);
	const g = grid(el, 150);
	result(g, { label: "Pasien", value: String(s.pts.length), icon: "users" });
	result(g, { label: "DM", value: String(s.pts.filter((x) => x.dm).length), icon: "droplet", tone: "violet" });
	result(g, { label: "Hipertensi", value: String(s.pts.filter((x) => x.ht).length), icon: "heart-pulse", tone: "red" });
	result(g, { label: "Terlambat kontrol", value: String(overdue.length), icon: "alarm-clock", tone: overdue.length ? "amber" : "green" });
	for (const x of s.pts) {
		const st = status(x); const bad = st.filter((y) => y.ok === false).length; const met = st.filter((y) => y.ok).length;
		const tags = [x.dm && "DM", x.ht && "HT", x.ckd && "PGK"].filter(Boolean).join(" · ");
		listItem(el, { icon: "heart-handshake", title: x.name || "(tanpa nama)", sub: `${tags}${x.next ? " · kontrol " + tgl(new Date(x.next)) + (x.next < today ? " (terlambat)" : "") : ""}`, right: st.length ? `${met}/${st.length} target` : "", tone: bad ? "red" : met === st.length && st.length ? "green" : undefined, on: () => { ui.open = x.id; ui.tab = "ringkas"; hub.renderPage(); } });
	}
}

function detail(hub: HubView, el: HTMLElement, s: KS, p: KP) {
	backBar(el, "Semua pasien kronis", () => { ui.open = ""; hub.renderPage(); });
	pageHead(el, { icon: "heart-handshake", title: p.name || "Pasien baru", sub: [p.dm && "Diabetes melitus", p.ht && "Hipertensi", p.ckd && "Penyakit ginjal kronis"].filter(Boolean).join(" · ") || "Lengkapi data pasien", color: "#be123c" });
	tabs(el, [{ id: "ringkas", label: "Ringkasan", icon: "layout-dashboard" }, { id: "kunjungan", label: "Kunjungan", icon: "plus", n: p.visits.length }, ...(p.dm ? [{ id: "terapi", label: "Terapi DM 2026", icon: "pill" }] : []), { id: "grafik", label: "Grafik", icon: "chart-line" }, { id: "data", label: "Data pasien", icon: "user" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "data") {
		const b = card(el, { title: "Identitas & diagnosis", icon: "user" });
		const r = b.createDiv("mp-k-row");
		patientSelect(r, hub, p.pid, (v) => { p.pid = v; const pt = patientById(hub, v); if (pt) { p.name ||= pt.name; if (pt.sex) p.sex = pt.sex; if (pt.dob) p.dob = pt.dob; } save(hub); hub.renderPage(); }, "Tautkan ke pasien CPPT", true, false);
		text(r, "Nama", p.name, (v) => { p.name = v; save(hub); });
		const r2 = b.createDiv("mp-k-row");
		seg(r2, [["L", "Laki-laki"], ["P", "Perempuan"]], p.sex, (v) => { p.sex = v; save(hub); }, "JK");
		text(r2, "Tanggal lahir", p.dob, (v) => { p.dob = v; save(hub); }, { type: "date", w: "160px" });
		toggle(b, "Diabetes melitus tipe 2", p.dm, (v) => { p.dm = v; save(hub); });
		toggle(b, "Hipertensi", p.ht, (v) => { p.ht = v; save(hub); });
		toggle(b, "Penyakit ginjal kronis", p.ckd, (v) => { p.ckd = v; save(hub); });
		toggle(b, "Lansia renta / harapan hidup terbatas", p.elderly, (v) => { p.elderly = v; save(hub); }, "Target lebih longgar (HbA1c < 8%, TD < 140/90)");
		if (p.dm) {
			const c2 = card(el, { title: "Kondisi penyerta (untuk saran terapi ADA/EASD 2026)", icon: "stethoscope" });
			num(c2, "Tinggi badan", p.tb ?? "", (v) => { p.tb = v; save(hub); }, { unit: "cm", w: "140px" });
			toggle(c2, "Penyakit kardiovaskular aterosklerotik (ASCVD)", !!p.ascvd, (v) => { p.ascvd = v; save(hub); }, "Riwayat PJK, stroke iskemik, atau penyakit arteri perifer");
			seg(c2, [["", "Tanpa gagal jantung"], ["hfref", "EF turun"], ["hfpef", "EF terjaga"]], p.hf ?? "", (v) => { p.hf = v as KP["hf"]; save(hub); }, "Gagal jantung");
			seg(c2, [["", "Hati normal"], ["masld", "MASLD"], ["mash", "MASH"], ["sirosis", "Sirosis dekompensata"]], p.hati ?? "", (v) => { p.hati = v as KP["hati"]; save(hub); }, "Hati");
			toggle(c2, "Apnea tidur obstruktif", !!p.osa, (v) => { p.osa = v; save(hub); });
			toggle(c2, "Risiko tinggi fibrilasi atrium", !!p.af, (v) => { p.af = v; save(hub); });
			toggle(c2, "Kerapuhan (frailty)", !!p.frail, (v) => { p.frail = v; save(hub); });
			const c3 = card(el, { title: "Obat yang sedang dipakai", icon: "pill" });
			for (const [id, label] of OBAT_DM) toggle(c3, label, (p.obat ?? []).includes(id), (v) => { const set = new Set(p.obat ?? []); if (v) set.add(id); else set.delete(id); p.obat = [...set]; save(hub); });
		}
		btn(el, "Hapus pasien dari daftar kronis", "trash-2", async () => { if (await tanya("Hapus pasien ini dari pemantauan kronis?")) { s.pts = s.pts.filter((x) => x.id !== p.id); ui.open = ""; save(hub); hub.renderPage(); } }, "ghost");
		return;
	}
	if (ui.tab === "kunjungan") {
		const v: KV = { id: uid(), date: isoDay() };
		const b = card(el, { title: "Catat kunjungan / hasil", icon: "plus" });
		text(b, "Tanggal", v.date, (x) => (v.date = x), { type: "date", w: "160px" });
		const r = b.createDiv("mp-k-row");
		num(r, "TD sistolik", "", (x) => (v.sbp = x), { unit: "mmHg", w: "120px" });
		num(r, "TD diastolik", "", (x) => (v.dbp = x), { unit: "mmHg", w: "120px" });
		num(r, "BB", "", (x) => (v.bb = x), { unit: "kg", w: "100px" });
		const r2 = b.createDiv("mp-k-row");
		num(r2, "GDP", "", (x) => (v.gdp = x), { unit: "mg/dL", w: "110px" });
		num(r2, "GD 2 jam PP", "", (x) => (v.gd2pp = x), { unit: "mg/dL", w: "120px" });
		num(r2, "HbA1c", "", (x) => (v.hba1c = x), { unit: "%", w: "100px" });
		const r3 = b.createDiv("mp-k-row");
		num(r3, "Kreatinin", "", (x) => (v.cr = x), { unit: "mg/dL", w: "120px" });
		num(r3, "LDL", "", (x) => (v.ldl = x), { unit: "mg/dL", w: "110px" });
		num(r3, "ACR urin", "", (x) => (v.acr = x), { unit: "mg/g", w: "110px" });
		text(b, "Catatan / obat", "", (x) => (v.note = x), { ph: "mis. metformin 2×500, amlodipin 1×10" });
		const nx = b.createDiv("mp-k-row");
		let next = "";
		text(nx, "Jadwal kontrol berikutnya", "", (x) => (next = x), { type: "date", w: "180px" });
		btn(b, "Simpan kunjungan", "save", () => {
			for (const k of Object.keys(v) as (keyof KV)[]) { const x = v[k]; if (typeof x === "number" && !isFinite(x)) delete v[k]; }
			p.visits.push(v); p.visits.sort((a, c) => a.date.localeCompare(c.date));
			if (next) { p.next = next; addTask(hub, `Kontrol Prolanis: ${p.name}`, { pid: p.pid || undefined, due: new Date(next + "T08:00").getTime() - 864e5, pri: "normal" }); }
			save(hub); new Notice("Kunjungan disimpan" + (next ? " — pengingat H-1 ditambahkan ke Tugas jaga" : "")); ui.tab = "ringkas"; hub.renderPage();
		}, "primary");
		if (p.visits.length) table(card(el, { title: "Riwayat", icon: "table" }), ["Tanggal", "TD", "GDP", "HbA1c", "Kreatinin (eGFR)", "LDL", "ACR", "BB", "Catatan", ""], p.visits.slice().reverse().map((x) => [tgl(new Date(x.date)), x.sbp ? `${x.sbp}/${x.dbp ?? ""}` : "", x.gdp ? String(x.gdp) : "", x.hba1c ? fmtN(x.hba1c, 1) : "", x.cr ? `${fmtN(x.cr, 2)} (${fmtN(egfr(x.cr, ageOf(p), p.sex), 0)})` : "", x.ldl ? String(x.ldl) : "", x.acr ? String(x.acr) : "", x.bb ? String(x.bb) : "", x.note ?? "", ""]));
		return;
	}
	if (ui.tab === "terapi") { terapiDm(hub, el, p); return; }
	if (ui.tab === "grafik") {
		const opts: [string, string][] = [];
		if (p.dm) opts.push(["hba1c", "HbA1c"], ["gdp", "GDP"]);
		opts.push(["td", "Tekanan darah"]);
		if (p.dm || p.ckd) opts.push(["egfr", "eGFR"], ["ldl", "LDL"]);
		opts.push(["bb", "Berat badan"]);
		if (!opts.some((o) => o[0] === ui.chart)) ui.chart = opts[0][0];
		const b = card(el, { title: "Grafik", icon: "chart-line", right: (h) => seg(h, opts, ui.chart, (v) => { ui.chart = v; hub.renderPage(); }) });
		const T = (d: string) => new Date(d).getTime();
		const xf = (x: number) => new Date(x).toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
		const pts = (k: keyof KV, f: (v: KV) => number = (v) => v[k] as number) => p.visits.filter((v) => v[k] !== undefined).map((v) => [T(v.date), f(v)] as [number, number]);
		if (ui.chart === "td") lineChart(b, [{ name: "Sistolik", color: "#ef4444", pts: pts("sbp") }, { name: "Diastolik", color: "#2563eb", pts: pts("dbp") }, { name: "Target", color: "#16a34a", dash: true, pts: p.visits.length ? [[T(p.visits[0].date), p.elderly ? 140 : 130], [T(p.visits[p.visits.length - 1].date), p.elderly ? 140 : 130]] : [] }], { xFmt: xf });
		else if (ui.chart === "egfr") lineChart(b, [{ name: "eGFR", color: "#b45309", pts: pts("cr", (v) => egfr(v.cr!, ageOf(p), p.sex)) }], { band: [60, 130], xFmt: xf, yFmt: (y) => fmtN(y, 0) });
		else { const k = ui.chart as keyof KV; const band: Record<string, [number, number]> = { hba1c: [4, p.elderly ? 8 : 7], gdp: [80, 130], ldl: [0, 100] }; lineChart(b, [{ name: opts.find((o) => o[0] === k)?.[1] ?? k, color: "#be123c", pts: pts(k) }], { band: band[k], xFmt: xf, yFmt: (y) => fmtN(y, k === "hba1c" ? 1 : 0) }); }
		return;
	}
	// ringkasan
	const st = status(p);
	if (!st.length) { note(el, "Pilih diagnosis di tab Data pasien.", "blue"); return; }
	const g = grid(el, 170);
	for (const x of st) result(g, { label: x.label, value: x.val, tone: x.tone, sub: x.ok === null ? "Belum ada data" : x.ok ? "✓ Tercapai" : "✗ Belum tercapai", icon: x.ok ? "circle-check" : x.ok === false ? "circle-x" : "circle-dashed" });
	const sch = schedule(p);
	const c = card(el, { title: "Jadwal kontrol & pemeriksaan berkala", icon: "calendar-clock", right: (h) => btn(h, "Jadikan pengingat", "alarm-clock-plus", () => { let n = 0; for (const [t, , od] of sch) if (od) { addTask(hub, `${t} — ${p.name}`, { pid: p.pid || undefined, pri: "normal" }); n++; } new Notice(n ? `⏰ ${n} pemeriksaan jatuh tempo ditambahkan ke Tugas jaga` : "Tidak ada pemeriksaan yang jatuh tempo"); }, "soft") });
	if (p.next) kv(c, [["Kontrol berikutnya", tgl(new Date(p.next)) + (p.next < isoDay() ? " — TERLAMBAT" : "")]]);
	table(c, ["Pemeriksaan", "Jatuh tempo", "Status"], sch.map(([t, d, od]) => [t, d, od ? "Jatuh tempo" : "–"]));
	const bad = st.filter((x) => x.ok === false);
	if (bad.length) alertBox(el, "amber", "Belum mencapai target — pertimbangkan", [
		...(bad.some((x) => x.k === "hba1c" || x.k === "gdp") ? [p.dm ? "Evaluasi kepatuhan, pola makan, dan perilaku 24 jam '5 S'; intensifikasi dengan SGLT2i dan/atau terapi berbasis GLP-1 sesuai komorbiditas (lihat tab Terapi DM 2026), lalu insulin basal bila tetap jauh dari target atau ada gejala katabolik." : "Evaluasi kepatuhan & diet."] : []),
		...(bad.some((x) => x.k === "td") ? ["Pastikan pengukuran benar & kepatuhan; tambah/ganti ke kombinasi (ACEi/ARB + CCB ± diuretik tiazid); batasi garam < 5 g/hari."] : []),
		...(bad.some((x) => x.k === "egfr" || x.k === "acr") ? ["Lindungi ginjal: ACEi/ARB dosis maksimal tertoleransi, SGLT2i sebagai fondasi, terapi berbasis GLP-1 dengan bukti manfaat, dan finerenon bila UACR > 30 mg/g dengan eGFR > 25; hindari NSAID; sesuaikan dosis obat (metformin: hindari bila eGFR < 30)."] : []),
		...(bad.some((x) => x.k === "ldl") ? ["Statin intensitas sedang–tinggi (atorvastatin 20–40 mg / rosuvastatin 10–20 mg)."] : []),
	]);
	badge(el, "Data tersimpan lokal di perangkat ini", "teal");
}
