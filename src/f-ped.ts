/**
 * MedPro 1.2 — Pediatri: grafik pertumbuhan WHO (BB/U, PB-TB/U, BB/PB-TB, IMT/U) & CDC 2000 dengan z-score dan status gizi
 * (Permenkes RI No. 2/2020 tentang Standar Antropometri Anak), jadwal imunisasi IDAI 2027, milestone perkembangan (CDC 2022), skrining KPSP.
 */
import { Notice } from "obsidian";
import type { HubView } from "./hub-view";
import { coverChart, GChart, GCHARTS, gchart, GInd, gInterp, gTab, growthSvg, GMode, GW, GH } from "./f-growth";
import { renderGizi } from "./f-gizi";
import { GROWTH, LMS } from "./f-ped-data";
import { imunBody } from "./f-imun27";
import { alertBox, backBar, badge, btn, bullets, card, checklist, docInfo, empty, fmtN, grid, iconBtn, isoDay, listItem, note, num, pageHead, PdfBlock, pdfBuild, pdfSave, result, save, seg, select, store, svgToPng, table, tabs, text, tgl, toggle, Tone, uid } from "./kit";

// ------------------------------------------------------------------ LMS
function interp(tab: LMS[], x: number): [number, number, number] | null {
	if (!tab.length || x < tab[0][0] - 1e-9 || x > tab[tab.length - 1][0] + 1e-9) return null;
	let lo = 0, hi = tab.length - 1;
	while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (tab[mid][0] <= x) lo = mid; else hi = mid; }
	const a = tab[lo], b = tab[hi];
	const t = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]);
	return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
}
const sdv = (L: number, M: number, S: number, z: number) => (L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L));
/** z-score LMS; restricted = koreksi WHO di luar ±3 SD (indikator berbasis berat). */
export function zLMS(x: number, lms: [number, number, number], restricted = false): number {
	const [L, M, S] = lms;
	let z = L === 0 ? Math.log(x / M) / S : (Math.pow(x / M, L) - 1) / (L * S);
	if (restricted && Math.abs(z) > 3) {
		if (z > 3) { const s3 = sdv(L, M, S, 3), s2 = sdv(L, M, S, 2); z = 3 + (x - s3) / (s3 - s2); }
		else { const s3 = sdv(L, M, S, -3), s2 = sdv(L, M, S, -2); z = -3 + (x - s3) / (s2 - s3); }
	}
	return z;
}
const pctOf = (z: number) => { // CDF normal
	const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2);
	const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
	return (z > 0 ? 1 - p : p) * 100;
};

type Ind = "wfa" | "hfa" | "wfh" | "bfa";
interface ZRes { ind: Ind; label: string; z: number; pct: number; cat: string; tone: Tone; src: string }
/** Hitung semua indikator untuk anak. ageM = bulan (desimal), h = cm, w = kg. */
export function growthAll(sex: "m" | "f", ageM: number, w: number, h: number, std: "who" | "cdc"): ZRes[] {
	const out: ZRes[] = [];
	const G = (k: string) => GROWTH[k]?.[sex] ?? [];
	const push = (ind: Ind, label: string, tab: LMS[], x: number, val: number, restricted: boolean, cat: (z: number) => [string, Tone], src: string) => {
		const l = interp(tab, x); if (!l || !(val > 0)) return;
		const z = zLMS(val, l, restricted); const [c, t] = cat(z);
		out.push({ ind, label, z, pct: pctOf(z), cat: c, tone: t, src });
	};
	if (std === "who") {
		if (ageM <= 60) push("wfa", "BB/U", G("wfa"), ageM, w, true, catWfa, "WHO 2006");
		else if (ageM <= 120) push("wfa", "BB/U", G("wfa7"), ageM, w, true, catWfa, "WHO 2007");
		if (ageM <= 60) push("hfa", ageM < 24 ? "PB/U" : "TB/U", G("lhfa"), ageM, h, false, catHfa, "WHO 2006");
		else if (ageM <= 228) push("hfa", "TB/U", G("hfa7"), ageM, h, false, catHfa, "WHO 2007");
		if (ageM <= 60 && h > 0) {
			if (ageM < 24 && h >= 45 && h <= 110) push("wfh", "BB/PB", G("wfl"), h, w, true, catWfh, "WHO 2006");
			else if (h >= 65 && h <= 120) push("wfh", "BB/TB", G("wfh"), h, w, true, catWfh, "WHO 2006");
		}
		if (h > 0) { const b = w / Math.pow(h / 100, 2); if (ageM <= 60) push("bfa", "IMT/U", G("bfa"), ageM, b, true, catWfh, "WHO 2006"); else if (ageM <= 228) push("bfa", "IMT/U", G("bfa7"), ageM, b, true, catBmi7, "WHO 2007"); }
	} else {
		if (ageM >= 24 && ageM <= 240) {
			push("wfa", "BB/U", G("cdc_wfa"), ageM, w, false, catPctW, "CDC 2000");
			push("hfa", "TB/U", G("cdc_hfa"), ageM, h, false, catPctH, "CDC 2000");
			if (h > 0) push("bfa", "IMT/U", G("cdc_bfa"), ageM, w / Math.pow(h / 100, 2), false, catPctB, "CDC 2000");
		}
	}
	return out;
}
const catWfa = (z: number): [string, Tone] => z < -3 ? ["BB sangat kurang", "red"] : z < -2 ? ["BB kurang", "amber"] : z <= 1 ? ["BB normal", "green"] : ["Risiko BB lebih (nilai dengan BB/TB)", "amber"];
const catHfa = (z: number): [string, Tone] => z < -3 ? ["Sangat pendek (severely stunted)", "red"] : z < -2 ? ["Pendek (stunted)", "amber"] : z <= 3 ? ["Normal", "green"] : ["Tinggi", "blue"];
const catWfh = (z: number): [string, Tone] => z < -3 ? ["Gizi buruk", "red"] : z < -2 ? ["Gizi kurang", "amber"] : z <= 1 ? ["Gizi baik (normal)", "green"] : z <= 2 ? ["Berisiko gizi lebih", "amber"] : z <= 3 ? ["Gizi lebih", "amber"] : ["Obesitas", "red"];
const catBmi7 = (z: number): [string, Tone] => z < -3 ? ["Gizi buruk (severely thinness)", "red"] : z < -2 ? ["Gizi kurang (thinness)", "amber"] : z <= 1 ? ["Gizi baik (normal)", "green"] : z <= 2 ? ["Gizi lebih (overweight)", "amber"] : ["Obesitas", "red"];
const catPctB = (z: number): [string, Tone] => { const p = pctOf(z); return p < 5 ? ["Underweight (< P5)", "amber"] : p < 85 ? ["Normal (P5–P85)", "green"] : p < 95 ? ["Overweight (P85–P95)", "amber"] : ["Obesitas (≥ P95)", "red"]; };
const catPctH = (z: number): [string, Tone] => { const p = pctOf(z); return p < 3 ? ["Perawakan pendek (< P3)", "red"] : p < 5 ? ["Pendek (< P5)", "amber"] : p <= 97 ? ["Normal", "green"] : ["Tinggi (> P97)", "blue"]; };
const catPctW = (z: number): [string, Tone] => { const p = pctOf(z); return p < 5 ? ["BB rendah (< P5)", "amber"] : p <= 95 ? ["Normal", "green"] : ["BB tinggi (> P95)", "amber"]; };

