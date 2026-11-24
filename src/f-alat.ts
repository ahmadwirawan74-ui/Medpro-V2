/**
 * MedPro 1.3 — Alat periksa di layar: kalibrasi ukuran layar dengan kartu KTP/ATM (ukuran ID-1, 85,6 × 54 mm),
 * kartu visus E (tumbling E) & Snellen huruf Sloan sesuai jarak, kartu baca dekat, Amsler grid interaktif,
 * skrining pendengaran nada murni (tidak terkalibrasi), penggaris pupil & penggaris mm.
 */
import type { HubView } from "./hub-view";
import { addCpptNote, patientSelect } from "./f-common";
import { alertBox, btn, card, fmtN, note, num, pageHead, seg, store, tabs } from "./kit";

interface AS { cal: Record<string, number>; amsler: { od: number[]; os: number[] }; hear: Record<string, number>; pid: string }
const as = (hub: HubView) => store<AS>(hub, "alat", () => ({ cal: {}, amsler: { od: [], os: [] }, hear: {}, pid: "" }));
const devKey = () => `${window.screen.width}x${window.screen.height}@${window.devicePixelRatio}`;
const ui = { tab: "kal", dist: 3, mode: "E" as "E" | "S", line: 6, mirror: false, eye: "od" as "od" | "os", rot: [] as number[], letters: "", hearEye: "R" as "R" | "L", f: 1000, db: -40, playing: false };
export const LINES: [number, string][] = [[60, "6/60"], [36, "6/36"], [24, "6/24"], [18, "6/18"], [12, "6/12"], [9, "6/9"], [6, "6/6"], [5, "6/5"]];
export const ppm = (hub: HubView) => as(hub).cal[devKey()] ?? 96 / 25.4;
/** Tinggi optotipe (mm) untuk visus 6/x pada jarak d meter (5 menit busur pada 6/6). */
export const optoMm = (x: number, dMeter: number) => dMeter * 1000 * Math.tan((5 / 60) * (Math.PI / 180)) * (x / 6);
const SLOAN = "CDHKNORSVZ";

export function renderAlat(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = as(hub);
	pageHead(el, { icon: "eye", title: "Alat periksa di layar", sub: "Kalibrasi layar · kartu visus E & Snellen · baca dekat · Amsler grid · skrining pendengaran nada · penggaris pupil & mm", color: "#0e7490" });
	tabs(el, [{ id: "kal", label: "Kalibrasi", icon: "ruler" }, { id: "visus", label: "Visus", icon: "eye" }, { id: "dekat", label: "Baca dekat", icon: "book-open" }, { id: "amsler", label: "Amsler grid", icon: "grid-3x3" }, { id: "dengar", label: "Pendengaran", icon: "ear" }, { id: "pupil", label: "Pupil & penggaris", icon: "circle-dot" }], ui.tab, (id) => { ui.tab = id; hub.renderPage(); });
	if (!s.cal[devKey()] && ui.tab !== "kal") alertBox(el, "amber", "Layar belum dikalibrasi", ["Ukuran optotipe & penggaris belum akurat. Buka tab Kalibrasi (sekali per perangkat)."]);
	({ kal, visus, dekat, amsler, dengar, pupil } as Record<string, (h: HubView, e: HTMLElement, s: AS) => void>)[ui.tab](hub, el, s);
}

function kal(hub: HubView, el: HTMLElement, s: AS) {
	const c = card(el, { title: "Samakan kotak dengan kartu KTP/ATM", icon: "credit-card", sub: "Tempelkan kartu ke layar, geser sampai lebar sama persis" });
	let v = ppm(hub);
	const box = c.createDiv("mp-al-card"); const lab = c.createDiv({ cls: "mp-k-muted" });
	const set = () => { box.style.height = `${53.98 * v}px`; box.style.width = `${85.6 * v}px`; lab.setText(`${fmtN(v, 2)} px/mm · perangkat ${devKey()}`); };
	const r = c.createEl("input", { type: "range", cls: "mp-al-range", attr: { min: "2", max: "12", step: "0.01" } }); r.value = String(v);
	r.oninput = () => { v = +r.value; set(); };
	set();
	btn(c, "Simpan kalibrasi", "save", () => { s.cal[devKey()] = v; hub.plugin.requestSave(); hub.renderPage(); }, "primary");
	note(el, "Kalibrasi disimpan per ukuran layar. Ulangi bila mengganti perangkat atau skala tampilan.", "slate");
}

