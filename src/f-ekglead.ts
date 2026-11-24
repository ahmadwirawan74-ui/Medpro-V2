/**
 * MedPro 2.1 — Anatomi jantung & korelasi 12 sadapan: sistem konduksi (nodus SA → AV → His → berkas → Purkinje),
 * arteri koroner (LM, LAD, LCx, RCA, PDA), posisi elektroda (V1–V6, V3R–V4R, V7–V9, ekstremitas), sistem heksaksial,
 * dan peta dinding jantung ↔ sadapan ↔ arteri dengan sadapan resiprokal. Pilih dinding → sadapan & arteri disorot.
 * Rujukan: AHA/ACCF/HRS Recommendations for Standardization of the ECG (2007, 2009); 4th Universal Definition of MI (2018);
 * Goldberger's Clinical Electrocardiography 10th ed.; ESC Guidelines ACS (2023).
 */
const NS = "http://www.w3.org/2000/svg";
type At = Record<string, string | number>;
function sv(p: Element, tag: string, at: At, txt?: string): SVGElement { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v)); if (txt) e.textContent = txt; p.appendChild(e); return e as SVGElement; }

interface Wall { id: string; t: string; leads: string[]; recip: string[]; art: string[]; note: string }
const WALLS: Wall[] = [
	{ id: "septal", t: "Septal", leads: ["V1", "V2"], recip: [], art: ["lad"], note: "Cabang septal LAD. Elevasi ST V1–V2 saja jarang berdiri sendiri — sering bagian dari anteroseptal." },
	{ id: "anterior", t: "Anterior", leads: ["V3", "V4"], recip: ["II", "III", "aVF"], art: ["lad"], note: "LAD tengah. Anterior luas (V1–V6, I, aVL) = LAD proksimal — risiko syok kardiogenik." },
	{ id: "latting", t: "Lateral tinggi", leads: ["I", "aVL"], recip: ["II", "III", "aVF"], art: ["lcx", "lad"], note: "Cabang diagonal pertama LAD atau obtuse marginal LCx. Depresi ST inferior sering lebih jelas dari elevasi di aVL." },
	{ id: "latbawah", t: "Lateral bawah", leads: ["V5", "V6"], recip: [], art: ["lcx", "lad"], note: "LCx atau LAD distal yang melingkari apeks." },
	{ id: "inferior", t: "Inferior", leads: ["II", "III", "aVF"], recip: ["I", "aVL"], art: ["rca", "lcx"], note: "RCA pada ± 80% (dominan kanan), LCx pada dominan kiri. Elevasi ST III > II dan depresi di I/aVL → RCA. Selalu rekam V4R dan V7–V9." },
	{ id: "posterior", t: "Posterior (inferobasal)", leads: ["V7", "V8", "V9"], recip: ["V1", "V2", "V3"], art: ["lcx", "rca"], note: "Tampak sebagai depresi ST horizontal + R tinggi di V1–V3. Elevasi ST ≥ 0,5 mm di V7–V9 = STEMI posterior (perlakukan sebagai STEMI)." },
	{ id: "rv", t: "Ventrikel kanan", leads: ["V3R", "V4R"], recip: [], art: ["rca"], note: "RCA proksimal. Elevasi ST ≥ 1 mm di V4R. Pasien bergantung preload: hindari nitrat & diuretik, beri cairan bila hipotensi." },
];
const LEADS = ["I", "aVR", "V1", "V4", "II", "aVL", "V2", "V5", "III", "aVF", "V3", "V6", "V3R", "V4R", "V7", "V8", "V9"];
const ART: Record<string, { t: string; c: string }> = { lad: { t: "LAD (left anterior descending)", c: "#e11d48" }, lcx: { t: "LCx (left circumflex)", c: "#f59e0b" }, rca: { t: "RCA (right coronary artery)", c: "#2563eb" } };

