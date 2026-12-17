/**
 * MedPro 5.13 — alat belajar dari catatan RemNote + MedPro:
 * • Sesi fokus 15 menit per penyakit (ringkasan → catatanmu → kartu FSRS → kuis → skor penguasaan)
 * • Soal kasus (vignette) dari catatan klinis
 * • Bandingkan penyakit (tabel diagnosis banding dari catatan, dilengkapi data MedPro)
 * • Ekspor kartu MedPro ke format RemNote (>> dan >>>)
 */
import { Notice, normalizePath } from "obsidian";
import type { HubView } from "../hub-view";
import { arenaAddXp } from "../arena";
import { noteLearned } from "../dz-extra";
import { buildDzQuiz, mysteryOpts, rng, type DzQ } from "../dz-quiz51";
import { findDisease } from "../dz51/index";
import { DISEASES, diseaseById, type Disease } from "../med-dis";
import { openDisease } from "../medis3";
import { play } from "../sound";
import { dsBtn } from "../ui/ds";
import { BAGIAN, dzOf } from "../bagian-data";
import { nodeTitle, segText } from "./convert";
import { buildMcq, rangesOf, subEnd } from "./quiz";
import { rnLoad } from "./store";
import type { RnPack } from "./types";
import { chapterNotes } from "./links";
import { fold } from "./match";
import { outline } from "./render";
import { overlay, setBar } from "./ov";
import { ensureDir, fcDir, fcInit } from "../fc/store";
import { mastery } from "../fc/stats";
import { resolveSel } from "../fc/sources";
import { buildQueue } from "../fc/queue";
import { openReview } from "../fc/review";
import type { FcItem } from "../fc/types";

const C = "#7c3aed";
const shuf = <T>(a: T[], r: () => number = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Baris teks pendek di bawah node bab (untuk sel tabel & vignette). */
function chLines(pk: RnPack, ns: number[] | undefined, max = 4): string[] {
	const out: string[] = []; if (!ns) return out;
	const e = subEnd(pk);
	for (const n of ns) for (let i = n + 1; i < e[n] && out.length < max; i++) { const k = segText(pk, pk.nodes[i].k); const v = segText(pk, pk.nodes[i].v); const t = (v ? `${k}: ${v}` : k).replace(/\s+/g, " ").trim(); if (t.length >= 4 && t.length <= 140) out.push(t); }
	return out;
}
const maskName = (t: string, d: Disease) => { let s = t; for (const n of [d.name, d.en ?? ""].filter((x) => x.length >= 4)) s = s.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "penyakit ini"); return s; };

