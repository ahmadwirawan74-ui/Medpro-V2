/**
 * MedPro 5.8 — komponen UI kecil bersama untuk mode-mode atlas 5.8 (tab, chip, tabel lapisan, legenda, suara, ucapan).
 */
import type { AObj } from "../anat3d-store";
import { nameOf } from "../anat3d-store";
import type { Ctx } from "./ctx";

export function ph(el: HTMLElement, text: string, sub?: string) {
	el.createDiv({ cls: "mp-x3-ph", text });
	if (sub) el.createDiv({ cls: "mp-58-sub", text: sub });
}
export function tabs<T extends string>(el: HTMLElement, items: [T, string][], cur: T, on: (id: T) => void, cls = "") {
	const row = el.createDiv("mp-58-tabs " + cls);
	for (const [id, t] of items) { const b = row.createEl("button", { cls: "mp-58-tab" + (id === cur ? " is-on" : ""), text: t }); b.onclick = () => on(id); }
	return row;
}
export function chips<T extends string>(el: HTMLElement, items: { id: T; label: string; icon?: string; color?: string; title?: string }[], cur: T | T[] | null, on: (id: T) => void, cls = "") {
	const row = el.createDiv("mp-58-chips " + cls);
	const isOn = (id: T) => (Array.isArray(cur) ? cur.includes(id) : cur === id);
	for (const it of items) {
		const b = row.createEl("button", { cls: "mp-58-chip" + (isOn(it.id) ? " is-on" : ""), attr: it.title ? { title: it.title } : {} });
		if (it.color) b.style.setProperty("--cc", it.color);
		if (it.icon) b.createSpan({ cls: "mp-58-ci", text: it.icon });
		b.createSpan({ text: it.label });
		b.onclick = () => on(it.id);
	}
	return row;
}
export function sec(el: HTMLElement, t: string) { return el.createDiv({ cls: "mp-58-sec", text: t }); }
export function kv(el: HTMLElement, rows: [string, string | undefined][]) {
	const g = el.createDiv("mp-x3-fields");
	for (const [k, v] of rows) { if (!v) continue; const r = g.createDiv("mp-x3-field"); r.createDiv({ cls: "mp-x3-fk", text: k }); r.createDiv({ cls: "mp-x3-fv", text: v }); }
	return g;
}
export function note(el: HTMLElement, t: string, kind: "info" | "warn" | "ok" | "bad" = "info") { return el.createDiv({ cls: "mp-58-note is-" + kind, text: t }); }
export function legend(el: HTMLElement, items: [string, string][]) {
	const l = el.createDiv("mp-58-legend");
	for (const [c, t] of items) { const s = l.createSpan("mp-58-li"); s.createSpan({ cls: "mp-58-ld" }).style.background = c; s.appendText(t); }
	return l;
}
export function btn(el: HTMLElement, text: string, on: () => void, primary = false, small = true) {
	const b = el.createEl("button", { cls: "mp-btn" + (small ? " mp-btn-sm" : "") + (primary ? " mp-btn-primary" : " mp-btn-ghost"), text });
	b.onclick = on; return b;
}
export function row(el: HTMLElement) { return el.createDiv("mp-x3-row mp-58-row"); }
export function slider(el: HTMLElement, label: string, min: number, max: number, step: number, val: number, on: (v: number) => void, fmt: (v: number) => string = (v) => String(v)) {
	const w = el.createDiv("mp-58-slider");
	const lab = w.createDiv("mp-58-sl-l"); lab.createSpan({ text: label }); const out = lab.createSpan({ cls: "mp-58-sl-v", text: fmt(val) });
	const inp = w.createEl("input", { attr: { type: "range", min: String(min), max: String(max), step: String(step) } }); inp.value = String(val);
	inp.oninput = () => { const v = Number(inp.value); out.setText(fmt(v)); on(v); };
	return { inp, out, set: (v: number) => { inp.value = String(v); out.setText(fmt(v)); } };
}
/** Daftar objek yang bisa diklik (pilih di 3D). */
export function objList(c: Ctx, el: HTMLElement, os: AObj[], color?: string) {
	const l = el.createDiv("mp-58-olist");
	const seen = new Set<string>();
	for (const o of os) { const k = o.base + o.side; if (seen.has(k)) continue; seen.add(k); const b = l.createEl("button", { cls: "mp-58-oi", text: nameOf(o) }); if (color) b.style.setProperty("--cc", color); b.onclick = () => { c.v.select(o); c.v.focus([o]); }; }
	return l;
}

