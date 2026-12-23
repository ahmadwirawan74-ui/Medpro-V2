/**
 * MedPro 5.12–5.13 — Catatan RemNote: halaman catatan, tab di halaman penyakit, kartu (lewat Studio Flashcard/FSRS),
 * kuis, tautan manual ke penyakit, catatan per bab, sebutan obat/pemfis, target belajar, perubahan sejak impor terakhir.
 */
import { catatJawab } from "../f9/dasar";
import { Notice, setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { pageHead } from "../kit";
import { dsBtn, dsCard, dsEmpty, dsSection, tanya } from "../ui/ds";
import { play } from "../sound";
import { arenaAddXp } from "../arena";
import { DISEASES, diseaseById } from "../med-dis";
import { openDisease } from "../medis3";
import { speak } from "../f-tts";
import { nodePath, nodeTitle, segText } from "./convert";
import { buildMcq, rangesOf, subEnd, type RnMcq } from "./quiz";
import { rnCacheImages, rnCached, rnImgCachedCount, rnImport, rnIndex, rnLoad, rnReindex, rnRemove, rnState } from "./store";
import type { RnPack } from "./types";
import { overlay, setBar } from "./ov";
import { ioSection } from "./io";
import { applyOverrides, chapterNotes, linksOf, noteRefs, osceNodes, suggestDz, targetNode, targetsOf, unlinkedHeadings } from "./links";
import { fold } from "./match";
import { nodeSpeech, outline, RN_NAV, segs } from "./render";
import { setLink, linkOverrides, targetDone, setTarget, fcInit } from "../fc/store";
import { mastery } from "../fc/stats";
import { studySel } from "../fc/studio";
import { countOf } from "../fc/queue";
import { resolveSel } from "../fc/sources";
import { openCompare, openDzSession, openVignettes } from "./tools";

const C = "#7c3aed";
const UI: { node: number; q: string; hide: boolean } = { node: -1, q: "", hide: false };
const fmt = (n: number) => n.toLocaleString("id-ID");
const TXT = new WeakMap<RnPack, string[]>();
/** Teks terlipat per node (ejaan disamakan: tuberculosis = tuberkulosis, dll.). */
const searchTxt = (pk: RnPack) => { let a = TXT.get(pk); if (!a) { a = pk.nodes.map((n) => ` ${fold(`${segText(pk, n.k)} ${segText(pk, n.v)}`)} `); TXT.set(pk, a); } return a; };
const dzName = (id: string) => diseaseById(id)?.name ?? id;
const LVL_RANK: Record<string, number> = { "4": 0, "4A": 0, "4B": 1, "3B": 2, "3A": 3, "2": 4, "1": 5 };
const lvlOf = (id: string) => diseaseById(id)?.lvl ?? "";
RN_NAV.goNode = (hub, i) => goNode(hub, i);

// ------------------------------------------------------------------ kuis dari catatan
export async function openRnQuiz(hub: HubView, o: { title: string; ranges?: [number, number][] | null; n?: number }) {
	const pk = await rnLoad(hub); if (!pk) return;
	const qs: RnMcq[] = buildMcq(pk, o.ranges ?? null, o.n ?? 10);
	if (!qs.length) { new Notice("Belum cukup catatan berformat \"label :: jawaban\" untuk membuat soal."); return; }
	const ov = overlay(hub, o.title, "Soal dari catatan RemNote-mu", "🧠");
	let i = 0, score = 0; const miss: RnMcq[] = [];
	const show = () => {
		ov.body.empty(); ov.key(null); setBar(ov, i / qs.length); ov.score.setText(`${score} benar`);
		if (i >= qs.length) return end();
		const q = qs[i];
		const w = ov.body.createDiv("mp-rn-quiz mp-dzq mp-dzq51");
		w.createDiv({ cls: "mp-dzq-kind", text: `Soal ${i + 1}/${qs.length}` });
		w.createDiv({ cls: "mp-dzq-q", text: q.q });
		if (q.sub) w.createDiv({ cls: "mp-dzq-sub", text: q.sub });
		const ol = w.createDiv("mp-dzq-opts"); let picked = -1;
		const btns = q.opts.map((t, k) => { const b = ol.createEl("button", { cls: "mp-dzq-opt" }); b.createSpan({ cls: "mp-dzq-l", text: "ABCD"[k] }); b.createSpan({ text: t }); b.onclick = () => pick(k); return b; });
		const pick = (k: number) => {
			if (picked >= 0) return; picked = k;
			btns.forEach((b, j) => { b.disabled = true; if (j === q.ans) b.addClass("is-right"); else if (j === k) b.addClass("is-wrong"); });
			if (k === q.ans) { score++; play("correct"); } else { miss.push(q); play("wrong"); } catatJawab(hub, { modul: "Kuis catatan", topik: o.title, benar: k === q.ans, soal: q.q + (q.sub ? ` ${q.sub}` : ""), jawab: q.opts[k], kunci: q.opts[q.ans], xp: 0 });
			const row = w.createDiv("mp-dzq-row");
			const lb = row.createEl("button", { cls: "mp-k-btn", text: "📒 Lihat catatan" }); lb.onclick = () => { ov.close(); goNode(hub, pk.nodes[q.n].p >= 0 ? pk.nodes[q.n].p : q.n); };
			const nb = row.createEl("button", { cls: "mp-k-btn is-primary", text: i + 1 >= qs.length ? "Lihat hasil" : "Soal berikutnya →" }); nb.style.setProperty("--c", C); nb.onclick = () => { i++; show(); };
			ov.score.setText(`${score} benar`);
			ov.key((e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); i++; show(); } });
		};
		ov.key((e) => { const k = "1234abcd".indexOf(e.key.toLowerCase()); if (k >= 0) { e.preventDefault(); pick(k % 4); } });
	};
	const end = () => {
		setBar(ov, 1); ov.body.empty(); const pct = Math.round((score * 100) / qs.length);
		const r = ov.body.createDiv("mp-ar-res");
		r.createDiv({ cls: "mp-ar-big", text: `${pct}%` });
		r.createDiv({ cls: "mp-ar-small", text: `${score} dari ${qs.length} benar` });
		const gain = score * 5 + 5; arenaAddXp(hub, gain); r.createDiv({ cls: "mp-ar-xpg", text: `+${gain} XP` });
		if (miss.length) { const rv = r.createDiv("mp-ar-review"); rv.createDiv({ cls: "mp-ar-rvh", text: `Tinjau ${miss.length} jawaban yang keliru` }); for (const m of miss.slice(0, 8)) { const it = rv.createDiv("mp-ar-rvi"); it.createDiv({ cls: "mp-ar-rvq", text: m.q }); it.createDiv({ cls: "mp-ar-rva", text: `✓ ${m.opts[m.ans]}` }); } }
		const a = r.createDiv("mp-ar-act");
		const again = a.createEl("button", { cls: "mp-ar-btn is-primary", text: "↻ Soal baru" }); again.onclick = () => { ov.close(); void openRnQuiz(hub, o); };
		const cl = a.createEl("button", { cls: "mp-ar-btn", text: "Selesai" }); cl.onclick = () => ov.close();
		play(pct >= 80 ? "victory" : "click");
	};
	show();
}

