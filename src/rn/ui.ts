/**
 * MedPro 5.12 — Catatan RemNote di MedPro:
 * • halaman "Catatan RemNote" (impor, daftar isi, cari, baca, kelola gambar offline)
 * • tab "Catatan RemNote" di halaman penyakit + kotak latihan di tab "Kuis & kartu"
 * • ulangan kartu berjarak (maju, balik, cloze, image occlusion) dan kuis pilihan ganda dari catatan
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "../hub-view";
import { isoDay, pageHead } from "../kit";
import { dsBtn, dsCard, dsEmpty, dsSection } from "../ui/ds";
import { play } from "../sound";
import { arenaAddXp } from "../arena";
import { DISEASES } from "../med-dis";
import { openDisease } from "../medis3";
import { nodePath, nodeTitle, segText } from "./convert";
import { buildMcq, contextOf, inRanges, rangesOf, subEnd, type RnMcq } from "./quiz";
import { cardState, flushProg, isDue, nextGaps, rnCacheImages, rnCached, rnGrade, rnImgCachedCount, rnImgSrc, rnImport, rnIndex, rnLoad, rnProg, rnRemove, rnState, type Grade } from "./store";
import type { RnCard, RnPack, Seg } from "./types";
import { overlay, setBar } from "./ov";
import { ioPracticeBtn, ioSection } from "./io";

const C = "#7c3aed";
const UI: { node: number; q: string; hide: boolean } = { node: -1, q: "", hide: false };
const fmt = (n: number) => n.toLocaleString("id-ID");
/** Teks cari per node (huruf kecil) — dihitung sekali per paket. */
const TXT = new WeakMap<RnPack, string[]>();
const searchTxt = (pk: RnPack) => { let a = TXT.get(pk); if (!a) { a = pk.nodes.map((n) => `${segText(pk, n.k)} ${segText(pk, n.v)}`.toLowerCase()); TXT.set(pk, a); } return a; };
const dzName = (id: string) => DISEASES.find((d) => d.id === id)?.name ?? id;

// ------------------------------------------------------------------ teks kaya, gambar & image occlusion
interface SegOpt { hub: HubView; pk: RnPack; cloze?: string; reveal?: boolean; occ?: { target?: string; reveal?: boolean; all?: boolean }; peek?: boolean }
function segs(host: HTMLElement, s: Seg[] | undefined, o: SegOpt) {
	for (const x of s ?? []) {
		if (typeof x === "string") { host.appendText(x); continue; }
		if ("t" in x) {
			const sp = host.createSpan({ text: x.t });
			if (x.f) { if (x.f & 1) sp.addClass("is-b"); if (x.f & 2) sp.addClass("is-i"); if (x.f & 4) sp.addClass("is-u"); if (x.f & 8) sp.addClass("is-code"); if (x.f & 16) sp.addClass("is-hl"); }
			if (x.c) {
				sp.addClass("mp-rn-cz");
				const hide = o.cloze === "*" || o.cloze === x.c;
				if (hide && !o.reveal) { sp.addClass("is-hidden"); sp.setText("[ … ]"); sp.setAttr("role", "button"); sp.onclick = (e) => { e.stopPropagation(); sp.removeClass("is-hidden"); sp.setText(x.t); }; }
				else if (hide && o.reveal) sp.addClass("is-ans");
			}
			continue;
		}
		if ("r" in x) { const t = segText(o.pk, o.pk.nodes[x.r]?.k) || "…"; const a = host.createSpan({ cls: "mp-rn-ref", text: t, attr: { role: "link", tabindex: "0" } }); a.onclick = (e) => { e.stopPropagation(); goNode(o.hub, x.r); }; continue; }
		if ("m" in x) { imgEl(host, x, o); continue; }
		if ("x" in x) { host.createSpan({ cls: "mp-rn-tex", text: x.x }); continue; }
		if ("s" in x) host.createSpan({ cls: "mp-rn-sep", text: " → " });
	}
}
function imgEl(host: HTMLElement, x: { m: number; w?: number; h?: number; o?: { x: number; y: number; w: number; h: number; id: string; l?: string }[] }, o: SegOpt) {
	const url = o.pk.img[x.m]; if (!url) return;
	const fig = host.createDiv("mp-rn-fig");
	if (x.w) fig.style.maxWidth = `${Math.min(Math.max(x.w, 120), 720)}px`;
	const wrap = fig.createDiv("mp-rn-imgw");
	if (x.w && x.h) wrap.style.aspectRatio = `${x.w} / ${x.h}`;
	const im = wrap.createEl("img", { attr: { src: rnImgSrc(o.hub.plugin, url), loading: "lazy", alt: "Gambar catatan", referrerpolicy: "no-referrer" } });
	im.onload = () => { wrap.style.aspectRatio = ""; };
	im.onerror = () => { wrap.addClass("is-err"); wrap.style.aspectRatio = ""; im.remove(); wrap.createDiv({ cls: "mp-rn-imgerr", text: "🖼️ Gambar belum bisa dimuat — perlu internet, atau simpan gambar offline di halaman Catatan RemNote." }); };
	const rects = x.o ?? []; if (!rects.length) return;
	const mask = (r: (typeof rects)[number], cls: string, label?: string) => {
		const m = wrap.createDiv({ cls: "mp-rn-mask " + cls });
		m.style.left = `${r.x * 100}%`; m.style.top = `${r.y * 100}%`; m.style.width = `${r.w * 100}%`; m.style.height = `${r.h * 100}%`;
		if (label) m.createSpan({ cls: "mp-rn-mask-l", text: label });
		return m;
	};
	if (o.occ) {
		// kartu image occlusion: kotak sasaran ditandai "?", kotak lain tetap tertutup (atau disembunyikan)
		for (const r of rects) {
			const isT = r.id === o.occ.target;
			if (isT) { if (o.occ.reveal) mask(r, "is-ans"); else mask(r, "is-target", "?"); }
			else if (o.occ.all) { const m = mask(r, "is-other"); m.onclick = (e) => { e.stopPropagation(); m.toggleClass("is-peek", !m.hasClass("is-peek")); }; }
		}
		return;
	}
	// mode baca: tombol untuk menutup semua label lalu membukanya satu per satu
	const bar = fig.createDiv("mp-rn-figbar");
	const b = bar.createEl("button", { cls: "mp-rn-chip", text: `🙈 Tutup ${rects.length} label`, attr: { type: "button" } });
	let on = false; const ms: HTMLElement[] = [];
	b.onclick = (e) => {
		e.stopPropagation(); on = !on; b.setText(on ? "👀 Buka semua" : `🙈 Tutup ${rects.length} label`);
		ms.splice(0).forEach((m) => m.remove());
		if (on) for (const r of rects) { const m = mask(r, "is-quiz", "?"); m.onclick = (ev) => { ev.stopPropagation(); m.toggleClass("is-peek", !m.hasClass("is-peek")); }; ms.push(m); }
	};
	if (o.peek) b.click();
}