export function renderEkgLead(el: HTMLElement) {
	let wall = "inferior"; let view: "koroner" | "konduksi" = "koroner";
	const top = el.createDiv("mp-k-chips");
	const grid = el.createDiv("mp-el-grid");
	const heartBox = grid.createDiv("mp-el-panel"); const chestBox = grid.createDiv("mp-el-panel");
	const leadBox = el.createDiv("mp-el-leads");
	const info = el.createDiv("mp-el-info");
	const draw = () => {
		top.empty(); heartBox.empty(); chestBox.empty(); leadBox.empty(); info.empty();
		for (const w of WALLS) { const b = top.createEl("button", { cls: "mp-k-chip" + (w.id === wall ? " is-on" : ""), text: w.t }); b.onclick = () => { wall = w.id; draw(); }; }
		const W = WALLS.find((x) => x.id === wall)!;
		// ---- jantung
		const vb = heartBox.createDiv("mp-k-row");
		for (const [v, l] of [["koroner", "Arteri koroner"], ["konduksi", "Sistem konduksi"]] as const) { const b = vb.createEl("button", { cls: "mp-k-chip" + (view === v ? " is-on" : ""), text: l }); b.onclick = () => { view = v; draw(); }; }
		heart(heartBox, view, W);
		chest(chestBox, W);
		// ---- sadapan
		const g = leadBox.createDiv("mp-el-lgrid");
		for (const l of LEADS) { const on = W.leads.includes(l); const re = W.recip.includes(l); const d = g.createDiv("mp-el-lead" + (on ? " is-on" : re ? " is-re" : "") + (/R$|^V[789]/.test(l) ? " is-ext" : "")); d.createSpan({ text: l }); if (on) d.createSpan({ cls: "mp-el-tag", text: "ST ↑" }); else if (re) d.createSpan({ cls: "mp-el-tag", text: "ST ↓" }); }
		const t = info.createDiv("mp-el-card");
		t.createDiv({ cls: "mp-strong", text: `Dinding ${W.t}` });
		t.createDiv({ text: `Sadapan: ${W.leads.join(", ")}${W.recip.length ? ` · resiprokal: ${W.recip.join(", ")}` : ""}` });
		t.createDiv({ text: `Arteri: ${W.art.map((a) => ART[a].t).join(" atau ")}` });
		t.createDiv({ cls: "mp-k-muted", text: W.note });
	};
	draw();
	const tb = el.createDiv("mp-el-table");
	const tbl = tb.createEl("table", { cls: "mp-k-table" });
	const hr = tbl.createEl("thead").createEl("tr"); for (const h of ["Dinding", "Sadapan", "Resiprokal", "Arteri"]) hr.createEl("th", { text: h });
	const bd = tbl.createEl("tbody"); for (const w of WALLS) { const r = bd.createEl("tr"); r.createEl("td", { text: w.t }); r.createEl("td", { text: w.leads.join(", ") }); r.createEl("td", { text: w.recip.join(", ") || "—" }); r.createEl("td", { text: w.art.map((a) => a.toUpperCase()).join(" / ") }); }
	const pos = el.createDiv("mp-el-card");
	pos.createDiv({ cls: "mp-strong", text: "Posisi elektroda" });
	const ul = pos.createEl("ul");
	for (const x of ["V1: ICS IV tepi kanan sternum · V2: ICS IV tepi kiri sternum", "V3: di antara V2 dan V4 · V4: ICS V linea midklavikula kiri", "V5: setinggi V4 di linea aksilaris anterior · V6: setinggi V4 di linea aksilaris media", "V3R, V4R: cermin V3, V4 di dada kanan (V4R = ICS V midklavikula kanan)", "V7: aksilaris posterior · V8: ujung bawah skapula (midskapula) · V9: tepi kiri tulang belakang — setinggi V6", "Ekstremitas: RA merah (lengan kanan), LA kuning (lengan kiri), LL hijau (tungkai kiri), RL hitam (tungkai kanan, netral)", "Elektroda prekordial yang terlalu tinggi (ICS II–III) memalsukan gambaran infark anterior/R progresi buruk"]) ul.createEl("li", { text: x });
	hexaxial(el.createDiv("mp-el-panel mp-el-hex"));
}