// ------------------------------------------------------------------ state
interface Visit { id: string; date: string; w: number; h: number; lying: boolean; hc?: number; note?: string }
interface Child { id: string; name: string; sex: "m" | "f"; dob: string; visits: Visit[]; vax: Record<string, string>; ms: Record<string, boolean> }
interface PedS { children: Child[]; std: "who" | "cdc"; gmode?: GMode }
const ui = { tab: "tumbuh", child: "", ind: "wfa" as Ind | "hc", sheet: "", q: { sex: "m" as "m" | "f", ageM: 24, w: 12, h: 86, hc: NaN, lying: false, dob: "", date: isoDay() }, kpspAge: 12, kpspYes: 10, msAge: 12 };
const ps = (hub: HubView) => store<PedS>(hub, "ped", () => ({ children: [], std: "who" }));
export const ageMonths = (dob: string, at: string) => { const a = new Date(dob), b = new Date(at); if (isNaN(a.getTime()) || isNaN(b.getTime())) return NaN; return (b.getTime() - a.getTime()) / 864e5 / 30.4375; };
const ageTxt = (m: number) => !isFinite(m) ? "–" : m < 1 ? `${Math.round(m * 30.4)} hari` : m < 24 ? `${fmtN(m, 1)} bulan` : `${Math.floor(m / 12)} th ${Math.floor(m % 12)} bln`;