// ================================================================ suara (WebAudio, tanpa berkas)
let AC: AudioContext | null = null;
export function audio(): AudioContext | null {
	try { if (!AC) AC = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); if (AC.state === "suspended") void AC.resume(); return AC; } catch { return null; }
}
/** Bunyi perkusi sintetis: sonor, hipersonor, timpani, redup, pekak. */
export function percSound(kind: "sonor" | "hipersonor" | "timpani" | "redup" | "pekak") {
	const ac = audio(); if (!ac) return;
	const P: Record<string, { f: number; d: number; g: number; h: number; q: number }> = {
		sonor: { f: 118, d: 0.32, g: 0.55, h: 0.25, q: 2 }, hipersonor: { f: 92, d: 0.55, g: 0.75, h: 0.3, q: 2.5 }, timpani: { f: 270, d: 0.3, g: 0.5, h: 0.6, q: 9 },
		redup: { f: 210, d: 0.1, g: 0.32, h: 0.1, q: 1.2 }, pekak: { f: 260, d: 0.05, g: 0.22, h: 0.05, q: 0.8 },
	};
	const p = P[kind]; const t = ac.currentTime + 0.01;
	const out = ac.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(p.g, t + 0.004); out.gain.exponentialRampToValueAtTime(0.0001, t + p.d); out.connect(ac.destination);
	const o = ac.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(p.f * 1.25, t); o.frequency.exponentialRampToValueAtTime(p.f, t + 0.04); o.connect(out); o.start(t); o.stop(t + p.d + 0.05);
	if (p.h > 0.2) { const o2 = ac.createOscillator(); o2.type = "triangle"; o2.frequency.setValueAtTime(p.f * 2.02, t); const g2 = ac.createGain(); g2.gain.value = p.h * 0.5; o2.connect(g2).connect(out); o2.start(t); o2.stop(t + p.d); }
	// ketukan jari (derau pendek)
	const n = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.03), ac.sampleRate); const d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
	const src = ac.createBufferSource(); src.buffer = n; const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = p.f * 3; bp.Q.value = p.q; const gn = ac.createGain(); gn.gain.value = 0.35; src.connect(bp).connect(gn).connect(ac.destination); src.start(t);
}
/** Bunyi ketukan palu refleks. */
export function tapSound() {
	const ac = audio(); if (!ac) return; const t = ac.currentTime + 0.01;
	const n = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.05), ac.sampleRate); const d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
	const src = ac.createBufferSource(); src.buffer = n; const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; const g = ac.createGain(); g.gain.value = 0.6; src.connect(f).connect(g).connect(ac.destination); src.start(t);
}
/** Ucapkan teks (Indonesia, atau bahasa lain). */
export function say(t: string, lang = "id-ID", rate = 0.95): boolean {
	const ss = window.speechSynthesis; if (!ss) return false;
	try {
		ss.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = lang; u.rate = rate;
		const vs = ss.getVoices(); const v = vs.find((x) => x.lang === lang) ?? vs.find((x) => x.lang.startsWith(lang.slice(0, 2)));
		if (v) u.voice = v; ss.speak(u); return true;
	} catch { return false; }
}
/** Lafal Latin: suara Italia (paling dekat dengan lafal Latin gerejawi/kedokteran) bila ada. */
export function sayLatin(t: string): boolean {
	const ss = window.speechSynthesis; if (!ss) return false;
	const vs = ss.getVoices(); const it = vs.find((x) => /^it/i.test(x.lang)) ?? vs.find((x) => /^la/i.test(x.lang)) ?? vs.find((x) => /^es/i.test(x.lang));
	return say(t, it?.lang ?? "id-ID", 0.85);
}
/** Ambil warna CSS hex → angka. */
export const hex = (c: string) => parseInt(c.replace("#", ""), 16);
/** Animasi sederhana berbasis rAF; mengembalikan fungsi penghenti. */
export function animate(dur: number, step: (k: number) => void, done?: () => void): () => void {
	const t0 = performance.now(); let stop = false;
	const f = () => { if (stop) return; const k = Math.min(1, (performance.now() - t0) / dur); step(k); if (k < 1) window.requestAnimationFrame(f); else done?.(); };
	window.requestAnimationFrame(f);
	return () => { stop = true; };
}
/** Simpan & muat nilai kecil (localStorage, aman). */
export const store = {
	get<T>(k: string, def: T): T { try { const v = window.localStorage.getItem("mp58:" + k); return v ? (JSON.parse(v) as T) : def; } catch { return def; } },
	set(k: string, v: unknown) { try { window.localStorage.setItem("mp58:" + k, JSON.stringify(v)); } catch { /* */ } },
};
