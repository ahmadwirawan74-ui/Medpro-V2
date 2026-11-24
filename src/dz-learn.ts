/**
 * MedPro 2.2 — Progres belajar & kuis per penyakit.
 * - Tandai penyakit "sudah dipelajari" (tersimpan permanen di data plugin) + progres penguasaan per sistem organ.
 * - Kuis interaktif khusus tiap penyakit (kasus singkat → diagnosis, temuan klinis, penunjang, terapi, rujukan, DD,
 *   tingkat SKDI), dibangkitkan dari materi penyakit itu sendiri; pengecoh diambil dari penyakit lain di sistem yang sama.
 */
import type { HubView } from "./hub-view";
import { DISEASES, Disease, LEVELS } from "./med-dis";
import { SKDI_SYS } from "./med-skdi";
import { med } from "./medis";
import { sysColor } from "./med-ui";
import { play } from "./sound";

interface LearnState { dzLearned?: string[]; dzQuiz?: Record<string, { best: number; last: number; n: number; at: number }> }
const st = (hub: HubView) => { const m = med(hub.plugin) as unknown as LearnState; m.dzLearned ??= []; m.dzQuiz ??= {}; return m as Required<LearnState>; };
export const isLearned = (hub: HubView, id: string) => st(hub).dzLearned.includes(id);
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

