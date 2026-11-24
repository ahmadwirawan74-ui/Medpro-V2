/**
 * MedPro 1.3 — "Dengarkan materi": membacakan materi dengan suara perangkat (Web Speech API, suara bahasa Indonesia
 * bila tersedia; di banyak HP & laptop bekerja tanpa internet). Pemutar mini melayang: putar/jeda, berhenti, kecepatan.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import type { Disease } from "./med-dis";

const T = { q: [] as string[], i: 0, title: "", rate: 1, playing: false, paused: false, bar: null as HTMLElement | null, voice: null as SpeechSynthesisVoice | null };
export const ttsAvailable = () => typeof window !== "undefined" && "speechSynthesis" in window;
function pickVoice() {
	if (!ttsAvailable()) return null;
	const vs = window.speechSynthesis.getVoices();
	return vs.find((v) => /^id(-|_|$)/i.test(v.lang)) ?? vs.find((v) => /indonesia/i.test(v.name)) ?? vs.find((v) => /^ms/i.test(v.lang)) ?? null;
}
export function chunks(text: string, max = 220): string[] {
	const sents = text.replace(/\s+/g, " ").replace(/([.!?;:])\s/g, "$1|").split("|").map((s) => s.trim()).filter(Boolean);
	const out: string[] = []; let cur = "";
	for (const s of sents) { if ((cur + " " + s).length > max && cur) { out.push(cur); cur = s; } else cur = (cur + " " + s).trim(); }
	if (cur) out.push(cur);
	return out.flatMap((c) => (c.length <= max * 1.6 ? [c] : c.match(new RegExp(`.{1,${max}}(\\s|$)`, "g")) ?? [c]));
}
/** Ubah singkatan medis umum agar dibaca wajar. */
export function speakable(s: string) {
	return s.replace(/\bmg\/kg\b/g, "miligram per kilo").replace(/\bmg\b/g, "miligram").replace(/\bmL\b/g, "mililiter").replace(/\bkg\b/g, "kilogram").replace(/\bIV\b/g, "intravena").replace(/\bIM\b/g, "intramuskular").replace(/\bPO\b/g, "per oral").replace(/\b(\d+)×\/hari/g, "$1 kali sehari").replace(/×/g, " kali ").replace(/≥/g, " lebih dari sama dengan ").replace(/≤/g, " kurang dari sama dengan ").replace(/→/g, ", lalu ").replace(/\//g, " per ").replace(/[•·]/g, ", ");
}
function next() {
	if (!T.playing || T.i >= T.q.length) { stopTts(); return; }
	const u = new SpeechSynthesisUtterance(speakable(T.q[T.i]));
	T.voice ??= pickVoice(); if (T.voice) u.voice = T.voice; u.lang = T.voice?.lang ?? "id-ID"; u.rate = T.rate;
	u.onend = () => { T.i++; drawBar(); next(); };
	u.onerror = () => { T.i++; next(); };
	window.speechSynthesis.speak(u);
}
export function speak(title: string, text: string, host?: HTMLElement) {
	if (!ttsAvailable()) { new Notice("Perangkat ini tidak mendukung suara (text-to-speech)."); return; }
	window.speechSynthesis.cancel();
	T.q = chunks(text); T.i = 0; T.title = title; T.playing = true; T.paused = false;
	if (!pickVoice()) new Notice("Suara bahasa Indonesia tidak ditemukan — memakai suara bawaan. Pasang 'Indonesian' di pengaturan Text-to-speech perangkat.");
	if (host) mountBar(host);
	drawBar(); next();
}
export function stopTts() { T.playing = false; T.paused = false; if (ttsAvailable()) window.speechSynthesis.cancel(); T.bar?.remove(); T.bar = null; }
function mountBar(host: HTMLElement) { T.bar?.remove(); T.bar = host.createDiv("mp-tts"); }
function drawBar() {
	const b = T.bar; if (!b) return; b.empty();
	const ic = b.createDiv("mp-tts-ic"); setIcon(ic, "audio-lines");
	const t = b.createDiv("mp-tts-t"); t.createDiv({ cls: "mp-tts-title", text: T.title }); t.createDiv({ cls: "mp-tts-sub", text: `${Math.min(T.i + 1, T.q.length)}/${T.q.length} · ${T.voice?.name ?? "suara perangkat"}` });
	const prog = b.createDiv("mp-tts-prog"); prog.createDiv().style.width = `${(T.i / Math.max(1, T.q.length)) * 100}%`;
	const mk = (icon: string, label: string, fn: () => void) => { const x = b.createEl("button", { cls: "mp-tts-btn", attr: { "aria-label": label } }); setIcon(x, icon); x.onclick = fn; };
	mk("skip-back", "Mundur", () => { window.speechSynthesis.cancel(); T.i = Math.max(0, T.i - 1); T.playing = true; T.paused = false; next(); drawBar(); });
	mk(T.paused ? "play" : "pause", T.paused ? "Lanjut" : "Jeda", () => { if (T.paused) { window.speechSynthesis.resume(); T.paused = false; } else { window.speechSynthesis.pause(); T.paused = true; } drawBar(); });
	mk("skip-forward", "Maju", () => { window.speechSynthesis.cancel(); T.i = Math.min(T.q.length - 1, T.i + 1); T.playing = true; next(); drawBar(); });
	const sp = b.createEl("button", { cls: "mp-tts-rate", text: `${T.rate}×` }); sp.onclick = () => { T.rate = T.rate >= 1.5 ? 0.8 : +(T.rate + 0.25).toFixed(2); sp.setText(`${T.rate}×`); };
	mk("x", "Tutup", stopTts);
}
export function diseaseSpeech(d: Disease): string {
	const sec = (t: string, xs?: string[]) => (xs?.length ? `${t}. ${xs.join(". ")}. ` : "");
	return `${d.name}. ${d.def} ` + sec("Gambaran klinis", d.klinis) + sec("Diagnosis", d.dx) + sec("Pemeriksaan fisik", d.pf) + sec("Diagnosis banding", d.ddx) + sec("Terapi obat", d.farm) + sec("Terapi non obat", d.non) + sec("Edukasi", d.edu) + sec("Komplikasi", d.komp) + sec("Rujuk bila", d.rujuk);
}
export function ttsButton(hub: HubView, host: HTMLElement, title: string, getText: () => string, cls = "") {
	const b = host.createEl("button", { cls: "mp-tts-open " + cls, attr: { "aria-label": "Dengarkan" } });
	setIcon(b.createSpan(), "volume-2"); b.createSpan({ text: "Dengarkan" });
	b.onclick = () => speak(title, getText(), hub.contentEl.querySelector(".mp-shell") as HTMLElement ?? hub.contentEl);
	return b;
}
