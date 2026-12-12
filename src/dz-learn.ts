/**
 * MedPro 2.2 — Progres belajar & kuis per penyakit.
 * - Tandai penyakit "sudah dipelajari" (tersimpan permanen di data plugin) + progres penguasaan per sistem organ.
 * - 5.1: kuis interaktif khusus tiap penyakit yang berfokus pada PENYAKITNYA (kasus → diagnosis, klinis, anamnesis,
 *   patofisiologi, etiologi, penunjang, pembeda banding, terapi, komplikasi, tanda bahaya, edukasi) — tanpa soal kode ICD/SKDI.
 */
import type { HubView } from "./hub-view";
import { DISEASES, Disease } from "./med-dis";
import { KIND_CH, KIND_IC, QKind, buildDzQuiz } from "./dz-quiz51";
import { SKDI_SYS } from "./med-skdi";
import { med } from "./medis";
import { sysColor } from "./med-ui";
import { play } from "./sound";

interface LearnState { dzLearned?: string[]; dzQuiz?: Record<string, { best: number; last: number; n: number; at: number }> }
const st = (hub: HubView) => { const m = med(hub.plugin) as unknown as LearnState; m.dzLearned ??= []; m.dzQuiz ??= {}; return m as Required<LearnState>; };
export const isLearned = (hub: HubView, id: string) => st(hub).dzLearned.includes(id);
/** 5.2: jumlah penyakit yang ditandai sudah dipelajari (dashboard). */
export const learnedCount = (hub: HubView) => st(hub).dzLearned.filter((id) => DISEASES.some((d) => d.id === id)).length;
export function toggleLearned(hub: HubView, id: string, on?: boolean) {
	const s = st(hub); const has = s.dzLearned.includes(id); const want = on ?? !has;
	if (want && !has) s.dzLearned.push(id); if (!want && has) s.dzLearned = s.dzLearned.filter((x) => x !== id);
	hub.plugin.requestSave();
}
export function quizBest(hub: HubView, id: string) { return st(hub).dzQuiz[id]; }

/** Panel progres penguasaan per sistem organ. */
export function progressPanel(hub: HubView, el: HTMLElement, onSys: (sys: string) => void, cur: string) {
	const s = st(hub); const L = new Set(s.dzLearned);
	const tot = DISEASES.length, done = DISEASES.filter((d) => L.has(d.id)).length;
	const box = el.createEl("details", { cls: "mp-dzp" });
	const sm = box.createEl("summary", { cls: "mp-dzp-sum" });
	sm.createSpan({ cls: "mp-dzp-t", text: `📈 Progres belajar: ${done}/${tot} penyakit (${Math.round((done * 100) / tot)}%)` });
	const bar = sm.createDiv("mp-dzp-bar"); bar.createDiv("mp-dzp-fill").style.width = `${(done * 100) / tot}%`;
	const quizzed = Object.keys(s.dzQuiz).length;
	sm.createSpan({ cls: "mp-dzp-sub", text: `${quizzed} kuis dikerjakan · ketuk untuk melihat per sistem` });
	const g = box.createDiv("mp-dzp-grid");
	for (const sy of SKDI_SYS) {
		const xs = DISEASES.filter((d) => d.sys === sy.id); if (!xs.length) continue;
		const n = xs.filter((d) => L.has(d.id)).length;
		const b = g.createEl("button", { cls: "mp-dzp-sys" + (cur === sy.id ? " is-on" : "") }); b.style.setProperty("--c", sysColor(sy.id));
		b.createDiv({ cls: "mp-dzp-sn", text: `${sy.icon} ${sy.name.replace(/^Sistem /, "")}` });
		const bb = b.createDiv("mp-dzp-bar is-sm"); bb.createDiv("mp-dzp-fill").style.width = `${(n * 100) / xs.length}%`;
		b.createDiv({ cls: "mp-dzp-sc", text: `${n}/${xs.length}` });
		b.onclick = () => onSys(sy.id);
	}
}