// ------------------------------------------------------------------ navigasi ke node
export function goNode(hub: HubView, i: number) { UI.node = i; UI.q = ""; hub.scrollTopNext = true; if (hub.page === "mremnote") hub.renderPage(); else hub.navigate("mremnote"); }
export function rnSearchQuery(hub: HubView, q: string) { UI.q = q; UI.node = -1; hub.navigate("mremnote"); }
const ridOf = (pk: RnPack, n: number) => pk.rid?.[n] ?? "";

/** Tombol latihan: kartu (FSRS, berurutan/acak), kuis, image occlusion. */
function practiceRow(hub: HubView, host: HTMLElement, pk: RnPack, nodes: number[] | null, title: string) {
	const row = host.createDiv("mp-rn-prow");
	const sel = nodes ? nodes.map((n) => ({ k: "rn" as const, r: ridOf(pk, n), t: nodeTitle(pk, n) })).filter((x) => x.r) : [{ k: "rnall" as const }];
	const e = subEnd(pk);
	const cards = nodes ? pk.cards.filter((c) => nodes.some((n) => c.n >= n && c.n < e[n])) : pk.cards;
	const occ = cards.filter((c) => c.k === "o").length;
	const b1 = dsBtn(row, `Belajar kartu (${fmt(cards.length)})`, { icon: "layers", variant: "primary", size: "sm", on: () => studySel(hub, sel, title, { icon: "📒" }) });
	if (!cards.length) b1.disabled = true;
	dsBtn(row, "Berurutan", { icon: "list-ordered", size: "sm", title: "Semua kartu sesuai urutan catatan (latihan, jadwal tidak berubah)", on: () => studySel(hub, sel, `${title} · berurutan`, { icon: "📒", scope: "semua", order: "urut", practice: true }) });
	dsBtn(row, "Kuis", { icon: "brain", size: "sm", on: () => openRnQuiz(hub, { title: `Kuis · ${title}`, ranges: nodes ? rangesOf(pk, nodes) : null }) });
	if (occ) dsBtn(row, `Image occlusion (${occ})`, { icon: "image", size: "sm", on: () => studySel(hub, sel, `Image occlusion · ${title}`, { icon: "🖼️", scope: "semua", order: "urut" }) });
	const info = host.createDiv({ cls: "mp-small mp-muted" });
	void resolveSel(hub, sel).then((items) => { const k = countOf(items); const m = mastery(items.map((x) => x.id)); info.setText(`${fmt(k.fresh)} baru · ${fmt(k.learn + k.review)} jatuh tempo · dikuasai ${m.pct}% (FSRS)`); });
	return row;
}

// ------------------------------------------------------------------ tautan manual
function relink(hub: HubView, pk: RnPack, n: number, add: string[], del: string[]) {
	const rid = ridOf(pk, n); if (!rid) { new Notice("Catatan ini dari impor lama — impor ulang dulu agar tautan bisa disimpan."); return; }
	const cur = linkOverrides().get(rid) ?? { add: [], del: [] };
	const A = new Set(cur.add), D = new Set(cur.del);
	for (const x of add) { A.add(x); D.delete(x); } for (const x of del) { D.add(x); A.delete(x); }
	setLink(rid, [...A], [...D]); applyOverrides(pk); rnReindex(hub);
}
/** Pemilih penyakit untuk menautkan satu catatan (saran otomatis + cari). */
export function linkPicker(hub: HubView, pk: RnPack, n: number, onDone: () => void) {
	const ov = overlay(hub, "Tautkan ke penyakit MedPro", nodeTitle(pk, n), "🔗", { sticky: true });
	const cur = new Set(linksOf(pk, n));
	const sug = suggestDz(nodeTitle(pk, n), 6).filter((x) => !cur.has(x));
	if (sug.length) { ov.body.createDiv({ cls: "mp-fc-seg-l", text: "Saran" }); const r = ov.body.createDiv("mp-rn-chips"); for (const id of sug) { const b = r.createEl("button", { cls: "mp-rn-chip is-dz", text: `＋ ${dzName(id)} · ${lvlOf(id)}`, attr: { type: "button" } }); b.onclick = () => { relink(hub, pk, n, [id], []); new Notice(`🔗 Ditautkan ke ${dzName(id)}`); ov.close(); onDone(); }; } }
	const inp = ov.body.createEl("input", { cls: "mp-rn-in", attr: { type: "search", placeholder: "Cari penyakit…", "aria-label": "Cari penyakit" } });
	const res = ov.body.createDiv("mp-fc-plist");
	const draw = () => { res.empty(); const q = fold(inp.value); if (q.length < 2) return; for (const d of DISEASES.filter((x) => fold(`${x.name} ${x.en ?? ""}`).includes(q)).slice(0, 30)) { const b = res.createEl("button", { cls: "mp-fc-pi" + (cur.has(d.id) ? " is-on" : ""), attr: { type: "button" } }); b.createSpan({ cls: "mp-fc-pck", text: cur.has(d.id) ? "✓" : "+" }); const t = b.createDiv("mp-grow"); t.createDiv({ cls: "mp-fc-pt", text: d.name }); t.createDiv({ cls: "mp-fc-ps", text: `SKDI ${d.lvl}` }); b.onclick = () => { if (cur.has(d.id)) relink(hub, pk, n, [], [d.id]); else relink(hub, pk, n, [d.id], []); ov.close(); onDone(); }; } };
	let t = 0; inp.oninput = () => { window.clearTimeout(t); t = window.setTimeout(draw, 150); }; window.setTimeout(() => inp.focus(), 50);
	ov.body.createDiv({ cls: "mp-small mp-muted", text: "Tautan manualmu tetap ada walau catatan diimpor ulang, dan ikut tersinkron ke perangkat lain." });
}
function dzChips(hub: HubView, host: HTMLElement, pk: RnPack, n: number, ids: string[], own: boolean, onChange: () => void) {
	const r = host.createDiv("mp-rn-chips"); r.createSpan({ cls: "mp-small mp-muted", text: "Materi MedPro:" });
	for (const id of [...ids].sort((a, b) => (LVL_RANK[lvlOf(a)] ?? 9) - (LVL_RANK[lvlOf(b)] ?? 9)).slice(0, 8)) {
		const c = r.createSpan("mp-rn-chip is-dz");
		const b = c.createEl("button", { cls: "mp-rn-chipb", text: `🩺 ${dzName(id)}`, attr: { type: "button" } }); b.onclick = () => openDisease(hub, id, "buku");
		const lv = lvlOf(id); if (lv) c.createSpan({ cls: `mp-rn-lvl is-${lv.toLowerCase()}`, text: lv });
		if (own) { const x = c.createEl("button", { cls: "mp-rn-unl", text: "×", attr: { type: "button", "aria-label": `Lepas tautan ${dzName(id)}`, title: "Lepas tautan" } }); x.onclick = () => { relink(hub, pk, n, [], [id]); new Notice(`Tautan ke ${dzName(id)} dilepas.`); onChange(); }; }
	}
	const add = r.createEl("button", { cls: "mp-rn-chip", text: "🔗 Tautkan…", attr: { type: "button" } }); add.onclick = () => linkPicker(hub, pk, n, onChange);
}

