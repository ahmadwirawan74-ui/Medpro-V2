/**
 * MedPro 4.7 — Alat interaktif Bagian: Hematologi-Imunologi-Infeksi, Bedah, Integumen.
 * Rujukan: Harrison's (pola demam); WHO Dengue 2009 & SEARO 2011; Kemenkes PNPK Infeksi Dengue Dewasa 2020; Alvarado 1986;
 * Schwartz's Principles of Surgery (hernia); Tintinalli's Emergency Medicine (jahitan); CDC/Kemenkes profilaksis tetanus;
 * PERDOSKI PPK 2017; Pedoman Nasional P2 Kusta (Kemenkes 2012) & WHO 2018; Lehmann HP et al. 2002 (derajat akne).
 */
import type { HubView } from "./hub-view";
import {
	S, svg, txt, fmt, tv, keep, sec, chips, field, tiles, tileSum, ring, verdict, btn, dzLinks, srcLine, note, quizBox, shuffle, pick,
	checks, cnt, slider, numIn, rich, TItem, Tone,
} from "./bagian-ui";

type Tool = (hub: HubView, el: HTMLElement) => void;

// ============================================================ HEMATOLOGI · IMUNOLOGI · INFEKSI
interface Fv { k: string; t: string; days: number; d: string; dz: string[]; ex: string; T: (t: number) => number }
const gs = (t: number, c: number, w: number) => Math.exp(-(((t - c) / w) ** 2));
const FEVER: Fv[] = [
	{ k: "kontinua", t: "Kontinua (menetap)", days: 7, d: "Suhu tinggi terus-menerus, fluktuasi < 1 °C dalam 24 jam, tidak pernah normal.", ex: "Demam tifoid minggu ke-2, pneumonia lobaris, ISK berat", dz: ["tifoid", "pneumonia"], T: (t) => 37.2 + 2.2 * Math.min(1, t / 0.6) + 0.3 * Math.sin(2 * Math.PI * t) * Math.min(1, t / 0.6) },
	{ k: "remiten", t: "Remiten", days: 7, d: "Suhu naik-turun > 1 °C tiap hari tetapi tidak pernah mencapai normal.", ex: "Sebagian besar infeksi bakteri/virus, TB, endokarditis infektif", dz: ["tbparu"], T: (t) => 38.6 + 0.95 * Math.sin(2 * Math.PI * t - Math.PI / 2) },
	{ k: "intermiten", t: "Intermiten (kuotidian)", days: 7, d: "Suhu kembali normal dalam satu hari, lalu naik lagi (harian).", ex: "Sepsis, abses, pielonefritis, malaria falsiparum (tak teratur)", dz: ["sepsis", "pielonefritis", "malaria"], T: (t) => 36.8 + 2.8 * Math.pow(Math.max(0, Math.sin(2 * Math.PI * t)), 3) },
	{ k: "tersiana", t: "Tersiana (tiap 48 jam)", days: 6, d: "Puncak demam disertai menggigil tiap hari ke-3 (selang 48 jam).", ex: "Malaria vivaks & ovale", dz: ["malaria"], T: (t) => 36.8 + 3.2 * [0.5, 2.5, 4.5].reduce((a, c) => a + gs(t, c, 0.13), 0) },
	{ k: "kuartana", t: "Kuartana (tiap 72 jam)", days: 7, d: "Puncak demam tiap hari ke-4 (selang 72 jam).", ex: "Malaria malariae", dz: ["malaria"], T: (t) => 36.8 + 3.2 * [0.5, 3.5, 6.5].reduce((a, c) => a + gs(t, c, 0.13), 0) },
	{ k: "tangga", t: "Anak tangga (step-ladder)", days: 7, d: "Suhu naik bertahap tiap hari (sore lebih tinggi dari pagi) pada minggu pertama.", ex: "Demam tifoid minggu pertama", dz: ["tifoid"], T: (t) => 37 + Math.min(t, 4.5) * 0.6 + 0.45 * Math.sin(2 * Math.PI * t - Math.PI / 2) },
	{ k: "pelana", t: "Pelana kuda (bifasik)", days: 8, d: "Demam tinggi 2–3 hari, turun mendekati normal, lalu naik lagi sebelum sembuh.", ex: "Dengue, leptospirosis, chikungunya", dz: ["dengue", "leptospirosis"], T: (t) => 37 + 2.5 * (t < 2.8 ? Math.min(1, t / 0.4) : t < 3.6 ? 1 - (t - 2.8) / 0.8 * 0.9 : t < 4.6 ? 0.1 : t < 5.3 ? 0.1 + (t - 4.6) / 0.7 * 0.65 : t < 6.2 ? 0.75 - (t - 5.3) / 0.9 * 0.75 : 0) + 0.15 * Math.sin(2 * Math.PI * t) },
	{ k: "pel", t: "Pel-Ebstein", days: 28, d: "Periode demam 3–10 hari bergantian dengan periode bebas demam 3–10 hari.", ex: "Limfoma Hodgkin", dz: ["limfoma"], T: (t) => { const c = t % 14; return 37 + (c < 7 ? 1.8 * Math.sin((Math.PI * c) / 7) : 0) + 0.15 * Math.sin(2 * Math.PI * t); } },
	{ k: "septik", t: "Septik / hektik", days: 7, d: "Ayunan suhu sangat lebar (≥ 3 °C) tiap hari, disertai menggigil & berkeringat.", ex: "Sepsis, abses tersembunyi, endokarditis akut", dz: ["sepsis"], T: (t) => 38.3 + 2.2 * Math.sin(2 * Math.PI * t * 1.4) },
];
function feverChart(host: HTMLElement, f: Fv, label = true) {
	host.empty();
	const W = 600, H = 230, x0 = 40, x1 = 590, y0 = 200, y1 = 18, tMin = 35.5, tMax = 41.5;
	const sv = svg(host, W, H, "mp-bt-fever");
	const Y = (v: number) => y0 - ((v - tMin) / (tMax - tMin)) * (y0 - y1);
	S("rect", { x: x0, y: Y(37.5), width: x1 - x0, height: Y(36.5) - Y(37.5), class: "mp-bt-fnorm" }, sv);
	for (let v = 36; v <= 41; v++) { S("line", { x1: x0, x2: x1, y1: Y(v), y2: Y(v), class: "mp-bt-fgrid" }, sv); txt(sv, x0 - 6, Y(v) + 4, `${v}°`, { "text-anchor": "end", class: "mp-bt-axl" }); }
	const step = f.days > 10 ? 7 : 1;
	for (let d = 0; d <= f.days; d += step) { const x = x0 + (d / f.days) * (x1 - x0); S("line", { x1: x, x2: x, y1: y1, y2: y0, class: "mp-bt-fgrid" }, sv); if (d < f.days) txt(sv, x + ((x1 - x0) / f.days) * step / 2, y0 + 18, f.days > 10 ? `mgg ${d / 7 + 1}` : `H${d + 1}`, { "text-anchor": "middle", class: "mp-bt-axl" }); }
	let d = ""; const N = 400;
	for (let i = 0; i <= N; i++) { const t = (i / N) * f.days; const x = x0 + (i / N) * (x1 - x0); d += (i ? " L " : "M ") + x.toFixed(1) + " " + Y(Math.max(tMin, Math.min(tMax, f.T(t)))).toFixed(1); }
	S("path", { d, class: "mp-bt-fline", pathLength: 1000 }, sv);
	if (label) txt(sv, x0 + 6, y1 + 14, f.t, { class: "mp-bt-pnlab" });
}
const demam: Tool = (hub, el) => {
	const s = tv(hub, "demam", () => ({ k: "pelana", mode: "lihat", best: 0 }));
	chips(el, [["lihat", "📈 Lihat pola"], ["tebak", "🎯 Tebak pola"]], s.mode, (v) => { s.mode = v; keep(hub); draw(); }, "is-tabs");
	const host = el.createDiv();
	const draw = () => {
		host.empty();
		if (s.mode === "tebak") { quizBox(host, { make: () => { const f = pick(FEVER); const o = shuffle([f, ...shuffle(FEVER.filter((x) => x.k !== f.k)).slice(0, 3)]); return { draw: (h) => feverChart(h.createDiv("mp-bt-fvwrap2"), f, false), opts: o.map((x) => x.t), ans: o.indexOf(f), why: `${f.t}: ${f.d} Contoh: ${f.ex}.` }; }, streakKey: { get: () => s.best, set: (n) => { s.best = n; keep(hub); } } }); return; }
		const f = FEVER.find((x) => x.k === s.k) ?? FEVER[0];
		feverChart(host.createDiv("mp-bt-fvwrap2"), f);
		chips(host, FEVER.map((x) => [x.k, x.t] as [string, string]), s.k, (v) => { s.k = v; keep(hub); draw(); }, "is-wrap");
		const c = host.createDiv("mp-bt-card"); c.createDiv({ cls: "mp-bt-cardt", text: f.t }); rich(c.createDiv({ cls: "mp-bt-cardd" }), f.d); c.createDiv({ cls: "mp-bt-cards", text: "Contoh: " + f.ex });
		dzLinks(hub, c, f.dz, "Materi");
		note(host, "Pola demam membantu tetapi tidak diagnostik — antipiretik & antibiotik dini mengaburkan pola. Perhatikan juga **bradikardia relatif** (tifoid, leptospirosis, dengue).");
	};
	draw();
	srcLine(el, "Harrison's Principles of Internal Medicine 21st ed. — Fever; Ogoina D. J Infect Public Health 2011.");
};