// ================================================================ SESI FOKUS 15 MENIT
export function openDzSession(hub: HubView, dzId: string) {
	const d = diseaseById(dzId); if (!d) return;
	const ov = overlay(hub, `Sesi fokus · ${d.name}`, "15 menit: ringkasan → catatanmu → kartu → kuis → skor", "⏱️", { sticky: true, onClose: () => window.clearInterval(tick) });
	const end = Date.now() + 15 * 60e3;
	const tick = window.setInterval(() => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); ov.score.setText(`⏱️ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`); if (!ov.ov.isConnected) window.clearInterval(tick); }, 1000);
	const steps = ["Ringkasan", "Catatanmu", "Kartu", "Kuis", "Skor"];
	let step = 0; let quizPct = -1; let cardsDone = 0;
	const stepper = (host: HTMLElement) => { const s = host.createDiv("mp-ses-steps"); steps.forEach((t, i) => { const x = s.createDiv("mp-ses-step" + (i === step ? " is-on" : i < step ? " is-done" : "")); x.createSpan({ cls: "mp-ses-n", text: i < step ? "✓" : String(i + 1) }); x.createSpan({ text: t }); }); };
	const next = (host: HTMLElement, label = "Lanjut →") => { const r = host.createDiv("mp-ses-next"); dsBtn(r, label, { variant: "primary", on: () => { step++; draw(); } }); };
	const draw = () => {
		const b = ov.body; b.empty(); ov.key(null); setBar(ov, step / (steps.length - 1)); stepper(b);
		const box = b.createDiv("mp-ses-body");
		if (step === 0) {
			box.createDiv({ cls: "mp-ses-h", text: d.name }); box.createDiv({ cls: "mp-small mp-muted", text: `SKDI ${d.lvl}${d.icd ? ` · ${d.icd}` : ""}` });
			box.createDiv({ cls: "mp-ses-def", text: d.def });
			const sec = (t: string, xs: string[] | undefined, n = 4) => { if (!xs?.length) return; box.createDiv({ cls: "mp-ses-st", text: t }); const ul = box.createEl("ul"); for (const x of xs.slice(0, n)) ul.createEl("li", { text: x }); };
			sec("Gambaran klinis", d.klinis); sec("Pemeriksaan fisik", d.pf, 3); sec("Diagnosis", d.dx, 3); sec("Terapi", d.farm, 3); sec("Rujuk bila", d.rujuk, 3);
			next(box);
		} else if (step === 1) {
			box.createDiv({ cls: "mp-small mp-muted", text: "Memuat catatanmu…" });
			void rnLoad(hub).then((pk) => {
				box.empty();
				const tps = pk ? pk.topics.filter((t) => t.dz.includes(dzId)).map((t) => t.n) : [];
				if (!pk || !tps.length) box.createDiv({ cls: "mp-small mp-muted", text: "Belum ada catatan RemNote untuk penyakit ini — lewati ke kartu." });
				else for (const t of tps.slice(0, 3)) { box.createDiv({ cls: "mp-ses-st", text: nodeTitle(pk, t) }); const ob = box.createDiv("mp-rn-outline"); for (const c of pk.nodes[t].c ?? []) outline(ob, pk, c, { hub, pk, open: 0, hide: false }); }
				next(box);
			});
		} else if (step === 2) {
			box.createDiv({ cls: "mp-small mp-muted", text: "Menyiapkan kartu…" });
			void (async () => {
				await fcInit(hub.plugin);
				const items = await resolveSel(hub, [{ k: "dz", id: dzId }]);
				let q = buildQueue(items, { order: "due", scope: "jadwal", newMax: 8, revMax: 20 });
				if (q.length < 6) q = [...q, ...items.filter((x) => !q.includes(x)).slice(0, 8 - q.length)];
				box.empty();
				box.createDiv({ cls: "mp-ses-h", text: `${q.length} kartu` });
				box.createDiv({ cls: "mp-small mp-muted", text: "Kartu jatuh tempo + kartu baru penyakit ini (MedPro & catatanmu). Jadwal FSRS ikut diperbarui." });
				const r = box.createDiv("mp-ses-next");
				dsBtn(r, cardsDone ? `Ulangi kartu (${cardsDone} dinilai)` : "Mulai kartu", { icon: "layers", variant: "primary", on: () => openReview(hub, { title: d.name, icon: "⏱️", items, queue: q, q: { order: "due", scope: "jadwal", newMax: 8, revMax: 20 }, backLabel: "Kembali ke sesi", onDone: (res) => { cardsDone += res.n; step = 3; draw(); } }) });
				dsBtn(r, "Lewati →", { variant: "ghost", on: () => { step++; draw(); } });
			})();
		} else if (step === 3) {
			void (async () => {
				const pk = await rnLoad(hub);
				const qs: { q: string; sub?: string; opts: string[]; ans: number; why?: string }[] = buildDzQuiz(d, Date.now() % 9973, 5).map((x: DzQ) => ({ q: x.q, sub: x.sub, opts: x.opts, ans: x.ans, why: x.why }));
				if (pk) { const tps = pk.topics.filter((t) => t.dz.includes(dzId)).map((t) => t.n); if (tps.length) for (const m of buildMcq(pk, rangesOf(pk, tps), 3)) qs.push({ q: m.q, sub: m.sub, opts: m.opts, ans: m.ans, why: "Dari catatanmu" }); }
				mcqRun(box, qs, (pct) => { quizPct = pct; step = 4; draw(); });
			})();
		} else {
			void (async () => {
				const items = await resolveSel(hub, [{ k: "dz", id: dzId }]);
				const m = mastery(items.map((x: FcItem) => x.id));
				const score = Math.round(quizPct >= 0 ? m.pct * 0.6 + quizPct * 0.4 : m.pct);
				const r = box.createDiv("mp-fc-end");
				const ring = r.createDiv("mp-fc-ring"); ring.style.setProperty("--p", String(score)); ring.createDiv({ cls: "mp-fc-ring-v", text: `${score}` }); ring.createDiv({ cls: "mp-fc-ring-l", text: "penguasaan" });
				r.createDiv({ cls: "mp-fc-end-t", text: score >= 80 ? "Sudah dikuasai — FSRS akan menjaganya 🌳" : score >= 50 ? "Hampir! Ulangi kartunya beberapa hari lagi 🌱" : "Awal yang baik — kartunya akan muncul lagi sesuai jadwal" });
				r.createDiv({ cls: "mp-fc-end-s", text: `Kartu: ${m.seen}/${m.n} pernah diulang (kekuatan ingatan ${m.pct}%) · Kuis: ${quizPct >= 0 ? quizPct + "%" : "—"}` });
				noteLearned(hub, dzId); const gain = 15 + Math.round(score / 5); arenaAddXp(hub, gain); r.createDiv({ cls: "mp-fc-xp", text: `+${gain} XP` });
				const a = r.createDiv("mp-fc-end-act");
				const o1 = a.createEl("button", { cls: "mp-fc-btn", text: "Buka materi lengkap" }); o1.onclick = () => { ov.close(); openDisease(hub, dzId, "buku"); };
				const o2 = a.createEl("button", { cls: "mp-fc-btn is-primary", text: "Selesai" }); o2.onclick = () => ov.close();
				play("victory");
			})();
		}
	};
	draw();
}
/** Pilihan ganda sederhana di dalam kotak (dipakai sesi & soal kasus). */
function mcqRun(box: HTMLElement, qs: { q: string; sub?: string; opts: string[]; ans: number; why?: string; go?: () => void }[], done: (pct: number, wrong: number[]) => void) {
	let i = 0, score = 0; const wrong: number[] = [];
	const show = () => {
		box.empty(); if (i >= qs.length) { done(Math.round((score / Math.max(1, qs.length)) * 100), wrong); return; }
		const q = qs[i]; const w = box.createDiv("mp-rn-quiz mp-dzq mp-dzq51");
		w.createDiv({ cls: "mp-dzq-kind", text: `Soal ${i + 1}/${qs.length}` });
		w.createDiv({ cls: "mp-dzq-q", text: q.q }); if (q.sub) w.createDiv({ cls: "mp-dzq-sub", text: q.sub });
		const ol = w.createDiv("mp-dzq-opts"); let picked = -1;
		const bs = q.opts.map((t, k) => { const b = ol.createEl("button", { cls: "mp-dzq-opt" }); b.createSpan({ cls: "mp-dzq-l", text: "ABCDE"[k] }); b.createSpan({ text: t }); b.onclick = () => pick(k); return b; });
		const pick = (k: number) => {
			if (picked >= 0) return; picked = k; bs.forEach((b, j) => { b.disabled = true; if (j === q.ans) b.addClass("is-right"); else if (j === k) b.addClass("is-wrong"); });
			if (k === q.ans) { score++; play("correct"); } else { wrong.push(i); play("wrong"); }
			if (q.why) w.createDiv({ cls: "mp-dzq-why", text: q.why });
			const row = w.createDiv("mp-dzq-row");
			if (q.go) { const lb = row.createEl("button", { cls: "mp-k-btn", text: "📒 Lihat catatan" }); lb.onclick = q.go; }
			const nb = row.createEl("button", { cls: "mp-k-btn is-primary", text: i + 1 >= qs.length ? "Selesai" : "Berikutnya →" }); nb.style.setProperty("--c", C); nb.onclick = () => { i++; show(); };
		};
	};
	show();
}

