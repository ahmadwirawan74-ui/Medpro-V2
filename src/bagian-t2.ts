/**
 * MedPro 4.7 — Alat interaktif Bagian: Gastroenterohepatologi, Ginjal & Saluran Kemih, Obstetri & Ginekologi, Endokrin.
 * Rujukan: Rome IV (tanda alarm); Lewis & Heaton 1997 (skala Bristol); Pugh 1973; Strasinger urinalysis; KDIGO CKD 2024 & AKI 2012;
 * Inker 2021 (CKD-EPI); Buku Kesehatan Ibu dan Anak & Permenkes 21/2021; Johnson-Toshach; PNPK Perdarahan Kehamilan;
 * PERKENI 2021; Wayne 1960 (indeks Wayne); IDF 2005 & Joint Interim Statement 2009; WHO WPRO 2000 (IMT Asia-Pasifik).
 */
import type { HubView } from "./hub-view";
import { openSkor } from "./bagian-link";
import { openDisease } from "./medis3";
import {
	S, svg, txt, fmt, tv, keep, sec, chips, field, tiles, tileSum, optRows, optSum, ring, verdict, band, zoneOf, btn,
	dzLinks, srcLine, note, checks, slider, numIn, rich, TItem, OItem, Tone,
} from "./bagian-ui";

type Tool = (hub: HubView, el: HTMLElement) => void;

// ============================================================ GASTRO
interface Reg { k: string; t: string; x: number; y: number; dd: [string, string, boolean?][]; sg: string[] }
const REG: Reg[] = [
	{ k: "ruq", t: "Hipokondrium kanan", x: 0, y: 0, dd: [["Kolesistitis / kolik bilier", "kolesistitis"], ["Kolelitiasis", "kolelitiasis"], ["Hepatitis akut", "hepatitis-a"], ["Abses hati", "abses-hati-amuba"], ["Pneumonia lobus bawah kanan", "pneumonia"], ["Pielonefritis kanan", "pielonefritis"]], sg: ["Murphy sign: inspirasi tertahan saat palpasi subkosta kanan (kolesistitis)", "Nyeri alih ke bahu/skapula kanan (iritasi diafragma)"] },
	{ k: "epi", t: "Epigastrium", x: 1, y: 0, dd: [["Dispepsia / gastritis", "dispepsia"], ["Ulkus peptikum (perforasi!)", "ulkus-peptikum", true], ["Pankreatitis akut", "pankreatitis", true], ["GERD", "gerd"], ["Infark miokard inferior!", "ska", true], ["Apendisitis fase awal", "apendisitis"]], sg: ["Nyeri tembus ke punggung → pankreatitis", "Selalu rekam EKG pada nyeri epigastrium usia > 40 th / faktor risiko"] },
	{ k: "luq", t: "Hipokondrium kiri", x: 2, y: 0, dd: [["Splenomegali / ruptur lien", "", true], ["Pankreatitis (kauda)", "pankreatitis"], ["Pielonefritis kiri", "pielonefritis"], ["Pneumonia lobus bawah kiri", "pneumonia"]], sg: ["Kehr sign: nyeri bahu kiri pada ruptur lien (trauma)"] },
	{ k: "rf", t: "Lumbal kanan", x: 0, y: 1, dd: [["Kolik renal / batu ureter", "kolik-renal"], ["Pielonefritis", "pielonefritis"], ["Batu saluran kemih", "batu-saluran-kemih"]], sg: ["Nyeri ketok kostovertebra (CVA)", "Kolik: pasien gelisah tidak bisa diam, nyeri menjalar ke lipat paha"] },
	{ k: "umb", t: "Umbilikal", x: 1, y: 1, dd: [["Apendisitis awal", "apendisitis"], ["Obstruksi usus halus", "ileus-obstruksi", true], ["Gastroenteritis", "diare-akut"], ["Hernia umbilikalis", "hernia-umbilikalis"], ["Aneurisma aorta abdominalis!", "aneurisma-aorta", true]], sg: ["Massa pulsatil + nyeri pada lansia → curigai AAA (gawat)", "Distensi, muntah, tidak flatus → obstruksi"] },
	{ k: "lf", t: "Lumbal kiri", x: 2, y: 1, dd: [["Kolik renal / batu ureter", "kolik-renal"], ["Pielonefritis", "pielonefritis"], ["Divertikulitis (kolon desendens)", "divertikulitis"]], sg: ["Nyeri ketok CVA kiri"] },
	{ k: "rlq", t: "Iliaka kanan", x: 0, y: 2, dd: [["Apendisitis akut", "apendisitis", true], ["Kehamilan ektopik terganggu", "kehamilan-ektopik", true], ["Torsio/ruptur kista ovarium", "torsi-ruptur-kista", true], ["Penyakit radang panggul", "pid"], ["Hernia inguinalis", "hernia-inguinal"], ["Batu ureter distal", "kolik-renal"]], sg: ["McBurney: nyeri tekan 1/3 lateral garis SIAS–umbilikus", "Rovsing (+), Blumberg/nyeri lepas, psoas & obturator sign", "Wanita usia subur: SELALU tes kehamilan"] },
	{ k: "hyp", t: "Suprapubik", x: 1, y: 2, dd: [["Sistitis / ISK", "isk"], ["Retensi urin", ""], ["Penyakit radang panggul", "pid"], ["Dismenore / endometriosis", "dismenore-primer"], ["Abortus / KET", "abortus", true]], sg: ["Kandung kemih teraba penuh → kateter", "Nyeri goyang serviks → PID/KET"] },
	{ k: "llq", t: "Iliaka kiri", x: 2, y: 2, dd: [["Divertikulitis", "divertikulitis"], ["Konstipasi / kolitis", "konstipasi"], ["Kehamilan ektopik terganggu", "kehamilan-ektopik", true], ["Torsio kista ovarium", "torsi-ruptur-kista", true], ["Hernia inguinalis", "hernia-inguinal"]], sg: ["Feses keras teraba di kolon sigmoid → konstipasi"] },
	{ k: "dif", t: "Difus / seluruh perut", x: -1, y: -1, dd: [["Peritonitis", "peritonitis", true], ["Obstruksi usus", "ileus-obstruksi", true], ["Gastroenteritis", "diare-akut"], ["Ketoasidosis diabetik!", "kad", true], ["Iskemia mesenterika (nyeri hebat, PF minimal)", "", true]], sg: ["Defans muskular, perut papan, nyeri lepas menyeluruh → peritonitis (bedah segera)", "Nyeri hebat tidak sebanding temuan fisik pada lansia/AF → iskemia mesenterika"] },
];
const perut: Tool = (hub, el) => {
	const s = tv(hub, "perut", () => ({ k: "rlq" }));
	const wrap = el.createDiv("mp-bt-abwrap"); const art = wrap.createDiv("mp-bt-abart"); const info = wrap.createDiv("mp-bt-abinfo");
	const sv = svg(art, 260, 300, "mp-bt-ab");
	S("path", { d: "M 34 6 Q 24 130 38 214 Q 50 288 130 298 Q 210 288 222 214 Q 236 130 226 6 Z", class: "mp-bt-abbody" }, sv);
	S("path", { d: "M 56 18 Q 130 58 204 18", class: "mp-bt-abrib" }, sv);
	const X = [52, 103, 157, 208], Y = [36, 112, 186, 254];
	const cells: Record<string, SVGElement> = {};
	for (const r of REG.filter((x) => x.x >= 0)) {
		const c = S("rect", { x: X[r.x] + 1, y: Y[r.y] + 1, width: X[r.x + 1] - X[r.x] - 2, height: Y[r.y + 1] - Y[r.y] - 2, rx: 10, class: "mp-bt-abcell", tabindex: 0, role: "button", "aria-label": r.t }, sv);
		c.addEventListener("click", () => { s.k = r.k; keep(hub); draw(); });
		c.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") { s.k = r.k; keep(hub); draw(); } });
		cells[r.k] = c;
		const lines = ({ ruq: ["Hipokond.", "kanan"], epi: ["Epi-", "gastrium"], luq: ["Hipokond.", "kiri"], rf: ["Lumbal", "kanan"], umb: ["Umbili-", "kal"], lf: ["Lumbal", "kiri"], rlq: ["Iliaka", "kanan"], hyp: ["Supra-", "pubik"], llq: ["Iliaka", "kiri"] } as Record<string, string[]>)[r.k] ?? [r.t];
		const cx = (X[r.x] + X[r.x + 1]) / 2, cy = (Y[r.y] + Y[r.y + 1]) / 2;
		lines.forEach((ln, li) => txt(sv, cx, cy + (li - (lines.length - 1) / 2) * 11 + 3, ln, { "text-anchor": "middle", class: "mp-bt-abl" }));
	}
	S("circle", { cx: 130, cy: 132, r: 5, class: "mp-bt-abumb" }, sv);
	S("circle", { cx: 86, cy: 206, r: 6, class: "mp-bt-mcb" }, sv);
	txt(sv, 78, 248, "McBurney", { "text-anchor": "middle", class: "mp-bt-abmini" });
	const difB = el.createEl("button", { cls: "mp-bt-btn", text: "🌐 Nyeri difus / seluruh perut" }); difB.onclick = () => { s.k = "dif"; keep(hub); draw(); };
	art.appendChild(difB);
	const draw = () => {
		for (const [k, c] of Object.entries(cells)) c.toggleClass("is-on", k === s.k);
		difB.toggleClass("is-on", s.k === "dif");
		const r = REG.find((x) => x.k === s.k) ?? REG[6];
		info.empty(); info.createDiv({ cls: "mp-bt-abt", text: r.t });
		const l = info.createDiv("mp-bt-abdd");
		r.dd.forEach(([t, id, red], i) => { const b = l.createEl("button", { cls: "mp-bt-abd" + (red ? " is-red" : "") + (id ? "" : " is-nolink") }); b.style.setProperty("--i", String(i)); b.createSpan({ text: (red ? "⚠️ " : "• ") + t }); if (id) { b.createSpan({ cls: "mp-bt-abgo", text: "›" }); b.onclick = () => openDisease(hub, id); } });
		const sg = info.createDiv("mp-bt-absg"); sg.createDiv({ cls: "mp-bt-tmh", text: "🖐️ Tanda & petunjuk" }); const u = sg.createEl("ul"); r.sg.forEach((x) => u.createEl("li", { text: x }));
	};
	draw();
	note(el, "**Tanda bahaya nyeri perut akut:** syok/hipotensi, perut papan (defans), muntah hijau/fekal, perdarahan saluran cerna, nyeri hebat mendadak, hamil, lansia → stabilkan & rujuk/konsul bedah.", "🚨");
	srcLine(el, "Bates' Guide to Physical Examination; Sabiston Textbook of Surgery — acute abdomen.");
};