// ------------------------------------------------------------------ garis besar (outline) catatan
function line(host: HTMLElement, pk: RnPack, i: number, o: SegOpt, hide: boolean) {
	const n = pk.nodes[i];
	const row = host.createDiv("mp-rn-line" + (n.pt ? " is-portal" : ""));
	const k = row.createDiv("mp-rn-k"); segs(k, n.k, { ...o, cloze: hide ? "*" : undefined });
	if (!n.k.length && !n.v) k.setText("·");
	if (n.v?.length) {
		row.addClass("has-v");
		const v = row.createDiv("mp-rn-v");
		if (hide) { v.addClass("is-hidden"); v.setAttr("role", "button"); v.setAttr("aria-label", "Tampilkan jawaban"); v.createSpan({ cls: "mp-rn-vh", text: "ketuk untuk lihat" }); v.onclick = (e) => { e.stopPropagation(); v.empty(); v.removeClass("is-hidden"); segs(v, n.v, o); }; }
		else segs(v, n.v, o);
	}
	return row;
}
function outline(host: HTMLElement, pk: RnPack, i: number, o: SegOpt & { open: number; hide: boolean }, depth = 0) {
	const n = pk.nodes[i];
	const kids = n.c ?? [];
	if (!kids.length) { line(host, pk, i, o, o.hide); return; }
	const det = host.createEl("details", { cls: "mp-rn-node" });
	const sum = det.createEl("summary", { cls: "mp-rn-sum" });
	line(sum, pk, i, o, o.hide);
	sum.createSpan({ cls: "mp-rn-cnt", text: String(kids.length) });
	const body = det.createDiv("mp-rn-kids");
	let drawn = false;
	const draw = () => { if (drawn) return; drawn = true; for (const c of kids) outline(body, pk, c, o, depth + 1); };
	if (depth < o.open) { det.open = true; draw(); }
	det.addEventListener("toggle", () => { if (det.open) draw(); });
}