const dengue: Tool = (hub, el) => {
	const s = tv(hub, "dengue", () => ({ day: 4, ws: {} as Record<string, boolean>, sev: {} as Record<string, boolean>, dbd: "" }));
	const chart = el.createDiv("mp-bt-dgwrap"); const ctl = el.createDiv(); const out = el.createDiv();
	const temp = (d: number) => (d <= 3 ? 39.4 : d <= 4 ? 39.4 - (d - 3) * 2.2 : 37.1);
	const ht = (d: number) => 40 + 9 * Math.exp(-(((d - 4.8) / 0.9) ** 2));
	const plt = (d: number) => 220 - 190 * Math.exp(-(((d - 5) / 1.2) ** 2)) - (d < 5 ? (5 - d) * 6 : 0);
	const draw = () => {
		chart.empty();
		const W = 600, H = 250, x0 = 70, x1 = 590; const X = (d: number) => x0 + ((d - 1) / 7) * (x1 - x0);
		const sv = svg(chart, W, H, "mp-bt-dg");
		const ph: [number, number, string, string][] = [[1, 3.5, "Febris", "is-f"], [3.5, 6.5, "Kritis", "is-k"], [6.5, 8, "Pemulihan", "is-r"]];
		for (const [a, b, t, c] of ph) { S("rect", { x: X(a), y: 8, width: X(b) - X(a), height: 214, class: "mp-bt-dgph " + c }, sv); txt(sv, (X(a) + X(b)) / 2, 22, t, { "text-anchor": "middle", class: "mp-bt-dgpt" }); }
		const row = (y: number, h: number, lab: string, f: (d: number) => number, lo: number, hi: number, cls: string) => {
			txt(sv, 8, y + h / 2 + 4, lab, { class: "mp-bt-dgl" });
			let d = ""; for (let i = 0; i <= 140; i++) { const dd = 1 + (i / 140) * 7; const v = f(dd); d += (i ? " L " : "M ") + X(dd).toFixed(1) + " " + (y + h - ((v - lo) / (hi - lo)) * h).toFixed(1); }
			S("path", { d, class: "mp-bt-dgline " + cls }, sv);
			const v = f(s.day); S("circle", { cx: X(s.day), cy: y + h - ((v - lo) / (hi - lo)) * h, r: 5, class: "mp-bt-dgdot " + cls }, sv);
		};
		row(32, 50, "Suhu", temp, 36.5, 40, "is-t"); row(96, 50, "Ht", ht, 38, 50, "is-h"); row(160, 50, "Trombosit", plt, 0, 260, "is-p");
		S("line", { x1: X(s.day), x2: X(s.day), y1: 8, y2: 222, class: "mp-bt-dgcur" }, sv);
		for (let dd = 1; dd <= 8; dd++) txt(sv, X(dd), 240, `H${dd}`, { "text-anchor": "middle", class: "mp-bt-axl" });
	};
	slider(ctl, { label: "Hari sakit", v: s.day, min: 1, max: 8, unit: "", fmt: (v) => `Hari ke-${v}`, on: (v) => { s.day = v; keep(hub); draw(); res(); } });
	const res = () => {
		out.empty();
		const PH: Record<string, [Tone, string, string[]]> = {
			f: ["amber", "Fase febris (hari 1–3)", ["Demam tinggi mendadak, nyeri kepala & retro-orbita, mialgia/artralgia, ruam, uji tourniquet (+).", "NS1 positif pada hari 1–3 (s.d. 5); trombosit mulai turun.", "Parasetamol (hindari aspirin/OAINS), minum cukup, pantau tanda bahaya tiap hari."]],
			k: ["red", "Fase kritis (± hari 3–6, saat demam turun)", ["Kebocoran plasma 24–48 jam: hematokrit naik ≥ 20%, trombosit turun cepat, efusi pleura/asites.", "Risiko syok — demam turun **bukan** tanda sembuh!", "Pantau TTV, diuresis (≥ 0,5 mL/kg/jam) & Ht tiap 4–6 jam; cairan kristaloid sesuai protokol bila ada tanda bahaya."]],
			r: ["green", "Fase pemulihan (± hari 6–8)", ["Reabsorpsi cairan: nafsu makan membaik, diuresis meningkat, bradikardia, ruam konvalesen.", "Kurangi/hentikan cairan IV — risiko overload & edema paru.", "Trombosit naik kembali."]],
		};
		const p = s.day <= 3 ? PH.f : s.day <= 6 ? PH.k : PH.r;
		verdict(out, p[0], p[1], p[2], "🦟");
		const w = sec(out, "Tanda bahaya (warning signs)", "WHO 2009");
		checks(w, [["nyeri", "Nyeri perut / nyeri tekan abdomen"], ["muntah", "Muntah persisten"], ["cairan", "Akumulasi cairan klinis (asites, efusi pleura)"], ["mukosa", "Perdarahan mukosa (gusi, hidung, saluran cerna)"], ["letargi", "Letargi / gelisah"], ["hepar", "Pembesaran hati > 2 cm"], ["lab", "Ht meningkat bersamaan trombosit turun cepat"]], s.ws, () => { keep(hub); res(); });
		const w2 = sec(out, "Kriteria dengue berat");
		checks(w2, [["syok", "Kebocoran plasma berat: syok (DSS) / cairan dengan distres napas"], ["perd", "Perdarahan berat (klinis)"], ["organ", "Gangguan organ berat: AST/ALT ≥ 1000, penurunan kesadaran, gangguan jantung/organ lain"]], s.sev, () => { keep(hub); res(); });
		const nw = Object.values(s.ws).filter(Boolean).length, ns = Object.values(s.sev).filter(Boolean).length;
		verdict(out, ns ? "red" : nw ? "amber" : "green", ns ? "Dengue berat" : nw ? "Dengue dengan tanda bahaya" : "Dengue tanpa tanda bahaya", ns ? ["Rawat intensif, resusitasi cairan sesuai protokol syok, pantau ketat."] : nw ? ["**Rawat inap**, cairan IV kristaloid sesuai protokol, pantau Ht & diuresis."] : ["Dapat rawat jalan bila bisa minum cukup & kontrol harian; edukasi tanda bahaya."], "📋");
		const d3 = sec(out, "Derajat DBD (WHO SEARO 2011)", "dipakai luas di Indonesia");
		chips(d3, [["1", "I · demam + uji tourniquet (+)"], ["2", "II · + perdarahan spontan"], ["3", "III · kegagalan sirkulasi"], ["4", "IV · syok berat"]], s.dbd, (v) => { s.dbd = v; keep(hub); res(); }, "is-wrap");
		if (s.dbd) verdict(out, +s.dbd >= 3 ? "red" : "amber", `DBD derajat ${["", "I", "II", "III", "IV"][+s.dbd]}${+s.dbd >= 3 ? " — sindrom syok dengue (SSD)" : ""}`, [+s.dbd === 3 ? "Nadi cepat & lemah, tekanan nadi ≤ 20 mmHg, hipotensi, akral dingin, gelisah." : +s.dbd === 4 ? "Nadi tak teraba, tekanan darah tak terukur — resusitasi segera." : "Kriteria DBD: demam 2–7 hari + manifestasi perdarahan + trombosit ≤ 100.000/µL + bukti kebocoran plasma."]);
		const a = out.createDiv("mp-bt-acts"); btn(a, "Protokol cairan DBD →", () => hub.navigate("medtools"), "is-sm"); btn(a, "Penyakit tropis →", () => hub.navigate("mtropis"), "is-sm");
		dzLinks(hub, out, ["dengue"]);
	};
	draw(); res();
	srcLine(el, "WHO Dengue Guidelines 2009; WHO SEARO Comprehensive Guidelines DF/DHF 2011; Kemenkes PNPK Infeksi Dengue Dewasa 2020.");
};