export function renderPed(hub: HubView, el: HTMLElement) {
	const s = ps(hub);
	pageHead(el, { icon: "baby", title: "Pediatri", sub: "Grafik pertumbuhan WHO & CDC dengan z-score dan status gizi, jadwal imunisasi IDAI, milestone perkembangan, dan skrining KPSP", color: "#16a34a" });
	tabs(el, [{ id: "tumbuh", label: "Pertumbuhan", icon: "ruler" }, { id: "anak", label: "Data anak", icon: "users", n: s.children.length }, { id: "imun", label: "Imunisasi IDAI", icon: "syringe" }, { id: "kembang", label: "Perkembangan & KPSP", icon: "puzzle" }, { id: "gizi", label: "Gizi buruk", icon: "soup" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (ui.tab === "tumbuh") quick(hub, el, s);
	else if (ui.tab === "anak") children(hub, el, s);
	else if (ui.tab === "imun") vaccines(hub, el, s);
	else if (ui.tab === "gizi") renderGizi(hub, el);
	else develop(hub, el, s);
}

// ------------------------------------------------------------------ hitung cepat
function quick(hub: HubView, el: HTMLElement, s: PedS) {
	const q = ui.q;
	const b = card(el, { title: "Hitung status gizi", icon: "calculator", sub: "Isi tanggal lahir ATAU usia" });
	const r1 = b.createDiv("mp-k-row");
	seg(r1, [["m", "Laki-laki"], ["f", "Perempuan"]], q.sex, (v) => { q.sex = v; upd(); }, "Jenis kelamin");
	seg(r1, [["who", "WHO (Permenkes 2/2020)"], ["cdc", "CDC 2000 (2–20 th)"]], s.std, (v) => { s.std = v; save(hub); upd(); }, "Standar");
	const r2 = b.createDiv("mp-k-row");
	text(r2, "Tanggal lahir", q.dob, (v) => { q.dob = v; const m = ageMonths(v, q.date); if (isFinite(m)) { q.ageM = m; ageIn.value = fmtN(m, 1); } upd(); }, { type: "date", w: "150px" });
	text(r2, "Tanggal ukur", q.date, (v) => { q.date = v; const m = ageMonths(q.dob, v); if (isFinite(m)) { q.ageM = m; ageIn.value = fmtN(m, 1); } upd(); }, { type: "date", w: "150px" });
	const ageIn = num(r2, "Usia", fmtN(q.ageM, 1), (v) => { q.ageM = v; upd(); }, { unit: "bulan", w: "130px" });
	const r3 = b.createDiv("mp-k-row");
	num(r3, "Berat badan", q.w, (v) => { q.w = v; upd(); }, { unit: "kg", w: "120px" });
	num(r3, "Panjang / tinggi", q.h, (v) => { q.h = v; upd(); }, { unit: "cm", w: "130px" });
	num(r3, "Lingkar kepala", isFinite(q.hc) ? q.hc : "", (v) => { q.hc = v; upd(); }, { unit: "cm", w: "130px", ph: "opsional" });
	toggle(b, "Diukur berbaring (panjang badan)", q.lying, (v) => { q.lying = v; upd(); }, "WHO: < 24 bulan diukur berbaring; koreksi ±0,7 cm bila cara ukur berbeda");
	const out = el.createDiv();
	const upd = () => {
		out.empty();
		const h = adjH(q.h, q.ageM, q.lying);
		const res = growthAll(q.sex, q.ageM, q.w, h, s.std);
		if (!res.length) { note(out, s.std === "cdc" ? "Grafik CDC 2000 berlaku usia 2–20 tahun." : "Isi usia (0–19 tahun), berat, dan tinggi badan.", "amber"); return; }
		if (h !== q.h) note(out, `Tinggi dikoreksi menjadi ${fmtN(h)} cm (${q.lying ? "berbaring pada usia ≥ 24 bulan: −0,7 cm" : "berdiri pada usia < 24 bulan: +0,7 cm"}).`, "blue");
		const g = grid(out, 200);
		const hz = hcZ(q.sex, q.ageM, q.hc, s.std);
		if (hz) result(g, { label: `LK/U · ${s.std === "who" ? "WHO 2006" : "CDC 2000"}`, value: (hz.z >= 0 ? "+" : "") + fmtN(hz.z, 2) + " SD", sub: `${hz.cat} · persentil ${fmtN(pctOf(hz.z), 1)}`, tone: hz.tone, icon: "circle-dashed" });
		for (const r of res) result(g, { label: `${r.label} · ${r.src}`, value: (r.z >= 0 ? "+" : "") + fmtN(r.z, 2) + " SD", sub: `${r.cat} · persentil ${fmtN(r.pct, 1)}`, tone: r.tone, icon: r.ind === "wfa" ? "scale" : r.ind === "hfa" ? "ruler" : r.ind === "wfh" ? "scale-3d" : "gauge" });
		const sum = summary(res, q.ageM);
		if (sum.length) alertBox(out, res.some((r) => r.tone === "red") ? "red" : res.some((r) => r.tone === "amber") ? "amber" : "green", "Kesimpulan & tindak lanjut", sum);
		const wfhZ = res.find((r) => r.ind === "wfh" || r.ind === "bfa");
		if (s.std === "who" && wfhZ && wfhZ.z < -3) btn(out, "Buka tata laksana gizi buruk (10 langkah WHO)", "soup", () => { ui.tab = "gizi"; hub.renderPage(); }, "danger");
		const one: VisitPt[] = [{ m: q.ageM, w: q.w, h, hc: q.hc, date: q.date }];
		officialChart(hub, out, s, q.sex, one, q.ageM, "", () => upd());
		const sv = out.createDiv("mp-k-row");
		btn(sv, "Simpan ke data anak", "user-plus", () => {
			const name = window.prompt("Nama/inisial anak?"); if (!name) return;
			const c: Child = { id: uid(), name, sex: q.sex, dob: q.dob || isoDay(new Date(Date.now() - q.ageM * 30.4375 * 864e5)), visits: [{ id: uid(), date: q.date, w: q.w, h: q.h, lying: q.lying }], vax: {}, ms: {} };
			s.children.unshift(c); save(hub); new Notice("Disimpan"); ui.tab = "anak"; ui.child = c.id; hub.renderPage();
		}, "soft");
	};
	upd();
}
const adjH = (h: number, ageM: number, lying: boolean) => (ageM < 24 && !lying ? h + 0.7 : ageM >= 24 && lying ? h - 0.7 : h);
function summary(res: ZRes[], ageM: number): string[] {
	const out: string[] = [];
	const f = (i: Ind) => res.find((r) => r.ind === i);
	const wfh = f("wfh") ?? f("bfa"), hfa = f("hfa"), wfa = f("wfa");
	if (wfh && wfh.z < -3) out.push("Gizi buruk: nilai tanda bahaya & komplikasi (edema, hipoglikemia, hipotermia, dehidrasi, infeksi). Ikuti tata laksana gizi buruk 10 langkah; rawat inap bila ada komplikasi/nafsu makan buruk (uji nafsu makan).");
	else if (wfh && wfh.z < -2) out.push("Gizi kurang: konseling makan, PMT pemulihan, cari penyakit penyerta (TB, diare kronis), kontrol tiap 2 minggu.");
	if (hfa && hfa.z < -2) out.push("Stunting: cek riwayat asupan, infeksi berulang, TB; evaluasi kecepatan pertumbuhan & tinggi potensi genetik; rujuk bila < −3 SD atau ada dismorfik/kelainan endokrin.");
	if (wfh && wfh.z > 2) out.push("Gizi lebih/obesitas: nilai komorbid (TD, gula darah, lipid), konseling gaya hidup keluarga; cari penyebab endokrin/sindrom bila pendek atau dismorfik.");
	if (wfa && wfa.z < -2 && !(wfh && wfh.z < -2)) out.push("BB kurang menurut usia tanpa wasting: kemungkinan karena perawakan pendek — nilai bersama TB/U.");
	if (ageM < 6) out.push("Bayi < 6 bulan: nilai pemberian ASI eksklusif dan teknik menyusui.");
	if (!out.length) out.push("Pertumbuhan dalam batas normal. Lanjutkan pemantauan rutin (bulanan < 1 tahun, tiap 3 bulan 1–3 tahun, tiap 6 bulan sesudahnya).");
	return out;
}
type VisitPt = { m: number; w: number; h: number; hc?: number; date: string };
const IND_OPTS = (std: "who" | "cdc", ageM: number): [Ind | "hc", string][] => { const o: [Ind | "hc", string][] = [["wfa", "BB/U"], ["hfa", "PB/TB/U"]]; if (std === "who" && ageM <= 60) o.push(["wfh", "BB/PB-TB"]); o.push(["bfa", "IMT/U"]); if (ageM <= (std === "who" ? 60 : 36)) o.push(["hc", "LK/U"]); return o; };
const toG = (i: Ind | "hc"): GInd => (i === "hfa" ? "lhfa" : i === "hc" ? "hcfa" : i);
function ptsFor(ind: GInd, vs: VisitPt[]) {
	return vs.map((v) => {
		const y = ind === "wfa" || ind === "wfh" ? v.w : ind === "lhfa" ? v.h : ind === "bfa" ? v.w / Math.pow(v.h / 100, 2) : v.hc ?? NaN;
		const unit = ind === "bfa" ? "" : ind === "wfa" || ind === "wfh" ? " kg" : " cm";
		return { x: ind === "wfh" ? v.h : v.m, y, label: isFinite(y) ? fmtN(y, 1) + unit : "" };
	}).filter((p) => isFinite(p.x) && isFinite(p.y) && p.y > 0);
}
/** Grafik bergaya lembar resmi WHO/CDC + pemilih lembar & mode + PDF. */
function officialChart(hub: HubView, el: HTMLElement, s: PedS, sex: "m" | "f", vs: VisitPt[], ageM: number, name: string, redraw: () => void) {
	const last = vs[vs.length - 1];
	const ind = toG(ui.ind === "wfh" && (s.std === "cdc" || ageM > 60) ? "wfa" : ui.ind);
	const sheets = GCHARTS.filter((c) => c.std === s.std && c.ind === ind);
	const allPts = ptsFor(ind, vs); const xs = allPts.map((p) => p.x);
	let ch = gchart(ui.sheet);
	if (!ch || ch.std !== s.std || ch.ind !== ind) ch = coverChart(s.std, ind, xs, ageM, last?.h ?? 0);
	const b = card(el, { title: "Grafik pertumbuhan", icon: "chart-line", sub: s.std === "who" ? "Lembar bergaya Standar Pertumbuhan Anak WHO" : "Lembar bergaya CDC Growth Charts" });
	const r = b.createDiv("mp-k-row");
	seg(r, IND_OPTS(s.std, ageM), ui.ind, (v) => { ui.ind = v; ui.sheet = ""; redraw(); }, "Indikator");
	if (sheets.length > 1) select(r, "Lembar", sheets.map((c) => [c.id, c.period] as [string, string]), ch?.id ?? "", (v) => { ui.sheet = v; redraw(); }, { w: "190px" });
	if (s.std === "who") seg(r, [["z", "z-score"], ["p", "Persentil"]], s.gmode ?? "z", (v) => { s.gmode = v; save(hub); redraw(); }, "Garis");
	if (!ch) { note(b, "Lembar tidak tersedia untuk standar/usia ini.", "amber"); return; }
	const pts = ptsFor(ind, vs);
	const box = b.createDiv("mp-gc");
	box.innerHTML = growthSvg({ ch, sex, mode: s.gmode ?? "z", pts, name, info: last ? `diukur ${tgl(new Date(last.date))}` : "" });
	const out = pts.filter((p) => p.x < ch!.x0 || p.x > ch!.x1).length;
	if (out) note(b, `${out} titik di luar rentang lembar ini — pilih lembar lain.`, "slate");
	const act = b.createDiv("mp-k-row");
	btn(act, "PDF lembar ini", "file-down", () => void sheetPdf(hub, ch!, sex, s.gmode ?? "z", pts, name), "soft");
}
async function sheetPdf(hub: HubView, ch: GChart, sex: "m" | "f", mode: GMode, pts: { x: number; y: number; label?: string }[], name: string) {
	const img = await svgToPng(growthSvg({ ch, sex, mode, pts, name }), GW, GH, 2.2);
	const c = pdfBuild({ title: `Grafik pertumbuhan${name ? " — " + name : ""}`, orient: "l", blocks: [{ img, iw: 250, ih: 250 * GH / GW }] });
	await pdfSave(hub, c, "Pediatri", `Grafik ${name || "anak"} ${ch.id}`);
}
const hcCat = (z: number): [string, Tone] => z < -3 ? ["Mikrosefali berat (< −3 SD)", "red"] : z < -2 ? ["Mikrosefali (< −2 SD)", "amber"] : z > 3 ? ["Makrosefali berat (> +3 SD)", "red"] : z > 2 ? ["Makrosefali (> +2 SD)", "amber"] : ["Normal", "green"];
function hcZ(sex: "m" | "f", ageM: number, hc: number | undefined, std: "who" | "cdc"): { z: number; cat: string; tone: Tone } | null {
	if (!(hc && hc > 0)) return null;
	const tab = GROWTH[std === "who" ? "hcfa" : "cdc_hc"]?.[sex] ?? []; const l = interp(tab, ageM); if (!l) return null;
	const z = zLMS(hc, l, false); const [cat, tone] = hcCat(z); return { z, cat, tone };
}
/** Kenaikan berat badan minimal (KBM) per umur (bulan) — KMS Kemenkes. */
const KBM: Record<number, number> = { 1: 800, 2: 900, 3: 800, 4: 600, 5: 500, 6: 400, 7: 400, 8: 300, 9: 300, 10: 300, 11: 200 };
export interface Interp { status: { label: string; value: string; cat: string; tone: Tone }[]; trend: string[]; nt: string[]; advice: string[]; tone: Tone }
/** Baca grafik: status terakhir, arah kurva, N/T (KMS), dan saran. */
export function interpretChild(sex: "m" | "f", vs: VisitPt[], std: "who" | "cdc"): Interp {
	const out: Interp = { status: [], trend: [], nt: [], advice: [], tone: "green" };
	if (!vs.length) return out;
	const zAt = (v: VisitPt) => { const res = growthAll(sex, v.m, v.w, v.h, std); const hz = hcZ(sex, v.m, v.hc, std); return { res, hz }; };
	const L = vs[vs.length - 1]; const cur = zAt(L);
	for (const r of cur.res) out.status.push({ label: `${r.label} (${r.src})`, value: std === "who" ? `${r.z >= 0 ? "+" : ""}${fmtN(r.z, 2)} SD` : `P${fmtN(r.pct, 0)}`, cat: r.cat, tone: r.tone });
	if (cur.hz) out.status.push({ label: "LK/U", value: `${cur.hz.z >= 0 ? "+" : ""}${fmtN(cur.hz.z, 2)} SD`, cat: cur.hz.cat, tone: cur.hz.tone });
	if (vs.length >= 2) {
		const P = vs[vs.length - 2]; const prev = zAt(P);
		const days = Math.round((L.m - P.m) * 30.4375);
		for (const r of cur.res) {
			const q = prev.res.find((x) => x.ind === r.ind); if (!q) continue;
			const dz = r.z - q.z; const nm = r.label;
			if (r.z < -2 && q.z >= -2) out.trend.push(`${nm} baru turun melewati garis −2 SD (dari ${fmtN(q.z, 1)} ke ${fmtN(r.z, 1)} dalam ${days} hari).`);
			else if (r.z < -3 && q.z >= -3) out.trend.push(`${nm} turun melewati garis −3 SD.`);
			else if (dz <= -0.67) out.trend.push(`${nm} menurun ${fmtN(Math.abs(dz), 1)} SD (memotong ≥ 1 lajur persentil) — kurva menjauhi median.`);
			else if (dz >= 0.67 && (r.ind === "wfh" || r.ind === "bfa") && r.z > 1) out.trend.push(`${nm} naik cepat ${fmtN(dz, 1)} SD — waspadai gizi lebih.`);
			else if (dz >= 0.5 && q.z < -2) out.trend.push(`${nm} membaik ${fmtN(dz, 1)} SD (kejar tumbuh).`);
			else if (Math.abs(dz) < 0.3 && r.ind === "wfa") out.trend.push(`${nm} sejajar kurva (perubahan ${dz >= 0 ? "+" : ""}${fmtN(dz, 2)} SD) — tumbuh sesuai jalurnya.`);
		}
		if (cur.hz && prev.hz && cur.hz.z - prev.hz.z <= -0.67) out.trend.push("Lingkar kepala tertinggal dari kurvanya — evaluasi perkembangan & rujuk.");
		if (cur.hz && prev.hz && cur.hz.z - prev.hz.z >= 0.67) out.trend.push("Lingkar kepala bertambah lebih cepat dari kurvanya — singkirkan hidrosefalus (ubun-ubun, sunset eye) & rujuk.");
		const ageM = L.m;
		if (L.m < 12 && days > 7) out.trend.push(`Kenaikan BB ${fmtN(((L.w - P.w) * 1000) / days, 0)} g/hari; panjang ${fmtN(((L.h - P.h) / days) * 30.4, 1)} cm/bulan sejak pengukuran sebelumnya.`);
		else if (days > 60) out.trend.push(`Pertambahan tinggi ${fmtN(((L.h - P.h) / days) * 365, 1)} cm/tahun sejak pengukuran sebelumnya.`);
		// N / T (KMS) untuk penimbangan berurutan ± 1 bulan
		let tCount = 0;
		for (let i = 1; i < vs.length; i++) {
			const a = vs[i - 1], b = vs[i]; const d = (b.m - a.m) * 30.4375; if (b.m > 60 || d < 20 || d > 40) { tCount = 0; continue; }
			const kbm = KBM[Math.max(1, Math.round(b.m))] ?? 200; const gain = (b.w - a.w) * 1000; const naik = gain >= kbm;
			tCount = naik ? 0 : tCount + 1;
			out.nt.push(`${tgl(new Date(b.date))}: ${naik ? "N (naik)" : "T (tidak naik)"} — +${fmtN(gain, 0)} g (KBM ${kbm} g)`);
		}
		if (tCount >= 2) { out.advice.push("2T berturut-turut: konseling makan, cari penyakit penyerta (TB, infeksi berulang), rujuk ke dokter/Puskesmas bila belum."); out.tone = "red"; }
		void ageM;
	}
	out.advice.push(...summary(cur.res, L.m));
	if (cur.hz && cur.hz.tone !== "green") out.advice.push(cur.hz.z < 0 ? "Lingkar kepala kecil: ukur ulang, nilai perkembangan (KPSP), riwayat infeksi kongenital/TORCH, rujuk ke dokter anak/neurologi." : "Lingkar kepala besar: ukur ubun-ubun & lingkar kepala orang tua, nilai tanda TIK, rujuk untuk USG kepala.");
	if (out.status.some((x) => x.tone === "red")) out.tone = "red"; else if (out.tone !== "red" && (out.status.some((x) => x.tone === "amber") || out.trend.some((t) => /turun|tertinggal|menjauhi/.test(t)))) out.tone = "amber";
	return out;
}
function interpCard(el: HTMLElement, it: Interp) {
	const b = card(el, { title: "Hasil baca grafik", icon: "scan-search", tone: it.tone });
	const g = grid(b, 180);
	for (const x of it.status) result(g, { label: x.label, value: x.value, sub: x.cat, tone: x.tone });
	if (it.trend.length) { b.createDiv({ cls: "mp-k-h4", text: "Arah kurva" }); bullets(b, it.trend); }
	if (it.nt.length) { b.createDiv({ cls: "mp-k-h4", text: "Penimbangan bulanan (N/T, KMS)" }); bullets(b, it.nt.slice(-6)); }
	alertBox(b, it.tone, "Kesimpulan & tindak lanjut", it.advice);
}
/** PDF lengkap: identitas, hasil baca, tabel, dan lembar grafik semua indikator. */
async function childPdf(hub: HubView, c: Child, s: PedS) {
	const vs = visitPts(c); if (!vs.length) return;
	const it = interpretChild(c.sex, vs, s.std); const L = vs[vs.length - 1];
	new Notice("Menyiapkan PDF grafik…");
	const imgs: string[] = [];
	const inds: GInd[] = s.std === "who" ? ["wfa", "lhfa", ...(L.m <= 60 ? ["wfh" as GInd] : []), "bfa", ...(vs.some((v) => v.hc) && L.m <= 60 ? ["hcfa" as GInd] : [])] : [...(L.m < 24 ? ["wfa", "lhfa"] as GInd[] : ["wfa", "lhfa", "bfa"] as GInd[]), ...(vs.some((v) => v.hc) && L.m <= 36 ? ["hcfa" as GInd] : [])];
	for (const ind of inds) { const ch = coverChart(s.std, ind, ptsFor(ind, vs).map((p) => p.x), L.m, L.h); if (!ch) continue; imgs.push(await svgToPng(growthSvg({ ch, sex: c.sex, mode: s.gmode ?? "z", pts: ptsFor(ind, vs), name: c.name, info: `lahir ${tgl(new Date(c.dob))}` }), GW, GH, 2)); }
	const blocks: PdfBlock[] = [
		{ kv: [["Nama", c.name], ["Jenis kelamin", c.sex === "m" ? "Laki-laki" : "Perempuan"], ["Tanggal lahir", tgl(new Date(c.dob))], ["Umur saat ukur terakhir", ageTxt(L.m)], ["Standar", s.std === "who" ? "WHO 2006/2007 (Permenkes 2/2020)" : "CDC 2000"]] },
		{ h: "Hasil baca grafik" }, { table: { head: ["Indikator", "Nilai", "Kategori"], rows: it.status.map((x) => [x.label, x.value, x.cat]), widths: [60, 35, 85] } },
	];
	if (it.trend.length) blocks.push({ h2: "Arah kurva" }, { list: it.trend });
	if (it.nt.length) blocks.push({ h2: "Penimbangan bulanan (N/T)" }, { list: it.nt.slice(-8) });
	blocks.push({ h2: "Kesimpulan & tindak lanjut" }, { list: it.advice });
	blocks.push({ h2: "Riwayat pengukuran" }, { table: { head: ["Tanggal", "Umur", "BB (kg)", "PB/TB (cm)", "LK (cm)"], rows: vs.map((v) => [tgl(new Date(v.date)), ageTxt(v.m), fmtN(v.w, 1), fmtN(v.h, 1), v.hc ? fmtN(v.hc, 1) : "–"]) } });
	imgs.forEach((img, i) => { if (i % 2 === 0) blocks.push({ page: true }); blocks.push({ img, iw: 180, ih: 180 * GH / GW }); });
	const d = docInfo(hub);
	blocks.push({ sign: { city: d.city, name: d.name ? (d.name.toLowerCase().startsWith("dr") ? d.name : "dr. " + d.name) : "", sub: d.sip ? "SIP " + d.sip : "" } });
	await pdfSave(hub, pdfBuild({ title: `Grafik Pertumbuhan Anak — ${c.name}`, blocks }), "Pediatri", `Grafik pertumbuhan ${c.name}`);
}
const visitPts = (c: Child): VisitPt[] => c.visits.map((x) => { const m = ageMonths(c.dob, x.date); return { m, w: x.w, h: adjH(x.h, m, x.lying), hc: x.hc, date: x.date }; }).filter((p) => isFinite(p.m) && p.m >= 0);

// ------------------------------------------------------------------ data anak
function children(hub: HubView, el: HTMLElement, s: PedS) {
	const c = s.children.find((x) => x.id === ui.child);
	if (!c) {
		const top = el.createDiv("mp-k-row");
		btn(top, "Tambah anak", "user-plus", () => { const name = window.prompt("Nama/inisial anak?"); if (!name) return; const x: Child = { id: uid(), name, sex: "m", dob: "", visits: [], vax: {}, ms: {} }; s.children.unshift(x); ui.child = x.id; save(hub); hub.renderPage(); }, "primary");
		if (!s.children.length) { empty(el, "baby", "Belum ada data anak", "Simpan pengukuran berulang untuk melihat kurva pertumbuhan & jadwal imunisasi."); return; }
		for (const x of s.children) {
			const last = x.visits[x.visits.length - 1];
			const m = last ? ageMonths(x.dob, last.date) : NaN;
			const res = last ? growthAll(x.sex, m, last.w, adjH(last.h, m, last.lying), "who") : [];
			const worst = res.find((r) => r.tone === "red") ?? res.find((r) => r.tone === "amber");
			listItem(el, { icon: x.sex === "m" ? "👦" : "👧", title: x.name, sub: `${x.dob ? "Lahir " + tgl(new Date(x.dob)) + " · " : ""}${x.visits.length} pengukuran${last ? " · terakhir " + tgl(new Date(last.date)) : ""}`, right: worst?.cat ?? (res.length ? "Normal" : ""), tone: worst?.tone === "red" ? "red" : worst ? "amber" : undefined, on: () => { ui.child = x.id; hub.renderPage(); } });
		}
		return;
	}
	backBar(el, "Semua anak", () => { ui.child = ""; hub.renderPage(); });
	const b = card(el, { title: c.name, icon: "baby", right: (h) => iconBtn(h, "trash-2", "Hapus", () => { if (window.confirm("Hapus data anak ini?")) { s.children = s.children.filter((x) => x.id !== c.id); ui.child = ""; save(hub); hub.renderPage(); } }) });
	const r = b.createDiv("mp-k-row");
	text(r, "Nama/inisial", c.name, (v) => { c.name = v; save(hub); });
	seg(r, [["m", "Laki-laki"], ["f", "Perempuan"]], c.sex, (v) => { c.sex = v; save(hub); hub.renderPage(); }, "JK");
	text(r, "Tanggal lahir", c.dob, (v) => { c.dob = v; save(hub); }, { type: "date", w: "150px" });
	// tambah kunjungan
	const add = card(el, { title: "Pengukuran baru", icon: "plus" });
	const v: Visit = { id: uid(), date: isoDay(), w: NaN, h: NaN, lying: false };
	const ar = add.createDiv("mp-k-row");
	text(ar, "Tanggal", v.date, (x) => (v.date = x), { type: "date", w: "150px" });
	num(ar, "BB", "", (x) => (v.w = x), { unit: "kg", w: "100px" });
	num(ar, "PB/TB", "", (x) => (v.h = x), { unit: "cm", w: "110px" });
	num(ar, "LK", "", (x) => (v.hc = x > 0 ? x : undefined), { unit: "cm", w: "100px", ph: "opsional" });
	toggle(add, "Diukur berbaring", false, (x) => (v.lying = x));
	btn(add, "Simpan pengukuran", "save", () => { if (!(v.w > 0) || !c.dob) { new Notice("Isi tanggal lahir, BB, dan PB/TB."); return; } c.visits.push(v); c.visits.sort((a, b) => a.date.localeCompare(b.date)); save(hub); hub.renderPage(); }, "primary");
	if (!c.visits.length || !c.dob) return;
	const vs = visitPts(c);
	const lastM = vs[vs.length - 1]?.m ?? 12;
	const seg2 = el.createDiv("mp-k-row");
	seg(seg2, [["who", "WHO (Permenkes 2/2020)"], ["cdc", "CDC 2000"]], s.std, (x) => { s.std = x; ui.sheet = ""; save(hub); hub.renderPage(); }, "Standar");
	btn(seg2, "Ekspor PDF + hasil baca", "file-down", () => void childPdf(hub, c, s), "primary");
	interpCard(el, interpretChild(c.sex, vs, s.std));
	const wz = growthAll(c.sex, lastM, vs[vs.length - 1].w, vs[vs.length - 1].h, "who").find((r) => r.ind === "wfh" || r.ind === "bfa");
	if (wz && wz.z < -3) btn(el, "Buka tata laksana gizi buruk", "soup", () => { ui.tab = "gizi"; hub.renderPage(); }, "danger");
	officialChart(hub, el, s, c.sex, vs, lastM, c.name, () => hub.renderPage());
	const rows = c.visits.slice().reverse().map((x) => { const m = ageMonths(c.dob, x.date); const res = growthAll(c.sex, m, x.w, adjH(x.h, m, x.lying), s.std); const z = (i: Ind) => { const r = res.find((y) => y.ind === i); return r ? fmtN(r.z, 1) : "–"; }; return [tgl(new Date(x.date)), ageTxt(m), fmtN(x.w), fmtN(x.h), z("wfa"), z("hfa"), z("wfh"), z("bfa")]; });
	table(card(el, { title: "Riwayat pengukuran (z-score)", icon: "table" }), ["Tanggal", "Usia", "BB", "PB/TB", "BB/U", "TB/U", "BB/TB", "IMT/U"], rows);
	void gInterp; void gTab;
}

// ------------------------------------------------------------------ imunisasi
interface Vax { id: string; name: string; doses: { lbl: string; m: number; note?: string }[]; info: string }
export const VAX: Vax[] = [
	{ id: "hb", name: "Hepatitis B", info: "Dosis lahir monovalen < 24 jam (ideal < 12 jam, setelah vit K). Lanjut kombinasi DTP-HB-Hib.", doses: [{ lbl: "HB-0", m: 0 }, { lbl: "HB-1", m: 2 }, { lbl: "HB-2", m: 3 }, { lbl: "HB-3", m: 4 }, { lbl: "Booster", m: 18 }] },
	{ id: "polio", name: "Polio (OPV/IPV)", info: "OPV-0 saat lahir/pulang RS, OPV 2–3–4 bulan; IPV minimal 2 dosis (program: 4 & 9 bulan). Booster 18 bulan.", doses: [{ lbl: "OPV-0", m: 0 }, { lbl: "Polio-1", m: 2 }, { lbl: "Polio-2", m: 3 }, { lbl: "Polio-3 + IPV-1", m: 4 }, { lbl: "IPV-2", m: 9 }, { lbl: "Booster", m: 18 }] },
	{ id: "bcg", name: "BCG", info: "Sebelum usia 1 bulan (optimal); usia > 3 bulan perlu uji tuberkulin dahulu.", doses: [{ lbl: "BCG", m: 0.5 }] },
	{ id: "dtp", name: "DTP (DTaP/DTwP)", info: "Primer 2–3–4 bulan; booster 18 bulan, 5–7 tahun (DT/Tdap, BIAS kelas 1), 10–18 tahun (Td/Tdap, BIAS kelas 2 & 5), lalu Td tiap 10 tahun.", doses: [{ lbl: "DTP-1", m: 2 }, { lbl: "DTP-2", m: 3 }, { lbl: "DTP-3", m: 4 }, { lbl: "Booster 1", m: 18 }, { lbl: "Booster 2 (DT/Tdap)", m: 60 }, { lbl: "Td/Tdap", m: 120 }] },
	{ id: "hib", name: "Hib", info: "Bersama DTP 2–3–4 bulan; booster 18 bulan.", doses: [{ lbl: "Hib-1", m: 2 }, { lbl: "Hib-2", m: 3 }, { lbl: "Hib-3", m: 4 }, { lbl: "Booster", m: 18 }] },
	{ id: "pcv", name: "PCV (pneumokokus)", info: "IDAI: 2, 4, 6 bulan + booster 12–15 bulan. Program nasional: 2, 3 bulan + 12 bulan.", doses: [{ lbl: "PCV-1", m: 2 }, { lbl: "PCV-2", m: 4 }, { lbl: "PCV-3", m: 6 }, { lbl: "Booster", m: 12 }] },
	{ id: "rota", name: "Rotavirus", info: "Monovalen 2 dosis / pentavalen 3 dosis; dosis pertama 6–12 minggu, selesai sebelum 24 minggu (mono) / 32 minggu (penta). Program RV: 2–3–4 bulan.", doses: [{ lbl: "RV-1", m: 2 }, { lbl: "RV-2", m: 4 }, { lbl: "RV-3 (penta)", m: 6 }] },
	{ id: "flu", name: "Influenza", info: "Mulai 6 bulan, tiap tahun. Pertama kali usia 6 bulan–8 tahun: 2 dosis selang 4 minggu. Dianjurkan vaksin trivalen (IDAI 2027).", doses: [{ lbl: "Influenza-1", m: 6 }, { lbl: "Influenza-2", m: 7 }, { lbl: "Ulangan tahunan", m: 18 }] },
	{ id: "mr", name: "MR / MMR", info: "MR 9 bulan; MR/MMR 15–18 bulan; MR/MMR 5–7 tahun (BIAS kelas 1).", doses: [{ lbl: "MR-1", m: 9 }, { lbl: "MR/MMR-2", m: 18 }, { lbl: "MR/MMR-3", m: 60 }] },
	{ id: "je", name: "Japanese encephalitis", info: "Daerah endemis/bepergian: mulai 9 bulan, booster 1–2 tahun kemudian.", doses: [{ lbl: "JE-1", m: 9 }, { lbl: "Booster", m: 24 }] },
	{ id: "var", name: "Varisela", info: "Mulai 12 bulan, 2 dosis (selang 6 minggu–3 bulan pada < 13 tahun; ≥ 13 tahun selang 4–6 minggu).", doses: [{ lbl: "Varisela-1", m: 12 }, { lbl: "Varisela-2", m: 15 }] },
	{ id: "hepa", name: "Hepatitis A", info: "Mulai 1 tahun, 2 dosis selang 6–12 bulan (sebagian merek hingga 36 bulan).", doses: [{ lbl: "HepA-1", m: 12 }, { lbl: "HepA-2", m: 18 }] },
	{ id: "tif", name: "Tifoid", info: "Polisakarida mulai 2 tahun, ulang tiap 3 tahun. TCV mulai 2 tahun, tidak perlu diulang (bila < 2 tahun, ulang usia 5 tahun).", doses: [{ lbl: "Tifoid", m: 24 }] },
	{ id: "hpv", name: "HPV", info: "9–14 tahun: 2 dosis jarak 6–12 bulan; ≥ 15 tahun: 3 dosis. BIAS: 1 dosis kelas 5 SD.", doses: [{ lbl: "HPV-1", m: 120 }, { lbl: "HPV-2", m: 126 }] },
	{ id: "den", name: "Dengue", info: "Mulai usia 4 tahun, 2 dosis selang 3 bulan, tanpa skrining serologi; belum perlu booster (IDAI 2027).", doses: [{ lbl: "Dengue-1", m: 72 }, { lbl: "Dengue-2", m: 75 }] },
];
const AGES: [number, string][] = [[0, "Lahir"], [0.5, "1 bl"], [2, "2 bl"], [3, "3 bl"], [4, "4 bl"], [6, "6 bl"], [7, "7 bl"], [9, "9 bl"], [12, "12 bl"], [15, "15 bl"], [18, "18 bl"], [24, "2 th"], [60, "5 th"], [72, "6 th"], [75, "6¼ th"], [120, "10 th"], [126, "10½ th"]];
function vaccines(hub: HubView, el: HTMLElement, s: PedS) {
	note(el, "Jadwal imunisasi IDAI 2027 (interaktif). Data anak sama dengan tab Data anak — tambahkan anak sekali, status imunisasi terhitung otomatis dari tanggal lahir.", "blue");
	imunBody(hub, el);
	void s; void AGES;
}
export function vaccinesOld(hub: HubView, el: HTMLElement, s: PedS) {
	const pick = el.createDiv("mp-k-row");
	select(pick, "Tampilkan untuk anak", [["", "— Jadwal umum —"], ...s.children.map((c) => [c.id, c.name] as [string, string])], ui.child, (v) => { ui.child = v; hub.renderPage(); });
	const c = s.children.find((x) => x.id === ui.child);
	if (c && c.dob) {
		const nowM = ageMonths(c.dob, isoDay());
		const b = card(el, { title: `Status imunisasi ${c.name}`, icon: "syringe", sub: `Usia ${ageTxt(nowM)} · centang dosis yang sudah diberikan` });
		for (const v of VAX) {
			const row = b.createDiv("mp-vx-row");
			row.createDiv({ cls: "mp-vx-name", text: v.name });
			const ds = row.createDiv("mp-vx-doses");
			for (const d of v.doses) {
				const key = v.id + ":" + d.lbl;
				const done = !!c.vax[key];
				const due = new Date(new Date(c.dob).getTime() + d.m * 30.4375 * 864e5);
				const st = done ? "done" : d.m <= nowM ? "late" : d.m <= nowM + 1 ? "soon" : "later";
				const x = ds.createEl("button", { cls: "mp-vx-dose is-" + st, attr: { title: `${d.lbl} — ${tgl(due)}` } });
				x.createSpan({ cls: "mp-vx-l", text: d.lbl });
				x.createSpan({ cls: "mp-vx-d", text: done ? "✓ " + tgl(new Date(c.vax[key])) : tgl(due) });
				x.onclick = () => { if (c.vax[key]) delete c.vax[key]; else c.vax[key] = isoDay(); save(hub); hub.renderPage(); };
			}
		}
		const lg = el.createDiv("mp-k-chips");
		badge(lg, "Sudah", "green"); badge(lg, "Terlambat / jatuh tempo", "red"); badge(lg, "≤ 1 bulan lagi", "amber"); badge(lg, "Nanti");
		return;
	}
	const head = ["Vaksin", ...AGES.map((a) => a[1])];
	const rows = VAX.map((v) => [v.name, ...AGES.map(([m]) => v.doses.filter((d) => d.m === m).map((d) => d.lbl).join(", ") || "")]);
	const t = table(card(el, { title: "Jadwal imunisasi anak 0–18 tahun", icon: "calendar" }), head, rows, "mp-vx-table");
	t.querySelectorAll("td").forEach((td) => { if (td.textContent && td.cellIndex > 0) td.addClass("is-dose"); });
	for (const v of VAX) { const b = card(el, { title: v.name, icon: "syringe" }); b.createDiv({ text: v.info }); }
}

// ------------------------------------------------------------------ perkembangan
const MS: Record<number, [string, string][]> = {
	2: [["Sosial", "Tenang saat diajak bicara atau digendong; menatap wajah"], ["Sosial", "Tersenyum saat diajak bicara"], ["Bahasa", "Bersuara selain menangis"], ["Bahasa", "Bereaksi terhadap suara keras"], ["Kognitif", "Mengikuti gerakan Anda dengan mata"], ["Motorik", "Mengangkat kepala saat tengkurap"], ["Motorik", "Menggerakkan kedua lengan dan tungkai"]],
	4: [["Sosial", "Tersenyum spontan untuk menarik perhatian"], ["Bahasa", "Mengoceh (\"ooo\", \"aah\")"], ["Bahasa", "Menoleh ke arah suara"], ["Kognitif", "Membuka mulut bila lapar saat melihat payudara/botol"], ["Motorik", "Menahan kepala tegak tanpa ditopang saat digendong"], ["Motorik", "Menggenggam mainan yang diletakkan di tangannya"], ["Motorik", "Mendorong dengan lengan saat tengkurap"]],
	6: [["Sosial", "Mengenali orang yang dikenal"], ["Sosial", "Tertawa"], ["Bahasa", "Bergantian bersuara dengan Anda"], ["Kognitif", "Memasukkan benda ke mulut"], ["Kognitif", "Meraih mainan yang diinginkan"], ["Motorik", "Berguling dari tengkurap ke telentang"], ["Motorik", "Bertumpu pada tangan saat duduk"]],
	9: [["Sosial", "Malu/takut pada orang asing"], ["Sosial", "Bereaksi bila Anda pergi"], ["Bahasa", "Bersuara \"mamama\", \"bababa\""], ["Bahasa", "Mengangkat tangan minta digendong"], ["Kognitif", "Mencari benda yang disembunyikan di depannya"], ["Motorik", "Duduk tanpa bantuan"], ["Motorik", "Memindahkan benda dari satu tangan ke tangan lain"]],
	12: [["Sosial", "Bermain cilukba"], ["Bahasa", "Melambaikan tangan \"dadah\""], ["Bahasa", "Memanggil \"mama\"/\"papa\" atau sebutan lain dengan tepat"], ["Bahasa", "Mengerti \"jangan\""], ["Kognitif", "Memasukkan benda ke wadah"], ["Motorik", "Berdiri berpegangan / merambat"], ["Motorik", "Mengambil benda kecil dengan ibu jari dan telunjuk"]],
	15: [["Sosial", "Meniru anak lain bermain"], ["Bahasa", "Mengucapkan 1–2 kata selain mama/papa"], ["Bahasa", "Menunjuk untuk meminta sesuatu"], ["Kognitif", "Mencoba menggunakan benda dengan benar (telepon, sendok)"], ["Motorik", "Berjalan beberapa langkah sendiri"], ["Motorik", "Makan dengan jari"]],
	18: [["Sosial", "Menjauh dari Anda tapi melihat untuk memastikan Anda dekat"], ["Bahasa", "Mengucapkan ≥ 3 kata selain mama/papa"], ["Bahasa", "Mengikuti perintah satu langkah tanpa isyarat"], ["Kognitif", "Meniru pekerjaan rumah (menyapu)"], ["Motorik", "Berjalan sendiri"], ["Motorik", "Minum dari gelas tanpa tutup; makan dengan sendok"]],
	24: [["Sosial", "Memperhatikan bila orang lain sedih/terluka"], ["Bahasa", "Menunjuk ≥ 2 bagian tubuh"], ["Bahasa", "Mengucapkan 2 kata bersamaan (\"mau susu\")"], ["Kognitif", "Memegang benda di satu tangan sambil memakai tangan lain"], ["Motorik", "Menendang bola"], ["Motorik", "Berlari"], ["Motorik", "Naik beberapa anak tangga"]],
	36: [["Sosial", "Tenang dalam 10 menit setelah ditinggal (di sekolah/pengasuh)"], ["Sosial", "Bermain bersama anak lain"], ["Bahasa", "Bercakap dengan ≥ 2 kali bergantian"], ["Bahasa", "Bertanya \"apa\", \"di mana\", \"siapa\""], ["Kognitif", "Menggambar lingkaran setelah dicontohkan"], ["Motorik", "Memakai sendiri pakaian longgar"], ["Motorik", "Merangkai manik-manik besar"]],
	48: [["Sosial", "Berpura-pura menjadi sesuatu saat bermain"], ["Bahasa", "Mengucapkan kalimat ≥ 4 kata"], ["Bahasa", "Menceritakan sebagian kegiatan hari ini"], ["Kognitif", "Menyebut beberapa warna"], ["Kognitif", "Menggambar orang dengan ≥ 3 bagian tubuh"], ["Motorik", "Menangkap bola besar"], ["Motorik", "Membuka kancing"]],
	60: [["Sosial", "Mengikuti aturan atau bergiliran dalam permainan"], ["Bahasa", "Bercerita dengan ≥ 2 kejadian"], ["Bahasa", "Menjawab pertanyaan sederhana tentang cerita"], ["Kognitif", "Menghitung sampai 10"], ["Kognitif", "Menulis beberapa huruf namanya"], ["Motorik", "Melompat dengan satu kaki"], ["Motorik", "Mengancingkan kancing"]],
};
const KPSP_AGES = [3, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48, 54, 60, 66, 72];
function develop(hub: HubView, el: HTMLElement, s: PedS) {
	// KPSP
	const k = card(el, { title: "Skrining KPSP (Kuesioner Pra Skrining Perkembangan)", icon: "clipboard-check", sub: "Gunakan formulir KPSP sesuai usia dari Buku KIA / Pedoman SDIDTK Kemenkes, lalu masukkan jumlah jawaban 'Ya'" });
	const r = k.createDiv("mp-k-row");
	num(r, "Usia anak", ui.kpspAge, (v) => { ui.kpspAge = v; upd(); }, { unit: "bulan", w: "120px" });
	num(r, "Jawaban 'Ya'", ui.kpspYes, (v) => { ui.kpspYes = v; upd(); }, { unit: "dari 10", w: "130px" });
	const ko = k.createDiv();
	const upd = () => {
		ko.empty();
		const a = ui.kpspAge;
		const form = [...KPSP_AGES].reverse().find((x) => x <= a + 0.5) ?? 3;
		const y = Math.round(ui.kpspYes);
		const [cat, tone, act]: [string, Tone, string[]] = y >= 9 ? ["Sesuai (S)", "green", ["Puji orang tua, lanjutkan stimulasi sesuai usia.", "Ikutkan kegiatan penimbangan & pelayanan kesehatan rutin.", `KPSP berikutnya pada usia ${KPSP_AGES.find((x) => x > form) ?? form + 6} bulan.`]] : y >= 7 ? ["Meragukan (M)", "amber", ["Ajari orang tua stimulasi lebih sering pada aspek yang tertinggal.", "Cari penyakit yang menghambat perkembangan.", "Evaluasi ulang KPSP 2 minggu lagi dengan formulir yang sama; bila tetap M → rujuk."]] : ["Penyimpangan (P)", "red", ["Rujuk ke fasilitas rujukan tumbuh kembang (dokter spesialis anak/klinik tumbuh kembang).", "Catat aspek yang tertinggal (gerak kasar, gerak halus, bicara-bahasa, sosialisasi-kemandirian)."]];
		const g = grid(ko, 180);
		result(g, { label: "Formulir KPSP", value: `${form} bulan`, sub: a > form ? `Usia ${fmtN(a, 1)} bulan → pakai formulir usia terdekat di bawahnya` : "", icon: "file-text" });
		result(g, { label: "Hasil", value: cat, tone, icon: "badge-check", big: true });
		alertBox(ko, tone, "Tindak lanjut", act);
	};
	upd();
	note(el, "Jadwal KPSP rutin: 3, 6, 9, 12, 15, 18, 21, 24 bulan, lalu tiap 6 bulan hingga 72 bulan. Untuk usia di antaranya, gunakan formulir usia lebih muda yang terdekat.", "blue");
	// milestone
	const m = card(el, { title: "Milestone perkembangan", icon: "puzzle", sub: "Pencapaian yang diharapkan pada ≥ 75% anak (CDC/AAP 2022). Belum tercapai → stimulasi & skrining lebih lanjut." });
	seg(m, Object.keys(MS).map((x) => [x, +x < 24 ? x + " bl" : +x / 12 + " th"] as [string, string]), String(ui.msAge), (v) => { ui.msAge = +v; hub.renderPage(); }, "Usia");
	const items = MS[ui.msAge] ?? [];
	const st: Record<string, boolean> = {};
	checklist(m, items.map(([d, t]) => `${d}: ${t}`), st, () => { /* tidak disimpan */ }, { title: "Centang yang sudah bisa" });
	bullets(card(el, { title: "Tanda bahaya (red flags) — rujuk", icon: "triangle-alert", tone: "red" }), ["Kehilangan kemampuan yang sudah dikuasai (regresi) pada usia berapa pun", "Tidak tersenyum sosial pada 3 bulan; tidak mengoceh pada 9 bulan", "Tidak duduk sendiri pada 9 bulan; tidak berjalan pada 18 bulan", "Tidak menunjuk/melambai pada 12 bulan; tidak ada kata pada 16 bulan; tidak ada kalimat 2 kata pada 24 bulan", "Kontak mata buruk, tidak menoleh saat dipanggil (skrining autisme M-CHAT-R pada 18–24 bulan)", "Asimetri gerak, hipotonia/hipertonia, refleks primitif menetap > 6 bulan", "Lingkar kepala < −2 SD atau > +2 SD / bertambah cepat"]);
}
export const _ped = { zLMS, growthAll, interp };