// ------------------------------------------------------------------ halaman penyakit
/** Tab "Catatan RemNote" di halaman penyakit. */
export function rnDiseaseTab(hub: HubView, body: HTMLElement, dzId: string) {
	const box = body.createDiv("mp-rn-dz"); box.createDiv({ cls: "mp-rn-load", text: "Memuat catatan RemNote…" });
	void (async () => {
		const pk = await rnLoad(hub); box.empty(); if (!pk) return;
		const tps = pk.topics.filter((t) => t.dz.includes(dzId)).map((t) => t.n);
		if (!tps.length) {
			box.createDiv({ cls: "mp-small mp-muted", text: "Belum ada catatan RemNote yang tertaut ke penyakit ini." });
			const sug = findCandidates(pk, dzId);
			if (sug.length) { box.createDiv({ cls: "mp-fc-seg-l", text: "Mungkin catatan ini?" }); for (const n of sug) { const r = box.createDiv("mp-rn-cand"); r.createSpan({ text: nodeTitle(pk, n) }); dsBtn(r, "Tautkan", { size: "sm", icon: "link", on: () => { relink(hub, pk, n, [dzId], []); body.empty(); rnDiseaseTab(hub, body, dzId); } }); } }
			return;
		}
		const head = box.createDiv("mp-rn-dzh");
		const ht = head.createDiv("mp-grow");
		ht.createDiv({ cls: "mp-strong", text: `📒 Catatan RemNote-mu (${tps.length} topik)` });
		const m = ht.createDiv({ cls: "mp-small mp-muted", text: "Materi tambahan dari ekspor RemNote — tersimpan di vault-mu sendiri." });
		const hb = head.createEl("button", { cls: "mp-rn-chip" + (UI.hide ? " is-on" : ""), text: UI.hide ? "👁 Tampilkan jawaban" : "🙈 Mode hafalan", attr: { type: "button", "aria-pressed": String(UI.hide) } });
		hb.onclick = () => { UI.hide = !UI.hide; body.empty(); rnDiseaseTab(hub, body, dzId); };
		const tools = box.createDiv("mp-rn-prow");
		dsBtn(tools, "Sesi fokus 15 menit", { icon: "timer", variant: "primary", size: "sm", on: () => openDzSession(hub, dzId) });
		dsBtn(tools, "Soal kasus", { icon: "stethoscope", size: "sm", on: () => openVignettes(hub, { dz: [dzId], title: `Soal kasus · ${dzName(dzId)}` }) });
		dsBtn(tools, "Bandingkan DD", { icon: "columns", size: "sm", on: () => openCompare(hub, [dzId]) });
		dsBtn(tools, "Dengarkan", { icon: "volume-2", size: "sm", on: () => speak(`Catatan ${dzName(dzId)}`, tps.map((n) => nodeSpeech(pk, n, 4)).join(". "), hub.contentEl.querySelector(".mp-shell") as HTMLElement ?? hub.contentEl) });
		practiceRow(hub, box, pk, tps, dzName(dzId));
		// sering lupa (kartu catatan penyakit ini)
		void resolveSel(hub, [{ k: "dz", id: dzId }]).then(async (items) => {
			const { getCard, fcSet } = await import("../fc/store");
			const L = fcSet().leech; const lee = items.filter((x) => (getCard(x.id)?.lapses ?? 0) >= L);
			const mm = mastery(items.map((x) => x.id)); m.setText(`Penguasaan ${mm.pct}% · ${mm.seen}/${mm.n} kartu pernah diulang${lee.length ? ` · 🩹 ${lee.length} sering lupa` : ""}`);
			if (lee.length) dsBtn(tools, `🩹 Sering lupa (${lee.length})`, { size: "sm", on: () => { void import("../fc/review").then(({ openReview }) => openReview(hub, { title: `Sering lupa · ${dzName(dzId)}`, icon: "🩹", items: lee, queue: lee, q: { order: "due", scope: "semua", newMax: 0, revMax: 999 } })); } });
		});
		for (const t of tps) {
			const card = box.createDiv("mp-rn-topic");
			const path = nodePath(pk, t).slice(1).map((i) => nodeTitle(pk, i)).filter(Boolean);
			if (path.length) card.createDiv({ cls: "mp-rn-path", text: path.join(" › ") });
			const tt = card.createDiv("mp-rn-ttl"); tt.createSpan({ text: nodeTitle(pk, t) });
			const open = tt.createEl("button", { cls: "mp-rn-chip", text: "Buka penuh ↗", attr: { type: "button" } }); open.onclick = () => goNode(hub, t);
			const own = linksOf(pk, t).includes(dzId);
			if (own) { const un = tt.createEl("button", { cls: "mp-rn-chip", text: "Lepas tautan", attr: { type: "button", title: "Catatan ini bukan tentang penyakit ini" } }); un.onclick = () => { relink(hub, pk, t, [], [dzId]); body.empty(); rnDiseaseTab(hub, body, dzId); }; }
			const ob = card.createDiv("mp-rn-outline");
			for (const c of pk.nodes[t].c ?? []) outline(ob, pk, c, { hub, pk, open: 1, hide: UI.hide });
		}
	})();
}
/** Catatan yang judulnya mirip penyakit ini tetapi belum tertaut (saran untuk ditautkan). */
function findCandidates(pk: RnPack, dzId: string): number[] {
	const d = diseaseById(dzId); if (!d) return [];
	const keys = [d.name, d.en ?? ""].map(fold).filter((x) => x.length >= 4);
	const tx = searchTxt(pk); const out: number[] = [];
	for (let i = 0; i < pk.nodes.length && out.length < 5; i++) { if (!pk.nodes[i].c?.length) continue; const t = fold(nodeTitle(pk, i)); if (t.length > 70) continue; if (keys.some((k) => t.includes(k) || (k.includes(t) && t.length >= 6))) out.push(i); }
	void tx; return out;
}
/** Kotak kecil di tab "Kuis & kartu" penyakit. */
export function rnQuizBox(hub: HubView, host: HTMLElement, dzId: string, dzLabel: string) {
	const idx = rnIndex(hub); if (!idx?.dz[dzId]) return;
	const c = dsCard(host, { title: "Dari catatan RemNote-mu", sub: `${idx.dz[dzId]} topik tertaut — kartu (cloze & image occlusion) dijadwalkan FSRS bersama kartu MedPro`, icon: "book-marked", cls: "mp-rn-box" });
	const row = c.createDiv(); row.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => { const pk = await rnLoad(hub); row.empty(); if (!pk) return; const tps = pk.topics.filter((t) => t.dz.includes(dzId)).map((t) => t.n); practiceRow(hub, row, pk, tps, dzLabel); const r2 = row.createDiv("mp-rn-prow"); dsBtn(r2, "Soal kasus dari catatan", { icon: "stethoscope", size: "sm", on: () => openVignettes(hub, { dz: [dzId], title: `Soal kasus · ${dzLabel}` }) }); })();
}
/** 5.13: catatan per bab di "Materi lengkap" (Etiologi, Manifestasi, Tatalaksana…). */
export function rnChapterBox(hub: HubView, el: HTMLElement, dzId: string, chId: string) {
	if (!rnIndex(hub)?.dz[dzId]) return;
	const pk = rnCached();
	const draw = (pk: RnPack) => {
		const m = chapterNotes(pk, dzId); const ns = m.get(chId); if (!ns?.length) return;
		const box = el.createDiv("mp-rn-chbox");
		const h = box.createEl("details", { cls: "mp-rn-chdet" }); h.open = false;
		const s = h.createEl("summary"); s.createSpan({ text: "📒 Catatanmu" }); s.createSpan({ cls: "mp-rn-cnt", text: String(ns.length) });
		const b = h.createDiv("mp-rn-outline");
		for (const n of ns) outline(b, pk, n, { hub, pk, open: 1, hide: false });
	};
	if (pk) draw(pk); else void rnLoad(hub).then((p) => { if (p) draw(p); });
}
/** 5.13: "Ada di catatanmu" di halaman obat & pemeriksaan fisik. */
export function rnMentions(hub: HubView, el: HTMLElement, kind: "obat" | "pf", id: string, name: string) {
	if (!rnIndex(hub)) return;
	const host = el.createDiv();
	void rnLoad(hub).then((pk) => {
		if (!pk) return; const ns = (kind === "obat" ? noteRefs(pk).obat : noteRefs(pk).pf).get(id); if (!ns?.length) return;
		const c = dsCard(host, { title: `Ada di catatanmu (${ns.length})`, sub: `${name} disebut di catatan RemNote-mu`, icon: "book-marked", cls: "mp-rn-box mp-rn-ment" });
		const list = c.createDiv("mp-rn-mlist");
		for (const n of ns.slice(0, 12)) {
			const b = list.createEl("button", { cls: "mp-rn-hit", attr: { type: "button" } });
			const t = `${segText(pk, pk.nodes[n].k)}${pk.nodes[n].v ? ` → ${segText(pk, pk.nodes[n].v)}` : ""}`;
			b.createDiv({ cls: "mp-rn-hit-t", text: t.length > 160 ? t.slice(0, 159) + "…" : t });
			b.createDiv({ cls: "mp-rn-hit-s", text: nodePath(pk, n).slice(1).map((j) => nodeTitle(pk, j)).slice(-3).join(" › ") });
			b.onclick = () => goNode(hub, pk.nodes[n].c?.length ? n : Math.max(0, pk.nodes[n].p));
		}
		if (ns.length > 12) c.createDiv({ cls: "mp-small mp-muted", text: `+${ns.length - 12} sebutan lain — cari "${name}" di halaman Catatan RemNote.` });
	});
}
/** 5.13: catatan OSCE-mu yang relevan (halaman pemeriksaan fisik & pasien virtual). */
export function rnOsceBox(hub: HubView, el: HTMLElement, terms: string[], title = "Catatan OSCE-mu") {
	if (!rnIndex(hub)) return;
	const host = el.createDiv();
	void rnLoad(hub).then((pk) => {
		if (!pk) return; const ks = terms.map(fold).filter((x) => x.length >= 4); if (!ks.length) return;
		const tx = searchTxt(pk); const e = subEnd(pk); const hits: number[] = [];
		for (const o of osceNodes(pk)) for (let i = o + 1; i < e[o] && hits.length < 8; i++) if (pk.nodes[i].c?.length && ks.some((k) => tx[i].includes(` ${k} `) || fold(nodeTitle(pk, i)).includes(k))) { hits.push(i); i = e[i] - 1; }
		if (!hits.length) return;
		const c = dsCard(host, { title, sub: "Dari catatan RemNote berjudul OSCE", icon: "clipboard-check", cls: "mp-rn-box" });
		for (const n of hits) { const b = c.createEl("button", { cls: "mp-ds-link", text: `${nodeTitle(pk, n)} →` }); b.onclick = () => goNode(hub, n); }
	});
}