const HJ: [string, string, string][] = [["seg", "Neutrofil segmen", "#2563eb"], ["bat", "Neutrofil batang", "#7c3aed"], ["lim", "Limfosit", "#16a34a"], ["mon", "Monosit", "#f59e0b"], ["eos", "Eosinofil", "#ef4444"], ["bas", "Basofil", "#64748b"]];
const HJP: Record<string, Record<string, number>> = { Normal: { wbc: 7.5, seg: 60, bat: 3, lim: 30, mon: 5, eos: 2, bas: 0 }, Bakteri: { wbc: 16.8, seg: 80, bat: 9, lim: 7, mon: 4, eos: 0, bas: 0 }, Virus: { wbc: 5.2, seg: 38, bat: 1, lim: 52, mon: 7, eos: 2, bas: 0 }, Cacing: { wbc: 9.4, seg: 52, bat: 2, lim: 28, mon: 4, eos: 14, bas: 0 }, Dengue: { wbc: 2.8, seg: 40, bat: 1, lim: 50, mon: 8, eos: 1, bas: 0 }, Tifoid: { wbc: 4.1, seg: 55, bat: 3, lim: 38, mon: 4, eos: 0, bas: 0 } };
const hitjenis: Tool = (hub, el) => {
	const s = tv(hub, "hitjenis", () => ({ ...HJP.Bakteri }));
	const pr = el.createDiv("mp-bt-acts"); pr.createSpan({ cls: "mp-bt-fl", text: "Contoh:" });
	for (const k of Object.keys(HJP)) btn(pr, k, () => { Object.assign(s, HJP[k]); keep(hub); build(); }, "is-sm");
	const box = el.createDiv("mp-bt-numgrid"); const out = el.createDiv();
	const build = () => {
		box.empty();
		numIn(box, "Leukosit total", s.wbc, (v) => { s.wbc = v; keep(hub); res(); }, "×10³/µL");
		for (const [k, t] of HJ) numIn(box, t, s[k], (v) => { s[k] = v; keep(hub); res(); }, "%");
		res();
	};
	const res = () => {
		out.empty();
		const sum = HJ.reduce((a, [k]) => a + (Number.isFinite(s[k]) ? s[k] : 0), 0);
		const bar = out.createDiv("mp-bt-stack");
		for (const [k, t, c] of HJ) { const v = Number.isFinite(s[k]) ? s[k] : 0; if (v <= 0) continue; const seg = bar.createDiv("mp-bt-stseg"); seg.style.width = `${(v / Math.max(100, sum)) * 100}%`; seg.style.background = c; seg.setAttr("title", `${t} ${v}%`); if (v >= 7) seg.setText(`${v}%`); }
		const lg = out.createDiv("mp-bt-legend is-hj"); for (const [, t, c] of HJ) { const x = lg.createSpan({ text: t }); x.style.setProperty("--c", c); }
		if (Math.abs(sum - 100) > 2) verdict(out, "amber", `Jumlah persentase ${fmt(sum, 0)}% (harus ± 100%)`, ["Periksa kembali isian hitung jenis."]);
		const W = s.wbc * 1000; const abs = (k: string) => (W * (Number.isFinite(s[k]) ? s[k] : 0)) / 100;
		const anc = abs("seg") + abs("bat"), alc = abs("lim"), amc = abs("mon"), aec = abs("eos"), abc = abs("bas"); const nlr = alc > 0 ? anc / alc : NaN;
		const g = out.createDiv("mp-bt-absgrid");
		const cell = (l: string, v: number, ok: boolean, u = "/µL") => { const c = g.createDiv("mp-bt-abs" + (ok ? "" : " is-bad")); c.createDiv({ cls: "mp-bt-absl", text: l }); c.createDiv({ cls: "mp-bt-absv", text: Number.isFinite(v) ? fmt(v, u ? 0 : 1) : "–" }); if (u) c.createDiv({ cls: "mp-bt-absu", text: u }); };
		cell("Leukosit", W, W >= 4000 && W <= 11000); cell("ANC (neutrofil)", anc, anc >= 1500 && anc <= 7500); cell("Limfosit", alc, alc >= 1000 && alc <= 4000); cell("Monosit", amc, amc <= 1000); cell("Eosinofil", aec, aec <= 500); cell("Rasio N/L", nlr, nlr >= 1 && nlr <= 3, "");
		const L: string[] = [];
		if (W > 11000) L.push("**Leukositosis**."); if (W < 4000) L.push("**Leukopenia** — pikirkan infeksi virus (dengue), tifoid, sepsis berat, obat, kelainan sumsum tulang.");
		if (anc < 500) L.push("**Neutropenia berat** (< 500) — risiko infeksi tinggi; demam = kegawatan (febrile neutropenia)."); else if (anc < 1000) L.push("**Neutropenia sedang** (500–999)."); else if (anc < 1500) L.push("**Neutropenia ringan** (1.000–1.499)."); else if (anc > 7500) L.push("**Neutrofilia** — infeksi bakteri, stres/inflamasi, kortikosteroid.");
		if ((s.bat ?? 0) > 5) L.push("**Shift to the left** (batang > 5%) — infeksi bakteri akut/sepsis.");
		if (alc > 4000) L.push("**Limfositosis** — infeksi virus (EBV, CMV), pertusis, TB; lansia: curigai CLL."); else if (alc < 1000) L.push("**Limfopenia** — HIV, kortikosteroid, sepsis, malnutrisi, infeksi virus berat.");
		if (aec > 500) L.push(aec > 1500 ? "**Hipereosinofilia** (> 1.500) — evaluasi lanjut (parasit berat, reaksi obat/DRESS, sindrom hipereosinofilia)." : "**Eosinofilia** — alergi/atopi, infeksi cacing, reaksi obat.");
		if (amc > 1000) L.push("**Monositosis** — TB, endokarditis, fase pemulihan infeksi, keganasan hematologi.");
		if (abc > 200) L.push("**Basofilia** — jarang; pikirkan CML/mieloproliferatif.");
		if (Number.isFinite(nlr) && nlr > 3) L.push(`Rasio N/L ${fmt(nlr, 1)} (> 3) — petunjuk kasar ke arah infeksi bakteri/inflamasi sistemik.`);
		verdict(out, L.length ? "amber" : "green", L.length ? "Interpretasi" : "Hitung jenis dalam batas normal (dewasa)", L.length ? L : ["Tidak ada kelainan bermakna."], "🔬");
		note(out, "Nilai rujukan anak berbeda — pada anak < 4–5 tahun limfosit lebih dominan. Selalu tafsirkan bersama klinis & apusan darah tepi.");
		dzLinks(hub, out, ["sepsis", "dengue", "tifoid", "askariasis", "leukemia"]);
	};
	build();
	srcLine(el, "Bain BJ. Blood Cells, 6th ed.; Hoffbrand's Essential Haematology.");
};

// ============================================================ BEDAH
const ALV: TItem[] = [{ k: "m", t: "Migrasi nyeri ke kanan bawah", pts: 1 }, { k: "a", t: "Anoreksia", pts: 1 }, { k: "n", t: "Mual / muntah", pts: 1 }, { k: "t", t: "Nyeri tekan kuadran kanan bawah", pts: 2 }, { k: "r", t: "Nyeri lepas (rebound)", pts: 1 }, { k: "e", t: "Suhu ≥ 37,3 °C", pts: 1 }, { k: "l", t: "Leukositosis > 10.000/µL", pts: 2 }, { k: "s", t: "Shift to the left (neutrofil > 75%)", pts: 1 }];
const alvarado: Tool = (hub, el) => {
	const s = tv(hub, "alvarado", () => ({ st: {} as Record<string, boolean> }));
	const wrap = el.createDiv("mp-bt-alvwrap"); const art = wrap.createDiv("mp-bt-alvart"); const box = wrap.createDiv("mp-grow");
	tiles(box, ALV, s.st, () => { keep(hub); res(); });
	const out = el.createDiv();
	const res = () => {
		art.empty(); const sv = svg(art, 200, 230, "mp-bt-alv");
		S("path", { d: "M 30 10 Q 22 110 36 170 Q 50 222 100 228 Q 150 222 164 170 Q 178 110 170 10 Z", class: "mp-bt-abbody" }, sv);
		S("circle", { cx: 100, cy: 110, r: 4, class: "mp-bt-abumb" }, sv);
		S("line", { x1: 100, y1: 110, x2: 40, y2: 168, class: "mp-bt-alvline" }, sv); S("circle", { cx: 40, cy: 168, r: 4, class: "mp-bt-asis" }, sv); txt(sv, 40, 186, "SIAS", { "text-anchor": "middle", class: "mp-bt-abmini" });
		const mx = 40 + (100 - 40) / 3, my = 168 - (168 - 110) / 3;
		S("circle", { cx: mx, cy: my, r: 16, class: "mp-bt-mcbr" + (s.st.t ? " is-on" : "") }, sv); S("circle", { cx: mx, cy: my, r: 6, class: "mp-bt-mcb" }, sv);
		txt(sv, mx + 22, my + 30, "McBurney", { class: "mp-bt-abmini" });
		if (s.st.m) { S("path", { d: `M 100 60 Q 110 90 ${mx + 8} ${my - 10}`, class: "mp-bt-migr" }, sv); S("circle", { cx: 100, cy: 60, r: 5, class: "mp-bt-epi" }, sv); }
		out.empty(); const n = tileSum(ALV, s.st);
		const [tone, t, d]: [Tone, string, string[]] = n <= 4 ? ["green", "Kemungkinan kecil apendisitis", ["Pertimbangkan diagnosis lain; boleh pulang dengan edukasi tanda bahaya & kontrol ulang 12–24 jam."]] : n <= 6 ? ["amber", "Mungkin apendisitis (equivocal)", ["Observasi aktif, ulangi pemeriksaan 6–12 jam; USG abdomen (CT bila tersedia)."]] : n <= 8 ? ["red", "Kemungkinan besar apendisitis", ["Konsultasi bedah; puasa, infus, analgetik, antibiotik praoperasi."]] : ["red", "Sangat mungkin apendisitis", ["Apendektomi — rujuk/konsul bedah segera."]];
		const r = out.createDiv("mp-bt-resrow"); ring(r, String(n), n / 10, tone, "Skor Alvarado", "0–10"); verdict(r.createDiv("mp-grow"), tone, t, d);
		const sg = sec(out, "Tanda klinis pendukung");
		const u = sg.createEl("ul", { cls: "mp-bt-vu" }); ["**Rovsing** — tekan kiri bawah, nyeri di kanan bawah.", "**Blumberg** — nyeri lepas tekan.", "**Psoas** — nyeri saat ekstensi pinggul kanan (apendiks retrosekal).", "**Obturator** — nyeri saat rotasi interna pinggul fleksi (apendiks pelvik).", "Wanita usia subur: **tes kehamilan** untuk menyingkirkan KET."].forEach((x) => rich(u.createEl("li"), x));
		dzLinks(hub, out, ["apendisitis", "abses-apendiks", "kehamilan-ektopik", "torsi-ruptur-kista"]);
	};
	res();
	srcLine(el, "Alvarado A. Ann Emerg Med 1986; WSES Jerusalem Guidelines for acute appendicitis 2020.");
};