// ================================================================ SOAL KASUS (VIGNETTE)
interface Vig { d: Disease; q: string; opts: string[]; ans: number; why: string; n: number }
function buildVignettes(pk: RnPack, dzFilter: string[] | undefined, n: number): Vig[] {
	const r = rng(Date.now() % 100003);
	const ids = dzFilter?.length ? dzFilter : shuf([...new Set(pk.topics.flatMap((t) => t.dz))], r);
	const out: Vig[] = [];
	for (const id of ids) {
		if (out.length >= n) break;
		const d = diseaseById(id); if (!d) continue;
		const ch = chapterNotes(pk, id);
		let facts = [...chLines(pk, ch.get("klinis"), 6), ...chLines(pk, ch.get("pf"), 3), ...chLines(pk, ch.get("dx"), 2)].map((x) => maskName(x, d)).filter((x) => !fold(x).includes(fold(d.name)));
		let src = "catatanmu";
		if (facts.length < 2) { facts = [...d.klinis.slice(0, 5), ...d.pf.slice(0, 3)].map((x) => maskName(x, d)).filter((x) => x.length <= 130); src = "materi MedPro"; }
		if (facts.length < 2) continue;
		const pick = shuf(facts, r).slice(0, Math.min(4, facts.length));
		const pool = DISEASES.filter((x) => x.sys === d.sys);
		const opts = shuf([d.name, ...mysteryOpts(d, pool.length >= 8 ? pool : DISEASES, r)], r).slice(0, 4);
		if (!opts.includes(d.name)) opts[0] = d.name;
		const tn = pk.topics.find((t) => t.dz.includes(id))?.n ?? -1;
		out.push({ d, q: `Seorang pasien datang dengan temuan berikut:\n• ${pick.join("\n• ")}\n\nDiagnosis yang paling mungkin adalah…`, opts, ans: opts.indexOf(d.name), why: `Kunci: ${d.name} (SKDI ${d.lvl}). Temuan diambil dari ${src}.`, n: tn });
	}
	return out;
}
export async function openVignettes(hub: HubView, o: { dz?: string[]; title: string; n?: number }) {
	const pk = await rnLoad(hub);
	let vs: Vig[] = pk ? buildVignettes(pk, o.dz, o.n ?? 8) : [];
	if (!vs.length && o.dz?.length) { const d = diseaseById(o.dz[0]); if (d) { const r = rng(7); const opts = shuf([d.name, ...mysteryOpts(d, DISEASES, r)], r); vs = [{ d, q: `Seorang pasien datang dengan:\n• ${d.klinis.slice(0, 4).map((x) => maskName(x, d)).join("\n• ")}\n\nDiagnosis yang paling mungkin adalah…`, opts, ans: opts.indexOf(d.name), why: `Kunci: ${d.name}.`, n: -1 }]; } }
	if (!vs.length) { new Notice("Belum cukup catatan klinis untuk membuat soal kasus."); return; }
	const ov = overlay(hub, o.title, "Vignette klinis dari catatanmu — tebak diagnosisnya", "🩺");
	const box = ov.body.createDiv();
	mcqRun(box, vs.map((v) => ({ q: v.q, opts: v.opts, ans: v.ans, why: v.why, go: v.n >= 0 ? () => { ov.close(); void import("./ui").then(({ goNode }) => goNode(hub, v.n)); } : () => { ov.close(); openDisease(hub, v.d.id, "buku"); } })), (pct, wrong) => {
		setBar(ov, 1); box.empty();
		const r = box.createDiv("mp-ar-res"); r.createDiv({ cls: "mp-ar-big", text: `${pct}%` }); r.createDiv({ cls: "mp-ar-small", text: `${vs.length - wrong.length} dari ${vs.length} benar` });
		const gain = (vs.length - wrong.length) * 6 + 5; arenaAddXp(hub, gain); r.createDiv({ cls: "mp-ar-xpg", text: `+${gain} XP` });
		if (wrong.length) { const rv = r.createDiv("mp-ar-review"); rv.createDiv({ cls: "mp-ar-rvh", text: "Pelajari lagi" }); for (const k of wrong) { const b = rv.createEl("button", { cls: "mp-ds-link", text: `🩺 ${vs[k].d.name} →` }); b.onclick = () => { ov.close(); openDisease(hub, vs[k].d.id, "rn"); }; } }
		const a = r.createDiv("mp-ar-act"); const again = a.createEl("button", { cls: "mp-ar-btn is-primary", text: "↻ Kasus baru" }); again.onclick = () => { ov.close(); void openVignettes(hub, o); };
		const cl = a.createEl("button", { cls: "mp-ar-btn", text: "Selesai" }); cl.onclick = () => ov.close();
		play(pct >= 80 ? "victory" : "click");
	});
}

