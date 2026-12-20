/**
 * MedPro 8 — Laboratorium auskultasi (simulasi pendidikan). Stetoskop digeser di atas dada; tiap titik memiliki bunyi
 * yang lazim terdengar di sana. Bunyi disintesis Web Audio, bukan rekaman pasien, dan dinyatakan demikian di layar.
 */
import type { HubView } from "../hub-view";
import { auskFase, auskPlay, SOUNDS, stopAusk, type Snd } from "../f-ausk";
import { pageState } from "../shell/state";
import { dsToast } from "../ui/ds";
import { btn, icon, seg, split, status, svg, tag, type Tone } from "../ui/kit8";
import { angka } from "./angka";
import { teksSvg } from "./grafik";
import { ct } from "./simpan";
import { ctHead, isian, pilih } from "./ui";

export interface Titik { id: string; t: string; x: number; y: number; grp: "jantung" | "paru"; ket: string; bunyi: string[] }
/** Titik auskultasi pada kotak 0 0 220 260 (dada depan). */
export const TITIK: Titik[] = [
	{ id: "aorta", t: "Aorta", x: 126, y: 74, grp: "jantung", ket: "Sela iga 2 kanan, tepi sternum", bunyi: ["normal", "as", "ar", "split"] },
	{ id: "pulmonal", t: "Pulmonal", x: 96, y: 74, grp: "jantung", ket: "Sela iga 2 kiri, tepi sternum", bunyi: ["normal", "split", "ps"] },
	{ id: "trikuspid", t: "Trikuspid", x: 104, y: 120, grp: "jantung", ket: "Sela iga 4–5 tepi sternum kiri", bunyi: ["normal", "mr", "vsd", "s4"] },
	{ id: "mitral", t: "Mitral (apeks)", x: 80, y: 136, grp: "jantung", ket: "Sela iga 5 garis midklavikula kiri", bunyi: ["normal", "mr", "ms", "s3", "s4"] },
	{ id: "erb", t: "Titik Erb", x: 100, y: 98, grp: "jantung", ket: "Sela iga 3 kiri", bunyi: ["normal", "ar", "perikard"] },
	{ id: "apeks-ka", t: "Apeks paru kanan", x: 150, y: 54, grp: "paru", ket: "Di atas klavikula kanan", bunyi: ["vesikuler", "bronkial", "ronki"] },
	{ id: "apeks-ki", t: "Apeks paru kiri", x: 70, y: 54, grp: "paru", ket: "Di atas klavikula kiri", bunyi: ["vesikuler", "wheezing"] },
	{ id: "tengah-ka", t: "Lapang tengah kanan", x: 158, y: 110, grp: "paru", ket: "Sela iga 4 garis midklavikula kanan", bunyi: ["vesikuler", "ronki", "bronkial"] },
	{ id: "tengah-ki", t: "Lapang tengah kiri", x: 62, y: 110, grp: "paru", ket: "Sela iga 4 garis midklavikula kiri", bunyi: ["vesikuler", "wheezing", "ronki"] },
	{ id: "basal-ka", t: "Basal kanan", x: 160, y: 162, grp: "paru", ket: "Sela iga 6–8 garis midaksila kanan", bunyi: ["vesikuler", "ronki", "gesek", "lemah"] },
	{ id: "basal-ki", t: "Basal kiri", x: 60, y: 162, grp: "paru", ket: "Sela iga 6–8 garis midaksila kiri", bunyi: ["vesikuler", "ronki", "lemah"] },
];
const snd = (id: string) => SOUNDS.find((s) => s.id === id);
const J = { titik: "mitral", bunyi: "", hr: 72, tab: "dengar" as "dengar" | "kuis", vol: true };
pageState("mauskultasi", { get: () => ({ titik: J.titik, tab: J.tab }), set: (s) => Object.assign(J, (s as object) ?? {}), title: () => undefined });
interface AS { skor: { n: number; benar: number }; riw: string[] }
const S = (hub: HubView) => ct<AS>(hub, "ctAusk", () => ({ skor: { n: 0, benar: 0 }, riw: [] }));