// ------------------------------------------------------------------ kuis per penyakit
interface Q { kind: string; q: string; opts: string[]; ans: number; why: string }
function rng(seed: number) { let x = seed || 1; return () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); }
const clean = (t: string, n = 150) => { const s = t.replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/[ ,;:]+\S*$/, "") + "…" : s; };
export function buildQuiz(d: Disease, seed: number): Q[] { return build(d, seed); }
function build(d: Disease, seed: number): Q[] {
	const r = rng(seed);
	const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
	const same = shuffle(DISEASES.filter((x) => x.id !== d.id && x.sys === d.sys));
	const other = same.length >= 6 ? same : [...same, ...shuffle(DISEASES.filter((x) => x.id !== d.id && x.sys !== d.sys))];
	const pick = (good: string, pool: string[]) => {
		const g = clean(good); const ds = [...new Set(pool.map((x) => clean(x)).filter((x) => x && x !== g && !d.name.includes(x)))].slice(0, 3);
		if (ds.length < 3) return null;
		const opts = shuffle([g, ...ds]); return { opts, ans: opts.indexOf(g) };
	};
	const out: Q[] = [];
	const add = (kind: string, q: string, good: string | undefined, pool: string[], why: string) => { if (!good) return; const p = pick(good, pool); if (p) out.push({ kind, q, ...p, why }); };
	const kl = shuffle(d.klinis).slice(0, 2).map((x) => clean(x, 90).replace(/\.$/, "").toLowerCase());
	add("Kasus", `Seorang pasien datang dengan ${kl.join(" dan ")}. Diagnosis yang paling mungkin adalah…`, d.name, other.map((x) => x.name), `Gambaran tersebut khas untuk ${d.name}. ${clean(d.def, 160)}`);
	add("Definisi", `Pernyataan berikut paling tepat menggambarkan penyakit apa?\n“${clean(d.def.replace(new RegExp(d.name, "ig"), "…"), 180)}”`, d.name, other.map((x) => x.name), `Definisi ${d.name}.`);
	add("Klinis", `Temuan klinis yang khas untuk ${d.name} adalah…`, d.klinis[Math.floor(r() * Math.min(3, d.klinis.length))], other.flatMap((x) => x.klinis.slice(0, 2)), "Lihat bagian Gambaran klinis.");
	add("Penunjang", `Pemeriksaan / kriteria diagnosis yang sesuai untuk ${d.name} adalah…`, (d.lab?.length ? d.lab : d.dx)[0], other.flatMap((x) => (x.lab?.length ? x.lab : x.dx).slice(0, 2)), "Lihat tab Diagnosis & PF.");
	add("Terapi", `Tata laksana farmakologis yang tepat untuk ${d.name} adalah…`, d.farm[0], other.flatMap((x) => x.farm.slice(0, 2)), "Lihat tab Tata laksana.");
	add("Rujukan", `Kapan pasien ${d.name} perlu dirujuk?`, d.rujuk?.[0], other.flatMap((x) => x.rujuk?.slice(0, 1) ?? []), "Lihat bagian Kriteria rujukan.");
	const dd = d.ddx.map((x) => x.split(/[(:—–-]/)[0].trim()).filter((x) => x.length > 3);
	if (dd.length) add("Diagnosis banding", `Manakah yang termasuk diagnosis banding ${d.name}?`, dd[0], shuffle(DISEASES.filter((x) => x.sys !== d.sys)).map((x) => x.name), `Diagnosis banding: ${dd.slice(0, 4).join(", ")}.`);
	add("Edukasi", `Edukasi yang tepat untuk pasien ${d.name} adalah…`, d.edu[0], other.flatMap((x) => x.edu.slice(0, 1)), "Lihat bagian Edukasi.");
	const lv = Object.keys(LEVELS); const lo = shuffle(lv.filter((x) => x !== d.lvl)).slice(0, 3); const lopts = shuffle([d.lvl, ...lo]);
	out.push({ kind: "SKDI", q: `Tingkat kemampuan dokter umum (SKDI 2019) untuk ${d.name} adalah…`, opts: lopts.map((x) => `${x} — ${LEVELS[x].short}`), ans: lopts.indexOf(d.lvl), why: `${d.lvl}: ${LEVELS[d.lvl]?.short ?? ""}` });
	return out;
}
const QZ: { id: string; seed: number; i: number; score: number; picked: number | null; done: boolean } = { id: "", seed: 1, i: 0, score: 0, picked: null, done: false };
export function dzQuiz(hub: HubView, el: HTMLElement, d: Disease) {
	if (QZ.id !== d.id) Object.assign(QZ, { id: d.id, seed: Date.now() % 100000, i: 0, score: 0, picked: null, done: false });
	const qs = build(d, QZ.seed);
	const wrap = el.createDiv("mp-dzq");
	const best = quizBest(hub, d.id);
	const head = wrap.createDiv("mp-dzq-head");
	head.createDiv({ cls: "mp-strong", text: `🧠 Kuis ${d.name}` });
	head.createDiv({ cls: "mp-small mp-muted", text: `${qs.length} soal dari materi penyakit ini${best ? ` · skor terbaik ${best.best}% (${best.n}× dikerjakan)` : ""}` });
	const redraw = () => { el.empty(); dzQuiz(hub, el, d); };
	if (QZ.done || QZ.i >= qs.length) {
		const pct = Math.round((QZ.score * 100) / Math.max(1, qs.length));
		const s = st(hub); const prev = s.dzQuiz[d.id];
		if (!QZ.done) { s.dzQuiz[d.id] = { best: Math.max(prev?.best ?? 0, pct), last: pct, n: (prev?.n ?? 0) + 1, at: Date.now() }; QZ.done = true; if (pct >= 80) toggleLearned(hub, d.id, true); hub.plugin.requestSave(); play(pct >= 80 ? "victory" : "click"); }
		const res = wrap.createDiv("mp-dzq-res " + (pct >= 80 ? "is-good" : pct >= 50 ? "is-mid" : "is-low"));
		res.createDiv({ cls: "mp-dzq-pct", text: `${pct}%` });
		res.createDiv({ text: `${QZ.score} dari ${qs.length} benar` });
		res.createDiv({ cls: "mp-small", text: pct >= 80 ? "✅ Bagus! Penyakit ini ditandai sudah dipelajari." : "Pelajari lagi bagian yang salah, lalu coba lagi." });
		const b = wrap.createEl("button", { cls: "mp-k-btn is-primary", text: "Ulangi dengan soal acak baru" }); b.style.setProperty("--c", "#2563eb");
		b.onclick = () => { Object.assign(QZ, { id: d.id, seed: (QZ.seed * 7 + 13) % 100000, i: 0, score: 0, picked: null, done: false }); redraw(); };
		return;
	}
	const q = qs[QZ.i];
	const pr = wrap.createDiv("mp-dzp-bar"); pr.createDiv("mp-dzp-fill").style.width = `${(QZ.i * 100) / qs.length}%`;
	wrap.createDiv({ cls: "mp-dzq-kind", text: `Soal ${QZ.i + 1}/${qs.length} · ${q.kind}` });
	wrap.createDiv({ cls: "mp-dzq-q", text: q.q });
	const ol = wrap.createDiv("mp-dzq-opts");
	q.opts.forEach((o, i) => {
		const b = ol.createEl("button", { cls: "mp-dzq-opt", text: `${"ABCD"[i]}. ${o}` });
		if (QZ.picked !== null) { b.disabled = true; if (i === q.ans) b.addClass("is-right"); else if (i === QZ.picked) b.addClass("is-wrong"); }
		b.onclick = () => { if (QZ.picked !== null) return; QZ.picked = i; if (i === q.ans) { QZ.score++; play("correct"); } else play("wrong"); redraw(); };
	});
	if (QZ.picked !== null) {
		wrap.createDiv({ cls: "mp-dzq-why " + (QZ.picked === q.ans ? "is-good" : "is-low"), text: (QZ.picked === q.ans ? "✅ Benar. " : "❌ Kurang tepat. ") + q.why });
		const nb = wrap.createEl("button", { cls: "mp-k-btn is-primary", text: QZ.i + 1 >= qs.length ? "Lihat hasil" : "Soal berikutnya →" }); nb.style.setProperty("--c", "#2563eb");
		nb.onclick = () => { QZ.i++; QZ.picked = null; redraw(); };
	}
}