// ------------------------------------------------------------------ kartu
function cardFace(host: HTMLElement, hub: HubView, pk: RnPack, c: RnCard, reveal: boolean) {
	const n = pk.nodes[c.n]; const o: SegOpt = { hub, pk };
	const ctx = [...nodePath(pk, c.n).slice(-2).map((i) => nodeTitle(pk, i))].filter(Boolean).join(" › ");
	if (ctx) host.createDiv({ cls: "mp-rn-cctx", text: ctx });
	const q = host.createDiv("mp-rn-cq"); const a = host.createDiv("mp-rn-ca");
	const kidsList = (into: HTMLElement) => { const ul = into.createEl("ul", { cls: "mp-rn-clist" }); for (const k of (n.c ?? []).slice(0, 14)) { const li = ul.createEl("li"); segs(li, pk.nodes[k].k, o); if (pk.nodes[k].v?.length) { li.createSpan({ cls: "mp-rn-sep", text: " → " }); segs(li, pk.nodes[k].v, o); } } if ((n.c ?? []).length > 14) into.createDiv({ cls: "mp-rn-more", text: `+${(n.c ?? []).length - 14} lagi` }); };
	if (c.k === "f") { segs(q, n.k, o); if (reveal) { if (n.v?.length) segs(a, n.v, o); else kidsList(a); } }
	else if (c.k === "b") { if (n.v?.length) segs(q, n.v, o); else kidsList(q); if (reveal) segs(a, n.k, o); }
	else if (c.k === "c") { segs(q, n.k, { ...o, cloze: c.z, reveal }); if (n.v?.length) { q.createSpan({ cls: "mp-rn-sep", text: " → " }); segs(q, n.v, { ...o, cloze: c.z, reveal }); } }
	else { const all = rnState(hub).ioAll; segs(q, n.k, { ...o, occ: { target: c.z, reveal, all } }); if (n.v?.length) segs(q, n.v, { ...o, occ: { target: c.z, reveal, all } }); }
	if (!a.childElementCount && !a.textContent) a.remove();
}
const KIND_L: Record<RnCard["k"], string> = { f: "Tanya → jawab", b: "Balik", c: "Cloze", o: "Image occlusion" };

const dayLbl = (d: number) => (d === 1 ? "besok" : d < 30 ? `${d} hr` : d < 365 ? `${Math.round(d / 30)} bln` : `${Math.round(d / 365)} th`);

/** Ulang kartu: kartu jatuh tempo dulu, lalu kartu baru (dibatasi). */
export async function openRnReview(hub: HubView, o: { title: string; ranges?: [number, number][] | null; kinds?: RnCard["k"][]; all?: boolean }) {
	const pk = await rnLoad(hub); if (!pk) return;
	const p = await rnProg(hub); const st = rnState(hub); const today = isoDay();
	let pool = pk.cards.filter((c) => (!o.ranges || inRanges(c.n, o.ranges)) && (!o.kinds || o.kinds.includes(c.k)));
	const due = pool.filter((c) => isDue(c, p, today)).sort((a, b) => (cardState(a, p).due ?? "").localeCompare(cardState(b, p).due ?? ""));
	const fresh = pool.filter((c) => cardState(c, p).fresh);
	const deck = o.all ? [...due, ...fresh, ...pool.filter((c) => !isDue(c, p, today) && !cardState(c, p).fresh)].slice(0, 40) : [...due.slice(0, st.daily), ...fresh.slice(0, st.newPer)];
	pool = [];
	if (!deck.length) { new Notice(o.ranges ? "Belum ada kartu di catatan ini." : "Tidak ada kartu jatuh tempo hari ini 🎉"); return; }
	const ov = overlay(hub, o.title, "Kartu dari catatan RemNote · ulangan berjarak", "🗂️");
	let i = 0, xp = 0; const tally = [0, 0, 0];
	const show = () => {
		ov.body.empty(); ov.key(null);
		setBar(ov, i / deck.length); ov.score.setText(`${Math.min(i + 1, deck.length)}/${deck.length}`);
		if (i >= deck.length) return end();
		const c = deck[i]; const s = cardState(c, p);
		const card = ov.body.createDiv("mp-rn-card");
		const tg = card.createDiv("mp-rn-ctag"); tg.createSpan({ text: KIND_L[c.k] }); tg.createSpan({ text: s.fresh ? "kartu baru" : `kotak ${s.b + 1}${s.due && s.due < today ? " · terlambat" : ""}` });
		const face = card.createDiv("mp-rn-face"); cardFace(face, hub, pk, c, false);
		const act = ov.body.createDiv("mp-rn-act");
		const rev = () => {
			face.empty(); cardFace(face, hub, pk, c, true); face.addClass("is-rev"); act.empty(); play("flip");
			const g = nextGaps(c, p);
			const B: [Grade, string, string][] = [[0, "😵 Lupa", "is-bad"], [1, "🤔 Ragu", "is-mid"], [2, "😎 Ingat", "is-good"]];
			for (const [k, l, cls] of B) { const b = act.createEl("button", { cls: "mp-ar-rb " + cls }); b.createSpan({ text: l }); b.createSpan({ cls: "mp-rn-gap", text: dayLbl(g[k]) }); b.onclick = () => grade(k); }
			const go = act.createEl("button", { cls: "mp-ar-link", text: "Buka catatan →" }); go.onclick = () => { ov.close(); goNode(hub, c.n); };
			ov.key((e) => { if (["1", "2", "3"].includes(e.key)) { e.preventDefault(); grade((parseInt(e.key, 10) - 1) as Grade); } });
		};
		const grade = (k: Grade) => { rnGrade(hub, p, c, k); tally[k]++; xp += k === 2 ? 6 : 4; play(k === 2 ? "coin" : "click"); i++; show(); };
		dsBtn(act, "Tampilkan jawaban", { icon: "eye", variant: "primary", block: true, on: rev });
		ov.key((e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); rev(); } });
	};
	const end = () => {
		setBar(ov, 1); ov.body.empty();
		const n = tally[0] + tally[1] + tally[2];
		const r = ov.body.createDiv("mp-ar-res");
		r.createDiv({ cls: "mp-ar-big", text: `${n} kartu` });
		r.createDiv({ cls: "mp-ar-small", text: `😎 ${tally[2]} ingat · 🤔 ${tally[1]} ragu · 😵 ${tally[0]} lupa` });
		const tomorrow = pk.cards.filter((c) => { const s = cardState(c, p); return !s.fresh && !!s.due && s.due <= isoDay(new Date(Date.now() + 864e5)); }).length;
		r.createDiv({ cls: "mp-ar-small", text: `${fmt(tomorrow)} kartu RemNote jatuh tempo sampai besok.` });
		const gain = xp + (n ? 10 : 0); if (gain) { arenaAddXp(hub, gain); r.createDiv({ cls: "mp-ar-xpg", text: `+${gain} XP` }); }
		const a = r.createDiv("mp-ar-act");
		const again = a.createEl("button", { cls: "mp-ar-btn is-primary", text: "↻ Lanjut lagi" }); again.onclick = () => { ov.close(); void openRnReview(hub, o); };
		const cl = a.createEl("button", { cls: "mp-ar-btn", text: "Selesai" }); cl.onclick = () => ov.close();
		void flushProg(); play("victory");
	};
	show();
}

