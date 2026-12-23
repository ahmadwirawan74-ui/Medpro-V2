/**
 * MedPro 5.13 — Mode ujian UKMPPD: soal campuran berwaktu dari materi MedPro + catatan RemNote-mu.
 * Proporsi per sistem mengikuti jumlah penyakit SKDI per sistem (tingkat 4 & 3B diberi bobot lebih) — bukan kisi-kisi resmi.
 */
import { catatJawab } from "../f9/dasar";
import { Notice } from "obsidian";
import type { HubView } from "../hub-view";
import { arenaAddXp } from "../arena";
import { arenaDzQ, rng, type DzQ } from "../dz-quiz51";
import { DISEASES, diseaseById, type Disease } from "../med-dis";
import { openDisease } from "../medis3";
import { store } from "../kit";
import { play } from "../sound";
import { dsBtn, tanya } from "../ui/ds";
import { buildMcq, rangesOf } from "../rn/quiz";
import { rnLoad } from "../rn/store";
import { overlay, setBar } from "../rn/ov";

export const SYS_L: Record<string, string> = { saraf: "Saraf", psikiatri: "Psikiatri", indra: "Indra (mata & THT)", respirasi: "Respirasi", kardio: "Kardiovaskular", gi: "Gastrointestinal & hepatobilier", ginjal: "Ginjal & saluran kemih", reproduksi: "Reproduksi", endokrin: "Endokrin & metabolik", hemato: "Hematologi & imunologi", muskulo: "Muskuloskeletal", kulit: "Kulit", forensik: "Forensik & medikolegal" };
const W: Record<string, number> = { "4": 3, "4A": 3, "4B": 3, "3B": 2.5, "3A": 2, "2": 1, "1": 0.5 };
interface ExQ { q: string; sub?: string; opts: string[]; ans: number; why: string; dz: string; sys: string; src: "medpro" | "catatan" }
interface ExamHist { t: number; n: number; ok: number; secs: number; sys: Record<string, [number, number]> }
const hist = (hub: HubView) => store<{ h: ExamHist[] }>(hub, "ujian", () => ({ h: [] }));

function blueprint(n: number): [string, number][] {
	const w = new Map<string, number>(); for (const d of DISEASES) w.set(d.sys, (w.get(d.sys) ?? 0) + (W[d.lvl] ?? 1));
	const tot = [...w.values()].reduce((a, b) => a + b, 0);
	const raw = [...w].map(([s, x]) => [s, (x / tot) * n] as [string, number]);
	const out = raw.map(([s, x]) => [s, Math.floor(x)] as [string, number]);
	let left = n - out.reduce((a, [, x]) => a + x, 0);
	const rem = raw.map(([s, x], i) => [i, x - Math.floor(x)] as [number, number]).sort((a, b) => b[1] - a[1]);
	for (const [i] of rem) { if (left <= 0) break; out[i][1]++; left--; }
	return out.filter(([, x]) => x > 0);
}
async function buildExam(hub: HubView, n: number, useNotes: boolean): Promise<ExQ[]> {
	const r = rng(Date.now() % 1000003);
	const out: ExQ[] = [];
	const pk = useNotes ? await rnLoad(hub) : null;
	for (const [sys, k] of blueprint(n)) {
		const pool = DISEASES.filter((d) => d.sys === sys);
		const weighted: Disease[] = []; for (const d of pool) for (let i = 0; i < Math.round((W[d.lvl] ?? 1) * 2); i++) weighted.push(d);
		const used = new Set<string>(); let tries = 0;
		let fromNotes = pk ? Math.round(k * 0.25) : 0;
		while (out.filter((x) => x.sys === sys).length < k && tries++ < k * 12) {
			const d = weighted[Math.floor(r() * weighted.length)]; if (!d || used.has(d.id)) continue;
			if (fromNotes > 0 && pk) {
				const tps = pk.topics.filter((t) => t.dz.includes(d.id)).map((t) => t.n);
				if (tps.length) { const m = buildMcq(pk, rangesOf(pk, tps), 1, r)[0]; if (m) { out.push({ q: m.q, sub: m.sub, opts: m.opts, ans: m.ans, why: `Dari catatanmu tentang ${d.name}.`, dz: d.id, sys, src: "catatan" }); used.add(d.id); fromNotes--; continue; } }
			}
			const q: DzQ | null = arenaDzQ(pool, r, d);
			if (q) { out.push({ q: q.q, sub: q.sub, opts: q.opts, ans: q.ans, why: q.why, dz: d.id, sys, src: "medpro" }); used.add(d.id); }
		}
	}
	for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
	return out.slice(0, n);
}