// ------------------------------------------------------------------ kuis per penyakit (5.1: semua soal tentang penyakitnya)
export interface Q { kind: string; q: string; sub?: string; opts: string[]; ans: number; why: string }
/** Kuis per penyakit — dipakai juga oleh fitur lain (Pomodoro, agenda). Tidak ada lagi soal kode ICD / tingkat SKDI. */
export function buildQuiz(d: Disease, seed: number): Q[] { return buildDzQuiz(d, seed, 10); }
const QZ: { id: string; seed: number; i: number; score: number; picked: number | null; done: boolean; wrong: QKind[] } = { id: "", seed: 1, i: 0, score: 0, picked: null, done: false, wrong: [] };
export function dzQuiz(hub: HubView, el: HTMLElement, d: Disease, openCh?: (ch: string) => void) {
	if (QZ.id !== d.id) Object.assign(QZ, { id: d.id, seed: Date.now() % 100000, i: 0, score: 0, picked: null, done: false, wrong: [] });
	const qs = buildDzQuiz(d, QZ.seed, 10);
	const wrap = el.createDiv("mp-dzq mp-dzq51");
	const best = quizBest(hub, d.id);
	const head = wrap.createDiv("mp-dzq-head");
	head.createDiv({ cls: "mp-strong", text: `🧠 Kuis ${d.name}` });
	head.createDiv({ cls: "mp-small mp-muted", text: `${qs.length} soal tentang penyakit ini — kasus, klinis, patofisiologi, penunjang, pembeda, terapi, komplikasi${best ? ` · skor terbaik ${best.best}% (${best.n}× dikerjakan)` : ""}` });
	const redraw = () => { el.empty(); dzQuiz(hub, el, d, openCh); };
	if (QZ.done || QZ.i >= qs.length) {
		const pct = Math.round((QZ.score * 100) / Math.max(1, qs.length));
		const s = st(hub); const prev = s.dzQuiz[d.id];
		if (!QZ.done) { s.dzQuiz[d.id] = { best: Math.max(prev?.best ?? 0, pct), last: pct, n: (prev?.n ?? 0) + 1, at: Date.now() }; QZ.done = true; if (pct >= 80) toggleLearned(hub, d.id, true); hub.plugin.requestSave(); play(pct >= 80 ? "victory" : "click"); }
		const res = wrap.createDiv("mp-dzq-res " + (pct >= 80 ? "is-good" : pct >= 50 ? "is-mid" : "is-low"));
		res.createDiv({ cls: "mp-dzq-pct", text: `${pct}%` });
		res.createDiv({ text: `${QZ.score} dari ${qs.length} benar` });
		res.createDiv({ cls: "mp-small", text: pct >= 80 ? "✅ Bagus! Penyakit ini ditandai sudah dipelajari." : "Pelajari lagi bab yang salah, lalu coba lagi." });
		const wk = [...new Set(QZ.wrong)];
		if (wk.length && openCh) {
			const w = wrap.createDiv("mp-dzq-weak");
			w.createDiv({ cls: "mp-small mp-strong", text: "📘 Bab yang perlu diulang:" });
			const r = w.createDiv("mp-dz-links");
			for (const k of wk) { const b = r.createEl("button", { cls: "mp-md-rchip is-link", text: `${KIND_IC[k]} ${k}` }); b.onclick = () => openCh(KIND_CH[k]); }
		}
		const b = wrap.createEl("button", { cls: "mp-k-btn is-primary", text: "Ulangi dengan soal acak baru" }); b.style.setProperty("--c", "#2563eb");
		b.onclick = () => { Object.assign(QZ, { id: d.id, seed: (QZ.seed * 7 + 13) % 100000, i: 0, score: 0, picked: null, done: false, wrong: [] }); redraw(); };
		return;
	}
	const q = qs[QZ.i];
	const pr = wrap.createDiv("mp-dzp-bar"); pr.createDiv("mp-dzp-fill").style.width = `${(QZ.i * 100) / qs.length}%`;
	const kd = wrap.createDiv("mp-dzq-kind"); kd.createSpan({ text: `Soal ${QZ.i + 1}/${qs.length}` }); kd.createSpan({ cls: "mp-dzq-kchip", text: `${KIND_IC[q.kind]} ${q.kind}` });
	wrap.createDiv({ cls: "mp-dzq-q", text: q.q });
	if (q.sub) wrap.createDiv({ cls: "mp-dzq-sub", text: q.sub });
	const ol = wrap.createDiv("mp-dzq-opts");
	q.opts.forEach((o, i) => {
		const b = ol.createEl("button", { cls: "mp-dzq-opt" });
		b.createSpan({ cls: "mp-dzq-l", text: "ABCD"[i] }); b.createSpan({ text: o });
		if (QZ.picked !== null) { b.disabled = true; if (i === q.ans) b.addClass("is-right"); else if (i === QZ.picked) b.addClass("is-wrong"); }
		b.onclick = () => { if (QZ.picked !== null) return; QZ.picked = i; if (i === q.ans) { QZ.score++; play("correct"); } else { QZ.wrong.push(q.kind); play("wrong"); } redraw(); };
	});
	if (QZ.picked !== null) {
		wrap.createDiv({ cls: "mp-dzq-why " + (QZ.picked === q.ans ? "is-good" : "is-low"), text: (QZ.picked === q.ans ? "✅ Benar. " : "❌ Kurang tepat. ") + q.why });
		const row = wrap.createDiv("mp-dzq-row");
		if (openCh) { const lb = row.createEl("button", { cls: "mp-k-btn", text: "📘 Pelajari bab ini" }); lb.onclick = () => openCh(KIND_CH[q.kind]); }
		const nb = row.createEl("button", { cls: "mp-k-btn is-primary", text: QZ.i + 1 >= qs.length ? "Lihat hasil" : "Soal berikutnya →" }); nb.style.setProperty("--c", "#2563eb");
		nb.onclick = () => { QZ.i++; QZ.picked = null; redraw(); };
	}
}