/** Kuis pilihan ganda dari catatan (label :: jawaban). */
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
			if (k === q.ans) { score++; play("correct"); } else { miss.push(q); play("wrong"); }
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

function counts(pk: RnPack, p: Awaited<ReturnType<typeof rnProg>>, ranges: [number, number][] | null) {
	let cards = 0, due = 0, occ = 0, fresh = 0; const today = isoDay();
	for (const c of pk.cards) { if (ranges && !inRanges(c.n, ranges)) continue; cards++; if (c.k === "o") occ++; const s = cardState(c, p); if (s.fresh) fresh++; else if (s.due && s.due <= today) due++; }
	return { cards, due, occ, fresh };
}
function practiceRow(hub: HubView, host: HTMLElement, pk: RnPack, p: Awaited<ReturnType<typeof rnProg>>, ranges: [number, number][] | null, title: string) {
	const k = counts(pk, p, ranges);
	const row = host.createDiv("mp-rn-prow");
	if (k.cards) dsBtn(row, k.due ? `Ulang kartu (${fmt(k.due)} jatuh tempo)` : `Kartu hafalan (${fmt(k.cards)})`, { icon: "layers", variant: "primary", size: "sm", on: () => void openRnReview(hub, { title, ranges, all: !!ranges }) });
	dsBtn(row, "Kuis dari catatan", { icon: "brain", size: "sm", on: () => void openRnQuiz(hub, { title: `Kuis · ${title}`, ranges }) });
	if (k.occ) dsBtn(row, `Image occlusion (${k.occ})`, { icon: "image", size: "sm", on: () => void openRnReview(hub, { title: `Image occlusion · ${title}`, ranges, kinds: ["o"], all: true }) });
	return k;
}