const HK: [string, string, Tone, string[]][] = [
	["rep", "Reponibel", "green", ["Isi hernia dapat keluar-masuk: muncul saat berdiri/mengejan, masuk saat berbaring atau didorong.", "Tidak ada keluhan obstruksi.", "Operasi elektif (herniorafi/hernioplasti)."]],
	["irep", "Ireponibel", "amber", ["Isi tidak dapat dimasukkan kembali (perlekatan), tetapi **tanpa** gangguan pasase & vaskularisasi.", "Operasi terencana lebih cepat."]],
	["ink", "Inkarserata", "red", ["Isi terjepit → **gangguan pasase usus**: mual, muntah, perut kembung, tidak flatus/BAB.", "Pasang NGT, infus, puasa — operasi segera (cito)."]],
	["str", "Strangulata", "red", ["Jepitan mengganggu **vaskularisasi** → iskemia hingga nekrosis usus.", "Nyeri hebat, benjolan merah-tegang, demam, takikardia, tanda peritonitis.", "OPERASI DARURAT; jangan direposisi paksa."]],
];
function herniaArt(host: HTMLElement, k: string) {
	host.empty(); const sv = svg(host, 300, 200, "mp-bt-her");
	S("rect", { x: 0, y: 70, width: 120, height: 26, class: "mp-bt-wall" }, sv); S("rect", { x: 180, y: 70, width: 120, height: 26, class: "mp-bt-wall" }, sv);
	txt(sv, 8, 14, "Rongga abdomen", { class: "mp-bt-abmini" }); txt(sv, 8, 112, "Dinding perut", { class: "mp-bt-abmini" }); txt(sv, 214, 176, "Kantong hernia", { class: "mp-bt-abmini" });
	S("path", { d: "M 120 96 Q 100 170 150 186 Q 200 170 180 96", class: "mp-bt-sacw" }, sv);
	const col = k === "str" ? "is-dead" : k === "ink" ? "is-tight" : "";
	S("path", { d: "M 60 40 Q 110 30 140 70 Q 108 130 150 156 Q 192 130 160 70 Q 190 30 240 40", class: "mp-bt-bowel " + col }, sv);
	if (k === "ink" || k === "str") { S("circle", { cx: 50, cy: 38, r: 18, class: "mp-bt-dil" }, sv); S("circle", { cx: 250, cy: 38, r: 8, class: "mp-bt-dil is-col" }, sv); S("path", { d: "M 132 76 L 168 76", class: "mp-bt-pinch" }, sv); }
	if (k === "rep") { S("path", { d: "M 150 150 L 150 92", class: "mp-bt-arrow" }, sv); S("path", { d: "M 142 102 L 150 90 L 158 102", class: "mp-bt-arrow" }, sv); }
	if (k === "irep") for (const [x, y] of [[124, 126], [176, 126], [150, 172]]) S("path", { d: `M ${x - 6} ${y} q 3 -6 6 0 q 3 6 6 0`, class: "mp-bt-adh" }, sv);
	if (k === "str") S("circle", { cx: 150, cy: 140, r: 34, class: "mp-bt-glow" }, sv);
}
const hernia: Tool = (hub, el) => {
	const s = tv(hub, "hernia", () => ({ k: "ink", test: "ziemann", r: "II" }));
	const a = sec(el, "Keadaan hernia");
	const art = a.createDiv("mp-bt-herart"); const ka = a.createDiv();
	const drawK = () => { herniaArt(art, s.k); ka.empty(); const h = HK.find((x) => x[0] === s.k)!; verdict(ka, h[2], h[1], h[3], "🫄"); };
	chips(a, HK.map(([k, t]) => [k, t] as [string, string]), s.k, (v) => { s.k = v; keep(hub); drawK(); }, "is-wrap");
	a.appendChild(art); a.appendChild(ka);
	const b = sec(el, "Lateralis, medialis atau femoralis?", "simulasi uji klinis");
	const tb = b.createDiv(); const dg = b.createDiv("mp-bt-ingwrap"); const rb = b.createDiv();
	const RES: Record<string, [string, string][]> = { finger: [["ujung", "Impuls di ujung jari"], ["sisi", "Impuls di sisi (pulpa) jari"]], ziemann: [["II", "Impuls di jari II (telunjuk)"], ["III", "Impuls di jari III (tengah)"], ["IV", "Impuls di jari IV (manis)"]], thumb: [["tidak", "Benjolan TIDAK keluar"], ["keluar", "Benjolan tetap keluar"]] };
	const TYPE = (): "lat" | "med" | "fem" => (s.test === "finger" ? (s.r === "ujung" ? "lat" : "med") : s.test === "ziemann" ? (s.r === "II" ? "lat" : s.r === "III" ? "med" : "fem") : s.r === "tidak" ? "lat" : "med");
	const drawT = () => {
		tb.empty();
		chips(tb, [["finger", "Finger test"], ["ziemann", "Ziemann test"], ["thumb", "Thumb test"]], s.test, (v) => { s.test = v; s.r = RES[v][0][0]; keep(hub); drawT(); }, "is-tabs");
		tb.createDiv({ cls: "mp-bt-howto", text: s.test === "finger" ? "Jari kelingking/telunjuk dimasukkan menyusuri kanalis inguinalis lewat skrotum, pasien diminta mengejan/batuk." : s.test === "ziemann" ? "Telunjuk di anulus internus, jari tengah di anulus eksternus (trigonum Hesselbach), jari manis di fossa ovalis (femoral); pasien mengejan." : "Ibu jari menekan anulus internus (± 1,5 cm di atas pertengahan lig. inguinal), pasien mengejan/batuk." });
		field(tb, "Hasil", RES[s.test], s.r, (v) => { s.r = v; keep(hub); drawT(); });
		const t = TYPE();
		dg.empty(); const sv = svg(dg, 300, 190, "mp-bt-ing");
		S("line", { x1: 30, y1: 40, x2: 270, y2: 150, class: "mp-bt-ligl" }, sv); txt(sv, 36, 30, "SIAS", { class: "mp-bt-abmini" }); txt(sv, 272, 166, "Tuberkulum pubikum", { "text-anchor": "end", class: "mp-bt-abmini" }); txt(sv, 120, 116, "Lig. inguinal", { class: "mp-bt-abmini", transform: "rotate(24 120 116)" });
		S("line", { x1: 150, y1: 8, x2: 158, y2: 100, class: "mp-bt-epig" }, sv); txt(sv, 162, 14, "a./v. epigastrika inferior", { class: "mp-bt-abmini" });
		S("path", { d: "M 160 50 L 250 140 L 166 104 Z", class: "mp-bt-hess" + (t === "med" ? " is-on" : "") }, sv); txt(sv, 196, 92, "Hesselbach", { class: "mp-bt-abmini" });
		S("circle", { cx: 120, cy: 70, r: 12, class: "mp-bt-anul" + (t === "lat" ? " is-on" : "") }, sv); txt(sv, 82, 62, "Anulus internus", { class: "mp-bt-abmini", "text-anchor": "end" });
		S("circle", { cx: 222, cy: 124, r: 9, class: "mp-bt-anul is-ext" }, sv);
		S("ellipse", { cx: 196, cy: 152, rx: 12, ry: 8, class: "mp-bt-fem" + (t === "fem" ? " is-on" : "") }, sv); txt(sv, 150, 184, "Kanalis femoralis", { class: "mp-bt-abmini", "text-anchor": "end" });
		if (t === "lat") S("path", { d: "M 120 70 Q 170 100 222 124 Q 238 150 236 182", class: "mp-bt-herpath" }, sv);
		else if (t === "med") S("path", { d: "M 196 96 Q 210 120 214 150", class: "mp-bt-herpath" }, sv);
		else S("path", { d: "M 196 152 Q 198 170 196 186", class: "mp-bt-herpath" }, sv);
		rb.empty();
		const INFO = { lat: ["Hernia inguinalis LATERALIS (indirek)", ["Melalui anulus internus, **lateral** dari a. epigastrika inferior, menyusuri kanalis inguinalis — dapat turun ke skrotum.", "Tersering pada anak & dewasa muda (prosesus vaginalis terbuka)."]], med: ["Hernia inguinalis MEDIALIS (direk)", ["Menonjol langsung melalui **trigonum Hesselbach**, medial dari a. epigastrika inferior; jarang ke skrotum.", "Lansia, peningkatan tekanan intra-abdomen (batuk kronik, BPH, konstipasi)."]], fem: ["Hernia FEMORALIS", ["Di **bawah** ligamentum inguinal, melalui kanalis femoralis.", "Lebih sering pada wanita; risiko inkarserasi/strangulasi tinggi → operasi segera."]] } as const;
		const inf = INFO[t]; verdict(rb, t === "fem" ? "red" : "violet", inf[0], [...inf[1]], "🧭");
		dzLinks(hub, rb, ["hernia-inguinal", "hernia-umbilikalis", "ileus-obstruksi"]);
	};
	drawK(); drawT();
	srcLine(el, "Schwartz's Principles of Surgery 11th ed.; Sjamsuhidajat-de Jong Buku Ajar Ilmu Bedah.");
};