export function openExamSetup(hub: HubView) {
	const ov = overlay(hub, "Mode ujian UKMPPD", "Soal campuran berwaktu · 1 menit per soal seperti CBT", "📝", { sticky: true });
	const b = ov.body; b.addClass("mp-ex-setup");
	const H = hist(hub).h;
	if (H.length) { const last = H[H.length - 1]; b.createDiv({ cls: "mp-small mp-muted", text: `Terakhir: ${Math.round((last.ok / last.n) * 100)}% (${last.ok}/${last.n}) · ${new Date(last.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} · ${H.length} kali ujian` }); }
	let n = 50, min = 50, notes = true;
	const grp = (label: string) => { const g = b.createDiv("mp-fc-seg-g"); g.createDiv({ cls: "mp-fc-seg-l", text: label }); return g.createDiv("mp-fc-seg"); };
	const sn = grp("Jumlah soal");
	for (const v of [20, 50, 100, 150, 200]) { const x = sn.createEl("button", { cls: "mp-fc-segb" + (v === n ? " is-on" : ""), text: String(v), attr: { type: "button" } }); x.onclick = () => { n = v; min = v; sn.querySelectorAll(".mp-fc-segb").forEach((y) => y.removeClass("is-on")); x.addClass("is-on"); tl.setText(`${min} menit`); prev(); }; }
	const tg = b.createDiv("mp-fc-seg-g"); tg.createDiv({ cls: "mp-fc-seg-l", text: "Waktu" }); const tl = tg.createDiv({ cls: "mp-strong", text: `${min} menit` });
	const nl = b.createEl("label", { cls: "mp-rn-opt" }); const nc = nl.createEl("input", { attr: { type: "checkbox" } }); nc.checked = notes; nl.appendText(" Sertakan soal dari catatan RemNote-mu (±25%)"); nc.onchange = () => { notes = nc.checked; };
	const pv = b.createDiv("mp-ex-bp");
	const prev = () => { pv.empty(); pv.createDiv({ cls: "mp-fc-seg-l", text: "Sebaran soal per sistem" }); for (const [s, k] of blueprint(n)) { const r = pv.createDiv("mp-fc-mrow"); r.createSpan({ cls: "mp-fc-mname", text: SYS_L[s] ?? s }); const t = r.createDiv("mp-fc-mtrack"); t.createDiv().style.width = `${(k / n) * 100 * 4}%`; r.createSpan({ cls: "mp-fc-mpct", text: String(k) }); } pv.createDiv({ cls: "mp-small mp-muted", text: "Proporsi mengikuti jumlah penyakit SKDI per sistem (tingkat 4 & 3B berbobot lebih) — perkiraan, bukan kisi-kisi resmi." }); };
	prev();
	const row = b.createDiv("mp-ses-next");
	dsBtn(row, "Mulai ujian", { icon: "play", variant: "primary", on: async () => { const qs = await buildExam(hub, n, notes); if (!qs.length) { new Notice("Gagal menyusun soal."); return; } ov.close(); runExam(hub, qs, min); } });
}
function runExam(hub: HubView, qs: ExQ[], minutes: number) {
	const ov = overlay(hub, `Ujian · ${qs.length} soal`, "Jawaban bisa diubah sampai kamu menekan Selesai", "📝", { sticky: true, onClose: () => window.clearInterval(tk) });
	const ans: number[] = new Array(qs.length).fill(-1); const flag = new Set<number>(); let i = 0; let finished = false;
	const t0 = Date.now(); const end = t0 + minutes * 60e3;
	const tk = window.setInterval(() => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); ov.score.setText(`⏱️ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`); ov.score.toggleClass("is-low", s < 300); if (s <= 0 && !finished) { new Notice("⏰ Waktu habis — ujian dinilai."); finish(); } }, 1000);
	const draw = () => {
		if (finished) return; const b = ov.body; b.empty(); setBar(ov, ans.filter((x) => x >= 0).length / qs.length);
		const q = qs[i];
		const w = b.createDiv("mp-rn-quiz mp-dzq mp-dzq51 mp-ex-q");
		w.createDiv({ cls: "mp-dzq-kind", text: `Soal ${i + 1}/${qs.length} · ${SYS_L[q.sys] ?? q.sys}${q.src === "catatan" ? " · 📒" : ""}${flag.has(i) ? " · 🚩" : ""}` });
		w.createDiv({ cls: "mp-dzq-q", text: q.q }); if (q.sub) w.createDiv({ cls: "mp-dzq-sub", text: q.sub });
		const ol = w.createDiv("mp-dzq-opts");
		q.opts.forEach((t, k) => { const x = ol.createEl("button", { cls: "mp-dzq-opt" + (ans[i] === k ? " is-picked" : "") }); x.createSpan({ cls: "mp-dzq-l", text: "ABCDE"[k] }); x.createSpan({ text: t }); x.onclick = () => { ans[i] = k; play("click"); if (i < qs.length - 1) { i++; } draw(); }; });
		const nav = b.createDiv("mp-ex-nav");
		dsBtn(nav, "", { icon: "chevron-left", title: "Sebelumnya", size: "sm", on: () => { if (i > 0) { i--; draw(); } } });
		dsBtn(nav, flag.has(i) ? "Batal tandai" : "Tandai", { icon: "flag", size: "sm", on: () => { if (flag.has(i)) flag.delete(i); else flag.add(i); draw(); } });
		dsBtn(nav, "", { icon: "chevron-right", title: "Berikutnya", size: "sm", on: () => { if (i < qs.length - 1) { i++; draw(); } } });
		dsBtn(nav, "Selesai & nilai", { icon: "check", variant: "primary", size: "sm", on: async () => { const left = ans.filter((x) => x < 0).length; if (left && !await tanya(`${left} soal belum dijawab. Selesaikan ujian sekarang?`)) return; finish(); } });
		const grid = b.createDiv("mp-ex-grid");
		qs.forEach((_, k) => { const x = grid.createEl("button", { cls: "mp-ex-gi" + (k === i ? " is-cur" : "") + (ans[k] >= 0 ? " is-ans" : "") + (flag.has(k) ? " is-flag" : ""), text: String(k + 1), attr: { type: "button" } }); x.onclick = () => { i = k; draw(); }; });
		ov.key((e) => { const k = "12345abcde".indexOf(e.key.toLowerCase()); if (k >= 0 && k % 5 < q.opts.length) { e.preventDefault(); ans[i] = k % 5; if (i < qs.length - 1) i++; draw(); } else if (e.key === "ArrowRight") { if (i < qs.length - 1) { i++; draw(); } } else if (e.key === "ArrowLeft") { if (i > 0) { i--; draw(); } } });
	};
	const finish = () => {
		if (finished) return; finished = true; window.clearInterval(tk); ov.key(null);
		const secs = Math.round((Date.now() - t0) / 1000); const ok = qs.filter((q, k) => ans[k] === q.ans).length; const pct = Math.round((ok / qs.length) * 100);
		const sys: Record<string, [number, number]> = {}; qs.forEach((q, k) => { const s = (sys[q.sys] ??= [0, 0]); s[1]++; if (ans[k] === q.ans) s[0]++; });
		qs.forEach((q, k) => { if (ans[k] >= 0) catatJawab(hub, { modul: "Ujian UKMPPD", topik: diseaseById(q.dz)?.name ?? "Catatan pengguna", sys: q.sys, dz: q.dz || undefined, benar: ans[k] === q.ans, soal: q.q + (q.sub ? ` ${q.sub}` : ""), jawab: q.opts[ans[k]], kunci: q.opts[q.ans], bahas: q.why, xp: 0 }); });
		const H = hist(hub).h; H.push({ t: Date.now(), n: qs.length, ok, secs, sys }); if (H.length > 50) H.splice(0, H.length - 50); hub.plugin.requestSave();
		const b = ov.body; b.empty(); setBar(ov, 1);
		const r = b.createDiv("mp-fc-end");
		const ring = r.createDiv("mp-fc-ring"); ring.style.setProperty("--p", String(pct)); ring.createDiv({ cls: "mp-fc-ring-v", text: `${pct}%` }); ring.createDiv({ cls: "mp-fc-ring-l", text: `${ok}/${qs.length}` });
		r.createDiv({ cls: "mp-fc-end-t", text: pct >= 80 ? "Sangat baik 🎉 — pertahankan dengan ulangan rutin" : pct >= 65 ? "Cukup baik — kejar sistem yang masih merah di bawah" : "Masih perlu latihan — mulai dari sistem dengan skor terendah" });
		r.createDiv({ cls: "mp-fc-end-s", text: `Waktu ${Math.floor(secs / 60)} mnt ${secs % 60} dtk · ${ans.filter((x) => x < 0).length} tidak dijawab` });
		const bars = r.createDiv("mp-ex-sys");
		for (const [s, [a, t]] of Object.entries(sys).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1])) { const row = bars.createDiv("mp-fc-mrow"); row.createSpan({ cls: "mp-fc-mname", text: SYS_L[s] ?? s }); const tr = row.createDiv("mp-fc-mtrack"); const f = tr.createDiv(); f.style.width = `${(a / t) * 100}%`; f.toggleClass("is-low", a / t < 0.65); row.createSpan({ cls: "mp-fc-mpct", text: `${a}/${t}` }); }
		const gain = ok * 3 + 20; arenaAddXp(hub, gain); r.createDiv({ cls: "mp-fc-xp", text: `+${gain} XP` });
		const wrong = qs.map((q, k) => ({ q, k })).filter(({ q, k }) => ans[k] !== q.ans);
		if (wrong.length) {
			const rv = r.createEl("details", { cls: "mp-ex-rev" }); rv.createEl("summary", { text: `Pembahasan ${wrong.length} soal yang salah/kosong` });
			for (const { q, k } of wrong.slice(0, 60)) { const it = rv.createDiv("mp-ex-ri"); it.createDiv({ cls: "mp-strong", text: `${k + 1}. ${q.q.slice(0, 220)}${q.q.length > 220 ? "…" : ""}` }); it.createDiv({ cls: "mp-ex-ra", text: `✓ ${q.opts[q.ans]}${ans[k] >= 0 ? ` · jawabanmu: ${q.opts[ans[k]]}` : " · tidak dijawab"}` }); if (q.why) it.createDiv({ cls: "mp-small mp-muted", text: q.why }); const d: Disease | undefined = diseaseById(q.dz); if (d) { const go = it.createEl("button", { cls: "mp-ds-link", text: `Pelajari ${d.name} →` }); go.onclick = () => { ov.close(); openDisease(hub, d.id, "buku"); }; } }
		}
		const a = r.createDiv("mp-fc-end-act");
		const again = a.createEl("button", { cls: "mp-fc-btn", text: "Ujian baru" }); again.onclick = () => { ov.close(); openExamSetup(hub); };
		const cl = a.createEl("button", { cls: "mp-fc-btn is-primary", text: "Selesai" }); cl.onclick = () => ov.close();
		play(pct >= 65 ? "victory" : "click");
	};
	draw();
}