// ------------------------------------------------------------------ halaman penyakit
/** Tab "Catatan RemNote" di halaman penyakit. */
export function rnDiseaseTab(hub: HubView, body: HTMLElement, dzId: string) {
	const box = body.createDiv("mp-rn-dz"); box.createDiv({ cls: "mp-rn-load", text: "Memuat catatan RemNote…" });
	void (async () => {
		const pk = await rnLoad(hub); box.empty(); if (!pk) return;
		const p = await rnProg(hub);
		const tps = pk.topics.filter((t) => t.dz.includes(dzId)).map((t) => t.n);
		if (!tps.length) { box.createDiv({ cls: "mp-small mp-muted", text: "Belum ada catatan RemNote yang tertaut ke penyakit ini." }); return; }
		const head = box.createDiv("mp-rn-dzh");
		const ht = head.createDiv("mp-grow");
		ht.createDiv({ cls: "mp-strong", text: `📒 Catatan RemNote-mu (${tps.length} topik)` });
		ht.createDiv({ cls: "mp-small mp-muted", text: "Materi tambahan dari ekspor RemNote — tersimpan di vault-mu sendiri." });
		const hb = head.createEl("button", { cls: "mp-rn-chip" + (UI.hide ? " is-on" : ""), text: UI.hide ? "👁 Tampilkan jawaban" : "🙈 Mode hafalan", attr: { type: "button", "aria-pressed": String(UI.hide) } });
		hb.onclick = () => { UI.hide = !UI.hide; body.empty(); rnDiseaseTab(hub, body, dzId); };
		practiceRow(hub, box, pk, p, rangesOf(pk, tps), dzName(dzId));
		for (const t of tps) {
			const card = box.createDiv("mp-rn-topic");
			const path = nodePath(pk, t).slice(1).map((i) => nodeTitle(pk, i)).filter(Boolean);
			if (path.length) card.createDiv({ cls: "mp-rn-path", text: path.join(" › ") });
			const tt = card.createDiv("mp-rn-ttl"); tt.createSpan({ text: nodeTitle(pk, t) });
			const open = tt.createEl("button", { cls: "mp-rn-chip", text: "Buka penuh ↗", attr: { type: "button" } }); open.onclick = () => goNode(hub, t);
			const kids = pk.nodes[t].c ?? [];
			const ob = card.createDiv("mp-rn-outline");
			for (const c of kids) outline(ob, pk, c, { hub, pk, open: 1, hide: UI.hide });
		}
	})();
}
/** Kotak kecil di tab "Kuis & kartu" penyakit. */
export function rnQuizBox(hub: HubView, host: HTMLElement, dzId: string, dzLabel: string) {
	const idx = rnIndex(hub); if (!idx?.dz[dzId]) return;
	const c = dsCard(host, { title: "Dari catatan RemNote-mu", sub: `${idx.dz[dzId]} topik tertaut — kartu (termasuk cloze & image occlusion) dan soal dari catatanmu`, icon: "book-marked", cls: "mp-rn-box" });
	const row = c.createDiv(); row.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => { const pk = await rnLoad(hub); row.empty(); if (!pk) return; const p = await rnProg(hub); const tps = pk.topics.filter((t) => t.dz.includes(dzId)).map((t) => t.n); practiceRow(hub, row, pk, p, rangesOf(pk, tps), dzLabel); })();
}

// ------------------------------------------------------------------ latihan & bagian
export function rnPracticePanel(hub: HubView, el: HTMLElement) {
	const idx = rnIndex(hub);
	if (!idx) { const c = dsCard(el, { title: "Pakai catatan RemNote-mu", sub: "Impor ekspor RemNote (.zip) — catatan jadi materi tambahan di halaman penyakit, kartu hafalan (cloze & image occlusion) dan kuis. Bisa juga membuat image occlusion sendiri.", icon: "book-marked", on: () => hub.navigate("mremnote") }); ioPracticeBtn(hub, c); return; }
	const c = dsCard(el, { title: "Catatan RemNote", sub: `${fmt(idx.cards)} kartu · ${idx.occ} image occlusion · tertaut ke ${Object.keys(idx.dz).length} penyakit`, icon: "book-marked", cls: "mp-rn-box" });
	const row = c.createDiv(); row.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => { const pk = await rnLoad(hub); row.empty(); if (!pk) return; const p = await rnProg(hub); const pr = practiceRow(hub, row, pk, p, null, "Semua catatan"); void pr; ioPracticeBtn(hub, row.querySelector(".mp-rn-prow") ?? row); const go = row.createEl("button", { cls: "mp-ds-link", text: "Buka halaman Catatan RemNote →" }); go.onclick = () => hub.navigate("mremnote"); })();
}
export function rnBagianCard(hub: HubView, el: HTMLElement, bagId: string, bagName: string) {
	const idx = rnIndex(hub); const t = idx?.bag[bagId]; if (!t) return;
	const c = dsCard(el, { title: `Catatan RemNote · ${t}`, sub: `Catatan ${bagName} dari RemNote-mu`, icon: "book-marked", cls: "mp-rn-box" });
	const row = c.createDiv(); row.createDiv({ cls: "mp-small mp-muted", text: "Memuat…" });
	void (async () => {
		const pk = await rnLoad(hub); row.empty(); if (!pk) return; const p = await rnProg(hub);
		const ns = pk.bag.filter(([, b]) => b === bagId).map(([n]) => n);
		practiceRow(hub, row, pk, p, rangesOf(pk, ns), bagName);
		for (const n of ns) { const b = row.createEl("button", { cls: "mp-ds-link", text: `Baca: ${nodeTitle(pk, n)} →` }); b.onclick = () => goNode(hub, n); }
	})();
}
/** Pencarian global (Ctrl K): judul topik catatan bila paket sudah termuat, plus pintasan cari. */
export function rnSearchHits(hub: HubView, Q: string): { t: string; s: string; ic: string; c: string; go: () => void }[] {
	if (!rnIndex(hub)) return [];
	const q = Q.trim(); if (q.length < 3) return [];
	const out: { t: string; s: string; ic: string; c: string; go: () => void }[] = [];
	const pk = rnCached();
	if (pk) {
		const ws = q.toLowerCase().split(/\s+/);
		const tx = searchTxt(pk);
		for (let i = 0; i < pk.nodes.length && out.length < 4; i++) { const n = pk.nodes[i]; if (!n.c?.length || n.v?.length) continue; if (!ws.every((w) => tx[i].includes(w))) continue; const t = nodeTitle(pk, i); if (t.length > 80) continue; out.push({ t, s: nodePath(pk, i).slice(1).map((j) => nodeTitle(pk, j)).slice(-2).join(" › ") || "Catatan RemNote", ic: "📒", c: C, go: () => goNode(hub, i) }); }
	}
	out.push({ t: `Cari "${q}" di catatan RemNote`, s: "Semua catatan, kartu & gambar", ic: "🔎", c: C, go: () => rnSearchQuery(hub, q) });
	return out;
}

