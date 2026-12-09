/**
 * MedPro 3.12 — Resusitasi bergambar & interaktif: neonatus (IDAI 2022 + AHA/AAP 2025), anak (PALS 2025) dan dewasa
 * (ACLS 2025). Setiap protokol punya: (1) mode resusitasi langkah demi langkah dengan pencatat waktu, hitung mundur
 * penilaian ulang, metronom kompresi, pengingat adrenalin/epinefrin, dosis per BB & log; (2) diagram algoritme yang
 * digambar ulang (SVG) dengan langkah aktif disorot, layar penuh, unduh PNG/PDF; (3) kartu dosis & alat.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { tabHub, setHubTab } from "./tab-hub";
import { copy, esc, pdfBuild, pdfSave, store, svgToPng } from "./kit";
import { ring, setRing } from "./klinik-ui";
import { play } from "./sound";
import { apls } from "./med-engine";
import { ALGOS, runFromDiagram } from "./algo-data";
import { renderMegacode } from "./megacode";
import { ADULT_DOSES, DG_ADULT, DG_NEO, DG_PEDS, Diagram, DKind, DNode, neoDoses, pedsDoses, RNode, RUN_ADULT, RUN_NEO, RUN_PEDS, spo2Target } from "./resus-data";

type Proto = string;
const ARREST = (p: Proto) => p === "anak" || p === "dewasa";
interface RS { view: Record<string, "run" | "map" | "dose">; algo: string; wNeo: number; wPeds: number; agePeds: number; met: boolean }
const rs = (hub: HubView) => store<RS>(hub, "resus", () => ({ view: { neo: "run", anak: "run", dewasa: "run" }, algo: "brady", wNeo: 3, wPeds: 15, agePeds: 4, met: true }));
const sv = (hub: HubView) => hub.plugin.requestSave();

const P: Record<string, { dg: Diagram; run: Record<string, RNode>; first: string; color: string; name: string }> = {
	neo: { dg: DG_NEO, run: RUN_NEO, first: "n1", color: "#ec4899", name: "Neonatus" },
	anak: { dg: DG_PEDS, run: RUN_PEDS, first: "a0", color: "#f59e0b", name: "Anak" },
	dewasa: { dg: DG_ADULT, run: RUN_ADULT, first: "a0", color: "#dc2626", name: "Dewasa" },
};
const ACOL: Record<string, [string, string]> = { brady: ["#0ea5e9", "🐢"], tachy: ["#8b5cf6", "🐇"], anaf: ["#e11d48", "🐝"], se: ["#6366f1", "⚡"], kad: ["#f59e0b", "🍬"], syok: ["#dc2626", "🩸"] };
for (const dg of ALGOS) { const r = runFromDiagram(dg); P[dg.id] = { dg, run: r.run, first: r.first, color: ACOL[dg.id]?.[0] ?? "#0ea5e9", name: dg.title }; }

// ------------------------------------------------------------------ state sesi (di memori)
interface Sess { cur: string; t0: number; nodeT: number; hist: string[]; log: { t: number; x: string }[]; acts: Record<string, Set<string>>; epiAt: number; shocks: number; running: boolean }
const SS: Record<string, Sess> = {};
const newSess = (p: Proto): Sess => ({ cur: P[p].first, t0: 0, nodeT: 0, hist: [], log: [], acts: {}, epiAt: 0, shocks: 0, running: false });
const sess = (p: Proto) => (SS[p] ??= newSess(p));
const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

export function openResus(hub: HubView, p: "neo" | "anak" | "dewasa" | "sim" = "neo", view: "run" | "map" | "dose" = "run") {
	const s = rs(hub); if (p !== "sim") s.view[p] = view; setHubTab(hub, "resus", p); hub.navigate("mresus");
}

export function renderResus(hub: HubView, el: HTMLElement) {
	tabHub(hub, el, {
		key: "resus", title: "Resusitasi interaktif", icon: "heart-pulse", color: "#e11d48",
		sub: "Algoritme bergambar + mode langkah demi langkah: neonatus (IDAI 2022), anak (PALS 2025), dewasa (ACLS 2025)",
		tabs: [
			{ id: "neo", emoji: "👶", label: "Neonatus", desc: "IDAI 2022 · AHA 2025", icon: "baby", render: (h, e) => proto(h, e, "neo") },
			{ id: "anak", emoji: "🧒", label: "Anak", desc: "PALS 2025", icon: "smile", render: (h, e) => proto(h, e, "anak") },
			{ id: "dewasa", emoji: "🧑", label: "Dewasa", desc: "ACLS 2025", icon: "user", render: (h, e) => proto(h, e, "dewasa") },
			{ id: "sim", emoji: "🎮", label: "Simulasi megacode", desc: "Kasus + skor", icon: "gamepad-2", render: (h, e) => renderMegacode(h, e) },
		],
	});
}

/** 4.0: halaman algoritme kegawatan bergambar (bradikardia, takikardia, anafilaksis, SE, KAD, syok anak). */
export function renderAlgo(hub: HubView, el: HTMLElement) {
	const s = rs(hub);
	el.addClass("mp-rs");
	const pk = el.createDiv("mp-al-pick");
	for (const dg of ALGOS) {
		const [c, e] = ACOL[dg.id] ?? ["#0ea5e9", "🧭"];
		const b = pk.createEl("button", { cls: "mp-al-card" + (s.algo === dg.id ? " is-on" : "") }); b.style.setProperty("--ac", c);
		b.createDiv({ cls: "mp-al-e", text: e }); const t = b.createDiv(); t.createDiv({ cls: "mp-al-t", text: dg.title }); t.createDiv({ cls: "mp-al-s", text: dg.sub });
		b.onclick = () => { s.algo = dg.id; hub.plugin.requestSave(); hub.renderPage(); };
	}
	proto(hub, el.createDiv(), s.algo in P ? s.algo : ALGOS[0].id);
}
export function openAlgo(hub: HubView, id: string, view: "run" | "map" = "map") { const s = rs(hub); s.algo = id; s.view[id] = view; hub.navigate("malgo"); }