function heart(host: HTMLElement, view: "koroner" | "konduksi", W: Wall) {
	const s = sv(host, "svg", { viewBox: "0 0 320 300", class: "mp-el-svg", role: "img", "aria-label": "Diagram jantung" });
	// aorta & pembuluh besar
	sv(s, "path", { d: "M150 70 Q150 20 190 22 Q230 24 232 60", fill: "none", stroke: "#e5a3a3", "stroke-width": 18, "stroke-linecap": "round" });
	sv(s, "rect", { x: 112, y: 30, width: 22, height: 50, rx: 8, fill: "#9db5d8" });
	sv(s, "path", { d: "M175 60 L175 40 Q176 28 200 30", fill: "none", stroke: "#9db5d8", "stroke-width": 14 });
	// atrium & ventrikel
	sv(s, "path", { d: "M100 90 Q80 120 95 150 L150 150 L150 85 Q125 78 100 90 Z", fill: "#f3c6c6", stroke: "#c98585" });
	sv(s, "path", { d: "M200 85 Q235 80 240 110 Q242 135 225 150 L170 150 L170 85 Z", fill: "#f3c6c6", stroke: "#c98585" });
	sv(s, "path", { d: "M95 150 Q90 210 150 270 Q160 280 168 272 L168 150 Z", fill: "#eaa4a4", stroke: "#c98585" });
	sv(s, "path", { d: "M168 150 L230 150 Q250 215 175 275 Q170 280 168 272 Z", fill: "#e08f8f", stroke: "#c98585" });
	for (const [x, y, t] of [[112, 128, "AK"], [196, 136, "AKi"], [128, 205, "VKa"], [200, 205, "VKi"]] as const) sv(s, "text", { x, y, class: "mp-el-lbl" }, String(t));
	if (view === "koroner") {
		const on = (a: string) => W.art.includes(a);
		const path = (d: string, a: string, w = 5) => sv(s, "path", { d, fill: "none", stroke: ART[a].c, "stroke-width": on(a) ? w + 2 : w - 1, opacity: on(a) ? 1 : 0.35, "stroke-linecap": "round", class: on(a) ? "mp-el-pulse" : "" });
		path("M160 74 Q170 90 172 120 Q170 190 168 268", "lad"); // LAD
		path("M172 140 Q195 160 215 200", "lad", 3); // diagonal
		path("M164 78 Q200 92 226 112 Q240 128 236 160", "lcx"); // LCx
		path("M236 150 Q232 175 222 190", "lcx", 3); // OM
		path("M146 76 Q110 92 94 140 Q90 190 128 245", "rca"); // RCA
		path("M128 245 Q145 258 162 268", "rca", 3); // PDA
		sv(s, "circle", { cx: 160, cy: 74, r: 4, fill: "#7f1d1d" });
		for (const [x, y, t, a] of [[178, 196, "LAD", "lad"], [238, 100, "LCx", "lcx"], [80, 150, "RCA", "rca"], [130, 262, "PDA", "rca"]] as const) sv(s, "text", { x, y, class: "mp-el-art", fill: ART[a].c }, t);
	} else {
		const pt = (x: number, y: number, t: string, dx = 8) => { sv(s, "circle", { cx: x, cy: y, r: 6, fill: "#facc15", stroke: "#a16207", class: "mp-el-pulse" }); sv(s, "text", { x: x + dx, y: y + 4, class: "mp-el-lbl2" }, t); };
		const line = (d: string, c = "#facc15", w = 4) => sv(s, "path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round" });
		line("M118 82 Q130 110 156 140", "#fde68a", 2.5); line("M118 82 Q150 100 156 140", "#fde68a", 2.5); // jalur internodal
		line("M158 142 L166 160"); // His
		line("M166 160 Q150 200 130 240", "#fbbf24"); // RBB
		line("M168 160 Q185 195 205 235", "#fbbf24"); line("M168 162 Q178 185 190 200", "#fbbf24", 3); // LBB anterior/posterior
		for (const [x, y] of [[120, 250], [140, 262], [200, 245], [215, 225], [182, 262]] as const) line(`M${x} ${y} l${x < 168 ? -10 : 10} -14`, "#f59e0b", 1.6);
		pt(118, 82, "Nodus SA"); pt(158, 142, "Nodus AV", -64); sv(s, "text", { x: 172, y: 166, class: "mp-el-lbl2" }, "Berkas His");
		sv(s, "text", { x: 88, y: 230, class: "mp-el-lbl2" }, "BBKa"); sv(s, "text", { x: 208, y: 228, class: "mp-el-lbl2" }, "BBKi"); sv(s, "text", { x: 196, y: 278, class: "mp-el-lbl2" }, "Purkinje");
		sv(s, "text", { x: 160, y: 296, class: "mp-el-cap", "text-anchor": "middle" }, "SA 60–100 · AV 40–60 · ventrikel 20–40 x/menit");
	}
}