const JAHIT: Record<string, [string, string, string, string, string]> = {
	wajah: ["Wajah", "5-0 atau 6-0", "Nilon/polipropilen monofilamen", "3–5 hari", "Tepi & jarak jahitan 1–2 mm; subkutis absorbable 5-0 bila dalam. Bibir: tepatkan vermilion border lebih dulu."],
	kepala: ["Kulit kepala", "3-0 atau 4-0 (atau stapler)", "Nilon", "7–10 hari", "Perdarahan banyak — jahit menembus galea bila robek; periksa fraktur tengkorak di dasar luka."],
	leher: ["Leher", "4-0 atau 5-0", "Nilon", "5–7 hari", "Luka di zona leher yang menembus platisma → rujuk (risiko cedera vaskular/aerodigestif)."],
	badan: ["Dada & perut", "3-0 atau 4-0", "Nilon", "7–10 hari", "Luka tusuk dada/perut: nilai penetrasi rongga — jangan hanya dijahit."],
	punggung: ["Punggung", "3-0 atau 4-0", "Nilon", "10–14 hari", "Tegangan kulit tinggi — pertimbangkan jahitan subkutis/dermal."],
	lengan: ["Lengan", "4-0", "Nilon", "7–10 hari", "Periksa fungsi motorik, sensorik & pulsasi distal."],
	tangan: ["Tangan & jari", "4-0 atau 5-0", "Nilon", "7–10 hari (10–14 di atas sendi)", "Uji tendon fleksor/ekstensor & saraf digital (diskriminasi 2 titik) sebelum menjahit; blok digital untuk anestesi."],
	tungkai: ["Tungkai", "3-0 atau 4-0", "Nilon", "10–14 hari", "Sirkulasi tungkai lebih lambat — penyembuhan lebih lama, elevasi tungkai."],
	kaki: ["Kaki & telapak", "3-0 atau 4-0", "Nilon", "10–14 hari", "Telapak kaki tebal & menahan beban — jahitan lebih kuat, kurangi tumpuan."],
	sendi: ["Di atas sendi", "3-0 atau 4-0", "Nilon", "10–14 hari", "Imobilisasi/bidai sementara agar luka tidak tertarik."],
	mukosa: ["Mukosa mulut & lidah", "4-0 atau 5-0", "Absorbable (poliglaktin/catgut kromik)", "Tidak perlu dilepas", "Luka < 1–2 cm tanpa celah sering sembuh sendiri; kumur antiseptik."],
};
const jahit: Tool = (hub, el) => {
	const s = tv(hub, "jahit", () => ({ k: "wajah", bb: 60 }));
	const wrap = el.createDiv("mp-bt-bodywrap"); const art = wrap.createDiv("mp-bt-bodyart"); const info = wrap.createDiv("mp-bt-bodyinfo");
	const sv = svg(art, 200, 330, "mp-bt-bmap");
	const R: [string, string, Record<string, number | string>][] = [
		["kepala", "path", { d: "M 76 26 Q 100 2 124 26 L 120 34 Q 100 22 80 34 Z" }], ["wajah", "ellipse", { cx: 100, cy: 44, rx: 22, ry: 24 }], ["mukosa", "ellipse", { cx: 100, cy: 56, rx: 7, ry: 4 }],
		["leher", "rect", { x: 90, y: 68, width: 20, height: 14, rx: 4 }], ["badan", "rect", { x: 64, y: 84, width: 72, height: 96, rx: 18 }],
		["lengan", "path", { d: "M 62 90 Q 44 96 38 132 L 30 178 L 44 182 L 54 138 Q 60 112 66 104 Z M 138 90 Q 156 96 162 132 L 170 178 L 156 182 L 146 138 Q 140 112 134 104 Z" }],
		["tangan", "path", { d: "M 26 182 L 46 184 L 44 206 Q 34 212 26 204 Z M 154 184 L 174 182 L 174 204 Q 166 212 156 206 Z" }],
		["sendi", "path", { d: "M 34 150 a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 Z M 154 150 a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 Z M 74 258 a 7 7 0 1 0 14 0 a 7 7 0 1 0 -14 0 Z M 112 258 a 7 7 0 1 0 14 0 a 7 7 0 1 0 -14 0 Z" }],
		["tungkai", "path", { d: "M 68 182 L 98 182 L 94 300 L 76 300 Z M 102 182 L 132 182 L 124 300 L 106 300 Z" }],
		["kaki", "path", { d: "M 74 302 L 96 302 L 98 320 L 66 320 Z M 104 302 L 126 302 L 134 320 L 102 320 Z" }],
	];
	const els: Record<string, SVGElement> = {};
	for (const [k, tag, at] of R) { const e = S(tag, { ...at, class: "mp-bt-zone", tabindex: 0, role: "button", "aria-label": JAHIT[k][0] }, sv); e.addEventListener("click", (ev) => { ev.stopPropagation(); s.k = k; keep(hub); draw(); }); els[k] = e; }
	const pb = art.createEl("button", { cls: "mp-bt-btn is-sm", text: "Punggung" }); pb.onclick = () => { s.k = "punggung"; keep(hub); draw(); };
	const draw = () => {
		for (const [k, e] of Object.entries(els)) e.toggleClass("is-on", k === s.k); pb.toggleClass("is-on", s.k === "punggung");
		const [t, size, mat, lepas, tip] = JAHIT[s.k]; info.empty();
		info.createDiv({ cls: "mp-bt-abt", text: t });
		const g = info.createDiv("mp-bt-sut");
		const c = (ic: string, l: string, v: string) => { const x = g.createDiv("mp-bt-sutc"); x.createDiv({ cls: "mp-bt-suti", text: ic }); x.createDiv({ cls: "mp-bt-sutl", text: l }); x.createDiv({ cls: "mp-bt-sutv", text: v }); };
		c("🧵", "Ukuran benang", size); c("🧶", "Jenis", mat); c("📅", "Lepas jahitan", lepas);
		rich(info.createDiv({ cls: "mp-bt-cardd" }), tip);
	};
	draw();
	const lc = sec(el, "Batas aman lidokain", "anestesi infiltrasi");
	const lr = lc.createDiv(); const lo = lc.createDiv();
	const paint = () => { lo.empty(); const a = (s.bb * 4.5) / 10, b = (s.bb * 7) / 10; const g = lo.createDiv("mp-bt-sut"); for (const [ic, l, v] of [["💉", "Lidokain 1% tanpa epinefrin", `maks ${fmt(Math.min(a, 30), 1)} mL`], ["💉", "Lidokain 1% + epinefrin", `maks ${fmt(Math.min(b, 50), 1)} mL`]] as [string, string, string][]) { const x = g.createDiv("mp-bt-sutc"); x.createDiv({ cls: "mp-bt-suti", text: ic }); x.createDiv({ cls: "mp-bt-sutl", text: l }); x.createDiv({ cls: "mp-bt-sutv", text: v }); } lo.createDiv({ cls: "mp-bt-src", text: "4,5 mg/kg (maks 300 mg) tanpa epinefrin · 7 mg/kg (maks 500 mg) dengan epinefrin · lidokain 1% = 10 mg/mL." }); };
	slider(lr, { label: "Berat badan", v: s.bb, min: 5, max: 100, unit: "kg", on: (v) => { s.bb = v; keep(hub); paint(); } });
	paint();
	note(el, "Jahit primer bila luka < 6–8 jam dan tidak terkontaminasi berat (wajah/kulit kepala hingga ± 12–24 jam). Luka gigitan & luka sangat kotor (kecuali wajah) → **penutupan tertunda**. Jangan lupa **profilaksis tetanus**.");
	dzLinks(hub, el, ["vulnus", "vulnus-penetratum"]);
	srcLine(el, "Tintinalli's Emergency Medicine 9th ed. — Wound management; Roberts & Hedges' Clinical Procedures.");
};

const tetanus: Tool = (hub, el) => {
	const s = tv(hub, "tetanus", () => ({ imun: "kurang", luka: "kotor", last: "5-10" }));
	const ctl = el.createDiv("mp-bt-ctl"); const out = el.createDiv();
	const draw = () => {
		ctl.empty();
		field(ctl, "Riwayat imunisasi tetanus", [["kurang", "Tidak tahu / < 3 dosis"], ["lengkap", "≥ 3 dosis"]], s.imun, (v) => { s.imun = v; keep(hub); draw(); });
		field(ctl, "Jenis luka", [["bersih", "Bersih & kecil"], ["kotor", "Kotor / rawan tetanus"]], s.luka, (v) => { s.luka = v; keep(hub); draw(); });
		if (s.imun === "lengkap") field(ctl, "Dosis terakhir", [["<5", "< 5 tahun"], ["5-10", "5–10 tahun"], [">10", "> 10 tahun"]], s.last, (v) => { s.last = v; keep(hub); draw(); });
		ctl.createDiv({ cls: "mp-bt-howto", text: "Luka rawan tetanus: terkontaminasi tanah/feses/saliva, luka tusuk, avulsi, remuk, luka bakar, frostbite, benda asing, atau ditangani > 6 jam." });
		out.empty();
		const td = s.imun === "kurang" ? true : s.luka === "bersih" ? s.last === ">10" : s.last !== "<5";
		const tig = s.imun === "kurang" && s.luka === "kotor";
		const g = out.createDiv("mp-bt-tet");
		const c = (on: boolean, t: string, d: string) => { const x = g.createDiv("mp-bt-tetc" + (on ? " is-on" : "")); x.createDiv({ cls: "mp-bt-teti", text: on ? "✅" : "—" }); x.createDiv({ cls: "mp-bt-tett", text: t }); x.createDiv({ cls: "mp-bt-tetd", text: on ? d : "tidak perlu" }); };
		c(td, "Vaksin Td / TT", s.imun === "kurang" ? "berikan sekarang & lengkapi seri (0, 1, 6 bulan)" : "1 dosis booster 0,5 mL IM");
		c(tig, "HTIG (imunoglobulin tetanus)", "250 IU IM di lokasi berbeda (500 IU bila luka sangat kotor/terlambat > 24 jam)");
		verdict(out, tig ? "red" : td ? "amber" : "green", tig ? "Td/TT + HTIG" : td ? "Berikan Td/TT" : "Tidak perlu profilaksis tambahan", ["Perawatan luka tetap utama: irigasi, debridemen jaringan mati, buang benda asing.", "Imunokompromais/HIV dengan luka kotor → pertimbangkan HTIG walau imunisasi lengkap.", "Anak < 7 tahun: gunakan vaksin sesuai jadwal (DPT/DT)."], "💉");
		const m = out.createDiv("mp-bt-tetm");
		const hd = m.createDiv("mp-bt-tetr is-h"); for (const h of ["Imunisasi", "Luka bersih kecil", "Luka lain"]) hd.createDiv({ text: h });
		const r1 = m.createDiv("mp-bt-tetr" + (s.imun === "kurang" ? " is-on" : "")); for (const t of ["Tidak tahu / < 3", "Td ✓ · HTIG ✗", "Td ✓ · HTIG ✓"]) r1.createDiv({ text: t });
		const r2 = m.createDiv("mp-bt-tetr" + (s.imun === "lengkap" ? " is-on" : "")); for (const t of ["≥ 3 dosis", "Td bila > 10 th · HTIG ✗", "Td bila > 5 th · HTIG ✗"]) r2.createDiv({ text: t });
		dzLinks(hub, out, ["tetanus", "vulnus", "luka-bakar-ringan"]);
	};
	draw();
	srcLine(el, "CDC Tetanus: Wound Management (2023); Kemenkes RI pedoman imunisasi; UK Green Book ch. 30.");
};