function proto(hub: HubView, el: HTMLElement, p: Proto) {
	const s = rs(hub);
	el.addClass("mp-rs");
	el.style.setProperty("--pc", P[p].color);
	const sw = el.createDiv("mp-rs-views");
	s.view[p] ??= "run";
	const VW = ([["run", "play-circle", "Mode langkah"], ["map", "map", "Algoritme bergambar"], ["dose", "syringe", "Dosis & alat"]] as const).filter(([v]) => v !== "dose" || p === "neo" || ARREST(p));
	for (const [v, ic, l] of VW) {
		const b = sw.createEl("button", { cls: "mp-rs-vb" + (s.view[p] === v ? " is-on" : "") }); setIcon(b.createSpan(), ic); b.createSpan({ text: l });
		b.onclick = () => { s.view[p] = v; sv(hub); hub.renderPage(); };
	}
	if (s.view[p] === "map") return mapView(hub, el, p);
	if (s.view[p] === "dose") return doseView(hub, el, p);
	runView(hub, el, p);
}

// ================================================================== MODE RESUSITASI
let TICK = 0;
let MET: { ac: AudioContext | null; t: number; beat: number } = { ac: null, t: 0, beat: 0 };
function stopMet() { if (MET.t) window.clearInterval(MET.t); MET.t = 0; }
function startMet(p: Proto) {
	stopMet();
	try { MET.ac ??= new AudioContext(); if (MET.ac.state === "suspended") void MET.ac.resume(); } catch { return; }
	const neo = p === "neo";
	const iv = neo ? 500 : 545; // neonatus: 3 kompresi + 1 napas tiap 2 detik; lainnya ±110/menit
	MET.beat = 0;
	MET.t = window.setInterval(() => {
		const ac = MET.ac; if (!ac) return;
		const breath = neo && MET.beat % 4 === 3; MET.beat++;
		const o = ac.createOscillator(); const g = ac.createGain();
		o.frequency.value = breath ? 520 : 1000; g.gain.value = breath ? 0.22 : 0.16;
		o.connect(g); g.connect(ac.destination); const t = ac.currentTime;
		g.gain.setValueAtTime(g.gain.value, t); g.gain.exponentialRampToValueAtTime(0.001, t + (breath ? 0.22 : 0.06));
		o.start(t); o.stop(t + (breath ? 0.24 : 0.07));
		document.querySelectorAll<HTMLElement>(".mp-rs-met-dot").forEach((d) => { d.toggleClass("is-breath", breath); d.removeClass("is-beat"); void d.offsetWidth; d.addClass("is-beat"); });
		const lab = document.querySelector<HTMLElement>(".mp-rs-met-lab"); if (lab && neo) lab.setText(breath ? "POMPA" : ["SATU", "DUA", "TIGA"][(MET.beat - 1) % 4] ?? "");
	}, iv);
}