// ------------------------------------------------------------------ latihan & bagian
export function rnPracticePanel(hub: HubView, el: HTMLElement) {
	const idx = rnIndex(hub);
	if (!idx) { dsCard(el, { title: "Pakai catatan RemNote-mu", sub: "Impor ekspor RemNote (.zip) — catatan jadi materi tambahan di halaman penyakit, kartu hafalan FSRS (cloze & image occlusion) dan kuis. Bisa juga membuat image occlusion sendiri.", icon: "book-marked", on: () => hub.navigate("mremnote") }); return; }
	const c = dsCard(el, { title: "Catatan RemNote", sub: `${fmt(idx.cards)} kartu · ${idx.occ} image occlusion · tertaut ke ${Object.keys(idx.dz).length} penyakit`, icon: "book-marked", cls: "mp-rn-box" });
	const row = c.createDiv(); row.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => {
		const pk = await rnLoad(hub); row.empty(); if (!pk) return;
		practiceRow(hub, row, pk, null, "Semua catatan");
		const r2 = row.createDiv("mp-rn-prow");
		dsBtn(r2, "Soal kasus", { icon: "stethoscope", size: "sm", on: () => openVignettes(hub, { title: "Soal kasus dari catatan" }) });
		const go = row.createEl("button", { cls: "mp-ds-link", text: "Buka halaman Catatan RemNote →" }); go.onclick = () => hub.navigate("mremnote");
	})();
}
export function rnBagianCard(hub: HubView, el: HTMLElement, bagId: string, bagName: string) {
	const idx = rnIndex(hub); const t = idx?.bag[bagId]; if (!t) return;
	const c = dsCard(el, { title: `Catatan RemNote · ${t}`, sub: `Catatan ${bagName} dari RemNote-mu`, icon: "book-marked", cls: "mp-rn-box" });
	const row = c.createDiv(); row.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => {
		const pk = await rnLoad(hub); row.empty(); if (!pk) return;
		const ns = pk.bag.filter(([, b]) => b === bagId).map(([n]) => n);
		practiceRow(hub, row, pk, ns, bagName);
		for (const n of ns) { const b = row.createEl("button", { cls: "mp-ds-link", text: `Baca: ${nodeTitle(pk, n)} →` }); b.onclick = () => goNode(hub, n); }
	})();
}
/** Pencarian global (Ctrl K): judul topik catatan (ejaan disamakan), plus pintasan cari. */
export function rnSearchHits(hub: HubView, Q: string): { t: string; s: string; ic: string; c: string; go: () => void }[] {
	if (!rnIndex(hub)) return [];
	const q = Q.trim(); if (q.length < 3) return [];
	const out: { t: string; s: string; ic: string; c: string; go: () => void }[] = [];
	const pk = rnCached();
	if (pk) {
		const ws = fold(q).split(" ").filter(Boolean);
		const tx = searchTxt(pk);
		if (ws.length) for (let i = 0; i < pk.nodes.length && out.length < 4; i++) { const n = pk.nodes[i]; if (!n.c?.length || n.v?.length) continue; if (!ws.every((w) => tx[i].includes(w))) continue; const t = nodeTitle(pk, i); if (t.length > 80) continue; out.push({ t, s: nodePath(pk, i).slice(1).map((j) => nodeTitle(pk, j)).slice(-2).join(" › ") || "Catatan RemNote", ic: "📒", c: C, go: () => goNode(hub, i) }); }
	} else void rnLoad(hub);
	out.push({ t: `Cari "${q}" di catatan RemNote`, s: "Semua catatan, kartu & gambar", ic: "🔎", c: C, go: () => rnSearchQuery(hub, q) });
	return out;
}