// ============================================================ INTEGUMEN
const TIN: Record<string, [string, string, string, string, string[], string[], string]> = {
	kapitis: ["Tinea kapitis", "Kulit kepala", "Bercak bersisik dengan rambut patah (gray patch), black dot, atau kerion (radang bernanah).", "KOH: spora ekto/endotriks · lampu Wood: hijau kebiruan (Microsporum)", ["Wajib OBAT ORAL: griseofulvin 20–25 mg/kg/hari (microsize) 6–8 minggu, atau terbinafin sesuai BB 4 minggu (Trichophyton)", "Sampo ketokonazol 2% / selenium sulfida 2–3×/minggu (mengurangi penularan)"], ["tinea-lain"], "ring"],
	barbae: ["Tinea barbae", "Janggut & kumis", "Papul/pustul folikular, plak meradang di area janggut.", "KOH dari rambut & kerokan", ["Antijamur oral (terbinafin/itrakonazol) 2–4 minggu + topikal"], ["tinea-lain"], "ring"],
	fasialis: ["Tinea fasialis", "Wajah", "Plak eritematosa anular, tepi aktif, bisa menyerupai dermatitis seboroik/LE; memburuk dengan steroid.", "KOH: hifa bersepta", ["Krim azol (mikonazol/ketokonazol 2%) 2×/hari 2–4 minggu", "Hentikan steroid topikal"], ["tinea"], "ring"],
	korporis: ["Tinea korporis", "Badan", "Plak anular/polisiklik dengan **tepi aktif** (papul/vesikel, skuama) dan **bagian tengah lebih tenang** (central healing); gatal.", "KOH 10–20%: hifa panjang bersepta", ["Krim azol 2×/hari atau terbinafin krim 1–2×/hari selama 2–4 minggu; lanjutkan 1–2 minggu setelah klinis sembuh", "Lesi luas/rekuren: terbinafin 250 mg/hari 2 minggu atau itrakonazol 100 mg/hari 2 minggu"], ["tinea"], "ring"],
	kruris: ["Tinea kruris", "Lipat paha", "Plak eritematosa kecokelatan berbatas tegas di lipat paha, tepi aktif, skrotum biasanya tidak terkena (beda dengan kandidosis).", "KOH: hifa bersepta", ["Krim azol 2×/hari 2–4 minggu, jaga area kering, celana longgar", "Obati juga tinea pedis bila ada (sumber reinfeksi)"], ["tinea"], "ring"],
	manus: ["Tinea manus", "Tangan", "Skuama difus telapak tangan, sering satu tangan + dua kaki (two feet–one hand).", "KOH dari skuama", ["Krim azol/terbinafin 4 minggu; sering perlu oral bila hiperkeratotik"], ["tinea-lain"], "ring"],
	pedis: ["Tinea pedis", "Kaki", "Maserasi & fisura sela jari (interdigital), skuama mokasin, atau vesikel di telapak.", "KOH dari skuama/atap vesikel", ["Krim azol/terbinafin 4 minggu; bedak antijamur", "Kaki kering, ganti kaus kaki, alas kaki di tempat umum"], ["tinea-lain"], "ring"],
	unguium: ["Tinea unguium (onikomikosis)", "Kuku", "Kuku menebal, rapuh, berubah warna kuning–keputihan, debris subungual.", "KOH/kultur kuku", ["Terbinafin 250 mg/hari: 6 minggu (kuku tangan), 12 minggu (kuku kaki)", "Itrakonazol pulse 200 mg 2×/hari 1 minggu/bulan (2 pulse tangan, 3 pulse kaki); pantau fungsi hati"], ["tinea-lain"], "nail"],
	pv: ["Pitiriasis versikolor (panu)", "Dada, punggung atas, leher", "Makula hipo/hiperpigmentasi dengan skuama halus (tanda **kerokan kuku/coup d'ongle** +); tidak meradang.", "KOH: spaghetti & meatballs · lampu Wood: kuning keemasan", ["Sampo ketokonazol 2%/selenium sulfida 2,5% dioles 10–15 menit, 1–2 minggu", "Lesi luas/rekuren: flukonazol atau itrakonazol oral; warna kulit pulih berbulan-bulan"], ["tinea"], "pv"],
	kandida: ["Kandidosis intertriginosa", "Lipatan (ketiak, bawah payudara, lipat paha)", "Eritema merah terang basah, maserasi, dengan **lesi satelit** (papul/pustul di sekitarnya).", "KOH: pseudohifa & blastospora", ["Krim nistatin/mikonazol 2×/hari 2 minggu", "Jaga lipatan kering; kendalikan diabetes & obesitas"], ["kandidosis-kutis"], "cand"],
};
function lesionArt(host: HTMLElement, kind: string) {
	host.empty(); const sv = svg(host, 160, 110, "mp-bt-lesion"); S("rect", { x: 0, y: 0, width: 160, height: 110, rx: 14, class: "mp-bt-skin" }, sv);
	if (kind === "ring") { S("ellipse", { cx: 80, cy: 55, rx: 52, ry: 38, class: "mp-bt-ringles" }, sv); S("ellipse", { cx: 80, cy: 55, rx: 40, ry: 27, class: "mp-bt-ringin" }, sv); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; S("circle", { cx: 80 + Math.cos(a) * 52, cy: 55 + Math.sin(a) * 38, r: 2.6, class: "mp-bt-papule" }, sv); } }
	else if (kind === "pv") for (const [x, y, r] of [[40, 40, 14], [70, 60, 18], [108, 38, 12], [118, 74, 15], [52, 82, 10]]) S("ellipse", { cx: x, cy: y, rx: r, ry: r * 0.8, class: "mp-bt-pvm" }, sv);
	else if (kind === "cand") { S("path", { d: "M 10 70 Q 80 30 150 70 L 150 110 L 10 110 Z", class: "mp-bt-candb" }, sv); for (const [x, y] of [[30, 50], [60, 36], [100, 34], [132, 50], [80, 26]]) S("circle", { cx: x, cy: y, r: 3.5, class: "mp-bt-pust" }, sv); }
	else { S("path", { d: "M 50 100 L 50 34 Q 50 14 80 14 Q 110 14 110 34 L 110 100 Z", class: "mp-bt-nail" }, sv); S("path", { d: "M 56 40 Q 80 30 104 40 L 104 70 Q 80 78 56 70 Z", class: "mp-bt-naily" }, sv); }
}
const tinea: Tool = (hub, el) => {
	const s = tv(hub, "tinea", () => ({ k: "korporis" }));
	const wrap = el.createDiv("mp-bt-bodywrap"); const art = wrap.createDiv("mp-bt-bodyart"); const info = wrap.createDiv("mp-bt-bodyinfo");
	const sv = svg(art, 200, 330, "mp-bt-bmap");
	const R: [string, string, Record<string, number | string>][] = [
		["kapitis", "path", { d: "M 74 30 Q 100 0 126 30 L 122 36 Q 100 24 78 36 Z" }], ["fasialis", "ellipse", { cx: 100, cy: 46, rx: 21, ry: 18 }], ["barbae", "path", { d: "M 82 58 Q 100 76 118 58 L 116 66 Q 100 82 84 66 Z" }],
		["pv", "path", { d: "M 70 84 L 130 84 L 130 112 L 70 112 Z" }], ["kandida", "path", { d: "M 62 88 L 70 88 L 70 104 L 62 102 Z M 130 88 L 138 88 L 138 102 L 130 104 Z" }],
		["korporis", "rect", { x: 70, y: 114, width: 60, height: 54, rx: 12 }], ["kruris", "path", { d: "M 76 170 L 124 170 L 112 190 L 100 184 L 88 190 Z" }],
		["manus", "path", { d: "M 26 182 L 46 184 L 44 206 Q 34 212 26 204 Z M 154 184 L 174 182 L 174 204 Q 166 212 156 206 Z" }],
		["pedis", "path", { d: "M 74 302 L 96 302 L 98 320 L 66 320 Z M 104 302 L 126 302 L 134 320 L 102 320 Z" }],
		["unguium", "path", { d: "M 66 318 L 72 318 L 72 324 L 66 324 Z M 128 318 L 134 318 L 134 324 L 128 324 Z M 28 206 L 34 206 L 34 212 L 28 212 Z" }],
	];
	S("path", { d: "M 62 90 Q 44 96 38 132 L 30 178 L 44 182 L 54 138 Q 60 112 66 104 Z M 138 90 Q 156 96 162 132 L 170 178 L 156 182 L 146 138 Q 140 112 134 104 Z M 68 182 L 98 182 L 94 300 L 76 300 Z M 102 182 L 132 182 L 124 300 L 106 300 Z M 90 68 L 110 68 L 110 82 L 90 82 Z", class: "mp-bt-sil" }, sv);
	const els: Record<string, SVGElement> = {};
	for (const [k, tag, at] of R) { const e = S(tag, { ...at, class: "mp-bt-zone", tabindex: 0, role: "button", "aria-label": TIN[k][0] }, sv); e.addEventListener("click", () => { s.k = k; keep(hub); draw(); }); els[k] = e; }
	const draw = () => {
		for (const [k, e] of Object.entries(els)) e.toggleClass("is-on", k === s.k);
		const [t, loc, ukk, lab, tx, dz, kind] = TIN[s.k]; info.empty();
		info.createDiv({ cls: "mp-bt-abt", text: t }); info.createDiv({ cls: "mp-bt-cards", text: loc });
		lesionArt(info.createDiv("mp-bt-lesw"), kind);
		rich(info.createDiv({ cls: "mp-bt-cardd" }), ukk);
		info.createDiv({ cls: "mp-bt-labline", text: "🔬 " + lab });
		const u = info.createEl("ul", { cls: "mp-bt-vu" }); tx.forEach((x) => rich(u.createEl("li"), x));
		dzLinks(hub, info, dz, "Materi");
	};
	draw();
	note(el, "Jangan memakai krim kombinasi steroid poten pada infeksi jamur — menyamarkan lesi (**tinea inkognito**) & memperluas infeksi.", "⚠️");
	srcLine(el, "PERDOSKI. Panduan Praktik Klinis Dokter Spesialis Dermatologi dan Venereologi 2017; Fitzpatrick's Dermatology.");
};

