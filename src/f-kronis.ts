/**
 * MedPro 1.2 — Pemantauan penyakit kronis gaya Prolanis: kartu pasien DM, hipertensi, PGK dengan grafik HbA1c, TD, eGFR,
 * status target, jadwal kontrol & cek lab berkala yang tersambung ke Tugas jaga.
 * Target: PERKENI 2021 (DM), PERHI 2021/ESH 2023 (HT), KDIGO 2024 (PGK), PERKI 2022 (dislipidemia).
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { addTask, patientById, patientSelect } from "./f-common";
import { alertBox, backBar, badge, btn, card, empty, fmtN, grid, isoDay, kv, lineChart, listItem, note, num, pageHead, result, save, seg, store, table, tabs, text, tgl, toggle, Tone, uid } from "./kit";

interface KV { id: string; date: string; sbp?: number; dbp?: number; gdp?: number; gd2pp?: number; hba1c?: number; cr?: number; bb?: number; ldl?: number; acr?: number; note?: string }
interface KP { id: string; pid: string; name: string; sex: "L" | "P"; dob: string; dm: boolean; ht: boolean; ckd: boolean; elderly: boolean; visits: KV[]; next: string; created: number }
interface KS { pts: KP[] }
const ks = (hub: HubView) => store<KS>(hub, "kronis", () => ({ pts: [] }));
const ui = { open: "", tab: "ringkas", chart: "hba1c" };
const ageOf = (p: KP) => { const d = new Date(p.dob); return isNaN(d.getTime()) ? 60 : (Date.now() - d.getTime()) / 864e5 / 365.25; };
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
	tabs(el, [{ id: "ringkas", label: "Ringkasan", icon: "layout-dashboard" }, { id: "kunjungan", label: "Kunjungan", icon: "plus", n: p.visits.length }, { id: "grafik", label: "Grafik", icon: "chart-line" }, { id: "data", label: "Data pasien", icon: "user" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "data") {
		const b = card(el, { title: "Identitas & diagnosis", icon: "user" });
		const r = b.createDiv("mp-k-row");
		patientSelect(r, hub, p.pid, (v) => { p.pid = v; const pt = patientById(hub, v); if (pt) { p.name ||= pt.name; if (pt.sex) p.sex = pt.sex; if (pt.dob) p.dob = pt.dob; } save(hub); hub.renderPage(); }, "Tautkan ke pasien CPPT");
		text(r, "Nama", p.name, (v) => { p.name = v; save(hub); });
		const r2 = b.createDiv("mp-k-row");
		seg(r2, [["L", "Laki-laki"], ["P", "Perempuan"]], p.sex, (v) => { p.sex = v; save(hub); }, "JK");
		text(r2, "Tanggal lahir", p.dob, (v) => { p.dob = v; save(hub); }, { type: "date", w: "160px" });
		toggle(b, "Diabetes melitus tipe 2", p.dm, (v) => { p.dm = v; save(hub); });
		toggle(b, "Hipertensi", p.ht, (v) => { p.ht = v; save(hub); });
		toggle(b, "Penyakit ginjal kronis", p.ckd, (v) => { p.ckd = v; save(hub); });
		toggle(b, "Lansia renta / harapan hidup terbatas", p.elderly, (v) => { p.elderly = v; save(hub); }, "Target lebih longgar (HbA1c < 8%, TD < 140/90)");
		btn(el, "Hapus pasien dari daftar kronis", "trash-2", () => { if (window.confirm("Hapus pasien ini dari pemantauan kronis?")) { s.pts = s.pts.filter((x) => x.id !== p.id); ui.open = ""; save(hub); hub.renderPage(); } }, "ghost");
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
		...(bad.some((x) => x.k === "hba1c" || x.k === "gdp") ? ["Evaluasi kepatuhan & diet; intensifikasi: tambah obat oral (SGLT2i/DPP-4i/sulfonilurea) atau insulin basal bila HbA1c > 9% dengan gejala."] : []),
		...(bad.some((x) => x.k === "td") ? ["Pastikan pengukuran benar & kepatuhan; tambah/ganti ke kombinasi (ACEi/ARB + CCB ± diuretik tiazid); batasi garam < 5 g/hari."] : []),
		...(bad.some((x) => x.k === "egfr" || x.k === "acr") ? ["Lindungi ginjal: ACEi/ARB dosis maksimal tertoleransi, SGLT2i bila eGFR ≥ 20, hindari NSAID; sesuaikan dosis obat (metformin: hindari bila eGFR < 30)."] : []),
		...(bad.some((x) => x.k === "ldl") ? ["Statin intensitas sedang–tinggi (atorvastatin 20–40 mg / rosuvastatin 10–20 mg)."] : []),
	]);
	badge(el, "Data tersimpan lokal di perangkat ini", "teal");
}