// ------------------------------------------------------------------ halaman Catatan RemNote
export function renderRemNote(hub: HubView, el: HTMLElement) {
	const idx = rnIndex(hub);
	pageHead(el, { icon: "book-marked", title: "Catatan RemNote", sub: idx ? `${fmt(idx.nodes)} catatan · ${fmt(idx.cards)} kartu · ${idx.occ} image occlusion · tertaut ke ${Object.keys(idx.dz).length} penyakit MedPro` : "Jadikan catatan RemNote-mu materi tambahan di halaman penyakit, kartu hafalan (cloze & image occlusion) dan kuis.", color: C });
	if (!idx) { importBox(hub, el, true); ioSection(hub, el.createDiv()); return; }
	const host = el.createDiv("mp-rn-page"); host.createDiv({ cls: "mp-rn-load", text: "Memuat catatan…" });
	void (async () => {
		const pk = await rnLoad(hub); host.empty();
		if (!pk) { importBox(hub, el, true); ioSection(hub, el.createDiv()); return; }
		const p = await rnProg(hub);
		// latihan
		const pr = dsCard(host, { title: "Latihan dari semua catatan", icon: "sparkles", cls: "mp-rn-box" });
		const k = practiceRow(hub, pr, pk, p, null, "Semua catatan");
		pr.createDiv({ cls: "mp-small mp-muted", text: `${fmt(k.due)} jatuh tempo · ${fmt(k.fresh)} belum pernah diulang · jadwal ulangan RemNote ikut dipakai. Kartu per sesi: ${rnState(hub).daily} ulangan + ${rnState(hub).newPer} baru.` });
		// cari
		const sr = host.createDiv("mp-rn-search");
		const inp = sr.createEl("input", { cls: "mp-rn-in", attr: { type: "search", placeholder: "Cari di catatan… (mis. tatalaksana skabies)", "aria-label": "Cari di catatan RemNote" } });
		inp.value = UI.q;
		const res = host.createDiv("mp-rn-res");
		const tx = searchTxt(pk);
		const doSearch = () => { UI.q = inp.value; res.empty(); const q = inp.value.trim().toLowerCase(); if (q.length < 2) return; const ws = q.split(/\s+/); let n = 0; for (let i = 0; i < pk.nodes.length && n < 40; i++) { if (!ws.every((w) => tx[i].includes(w))) continue; const t = `${segText(pk, pk.nodes[i].k)} ${segText(pk, pk.nodes[i].v)}`; n++; const b = res.createEl("button", { cls: "mp-rn-hit", attr: { type: "button" } }); b.createDiv({ cls: "mp-rn-hit-t", text: t.length > 140 ? t.slice(0, 139) + "…" : t }); b.createDiv({ cls: "mp-rn-hit-s", text: nodePath(pk, i).slice(1).map((j) => nodeTitle(pk, j)).slice(-3).join(" › ") }); b.onclick = () => goNode(hub, pk.nodes[i].c?.length ? i : Math.max(0, pk.nodes[i].p)); } if (!n) res.createDiv({ cls: "mp-small mp-muted", text: "Tidak ditemukan." }); };
		let t = 0; inp.oninput = () => { window.clearTimeout(t); t = window.setTimeout(doSearch, 180); };
		if (UI.q) doSearch();
		// isi
		const view = host.createDiv("mp-rn-view");
		if (UI.node >= 0 && UI.node < pk.nodes.length) nodeView(hub, view, pk, p, UI.node);
		else toc(hub, view, pk);
		// image occlusion buatan sendiri
		ioSection(hub, host.createDiv());
		// kelola
		manage(hub, host, pk);
	})();
}
function toc(hub: HubView, host: HTMLElement, pk: RnPack) {
	dsSection(host, "Daftar isi", { sub: "Ketuk judul untuk membaca; spesialisasi ditautkan ke bagian klinis MedPro" });
	const e = subEnd(pk);
	const grid = host.createDiv("mp-rn-toc");
	const tl = (i: number) => { const n = pk.nodes[i]; const b = grid.createEl("button", { cls: "mp-rn-tocb", attr: { type: "button" } }); b.createDiv({ cls: "mp-rn-toct", text: nodeTitle(pk, i) || "(tanpa judul)" }); const cards = pk.cards.filter((c) => c.n >= i && c.n < e[i]).length; b.createDiv({ cls: "mp-rn-tocs", text: `${fmt(e[i] - i - 1)} catatan · ${fmt(cards)} kartu${n.c ? ` · ${n.c.length} subjudul` : ""}` }); b.onclick = () => goNode(hub, i); };
	// akar besar (mis. UKMPPD) → tampilkan anaknya; akar kecil tampil apa adanya
	for (const r of pk.roots) {
		const kids = pk.nodes[r].c ?? [];
		if (kids.length && e[r] - r > 300) { grid.createDiv({ cls: "mp-rn-tocg", text: nodeTitle(pk, r) }); for (const c of kids) { const g = pk.nodes[c].c ?? []; if (e[c] - c > 800 && g.length) { grid.createDiv({ cls: "mp-rn-tocg is-sub", text: `${nodeTitle(pk, r)} › ${nodeTitle(pk, c)}` }); for (const x of g) tl(x); } else tl(c); } }
		else tl(r);
	}
	// penyakit tertaut
	const dz = new Map<string, number[]>(); for (const t of pk.topics) for (const id of t.dz) { const a = dz.get(id); if (a) a.push(t.n); else dz.set(id, [t.n]); }
	const det = host.createEl("details", { cls: "mp-rn-dzlist" });
	det.createEl("summary", { text: `🩺 Tertaut ke ${dz.size} penyakit MedPro — ketuk untuk melihat` });
	const w = det.createDiv("mp-rn-chips");
	for (const [id] of [...dz].sort((a, b) => dzName(a[0]).localeCompare(dzName(b[0]), "id"))) { const b = w.createEl("button", { cls: "mp-rn-chip", text: dzName(id), attr: { type: "button" } }); b.onclick = () => openDisease(hub, id, "rn"); }
}
function nodeView(hub: HubView, host: HTMLElement, pk: RnPack, p: Awaited<ReturnType<typeof rnProg>>, i: number) {
	const bc = host.createDiv("mp-rn-bc");
	const home = bc.createEl("button", { cls: "mp-rn-bcb", text: "Daftar isi", attr: { type: "button" } }); home.onclick = () => { UI.node = -1; hub.scrollTopNext = true; hub.renderPage(); };
	for (const a of nodePath(pk, i)) { bc.createSpan({ text: "›" }); const b = bc.createEl("button", { cls: "mp-rn-bcb", text: nodeTitle(pk, a) || "…", attr: { type: "button" } }); b.onclick = () => goNode(hub, a); }
	const h = host.createDiv("mp-rn-vh");
	const ttl = h.createDiv("mp-rn-vt"); segs(ttl, pk.nodes[i].k, { hub, pk });
	const links = pk.topics.filter((t) => t.n === i).flatMap((t) => t.dz);
	const anc = new Set(nodePath(pk, i)); const up = pk.topics.filter((t) => anc.has(t.n)).flatMap((t) => t.dz);
	const lk = [...new Set([...links, ...up])];
	if (lk.length) { const r = h.createDiv("mp-rn-chips"); r.createSpan({ cls: "mp-small mp-muted", text: "Materi MedPro:" }); for (const id of lk.slice(0, 6)) { const b = r.createEl("button", { cls: "mp-rn-chip is-dz", text: `🩺 ${dzName(id)}`, attr: { type: "button" } }); b.onclick = () => openDisease(hub, id, "buku"); } }
	const tools = h.createDiv("mp-rn-prow");
	const hb = tools.createEl("button", { cls: "mp-rn-chip" + (UI.hide ? " is-on" : ""), text: UI.hide ? "👁 Tampilkan jawaban" : "🙈 Mode hafalan", attr: { type: "button", "aria-pressed": String(UI.hide) } });
	hb.onclick = () => { UI.hide = !UI.hide; hub.renderPage(); };
	practiceRow(hub, host, pk, p, rangesOf(pk, [i]), nodeTitle(pk, i) || "Catatan");
	if (pk.nodes[i].v?.length) { const v = host.createDiv("mp-rn-line has-v"); v.createDiv({ cls: "mp-rn-k", text: "" }); segs(v.createDiv("mp-rn-v"), pk.nodes[i].v, { hub, pk }); }
	const ob = host.createDiv("mp-rn-outline is-page");
	for (const c of pk.nodes[i].c ?? []) outline(ob, pk, c, { hub, pk, open: 2, hide: UI.hide });
	if (!pk.nodes[i].c?.length && !pk.nodes[i].v?.length) ob.createDiv({ cls: "mp-small mp-muted", text: "Catatan ini tidak punya isi di bawahnya." });
	const ctx = contextOf(pk, i); void ctx;
}
function manage(hub: HubView, host: HTMLElement, pk: RnPack) {
	dsSection(host, "Kelola catatan");
	const c = dsCard(host, { cls: "mp-rn-manage" });
	const idx = rnIndex(hub)!;
	c.createDiv({ cls: "mp-small", text: `Diimpor ${new Date(idx.made).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}${idx.exp ? ` · ekspor RemNote ${idx.exp}` : ""}. Disimpan di vault: MedPro/RemNote/ (catatan.json, progres.json${rnImgCachedCount(pk) ? ", gambar/" : ""}). Email, id akun & nama perangkat dari ekspor tidak ikut disimpan.` });
	const row = c.createDiv("mp-rn-prow");
	importBox(hub, row, false);
	const cached = rnImgCachedCount(pk);
	const st = c.createDiv({ cls: "mp-small mp-muted", text: `Gambar offline: ${cached}/${pk.img.length}. Tanpa salinan offline, gambar dimuat dari server RemNote (perlu internet).` });
	if (cached < pk.img.length) dsBtn(row, `Simpan ${pk.img.length - cached} gambar offline`, { icon: "download", size: "sm", on: async () => { const r = await rnCacheImages(hub, pk, (d, t, f) => st.setText(`Mengunduh gambar ${d}/${t}${f ? ` · ${f} gagal` : ""}…`)); st.setText(`Gambar offline: ${rnImgCachedCount(pk)}/${pk.img.length}${r.fail ? ` · ${r.fail} gagal (cek internet; gambar yang dihapus di RemNote tidak bisa diunduh)` : " ✓"}`); } });
	const io = c.createEl("label", { cls: "mp-rn-opt" }); const cb = io.createEl("input", { attr: { type: "checkbox" } }); cb.checked = rnState(hub).ioAll; io.appendText(" Image occlusion: tutup semua label (tebak satu). Matikan untuk hanya menutup label yang ditanyakan.");
	cb.onchange = () => { rnState(hub).ioAll = cb.checked; hub.plugin.requestSave(); };
	const lim = c.createDiv("mp-rn-prow");
	const sel = (lbl: string, key: "daily" | "newPer", opts: number[]) => { const l = lim.createEl("label", { cls: "mp-small", text: lbl + " " }); const s = l.createEl("select"); for (const v of opts) s.createEl("option", { text: String(v), attr: { value: String(v) } }); s.value = String(rnState(hub)[key]); s.onchange = () => { rnState(hub)[key] = Number(s.value); hub.plugin.requestSave(); }; };
	sel("Ulangan per sesi", "daily", [10, 20, 30, 50, 100]); sel("Kartu baru per sesi", "newPer", [0, 5, 10, 20, 30]);
	const del = c.createDiv("mp-rn-prow");
	dsBtn(del, "Hapus catatan dari MedPro", { icon: "trash-2", variant: "danger", size: "sm", on: async () => { if (!window.confirm("Hapus catatan RemNote dari MedPro? File asli RemNote-mu tidak terpengaruh. Progres ulangan tetap disimpan.")) return; await rnRemove(hub, false); UI.node = -1; hub.renderPage(); } });
}
function importBox(hub: HubView, host: HTMLElement, big: boolean) {
	const inp = host.createEl("input", { attr: { type: "file", accept: ".zip,.json,application/zip,application/json" } }); inp.style.display = "none";
	const status = host.createDiv({ cls: "mp-small mp-muted" });
	const run = async () => {
		const f = inp.files?.[0]; if (!f) return;
		try {
			status.setText("Mengimpor…");
			const pk = await rnImport(hub, f, (t) => status.setText(t));
			if (pk) { const dz = new Set(pk.topics.flatMap((t) => t.dz)).size; new Notice(`📒 ${fmt(pk.nodes.length)} catatan, ${fmt(pk.cards.length)} kartu diimpor — tertaut ke ${dz} penyakit MedPro.`); UI.node = -1; UI.q = ""; hub.renderPage(); }
		} catch (e) { console.error(e); status.setText(`Gagal mengimpor: ${(e as Error).message ?? e}`); new Notice("Impor RemNote gagal — lihat keterangan di halaman."); }
		inp.value = "";
	};
	inp.onchange = () => void run();
	if (big) {
		const e = dsEmpty(host, "book-marked", "Belum ada catatan RemNote", "Di RemNote: Settings → Import/Export → Export → pilih format JSON, lalu unduh file .zip-nya. Impor file itu di sini (boleh juga rem.json). Semua diproses di perangkatmu.", { label: "Pilih file ekspor RemNote", icon: "upload", on: () => inp.click() });
		const ul = e.createEl("ul", { cls: "mp-rn-how" });
		for (const t of ["Catatan tampil sebagai materi tambahan di halaman penyakit yang cocok (tab \"Catatan RemNote\").", "Kartu RemNote (tanya-jawab, balik, cloze, image occlusion) bisa diulang di MedPro — jadwal ulangan RemNote ikut dipakai.", "Kuis pilihan ganda dibuat otomatis dari catatan berformat \"label :: jawaban\".", "Gambar dimuat dari server RemNote; bisa disimpan offline ke vault."]) ul.createEl("li", { text: t });
		host.appendChild(status);
	} else dsBtn(host, "Impor ulang / perbarui", { icon: "upload", size: "sm", on: () => inp.click() });
	void setIcon;
}