// ------------------------------------------------------------------ halaman Catatan RemNote
export function renderRemNote(hub: HubView, el: HTMLElement) {
	const idx = rnIndex(hub);
	pageHead(el, { icon: "book-marked", title: "Catatan RemNote", sub: idx ? `${fmt(idx.nodes)} catatan · ${fmt(idx.cards)} kartu · ${idx.occ} image occlusion · tertaut ke ${Object.keys(idx.dz).length} penyakit MedPro` : "Jadikan catatan RemNote-mu materi tambahan di halaman penyakit, kartu hafalan FSRS (cloze & image occlusion) dan kuis.", color: C });
	if (!idx) { importBox(hub, el, true); ioSection(hub, el.createDiv(), (its, t) => void studySel(hub, its.map((x) => ({ k: "io" as const, id: x.id })), t, { icon: "🖼️", scope: "semua", order: "urut" })); return; }
	const host = el.createDiv("mp-rn-page"); host.createDiv({ cls: "mp-rn-load", text: "Memuat catatan…" });
	void (async () => {
		const pk = await rnLoad(hub); await fcInit(hub.plugin); host.empty();
		if (!pk) { importBox(hub, el, true); return; }
		// perubahan sejak impor terakhir
		const df = rnState(hub).diff;
		if (df && Date.now() - df.t < 14 * 864e5 && (df.add || df.chg || df.del)) {
			const c = dsCard(host, { title: "Yang berubah sejak impor terakhir", sub: `${df.add} catatan baru · ${df.chg} berubah · ${df.del} dihapus. Progres kartu & tautan manualmu tetap aman.`, icon: "git-compare", cls: "mp-rn-box mp-rn-diff" });
			if (df.addT.length) { const r = c.createDiv("mp-rn-chips"); for (const t of df.addT) { const b = r.createEl("button", { cls: "mp-rn-chip", text: `🆕 ${t}`, attr: { type: "button" } }); b.onclick = () => { const s = fold(t); const tx = searchTxt(pk); const i = pk.nodes.findIndex((n, k) => n.c?.length && tx[k].includes(s)); if (i >= 0) goNode(hub, i); }; } }
			dsBtn(c, "Tutup", { size: "sm", variant: "ghost", on: () => { rnState(hub).diff = undefined; hub.plugin.requestSave(); hub.renderPage(); } });
		}
		// latihan
		const pr = dsCard(host, { title: "Latihan dari semua catatan", icon: "sparkles", cls: "mp-rn-box" });
		practiceRow(hub, pr, pk, null, "Semua catatan");
		const r2 = pr.createDiv("mp-rn-prow");
		dsBtn(r2, "Soal kasus", { icon: "stethoscope", size: "sm", on: () => openVignettes(hub, { title: "Soal kasus dari catatan" }) });
		dsBtn(r2, "Bandingkan penyakit", { icon: "columns", size: "sm", on: () => openCompare(hub, []) });
		dsBtn(r2, "Ujian UKMPPD", { icon: "timer", size: "sm", on: () => void import("../fc/exam").then(({ openExamSetup }) => openExamSetup(hub)) });
		dsBtn(r2, "Studio Flashcard", { icon: "layers", size: "sm", on: () => hub.navigate("mflash") });
		// target belajar
		targetsCard(hub, host, pk);
		// cari
		const sr = host.createDiv("mp-rn-search");
		const inp = sr.createEl("input", { cls: "mp-rn-in", attr: { type: "search", placeholder: "Cari di catatan… (ejaan bebas: tuberculosis = tuberkulosis)", "aria-label": "Cari di catatan RemNote" } });
		inp.value = UI.q;
		const res = host.createDiv("mp-rn-res");
		const tx = searchTxt(pk);
		const doSearch = () => { UI.q = inp.value; res.empty(); const ws = fold(inp.value).split(" ").filter(Boolean); if (!ws.length || inp.value.trim().length < 2) return; let n = 0; for (let i = 0; i < pk.nodes.length && n < 40; i++) { if (!ws.every((w) => tx[i].includes(w))) continue; const t = `${segText(pk, pk.nodes[i].k)} ${segText(pk, pk.nodes[i].v)}`; n++; const b = res.createEl("button", { cls: "mp-rn-hit", attr: { type: "button" } }); b.createDiv({ cls: "mp-rn-hit-t", text: t.length > 140 ? t.slice(0, 139) + "…" : t }); b.createDiv({ cls: "mp-rn-hit-s", text: nodePath(pk, i).slice(1).map((j) => nodeTitle(pk, j)).slice(-3).join(" › ") }); b.onclick = () => goNode(hub, pk.nodes[i].c?.length ? i : Math.max(0, pk.nodes[i].p)); } if (!n) res.createDiv({ cls: "mp-small mp-muted", text: "Tidak ditemukan." }); };
		let t = 0; inp.oninput = () => { window.clearTimeout(t); t = window.setTimeout(doSearch, 180); };
		if (UI.q) doSearch();
		// isi
		const view = host.createDiv("mp-rn-view");
		if (UI.node >= 0 && UI.node < pk.nodes.length) nodeView(hub, view, pk, UI.node);
		else { toc(hub, view, pk); unlinked(hub, view, pk); }
		ioSection(hub, host.createDiv(), (its, tl) => void studySel(hub, its.map((x) => ({ k: "io" as const, id: x.id })), tl, { icon: "🖼️", scope: "semua", order: "urut" }));
		manage(hub, host, pk);
	})();
}
function targetsCard(hub: HubView, host: HTMLElement, pk: RnPack) {
	const ts = targetsOf(pk);
	if (!ts.length) { const tn = targetNode(pk); if (tn >= 0) dsCard(host, { title: "Target belajar", sub: `Daftar "${nodeTitle(pk, tn)}" di RemNote-mu masih kosong. Isi dengan topik/penyakit yang ingin dikejar, lalu impor ulang — MedPro menautkannya ke penyakit dan mencentang otomatis saat kartunya sudah dikuasai.`, icon: "target", cls: "mp-rn-box mp-rn-tgt" }); return; }
	const c = dsCard(host, { title: "Target belajar", sub: "Dari daftar \"Hal yang perlu dipelajari\" di RemNote — tercentang otomatis saat kartunya sudah dikuasai", icon: "target", cls: "mp-rn-box mp-rn-tgt" });
	const done = ts.filter((x) => targetDone(x.rid) || auto(x)).length;
	const bar = c.createDiv("mp-fc-deck-bar"); bar.createDiv().style.width = `${(done / ts.length) * 100}%`;
	c.createDiv({ cls: "mp-small mp-muted", text: `${done}/${ts.length} tercapai` });
	const list = c.createDiv("mp-rn-tlist");
	function auto(x: { dz: string[] }) { if (!x.dz.length) return false; const ids = x.dz.flatMap((d) => [`${d}#def`, `${d}#klin`, `${d}#dx`, `${d}#tx`]); return mastery(ids).pct >= 70; }
	for (const x of ts.slice(0, 30)) {
		const ok = targetDone(x.rid) || auto(x);
		const r = list.createDiv("mp-rn-trow" + (ok ? " is-done" : ""));
		const cb = r.createEl("input", { attr: { type: "checkbox", "aria-label": x.title } }); cb.checked = ok; cb.onchange = () => { setTarget(x.rid, cb.checked); r.toggleClass("is-done", cb.checked); };
		const tt = r.createDiv("mp-grow"); tt.createSpan({ text: x.title });
		if (x.dz.length) { const b = tt.createEl("button", { cls: "mp-rn-chip is-dz", text: `🩺 ${dzName(x.dz[0])}`, attr: { type: "button" } }); b.onclick = () => openDisease(hub, x.dz[0], "buku"); }
		if (x.dz.length) dsBtn(r, "", { icon: "play", size: "sm", title: "Belajar", on: () => studySel(hub, x.dz.map((id) => ({ k: "dz" as const, id })), x.title) });
	}
}
function toc(hub: HubView, host: HTMLElement, pk: RnPack) {
	dsSection(host, "Daftar isi", { sub: "Ketuk judul untuk membaca; spesialisasi ditautkan ke bagian klinis MedPro" });
	const e = subEnd(pk);
	const grid = host.createDiv("mp-rn-toc");
	const tl = (i: number) => { const n = pk.nodes[i]; const b = grid.createEl("button", { cls: "mp-rn-tocb", attr: { type: "button" } }); b.createDiv({ cls: "mp-rn-toct", text: nodeTitle(pk, i) || "(tanpa judul)" }); const cards = pk.cards.filter((c) => c.n >= i && c.n < e[i]).length; b.createDiv({ cls: "mp-rn-tocs", text: `${fmt(e[i] - i - 1)} catatan · ${fmt(cards)} kartu${n.c ? ` · ${n.c.length} subjudul` : ""}` }); b.onclick = () => goNode(hub, i); };
	for (const r of pk.roots) {
		const kids = pk.nodes[r].c ?? [];
		if (kids.length && e[r] - r > 300) { grid.createDiv({ cls: "mp-rn-tocg", text: nodeTitle(pk, r) }); for (const c of kids) { const g = pk.nodes[c].c ?? []; if (e[c] - c > 800 && g.length) { grid.createDiv({ cls: "mp-rn-tocg is-sub", text: `${nodeTitle(pk, r)} › ${nodeTitle(pk, c)}` }); for (const x of g) tl(x); } else tl(c); } }
		else tl(r);
	}
	const dz = new Map<string, number[]>(); for (const t of pk.topics) for (const id of t.dz) { const a = dz.get(id); if (a) a.push(t.n); else dz.set(id, [t.n]); }
	const det = host.createEl("details", { cls: "mp-rn-dzlist" });
	det.createEl("summary", { text: `🩺 Tertaut ke ${dz.size} penyakit MedPro — urut prioritas SKDI` });
	const w = det.createDiv("mp-rn-chips");
	for (const [id] of [...dz].sort((a, b) => (LVL_RANK[lvlOf(a[0])] ?? 9) - (LVL_RANK[lvlOf(b[0])] ?? 9) || dzName(a[0]).localeCompare(dzName(b[0]), "id"))) { const c = w.createSpan("mp-rn-chip is-dz"); const b = c.createEl("button", { cls: "mp-rn-chipb", text: dzName(id), attr: { type: "button" } }); b.onclick = () => openDisease(hub, id, "rn"); const lv = lvlOf(id); if (lv) c.createSpan({ cls: `mp-rn-lvl is-${lv.toLowerCase()}`, text: lv }); }
}
/** Topik besar yang belum tertaut ke penyakit — dengan saran sekali ketuk. */
function unlinked(hub: HubView, host: HTMLElement, pk: RnPack) {
	const xs = unlinkedHeadings(pk, 40); if (!xs.length) return;
	const det = host.createEl("details", { cls: "mp-rn-dzlist" });
	det.createEl("summary", { text: `🔗 ${xs.length} topik belum tertaut ke penyakit — tautkan sendiri` });
	const list = det.createDiv("mp-rn-unl");
	let drawn = false;
	det.addEventListener("toggle", () => {
		if (!det.open || drawn) return; drawn = true;
		for (const x of xs) {
			const r = list.createDiv("mp-rn-cand");
			const tt = r.createDiv("mp-grow"); const b = tt.createEl("button", { cls: "mp-rn-hit-t mp-rn-linkt", text: nodeTitle(pk, x.n), attr: { type: "button" } }); b.onclick = () => goNode(hub, x.n);
			tt.createDiv({ cls: "mp-small mp-muted", text: `${x.size} catatan · ${nodePath(pk, x.n).slice(1).map((j) => nodeTitle(pk, j)).slice(-2).join(" › ")}` });
			for (const id of suggestDz(nodeTitle(pk, x.n), 2)) { const s = r.createEl("button", { cls: "mp-rn-chip is-dz", text: `＋ ${dzName(id)}`, attr: { type: "button" } }); s.onclick = () => { relink(hub, pk, x.n, [id], []); r.addClass("is-done"); s.setText(`✓ ${dzName(id)}`); s.disabled = true; }; }
			const more = r.createEl("button", { cls: "mp-rn-chip", text: "Lainnya…", attr: { type: "button" } }); more.onclick = () => linkPicker(hub, pk, x.n, () => { r.addClass("is-done"); });
		}
	});
}
function nodeView(hub: HubView, host: HTMLElement, pk: RnPack, i: number) {
	const bc = host.createDiv("mp-rn-bc");
	const home = bc.createEl("button", { cls: "mp-rn-bcb", text: "Daftar isi", attr: { type: "button" } }); home.onclick = () => { UI.node = -1; hub.scrollTopNext = true; hub.renderPage(); };
	for (const a of nodePath(pk, i)) { bc.createSpan({ text: "›" }); const b = bc.createEl("button", { cls: "mp-rn-bcb", text: nodeTitle(pk, a) || "…", attr: { type: "button" } }); b.onclick = () => goNode(hub, a); }
	const h = host.createDiv("mp-rn-vh");
	const ttl = h.createDiv("mp-rn-vt"); segs(ttl, pk.nodes[i].k, { hub, pk });
	const own = linksOf(pk, i);
	const anc = new Set(nodePath(pk, i)); const up = pk.topics.filter((t) => anc.has(t.n)).flatMap((t) => t.dz);
	const lk = [...new Set([...own, ...up])];
	dzChips(hub, h, pk, i, lk, true, () => hub.renderPage());
	const tools = h.createDiv("mp-rn-prow");
	const hb = tools.createEl("button", { cls: "mp-rn-chip" + (UI.hide ? " is-on" : ""), text: UI.hide ? "👁 Tampilkan jawaban" : "🙈 Mode hafalan", attr: { type: "button", "aria-pressed": String(UI.hide) } });
	hb.onclick = () => { UI.hide = !UI.hide; hub.renderPage(); };
	const sb = tools.createEl("button", { cls: "mp-rn-chip", text: "🔊 Dengarkan", attr: { type: "button" } }); sb.onclick = () => speak(nodeTitle(pk, i) || "Catatan", nodeSpeech(pk, i, 5), hub.contentEl.querySelector(".mp-shell") as HTMLElement ?? hub.contentEl);
	if (lk.length) { const cb = tools.createEl("button", { cls: "mp-rn-chip", text: "⚖️ Bandingkan DD", attr: { type: "button" } }); cb.onclick = () => openCompare(hub, lk.slice(0, 1)); }
	practiceRow(hub, host, pk, [i], nodeTitle(pk, i) || "Catatan");
	if (pk.nodes[i].v?.length) { const v = host.createDiv("mp-rn-line has-v"); v.createDiv({ cls: "mp-rn-k", text: "" }); segs(v.createDiv("mp-rn-v"), pk.nodes[i].v, { hub, pk }); }
	const ob = host.createDiv("mp-rn-outline is-page");
	for (const c of pk.nodes[i].c ?? []) outline(ob, pk, c, { hub, pk, open: 2, hide: UI.hide });
	if (!pk.nodes[i].c?.length && !pk.nodes[i].v?.length) ob.createDiv({ cls: "mp-small mp-muted", text: "Catatan ini tidak punya isi di bawahnya." });
}
function manage(hub: HubView, host: HTMLElement, pk: RnPack) {
	dsSection(host, "Kelola catatan");
	const c = dsCard(host, { cls: "mp-rn-manage" });
	const idx = rnIndex(hub)!;
	c.createDiv({ cls: "mp-small", text: `Diimpor ${new Date(idx.made).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}${idx.exp ? ` · ekspor RemNote ${idx.exp}` : ""}. Disimpan di vault: MedPro/RemNote/catatan-remnote.md (terkompresi, ikut tersinkron ke HP/laptop lain)${rnImgCachedCount(pk) ? " + gambar/" : ""}. Email, id akun & nama perangkat dari ekspor tidak ikut disimpan.` });
	const row = c.createDiv("mp-rn-prow");
	importBox(hub, row, false);
	const cached = rnImgCachedCount(pk);
	const st = c.createDiv({ cls: "mp-small mp-muted", text: `Gambar offline: ${cached}/${pk.img.length}. Tanpa salinan offline, gambar dimuat dari server RemNote (perlu internet).` });
	if (cached < pk.img.length) dsBtn(row, `Simpan ${pk.img.length - cached} gambar offline`, { icon: "download", size: "sm", on: async () => { const r = await rnCacheImages(hub, pk, (d, t, f) => st.setText(`Mengunduh gambar ${d}/${t}${f ? ` · ${f} gagal` : ""}…`)); st.setText(`Gambar offline: ${rnImgCachedCount(pk)}/${pk.img.length}${r.fail ? ` · ${r.fail} gagal (cek internet; gambar yang dihapus di RemNote tidak bisa diunduh)` : " ✓"}`); } });
	dsBtn(row, "Ekspor kartu MedPro ke RemNote", { icon: "share", size: "sm", on: () => void import("./tools").then(({ openExportRemNote }) => openExportRemNote(hub)) });
	const del = c.createDiv("mp-rn-prow");
	dsBtn(del, "Hapus catatan dari MedPro", { icon: "trash-2", variant: "danger", size: "sm", on: async () => { if (!await tanya("Hapus catatan RemNote dari MedPro? File asli RemNote-mu tidak terpengaruh. Jadwal kartu tetap disimpan (dan cadangan dibuat dulu).")) return; await rnRemove(hub); UI.node = -1; hub.renderPage(); } });
}
function importBox(hub: HubView, host: HTMLElement, big: boolean) {
	const inp = host.createEl("input", { attr: { type: "file", accept: ".zip,.json,application/zip,application/json" } }); inp.style.display = "none";
	const status = host.createDiv({ cls: "mp-small mp-muted" });
	const run = async () => {
		const f = inp.files?.[0]; if (!f) return;
		try {
			status.setText("Mengimpor…");
			const pk = await rnImport(hub, f, (t) => status.setText(t));
			if (pk) { const dz = new Set(pk.topics.flatMap((t) => t.dz)).size; const df = rnState(hub).diff; new Notice(`📒 ${fmt(pk.nodes.length)} catatan, ${fmt(pk.cards.length)} kartu diimpor — tertaut ke ${dz} penyakit MedPro.${df ? ` ${df.add} baru · ${df.chg} berubah.` : ""}`); UI.node = -1; UI.q = ""; hub.renderPage(); }
		} catch (e) { console.error(e); status.setText(`Gagal mengimpor: ${(e as Error).message ?? e}`); new Notice("Impor RemNote gagal — lihat keterangan di halaman."); }
		inp.value = "";
	};
	inp.onchange = () => void run();
	if (big) {
		const e = dsEmpty(host, "book-marked", "Belum ada catatan RemNote", "Di RemNote: Settings → Import/Export → Export → pilih format JSON, lalu unduh file .zip-nya. Impor file itu di sini (boleh juga rem.json). Semua diproses di perangkatmu. Cukup sekali — HP/laptop lain yang memakai vault yang sama ikut mendapatkannya.", { label: "Pilih file ekspor RemNote", icon: "upload", on: () => inp.click() });
		const ul = e.createEl("ul", { cls: "mp-rn-how" });
		for (const t of ["Catatan tampil sebagai materi tambahan di halaman penyakit (tab \"Catatan RemNote\") dan per bab di Materi lengkap.", "Nama obat & pemeriksaan fisik di catatan jadi tautan ke halaman Obat / Pemeriksaan fisik.", "Kartu RemNote (tanya-jawab, balik, cloze, image occlusion) dijadwalkan FSRS di Studio Flashcard — riwayat ulangan RemNote ikut dipakai.", "Kuis, soal kasus, perbandingan penyakit & ujian UKMPPD dibuat dari catatanmu.", "Gambar dimuat dari server RemNote; bisa disimpan offline ke vault."]) ul.createEl("li", { text: t });
		host.appendChild(status);
	} else dsBtn(host, "Impor ulang / perbarui", { icon: "upload", size: "sm", on: () => inp.click() });
	void setIcon;
}