// ================================================================ BANDINGKAN PENYAKIT
const ROWS: [string, string, (d: Disease) => string[] | undefined][] = [
	["epi", "Etiologi & faktor risiko", (d) => d.etio],
	["klinis", "Gejala & tanda", (d) => d.klinis],
	["pf", "Pemeriksaan fisik", (d) => d.pf],
	["dx", "Penunjang", (d) => d.dx],
	["tx", "Tatalaksana", (d) => d.farm],
	["komp", "Komplikasi", (d) => d.komp],
];
export function openCompare(hub: HubView, start: string[]) {
	const ids: string[] = [...new Set(start)];
	const d0 = ids[0] ? diseaseById(ids[0]) : undefined;
	if (d0) for (const n of d0.ddx) { if (ids.length >= 3) break; const x = findDisease(n, d0.id); if (x && !ids.includes(x.id)) ids.push(x.id); }
	const ov = overlay(hub, "Bandingkan penyakit", "Diagnosis banding berdampingan — dari catatanmu (📒) dan materi MedPro", "⚖️", { sticky: true });
	const draw = async () => {
		const pk = await rnLoad(hub); const b = ov.body; b.empty();
		const bar = b.createDiv("mp-cmp-bar");
		const inp = bar.createEl("input", { cls: "mp-rn-in", attr: { type: "search", placeholder: ids.length >= 4 ? "Maksimal 4 penyakit" : "Tambah penyakit…", list: "mp-cmp-dl", "aria-label": "Tambah penyakit" } }); inp.disabled = ids.length >= 4;
		const dl = bar.createEl("datalist", { attr: { id: "mp-cmp-dl" } }); for (const d of DISEASES) dl.createEl("option", { attr: { value: d.name } });
		inp.onchange = () => { const d = DISEASES.find((x) => x.name.toLowerCase() === inp.value.trim().toLowerCase()) ?? findDisease(inp.value); if (d && !ids.includes(d.id) && ids.length < 4) { ids.push(d.id); void draw(); } };
		if (!ids.length) { b.createDiv({ cls: "mp-small mp-muted", text: "Ketik nama penyakit untuk mulai membandingkan (2–4 penyakit)." }); return; }
		const wrap = b.createDiv("mp-cmp-w"); const t = wrap.createEl("table", { cls: "mp-cmp" });
		const hr = t.createEl("tr"); hr.createEl("th", { text: "" });
		for (const id of ids) { const th = hr.createEl("th"); const d = diseaseById(id); const nb = th.createEl("button", { cls: "mp-cmp-dz", text: d?.name ?? id, attr: { type: "button" } }); nb.onclick = () => { ov.close(); openDisease(hub, id, "buku"); }; th.createSpan({ cls: "mp-rn-lvl", text: d?.lvl ?? "" }); const x = th.createEl("button", { cls: "mp-cmp-x", text: "×", attr: { type: "button", "aria-label": "Hapus kolom" } }); x.onclick = () => { ids.splice(ids.indexOf(id), 1); void draw(); }; }
		for (const [ch, label, fb] of ROWS) {
			const tr = t.createEl("tr"); tr.createEl("th", { text: label });
			for (const id of ids) {
				const td = tr.createEl("td"); const d = diseaseById(id);
				const mine = pk ? chLines(pk, chapterNotes(pk, id).get(ch), 4) : [];
				const xs = mine.length ? mine : (d ? fb(d)?.slice(0, 3) ?? [] : []);
				if (!xs.length) { td.createSpan({ cls: "mp-muted", text: "—" }); continue; }
				if (mine.length) td.createSpan({ cls: "mp-cmp-src", text: "📒" });
				const ul = td.createEl("ul"); for (const x of xs) ul.createEl("li", { text: x });
			}
		}
		b.createDiv({ cls: "mp-small mp-muted", text: "📒 = diambil dari catatan RemNote-mu (bab yang sama). Sel lain dari materi MedPro." });
	};
	void draw();
}