const SKAB_D: [string, string][] = [["sela jari tangan", "M 26 190 L 46 192 L 44 204 L 28 202 Z M 154 192 L 174 190 L 172 202 L 156 204 Z"], ["pergelangan tangan (fleksor)", "M 30 176 L 46 178 L 46 186 L 30 184 Z M 154 178 L 170 176 L 170 184 L 154 186 Z"], ["siku (ekstensor)", "M 34 144 a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 Z M 154 144 a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 Z"], ["lipat ketiak depan", "M 64 90 L 72 90 L 72 104 L 64 102 Z M 128 90 L 136 90 L 136 102 L 128 104 Z"], ["areola mammae", "M 82 104 a 5 5 0 1 0 10 0 a 5 5 0 1 0 -10 0 Z M 108 104 a 5 5 0 1 0 10 0 a 5 5 0 1 0 -10 0 Z"], ["umbilikus & perut bawah", "M 94 140 a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 Z M 80 152 L 120 152 L 120 166 L 80 166 Z"], ["genitalia & bokong", "M 90 172 L 110 172 L 106 188 L 94 188 Z"]];
const SKAB_B: [string, string][] = [["telapak tangan", "M 26 184 L 46 186 L 44 206 Q 34 212 26 204 Z M 154 186 L 174 184 L 174 204 Q 166 212 156 206 Z"], ["telapak kaki", "M 74 302 L 96 302 L 98 320 L 66 320 Z M 104 302 L 126 302 L 134 320 L 102 320 Z"], ["kepala & wajah", "M 78 44 a 22 24 0 1 0 44 0 a 22 24 0 1 0 -44 0 Z"]];
const skabies: Tool = (hub, el) => {
	const s = tv(hub, "skabies", () => ({ st: {} as Record<string, boolean>, bayi: false, dws: 3, anak: 2 }));
	const a = sec(el, "Empat tanda kardinal", "diagnosis bila ≥ 2");
	checks(a, [["pn", "Pruritus nokturna", "gatal hebat terutama malam hari"], ["grp", "Menyerang secara berkelompok", "keluarga, asrama, pondok pesantren"], ["kun", "Terowongan (kunikulus) di tempat predileksi", "garis putih/keabuan lurus/berkelok, papul/vesikel di ujungnya"], ["tng", "Ditemukan tungau Sarcoptes scabiei", "kerokan kulit/burrow ink test/dermoskopi"]], s.st, () => { keep(hub); res(); });
	const out = a.createDiv();
	const res = () => { out.empty(); const n = cnt(["pn", "grp", "kun", "tng"], s.st); verdict(out, n >= 2 ? "red" : "slate", n >= 2 ? "Diagnosis skabies" : "Belum memenuhi (≥ 2 dari 4)", n >= 2 ? ["Obati pasien **dan seluruh anggota keluarga/kontak serumah secara serentak**."] : [`${n}/4 tanda.`], "🐛"); };
	res();
	const b = sec(el, "Peta predileksi");
	chips(b, [["dws", "Dewasa"], ["bayi", "Bayi"]], s.bayi ? "bayi" : "dws", (v) => { s.bayi = v === "bayi"; keep(hub); map(); });
	const wrap = b.createDiv("mp-bt-bodywrap"); const art = wrap.createDiv("mp-bt-bodyart"); const lst = wrap.createDiv("mp-bt-bodyinfo");
	const map = () => {
		art.empty(); lst.empty(); const sv = svg(art, 200, 330, "mp-bt-bmap");
		S("path", { d: "M 78 44 a 22 24 0 1 0 44 0 a 22 24 0 1 0 -44 0 Z M 62 90 Q 44 96 38 132 L 30 178 L 44 182 L 54 138 Q 60 112 66 104 Z M 138 90 Q 156 96 162 132 L 170 178 L 156 182 L 146 138 Q 140 112 134 104 Z M 64 84 L 136 84 L 132 180 L 68 180 Z M 68 182 L 98 182 L 94 300 L 76 300 Z M 102 182 L 132 182 L 124 300 L 106 300 Z M 90 66 L 110 66 L 110 84 L 90 84 Z", class: "mp-bt-sil" }, sv);
		const zones = s.bayi ? [...SKAB_B, ...SKAB_D.slice(0, 3)] : SKAB_D;
		zones.forEach(([t, d], i) => { S("path", { d, class: "mp-bt-hot", style: `--i:${i}` }, sv); lst.createDiv({ cls: "mp-bt-hotl", text: "• " + t }); });
		lst.createDiv({ cls: "mp-bt-cards", text: s.bayi ? "Bayi & anak kecil: telapak tangan-kaki, kepala & wajah juga dapat terkena." : "Dewasa: kepala & wajah jarang terkena." });
	};
	map();
	const c = sec(el, "Tata laksana");
	const u = c.createEl("ul", { cls: "mp-bt-vu" });
	["**Permetrin 5% krim** (lini pertama, usia > 2 bulan): oles tipis seluruh tubuh dari leher ke bawah (bayi: termasuk kepala & wajah, hindari mata/mulut), diamkan **8–14 jam** (malam), lalu mandi; **ulangi 1 minggu** kemudian.", "**Salep 2-4** (asam salisilat 2% + sulfur presipitat 4%): 3 malam berturut-turut — alternatif murah, aman untuk bayi & ibu hamil.", "**Ivermektin oral** 200 µg/kg dosis tunggal, ulang 1–2 minggu — skabies krustosa/wabah (tidak untuk hamil & BB < 15 kg).", "Cuci pakaian, sprei & handuk dengan air panas; barang yang tak bisa dicuci disimpan dalam plastik tertutup ± 3 hari–1 minggu.", "Antihistamin untuk gatal; gatal pasca-skabies dapat menetap 2–4 minggu (bukan gagal terapi)."].forEach((x) => rich(u.createEl("li"), x));
	const est = c.createDiv("mp-bt-numgrid"); const eo = c.createDiv();
	const calc = () => { eo.empty(); const g = (s.dws * 30 + s.anak * 15) * 2; eo.createDiv({ cls: "mp-bt-addt", text: `Perkiraan permetrin 5% untuk 2 kali aplikasi: ± ${g} g ≈ ${Math.ceil(g / 30)} tube 30 g (dewasa ± 30 g, anak ± 15 g per aplikasi).` }); };
	numIn(est, "Anggota keluarga dewasa", s.dws, (v) => { s.dws = Number.isFinite(v) ? v : 0; keep(hub); calc(); }, "orang");
	numIn(est, "Anak", s.anak, (v) => { s.anak = Number.isFinite(v) ? v : 0; keep(hub); calc(); }, "orang");
	calc();
	const a2 = el.createDiv("mp-bt-acts"); btn(a2, "Racik salep 2-4 →", () => hub.navigate("mracik"), "is-sm");
	dzLinks(hub, el, ["skabies", "skabies-krustosa"]);
	srcLine(el, "PERDOSKI PPK 2017; Kemenkes Panduan Praktik Klinis di FKTP; WHO Scabies fact sheet.");
};