function chest(host: HTMLElement, W: Wall) {
	const s = sv(host, "svg", { viewBox: "0 0 320 300", class: "mp-el-svg", role: "img", "aria-label": "Posisi elektroda dada" });
	sv(s, "path", { d: "M60 40 Q160 10 260 40 L280 290 L40 290 Z", fill: "#f1e4d6", stroke: "#cdb8a3" });
	sv(s, "path", { d: "M70 48 Q120 60 152 62 M250 48 Q200 60 168 62", stroke: "#cdb8a3", "stroke-width": 5, fill: "none", "stroke-linecap": "round" }); // klavikula
	sv(s, "rect", { x: 150, y: 62, width: 20, height: 120, rx: 8, fill: "#e3cfb9" }); // sternum
	for (let i = 0; i < 6; i++) { const y = 82 + i * 26; sv(s, "path", { d: `M150 ${y} Q100 ${y + 6} 62 ${y + 22} M170 ${y} Q220 ${y + 6} 258 ${y + 22}`, stroke: "#dcc6ae", "stroke-width": 2, fill: "none" }); sv(s, "text", { x: 38, y: y + 26, class: "mp-el-cap" }, `ICS ${i + 1}`); }
	sv(s, "path", { d: "M208 60 V290", stroke: "#94a3b8", "stroke-dasharray": "4 4" }); sv(s, "text", { x: 210, y: 280, class: "mp-el-cap" }, "MCL");
	sv(s, "path", { d: "M245 60 V290", stroke: "#94a3b8", "stroke-dasharray": "2 5" }); sv(s, "text", { x: 247, y: 270, class: "mp-el-cap" }, "AAL");
	const E: [string, number, number][] = [["V1", 142, 160], ["V2", 178, 160], ["V3", 194, 175], ["V4", 208, 188], ["V5", 238, 188], ["V6", 266, 188], ["V3R", 120, 180], ["V4R", 96, 192]];
	for (const [l, x, y] of E) { const on = W.leads.includes(l), re = W.recip.includes(l); sv(s, "circle", { cx: x, cy: y, r: on ? 10 : 8, fill: on ? "#dc2626" : re ? "#2563eb" : l.endsWith("R") ? "#ffffff" : "#fef3c7", stroke: "#475569", "stroke-width": 1.5, class: on ? "mp-el-pulse" : "" }); sv(s, "text", { x, y: y + 3.5, class: "mp-el-elab" + (on || re ? " is-w" : ""), "text-anchor": "middle" }, l); }
	const post = ["V7", "V8", "V9"].some((l) => W.leads.includes(l));
	sv(s, "rect", { x: 258, y: 214, width: 60, height: 70, rx: 8, fill: post ? "#fee2e2" : "#f8fafc", stroke: "#94a3b8" });
	sv(s, "text", { x: 288, y: 230, class: "mp-el-cap", "text-anchor": "middle" }, "Punggung");
	sv(s, "text", { x: 288, y: 250, class: "mp-el-elab", "text-anchor": "middle" }, "V7·V8·V9");
	sv(s, "text", { x: 288, y: 270, class: "mp-el-cap", "text-anchor": "middle" }, "setinggi V6");
	for (const [t, x, y, c] of [["RA", 52, 70, "#dc2626"], ["LA", 268, 70, "#eab308"], ["RL", 52, 284, "#111827"], ["LL", 230, 284, "#16a34a"]] as const) { sv(s, "circle", { cx: x, cy: y, r: 8, fill: c }); sv(s, "text", { x: x + (x < 160 ? 12 : -26), y: y + 4, class: "mp-el-cap" }, t); }
}

function hexaxial(host: HTMLElement) {
	host.createDiv({ cls: "mp-strong", text: "Sistem heksaksial (bidang frontal)" });
	const s = sv(host, "svg", { viewBox: "-130 -130 260 260", class: "mp-el-svg mp-el-hexsvg", role: "img", "aria-label": "Sistem heksaksial" });
	sv(s, "circle", { cx: 0, cy: 0, r: 100, fill: "none", stroke: "#cbd5e1" });
	// rentang aksis normal −30° s.d. +90°
	const arc = (a1: number, a2: number, c: string) => { const r = 100, p = (a: number) => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)]; const [x1, y1] = p(a1), [x2, y2] = p(a2); sv(s, "path", { d: `M0 0 L${x1} ${y1} A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${x2} ${y2} Z`, fill: c, opacity: 0.18 }); };
	arc(-30, 90, "#16a34a"); arc(90, 180, "#2563eb"); arc(-90, -30, "#f59e0b"); arc(180, 270, "#dc2626");
	for (const [l, a] of [["I", 0], ["II", 60], ["III", 120], ["aVF", 90], ["aVL", -30], ["aVR", -150]] as const) {
		const x = 112 * Math.cos((a * Math.PI) / 180), y = 112 * Math.sin((a * Math.PI) / 180);
		sv(s, "line", { x1: -x * 0.85, y1: -y * 0.85, x2: x * 0.85, y2: y * 0.85, stroke: "#94a3b8", "stroke-dasharray": "3 3" });
		sv(s, "line", { x1: 0, y1: 0, x2: x * 0.85, y2: y * 0.85, stroke: "#334155", "stroke-width": 2 });
		sv(s, "text", { x: x, y: y + 4, class: "mp-el-elab", "text-anchor": "middle" }, `${l} ${a > 0 ? "+" : ""}${a}°`);
	}
	const lg = host.createDiv("mp-k-muted");
	lg.setText("Hijau: normal (−30° s.d. +90°) · biru: deviasi kanan (+90° s.d. +180°) · jingga: deviasi kiri (−30° s.d. −90°) · merah: ekstrem (northwest). Cepat: QRS positif di I dan aVF = normal; I positif, aVF negatif → cek II (positif = normal, negatif = deviasi kiri).");
}