const BRISTOL: [string, string, Tone, string][] = [
	["Gumpalan keras terpisah seperti kacang", "Sulit dikeluarkan", "red", "Konstipasi berat"],
	["Berbentuk sosis tetapi bergumpal", "", "amber", "Konstipasi ringan"],
	["Seperti sosis dengan retakan di permukaan", "", "green", "Normal"],
	["Seperti sosis/ular, halus & lembut", "", "green", "Normal (ideal)"],
	["Gumpalan lunak dengan tepi jelas", "Mudah dikeluarkan", "amber", "Kurang serat / cenderung diare"],
	["Potongan lembek bertepi tidak rata, seperti bubur", "", "amber", "Diare ringan"],
	["Cair tanpa bagian padat", "", "red", "Diare berat"],
];
function stoolArt(host: Element, t: number) {
	const sv = svg(host, 120, 56, "mp-bt-stool");
	const br = "#7c4a1e", hi = "#a0652d";
	if (t === 1) for (const [x, y, r] of [[18, 30, 9], [38, 22, 8], [56, 32, 10], [76, 24, 8], [94, 32, 9]]) { S("circle", { cx: x, cy: y, r, fill: br }, sv); S("circle", { cx: x - 3, cy: y - 3, r: r / 3, fill: hi }, sv); }
	else if (t === 2) { S("path", { d: "M 12 30 Q 14 14 30 18 Q 40 10 52 18 Q 64 10 76 18 Q 90 12 100 22 Q 112 30 100 40 Q 88 48 76 42 Q 64 50 52 42 Q 40 50 28 42 Q 10 46 12 30 Z", fill: br }, sv); }
	else if (t === 3) { S("rect", { x: 10, y: 18, width: 100, height: 22, rx: 11, fill: br }, sv); for (const x of [30, 52, 74, 92]) S("path", { d: `M ${x} 18 l -4 8 l 6 6`, stroke: hi, "stroke-width": 2, fill: "none" }, sv); }
	else if (t === 4) { S("path", { d: "M 10 34 Q 30 14 60 28 Q 90 42 110 22", stroke: br, "stroke-width": 16, fill: "none", "stroke-linecap": "round" }, sv); S("path", { d: "M 18 30 Q 30 22 44 26", stroke: hi, "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, sv); }
	else if (t === 5) for (const [x, y, rx] of [[22, 30, 13], [52, 26, 12], [82, 32, 14]]) S("ellipse", { cx: x, cy: y, rx, ry: 9, fill: "#8a5a2b" }, sv);
	else if (t === 6) { S("path", { d: "M 10 36 Q 16 18 30 26 Q 40 12 54 24 Q 66 14 78 26 Q 92 16 104 30 Q 112 42 96 44 Q 78 50 60 44 Q 40 52 24 46 Q 8 46 10 36 Z", fill: "#9a6a34" }, sv); for (const [x, y] of [[30, 34], [62, 32], [88, 36]]) S("circle", { cx: x, cy: y, r: 4, fill: "#b07c3f" }, sv); }
	else { S("path", { d: "M 8 40 Q 30 30 60 38 Q 90 46 112 36 L 112 48 L 8 48 Z", fill: "#b5843f", opacity: 0.85 }, sv); for (const [x, y] of [[30, 26], [70, 22], [95, 28]]) S("ellipse", { cx: x, cy: y, rx: 6, ry: 3, fill: "#c9974f", opacity: 0.7 }, sv); }
}
const bristol: Tool = (hub, el) => {
	const s = tv(hub, "bristol", () => ({ t: 4, red: {} as Record<string, boolean> }));
	const g = el.createDiv("mp-bt-bris"); const out = el.createDiv();
	const paint = () => g.querySelectorAll(".mp-bt-brb").forEach((b, i) => b.toggleClass("is-on", i + 1 === s.t));
	BRISTOL.forEach(([d, sub, tone, lab], i) => { const b = g.createEl("button", { cls: "mp-bt-brb is-" + tone }); b.style.setProperty("--i", String(i)); b.createDiv({ cls: "mp-bt-brn", text: `Tipe ${i + 1}` }); stoolArt(b, i + 1); b.createDiv({ cls: "mp-bt-brd", text: d }); b.createDiv({ cls: "mp-bt-brl", text: lab }); void sub; b.onclick = () => { s.t = i + 1; keep(hub); paint(); res(); }; });
	const res = () => {
		out.empty(); const [d, sub, tone, lab] = BRISTOL[s.t - 1];
		const adv = s.t <= 2 ? ["Serat 25–30 g/hari (sayur, buah, gandum), air 1,5–2 L/hari, aktivitas fisik.", "Biasakan BAB setelah makan pagi; jangan menahan.", "Bila perlu: laksatif pembentuk massa/osmotik (laktulosa) jangka pendek."] : s.t >= 6 ? ["Cegah dehidrasi: oralit sedikit-sedikit tapi sering; anak + zinc 10–14 hari.", "Nilai derajat dehidrasi (Kalkulator klinis › Dehidrasi).", "Diare berdarah/demam tinggi → curigai disentri."] : s.t === 5 ? ["Tambah asupan serat; perhatikan bila frekuensi BAB meningkat."] : ["Pertahankan pola makan & cairan."];
		verdict(out, tone, `Tipe ${s.t}: ${lab}`, [d + (sub ? ` — ${sub.toLowerCase()}` : "") + ".", ...adv], "💩");
		const w = sec(out, "Tanda alarm (red flags)", "perlu evaluasi lanjut");
		checks(w, [["dar", "BAB berdarah / melena"], ["bb", "Berat badan turun tanpa sebab"], ["anem", "Anemia"], ["usia", "Usia > 50 tahun dengan keluhan baru"], ["kel", "Riwayat keluarga kanker kolorektal / IBD"], ["mlm", "Diare malam hari sampai terbangun"], ["dem", "Demam"], ["mas", "Massa abdomen/rektal"]], s.red, () => { keep(hub); res(); });
		const n = Object.values(s.red).filter(Boolean).length;
		if (n) verdict(out, "red", `${n} tanda alarm`, ["Bukan sekadar gangguan fungsional — periksa darah samar feses, DL, & rujuk untuk kolonoskopi/evaluasi spesialis."], "🚨");
		else note(out, "Tanpa tanda alarm, keluhan kronik berulang dengan nyeri terkait BAB → pertimbangkan **IBS** (Rome IV).");
		dzLinks(hub, out, ["konstipasi", "diare-akut", "disentri", "ibs", "kanker-kolorektal"]);
	};
	paint(); res();
	srcLine(el, "Lewis SJ, Heaton KW. Scand J Gastroenterol 1997; Rome IV Criteria 2016.");
};

const child: Tool = (hub, el) => {
	const s = tv(hub, "child", () => ({ v: {} as Record<string, number> }));
	const IT: OItem[] = [
		{ k: "bil", t: "Bilirubin total", opts: [["< 2 mg/dL", 1], ["2–3 mg/dL", 2], ["> 3 mg/dL", 3]] },
		{ k: "alb", t: "Albumin", opts: [["> 3,5 g/dL", 1], ["2,8–3,5 g/dL", 2], ["< 2,8 g/dL", 3]] },
		{ k: "inr", t: "INR", opts: [["< 1,7", 1], ["1,7–2,3", 2], ["> 2,3", 3]] },
		{ k: "asi", t: "Asites", opts: [["Tidak ada", 1], ["Ringan / terkontrol diuretik", 2], ["Sedang–berat / refrakter", 3]] },
		{ k: "ens", t: "Ensefalopati hepatik", opts: [["Tidak ada", 1], ["Derajat I–II", 2], ["Derajat III–IV", 3]] },
	];
	const top = el.createDiv("mp-bt-liver"); optRows(el, IT, s.v, () => { keep(hub); res(); }); const out = el.createDiv();
	const res = () => {
		const n = optSum(IT, s.v); const c = n <= 6 ? "A" : n <= 9 ? "B" : "C";
		const tone: Tone = c === "A" ? "green" : c === "B" ? "amber" : "red";
		top.empty();
		const sv = svg(top, 220, 120, "mp-bt-livsvg is-" + c);
		S("path", { d: "M 14 52 Q 20 14 90 16 Q 170 14 206 40 Q 214 58 190 66 Q 150 76 120 96 Q 90 116 60 100 Q 18 84 14 52 Z", class: "mp-bt-livb" }, sv);
		if (c !== "A") for (const [x, y, r] of [[60, 50, 7], [96, 40, 6], [130, 54, 8], [80, 76, 6], [160, 44, 5]]) S("circle", { cx: x, cy: y, r, class: "mp-bt-livn" }, sv);
		txt(sv, 110, 60, `Child ${c}`, { "text-anchor": "middle", class: "mp-bt-livt" });
		out.empty();
		const r = out.createDiv("mp-bt-resrow"); ring(r, String(n), (n - 5) / 10, tone, `Kelas ${c}`, "skor 5–15");
		const sv1 = { A: ["100%", "85%"], B: ["80%", "60%"], C: ["45%", "35%"] }[c];
		verdict(r.createDiv("mp-grow"), tone, c === "A" ? "Child-Pugh A — kompensata" : c === "B" ? "Child-Pugh B — gangguan fungsi bermakna" : "Child-Pugh C — dekompensata", [`Perkiraan kesintasan 1 tahun ± **${sv1[0]}**, 2 tahun ± **${sv1[1]}**.`, c === "A" ? "Sebagian besar obat dosis biasa; pantau." : c === "B" ? "Kurangi dosis obat yang dimetabolisme hati; hindari obat hepatotoksik & sedatif." : "Hindari obat hepatotoksik, OAINS, sedatif; pertimbangkan rujukan transplantasi hati."]);
		const a = out.createDiv("mp-bt-acts");
		btn(a, "MELD-Na →", () => openSkor(hub, "meld"), "is-sm"); btn(a, "Penyesuaian dosis hati →", () => hub.navigate("mdosis"), "is-sm");
		dzLinks(hub, out, ["sirosis", "hepatitis-b", "hepatitis-c", "varises-esofagus"]);
	};
	res();
	srcLine(el, "Pugh RN et al. Br J Surg 1973; Durand F, Valla D. J Hepatol 2005.");
};

// ============================================================ GINJAL
interface Pad { k: string; t: string; o: [string, string][] }
const PADS: Pad[] = [
	{ k: "leu", t: "Leukosit", o: [["Negatif", "#f3ead0"], ["Trace", "#e2d4cf"], ["+", "#cdb4d0"], ["++", "#a989bf"], ["+++", "#7e5aa0"]] },
	{ k: "nit", t: "Nitrit", o: [["Negatif", "#fbf5ec"], ["Positif", "#f3b9c8"]] },
	{ k: "uro", t: "Urobilinogen", o: [["0,2", "#f8dcc0"], ["1", "#f4c49e"], ["2", "#efa98a"], ["4", "#e88b7a"], ["8", "#dc6c6c"]] },
	{ k: "pro", t: "Protein", o: [["Negatif", "#e8ee98"], ["Trace", "#d2e4a0"], ["+ 30", "#b4d89c"], ["++ 100", "#8fc79c"], ["+++ 300", "#62ac99"], ["++++ ≥2000", "#3f8f87"]] },
	{ k: "ph", t: "pH", o: [["5", "#ef9a4e"], ["6", "#e1bd57"], ["6,5", "#c2c655"], ["7", "#97bf5a"], ["7,5", "#68ad69"], ["8", "#469877"], ["8,5", "#2f7d86"]] },
	{ k: "bld", t: "Darah", o: [["Negatif", "#f0c254"], ["Trace", "#cfc35c"], ["+", "#9db35f"], ["++", "#6c9b5f"], ["+++", "#3d7d58"]] },
	{ k: "bj", t: "Berat jenis", o: [["1,000", "#1f5f5b"], ["1,005", "#3a6f55"], ["1,010", "#5c7f4d"], ["1,015", "#7d8a44"], ["1,020", "#9a923d"], ["1,025", "#b49a36"], ["1,030", "#c9a52f"]] },
	{ k: "ket", t: "Keton", o: [["Negatif", "#f5dcc8"], ["Trace", "#eec0b5"], ["+", "#de97a0"], ["++", "#c46684"], ["+++", "#983c69"]] },
	{ k: "bil", t: "Bilirubin", o: [["Negatif", "#f3ebc6"], ["+", "#e6d0ad"], ["++", "#d3b197"], ["+++", "#bc9283"]] },
	{ k: "glu", t: "Glukosa", o: [["Negatif", "#8ccfc6"], ["Trace 100", "#8ac39a"], ["+ 250", "#a5b26a"], ["++ 500", "#a68a4d"], ["+++ ≥1000", "#8a593b"]] },
];
const DIP_PRESET: Record<string, Record<string, number>> = {
	Normal: { leu: 0, nit: 0, uro: 0, pro: 0, ph: 2, bld: 0, bj: 3, ket: 0, bil: 0, glu: 0 },
	ISK: { leu: 3, nit: 1, uro: 0, pro: 1, ph: 4, bld: 2, bj: 3, ket: 0, bil: 0, glu: 0 },
	KAD: { leu: 0, nit: 0, uro: 0, pro: 1, ph: 0, bld: 0, bj: 5, ket: 4, bil: 0, glu: 4 },
	Nefrotik: { leu: 0, nit: 0, uro: 0, pro: 5, ph: 2, bld: 1, bj: 4, ket: 0, bil: 0, glu: 0 },
	Glomerulonefritis: { leu: 1, nit: 0, uro: 0, pro: 3, ph: 2, bld: 4, bj: 4, ket: 0, bil: 0, glu: 0 },
	Hepatitis: { leu: 0, nit: 0, uro: 3, pro: 0, ph: 2, bld: 0, bj: 4, ket: 0, bil: 2, glu: 0 },
	Hemolisis: { leu: 0, nit: 0, uro: 3, pro: 0, ph: 2, bld: 3, bj: 3, ket: 0, bil: 0, glu: 0 },
	Dehidrasi: { leu: 0, nit: 0, uro: 1, pro: 0, ph: 1, bld: 0, bj: 6, ket: 2, bil: 0, glu: 0 },
};
const dipstik: Tool = (hub, el) => {
	const s = tv(hub, "dipstik", () => ({ v: { ...DIP_PRESET.ISK } as Record<string, number> }));
	const pr = el.createDiv("mp-bt-acts"); pr.createSpan({ cls: "mp-bt-fl", text: "Contoh:" });
	for (const k of Object.keys(DIP_PRESET)) btn(pr, k, () => { s.v = { ...DIP_PRESET[k] }; keep(hub); build(); }, "is-sm");
	const wrap = el.createDiv("mp-bt-dipwrap"); const strip = wrap.createDiv("mp-bt-strip"); const rows = wrap.createDiv("mp-bt-diprows");
	const out = el.createDiv();
	const build = () => {
		strip.empty(); rows.empty();
		strip.createDiv("mp-bt-striph"); rows.createDiv({ cls: "mp-bt-diphead", text: "Ketuk warna yang paling mirip" });
		for (const p of PADS) {
			const pad = strip.createDiv("mp-bt-padw").createDiv("mp-bt-pad"); pad.style.background = p.o[s.v[p.k] ?? 0][1]; pad.setAttr("title", `${p.t}: ${p.o[s.v[p.k] ?? 0][0]}`);
			const r = rows.createDiv("mp-bt-diprow");
			const h = r.createDiv("mp-bt-diph"); h.createSpan({ cls: "mp-bt-dipt", text: p.t }); const val = h.createSpan({ cls: "mp-bt-dipv", text: p.o[s.v[p.k] ?? 0][0] });
			const sw = r.createDiv("mp-bt-swatches");
			p.o.forEach(([l, c], i) => { const b = sw.createEl("button", { cls: "mp-bt-sw" + (i === (s.v[p.k] ?? 0) ? " is-on" : ""), attr: { "aria-label": `${p.t} ${l}`, title: l } }); b.style.background = c; b.onclick = () => { s.v[p.k] = i; keep(hub); pad.style.background = c; val.setText(l); sw.querySelectorAll(".mp-bt-sw").forEach((x, j) => x.toggleClass("is-on", j === i)); pad.addClass("is-pop"); window.setTimeout(() => pad.removeClass("is-pop"), 300); res(); }; });
		}
		res();
	};
	const res = () => {
		out.empty(); const v = s.v; const L: [Tone, string][] = [];
		if (v.leu >= 2 || v.nit >= 1) L.push(["amber", v.nit >= 1 && v.leu >= 2 ? "**Leukosit + nitrit positif → sangat sugestif ISK** (piuria + bakteri Gram-negatif pereduksi nitrat). Kultur urin bila ISK berulang/komplikata." : v.nit >= 1 ? "**Nitrit positif** → bakteriuria (E. coli dll.) — ISK walau leukosit negatif." : "**Leukosit positif, nitrit negatif** → ISK oleh kuman non-pereduksi nitrat (Enterococcus, S. saprophyticus) atau piuria steril (TB, klamidia, batu)."]);
		if (v.pro >= 2) L.push([v.pro >= 5 ? "red" : "amber", v.pro >= 5 ? "**Proteinuria masif** → curigai **sindrom nefrotik** (cek albumin serum, kolesterol, edema)." : "**Proteinuria** → konfirmasi kuantitatif (UACR/UPCR); singkirkan demam, latihan berat, ISK."]);
		if (v.bld >= 2) L.push(["amber", v.pro >= 3 ? "**Hematuria + proteinuria** → curigai **glomerulonefritis** (cari eritrosit dismorfik/silinder eritrosit, hipertensi, edema)." : "**Darah positif** → periksa sedimen: eritrosit (+) = hematuria (batu, ISK, tumor, trauma); eritrosit (−) = hemoglobinuria (hemolisis) atau mioglobinuria (rabdomiolisis)."]);
		if (v.glu >= 1) L.push([v.ket >= 2 ? "red" : "amber", v.ket >= 2 ? "**Glukosa + keton** → curigai **ketoasidosis diabetik**: cek GDS, keton darah, AGD segera." : "**Glukosuria** → GD melampaui ambang ginjal (± 180 mg/dL): cek GDS/HbA1c. Juga: kehamilan, inhibitor SGLT2, tubulopati."]);
		else if (v.ket >= 2) L.push(["slate", "**Ketonuria tanpa glukosuria** → puasa/kelaparan, muntah, diet rendah karbohidrat, dehidrasi."]);
		if (v.bil >= 1) L.push(["amber", v.uro >= 2 ? "**Bilirubin + urobilinogen meningkat** → kelainan hepatoseluler (**hepatitis**)." : "**Bilirubin positif, urobilinogen normal/rendah** → **kolestasis/obstruksi bilier**."]);
		else if (v.uro >= 2) L.push(["amber", "**Urobilinogen meningkat tanpa bilirubin** → **hemolisis** (atau awal penyakit hati)."]);
		if (v.bj >= 5) L.push(["amber", "**BJ tinggi (≥ 1,025)** → urin pekat: dehidrasi, demam; juga glukosuria/kontras."]);
		else if (v.bj <= 1) L.push(["slate", "**BJ rendah (≤ 1,005)** → urin encer: asupan cairan banyak, diabetes insipidus, gangguan konsentrasi ginjal."]);
		else if (v.bj === 2 && v.pro >= 1) L.push(["slate", "BJ menetap 1,010 (isostenuria) pada penyakit ginjal kronik."]);
		if (v.ph >= 5) L.push(["slate", "**pH alkali (≥ 8)** → infeksi kuman pemecah urea (Proteus) → risiko **batu struvit**; atau sampel lama."]);
		else if (v.ph === 0) L.push(["slate", "**pH asam (5)** → asidosis, diet tinggi protein, risiko batu asam urat."]);
		if (!L.length) verdict(out, "green", "Dipstik dalam batas normal", ["Tidak ada temuan bermakna pada dipstik."], "🧪");
		else verdict(out, L.some((x) => x[0] === "red") ? "red" : "amber", "Interpretasi", L.map((x) => x[1]), "🧪");
		note(out, "Dipstik adalah penapisan: konfirmasi dengan **sedimen urin** mikroskopis; protein dipstik terutama mendeteksi albumin (kurang sensitif untuk mikroalbuminuria & rantai ringan).");
		dzLinks(hub, out, ["isk", "pielonefritis", "sindrom-nefrotik", "gna", "kad", "batu-saluran-kemih", "hepatitis-a"]);
	};
	build();
	srcLine(el, "Strasinger SK. Urinalysis and Body Fluids, 7th ed.; Simerville JA et al. Am Fam Physician 2005.");
};

const GC: [string, string, number][] = [["G1", "≥ 90 · normal/tinggi", 90], ["G2", "60–89 · sedikit menurun", 60], ["G3a", "45–59 · menurun ringan–sedang", 45], ["G3b", "30–44 · menurun sedang–berat", 30], ["G4", "15–29 · menurun berat", 15], ["G5", "< 15 · gagal ginjal", 0]];
const HEAT: Tone[][] = [["green", "amber", "red"], ["green", "amber", "red"], ["amber", "red", "red"], ["red", "red", "red"], ["red", "red", "red"], ["red", "red", "red"]];
const HEATC: string[][] = [["#22c55e", "#facc15", "#fb923c"], ["#22c55e", "#facc15", "#fb923c"], ["#facc15", "#fb923c", "#ef4444"], ["#fb923c", "#ef4444", "#ef4444"], ["#ef4444", "#ef4444", "#b91c1c"], ["#b91c1c", "#b91c1c", "#b91c1c"]];
const MON = [["1*", "1", "2"], ["1*", "1", "2"], ["1", "2", "3"], ["2", "3", "3"], ["3", "3", "4+"], ["4+", "4+", "4+"]];
const RISK = [["rendah", "sedang", "tinggi"], ["rendah", "sedang", "tinggi"], ["sedang", "tinggi", "sangat tinggi"], ["tinggi", "sangat tinggi", "sangat tinggi"], ["sangat tinggi", "sangat tinggi", "sangat tinggi"], ["sangat tinggi", "sangat tinggi", "sangat tinggi"]];
export function ckdEpi2021(cr: number, age: number, female: boolean): number { const k = female ? 0.7 : 0.9, a = female ? -0.241 : -0.302; return 142 * Math.pow(Math.min(cr / k, 1), a) * Math.pow(Math.max(cr / k, 1), -1.2) * Math.pow(0.9938, age) * (female ? 1.012 : 1); }
const kdigo: Tool = (hub, el) => {
	const s = tv(hub, "kdigo", () => ({ cr: 1.6, age: 58, f: false, direct: false, egfr: 45, acr: 120 }));
	const top = el.createDiv(); const box = el.createDiv("mp-bt-numgrid"); const out = el.createDiv();
	const build = () => {
		box.empty();
		if (s.direct) numIn(box, "eGFR", s.egfr, (v) => { s.egfr = v; keep(hub); res(); }, "mL/mnt/1,73m²");
		else { numIn(box, "Kreatinin serum", s.cr, (v) => { s.cr = v; keep(hub); res(); }, "mg/dL"); numIn(box, "Usia", s.age, (v) => { s.age = v; keep(hub); res(); }, "tahun"); const sx = box.createDiv(); field(sx, "Jenis kelamin", [["L", "Laki-laki"], ["P", "Perempuan"]], s.f ? "P" : "L", (v) => { s.f = v === "P"; keep(hub); res(); }); }
		numIn(box, "Albumin/kreatinin urin (UACR)", s.acr, (v) => { s.acr = v; keep(hub); res(); }, "mg/g");
		res();
	};
	chips(top, [["hitung", "Hitung eGFR (CKD-EPI 2021)"], ["langsung", "Masukkan eGFR langsung"]], s.direct ? "langsung" : "hitung", (v) => { s.direct = v === "langsung"; keep(hub); build(); }, "is-tabs");
	const res = () => {
		out.empty();
		const e = s.direct ? s.egfr : ckdEpi2021(s.cr, s.age, s.f);
		if (!Number.isFinite(e) || e <= 0) { out.createDiv({ cls: "mp-bt-empty", text: "Lengkapi data." }); return; }
		const gi = e >= 90 ? 0 : e >= 60 ? 1 : e >= 45 ? 2 : e >= 30 ? 3 : e >= 15 ? 4 : 5;
		const ai = !Number.isFinite(s.acr) ? 0 : s.acr < 30 ? 0 : s.acr <= 300 ? 1 : 2;
		const r = out.createDiv("mp-bt-resrow");
		ring(r, fmt(e, 0), Math.min(1, e / 120), HEAT[gi][ai], "eGFR", "mL/mnt/1,73 m²");
		verdict(r.createDiv("mp-grow"), HEAT[gi][ai], `${GC[gi][0]} ${["A1", "A2", "A3"][ai]} — risiko ${RISK[gi][ai]}`, [`Pantau eGFR & albuminuria **${MON[gi][ai].replace("*", "")}× per tahun**${MON[gi][ai].includes("*") ? " (bila memang PGK)" : ""}.`, "Diagnosis PGK butuh kelainan ≥ **3 bulan**."]);
		const tb = out.createDiv("mp-bt-heat");
		const hd = tb.createDiv("mp-bt-heatr is-h"); hd.createDiv({ cls: "mp-bt-heatc is-lab", text: "" }); for (const a of ["A1 < 30", "A2 30–300", "A3 > 300"]) hd.createDiv({ cls: "mp-bt-heatc is-lab", text: a });
		GC.forEach(([g, d], i) => { const row = tb.createDiv("mp-bt-heatr"); const l = row.createDiv({ cls: "mp-bt-heatc is-lab" }); l.createDiv({ cls: "mp-bt-heatg", text: g }); l.createDiv({ cls: "mp-bt-heatd", text: d }); for (let j = 0; j < 3; j++) { const c = row.createDiv({ cls: "mp-bt-heatc is-cell" + (i === gi && j === ai ? " is-on" : ""), text: MON[i][j] }); c.style.background = HEATC[i][j]; if (HEATC[i][j] === "#b91c1c") c.style.color = "#fff"; } });
		tb.createDiv({ cls: "mp-bt-heatn", text: "Angka di sel = frekuensi pemantauan per tahun · * bila memang PGK" });
		const w = sec(out, "Langkah kunci");
		const steps = ["Kendalikan TD (target < 120–130 sistolik sesuai toleransi) & gula darah.", ai >= 1 ? "Albuminuria → **ACE-inhibitor/ARB** dosis maksimal yang ditoleransi." : "", e >= 20 ? "Pertimbangkan **SGLT2-inhibitor** (eGFR ≥ 20) sesuai pedoman KDIGO 2024." : "", "Statin untuk usia ≥ 50 tahun.", "Hindari nefrotoksik (OAINS, kontras tanpa proteksi); **sesuaikan dosis obat** dengan eGFR.", gi >= 4 || ai === 2 ? "**Rujuk nefrologi**: eGFR < 30 atau UACR > 300 mg/g, atau penurunan cepat." : ""].filter(Boolean);
		const u = w.createEl("ul", { cls: "mp-bt-vu" }); steps.forEach((x) => rich(u.createEl("li"), x));
		const a = out.createDiv("mp-bt-acts"); btn(a, "Dosis obat sesuai ginjal →", () => hub.navigate("mdosis"), "is-sm");
		dzLinks(hub, out, ["ckd", "aki", "sindrom-nefrotik", "hipertensi", "dm2"]);
	};
	build();
	srcLine(el, "KDIGO 2024 Clinical Practice Guideline for CKD; Inker LA et al. NEJM 2021 (CKD-EPI 2021).");
};

const aki: Tool = (hub, el) => {
	const s = tv(hub, "aki", () => ({ base: 1.0, now: 2.2, d48: false, rrt: false, uo: 300, hrs: 12, bb: 60 }));
	const box = el.createDiv("mp-bt-numgrid"); const tg = el.createDiv(); const out = el.createDiv();
	numIn(box, "Kreatinin awal (baseline)", s.base, (v) => { s.base = v; keep(hub); res(); }, "mg/dL");
	numIn(box, "Kreatinin sekarang", s.now, (v) => { s.now = v; keep(hub); res(); }, "mg/dL");
	numIn(box, "Urin terkumpul", s.uo, (v) => { s.uo = v; keep(hub); res(); }, "mL");
	numIn(box, "Dalam waktu", s.hrs, (v) => { s.hrs = v; keep(hub); res(); }, "jam");
	numIn(box, "Berat badan", s.bb, (v) => { s.bb = v; keep(hub); res(); }, "kg");
	checks(tg, [["d48", "Kenaikan kreatinin ≥ 0,3 mg/dL terjadi dalam 48 jam"], ["rrt", "Sudah/perlu dialisis (terapi pengganti ginjal)"]], s as unknown as Record<string, boolean>, () => { keep(hub); res(); });
	const res = () => {
		out.empty();
		const ratio = s.now / s.base, rise = s.now - s.base; const ml = s.uo / s.bb / s.hrs;
		let sc = 0; const why: string[] = [];
		if (Number.isFinite(ratio)) { if (ratio >= 3 || s.now >= 4 || s.rrt) { sc = 3; why.push(s.rrt ? "Terapi pengganti ginjal" : ratio >= 3 ? `Kreatinin ${fmt(ratio, 1)}× baseline` : "Kreatinin ≥ 4,0 mg/dL"); } else if (ratio >= 2) { sc = 2; why.push(`Kreatinin ${fmt(ratio, 1)}× baseline`); } else if (ratio >= 1.5 || (s.d48 && rise >= 0.3)) { sc = 1; why.push(ratio >= 1.5 ? `Kreatinin ${fmt(ratio, 1)}× baseline` : "Naik ≥ 0,3 mg/dL dalam 48 jam"); } }
		let su = 0;
		if (Number.isFinite(ml)) { if ((ml < 0.3 && s.hrs >= 24) || (s.uo === 0 && s.hrs >= 12)) su = 3; else if (ml < 0.5 && s.hrs >= 12) su = 2; else if (ml < 0.5 && s.hrs >= 6) su = 1; }
		if (su) why.push(`Produksi urin ${fmt(ml, 2)} mL/kg/jam selama ${s.hrs} jam`);
		const st = Math.max(sc, su); const tone: Tone = st === 0 ? "green" : st === 1 ? "amber" : "red";
		const step = out.createDiv("mp-bt-aki");
		for (let i = 1; i <= 3; i++) { const b = step.createDiv("mp-bt-akis" + (i <= st ? " is-on" : "") + (i === st ? " is-cur" : "")); b.createDiv({ cls: "mp-bt-akin", text: String(i) }); b.createDiv({ cls: "mp-bt-akil", text: ["Stadium 1", "Stadium 2", "Stadium 3"][i - 1] }); }
		verdict(out, tone, st ? `AKI stadium ${st}` : "Belum memenuhi kriteria AKI", st ? why : [`Rasio kreatinin ${Number.isFinite(ratio) ? fmt(ratio, 2) : "–"}×, urin ${Number.isFinite(ml) ? fmt(ml, 2) : "–"} mL/kg/jam.`], "⚡");
		if (st) { const w = sec(out, "Bundel tata laksana AKI"); const u = w.createEl("ul", { cls: "mp-bt-vu" }); ["Hentikan/hindari obat nefrotoksik (OAINS, aminoglikosida, kontras); sesuaikan dosis obat.", "Nilai & optimalkan status volume dan tekanan perfusi (MAP ≥ 65).", "Pantau kreatinin & produksi urin (kateter bila perlu), elektrolit (K⁺), asam-basa.", "Cari penyebab: prerenal, renal, postrenal (USG; kateter bila retensi).", "Indikasi dialisis darurat (AEIOU): asidosis berat, hiperkalemia refrakter, intoksikasi, overload cairan, uremia (perikarditis/ensefalopati)."].forEach((x) => u.createEl("li", { text: x })); }
		const a = out.createDiv("mp-bt-acts"); btn(a, "Prerenal/renal/postrenal & FENa →", () => hub.navigate("mnefro"), "is-sm");
		dzLinks(hub, out, ["aki", "ckd"]);
	};
	res();
	srcLine(el, "KDIGO Clinical Practice Guideline for Acute Kidney Injury 2012.");
};

// ============================================================ OBGYN
const FETUS: [number, number, number, string, string][] = [
	[8, 1.6, 1, "🫐", "blueberry"], [9, 2.3, 2, "🍒", "ceri"], [10, 3.1, 4, "🍓", "stroberi"], [11, 4.1, 7, "🍋", "jeruk nipis kecil"], [12, 5.4, 14, "🍋", "jeruk nipis"], [13, 7.4, 23, "🍋", "lemon kecil"], [14, 8.7, 43, "🍋", "lemon"], [15, 10.1, 70, "🍎", "apel"], [16, 11.6, 100, "🥑", "alpukat"], [17, 13, 140, "🍐", "pir"], [18, 14.2, 190, "🫑", "paprika"], [19, 15.3, 240, "🥭", "mangga"],
	[20, 25.6, 300, "🍌", "pisang"], [21, 26.7, 360, "🥕", "wortel"], [22, 27.8, 430, "🍆", "terong kecil"], [23, 28.9, 501, "🌽", "jagung kecil"], [24, 30, 600, "🌽", "jagung"], [25, 34.6, 660, "🥦", "brokoli"], [26, 35.6, 760, "🥬", "selada"], [27, 36.6, 875, "🥦", "kembang kol"], [28, 37.6, 1005, "🍆", "terong"], [29, 38.6, 1153, "🎃", "labu kecil"], [30, 39.9, 1319, "🥬", "kubis"], [31, 41.1, 1502, "🥥", "kelapa"],
	[32, 42.4, 1702, "🍍", "nanas kecil"], [33, 43.7, 1918, "🍍", "nanas"], [34, 45, 2146, "🍈", "melon"], [35, 46.2, 2383, "🍈", "melon madu"], [36, 47.4, 2622, "🥭", "pepaya"], [37, 48.6, 2859, "🍉", "semangka kecil"], [38, 49.8, 3083, "🍉", "semangka kecil"], [39, 50.7, 3288, "🍉", "semangka"], [40, 51.2, 3462, "🎃", "labu besar"],
];
const MILE: [number, string][] = [[12, "K1 & USG trimester 1 oleh dokter, skrining Hb, HIV-sifilis-hepatitis B"], [20, "Gerak janin mulai terasa (quickening 18–20 mgg)"], [24, "Skrining DM gestasional (TTGO 24–28 mgg)"], [28, "Masuk trimester 3; hitung gerak janin ≥ 10 kali/12 jam"], [36, "USG trimester 3 oleh dokter, rencana persalinan"], [37, "Aterm (37–42 minggu)"]];
const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const janin: Tool = (hub, el) => {
	const def = new Date(Date.now() - 24 * 7 * 864e5);
	const s = tv(hub, "janin", () => ({ hpht: isoD(def) }));
	const top = el.createDiv("mp-bt-preg"); const out = el.createDiv();
	const f = top.createDiv("mp-bt-num"); f.createEl("label", { cls: "mp-bt-numl", text: "Hari pertama haid terakhir (HPHT)" });
	const inp = f.createDiv("mp-bt-numb").createEl("input", { type: "date", cls: "mp-bt-numi" }); inp.value = s.hpht;
	inp.onchange = () => { if (inp.value) { s.hpht = inp.value; keep(hub); res(); } };
	const res = () => {
		out.empty();
		const h = new Date(s.hpht + "T00:00:00"); const days = Math.floor((Date.now() - h.getTime()) / 864e5);
		if (!Number.isFinite(days) || days < 0 || days > 300) { verdict(out, "amber", "Periksa kembali HPHT", ["Usia kehamilan di luar 0–42 minggu."]); return; }
		const w = Math.floor(days / 7), d = days % 7; const hpl = new Date(h); hpl.setDate(hpl.getDate() + 7); hpl.setMonth(hpl.getMonth() - 3); hpl.setFullYear(hpl.getFullYear() + 1); const left = Math.ceil((hpl.getTime() - Date.now()) / 864e5);
		const tri = w < 14 ? 1 : w < 28 ? 2 : 3;
		const card = out.createDiv("mp-bt-pregc");
		const ringW = card.createDiv("mp-bt-pring"); const sv = svg(ringW, 220, 220, "mp-bt-prsvg");
		const C = 2 * Math.PI * 90;
		S("circle", { cx: 110, cy: 110, r: 90, class: "mp-bt-prtrack" }, sv);
		for (const [a, b, cl] of [[0, 13, "t1"], [13, 27, "t2"], [27, 40, "t3"]] as [number, number, string][]) S("circle", { cx: 110, cy: 110, r: 90, class: "mp-bt-prseg is-" + cl, "stroke-dasharray": `${((b - a) / 40) * C} ${C}`, "stroke-dashoffset": String(-(a / 40) * C), transform: "rotate(-90 110 110)" }, sv);
		S("circle", { cx: 110, cy: 110, r: 90, class: "mp-bt-prprog", "stroke-dasharray": `${(Math.min(40, days / 7) / 40) * C} ${C}`, transform: "rotate(-90 110 110)" }, sv);
		for (const [mw] of MILE) { const a = (mw / 40) * Math.PI * 2 - Math.PI / 2; S("circle", { cx: 110 + 90 * Math.cos(a), cy: 110 + 90 * Math.sin(a), r: 5, class: "mp-bt-prmile" + (w >= mw ? " is-done" : "") }, sv); }
		const fe = FETUS.find((x) => x[0] === Math.max(8, Math.min(40, w)));
		txt(sv, 110, 98, fe && w >= 8 ? fe[3] : "🌱", { "text-anchor": "middle", class: "mp-bt-premo", style: `font-size:${w >= 8 ? 26 + Math.min(40, w) * 0.6 : 30}px` });
		txt(sv, 110, 140, `${w} mgg ${d} hr`, { "text-anchor": "middle", class: "mp-bt-prw" });
		txt(sv, 110, 160, `Trimester ${tri}`, { "text-anchor": "middle", class: "mp-bt-prt" });
		const inf = card.createDiv("mp-bt-preginf");
		const kv = (k: string, v: string) => { const r = inf.createDiv("mp-bt-kv"); r.createSpan({ text: k }); r.createSpan({ cls: "mp-bt-kvv", text: v }); };
		kv("Usia kehamilan", `${w} minggu ${d} hari`); kv("HPL (Naegele)", hpl.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })); kv("Menuju HPL", left > 0 ? `${left} hari lagi` : left === 0 ? "hari ini" : `lewat ${-left} hari`);
		if (fe && w >= 8) { kv("Janin kira-kira", `${fmt(fe[1])} cm · ${fmt(fe[2], 0)} g`); inf.createDiv({ cls: "mp-bt-fruit", text: `Sebesar ${fe[4]} ${fe[3]}` }); }
		else inf.createDiv({ cls: "mp-bt-fruit", text: "Masa embrio — organogenesis: hindari obat teratogenik, lanjutkan asam folat." });
		const tl = sec(out, "Tonggak penting", "Buku KIA · ANC minimal 6× (2-1-3), 2× oleh dokter");
		const ul = tl.createDiv("mp-bt-mile");
		MILE.forEach(([mw, t], i) => { const r = ul.createDiv("mp-bt-milr" + (w >= mw ? " is-done" : w >= mw - 4 ? " is-soon" : "")); r.style.setProperty("--i", String(i)); r.createSpan({ cls: "mp-bt-milw", text: `${mw} mgg` }); r.createSpan({ cls: "mp-bt-milt", text: t }); });
		if (w >= 42) verdict(out, "red", "Kehamilan ≥ 42 minggu (posterm)", ["Rujuk untuk evaluasi kesejahteraan janin & terminasi."]);
		dzLinks(hub, out, ["kehamilan-normal", "emesis-gravidarum", "anemia-kehamilan", "dmg", "posterm"]);
	};
	res();
	srcLine(el, "Buku Kesehatan Ibu dan Anak (Kemenkes 2024); Permenkes 21/2021; perkiraan ukuran janin dari kurva pertumbuhan Hadlock.");
};

const TFU_POS: [number, number, string][] = [[12, 0.17, "1–2 jari di atas simfisis"], [16, 0.25, "pertengahan simfisis–pusat"], [20, 0.36, "3 jari di bawah pusat"], [24, 0.5, "setinggi pusat"], [28, 0.64, "3 jari di atas pusat"], [32, 0.75, "pertengahan pusat–prosesus xifoideus"], [36, 0.9, "3 jari di bawah prosesus xifoideus"], [40, 0.78, "pertengahan pusat–prosesus xifoideus (kepala masuk PAP)"]];
const tfu: Tool = (hub, el) => {
	const s = tv(hub, "tfu", () => ({ uk: 28, cm: 28, masuk: false }));
	const stage = el.createDiv("mp-bt-tfustage"); const art = stage.createDiv("mp-bt-tfuart"); const cap = stage.createDiv("mp-bt-tfucap");
	const ctl = el.createDiv(); const out = el.createDiv();
	const frac = (uk: number) => { const p = TFU_POS; if (uk <= p[0][0]) return p[0][1] * (uk / 12); for (let i = 1; i < p.length; i++) if (uk <= p[i][0]) { const [a, fa] = p[i - 1], [b, fb] = p[i]; return fa + ((uk - a) / (b - a)) * (fb - fa); } return p[p.length - 1][1]; };
	const draw = () => {
		art.empty();
		const sv = svg(art, 260, 300, "mp-bt-belly");
		const sym = 266, xi = 44, cx = 100; const f = frac(s.uk); const fy = sym - f * (sym - xi); const hw = 20 + f * 44;
		S("path", { d: "M 30 12 Q 20 120 32 200 Q 44 274 100 294 Q 156 274 168 200 Q 180 120 170 12 Z", class: "mp-bt-torso" }, sv);
		S("path", { d: `M ${cx - 16} ${sym} C ${cx - hw - 6} ${sym - 22} ${cx - hw} ${fy + 34} ${cx - hw * 0.82} ${fy + 12} Q ${cx} ${fy - 14} ${cx + hw * 0.82} ${fy + 12} C ${cx + hw} ${fy + 34} ${cx + hw + 6} ${sym - 22} ${cx + 16} ${sym} Z`, class: "mp-bt-uterus" }, sv);
		const by = (fy + sym) / 2 + 4; const bry = Math.max(8, (sym - fy) * 0.3); const brx = Math.max(6, hw * 0.5);
		S("ellipse", { cx, cy: by, rx: brx, ry: bry, class: "mp-bt-baby" }, sv);
		S("circle", { cx, cy: by + bry * 0.55, r: Math.max(4, Math.min(brx, bry) * 0.62), class: "mp-bt-babyh" }, sv);
		for (const [y, t] of [[sym, "Simfisis"], [155, "Pusat"], [xi, "Proc. xifoideus"]] as [number, string][]) { S("line", { x1: 22, x2: 176, y1: y, y2: y, class: "mp-bt-land" }, sv); txt(sv, 180, y + 4, t, { class: "mp-bt-landt" }); }
		S("circle", { cx, cy: 155, r: 4, class: "mp-bt-umb" }, sv);
		S("line", { x1: 22, x2: 176, y1: fy, y2: fy, class: "mp-bt-fundus" }, sv);
		txt(sv, 180, fy + 4, `Fundus ${s.uk} mgg`, { class: "mp-bt-fundt" });
		const near = TFU_POS.reduce((a, b) => (Math.abs(b[0] - s.uk) < Math.abs(a[0] - s.uk) ? b : a));
		cap.setText(`${s.uk} minggu → fundus ± ${near[0] === s.uk ? near[2] : `dekat ${near[2]}`}${s.uk >= 20 && s.uk <= 36 ? ` · TFU ≈ ${s.uk} cm (McDonald ± 2)` : ""}`);
	};
	slider(ctl, { label: "Usia kehamilan", v: s.uk, min: 12, max: 40, unit: "minggu", on: (v) => { s.uk = v; keep(hub); draw(); res(); } });
	const g = ctl.createDiv("mp-bt-numgrid");
	numIn(g, "TFU diukur (McDonald)", s.cm, (v) => { s.cm = v; keep(hub); res(); }, "cm");
	const tg = g.createDiv(); field(tg, "Kepala janin", [["belum", "Belum masuk PAP (n=12)"], ["masuk", "Sudah masuk PAP (n=11)"]], s.masuk ? "masuk" : "belum", (v) => { s.masuk = v === "masuk"; keep(hub); res(); });
	const res = () => {
		out.empty(); const n = s.masuk ? 11 : 12; const tbj = (s.cm - n) * 155;
		if (!Number.isFinite(tbj) || tbj <= 0) { out.createDiv({ cls: "mp-bt-empty", text: "Isi TFU dalam cm." }); return; }
		const aterm = s.uk >= 37; const low = tbj < 2500 && aterm; const big = tbj > 4000;
		const tone: Tone = big ? "red" : low ? "amber" : "green";
		const r = out.createDiv("mp-bt-resrow"); ring(r, fmt(tbj, 0), Math.min(1, tbj / 4500), tone, "TBJ (gram)", `(${fmt(s.cm)} − ${n}) × 155`);
		const gap = Math.abs(s.cm - s.uk);
		verdict(r.createDiv("mp-grow"), tone, big ? "Taksiran > 4.000 g (makrosomia)" : low ? "Taksiran < 2.500 g pada kehamilan aterm" : `Taksiran berat janin ${fmt(tbj, 0)} g`, [big ? "Waspada DM gestasional, distosia bahu — rencana persalinan di fasilitas memadai." : low ? "Curigai pertumbuhan janin terhambat — konfirmasi USG (biometri, cairan ketuban, Doppler)." : aterm ? "Sesuai rentang normal aterm (2.500–4.000 g)." : `Usia kehamilan ${s.uk} minggu — rumus paling bermakna mendekati aterm.`, s.uk >= 20 && s.uk <= 36 && gap > 2 ? `TFU ${fmt(s.cm)} cm berbeda > 2 cm dari usia kehamilan (${s.uk} mgg) → evaluasi: salah HPHT, PJT/makrosomia, polihidramnion/oligohidramnion, gemelli.` : "", "Rumus Johnson-Toshach kurang akurat pada obesitas, polihidramnion, gemelli — konfirmasi USG."].filter(Boolean));
		dzLinks(hub, out, ["pjt", "dmg", "polihidramnion", "gemelli"]);
	};
	draw(); res();
	srcLine(el, "Buku Ajar Obstetri (Sarwono Prawirohardjo); rumus Johnson-Toshach (1954); McDonald.");
};

interface Ab { k: string; t: string; tone: Tone; os: "t" | "b"; jar: "0" | "s" | "all"; tx: string[] }
const AB: Ab[] = [
	{ k: "iminens", t: "Abortus iminens", tone: "amber", os: "t", jar: "0", tx: ["Kehamilan masih dapat dipertahankan.", "Tirah baring relatif, hindari aktivitas berat & hubungan seksual.", "USG: konfirmasi janin hidup; kontrol bila perdarahan bertambah."] },
	{ k: "insipiens", t: "Abortus insipiens", tone: "red", os: "b", jar: "0", tx: ["Kehamilan tidak dapat dipertahankan.", "Evakuasi hasil konsepsi (AVM/kuretase) atau misoprostol sesuai protokol.", "Atasi perdarahan, pasang infus."] },
	{ k: "inkomplit", t: "Abortus inkomplit", tone: "red", os: "b", jar: "s", tx: ["Sebagian hasil konsepsi sudah keluar.", "Evakuasi sisa konsepsi (AVM/kuretase) segera; atasi syok bila ada.", "Uterotonika setelah evakuasi; antibiotik bila tanda infeksi."] },
	{ k: "komplit", t: "Abortus komplit", tone: "green", os: "t", jar: "all", tx: ["Seluruh hasil konsepsi telah keluar, uterus mengecil, perdarahan sedikit.", "Tidak perlu evakuasi; observasi perdarahan.", "Konseling, tablet Fe, KB pasca-keguguran."] },
	{ k: "missed", t: "Missed abortion", tone: "amber", os: "t", jar: "0", tx: ["Janin mati tetapi belum keluar; uterus lebih kecil dari usia kehamilan.", "Evakuasi terencana (misoprostol/AVM/kuretase).", "Periksa faktor pembekuan bila janin mati > 4 minggu."] },
];
function uterusArt(host: HTMLElement, a: Ab, small: boolean) {
	host.empty();
	const sv = svg(host, 240, 240, "mp-bt-utr");
	const k = small ? 0.82 : 1;
	S("path", { d: `M ${120 - 70 * k} ${40} Q ${120 - 86 * k} ${120} ${120 - 22} ${170} L ${120 - 14} 206 L ${120 + 14} 206 L ${120 + 22} 170 Q ${120 + 86 * k} 120 ${120 + 70 * k} 40 Q 120 ${10} ${120 - 70 * k} 40 Z`, class: "mp-bt-utw" }, sv);
	S("path", { d: `M ${120 - 48 * k} 52 Q ${120 - 60 * k} 116 ${120 - 12} 164 L 120 ${a.os === "b" ? 210 : 172} L ${120 + 12} 164 Q ${120 + 60 * k} 116 ${120 + 48 * k} 52 Q 120 32 ${120 - 48 * k} 52 Z`, class: "mp-bt-utc" }, sv);
	const ox = a.os === "b" ? 10 : 2;
	S("rect", { x: 120 - ox, y: 168, width: ox * 2, height: 40, rx: ox, class: "mp-bt-utos" + (a.os === "b" ? " is-open" : "") }, sv);
	txt(sv, 120, 232, a.os === "b" ? "OUI terbuka" : "OUI tertutup", { "text-anchor": "middle", class: "mp-bt-utl" });
	if (a.jar !== "all") {
		const y = a.jar === "s" ? 150 : 90;
		const sac = S("g", { class: "mp-bt-sac" }, sv);
		S("ellipse", { cx: 120, cy: y, rx: 30 * k, ry: 34 * k, class: "mp-bt-sacb" + (a.k === "missed" ? " is-dead" : "") }, sac);
		S("circle", { cx: 120, cy: y + 4, r: 9 * k, class: "mp-bt-emb" + (a.k === "missed" ? " is-dead" : "") }, sac);
		if (a.k !== "missed" && a.k !== "insipiens" && a.k !== "inkomplit") { const hb = S("text", { x: 150, y: y - 24, class: "mp-bt-hb" }, sv); hb.textContent = "♥"; }
	}
	if (a.jar === "s" || a.jar === "all") S("ellipse", { cx: 120, cy: 226 - (a.jar === "all" ? 0 : 6), rx: 18, ry: 8, class: "mp-bt-tissue" }, sv);
	const drops = a.k === "komplit" || a.k === "iminens" || a.k === "missed" ? 1 : 3;
	for (let i = 0; i < drops; i++) S("path", { d: `M ${110 + i * 10} ${212 + i * 4} q 4 8 0 12 q -4 -4 0 -12 Z`, class: "mp-bt-drop", style: `--i:${i}` }, sv);
}
const abortus: Tool = (hub, el) => {
	const s = tv(hub, "abortus", () => ({ tab: "ab", os: "t", jar: "0", dead: false, small: false, inf: false, hap: "" }));
	chips(el, [["ab", "Usia kehamilan < 20 minggu"], ["hap", "≥ 20 minggu (HAP)"]], s.tab, (v) => { s.tab = v; keep(hub); draw(); }, "is-tabs");
	const host = el.createDiv();
	const draw = () => {
		host.empty();
		if (s.tab === "hap") {
			const HAP: [string, string, Tone, string[]][] = [
				["pp", "Plasenta previa", "red", ["Perdarahan **merah segar, tanpa nyeri**, berulang; sering saat istirahat/tidur", "Uterus lembek, tidak tegang; bagian terbawah janin tinggi/malpresentasi", "Janin umumnya baik", "**JANGAN periksa dalam (VT)** — USG transabdominal; rujuk ke RS dengan kamar operasi & darah"]],
				["sp", "Solusio plasenta", "red", ["Perdarahan **kehitaman disertai nyeri** perut hebat", "Uterus **tegang/keras seperti papan**, nyeri tekan", "Gawat janin/DJJ hilang; syok tidak sebanding perdarahan luar", "Faktor risiko: hipertensi/preeklamsia, trauma, KPD lama — stabilisasi & terminasi segera"]],
				["vp", "Vasa previa", "red", ["Perdarahan segera setelah ketuban pecah", "Darah janin → gawat janin cepat (bradikardia) sementara ibu stabil", "Seksio sesarea segera"]],
				["ru", "Ruptur uteri", "red", ["Nyeri hebat mendadak saat persalinan (riwayat SC/partus macet), his berhenti", "Bagian janin mudah diraba di bawah dinding perut, syok", "Laparotomi segera"]],
			];
			const cmp = host.createDiv("mp-bt-hap");
			for (const [k, t, tone, xs] of HAP) { const b = cmp.createEl("button", { cls: "mp-bt-hapb" + (s.hap === k ? " is-on" : "") }); b.createDiv({ cls: "mp-bt-hapt", text: t }); b.onclick = () => { s.hap = s.hap === k ? "" : k; keep(hub); draw(); }; if (s.hap === k) { const v = verdict(host, tone, t, xs); v.addClass("mp-bt-hapv"); } }
			note(host, "Pembeda cepat: **tanpa nyeri + merah segar = previa**; **nyeri + uterus tegang + gawat janin = solusio**.");
			dzLinks(hub, host, ["plasenta-previa", "solusio-plasenta", "ruptur-uteri", "hpp"]);
			return;
		}
		const wrap = host.createDiv("mp-bt-abwrap2"); const art = wrap.createDiv("mp-bt-utart"); const ctl = wrap.createDiv();
		field(ctl, "Ostium uteri internum (OUI)", [["t", "Tertutup"], ["b", "Terbuka"]], s.os, (v) => { s.os = v; keep(hub); draw(); });
		field(ctl, "Jaringan konsepsi", [["0", "Belum keluar"], ["s", "Sebagian keluar"], ["all", "Seluruhnya keluar"]], s.jar, (v) => { s.jar = v; keep(hub); draw(); });
		checks(ctl, [["dead", "Janin mati (DJJ/aktivitas jantung −)"], ["small", "Uterus lebih kecil dari usia kehamilan"], ["inf", "Demam, nyeri tekan, sekret berbau"]], s as unknown as Record<string, boolean>, () => { keep(hub); draw(); });
		let a: Ab;
		if (s.jar === "all") a = AB[3]; else if (s.jar === "s") a = AB[2]; else if (s.os === "b") a = AB[1]; else if (s.dead) a = AB[4]; else a = AB[0];
		uterusArt(art, a, s.small || a.k === "komplit" || a.k === "missed");
		const out = host.createDiv();
		verdict(out, s.inf ? "red" : a.tone, a.t + (s.inf ? " + infeksi (abortus septik)" : ""), [...a.tx, ...(s.inf ? ["**Abortus infeksiosus/septik**: antibiotik IV spektrum luas segera, lalu evakuasi; waspada syok sepsis."] : [])], "🩸");
		const tb = out.createDiv("mp-bt-abtab");
		const hd = tb.createDiv("mp-bt-abtr is-h"); for (const h of ["Jenis", "OUI", "Jaringan", "Uterus"]) hd.createDiv({ text: h });
		for (const x of AB) { const r = tb.createDiv("mp-bt-abtr" + (x.k === a.k ? " is-on" : "")); r.createDiv({ text: ((t) => t.charAt(0).toUpperCase() + t.slice(1))(x.t.replace("Abortus ", "")) }); r.createDiv({ text: x.os === "t" ? "tertutup" : "terbuka" }); r.createDiv({ text: x.jar === "0" ? "belum keluar" : x.jar === "s" ? "sebagian" : "seluruh" }); r.createDiv({ text: x.k === "komplit" || x.k === "missed" ? "lebih kecil" : "sesuai" }); }
		note(out, "Nyeri hebat + uterus kecil + nyeri adneksa + tes hamil (+) → curigai **kehamilan ektopik terganggu**. Uterus lebih besar + gelembung + hiperemesis → **mola hidatidosa**.", "⚠️");
		dzLinks(hub, out, ["abortus", "kehamilan-ektopik", "mola"]);
	};
	draw();
	srcLine(el, "Buku Saku Pelayanan Kesehatan Ibu (Kemenkes/WHO 2013); PNPK Perdarahan pada Kehamilan.");
};

// ============================================================ ENDOKRIN
const dm: Tool = (hub, el) => {
	const s = tv(hub, "dm", () => ({ gdp: 118, ttgo: NaN as number, gds: NaN as number, a1c: 6.1, klasik: false }));
	const g = el.createDiv("mp-bt-numgrid"); const tg = el.createDiv(); const out = el.createDiv();
	numIn(g, "GD puasa (≥ 8 jam)", s.gdp, (v) => { s.gdp = v; keep(hub); res(); }, "mg/dL");
	numIn(g, "GD 2 jam TTGO (75 g)", s.ttgo, (v) => { s.ttgo = v; keep(hub); res(); }, "mg/dL");
	numIn(g, "GD sewaktu", s.gds, (v) => { s.gds = v; keep(hub); res(); }, "mg/dL");
	numIn(g, "HbA1c (metode NGSP)", s.a1c, (v) => { s.a1c = v; keep(hub); res(); }, "%");
	checks(tg, [["klasik", "Ada gejala klasik", "poliuria, polidipsia, polifagia, berat badan turun tanpa sebab"]], s as unknown as Record<string, boolean>, () => { keep(hub); res(); });
	const res = () => {
		out.empty(); const tags: string[] = []; let dmN = 0, pre = 0;
		const Z1: [number, Tone, string][] = [[100, "green", "Normal"], [126, "amber", "GDPT"], [400, "red", "DM"]];
		const Z2: [number, Tone, string][] = [[140, "green", "Normal"], [200, "amber", "TGT"], [400, "red", "DM"]];
		const Z4: [number, Tone, string][] = [[5.7, "green", "Normal"], [6.5, "amber", "Prediabetes"], [14, "red", "DM"]];
		const w = out.createDiv("mp-bt-bands");
		band(w, { label: "GD puasa", v: s.gdp, min: 60, max: 200, unit: "mg/dL", zones: Z1 });
		band(w, { label: "TTGO 2 jam", v: s.ttgo, min: 60, max: 300, unit: "mg/dL", zones: Z2 });
		band(w, { label: "HbA1c", v: s.a1c, min: 4, max: 10, unit: "%", zones: Z4 });
		band(w, { label: "GD sewaktu", v: s.gds, min: 60, max: 400, unit: "mg/dL", zones: [[200, "slate", "< 200"], [400, "red", "≥ 200"]] });
		if (Number.isFinite(s.gdp)) { const z = zoneOf(s.gdp, Z1); if (z[2] === "DM") { dmN++; tags.push("GDP ≥ 126"); } else if (z[2] !== "Normal") { pre++; tags.push("GDPT (GDP 100–125)"); } }
		if (Number.isFinite(s.ttgo)) { const z = zoneOf(s.ttgo, Z2); if (z[2] === "DM") { dmN++; tags.push("TTGO ≥ 200"); } else if (z[2] !== "Normal") { pre++; tags.push("TGT (TTGO 140–199)"); } }
		if (Number.isFinite(s.a1c)) { const z = zoneOf(s.a1c, Z4); if (z[2] === "DM") { dmN++; tags.push("HbA1c ≥ 6,5%"); } else if (z[2] !== "Normal") { pre++; tags.push("HbA1c 5,7–6,4%"); } }
		if (Number.isFinite(s.gds) && s.gds >= 200 && s.klasik) { dmN += 2; tags.push("GDS ≥ 200 + gejala klasik"); }
		const eag = Number.isFinite(s.a1c) ? 28.7 * s.a1c - 46.7 : NaN;
		if (dmN) verdict(out, "red", "Memenuhi kriteria diabetes melitus", [`Kriteria: ${tags.filter((t) => /≥|\+/.test(t)).join(", ")}.`, dmN < 2 && !s.klasik ? "Tanpa gejala klasik & hanya satu kriteria → **ulangi pemeriksaan** pada hari lain untuk konfirmasi." : "Diagnosis tegak.", "Mulai edukasi, terapi nutrisi medis, aktivitas fisik; metformin bila tidak ada kontraindikasi. Target HbA1c umumnya < 7%."], "🩸");
		else if (pre) verdict(out, "amber", "Prediabetes", [tags.join(" · ") + ".", "Gaya hidup: turunkan BB 5–10%, aktivitas ≥ 150 menit/minggu, kurangi gula & karbohidrat olahan.", "Skrining ulang tiap 1 tahun."], "⚠️");
		else verdict(out, "green", "Tidak memenuhi kriteria DM/prediabetes", ["Skrining ulang tiap 3 tahun bila berisiko (IMT ≥ 23, riwayat keluarga, hipertensi, dislipidemia)."], "✅");
		if (Number.isFinite(eag)) note(out, `HbA1c ${fmt(s.a1c)}% ≈ rerata glukosa **${fmt(eag, 0)} mg/dL** (eAG = 28,7 × A1c − 46,7).`);
		dzLinks(hub, out, ["dm2", "prediabetes", "dm1", "kad", "hipoglikemia"]);
	};
	res();
	srcLine(el, "Kriteria diagnosis: PERKENI. Pedoman Pengelolaan dan Pencegahan DM Tipe 2 di Indonesia 2021; ADA Standards of Care 2025. Tata laksana: Konsensus ADA/EASD 2026 (Diabetes Care 2026;49:2166–2210).");
};

const WAYNE_SY: TItem[] = [{ k: "dys", t: "Sesak saat aktivitas", pts: 1 }, { k: "pal", t: "Berdebar", pts: 2 }, { k: "tir", t: "Mudah lelah", pts: 2 }, { k: "hot", t: "Lebih suka udara panas", pts: -5 }, { k: "cold", t: "Lebih suka udara dingin", pts: 5 }, { k: "swe", t: "Keringat berlebih", pts: 3 }, { k: "ner", t: "Gugup/gelisah", pts: 2 }];
const WAYNE_SG: [string, string, number, number][] = [["thy", "Tiroid teraba membesar", 3, -3], ["bru", "Bruit di atas tiroid", 2, -2], ["exo", "Eksoftalmus", 2, 0], ["ret", "Retraksi palpebra", 2, 0], ["lag", "Lid lag", 1, 0], ["hyk", "Hiperkinesis", 4, -2], ["hhot", "Telapak tangan hangat", 2, -2], ["hmo", "Telapak tangan lembap", 1, -1], ["af", "Fibrilasi atrium", 4, 0]];
const TSH: [string, string, string, Tone][] = [
	["L", "H", "Hipertiroid primer (Graves, struma nodosa toksik, tiroiditis fase awal)", "red"], ["L", "N", "Hipertiroid subklinis — cek FT3 (T3-toksikosis), efek obat/penyakit non-tiroid", "amber"], ["L", "L", "Hipotiroid sentral (hipofisis/hipotalamus) atau sick euthyroid", "amber"],
	["N", "H", "Ulangi/konfirmasi: interferensi assay, obat (amiodaron, heparin), resistensi hormon tiroid", "amber"], ["N", "N", "Eutiroid", "green"], ["N", "L", "Hipotiroid sentral dini, sick euthyroid, obat (fenitoin) — ulangi", "amber"],
	["H", "H", "TSHoma atau resistensi hormon tiroid (jarang) — rujuk", "red"], ["H", "N", "Hipotiroid subklinis (Hashimoto awal, pemulihan tiroiditis)", "amber"], ["H", "L", "Hipotiroid primer (Hashimoto, pasca-tiroidektomi/RAI, defisiensi iodium)", "blue"],
];
const tiroid: Tool = (hub, el) => {
	const s = tv(hub, "tiroid", () => ({ tab: "wayne", sy: {} as Record<string, boolean>, sg: {} as Record<string, boolean>, app: "n", wt: "n", pulse: "m", tsh: "L", ft4: "H" }));
	chips(el, [["wayne", "Indeks Wayne"], ["lab", "Peta TSH–FT4"]], s.tab, (v) => { s.tab = v; keep(hub); draw(); }, "is-tabs");
	const host = el.createDiv();
	const thy = (h: HTMLElement, tone: Tone) => { const sv = svg(h, 220, 110, "mp-bt-thy is-" + tone); S("path", { d: "M 110 70 Q 96 96 62 92 Q 26 86 30 52 Q 34 18 62 22 Q 88 26 100 52 Q 104 62 110 64 Q 116 62 120 52 Q 132 26 158 22 Q 186 18 190 52 Q 194 86 158 92 Q 124 96 110 70 Z", class: "mp-bt-thyb" }, sv); S("path", { d: "M 100 52 Q 110 74 120 52", class: "mp-bt-thyi" }, sv); S("rect", { x: 104, y: 4, width: 12, height: 100, rx: 6, class: "mp-bt-trach" }, sv); };
	const draw = () => {
		host.empty();
		if (s.tab === "lab") {
			const g = host.createDiv("mp-bt-2col"); const a = g.createDiv(), b = g.createDiv();
			field(a, "TSH", [["L", "Rendah"], ["N", "Normal"], ["H", "Tinggi"]], s.tsh, (v) => { s.tsh = v; keep(hub); draw(); });
			field(b, "FT4", [["L", "Rendah"], ["N", "Normal"], ["H", "Tinggi"]], s.ft4, (v) => { s.ft4 = v; keep(hub); draw(); });
			const hit = TSH.find((x) => x[0] === s.tsh && x[1] === s.ft4)!;
			thy(host.createDiv("mp-bt-thywrap"), hit[3]);
			const grid = host.createDiv("mp-bt-tgrid");
			grid.createDiv({ cls: "mp-bt-tg is-lab", text: "TSH ↓ / FT4 →" }); for (const f of ["Rendah", "Normal", "Tinggi"]) grid.createDiv({ cls: "mp-bt-tg is-lab", text: f });
			for (const t of ["L", "N", "H"]) { grid.createDiv({ cls: "mp-bt-tg is-lab", text: t === "L" ? "Rendah" : t === "N" ? "Normal" : "Tinggi" }); for (const f of ["L", "N", "H"]) { const x = TSH.find((y) => y[0] === t && y[1] === f)!; const c = grid.createEl("button", { cls: `mp-bt-tg is-cell is-${x[3]}` + (t === s.tsh && f === s.ft4 ? " is-on" : ""), text: x[2].split(" (")[0].split(" —")[0] }); c.onclick = () => { s.tsh = t; s.ft4 = f; keep(hub); draw(); }; } }
			verdict(host, hit[3], hit[2], []);
			dzLinks(hub, host, ["hipertiroid", "hipotiroid", "goiter", "nodul-tiroid"]);
			return;
		}
		const box = host.createDiv(); const out = host.createDiv();
		const w1 = sec(box, "Gejala", "ada = poin");
		tiles(w1, WAYNE_SY, s.sy, () => { keep(hub); res(); });
		const w1b = w1.createDiv("mp-bt-2col"); const ap = w1b.createDiv(), wt = w1b.createDiv();
		field(ap, "Nafsu makan", [["n", "Biasa (0)"], ["up", "Meningkat (+3)"], ["down", "Menurun (−3)"]], s.app, (v) => { s.app = v; keep(hub); res(); });
		field(wt, "Berat badan", [["n", "Tetap (0)"], ["up", "Naik (−3)"], ["down", "Turun (+3)"]], s.wt, (v) => { s.wt = v; keep(hub); res(); });
		const w2 = sec(box, "Tanda", "ada = poin plus · tidak ada = poin minus");
		tiles(w2, WAYNE_SG.map(([k, t, p, n]) => ({ k, t, pts: p, off: n, sub: n ? `tidak ada: ${n}` : "" })), s.sg, () => { keep(hub); res(); });
		field(w2, "Nadi istirahat", [["lo", "< 80 x/mnt (−3)"], ["m", "80–90 (0)"], ["hi", "> 90 x/mnt (+3)"]], s.pulse, (v) => { s.pulse = v; keep(hub); res(); });
		const res = () => {
			out.empty();
			const sy = tileSum(WAYNE_SY, s.sy) + (s.app === "up" ? 3 : s.app === "down" ? -3 : 0) + (s.wt === "up" ? -3 : s.wt === "down" ? 3 : 0);
			const sg = WAYNE_SG.reduce((a, [k, , p, n]) => a + (s.sg[k] ? p : n), 0) + (s.pulse === "lo" ? -3 : s.pulse === "hi" ? 3 : 0);
			const t = sy + sg; const tone: Tone = t >= 20 ? "red" : t >= 11 ? "amber" : "green";
			const r = out.createDiv("mp-bt-resrow"); const h = r.createDiv(); thy(h, tone); ring(r, String(t), Math.max(0, Math.min(1, (t + 10) / 50)), tone, "Indeks Wayne", `gejala ${sy} · tanda ${sg}`);
			verdict(out, tone, t >= 20 ? "Hipertiroid (toksik)" : t >= 11 ? "Meragukan (equivocal)" : "Eutiroid", [t >= 11 ? "Konfirmasi dengan **TSH & FT4** (lihat tab Peta TSH–FT4)." : "Hipertiroid klinis tidak mungkin.", t >= 20 ? "Beta-bloker (propranolol) untuk gejala adrenergik; tionamid sesuai pedoman setelah konfirmasi lab." : ""].filter(Boolean));
			dzLinks(hub, out, ["hipertiroid", "goiter"]);
		};
		res();
	};
	draw();
	srcLine(el, "Crooks J, Murray IP, Wayne EJ. Q J Med 1959 (indeks Wayne); ATA Guidelines Hyperthyroidism 2016.");
};

const metsin: Tool = (hub, el) => {
	const s = tv(hub, "metsin", () => ({ f: false, lp: 94, tg: 170, hdl: 38, sy: 134, di: 86, gdp: 104, txTg: false, txHdl: false, txBp: false, txGd: false, bb: 72, tb: 165 }));
	const g = el.createDiv("mp-bt-numgrid"); const tg = el.createDiv(); const out = el.createDiv();
	const sx = g.createDiv(); field(sx, "Jenis kelamin", [["L", "Laki-laki"], ["P", "Perempuan"]], s.f ? "P" : "L", (v) => { s.f = v === "P"; keep(hub); res(); });
	numIn(g, "Lingkar pinggang", s.lp, (v) => { s.lp = v; keep(hub); res(); }, "cm");
	numIn(g, "Trigliserida", s.tg, (v) => { s.tg = v; keep(hub); res(); }, "mg/dL");
	numIn(g, "Kolesterol HDL", s.hdl, (v) => { s.hdl = v; keep(hub); res(); }, "mg/dL");
	numIn(g, "TD sistolik", s.sy, (v) => { s.sy = v; keep(hub); res(); }, "mmHg");
	numIn(g, "TD diastolik", s.di, (v) => { s.di = v; keep(hub); res(); }, "mmHg");
	numIn(g, "GD puasa", s.gdp, (v) => { s.gdp = v; keep(hub); res(); }, "mg/dL");
	numIn(g, "Berat badan", s.bb, (v) => { s.bb = v; keep(hub); res(); }, "kg");
	numIn(g, "Tinggi badan", s.tb, (v) => { s.tb = v; keep(hub); res(); }, "cm");
	checks(tg, [["txTg", "Sedang diobati untuk trigliserida tinggi"], ["txHdl", "Sedang diobati untuk HDL rendah"], ["txBp", "Sedang minum obat hipertensi"], ["txGd", "Sudah didiagnosis DM tipe 2"]], s as unknown as Record<string, boolean>, () => { keep(hub); res(); });
	const res = () => {
		out.empty();
		const cr: [string, string, boolean][] = [
			["🫃", `Obesitas sentral (LP ≥ ${s.f ? 80 : 90} cm)`, s.lp >= (s.f ? 80 : 90)],
			["🧈", "Trigliserida ≥ 150 mg/dL / diobati", s.tg >= 150 || s.txTg],
			["🫀", `HDL < ${s.f ? 50 : 40} mg/dL / diobati`, s.hdl < (s.f ? 50 : 40) || s.txHdl],
			["🩺", "TD ≥ 130/85 mmHg / diobati", s.sy >= 130 || s.di >= 85 || s.txBp],
			["🍬", "GD puasa ≥ 100 mg/dL / DM", s.gdp >= 100 || s.txGd],
		];
		const n = cr.filter((x) => x[2]).length; const idf = cr[0][2] && cr.slice(1).filter((x) => x[2]).length >= 2; const jis = n >= 3;
		const orbs = out.createDiv("mp-bt-orbs");
		cr.forEach(([ic, t, on], i) => { const o = orbs.createDiv("mp-bt-orb" + (on ? " is-on" : "")); o.style.setProperty("--i", String(i)); o.createDiv({ cls: "mp-bt-orbi", text: ic }); o.createDiv({ cls: "mp-bt-orbt", text: t }); });
		verdict(out, idf || jis ? "red" : n >= 2 ? "amber" : "green", idf || jis ? "Sindrom metabolik" : "Belum memenuhi sindrom metabolik", [`Kriteria terpenuhi: **${n}/5**.`, `IDF 2005 (wajib obesitas sentral + ≥ 2 lainnya): **${idf ? "ya" : "tidak"}** · Harmonisasi 2009 (≥ 3 dari 5): **${jis ? "ya" : "tidak"}**.`, idf || jis ? "Intervensi gaya hidup intensif (turun BB 7–10%, aktivitas ≥ 150 menit/minggu), kendalikan tiap komponen; nilai risiko kardiovaskular." : "Pertahankan/perbaiki gaya hidup; pantau tiap tahun."]);
		const imt = s.bb / Math.pow(s.tb / 100, 2);
		if (Number.isFinite(imt)) band(out, { label: "IMT (Asia-Pasifik)", v: imt, min: 14, max: 40, unit: "kg/m²", zones: [[18.5, "blue", "Kurang"], [23, "green", "Normal"], [25, "amber", "BB lebih"], [30, "red", "Obes I"], [40, "red", "Obes II"]] });
		dzLinks(hub, out, ["sindrom-metabolik", "obesitas", "dislipidemia", "prediabetes", "hipertensi"]);
	};
	res();
	srcLine(el, "IDF Worldwide Definition of the Metabolic Syndrome 2005; Alberti KG et al. Circulation 2009; WHO WPRO 2000.");
};

export const T2: Record<string, Tool> = { perut, bristol, child, dipstik, kdigo, aki, janin, tfu, abortus, dm, tiroid, metsin };
void tiles; void svg;