export function renderAusk8(hub: HubView, el: HTMLElement) {
	const sp = split(hub, el, { key: "ausk", left: "Bunyi", right: "Penjelasan", detail: true, cls: "is-ausk" }); const m = sp.main.createDiv("mct is-ausk"); ctHead(hub, m, "mauskultasi", { sub: "Stetoskop virtual, fonokardiogram, dan kuis", edu: true });
	const bar = m.createDiv("mct-bar"); seg(bar, [["dengar", "Dengarkan", "stetoskop"], ["kuis", "Kuis", "kuis"]], J.tab, (v) => { stopAusk(); J.tab = v as typeof J.tab; hub.renderPage(); }, "Bagian"); isian(bar.createDiv("mct-hr"), "Laju jantung", J.hr, (v) => { if (v >= 30 && v <= 200) { J.hr = v; if (J.bunyi) auskPlay(J.bunyi, J.hr); } }, { u: "x/menit", lo: 50, hi: 120 });
	status(m, "violet", "Simulasi pendidikan: bunyi dibuat sintetis, bukan rekaman pasien. Dengarkan dengan headphone; pengeras suara ponsel memotong nada rendah.");
	daftar(hub, sp.left); if (J.tab === "kuis") { kuis(hub, m); return; } dada(hub, m); fono(hub, m); jelas(hub, sp.right);
	const t = TITIK.find((x) => x.id === J.titik)!; const sc = m.createEl("section", { cls: "mct-sec" }); sc.createDiv("mct-sec-h").createEl("h2", { text: `Bunyi yang lazim di ${t.t.toLowerCase()}` }); const g = sc.createDiv("mct-cepat");
	for (const id of t.bunyi) { const s2 = snd(id); if (!s2) continue; const b = g.createEl("button", { attr: { type: "button", "aria-pressed": String(J.bunyi === id) } }); icon(b, s2.grp === "jantung" ? "jantung" : "paru", 14); b.createSpan({ text: s2.name }); b.toggleClass("is-on", J.bunyi === id); b.onclick = () => { J.bunyi = id; auskPlay(id, J.hr); hub.renderPage(); }; }
	sc.createDiv({ cls: "mpu-hint", text: t.ket });
}
function daftar(hub: HubView, h: HTMLElement) {
	const hd = h.createDiv("mpu-sp-h"); hd.createEl("h2", { text: "Bunyi" }); const box = h.createDiv("mpk-l"); for (const grp of ["jantung", "paru"] as const) { box.createDiv({ cls: "mpk-gt", text: grp === "jantung" ? "Jantung" : "Paru" }); for (const s of SOUNDS.filter((x) => x.grp === grp)) { const r = box.createDiv("mpk-i" + (s.id === J.bunyi ? " is-on" : "")), b = r.createEl("button", { cls: "o", attr: { type: "button" } }); icon(b.createSpan("ic"), grp === "jantung" ? "jantung" : "paru", 17); const t = b.createSpan("t"); t.createSpan({ cls: "n", text: s.name }); t.createSpan({ cls: "s", text: s.where }); b.onclick = () => { J.bunyi = s.id; const p = TITIK.find((x) => x.bunyi.includes(s.id)); if (p) J.titik = p.id; auskPlay(s.id, J.hr); hub.renderPage(); }; } }
}
/** Dada dengan stetoskop yang bisa diseret; titik terdekat menjadi aktif. */
function dada(hub: HubView, m: HTMLElement) {
	const w = m.createDiv("mct-dada"), s = svg("svg", { viewBox: "0 0 220 260", role: "img", "aria-label": "Dada dengan titik auskultasi" }) as SVGElement; w.appendChild(s);
	svg("path", { d: "M110 14C138 14 158 24 168 36C182 52 190 86 192 116C194 150 188 196 182 230C180 244 170 250 158 250H62C50 250 40 244 38 230C32 196 26 150 28 116C30 86 38 52 52 36C62 24 82 14 110 14Z", class: "tubuh" }, s);
	svg("path", { d: "M110 30C128 30 142 38 142 48C142 58 128 64 110 64C92 64 78 58 78 48C78 38 92 30 110 30Z", class: "leher" }, s); for (let i = 0; i < 5; i++) svg("path", { d: `M44 ${78 + i * 26}Q110 ${90 + i * 26} 176 ${78 + i * 26}`, class: "iga" }, s);
	const cur = TITIK.find((x) => x.id === J.titik)!;
	for (const t of TITIK) { const g = svg("g", { class: `tt is-${t.grp}${t.id === J.titik ? " is-on" : ""}`, tabindex: 0, role: "button", "aria-label": `${t.t}: ${t.ket}` }, s); svg("circle", { cx: t.x, cy: t.y, r: 9, class: "d" }, g); const go = () => { J.titik = t.id; const b = t.bunyi[0]; J.bunyi = b; auskPlay(b, J.hr); hub.renderPage(); }; (g as SVGElement).addEventListener("click", go); (g as SVGElement).addEventListener("keydown", (e) => { const k = (e as KeyboardEvent).key; if (k === "Enter" || k === " ") { e.preventDefault(); go(); } }); }
	const st = svg("g", { class: "stet" }, s); svg("circle", { cx: cur.x, cy: cur.y, r: 17, class: "kepala" }, st); svg("circle", { cx: cur.x, cy: cur.y, r: 11, class: "membran" }, st); svg("path", { d: `M${cur.x} ${cur.y - 17}C${cur.x} ${cur.y - 50} ${cur.x + 40} ${cur.y - 60} ${cur.x + 48} ${cur.y - 90}`, class: "slang" }, st);
	teksSvg(s, 110, 250, cur.t, "jd", { "text-anchor": "middle" });
	let seret = false; const pindah = (e: PointerEvent) => { const b = s.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 220, y = ((e.clientY - b.top) / b.height) * 260; let dekat = TITIK[0], d = Infinity; for (const t of TITIK) { const q = Math.hypot(t.x - x, t.y - y); if (q < d) { d = q; dekat = t; } } if (dekat.id !== J.titik) { J.titik = dekat.id; const bb = dekat.bunyi.includes(J.bunyi) ? J.bunyi : dekat.bunyi[0]; J.bunyi = bb; auskPlay(bb, J.hr); hub.renderPage(); } };
	s.addEventListener("pointerdown", (e) => { seret = true; s.setPointerCapture((e as PointerEvent).pointerId); pindah(e as PointerEvent); }); s.addEventListener("pointermove", (e) => { if (seret) pindah(e as PointerEvent); }); s.addEventListener("pointerup", () => { seret = false; }); s.addEventListener("pointercancel", () => { seret = false; });
	const a = m.createDiv("mpu-actrow"); btn(a, J.bunyi ? "Putar ulang" : "Mulai", "play", () => { const b = J.bunyi || cur.bunyi[0]; J.bunyi = b; auskPlay(b, J.hr); hub.renderPage(); }, "primary", { sm: true }); btn(a, "Hentikan", "square", () => { stopAusk(); hub.renderPage(); }, "", { sm: true }); m.createDiv({ cls: "mpu-hint", text: "Seret stetoskop di atas dada; titik terdekat otomatis dipilih dan bunyinya diputar." });
}
/** Fonokardiogram: amplop kejadian bunyi dari definisi sintetisnya, dengan kursor fase. */
function fono(hub: HubView, m: HTMLElement) {
	const s2 = snd(J.bunyi); if (!s2) return; const sc = m.createEl("section", { cls: "mct-sec" }); sc.createDiv("mct-sec-h").createEl("h2", { text: "Fonokardiogram" });
	const w = sc.createDiv("mct-fono"), s = svg("svg", { viewBox: "0 0 600 120", role: "img", "aria-label": `Fonokardiogram ${s2.name}` }) as SVGElement; w.appendChild(s); const cy = s2.cycle(J.hr), N = 600, A: number[] = new Array(N).fill(0);
	for (const e of cy.ev) { const a0 = Math.round((e.t / cy.len) * N), a1 = Math.round(((e.t + e.dur) / cy.len) * N); for (let i = Math.max(0, a0); i < Math.min(N, a1); i++) { const f = (i - a0) / Math.max(1, a1 - a0), env = e.shape === "cd" ? Math.sin(Math.PI * f) : e.shape === "dec" ? 1 - f : e.shape === "cre" ? f : e.shape === "insp" ? Math.sin(Math.PI * f) : 1 - .25 * f; A[i] = Math.max(A[i], e.amp * env); } }
	const pts: string[] = []; for (let i = 0; i < N; i++) { const noise = ((i * 2654435761) % 1000) / 1000 - .5; pts.push(`${i},${(60 - A[i] * 46 * (1 + noise * .55)).toFixed(1)}`); } svg("polyline", { points: pts.join(" "), class: "wv" }, s); svg("line", { x1: 0, y1: 60, x2: 600, y2: 60, class: "ax" }, s);
	for (const e of cy.ev) { const x = (e.t / cy.len) * N; if (e.amp > .5) svg("line", { x1: x, y1: 8, x2: x, y2: 112, class: "mk" }, s); } teksSvg(s, 4, 16, `${angka(60 / cy.len * 60, 0)} x/menit`, "lb");
	const kur = svg("line", { x1: 0, y1: 0, x2: 0, y2: 120, class: "kur" }, s); const id = window.setInterval(() => { if (!w.isConnected) { window.clearInterval(id); return; } const f = auskFase(); if (f < 0) { kur.setAttribute("x1", "-5"); kur.setAttribute("x2", "-5"); return; } const x = f * N; kur.setAttribute("x1", String(x)); kur.setAttribute("x2", String(x)); }, 50);
	sc.createDiv({ cls: "mpu-hint", text: "Gambar dibuat dari definisi bunyi sintetis MedPro, bukan dari rekaman mikrofon. Garis tegak menandai bunyi utama." }); void hub;
}
function jelas(hub: HubView, h: HTMLElement) {
	const sc = h.createDiv("mpu-sp-sec"), s2 = snd(J.bunyi); sc.createEl("h3", { cls: "mct-h3", text: "Penjelasan" }); if (!s2) { sc.createDiv({ cls: "mpu-hint", text: "Pilih bunyi atau ketuk titik di dada." }); return; }
	sc.createEl("h4", { cls: "mct-h3", text: s2.name }); tag(sc, s2.where, { tone: "slate" }); sc.createEl("p", { cls: "mct-narasi", text: s2.desc }); if (s2.dz.length) { sc.createEl("h4", { cls: "mct-h3", text: "Dipertimbangkan pada" }); const u = sc.createEl("ul", { cls: "mct-ul" }); for (const d of s2.dz) u.createEl("li", { text: d }); }
	const T = TITIK.filter((t) => t.bunyi.includes(s2.id)); if (T.length) sc.createDiv({ cls: "mpu-hint", text: `Titik yang lazim: ${T.map((t) => t.t).join(", ")}.` }); btn(sc, "Pemeriksaan fisik terkait", "stetoskop", () => hub.navigate("medpf"), "ghost", { sm: true });
}
/** Kuis: satu bunyi diputar, pengguna menebak. Jawaban acak dari kelompok yang sama. */
function kuis(hub: HubView, m: HTMLElement) {
	const s = S(hub), sc = m.createEl("section", { cls: "mct-sec" }), hd = sc.createDiv("mct-sec-h"); hd.createEl("h2", { text: "Tebak bunyi" }); hd.createSpan({ cls: "mpu-hint", text: s.skor.n ? `${s.skor.benar} benar dari ${s.skor.n}` : "belum ada percobaan" });
	const grp = (J.bunyi && snd(J.bunyi)?.grp) || "jantung"; const G = SOUNDS.filter((x) => x.grp === grp); const kunci = J.bunyi && G.some((x) => x.id === J.bunyi) ? J.bunyi : G[Math.floor(Math.random() * G.length)].id;
	const f = sc.createDiv("mct-form is-3"); pilih(f, "Kelompok", [["jantung", "Jantung"], ["paru", "Paru"]], grp, (v) => { const L = SOUNDS.filter((x) => x.grp === v); J.bunyi = L[Math.floor(Math.random() * L.length)].id; stopAusk(); hub.renderPage(); });
	const a = sc.createDiv("mpu-actrow"); btn(a, "Putar bunyi", "play", () => auskPlay(kunci, J.hr), "primary", { sm: true }); btn(a, "Bunyi lain", "shuffle", () => { const L = G.filter((x) => x.id !== kunci); J.bunyi = L[Math.floor(Math.random() * L.length)].id; stopAusk(); hub.renderPage(); }, "", { sm: true }); btn(a, "Hentikan", "square", () => stopAusk(), "", { sm: true });
	const pil = sc.createDiv("mct-cepat is-teks"), out = sc.createDiv(); let dijawab = false;
	for (const x of [...G].sort(() => Math.random() - .5).slice(0, Math.min(6, G.length)).concat(G.some((y) => y.id === kunci) ? [] : [snd(kunci)!]).sort(() => Math.random() - .5)) { const b = pil.createEl("button", { text: x.name, attr: { type: "button" } }); b.onclick = () => { if (dijawab) return; dijawab = true; const benar = x.id === kunci; s.skor.n++; if (benar) s.skor.benar++; s.riw = [`${benar ? "benar" : "salah"}: ${snd(kunci)!.name}`, ...s.riw].slice(0, 20); hub.plugin.requestSave(); b.addClass(benar ? "is-benar" : "is-salah"); pil.querySelectorAll("button").forEach((q) => { if (q.textContent === snd(kunci)!.name) q.addClass("is-benar"); }); out.empty(); status(out, benar ? "green" : "red", benar ? "Benar." : `Bukan. Yang diputar adalah ${snd(kunci)!.name}.`); out.createEl("p", { cls: "mct-narasi", text: snd(kunci)!.desc }); dsToast(hub.contentEl, benar ? "Benar" : "Belum tepat", { kind: benar ? "success" : "warning" }); }; }
	if (s.riw.length) { const d = sc.createEl("details", { cls: "mct-det" }); d.createEl("summary").createSpan({ text: "Riwayat percobaan" }); for (const r of s.riw) d.createDiv({ cls: "mpu-hint", text: r }); }
	sc.createDiv({ cls: "mpu-hint", text: "Kuis memakai bunyi sintetis yang sama dengan mode Dengarkan. Bunyi pasien sebenarnya lebih beragam." });
}
export function auskTone(id: string): Tone { return (snd(id)?.tone ?? "") as Tone; }
export type { Snd };
