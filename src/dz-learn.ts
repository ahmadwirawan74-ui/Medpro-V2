/**
 * MedPro 2.2 — Progres belajar & kuis per penyakit.
 * - Tandai penyakit "sudah dipelajari" (tersimpan permanen di data plugin) + progres penguasaan per sistem organ.
 * - 5.1: kuis interaktif khusus tiap penyakit yang berfokus pada PENYAKITNYA (kasus → diagnosis, klinis, anamnesis,
 *   patofisiologi, etiologi, penunjang, pembeda banding, terapi, komplikasi, tanda bahaya, edukasi) — tanpa soal kode ICD/SKDI.
 */
import { catatJawab } from "./f9/dasar";
import type { HubView } from "./hub-view";
import { DISEASES, Disease } from "./med-dis";
import { KIND_CH, KIND_IC, QKind, buildDzQuiz } from "./dz-quiz51";
import { SKDI_SYS } from "./med-skdi";
import { med } from "./medis";
import { sysColor } from "./med-ui";
import { play } from "./sound";
import { dsIconBtn } from "./ui/ds";
import { saatLepas } from "./ui/lepas";
import { siar } from "./padu/peristiwa";

/** Soal yang ditandai pengguna: disalin utuh karena soal dibuat acak setiap percobaan. */
interface SoalSimpan { d: string; q: string; s?: string; a: string; w: string; k: QKind }
interface LearnState { dzLearned?: string[]; dzQuiz?: Record<string, { best: number; last: number; n: number; at: number }>; /** jenis soal → [benar, dikerjakan] */ dzTopik?: Partial<Record<QKind, [number, number]>>; dzSoal?: SoalSimpan[] }
const st = (hub: HubView) => { const m = med(hub.plugin) as unknown as LearnState; m.dzLearned ??= []; m.dzQuiz ??= {}; m.dzTopik ??= {}; m.dzSoal ??= []; return m as Required<LearnState>; };
export const isLearned = (hub: HubView, id: string) => st(hub).dzLearned.includes(id);
/** 5.2: jumlah penyakit yang ditandai sudah dipelajari (dashboard). */
export const learnedCount = (hub: HubView) => st(hub).dzLearned.filter((id) => DISEASES.some((d) => d.id === id)).length;
export function toggleLearned(hub: HubView, id: string, on?: boolean) {
	const s = st(hub); const has = s.dzLearned.includes(id); const want = on ?? !has;
	if (want && !has) s.dzLearned.push(id); if (!want && has) s.dzLearned = s.dzLearned.filter((x) => x !== id);
	hub.plugin.requestSave(); if (want && !has) siar("learning:updated", { modul: `dz:${id}` });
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
interface Jawab { q: string; s?: string; pilih: string; benar: string; ok: boolean; w: string; k: QKind; /** 0 menebak, 1 ragu, 2 yakin; kosong = tidak diisi */ y?: 0 | 1 | 2 }
const QZ: { id: string; seed: number; i: number; score: number; picked: number | null; done: boolean; wrong: QKind[]; jwb: Jawab[] } = { id: "", seed: 1, i: 0, score: 0, picked: null, done: false, wrong: [], jwb: [] };
const YAKIN = ["Menebak", "Ragu", "Yakin"] as const;
let lepasTombol: (() => void) | null = null;
/** Baris "topik: benar/dikerjakan" dengan bilah; diurutkan dari yang paling lemah. */
function barisTopik(h: HTMLElement, T: [QKind, number, number][]) {
	for (const [k, a, n] of T.sort((x, y) => x[1] / x[2] - y[1] / y[2])) { const r = h.createDiv("mp-dzq-tp"), pc = Math.round((a * 100) / n); r.createSpan({ cls: "k", text: `${KIND_IC[k]} ${k}` }); r.createDiv({ cls: "b" + (pc >= 80 ? " is-good" : pc < 50 ? " is-low" : "") }).createEl("i").style.width = `${Math.max(3, pc)}%`; r.createSpan({ cls: "n", text: `${a}/${n}` }); }
}
/** Soal yang ditandai untuk penyakit ini: jawabannya disembunyikan sampai diketuk. */
function soalSimpan(hub: HubView, h: HTMLElement, id: string, redraw: () => void) {
	const s = st(hub), L = s.dzSoal.filter((x) => x.d === id); if (!L.length) return;
	const d = h.createEl("details", { cls: "mp-dzq-weak mp-dzq-tj" }); d.createEl("summary", { text: `🔖 Soal ditandai (${L.length})` });
	for (const x of L) { const c = d.createDiv("it"); c.createDiv({ cls: "q", text: x.q }); if (x.s) c.createDiv({ cls: "s", text: x.s }); const a = c.createDiv("mp-dzq-row"), b = a.createEl("button", { cls: "mp-ml-mini", text: "Lihat jawaban", attr: { type: "button" } }); b.onclick = () => { b.remove(); const j = createDiv("a"); j.createDiv({ cls: "ok", text: x.a }); j.createDiv({ cls: "w", text: x.w }); a.before(j); }; dsIconBtn(a, "bookmark-minus", "Hapus dari soal ditandai", () => { s.dzSoal = s.dzSoal.filter((y) => y !== x); hub.plugin.requestSave(); redraw(); }, { size: "sm" }); }
}
export function dzQuiz(hub: HubView, el: HTMLElement, d: Disease, openCh?: (ch: string) => void) {
	if (QZ.id !== d.id) Object.assign(QZ, { id: d.id, seed: Date.now() % 100000, i: 0, score: 0, picked: null, done: false, wrong: [], jwb: [] });
	const qs = buildDzQuiz(d, QZ.seed, 10);
	const wrap = el.createDiv("mp-dzq mp-dzq51");
	const best = quizBest(hub, d.id);
	const head = wrap.createDiv("mp-dzq-head");
	head.createDiv({ cls: "mp-strong", text: `🧠 Kuis ${d.name}` });
	head.createDiv({ cls: "mp-small mp-muted", text: `${qs.length} soal tentang penyakit ini — kasus, klinis, patofisiologi, penunjang, pembeda, terapi, komplikasi${best ? ` · skor terbaik ${best.best}% (${best.n}× dikerjakan)` : ""}` });
	const redraw = () => { el.empty(); dzQuiz(hub, el, d, openCh); }; lepasTombol?.(); lepasTombol = null;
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
		const sal = QZ.jwb.filter((x) => !x.ok);
		if (sal.length) {
			const t = wrap.createEl("details", { cls: "mp-dzq-weak mp-dzq-tj" }); t.createEl("summary", { text: `📝 Tinjau ${sal.length} jawaban yang salah` });
			const pd = sal.filter((x) => x.y === 2).length; if (pd) t.createDiv({ cls: "mp-small", text: `${pd} di antaranya Anda jawab dengan yakin. Dahulukan mempelajari bagian itu.` });
			for (const x of sal) { const c = t.createDiv("it"); c.createDiv({ cls: "q", text: x.q }); if (x.s) c.createDiv({ cls: "s", text: x.s }); const a = c.createDiv("a"); a.createDiv({ cls: "no", text: `Jawaban Anda: ${x.pilih}${x.y === undefined ? "" : ` (${YAKIN[x.y].toLowerCase()})`}` }); a.createDiv({ cls: "ok", text: `Jawaban benar: ${x.benar}` }); a.createDiv({ cls: "w", text: x.w }); }
		}
		if (QZ.jwb.length) {
			const K = new Map<QKind, [number, number]>(); for (const x of QZ.jwb) { const v = K.get(x.k) ?? [0, 0]; v[0] += Number(x.ok); v[1]++; K.set(x.k, v); }
			const t = wrap.createEl("details", { cls: "mp-dzq-weak mp-dzq-tj" }); t.createEl("summary", { text: "📊 Performa per topik" }); t.createDiv({ cls: "mp-small mp-strong", text: "Percobaan ini" }); barisTopik(t, [...K].map(([k, v]) => [k, v[0], v[1]]));
			const A = (Object.entries(s.dzTopik) as [QKind, [number, number]][]).filter(([, v]) => v[1] > 0), tot = A.reduce((a, [, v]) => a + v[1], 0); if (tot > QZ.jwb.length) { t.createDiv({ cls: "mp-small mp-strong", text: `Semua kuis penyakit (${tot} soal)` }); barisTopik(t, A.map(([k, v]) => [k, v[0], v[1]])); }
		}
		soalSimpan(hub, wrap, d.id, redraw);
		const b = wrap.createEl("button", { cls: "mp-k-btn is-primary", text: "Ulangi dengan soal acak baru" }); b.style.setProperty("--c", "#2563eb");
		b.onclick = () => { Object.assign(QZ, { id: d.id, seed: (QZ.seed * 7 + 13) % 100000, i: 0, score: 0, picked: null, done: false, wrong: [], jwb: [] }); redraw(); };
		return;
	}
	const q = qs[QZ.i];
	const pr = wrap.createDiv("mp-dzp-bar"); pr.createDiv("mp-dzp-fill").style.width = `${(QZ.i * 100) / qs.length}%`;
	const kd = wrap.createDiv("mp-dzq-kind"); kd.createSpan({ text: `Soal ${QZ.i + 1}/${qs.length}` }); kd.createSpan({ cls: "mp-dzq-kchip", text: `${KIND_IC[q.kind]} ${q.kind}` });
	const simpan = () => st(hub).dzSoal.find((x) => x.d === d.id && x.q === q.q && x.s === q.sub), tb = dsIconBtn(kd, "bookmark", "Tandai soal ini", () => { const s = st(hub), x = simpan(); if (x) s.dzSoal = s.dzSoal.filter((y) => y !== x); else s.dzSoal.push({ d: d.id, q: q.q, ...(q.sub ? { s: q.sub } : {}), a: q.opts[q.ans], w: q.why, k: q.kind }); hub.plugin.requestSave(); lukisT(); }, { size: "sm", cls: "mp-dzq-bm" });
	const lukisT = () => { const on = !!simpan(); tb.toggleClass("is-on", on); tb.setAttr("aria-pressed", String(on)); const t = on ? "Hapus tanda dari soal ini" : "Tandai soal ini"; tb.setAttr("aria-label", t); tb.title = t; }; lukisT();
	wrap.createDiv({ cls: "mp-dzq-q", text: q.q });
	if (q.sub) wrap.createDiv({ cls: "mp-dzq-sub", text: q.sub });
	const ol = wrap.createDiv("mp-dzq-opts");
	q.opts.forEach((o, i) => {
		const b = ol.createEl("button", { cls: "mp-dzq-opt" });
		b.createSpan({ cls: "mp-dzq-l", text: "ABCD"[i] }); b.createSpan({ text: o });
		if (QZ.picked !== null) { b.disabled = true; if (i === q.ans) b.addClass("is-right"); else if (i === QZ.picked) b.addClass("is-wrong"); }
		b.onclick = () => { if (QZ.picked !== null) return; QZ.picked = i; const ok = i === q.ans, T = st(hub).dzTopik, v = (T[q.kind] ??= [0, 0]); v[0] += Number(ok); v[1]++; catatJawab(hub, { modul: "Kuis penyakit", topik: d.name, sys: d.sys, dz: d.id, benar: ok, soal: q.q + (q.sub ? ` ${q.sub}` : ""), jawab: q.opts[i], kunci: q.opts[q.ans], bahas: q.why, xp: 0 }); QZ.jwb.push({ q: q.q, s: q.sub, pilih: q.opts[i], benar: q.opts[q.ans], ok, w: q.why, k: q.kind }); hub.plugin.requestSave(); if (ok) { QZ.score++; play("correct"); } else { QZ.wrong.push(q.kind); play("wrong"); } redraw(); };
	});
	if (QZ.picked !== null) {
		wrap.createDiv({ cls: "mp-dzq-why " + (QZ.picked === q.ans ? "is-good" : "is-low"), text: (QZ.picked === q.ans ? "✅ Benar. " : "❌ Kurang tepat. ") + q.why });
		const jw = QZ.jwb[QZ.jwb.length - 1];
		if (jw) { const y = wrap.createDiv({ cls: "mp-dzq-yk", attr: { role: "group", "aria-label": "Seberapa yakin Anda saat menjawab (opsional)" } }); y.createSpan({ text: "Tadi Anda:" }); YAKIN.forEach((t, i) => { const c = y.createEl("button", { text: t, attr: { type: "button", "aria-pressed": String(jw.y === i) } }); c.toggleClass("is-on", jw.y === i); c.onclick = () => { jw.y = jw.y === i ? undefined : (i as 0 | 1 | 2); y.querySelectorAll("button").forEach((b, j) => { b.toggleClass("is-on", jw.y === j); b.setAttr("aria-pressed", String(jw.y === j)); }); }; }); }
		const row = wrap.createDiv("mp-dzq-row");
		if (openCh) { const lb = row.createEl("button", { cls: "mp-k-btn", text: "📘 Pelajari bab ini" }); lb.onclick = () => openCh(KIND_CH[q.kind]); }
		const nb = row.createEl("button", { cls: "mp-k-btn is-primary", text: QZ.i + 1 >= qs.length ? "Lihat hasil" : "Soal berikutnya →" }); nb.style.setProperty("--c", "#2563eb");
		nb.onclick = () => { QZ.i++; QZ.picked = null; redraw(); };
	}
	if (QZ.i === 0 && QZ.picked === null) soalSimpan(hub, wrap, d.id, redraw);
	// papan ketik: 1–4 memilih jawaban, Enter ke soal berikutnya (tidak aktif saat mengetik atau ada panel terbuka)
	const key = (e: KeyboardEvent) => {
		if (!wrap.offsetParent || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.("input, textarea, select, [contenteditable]") || hub.contentEl.querySelector(".mp-ds-drawer, .mp-ds-dialog, .mp-ds-pop, .mp-pmf")) return;
		if (QZ.picked === null && /^[1-4]$/.test(e.key)) { const b = ol.children[Number(e.key) - 1] as HTMLElement | undefined; if (b) { e.preventDefault(); b.click(); } }
		else if (QZ.picked !== null && e.key === "Enter" && !(e.target as HTMLElement).closest?.("button, a, summary")) { e.preventDefault(); wrap.querySelector<HTMLElement>(".mp-dzq-row .is-primary")?.click(); }
	};
	document.addEventListener("keydown", key); lepasTombol = () => document.removeEventListener("keydown", key); saatLepas(wrap, lepasTombol);
}
