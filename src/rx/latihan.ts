/**
 * 7.5 · Mode latihan resep — MODE LATIHAN, DATA FIKTIF.
 * Soal dibuat dari database obat MedPro dan kunci jawabannya dihitung oleh mesin resep yang sama (lineOut):
 * tulis signa, baca signa, dan hitung jumlah obat. Pasien latihan fiktif (dewasa 35 tahun, 60 kg), tidak pernah
 * memakai atau menyimpan pasien nyata, dan tidak pernah masuk ke draf resep klinis.
 */
import type { HubView } from "../hub-view";
import { store } from "../kit";
import { arenaAddXp } from "../arena";
import type { Drug } from "../med-data";
import { allDrugs } from "../medis";
import { ctxOf, layLine, lineOut, newDraft, newLine, type LO, type Meal, type PLine } from "../rx-pro";
import { dsDrawer } from "../ui/ds";
import { btn } from "../ui/kit8";

type Kind = "tulis" | "baca" | "jumlah";
interface Q { kind: Kind; drug: string; ask: string; sub: string; opts: string[]; ans: number; why: string }
interface TS { hist: { t: number; ok: number; n: number }[]; wrong: { ask: string; ans: string; t: number }[] }
const ts = (hub: HubView) => store<TS>(hub, "rxTrain", () => ({ hist: [], wrong: [] }));
const KIND: Record<Kind, string> = { tulis: "Tulis signa", baca: "Baca signa", jumlah: "Hitung jumlah obat" };
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Pasien latihan fiktif, tidak berhubungan dengan data pasien mana pun. */
function trainCtx(hub: HubView) { const d = newDraft(); d.pid = ""; Object.assign(d.pt, { name: "Pasien latihan", age: "35 tahun", w: "60", sex: "L", allergy: "tidak ada" }); return ctxOf(hub, d); }
const ORAL = /tab|kap|kaps|cap|sirup|syr|susp/i;
function variant(hub: HubView, l: PLine, c: ReturnType<typeof trainCtx>, f: (x: PLine) => void): LO | null { const x = JSON.parse(JSON.stringify(l)) as PLine; f(x); try { return lineOut(hub, x, c); } catch { return null; } }

/** Satu soal; null bila obat tidak cocok (dicoba lagi dengan obat lain). */
function makeQ(hub: HubView, d: Drug, kind: Kind): Q | null {
	const c = trainCtx(hub), pi = d.preps.findIndex((p) => ORAL.test(p.label)); if (pi < 0) return null;
	let l: PLine; try { l = newLine(d, c, pi, 5); } catch { return null; } if (!(l.freq >= 1 && l.freq <= 4)) return null;
	const o = lineOut(hub, l, c), lay = layLine(o); if (!o.s || !lay || !o.qty) return null;
	const alt: LO[] = [];
	for (const f of [l.freq + 1, l.freq - 1].filter((n) => n >= 1 && n <= 4)) { const v = variant(hub, l, c, (x) => { x.freq = f; }); if (v) alt.push(v); }
	for (const m of (["sebelum", "sesudah", "bersama"] as Meal[]).filter((m) => m !== l.meal)) { const v = variant(hub, l, c, (x) => { x.meal = m; }); if (v) alt.push(v); }
	const v2 = variant(hub, l, c, (x) => { x.dose = x.dose * 2; }); if (v2) alt.push(v2);
	const uniq = (key: (y: LO) => string) => { const seen = new Set([key(o)]), out: string[] = []; for (const y of shuffle(alt)) { const k = key(y); if (k && !seen.has(k)) { seen.add(k); out.push(k); } if (out.length >= 3) break; } return out; };
	const name = `${d.name} ${o.strength || ""}`.trim();
	if (kind === "tulis") { const wr = uniq((y) => y.s); if (wr.length < 2) return null; const opts = shuffle([o.s, ...wr]); return { kind, drug: d.id, ask: `Tulis signa untuk ${name}`, sub: `Instruksi dokter: ${lay}`, opts, ans: opts.indexOf(o.s), why: `Signa dibuat dari frekuensi, jumlah per pakai, dan waktu minum: ${o.s} = ${lay}.` }; }
	if (kind === "baca") { const wr = uniq((y) => layLine(y)); if (wr.length < 2) return null; const opts = shuffle([lay, ...wr]); return { kind, drug: d.id, ask: `Apa arti signa ini?`, sub: `${o.r}\n${o.s}`, opts, ans: opts.indexOf(lay), why: `${o.s} berarti ${lay}.` }; }
	const per = o.units ?? null, n = o.qty; if (!per || per <= 0) return null;
	const wrongN = [...new Set([Math.round(n * 2 / 3), n + l.freq, Math.max(1, n - l.freq), Math.round(n * 1.5)].filter((x) => x > 0 && x !== n))].slice(0, 3); if (wrongN.length < 2) return null;
	const opts = shuffle([n, ...wrongN].map(String)); return { kind, drug: d.id, ask: `Berapa jumlah ${name} yang ditulis (No.)?`, sub: lay, opts, ans: opts.indexOf(String(n)), why: `${per} per pakai × ${l.freq} kali sehari × ${l.days} hari = ${n}${o.r ? ` → ${o.r}` : ""}.` };
}
function quiz(hub: HubView, kinds: Kind[], N = 8): Q[] {
	const D = allDrugs(hub.plugin).filter((d) => d.preps.some((p) => ORAL.test(p.label)) && d.regs.length), out: Q[] = [];
	for (let i = 0; out.length < N && i < N * 12; i++) { const q = makeQ(hub, pick(D), kinds[out.length % kinds.length]); if (q && !out.some((x) => x.drug === q.drug)) out.push(q); }
	return out;
}