// ================================================================ EKSPOR KE REMNOTE
export function openExportRemNote(hub: HubView) {
	const ov = overlay(hub, "Ekspor kartu MedPro ke RemNote", "Format teks RemNote: Tanya >> Jawab (tempel langsung di RemNote)", "📤", { sticky: true });
	const b = ov.body;
	b.createDiv({ cls: "mp-small mp-muted", text: "Pilih kartu yang ingin dibawa ke RemNote. Hasilnya disalin ke papan klip dan disimpan sebagai catatan di folder MedPro/Kartu." });
	const opts: [string, string, () => Promise<FcItem[]>][] = [
		["star", "⭐ Kartu berbintang", () => resolveSel(hub, [{ k: "star" }])],
		["leech", "🩹 Kartu sering lupa", () => resolveSel(hub, [{ k: "leech" }])],
		...BAGIAN.map((x) => [`bag:${x.id}`, `🩺 Kartu penyakit · ${x.name} (${dzOf(x).length} penyakit)`, () => resolveSel(hub, dzOf(x).map((d) => ({ k: "dz" as const, id: d.id }))).then((xs) => xs.filter((y) => y.src === "dz"))] as [string, string, () => Promise<FcItem[]>]),
	];
	const sel = b.createEl("select", { cls: "dropdown mp-fc-exsel" }); for (const [v, t] of opts) sel.createEl("option", { text: t, attr: { value: v } });
	const out = b.createEl("textarea", { cls: "mp-fc-extxt", attr: { readonly: "true", rows: "10", "aria-label": "Hasil ekspor" } });
	const st = b.createDiv({ cls: "mp-small mp-muted" });
	let text = "";
	const gen = async () => {
		st.setText("Menyusun…"); const items = await (opts.find((x) => x[0] === sel.value)?.[2] ?? (() => Promise.resolve([])))();
		const by = new Map<string, FcItem[]>(); for (const it of items) { if (it.src === "io" || it.img) continue; const a = by.get(it.grp) ?? []; a.push(it); by.set(it.grp, a); }
		const L: string[] = [];
		for (const [g, xs] of by) { L.push(`- ${g}`); for (const it of xs) { const [q, a] = it.say?.() ?? ["", ""]; if (!q || !a) continue; const lines = a.split(/\n+/).map((x) => x.trim()).filter(Boolean); if (lines.length <= 1) L.push(`    - ${q.replace(/>>/g, "»")} >> ${(lines[0] ?? a).replace(/>>/g, "»")}`); else { L.push(`    - ${q.replace(/>>/g, "»")} >>>`); for (const l of lines) L.push(`        - ${l.replace(/^[-•]\s*/, "")}`); } } }
		text = L.join("\n"); out.value = text; st.setText(`${items.length} kartu siap. Di RemNote: buat dokumen baru lalu tempel (Ctrl/⌘+V).`);
	};
	sel.onchange = () => void gen();
	const row = b.createDiv("mp-rn-prow");
	dsBtn(row, "Salin & simpan", { icon: "copy", variant: "primary", on: async () => {
		if (!text) await gen(); if (!text) { new Notice("Tidak ada kartu untuk diekspor."); return; }
		try { await navigator.clipboard.writeText(text); } catch { /* */ }
		const p = hub.plugin; await ensureDir(p, fcDir(p)); const d = new Date(); const path = normalizePath(`${fcDir(p)}/ekspor-remnote-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.md`);
		await p.app.vault.adapter.write(path, `<!-- Ekspor kartu MedPro untuk RemNote: salin semua baris di bawah ini lalu tempel di RemNote -->\n\n${text}\n`);
		new Notice(`📤 Disalin ke papan klip & disimpan: ${path}`);
	} });
	void gen();
}