const NERVES: [string, string, number, number][] = [["aur", "N. aurikularis magnus", 112, 66], ["uln", "N. ulnaris (siku)", 152, 146], ["med", "N. medianus (pergelangan)", 162, 178], ["rad", "N. radialis kutaneus", 40, 170], ["per", "N. peroneus komunis (lutut lateral)", 80, 252], ["tib", "N. tibialis posterior (maleolus medial)", 116, 296]];
const kusta: Tool = (hub, el) => {
	const s = tv(hub, "kusta", () => ({ les: 3, nv: {} as Record<string, boolean>, bta: "neg", dist: "asim", sens: "jelas", card: {} as Record<string, boolean> }));
	const a = sec(el, "Tanda kardinal", "diagnosis kusta bila ≥ 1");
	checks(a, [["kb", "Bercak kulit mati rasa", "hipopigmentasi/eritema dengan hipoestesi/anestesi"], ["ks", "Penebalan saraf tepi + gangguan fungsi", "sensorik, motorik, atau otonom"], ["kbta", "BTA positif pada kerokan jaringan kulit"]], s.card, () => { keep(hub); res(); });
	const b = sec(el, "Klasifikasi PB / MB");
	const wrap = b.createDiv("mp-bt-bodywrap"); const art = wrap.createDiv("mp-bt-bodyart"); const ctl = wrap.createDiv("mp-bt-bodyinfo");
	const sv = svg(art, 200, 330, "mp-bt-bmap");
	S("path", { d: "M 78 44 a 22 24 0 1 0 44 0 a 22 24 0 1 0 -44 0 Z M 62 90 Q 44 96 38 132 L 30 178 L 44 182 L 54 138 Q 60 112 66 104 Z M 138 90 Q 156 96 162 132 L 170 178 L 156 182 L 146 138 Q 140 112 134 104 Z M 64 84 L 136 84 L 132 180 L 68 180 Z M 68 182 L 98 182 L 94 300 L 76 300 Z M 102 182 L 132 182 L 124 300 L 106 300 Z M 90 66 L 110 66 L 110 84 L 90 84 Z", class: "mp-bt-sil" }, sv);
	const lesG = S("g", {}, sv);
	const nvEl: Record<string, SVGElement> = {};
	for (const [k, t, x, y] of NERVES) { const c = S("circle", { cx: x, cy: y, r: 8, class: "mp-bt-nerve", tabindex: 0, role: "button", "aria-label": t }, sv); c.addEventListener("click", () => { s.nv[k] = !s.nv[k]; keep(hub); res(); }); nvEl[k] = c; }
	const LPOS: [number, number][] = [[92, 120], [116, 140], [84, 156], [110, 104], [46, 140], [150, 124], [86, 220], [118, 240], [100, 166], [76, 270], [124, 210], [58, 120], [144, 160], [96, 260], [110, 286]];
	const lc = ctl.createDiv("mp-bt-counter");
	const lv = lc.createDiv("mp-bt-cntv");
	const bt = lc.createDiv("mp-bt-cntb");
	btn(bt, "−", () => { s.les = Math.max(0, s.les - 1); keep(hub); res(); }, "is-sm"); btn(bt, "+", () => { s.les = Math.min(99, s.les + 1); keep(hub); res(); }, "is-sm is-pri"); btn(bt, "+5", () => { s.les = Math.min(99, s.les + 5); keep(hub); res(); }, "is-sm");
	ctl.createDiv({ cls: "mp-bt-howto", text: "Ketuk titik saraf di gambar bila menebal/nyeri/terganggu fungsinya." });
	field(ctl, "Distribusi lesi", [["asim", "Asimetris"], ["sim", "Simetris"]], s.dist, (v) => { s.dist = v; keep(hub); res(); });
	field(ctl, "Hilangnya rasa raba pada bercak", [["jelas", "Jelas"], ["kurang", "Kurang jelas"]], s.sens, (v) => { s.sens = v; keep(hub); res(); });
	field(ctl, "BTA (kerokan kulit)", [["neg", "Negatif / tidak diperiksa"], ["pos", "Positif"]], s.bta, (v) => { s.bta = v; keep(hub); res(); });
	const out = el.createDiv();
	const res = () => {
		while (lesG.firstChild) lesG.removeChild(lesG.firstChild); for (let i = 0; i < Math.min(s.les, LPOS.length); i++) S("ellipse", { cx: LPOS[i][0], cy: LPOS[i][1], rx: 9, ry: 7, class: "mp-bt-kles", style: `--i:${i}` }, lesG);
		lv.empty(); lv.createSpan({ cls: "mp-bt-cntn", text: String(s.les) }); lv.createSpan({ text: " lesi kulit" });
		const nn = Object.values(s.nv).filter(Boolean).length;
		for (const [k, c] of Object.entries(nvEl)) c.toggleClass("is-on", !!s.nv[k]);
		out.empty();
		const card = cnt(["kb", "ks", "kbta"], s.card);
		if (!card) note(out, "Belum ada tanda kardinal — diagnosis kusta memerlukan **minimal 1 tanda kardinal**.");
		const mb = s.bta === "pos" || s.les > 5 || nn > 1;
		const why = [s.bta === "pos" ? "BTA positif → otomatis MB" : "", s.les > 5 ? `${s.les} lesi (> 5)` : `${s.les} lesi (1–5)`, nn > 1 ? `${nn} saraf terkena (> 1)` : `${nn} saraf terkena`, s.dist === "sim" ? "distribusi simetris (khas MB)" : "distribusi asimetris (khas PB)", s.sens === "kurang" ? "hilang rasa kurang jelas (khas MB)" : "hilang rasa jelas (khas PB)"].filter(Boolean);
		const r = out.createDiv("mp-bt-resrow"); ring(r, mb ? "MB" : "PB", mb ? 1 : 0.4, mb ? "red" : "amber", mb ? "Multibasiler" : "Pausibasiler");
		verdict(r.createDiv("mp-grow"), mb ? "red" : "amber", mb ? "Kusta tipe MB (multibasiler)" : "Kusta tipe PB (pausibasiler)", [...why, mb ? "MDT-MB: **12 dosis** diselesaikan dalam 12–18 bulan." : "MDT-PB: **6 dosis** diselesaikan dalam 6–9 bulan.", "Regimen & dosis per usia/BB → halaman Penyakit tropis; periksa fungsi saraf (VMT) tiap kunjungan, waspadai reaksi kusta."]);
		const a3 = out.createDiv("mp-bt-acts"); btn(a3, "MDT & dosis →", () => hub.navigate("mtropis"), "is-sm");
		dzLinks(hub, out, ["kusta", "reaksi-kusta"]);
	};
	res();
	srcLine(el, "Kemenkes RI. Pedoman Nasional Program Pengendalian Penyakit Kusta 2012; WHO Guidelines for the diagnosis, treatment and prevention of leprosy 2018.");
};

const akne: Tool = (hub, el) => {
	const s = tv(hub, "akne", () => ({ kom: 24, inf: 12, nod: 0 }));
	const wrap = el.createDiv("mp-bt-acnewrap"); const art = wrap.createDiv("mp-bt-acneart"); const ctl = wrap.createDiv("mp-grow");
	const out = el.createDiv();
	const counter = (k: "kom" | "inf" | "nod", t: string, sub: string) => {
		const c = ctl.createDiv("mp-bt-acnec"); const h = c.createDiv("mp-bt-acneh"); h.createSpan({ cls: "mp-bt-acnet", text: t }); h.createSpan({ cls: "mp-bt-acnes", text: sub });
		const r = c.createDiv("mp-bt-cntb"); const v = r.createSpan({ cls: "mp-bt-cntn" });
		const set = (n: number) => { s[k] = Math.max(0, Math.min(300, n)); v.setText(String(s[k])); keep(hub); res(); };
		btn(r, "−", () => set(s[k] - 1), "is-sm"); btn(r, "+", () => set(s[k] + 1), "is-sm is-pri"); btn(r, k === "nod" ? "+1" : "+10", () => set(s[k] + (k === "nod" ? 1 : 10)), "is-sm");
		v.setText(String(s[k]));
	};
	counter("kom", "Komedo", "terbuka & tertutup"); counter("inf", "Papul + pustul", "lesi inflamasi"); counter("nod", "Nodul / kista", "lesi dalam");
	const rnd = (i: number, a: number) => { const x = Math.sin(i * 12.9898 + a * 78.233) * 43758.5453; return x - Math.floor(x); };
	const res = () => {
		art.empty(); const sv = svg(art, 200, 240, "mp-bt-face");
		S("ellipse", { cx: 100, cy: 120, rx: 78, ry: 104, class: "mp-bt-facef" }, sv);
		S("path", { d: "M 62 96 Q 74 88 86 96 M 114 96 Q 126 88 138 96", class: "mp-bt-facel" }, sv); S("path", { d: "M 100 110 L 94 146 L 104 148", class: "mp-bt-facel" }, sv); S("path", { d: "M 80 176 Q 100 188 120 176", class: "mp-bt-facel" }, sv);
		const spot = (i: number, salt: number) => { let x = 0, y = 0; for (let t = 0; t < 8; t++) { x = 40 + rnd(i + t * 97, salt) * 120; y = 40 + rnd(i * 3 + t * 31, salt + 1) * 170; if (((x - 100) / 74) ** 2 + ((y - 120) / 100) ** 2 < 0.85 && !(y > 84 && y < 104 && Math.abs(x - 100) > 10 && Math.abs(x - 100) < 44)) break; } return [x, y]; };
		for (let i = 0; i < Math.min(s.kom, 120); i++) { const [x, y] = spot(i, 1); S("circle", { cx: x, cy: y, r: 1.6, class: "mp-bt-kom" }, sv); }
		for (let i = 0; i < Math.min(s.inf, 80); i++) { const [x, y] = spot(i, 7); S("circle", { cx: x, cy: y, r: 3.4, class: "mp-bt-inf" }, sv); if (i % 3 === 0) S("circle", { cx: x, cy: y, r: 1.4, class: "mp-bt-pus" }, sv); }
		for (let i = 0; i < Math.min(s.nod, 20); i++) { const [x, y] = spot(i, 13); S("circle", { cx: x, cy: y, r: 6.5, class: "mp-bt-nod" }, sv); }
		out.empty();
		const tot = s.kom + s.inf + s.nod;
		const berat = s.nod > 5 || s.kom > 100 || s.inf > 50 || tot > 125; const sedang = !berat && (s.kom >= 20 || s.inf >= 15 || tot >= 30);
		const g = berat ? "berat" : sedang ? "sedang" : "ringan"; const tone: Tone = berat ? "red" : sedang ? "amber" : "green";
		const r = out.createDiv("mp-bt-resrow"); ring(r, g[0].toUpperCase() + g.slice(1), berat ? 1 : sedang ? 0.66 : 0.33, tone, "Derajat akne", `total ${tot} lesi`);
		const tx: Record<string, string[]> = {
			ringan: ["Retinoid topikal (tretinoin/adapalen) malam hari ± benzoil peroksida (BPO).", "Lesi inflamasi: tambah antibiotik topikal (klindamisin) **selalu dikombinasi BPO**."],
			sedang: ["Antibiotik oral (doksisiklin 50–100 mg/hari) **maks 3 bulan** + retinoid topikal + BPO.", "Perempuan: dapat dipertimbangkan kontrasepsi hormonal kombinasi."],
			berat: ["**Isotretinoin oral** — rujuk dokter spesialis kulit (teratogenik; perlu pemantauan lab).", "Nodul/kista meradang: injeksi kortikosteroid intralesi oleh SpDVE."],
		};
		verdict(r.createDiv("mp-grow"), tone, `Akne vulgaris ${g}`, [...tx[g], "Edukasi: jangan dipencet, cuci muka 2×/hari, kosmetik non-komedogenik; efek terapi baru tampak setelah 6–8 minggu."]);
		dzLinks(hub, out, ["akne", "akne-sedang-berat", "akne-scar"]);
	};
	res();
	srcLine(el, "Lehmann HP et al. J Am Acad Dermatol 2002 (klasifikasi); Indonesian Acne Expert Meeting 2015; AAD Guidelines 2024.");
};

export const T3: Record<string, Tool> = { demam, dengue, hitjenis, alvarado, hernia, jahit, tetanus, tinea, skabies, kusta, akne };
void tiles;