export function openRxTraining(hub: HubView) {
	dsDrawer(hub.contentEl, "Latihan resep", (body) => {
		body.addClass("mp-rxtr");
		const mark = body.createDiv({ cls: "mp-rxtr-flag", attr: { role: "note" } }); mark.createEl("b", { text: "MODE LATIHAN — DATA FIKTIF" }); mark.createSpan({ text: " · pasien rekaan, tidak tersimpan ke resep, CPPT, atau pasien mana pun. Kunci jawaban dihitung oleh mesin resep MedPro dari database obat." });
		const host = body.createDiv("mp-rxtr-b"); let kinds: Kind[] = ["tulis", "baca", "jumlah"];
		const menu = () => {
			host.empty(); const S = ts(hub), last = S.hist.slice(-5).reverse();
			host.createEl("h3", { text: "Pilih jenis latihan" });
			const g = host.createDiv("mp-rxtr-kinds");
			for (const [ks, t, s2] of [[["tulis", "baca", "jumlah"], "Campuran", "8 soal: tulis, baca, dan jumlah"], [["tulis"], KIND.tulis, "instruksi → signa"], [["baca"], KIND.baca, "signa → bahasa pasien"], [["jumlah"], KIND.jumlah, "dosis × frekuensi × hari"]] as [Kind[], string, string][]) { const b = g.createEl("button", { cls: "mp-rxtr-k", attr: { type: "button" } }); b.createDiv({ cls: "t", text: t }); b.createDiv({ cls: "s", text: s2 }); b.onclick = () => { kinds = ks; run(); }; }
			if (last.length) { const h = host.createDiv("mp-rxtr-hist"); h.createDiv({ cls: "l", text: "Riwayat latihan" }); for (const x of last) h.createDiv({ text: `${new Date(x.t).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · ${x.ok}/${x.n} benar` }); }
			if (S.wrong.length) { const h = host.createDiv("mp-rxtr-hist"); h.createDiv({ cls: "l", text: "Kesalahan terakhir untuk diulas" }); for (const w of S.wrong.slice(0, 5)) { const r = h.createDiv("w"); r.createDiv({ cls: "q", text: w.ask }); r.createDiv({ cls: "a", text: `Jawaban: ${w.ans}` }); } btn(h, "Kosongkan daftar kesalahan", "trash", () => { S.wrong = []; hub.plugin.requestSave(); menu(); }, "", { sm: true }); }
		};
		const run = () => {
			const Qs = quiz(hub, kinds); let i = 0, ok = 0; if (!Qs.length) { host.empty(); host.createDiv({ cls: "mp-small mp-muted", text: "Belum bisa membuat soal dari database obat saat ini." }); return; }
			const show = () => {
				host.empty(); if (i >= Qs.length) { const S = ts(hub); S.hist.push({ t: Date.now(), ok, n: Qs.length }); S.hist.splice(0, Math.max(0, S.hist.length - 30)); hub.plugin.requestSave(); try { arenaAddXp(hub, ok * 2); } catch { /* */ }
					const e = host.createDiv("mp-rxtr-end"); e.createDiv({ cls: "v", text: `${ok}/${Qs.length}` }); e.createDiv({ text: `benar · +${ok * 2} XP` }); const a = e.createDiv("a"); btn(a, "Latihan lagi", "rotate-ccw", run, "", { cls: "is-primary" }); btn(a, "Pilih jenis lain", "list", menu, ""); return; }
				const q = Qs[i]; const top = host.createDiv("mp-rxtr-top"); top.createSpan({ cls: "k", text: KIND[q.kind] }); top.createSpan({ text: `Soal ${i + 1} dari ${Qs.length}` }); top.createSpan({ cls: "s", text: `Skor ${ok}` });
				host.createDiv({ cls: "mp-rxtr-pt", text: "Pasien latihan: dewasa, 35 tahun, 60 kg, tanpa alergi (fiktif)" });
				host.createEl("h3", { text: q.ask }); const sub = host.createDiv("mp-rxtr-sub"); for (const ln of q.sub.split("\n")) sub.createDiv({ text: ln });
				const L = host.createDiv("mp-rxtr-opts"); let done = false;
				q.opts.forEach((t, k) => { const b = L.createEl("button", { cls: "mp-rxtr-o", text: t, attr: { type: "button" } }); b.onclick = () => { if (done) return; done = true; const right = k === q.ans; if (right) ok++; else { const S = ts(hub); S.wrong.unshift({ ask: `${q.ask} — ${q.sub.replace(/\n/g, " · ")}`, ans: q.opts[q.ans], t: Date.now() }); S.wrong.splice(20); hub.plugin.requestSave(); }
					L.querySelectorAll("button").forEach((x, j) => { x.toggleClass("is-ok", j === q.ans); x.toggleClass("is-bad", j === k && !right); (x as HTMLButtonElement).disabled = true; });
					const w = host.createDiv("mp-rxtr-why " + (right ? "is-ok" : "is-bad")); w.createEl("b", { text: right ? "Benar. " : "Belum tepat. " }); w.createSpan({ text: q.why }); btn(host, i + 1 < Qs.length ? "Soal berikutnya" : "Lihat hasil", "arrow-right", () => { i++; show(); }, "", { cls: "is-primary" }); }; });
			};
			show();
		};
		menu();
	});
}