function runView(hub: HubView, el: HTMLElement, p: Proto) {
	const s = rs(hub); const S = sess(p); const R = P[p].run;
	const node = R[S.cur] ?? R[P[p].first];
	window.clearInterval(TICK); stopMet();
	// ---- kepala: stopwatch & info
	const top = el.createDiv("mp-rs-top");
	const clk = top.createDiv("mp-rs-clock");
	clk.createDiv({ cls: "mp-rs-clock-l", text: p === "neo" ? "Sejak lahir" : "Sejak mulai" });
	const clkV = clk.createDiv({ cls: "mp-rs-clock-v", text: S.t0 ? mmss(Date.now() - S.t0) : "00:00" });
	const info = top.createDiv("mp-rs-info");
	const chip = (l: string, v: string, cls = "") => { const c = info.createDiv("mp-rs-chip " + cls); c.createDiv({ cls: "mp-rs-chip-l", text: l }); return c.createDiv({ cls: "mp-rs-chip-v", text: v }); };
	const spo2 = p === "neo" ? chip("Target SpO₂", S.t0 ? spo2Target((Date.now() - S.t0) / 1000) : "—", "is-spo2") : null;
	const epi = ARREST(p) || (p === "neo" && S.epiAt) ? chip(p === "neo" ? "Adrenalin berikut" : "Epinefrin berikut", S.epiAt ? "" : "—", "is-epi") : null;
	if (ARREST(p)) chip("Kejut", String(S.shocks), "is-shock");
	const wBox = top.createDiv("mp-rs-w");
	if (p === "neo") wIn(wBox, "BB", s.wNeo, (v) => { s.wNeo = v; sv(hub); }, "kg");
	else if (p === "anak") { wIn(wBox, "BB", s.wPeds, (v) => { s.wPeds = v; sv(hub); }, "kg"); const b = wBox.createEl("button", { cls: "mp-rs-mini", text: "dari usia" }); b.onclick = async () => { const a = s.agePeds; const w = apls(a * 12); if (isFinite(w)) { s.wPeds = Math.round(w); sv(hub); hub.renderPage(); new Notice(`Perkiraan BB usia ${a} th: ${s.wPeds} kg (APLS)`); } }; wIn(wBox, "Usia", s.agePeds, (v) => { s.agePeds = v; sv(hub); }, "th"); }
	if (!S.running) {
		const st = el.createEl("button", { cls: "mp-rs-start" });
		st.createDiv({ cls: "mp-rs-start-t", text: p === "neo" ? "▶ Mulai — bayi lahir" : ARREST(p) ? "▶ Mulai resusitasi" : "▶ Mulai algoritme" });
		st.createDiv({ cls: "mp-rs-start-s", text: p === "neo" ? "Pencatat waktu, target SpO₂ per menit, hitung mundur penilaian ulang & metronom 3:1" : ARREST(p) ? "Pencatat waktu, siklus RJP 2 menit, pengingat epinefrin 3–5 menit, metronom 110/menit" : "Pencatat waktu, langkah demi langkah sesuai pilihan, log tindakan yang bisa disalin" });
		st.onclick = () => { S.running = true; S.t0 = Date.now(); S.nodeT = Date.now(); S.cur = P[p].first; S.hist = []; S.log = [{ t: 0, x: p === "neo" ? "Bayi lahir — pencatat waktu dimulai" : "Resusitasi dimulai" }]; play("click"); hub.renderPage(); };
	}
	// ---- kartu langkah
	const card = el.createDiv("mp-rs-step" + (node.end ? " is-end" : "") + (S.running ? "" : " is-idle"));
	const ch = card.createDiv("mp-rs-step-h");
	const tt = ch.createDiv("mp-rs-step-tt");
	tt.createDiv({ cls: "mp-rs-step-k", text: node.ask ? "PENILAIAN" : node.end ? "SELESAI" : "TINDAKAN" });
	tt.createDiv({ cls: "mp-rs-step-t", text: node.t });
	let tRing: HTMLElement | null = null;
	if (node.timer && S.running) tRing = ring(ch, 0, "#fff", String(node.timer), "detik", 76);
	const ul = card.createEl("ul", { cls: "mp-rs-step-d" + (node.d.length ? "" : " is-empty") });
	for (const d of node.d) ul.createEl("li", { text: d });
	if (node.acts?.length) {
		const ac = card.createDiv("mp-rs-acts");
		const done = (S.acts[node.id] ??= new Set());
		for (const a of node.acts) {
			const b = ac.createEl("button", { cls: "mp-rs-act" + (done.has(a) ? " is-on" : ""), text: (done.has(a) ? "✓ " : "") + a });
			b.onclick = () => {
				if (!S.running) { new Notice("Tekan Mulai dulu"); return; }
				if (done.has(a)) done.delete(a); else {
					done.add(a); logx(S, a);
					if (/^(epinefrin|adrenalin)/i.test(a)) { S.epiAt = Date.now(); play("coin"); }
					if (/kejut diberikan/i.test(a)) S.shocks++;
				}
				hub.renderPage();
			};
		}
	}
	if (node.dose) doseMini(card, hub, p, node.dose);
	if (node.cpr && S.running) {
		const m = card.createDiv("mp-rs-met");
		const d = m.createDiv("mp-rs-met-dot"); d.createDiv({ cls: "mp-rs-met-lab", text: p === "neo" ? "3 : 1" : "110/mnt" });
		const tb = m.createEl("button", { cls: "mp-rs-mini" + (s.met ? " is-on" : ""), text: s.met ? "🔊 Metronom ON" : "🔇 Metronom OFF" });
		tb.onclick = () => { s.met = !s.met; sv(hub); hub.renderPage(); };
		m.createDiv({ cls: "mp-rs-met-s", text: p === "neo" ? "90 kompresi + 30 napas per menit · \"satu–dua–tiga–pompa\"" : "100–120 kompresi/menit · tekan kuat, rekoil penuh" });
		if (s.met) startMet(p);
	}
	// ---- jawaban
	const nav = card.createDiv("mp-rs-ans");
	if (node.ask) for (const [l, to, tone] of node.ask) { const b = nav.createEl("button", { cls: "mp-rs-a is-" + tone, text: l }); b.onclick = () => go(hub, p, to, `${node.t}: ${l}`); }
	else if (node.next) { const b = nav.createEl("button", { cls: "mp-rs-a is-next", text: "Lanjut →" }); b.onclick = () => go(hub, p, node.next!, node.t); }
	else if (node.end) { const b = nav.createEl("button", { cls: "mp-rs-a is-ok", text: "Selesai & salin log" }); b.onclick = () => void copy(logText(p, S), "Log resusitasi disalin"); }
	const foot = card.createDiv("mp-rs-foot");
	const fb = (ic: string, l: string, on: () => void) => { const b = foot.createEl("button", { cls: "mp-rs-fb" }); setIcon(b.createSpan(), ic); b.createSpan({ text: l }); b.onclick = on; };
	if (S.hist.length) fb("undo-2", "Kembali", () => { S.cur = S.hist.pop()!; S.nodeT = Date.now(); hub.renderPage(); });
	fb("map", "Lihat di algoritme", () => openMap(hub, p, S.cur));
	fb("rotate-ccw", "Ulang", () => { SS[p] = newSess(p); stopMet(); hub.renderPage(); });
	// ---- jejak & log
	if (S.hist.length) {
		const tr = el.createDiv("mp-rs-trail");
		for (const id of [...S.hist.slice(-6), S.cur]) { const n = R[id]; if (!n) continue; const c = tr.createSpan({ cls: "mp-rs-crumb" + (id === S.cur ? " is-cur" : ""), text: n.t }); c.onclick = () => openMap(hub, p, id); }
	}
	if (S.log.length) {
		const lg = el.createEl("details", { cls: "mp-rs-log" }); lg.open = S.log.length < 8;
		lg.createEl("summary", { text: `📝 Log (${S.log.length})` });
		for (const x of S.log.slice().reverse()) { const r = lg.createDiv("mp-rs-logi"); r.createSpan({ cls: "mp-rs-logt", text: mmss(x.t) }); r.createSpan({ text: x.x }); }
		const b = lg.createEl("button", { cls: "mp-rs-mini", text: "Salin log" }); b.onclick = () => void copy(logText(p, S), "Log disalin");
	}
	// ---- ticker
	const nodeTimer = node.timer ?? 0; let beeped = false;
	TICK = window.setInterval(() => {
		if (!el.isConnected) { window.clearInterval(TICK); stopMet(); return; }
		if (!S.running) return;
		const now = Date.now();
		clkV.setText(mmss(now - S.t0));
		if (spo2) spo2.setText(spo2Target((now - S.t0) / 1000));
		if (epi) {
			if (!S.epiAt) epi.setText(p === "neo" ? "—" : "belum");
			else { const left = 180000 - (now - S.epiAt); epi.setText(left > 0 ? mmss(left) : `SEKARANG (+${mmss(-left)})`); epi.parentElement?.toggleClass("is-due", left <= 0); }
		}
		if (tRing && nodeTimer) {
			const el2 = (now - S.nodeT) / 1000; const left = Math.max(0, nodeTimer - el2);
			setRing(tRing, Math.min(1, el2 / nodeTimer), String(Math.ceil(left)));
			if (left <= 0 && !beeped) { beeped = true; play("chime"); card.addClass("is-due"); new Notice(`⏱️ ${node.t}: waktunya menilai ulang`); }
		}
	}, 250);
}
function wIn(el: HTMLElement, l: string, v: number, on: (v: number) => void, unit: string) {
	const w = el.createDiv("mp-rs-win"); w.createSpan({ text: l });
	const i = w.createEl("input", { type: "number", attr: { step: "0.1", min: "0", inputmode: "decimal" } }); i.value = String(v);
	i.onchange = () => { const n = parseFloat(i.value.replace(",", ".")); if (isFinite(n) && n > 0) on(n); };
	w.createSpan({ cls: "mp-rs-wu", text: unit });
}
function logx(S: Sess, x: string) { S.log.push({ t: S.t0 ? Date.now() - S.t0 : 0, x }); }
function go(hub: HubView, p: Proto, to: string, why: string) {
	const S = sess(p);
	if (!S.running) { S.running = true; S.t0 = Date.now(); }
	logx(S, why); S.hist.push(S.cur); S.cur = to; S.nodeT = Date.now();
	play("click"); hub.renderPage();
	window.setTimeout(() => document.querySelector(".mp-rs-step")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
}
function logText(p: Proto, S: Sess) {
	return [`*Log resusitasi ${P[p].name}* — ${new Date(S.t0 || Date.now()).toLocaleString("id-ID")}`, ...S.log.map((x) => `${mmss(x.t)}  ${x.x}`)].join("\n");
}
function doseMini(el: HTMLElement, hub: HubView, p: Proto, k: NonNullable<RNode["dose"]>) {
	const s = rs(hub);
	const rows = p === "neo" ? neoDoses(s.wNeo) : p === "anak" ? pedsDoses(s.wPeds) : ADULT_DOSES;
	const pick: Record<string, RegExp> = { epiNeo: /^Adrenalin|Cara buat/, volNeo: /NaCl|Dekstrosa/, epiPeds: /^Epinefrin/, antiPeds: /Amiodaron|Lidokain/, shockPeds: /Kejut/, epiAdult: /^Epinefrin/, antiAdult: /Amiodaron|Lidokain/ };
	const box = el.createDiv("mp-rs-dose");
	box.createDiv({ cls: "mp-rs-dose-h", text: p === "neo" ? `💉 Dosis untuk BB ${s.wNeo} kg` : p === "anak" ? `💉 Dosis untuk BB ${s.wPeds} kg` : "💉 Dosis dewasa" });
	for (const [a, b] of rows.filter(([a]) => pick[k].test(a))) { const r = box.createDiv("mp-rs-dose-r"); r.createSpan({ cls: "mp-rs-dose-k", text: a }); r.createSpan({ text: b }); }
}

// ================================================================== DIAGRAM
const KC: Record<DKind, [string, string, string]> = { // fill, stroke, text
	start: ["#1e3a8a", "#1e3a8a", "#ffffff"], box: ["#eff6ff", "#3b82f6", "#0f172a"], ask: ["#fffbeb", "#f59e0b", "#0f172a"], ok: ["#ecfdf5", "#10b981", "#064e3b"],
	red: ["#fef2f2", "#ef4444", "#450a0a"], blue: ["#eef2ff", "#6366f1", "#1e1b4b"], note: ["#f8fafc", "#94a3b8", "#0f172a"], warn: ["#fff7ed", "#fb923c", "#431407"], teal: ["#f0fdfa", "#14b8a6", "#042f2e"], shock: ["#fef9c3", "#ca8a04", "#422006"],
};
function wrap(t: string, maxW: number, fs: number): string[] {
	const cw = fs * 0.54; const max = Math.max(8, Math.floor(maxW / cw)); const out: string[] = []; let cur = "";
	for (const w of t.split(/\s+/)) { if ((cur + " " + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
	if (cur) out.push(cur); return out;
}
const side = (n: DNode, s: "t" | "b" | "l" | "r"): [number, number] => s === "t" ? [n.x + n.w / 2, n.y] : s === "b" ? [n.x + n.w / 2, n.y + n.h] : s === "l" ? [n.x, n.y + n.h / 2] : [n.x + n.w, n.y + n.h / 2];
export function diagramSvg(dg: Diagram, active = "", visited: string[] = []): string {
	const N = new Map(dg.nodes.map((n) => [n.id, n]));
	const S: string[] = [];
	S.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dg.W} ${dg.H + 70}" font-family="Helvetica, Arial, sans-serif">`);
	S.push(`<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#334155"/></marker><marker id="arA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e11d48"/></marker><filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity=".18"/></filter></defs>`);
	S.push(`<rect width="${dg.W}" height="${dg.H + 70}" fill="#ffffff"/>`);
	if (dg.band) { const b = dg.band; S.push(`<rect x="${b.x}" y="${b.y0}" width="22" height="${b.y1 - b.y0}" rx="11" fill="#1d4ed8"/><text transform="translate(${b.x + 15} ${(b.y0 + b.y1) / 2}) rotate(-90)" font-size="13" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">${esc(b.text)}</text>`); }
	if (dg.bracket) { const b = dg.bracket; S.push(`<line x1="${b.x}" y1="${b.y0}" x2="${b.x}" y2="${b.y1}" stroke="#16a34a" stroke-width="10" stroke-linecap="round" opacity=".85"/><text transform="translate(${b.x + 4} ${(b.y0 + b.y1) / 2}) rotate(-90)" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">${esc(b.text)}</text>`); }
	// garis
	const LBL: string[] = [];
	for (const e of dg.edges) {
		const a = N.get(e.a), b = N.get(e.b); if (!a || !b) continue;
		const from = e.from ?? "b", to = e.to ?? "t";
		const p0 = side(a, from), p1 = side(b, to);
		let pts: [number, number][];
		if (e.via) pts = [p0, ...e.via, p1];
		else if (from === "b" && to === "t") pts = Math.abs(p0[0] - p1[0]) < 2 ? [p0, p1] : [p0, [p0[0], (p0[1] + p1[1]) / 2], [p1[0], (p0[1] + p1[1]) / 2], p1];
		else if ((from === "r" && to === "l") || (from === "l" && to === "r")) pts = Math.abs(p0[1] - p1[1]) < 2 ? [p0, p1] : [p0, [(p0[0] + p1[0]) / 2, p0[1]], [(p0[0] + p1[0]) / 2, p1[1]], p1];
		else if (from === "t" && to === "b") pts = Math.abs(p0[0] - p1[0]) < 2 ? [p0, p1] : [p0, [p0[0], (p0[1] + p1[1]) / 2], [p1[0], (p0[1] + p1[1]) / 2], p1];
		else pts = [p0, [p1[0], p0[1]], p1];
		const hot = visited.includes(e.a) && (visited.includes(e.b) || e.b === active);
		S.push(`<polyline points="${pts.map((q) => q.join(",")).join(" ")}" fill="none" stroke="${hot ? "#e11d48" : "#334155"}" stroke-width="${hot ? 3.2 : 1.8}" marker-end="url(#${hot ? "arA" : "ar"})"/>`);
		if (e.l) {
			const lx = e.lx ?? (pts.length === 2 ? (pts[0][0] + pts[1][0]) / 2 : pts[1][0]);
			const ly = e.ly ?? (pts.length === 2 ? (pts[0][1] + pts[1][1]) / 2 : (pts[1][1] + pts[2][1]) / 2);
			const w = Math.min(260, e.l.length * 6.6 + 14);
			const anchorX = e.lx !== undefined ? lx : lx - w / 2;
			LBL.push(`<rect x="${anchorX}" y="${ly - 11}" width="${w}" height="20" rx="10" fill="#ffffff" stroke="${hot ? "#e11d48" : "#cbd5e1"}"/><text x="${anchorX + w / 2}" y="${ly + 4}" font-size="11.5" font-weight="700" text-anchor="middle" fill="${hot ? "#be123c" : "#334155"}">${esc(e.l)}</text>`);
		}
	}
	// simpul
	for (const n of dg.nodes) {
		const [fill, stroke, ink] = KC[n.k]; const on = n.id === active; const was = visited.includes(n.id);
		const g: string[] = [];
		if (n.k === "ask") { const c = 18; g.push(`<polygon points="${n.x + c},${n.y} ${n.x + n.w - c},${n.y} ${n.x + n.w},${n.y + n.h / 2} ${n.x + n.w - c},${n.y + n.h} ${n.x + c},${n.y + n.h} ${n.x},${n.y + n.h / 2}" fill="${fill}" stroke="${on ? "#e11d48" : stroke}" stroke-width="${on ? 4 : 2}" filter="url(#sh)"/>`); }
		else g.push(`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${n.k === "start" ? 26 : 12}" fill="${fill}" stroke="${on ? "#e11d48" : stroke}" stroke-width="${on ? 4 : 2}" filter="url(#sh)"/>`);
		if (on) g.push(`<rect x="${n.x - 6}" y="${n.y - 6}" width="${n.w + 12}" height="${n.h + 12}" rx="16" fill="none" stroke="#e11d48" stroke-width="2" stroke-dasharray="6 4"><animate attributeName="stroke-dashoffset" from="0" to="20" dur="1s" repeatCount="indefinite"/></rect>`);
		const pad = n.k === "ask" ? 26 : 14;
		const tl = wrap(n.t, n.w - pad * 2, 15); const sl = n.s ? wrap(n.s, n.w - pad * 2, 12) : [];
		const th = tl.length * 18 + sl.length * 15 + (sl.length ? 4 : 0);
		let y = n.y + n.h / 2 - th / 2 + 13;
		for (const l of tl) { g.push(`<text x="${n.x + n.w / 2}" y="${y}" font-size="15" font-weight="800" text-anchor="middle" fill="${ink}">${esc(l)}</text>`); y += 18; }
		if (sl.length) y += 2;
		for (const l of sl) { g.push(`<text x="${n.x + n.w / 2}" y="${y}" font-size="12" text-anchor="middle" fill="${ink}" opacity=".88">${esc(l)}</text>`); y += 15; }
		if (was && !on) g.push(`<circle cx="${n.x + n.w - 8}" cy="${n.y + 8}" r="7" fill="#e11d48"/><text x="${n.x + n.w - 8}" y="${n.y + 12}" font-size="10" font-weight="800" fill="#fff" text-anchor="middle">✓</text>`);
		S.push(`<g data-n="${n.id}" style="cursor:pointer">${g.join("")}</g>`);
	}
	S.push(...LBL);
	for (const t of dg.tables ?? []) {
		const rh = 26; const h = 36 + rh * (t.rows.length + (t.head ? 1 : 0));
		S.push(`<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${h}" rx="12" fill="#f0f9ff" stroke="#0ea5e9" stroke-width="2"/><text x="${t.x + 14}" y="${t.y + 24}" font-size="14" font-weight="800" fill="#075985">${esc(t.title)}</text>`);
		let y = t.y + 36;
		const rows = t.head ? [t.head, ...t.rows] : t.rows;
		rows.forEach((r, i) => { if (i % 2 === 0) S.push(`<rect x="${t.x + 8}" y="${y}" width="${t.w - 16}" height="${rh}" fill="${i === 0 && t.head ? "#0ea5e9" : "#e0f2fe"}" rx="6"/>`); const hd = i === 0 && t.head; S.push(`<text x="${t.x + 20}" y="${y + 18}" font-size="13" font-weight="${hd ? 800 : 600}" fill="${hd ? "#fff" : "#0f172a"}">${esc(r[0])}</text><text x="${t.x + t.w - 20}" y="${y + 18}" font-size="13" font-weight="800" text-anchor="end" fill="${hd ? "#fff" : "#0369a1"}">${esc(r[1])}</text>`); y += rh; });
	}
	for (const t of dg.texts ?? []) {
		const [fill, stroke, ink] = KC[t.k ?? "note"];
		S.push(`<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/><text x="${t.x + 14}" y="${t.y + 24}" font-size="14" font-weight="800" fill="${ink}">${esc(t.title)}</text>`);
		let y = t.y + 46;
		for (const l of t.lines) { const ws = wrap(l, t.w - 40, 12); ws.forEach((w, i) => { S.push(`<text x="${t.x + (i ? 26 : 14)}" y="${y}" font-size="12" fill="${ink}">${i ? "" : "• "}${esc(w)}</text>`); y += 15; }); y += 4; }
	}
	S.push(`<text x="20" y="${dg.H + 30}" font-size="18" font-weight="800" fill="#0f172a">${esc(dg.title)} — ${esc(dg.sub)}</text>`);
	S.push(`<text x="20" y="${dg.H + 54}" font-size="11" fill="#64748b">${esc(dg.src)} Dibuat dengan MedPro.</text>`);
	S.push("</svg>");
	return S.join("");
}

function mapView(hub: HubView, el: HTMLElement, p: Proto) {
	const S = sess(p); const dg = P[p].dg;
	const bar = el.createDiv("mp-rs-mapbar");
	const mk = (ic: string, l: string, on: () => void, cls = "") => { const b = bar.createEl("button", { cls: "mp-rs-fb " + cls }); setIcon(b.createSpan(), ic); b.createSpan({ text: l }); b.onclick = on; };
	mk("maximize", "Layar penuh", () => openMap(hub, p, S.running ? S.cur : ""), "is-pri");
	mk("image-down", "Simpan PNG", () => void savePng(hub, p));
	mk("file-down", "PDF", () => void savePdfMap(hub, p));
	if (S.running) mk("play-circle", "Kembali ke mode resusitasi", () => { rs(hub).view[p] = "run"; hub.renderPage(); });
	el.createDiv({ cls: "mp-rs-maphint", text: "Ketuk kotak pada diagram untuk membuka langkah itu di mode resusitasi." });
	const box = el.createDiv("mp-rs-map");
	box.innerHTML = diagramSvg(dg, S.running ? S.cur : "", S.hist);
	bindNodes(box, hub, p);
}
function bindNodes(box: HTMLElement, hub: HubView, p: Proto, close?: () => void) {
	box.querySelectorAll<SVGGElement>("[data-n]").forEach((g) => g.addEventListener("click", () => {
		const id = g.getAttribute("data-n")!; const R = P[p].run; if (!R[id]) return;
		const S = sess(p); if (!S.running) { S.running = true; S.t0 = Date.now(); }
		if (S.cur !== id) { S.hist.push(S.cur); S.cur = id; S.nodeT = Date.now(); logx(S, `Lompat ke: ${R[id].t}`); }
		close?.(); rs(hub).view[p] = "run"; hub.renderPage();
	}));
}
function openMap(hub: HubView, p: Proto, active: string) {
	const S = sess(p); const dg = P[p].dg;
	const ov = document.body.createDiv("mp-rs-ov");
	const top = ov.createDiv("mp-rs-ov-top");
	top.createDiv({ cls: "mp-rs-ov-t", text: `${dg.title}` });
	let z = 1;
	const zb = (t: string, f: () => void) => { const b = top.createEl("button", { cls: "mp-rs-ov-b", text: t }); b.onclick = f; };
	const wrapEl = ov.createDiv("mp-rs-ov-wrap");
	const box = wrapEl.createDiv("mp-rs-ov-svg");
	box.innerHTML = diagramSvg(dg, active, S.hist);
	const apply = () => { box.style.width = `${Math.round(z * 100)}%`; };
	zb("−", () => { z = Math.max(0.6, z - 0.25); apply(); });
	zb("+", () => { z = Math.min(3, z + 0.25); apply(); });
	const close = () => { ov.remove(); document.removeEventListener("keydown", key, true); };
	const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
	document.addEventListener("keydown", key, true);
	zb("✕", close);
	apply();
	bindNodes(box, hub, p, close);
	window.setTimeout(() => { const a = box.querySelector(`[data-n="${active}"]`); if (a) (a as SVGGElement).scrollIntoView({ block: "center", inline: "center" }); }, 80);
}
async function savePng(hub: HubView, p: Proto) {
	const dg = P[p].dg;
	try {
		const url = await svgToPng(diagramSvg(dg), dg.W, dg.H + 70, 2);
		const bin = Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));
		const folder = `${hub.plugin.data.settings.noteFolder || "MedPro"}/Resusitasi`;
		const v = hub.app.vault;
		if (!v.getAbstractFileByPath(folder)) await v.createFolder(folder).catch(() => undefined);
		const path = `${folder}/${dg.title} ${new Date().toISOString().slice(0, 10)}.png`;
		const ex = v.getAbstractFileByPath(path);
		if (ex) await v.adapter.writeBinary(path, bin.buffer); else await v.createBinary(path, bin.buffer);
		new Notice(`🖼️ Disimpan: ${path}`);
	} catch (e) { new Notice("Gagal menyimpan gambar: " + (e as Error).message); }
}
async function savePdfMap(hub: HubView, p: Proto) {
	const dg = P[p].dg;
	const img = await svgToPng(diagramSvg(dg), dg.W, dg.H + 70, 2);
	const iw = 190; const ih = iw * (dg.H + 70) / dg.W;
	const c = pdfBuild({ title: dg.title, blocks: [{ img, iw: ih > 270 ? 270 * dg.W / (dg.H + 70) : iw, ih: Math.min(270, ih) }] });
	await pdfSave(hub, c, "Resusitasi", dg.title);
}

// ================================================================== DOSIS & ALAT
function doseView(hub: HubView, el: HTMLElement, p: Proto) {
	const s = rs(hub);
	const top = el.createDiv("mp-rs-w is-wide");
	if (p === "neo") wIn(top, "BB bayi", s.wNeo, (v) => { s.wNeo = v; sv(hub); hub.renderPage(); }, "kg");
	if (p === "anak") { wIn(top, "BB anak", s.wPeds, (v) => { s.wPeds = v; sv(hub); hub.renderPage(); }, "kg"); wIn(top, "Usia", s.agePeds, (v) => { s.agePeds = v; sv(hub); hub.renderPage(); }, "th"); }
	const rows = p === "neo" ? neoDoses(s.wNeo) : p === "anak" ? [...pedsDoses(s.wPeds), ["Pipa ETT (berbalon)", `${Math.round((s.agePeds / 4 + 3.5) * 2) / 2} mm · kedalaman ± ${Math.round((s.agePeds / 4 + 3.5) * 3)} cm (3 × ukuran)`] as [string, string]] : ADULT_DOSES;
	const g = el.createDiv("mp-rs-dgrid");
	for (const [a, b] of rows) { const c = g.createDiv("mp-rs-dcard"); c.createDiv({ cls: "mp-rs-dk", text: a }); c.createDiv({ cls: "mp-rs-dv", text: b }); c.onclick = () => void copy(`${a}: ${b}`, "Disalin"); }
	const extra = el.createDiv("mp-rs-extra");
	const box = (t: string, items: string[]) => { const b = extra.createDiv("mp-rs-xbox"); b.createDiv({ cls: "mp-rs-xh", text: t }); const u = b.createEl("ul"); for (const i of items) u.createEl("li", { text: i }); };
	if (p === "neo") {
		box("Pengaturan VTP", ["PIP 20–30 cmH₂O (aterm ± 30, prematur ± 25); maks 40 cmH₂O aterm bila dada tak mengembang", "PEEP 5 cmH₂O · laju 40–60 x/menit · aliran 5–10 L/menit", "FiO₂ awal: ≥ 35 minggu 21%; < 35 minggu 21–30% (AHA 2025: < 32 minggu 30–100%)", "Kompresi dada → naikkan FiO₂ 100%, turunkan bertahap setelah LDJ pulih"]);
		box("Target SpO₂ preduktal", ["1 menit 60–65% · 2 menit 65–70% · 3 menit 70–75%", "4 menit 75–80% · 5 menit 80–85%", "10 menit 85–95% · ≥ 15 menit 90–95%"]);
		box("Pembagian tugas tim", ["Penolong 1 (di kepala): jalan napas, VTP, intubasi", "Penolong 2 (kiri): kompresi dada, SpO₂/EKG", "Penolong 3 (kanan): akses vena umbilikal, obat, pencatatan"]);
	} else if (p === "anak") {
		box("RJP berkualitas (PALS 2025)", ["Kedalaman ≥ ⅓ diameter AP (± 4 cm bayi, ± 5 cm anak)", "Bayi: tumit 1 tangan atau 2 ibu jari melingkar (2 jari tidak dianjurkan)", "15:2 (2 penolong) · 30:2 (1 penolong)", "Jalan napas lanjut: 1 napas tiap 2–3 detik"]);
		box("Bradikardia dengan perfusi buruk", ["HR < 60 x/menit meski oksigenasi & ventilasi adekuat → mulai RJP", "Epinefrin 0,01 mg/kg tiap 3–5 menit; atropin bila vagal/blok AV primer", "Pertimbangkan pacu jantung transkutan"]);
	} else {
		box("Penyebab reversibel (H & T)", ["Hipovolemia, hipoksia, asidosis, hipo/hiperkalemia, hipotermia", "Tension pneumotoraks, tamponade, toksin, trombosis paru/koroner"]);
		box("Pembaruan AHA 2025", ["Akses IV dicoba lebih dulu; IO bila IV gagal", "Epinefrin: nonshockable sesegera mungkin; shockable setelah defibrilasi awal gagal", "DSED & perubahan vektor belum terbukti; RJP mekanik & head-up CPR tidak rutin"]);
	}
}