function eSvg(px: number, rot: number) { const u = px / 5; return `<svg width="${px}" height="${px}" viewBox="0 0 5 5" style="transform:rotate(${rot}deg)"><path d="M0 0H5V1H1V2H5V3H1V4H5V5H0Z" fill="#000"/></svg>`; void u; }
function visus(hub: HubView, el: HTMLElement) {
	const c = card(el, { title: "Pengaturan", icon: "settings" });
	const r = c.createDiv("mp-k-row");
	seg(r, [["E", "Tumbling E"], ["S", "Huruf Snellen"]], ui.mode, (v) => { ui.mode = v; ui.rot = []; hub.renderPage(); }, "Optotipe");
	num(r, "Jarak pasien", ui.dist, (v) => { ui.dist = v; hub.renderPage(); }, { unit: "m", w: "110px", hint: "3 m untuk ruang kecil, 6 m standar" });
	seg(r, [["0", "Langsung"], ["1", "Lewat cermin"]], ui.mirror ? "1" : "0", (v) => { ui.mirror = v === "1"; hub.renderPage(); }, "Tampilan");
	const lines = c.createDiv("mp-k-chips");
	for (const [x, l] of LINES) { const b = lines.createEl("button", { cls: "mp-k-chip" + (ui.line === x ? " is-on" : ""), text: l }); b.onclick = () => { ui.line = x; ui.rot = []; ui.letters = ""; hub.renderPage(); }; }
	const hmm = optoMm(ui.line, ui.dist); const px = hmm * ppm(hub);
	const n = ui.line >= 36 ? 1 : ui.line >= 18 ? 3 : 5;
	if (ui.rot.length !== n) ui.rot = Array.from({ length: n }, () => [0, 90, 180, 270][Math.floor(Math.random() * 4)]);
	if (ui.letters.length !== n) ui.letters = Array.from({ length: n }, () => SLOAN[Math.floor(Math.random() * SLOAN.length)]).join("");
	const chart = el.createDiv("mp-al-chart" + (ui.mirror ? " is-mirror" : ""));
	const row = chart.createDiv("mp-al-row"); row.style.gap = `${px}px`;
	for (let i = 0; i < n; i++) { const d = row.createDiv("mp-al-opt"); if (ui.mode === "E") d.innerHTML = eSvg(px, ui.rot[i]); else { d.setText(ui.letters[i]); d.style.fontSize = `${px / 0.72}px`; d.style.lineHeight = "1"; } }
	chart.createDiv({ cls: "mp-al-lab", text: `${LINES.find((l) => l[0] === ui.line)?.[1]} · logMAR ${fmtN(Math.log10(ui.line / 6), 1)} · tinggi ${fmtN(hmm, 1)} mm pada ${ui.dist} m` });
	const a = el.createDiv("mp-k-row");
	btn(a, "Acak ulang", "shuffle", () => { ui.rot = []; ui.letters = ""; hub.renderPage(); }, "soft");
	btn(a, "Baris lebih kecil", "chevron-down", () => { const i = LINES.findIndex((l) => l[0] === ui.line); ui.line = LINES[Math.min(LINES.length - 1, i + 1)][0]; ui.rot = []; ui.letters = ""; hub.renderPage(); }, "soft");
	note(el, "Periksa satu mata bergantian (tutup mata lain). Visus = baris terkecil yang terbaca ≥ setengah optotipe. Bila < 6/60: hitung jari, lambaian tangan, persepsi cahaya. Visus < 6/12 → coba pinhole (bila membaik: kelainan refraksi). Kecerahan layar maksimal, ruangan terang.", "blue");
	const s = as(hub);
	const sv = el.createDiv("mp-k-row"); patientSelect(sv, hub, s.pid, (v) => { s.pid = v; hub.plugin.requestSave(); });
	btn(sv, "Catat visus ke CPPT", "clipboard-plus", () => addCpptNote(hub, s.pid, { o: `Visus (kartu ${ui.mode === "E" ? "E" : "Snellen"} di layar, ${ui.dist} m): ${LINES.find((l) => l[0] === ui.line)?.[1]}` }), "ghost");
}
function dekat(hub: HubView, el: HTMLElement) {
	const c = card(el, { title: "Kartu baca dekat (jarak 40 cm)", icon: "book-open" });
	const k = ppm(hub);
	const TXT = "Minum obat sesudah makan pagi dan malam hari.";
	for (const [nn, label] of [[24, "N24"], [18, "N18"], [12, "N12"], [10, "N10"], [8, "N8"], [6, "N6"], [5, "N5"]] as [number, string][]) {
		const r = c.createDiv("mp-al-near"); r.createSpan({ cls: "mp-al-near-k", text: label });
		const t = r.createSpan({ text: TXT }); t.style.fontSize = `${(nn * 0.3528) * k}px`; // N-point: 1 pt = 0,3528 mm
	}
	note(el, "N5–N6 terbaca pada 40 cm = penglihatan dekat normal. Presbiopia umumnya mulai usia 40-an.", "slate");
}
function amsler(hub: HubView, el: HTMLElement, s: AS) {
	const c = card(el, { title: "Amsler grid (jarak 30–35 cm, kacamata baca dipakai)", icon: "grid-3x3" });
	seg(c, [["od", "Mata kanan (OD)"], ["os", "Mata kiri (OS)"]], ui.eye, (v) => { ui.eye = v; hub.renderPage(); }, "");
	const sz = 100 * ppm(hub); const cells = 20;
	const g = c.createDiv("mp-al-amsler"); g.style.width = `${sz}px`; g.style.height = `${sz}px`;
	const marks = s.amsler[ui.eye];
	for (let i = 0; i < cells * cells; i++) { const d = g.createDiv("mp-al-cell" + (marks.includes(i) ? " is-on" : "")); d.onclick = () => { const j = marks.indexOf(i); if (j >= 0) marks.splice(j, 1); else marks.push(i); d.toggleClass("is-on", j < 0); hub.plugin.requestSave(); }; }
	g.createDiv("mp-al-dot");
	note(c, "Tatap titik tengah dengan satu mata. Ketuk kotak yang tampak bengkok, kabur, hilang, atau gelap. Distorsi/area hilang baru → curiga makulopati (AMD, edema makula diabetik) — rujuk spesialis mata.", "blue");
	const r = c.createDiv("mp-k-row");
	btn(r, "Hapus tanda mata ini", "eraser", () => { s.amsler[ui.eye] = []; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
	btn(r, "Catat ke CPPT", "clipboard-plus", () => addCpptNote(hub, s.pid, { o: `Amsler grid: OD ${s.amsler.od.length ? s.amsler.od.length + " kotak abnormal" : "normal"}, OS ${s.amsler.os.length ? s.amsler.os.length + " kotak abnormal" : "normal"}.` }), "soft");
}
let AC: AudioContext | null = null; let OSC: OscillatorNode | null = null;
function tone(f: number, db: number, ear: "R" | "L", on: boolean) {
	try {
		if (!on) { OSC?.stop(); OSC = null; return; }
		AC ??= new AudioContext(); if (AC.state === "suspended") void AC.resume();
		OSC?.stop();
		const o = AC.createOscillator(); o.frequency.value = f; o.type = "sine";
		const g = AC.createGain(); g.gain.value = Math.pow(10, db / 20);
		const p = AC.createStereoPanner(); p.pan.value = ear === "R" ? 1 : -1;
		o.connect(g).connect(p).connect(AC.destination); o.start(); OSC = o;
		window.setTimeout(() => { if (OSC === o) { o.stop(); OSC = null; } }, 1500);
	} catch (e) { console.error(e); }
}
export const FREQS = [250, 500, 1000, 2000, 4000, 8000];
function dengar(hub: HubView, el: HTMLElement, s: AS) {
	alertBox(el, "amber", "Skrining, tidak terkalibrasi", ["Pakai earphone kabel yang sama setiap kali, volume perangkat tetap (mis. 50%), ruangan sunyi.", "Nilai dalam dB relatif — bermakna untuk membandingkan kanan vs kiri dan perubahan dari waktu ke waktu, bukan untuk ambang dengar absolut.", "Asimetri ≥ 15 dB atau keluhan tuli mendadak → rujuk THT/audiometri."]);
	const c = card(el, { title: "Cari ambang dengar", icon: "ear" });
	const r = c.createDiv("mp-k-row");
	seg(r, [["R", "Telinga kanan"], ["L", "Telinga kiri"]], ui.hearEye, (v) => { ui.hearEye = v; hub.renderPage(); }, "");
	seg(r, FREQS.map((f) => [String(f), f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`] as [string, string]), String(ui.f), (v) => { ui.f = +v; ui.db = -60; hub.renderPage(); }, "Frekuensi");
	const lvl = c.createDiv({ cls: "mp-al-db", text: `${ui.db} dB relatif` });
	const a = c.createDiv("mp-k-row");
	btn(a, "Bunyikan", "volume-2", () => tone(ui.f, ui.db, ui.hearEye, true), "primary");
	btn(a, "+5 dB (tidak terdengar)", "plus", () => { ui.db = Math.min(0, ui.db + 5); lvl.setText(`${ui.db} dB relatif`); tone(ui.f, ui.db, ui.hearEye, true); }, "soft");
	btn(a, "−10 dB", "minus", () => { ui.db = Math.max(-90, ui.db - 10); lvl.setText(`${ui.db} dB relatif`); tone(ui.f, ui.db, ui.hearEye, true); }, "soft");
	btn(a, "Terdengar → simpan ambang", "check", () => { s.hear[`${ui.hearEye}${ui.f}`] = ui.db; hub.plugin.requestSave(); hub.renderPage(); }, "primary");
	// audiogram mini
	const W = 420, H = 220, X0 = 50, Y0 = 20, X1 = 400, Y1 = 190;
	const sx = (i: number) => X0 + (i / (FREQS.length - 1)) * (X1 - X0); const sy = (db: number) => Y0 + ((-db - 0) / 90) * (Y1 - Y0);
	const S = [`<svg viewBox="0 0 ${W} ${H}" class="mp-al-aud"><rect width="${W}" height="${H}" fill="var(--k-card)"/>`];
	for (let d = 0; d >= -90; d -= 10) S.push(`<line x1="${X0}" x2="${X1}" y1="${sy(d)}" y2="${sy(d)}" stroke="var(--mp-line)"/><text x="${X0 - 6}" y="${sy(d) + 4}" font-size="10" text-anchor="end" fill="currentColor">${d}</text>`);
	FREQS.forEach((f, i) => S.push(`<line x1="${sx(i)}" x2="${sx(i)}" y1="${Y0}" y2="${Y1}" stroke="var(--mp-line)"/><text x="${sx(i)}" y="${H - 12}" font-size="10" text-anchor="middle" fill="currentColor">${f >= 1000 ? f / 1000 + "k" : f}</text>`));
	for (const [ear, col, mk] of [["R", "#dc2626", "o"], ["L", "#2563eb", "x"]] as const) {
		const pts = FREQS.map((f, i) => [i, s.hear[`${ear}${f}`]] as [number, number | undefined]).filter((p) => p[1] !== undefined) as [number, number][];
		if (pts.length > 1) S.push(`<polyline points="${pts.map(([i, d]) => `${sx(i)},${sy(d)}`).join(" ")}" fill="none" stroke="${col}" stroke-width="2"/>`);
		for (const [i, d] of pts) S.push(mk === "o" ? `<circle cx="${sx(i)}" cy="${sy(d)}" r="5" fill="none" stroke="${col}" stroke-width="2"/>` : `<path d="M${sx(i) - 5} ${sy(d) - 5} l10 10 M${sx(i) + 5} ${sy(d) - 5} l-10 10" stroke="${col}" stroke-width="2"/>`);
	}
	S.push(`<text x="${X0}" y="12" font-size="10" fill="#dc2626">○ kanan</text><text x="${X0 + 60}" y="12" font-size="10" fill="#2563eb">× kiri</text></svg>`);
	const au = c.createDiv(); au.innerHTML = S.join("");
	const asym = FREQS.filter((f) => s.hear[`R${f}`] !== undefined && s.hear[`L${f}`] !== undefined && Math.abs(s.hear[`R${f}`] - s.hear[`L${f}`]) >= 15);
	if (asym.length) alertBox(c, "red", "Asimetri ≥ 15 dB", [`Pada ${asym.map((f) => f + " Hz").join(", ")} — rujuk THT/audiometri (singkirkan tuli sensorineural mendadak, neuroma akustik).`]);
	const b = c.createDiv("mp-k-row");
	btn(b, "Hapus hasil", "eraser", () => { s.hear = {}; hub.plugin.requestSave(); hub.renderPage(); }, "ghost");
	btn(b, "Catat ke CPPT", "clipboard-plus", () => addCpptNote(hub, s.pid, { o: `Skrining nada (relatif): ${FREQS.map((f) => `${f}Hz K${s.hear[`R${f}`] ?? "-"}/Ki${s.hear[`L${f}`] ?? "-"}`).join(", ")}` }), "soft");
	note(el, "Lengkapi dengan tes garpu tala: Rinne (konduksi udara > tulang = normal/sensorineural) dan Weber (lateralisasi ke telinga sakit = konduktif; ke telinga sehat = sensorineural).", "blue");
}
function pupil(hub: HubView, el: HTMLElement) {
	const k = ppm(hub);
	const c = card(el, { title: "Penggaris pupil (mm)", icon: "circle-dot", sub: "Dekatkan layar ke mata pasien, cocokkan ukuran pupil" });
	const g = c.createDiv("mp-al-pupils");
	for (let mm = 1; mm <= 9; mm++) { const w = g.createDiv("mp-al-pup"); const d = w.createDiv("mp-al-pupdot"); d.style.width = d.style.height = `${mm * k}px`; w.createDiv({ text: `${mm}` }); }
	note(c, "Normal 2–5 mm, isokor (beda < 1 mm). Anisokor + penurunan kesadaran → curiga herniasi. Pin-point: opioid/organofosfat/perdarahan pons.", "blue");
	const r = card(el, { title: "Penggaris 10 cm (ukur luka, lesi, LiLA kecil)", icon: "ruler" });
	const ru = r.createDiv("mp-al-ruler"); ru.style.width = `${100 * k}px`;
	for (let i = 0; i <= 100; i++) { const t = ru.createDiv("mp-al-tick" + (i % 10 === 0 ? " is-cm" : i % 5 === 0 ? " is-half" : "")); t.style.left = `${i * k}px`; if (i % 10 === 0) t.createSpan({ text: String(i / 10) }); }
}
