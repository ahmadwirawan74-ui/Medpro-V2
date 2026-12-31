/**
 * MedPro 5.1 — "Materi lengkap" pemeriksaan fisik: bab-bab interaktif dari tujuan & dasar teori sampai kasus latihan.
 * • Tujuan & dasar anatomi-fisiologi → indikasi & perhatian → persiapan & komunikasi → langkah demi langkah (dengan "Mengapa?")
 *   → normal vs abnormal & interpretasi → kesalahan umum & tips OSCE → populasi khusus → dokumentasi → kasus latihan.
 * • Permainan "Urutkan langkah", mode penguji berpasangan (skor 0/1/2 per langkah + penilaian global), uji cepat per bab.
 */
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { alatBab, babBerjalan, daftarIsi, tepatKe, tujuBab } from "./ui/bab";
import { catatBaca, selesaiBaca } from "./padu/bacaan";
import type { PfMat } from "./med-pf-skdi";
import { PREP } from "./med-pf";
import { PF_X } from "./pf-extra";
import { PF_KIND_IC, PfKind, pfDeep, pfQuestion } from "./pf51/index";
import { DISEASES } from "./med-dis";
import { anatForPf, openAnat } from "./med-anat";
import { copyText } from "./medis";
import { mlist } from "./med-ui";
import { isoDay, store, save } from "./kit";
import { play } from "./sound";

interface PS { done: Record<string, string[]>; /** penanda per bab */ mk?: Record<string, string[]>; order: Record<string, number>; exam: Record<string, { pct: number; at: string }> }
const ps = (hub: HubView) => { const s = store<PS>(hub, "pfBook", () => ({ done: {}, order: {}, exam: {} })); s.done ??= {}; s.order ??= {}; s.exam ??= {}; return s; };
export const pfBookDone = (hub: HubView, id: string) => ps(hub).done[id]?.length ?? 0;
export interface PfNav { goTab: (t: string) => void; openDz: (id: string) => void; onAllDone?: () => void }

interface Ch { id: string; ic: string; t: string; kinds: PfKind[]; size: number; draw: (el: HTMLElement) => void }
function para(el: HTMLElement, t: string) { return el.createEl("p", { cls: "mp-md-p mp-ml-p", text: t }); }
function sub(el: HTMLElement, ic: string, t: string, note?: string) { const h = el.createDiv("mp-ml-sub"); h.createSpan({ cls: "mp-ml-subi", text: ic }); h.createSpan({ text: t }); if (note) h.createSpan({ cls: "mp-ml-subn", text: note }); return h; }
function autoNote(el: HTMLElement, t: string) { el.createDiv({ cls: "mp-ml-auto", text: `🤖 ${t}` }); }

// ------------------------------------------------------------------ permainan urutkan langkah
export function orderGame(hub: HubView, el: HTMLElement, x: PfMat) {
	const steps = x.steps.map(([t]) => t);
	if (steps.length < 3) { el.createDiv({ cls: "mp-small mp-muted", text: "Materi ini terlalu pendek untuk permainan urutan." }); return; }
	const box = el.createDiv("mp-pfx2-ord");
	let pool: number[] = [], got: number[] = [], miss = 0, t0 = 0;
	const start = () => { pool = steps.map((_, i) => i).sort(() => Math.random() - 0.5); if (pool.every((v, i) => v === i)) pool.reverse(); got = []; miss = 0; t0 = Date.now(); draw(); };
	const draw = () => {
		box.empty();
		const h = box.createDiv("mp-pfx2-ordh"); h.createSpan({ cls: "mp-strong", text: "🧩 Urutkan langkah" }); h.createSpan({ cls: "mp-small mp-muted", text: `${got.length}/${steps.length} · salah ${miss}` });
		const done = box.createEl("ol", { cls: "mp-pfx2-got" });
		for (const i of got) done.createEl("li", { text: steps[i] });
		if (got.length >= steps.length) {
			const pct = Math.max(0, Math.round(100 - (miss * 100) / steps.length));
			const sec = Math.round((Date.now() - t0) / 1000);
			const s = ps(hub); const prev = s.order[x.id] ?? 0; s.order[x.id] = Math.max(prev, pct); save(hub);
			play(pct >= 80 ? "chime" : "click");
			const r = box.createDiv("mp-pfx2-res " + (pct >= 80 ? "is-good" : "is-mid"));
			r.createDiv({ cls: "mp-pfx2-pct", text: `${pct}%` });
			r.createDiv({ cls: "mp-small", text: `${miss} kali salah urutan · ${sec} detik${pct > prev ? " · rekor baru! 🎉" : ""}` });
			const b = box.createEl("button", { cls: "mp-ml-mini is-main", text: "↺ Main lagi" }); b.onclick = start;
			return;
		}
		box.createDiv({ cls: "mp-small mp-muted", text: "Ketuk langkah yang dilakukan BERIKUTNYA:" });
		const g = box.createDiv("mp-pfx2-pool");
		for (const i of pool.filter((k) => !got.includes(k))) {
			const b = g.createEl("button", { cls: "mp-pfx2-pi", text: steps[i] });
			b.onclick = () => {
				if (i === got.length) { got.push(i); play("correct"); draw(); }
				else { miss++; play("wrong"); b.addClass("is-bad"); window.setTimeout(() => b.removeClass("is-bad"), 450); h.lastElementChild?.setText(`${got.length}/${steps.length} · salah ${miss}`); }
			};
		}
	};
	const intro = box.createDiv("mp-pfx2-intro");
	intro.createDiv({ cls: "mp-small", text: `Susun ${steps.length} langkah ${x.name} sesuai urutan yang benar. Rekor: ${ps(hub).order[x.id] ?? 0}%` });
	const b = intro.createEl("button", { cls: "mp-ml-mini is-main", text: "▶ Mulai" }); b.onclick = start;
}

// ------------------------------------------------------------------ mode penguji berpasangan (rubrik 0/1/2)
export function examiner(hub: HubView, el: HTMLElement, x: PfMat) {
	const w = el.createDiv("mp-pfx2-exam");
	w.createDiv({ cls: "mp-small mp-muted", text: "Untuk latihan berpasangan: teman memeragakan, Anda menilai tiap langkah 0 (tidak dilakukan), 1 (kurang tepat), 2 (benar), lalu beri penilaian global." });
	const sc: number[] = x.steps.map(() => -1);
	let glob = -1;
	const t0 = Date.now();
	const tm = w.createDiv({ cls: "mp-pf-clock mp-pfx2-clock", text: "00:00" });
	const tick = window.setInterval(() => { if (!tm.isConnected) { window.clearInterval(tick); return; } const s = Math.floor((Date.now() - t0) / 1000); tm.setText(`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`); tm.toggleClass("is-over", s > 420); }, 500);
	const tb = w.createDiv("mp-pfx2-rub");
	const steps: [string, string][] = [["Membuka: salam, identitas, informed consent, cuci tangan", ""], ...x.steps, ["Menutup: menyampaikan hasil, merapikan pasien, cuci tangan", ""]];
	sc.unshift(-1); sc.push(-1);
	const out = w.createDiv("mp-pfx2-sum");
	const upd = () => {
		const n = sc.filter((v) => v >= 0).length; const tot = sc.reduce((a, v) => a + Math.max(0, v), 0);
		out.empty();
		out.createSpan({ text: `${n}/${sc.length} dinilai · skor ${tot}/${sc.length * 2}` });
		if (n === sc.length && glob >= 0) {
			const pct = Math.round(((tot / (sc.length * 2)) * 0.8 + (glob / 4) * 0.2) * 100);
			const r = out.createSpan({ cls: "mp-pfx2-final " + (pct >= 75 ? "is-good" : pct >= 60 ? "is-mid" : "is-bad"), text: ` → nilai akhir ${pct}% (${pct >= 75 ? "LULUS" : pct >= 60 ? "BATAS" : "BELUM LULUS"})` });
			r.setAttr("title", "80% rubrik langkah + 20% penilaian global");
			const s = ps(hub); s.exam[x.id] = { pct, at: isoDay() }; save(hub);
		}
	};
	steps.forEach(([t, how], i) => {
		const row = tb.createDiv("mp-pfx2-rr");
		const tt = row.createDiv("mp-grow"); tt.createDiv({ cls: "mp-strong", text: `${i === 0 || i === steps.length - 1 ? "•" : i}. ${t}` }); if (how) tt.createDiv({ cls: "mp-small mp-muted mp-pfx2-how", text: how });
		const seg = row.createDiv("mp-pfx2-seg");
		[0, 1, 2].forEach((v) => { const b = seg.createEl("button", { cls: "mp-pfx2-sb is-" + v, text: String(v) }); b.onclick = () => { sc[i] = v; seg.querySelectorAll("button").forEach((z) => z.removeClass("is-on")); b.addClass("is-on"); upd(); }; });
	});
	const g = w.createDiv("mp-pfx2-glob"); g.createSpan({ cls: "mp-strong", text: "Penilaian global: " });
	["Tidak lulus", "Batas", "Lulus", "Baik", "Sangat baik"].forEach((l, v) => { const b = g.createEl("button", { cls: "mp-pfx2-gb", text: l }); b.onclick = () => { glob = v; g.querySelectorAll("button").forEach((z) => z.removeClass("is-on")); b.addClass("is-on"); upd(); }; });
	upd();
}

// ------------------------------------------------------------------ uji cepat
function quick(hub: HubView, host: HTMLElement, x: PfMat, kinds: PfKind[], onRight: () => void) {
	let seed = (Date.now() % 100000) + kinds.length * 7;
	const draw = () => {
		host.empty();
		const q = pfQuestion(x, kinds, seed);
		if (!q) { host.createDiv({ cls: "mp-small mp-muted", text: "Belum ada soal untuk bab ini." }); return; }
		const card = host.createDiv("mp-ml-qq");
		const k = card.createDiv("mp-ml-qk"); k.createSpan({ text: `${PF_KIND_IC[q.kind]} ${q.kind}` }); k.createSpan({ cls: "mp-ml-qkx", text: "Uji cepat" });
		card.createDiv({ cls: "mp-ml-qt", text: q.q });
		if (q.sub) card.createDiv({ cls: "mp-ml-qs", text: q.sub });
		const ol = card.createDiv("mp-ml-qo");
		const bs = q.opts.map((o, i) => { const b = ol.createEl("button", { cls: "mp-ml-qb" }); b.createSpan({ cls: "mp-ml-qbl", text: "ABCD"[i] }); b.createSpan({ text: o }); return b; });
		bs.forEach((b, i) => b.onclick = () => {
			bs.forEach((z, j) => { z.disabled = true; if (j === q.ans) z.addClass("is-right"); });
			const ok = i === q.ans; if (!ok) b.addClass("is-wrong"); play(ok ? "correct" : "wrong");
			const why = card.createDiv({ cls: "mp-ml-qw " + (ok ? "is-good" : "is-bad") }); why.createSpan({ cls: "mp-strong", text: ok ? "✅ Tepat! " : "❌ Belum tepat. " }); why.createSpan({ text: q.why });
			if (ok) onRight();
			const nx = card.createDiv("mp-ml-qn"); const a = nx.createEl("button", { cls: "mp-ml-mini is-main", text: "🔁 Soal lain" }); a.onclick = () => { seed += 97; draw(); };
		});
	};
	draw();
	
}

// ------------------------------------------------------------------ bab
function chapters(hub: HubView, x: PfMat, nav: PfNav, color: string): Ch[] {
	const dp = pfDeep(x.id); const px = PF_X[x.g];
	const size = (...xs: (string | string[] | undefined)[]) => xs.flat().filter(Boolean).join(" ").length;
	const out: Ch[] = [];
	const add = (c: Ch) => { if (c.size > 0) out.push(c); };
	add({ id: "tujuan", ic: "🎯", t: "Tujuan & dasar teori", kinds: ["Dasar", "Indikasi"], size: size(x.goal, dp?.dasar) + 100, draw: (el) => {
		const df = el.createDiv("mp-ml-def"); df.createDiv({ cls: "mp-ml-defk", text: "Tujuan" }); df.createDiv({ cls: "mp-ml-deft", text: x.goal });
		if (dp?.dasar.length) { sub(el, "📖", "Dasar anatomi, fisiologi & prinsip"); for (const t of dp.dasar) para(el, t); }
		else autoNote(el, "Dasar teori untuk materi ini sedang dilengkapi.");
		const an = anatForPf(x.id);
		if (an.length) { sub(el, "🫀", "Anatomi terkait (atlas 3D)"); const w = el.createDiv("mp-dz-links mp-ml-chips"); for (const { s: sy, p: pt } of an.slice(0, 12)) { const b = w.createEl("button", { cls: "mp-md-rchip is-link", text: `${sy.icon} ${pt.name}` }); b.onclick = () => openAnat(hub, sy.id, pt.id); } }
	} });
	add({ id: "indikasi", ic: "📋", t: "Indikasi & perhatian", kinds: ["Indikasi"], size: size(dp?.ind, dp?.ci), draw: (el) => {
		if (dp?.ind.length) { sub(el, "📋", "Indikasi"); mlist(el, dp.ind); }
		if (dp?.ci?.length) { sub(el, "⛔", "Perhatian / kontraindikasi"); const b = el.createDiv("mp-dzx-rf"); const ul = b.createEl("ul"); for (const t of dp.ci) ul.createEl("li", { text: t }); }
	} });
	add({ id: "siap", ic: "🤝", t: "Persiapan & komunikasi", kinds: ["Kesalahan"], size: size(PREP, x.prep, dp?.prep, x.tools, dp?.ucap), draw: (el) => {
		if (x.tools.length) { sub(el, "🧰", "Alat & bahan"); const w = el.createDiv("mp-dz-links mp-ml-chips"); for (const t of x.tools) w.createSpan({ cls: "mp-md-rchip", text: `🧰 ${t}` }); }
		sub(el, "🤝", "Persiapan pasien & pemeriksa"); mlist(el, [...PREP, ...x.prep, ...(dp?.prep ?? [])]);
		const ucap = [...(dp?.ucap ?? []), ...(px?.ucap ? [px.ucap] : [])];
		if (ucap.length) { sub(el, "💬", "Contoh kalimat kepada pasien"); const w = el.createDiv("mp-pfx2-say"); for (const t of ucap) w.createDiv({ cls: "mp-pfx2-bub", text: t }); }
	} });
	add({ id: "langkah", ic: "🧭", t: "Langkah demi langkah", kinds: ["Urutan", "Langkah"], size: size(x.steps.map(([a, b]) => a + b), dp?.why), draw: (el) => {
		const ol = el.createEl("ol", { cls: "mp-pfx2-steps" }); ol.style.setProperty("--c", color);
		x.steps.forEach(([t, how], i) => {
			const li = ol.createEl("li", { cls: "mp-pfx2-st" });
			li.createSpan({ cls: "mp-pfx2-n", text: String(i + 1) });
			const b = li.createDiv("mp-grow"); b.createDiv({ cls: "mp-strong", text: t }); if (how) b.createDiv({ cls: "mp-small mp-pfx2-how", text: how });
			const why = dp?.why?.[i];
			if (why) { const btn = b.createEl("button", { cls: "mp-ml-mini mp-pfx2-whyb", text: "💡 Mengapa?" }); const wd = b.createDiv({ cls: "mp-pfx2-why", text: why }); btn.onclick = () => { wd.toggleClass("is-open", !wd.hasClass("is-open")); btn.toggleClass("is-on", wd.hasClass("is-open")); }; }
		});
		const a = el.createDiv("mp-ml-act");
		const l = a.createEl("button", { cls: "mp-ml-mini is-main", text: "🧠 Latihan ingat-ungkap" }); l.onclick = () => nav.goTab("latih");
		const o = a.createEl("button", { cls: "mp-ml-mini", text: "⏱️ Mode OSCE" }); o.onclick = () => nav.goTab("__osce");
	} });
	add({ id: "temuan", ic: "🔍", t: "Normal vs abnormal & interpretasi", kinds: ["Interpretasi", "Temuan", "Normal"], size: size(x.normal, x.abn.map(([a, b]) => a + b), dp?.inter), draw: (el) => {
		sub(el, "✅", "Temuan normal"); mlist(el, x.normal);
		if (x.abn.length) {
			sub(el, "🔍", `Temuan abnormal → makna klinis (${x.abn.length})`);
			const w = el.createDiv("mp-dzx-tw"); const sc = w.createDiv("mp-dzx-ts"); const t = sc.createEl("table", { cls: "mp-dzx-t mp-ml-t" });
			const hr = t.createEl("thead").createEl("tr"); hr.createEl("th", { text: "Temuan" }); hr.createEl("th", { text: "Makna klinis" });
			const tb = t.createEl("tbody"); for (const [a, b] of x.abn) { const tr = tb.createEl("tr"); tr.createEl("th", { text: a }); tr.createEl("td", { text: b }); }
		}
		if (dp?.inter?.length) { sub(el, "🧠", "Penalaran klinis"); mlist(el, dp.inter); }
		const dz = x.dz.map((id) => DISEASES.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => !!d);
		if (dz.length) { sub(el, "🩺", "Penyakit terkait"); const w2 = el.createDiv("mp-dz-links mp-ml-chips"); for (const d of dz) { const b = w2.createEl("button", { cls: "mp-md-rchip is-link", text: d.name }); b.onclick = () => nav.openDz(d.id); } }
	} });
	add({ id: "salah", ic: "⚠️", t: "Kesalahan umum & tips OSCE", kinds: ["Kesalahan"], size: size(dp?.salah, px?.salah, x.key, x.tips, dp?.osce), draw: (el) => {
		const sl = [...(dp?.salah ?? []), ...(px?.salah ?? [])];
		if (sl.length) { sub(el, "⚠️", "Kesalahan yang sering terjadi"); const k = el.createDiv("mp-pfx2-bad"); for (const t of [...new Set(sl)]) { const r = k.createDiv("mp-pfx2-badr"); r.createSpan({ text: "✗" }); r.createDiv({ text: t }); } }
		if (x.key.length) { sub(el, "⭐", "Poin kritis yang dinilai penguji"); mlist(el, x.key); }
		const tips = [...x.tips, ...(dp?.osce ?? [])];
		if (tips.length) { sub(el, "💡", "Tips"); const k = el.createDiv("mp-ml-pearls"); for (const t of tips) { const r = k.createDiv("mp-ml-pearl"); r.createSpan({ text: "💡" }); r.createDiv({ text: t }); } }
		if (px?.urut) { sub(el, "🧭", "Urutan sistematis sistem ini"); el.createDiv({ cls: "mp-pfx2-urut", text: px.urut }); }
	} });
	if (dp?.khusus?.length) add({ id: "khusus", ic: "👪", t: "Anak, lansia, hamil & kondisi khusus", kinds: ["Kesalahan", "Interpretasi"], size: size(dp.khusus), draw: (el) => mlist(el, dp.khusus) });
	add({ id: "doc", ic: "📝", t: "Dokumentasi", kinds: ["Normal"], size: size(x.doc), draw: (el) => {
		el.createDiv({ cls: "mp-pfx2-doc", text: x.doc });
		const a = el.createDiv("mp-ml-act");
		const c = a.createEl("button", { cls: "mp-ml-mini is-main", text: "📋 Salin" }); c.onclick = () => copyText(x.doc, "Dokumentasi disalin");
		const e = a.createEl("button", { cls: "mp-ml-mini", text: "✏️ Ubah templat & kirim ke CPPT" }); e.onclick = () => nav.goTab("doc");
	} });
	add({ id: "latih", ic: "🎮", t: "Kasus & latihan interaktif", kinds: ["Interpretasi", "Urutan", "Temuan"], size: 300 + size(dp?.kasus?.map((k) => k.s + k.a)), draw: (el) => {
		for (const k of dp?.kasus ?? []) {
			const c = el.createDiv("mp-ml-case");
			c.createDiv({ cls: "mp-ml-casek", text: "📋 Kasus" }); c.createDiv({ cls: "mp-ml-cases", text: k.s }); c.createDiv({ cls: "mp-ml-caseq", text: `❓ ${k.q}` });
			const ans = c.createDiv("mp-ml-casea"); ans.createDiv({ cls: "mp-strong", text: "💡 Pembahasan" }); ans.createDiv({ text: k.a });
			const b = c.createEl("button", { cls: "mp-ml-mini is-main", text: "Buka pembahasan" }); b.onclick = () => { c.addClass("is-open"); b.remove(); };
		}
		orderGame(hub, el, x);
		const ex = el.createEl("details", { cls: "mp-ml-frame" }); ex.createEl("summary", { text: "👥 Mode penguji berpasangan (rubrik 0/1/2)" });
		let built = false; ex.ontoggle = () => { if (ex.open && !built) { built = true; examiner(hub, ex, x); } };
	} });
	return out;
}

let JUMP = "";
/** Minta materi pemeriksaan membuka bab tertentu saat digambar berikutnya. */
export function pfJump(ch: string) { JUMP = ch; }
export function pfBookTab(hub: HubView, body: HTMLElement, x: PfMat, nav: PfNav, color: string) {
	const s = ps(hub);
	const chs = chapters(hub, x, nav, color);
	const done = new Set((s.done[x.id] ?? []).filter((id) => chs.some((c) => c.id === id)));
	const dp = pfDeep(x.id);
	const wrap = body.createDiv("mp-ml");
	wrap.style.setProperty("--c", color);
	const map = wrap.createDiv("mp-ml-map");
	const mh = map.createDiv("mp-ml-maph");
	const mt = mh.createDiv("mp-grow");
	mt.createDiv({ cls: "mp-ml-mapt", text: "📘 Materi lengkap pemeriksaan" });
	mt.createDiv({ cls: "mp-ml-maps", text: `${chs.length} bab · ${x.steps.length} langkah · ${x.abn.length} temuan${dp ? " · ✍️ materi pendalaman 5.1" : ""}` });
	const ring = mh.createDiv("mp-ml-ring");
	const toc = map.createDiv("mp-ml-toc");
	const tb: Record<string, HTMLButtonElement> = {};
	const els: Record<string, HTMLElement> = {};
	chs.forEach((c, i) => { const b = toc.createEl("button", { cls: "mp-ml-tc" }); b.style.setProperty("--i", String(i)); b.createSpan({ cls: "mp-ml-tcn", text: String(i + 1) }); b.createSpan({ cls: "mp-ml-tci", text: c.ic }); b.createSpan({ cls: "mp-ml-tct", text: c.t }); b.createSpan({ cls: "mp-ml-tcok", text: "✓" }); b.onclick = () => { els[c.id]?.scrollIntoView({ behavior: "smooth", block: "start" }); els[c.id]?.addClass("is-flash"); window.setTimeout(() => els[c.id]?.removeClass("is-flash"), 900); }; tb[c.id] = b; });
	const paint = () => { const n = chs.filter((c) => done.has(c.id)).length; ring.empty(); ring.style.setProperty("--p", String(Math.round((n * 100) / chs.length))); ring.createDiv({ cls: "mp-ml-ringv", text: `${n}/${chs.length}` }); ring.createDiv({ cls: "mp-ml-ringl", text: "dipahami" }); for (const c of chs) tb[c.id].toggleClass("is-done", done.has(c.id)); };
	const mark = (c: Ch, on: boolean) => { const before = done.size; if (on) done.add(c.id); else done.delete(c.id); s.done[x.id] = [...done]; save(hub); paint(); if (on && done.size === chs.length && before < chs.length) { selesaiBaca(hub, "pf", x.id); play("victory"); nav.onAllDone?.(); } };
	const area = wrap.createDiv("mp-ml-area");
	chs.forEach((c, i) => {
		const sec = area.createDiv("mp-ml-ch" + (done.has(c.id) ? " is-done" : "")); els[c.id] = sec; sec.setAttr("data-ch", c.id);
		const h = sec.createDiv("mp-ml-chh"); h.createSpan({ cls: "mp-ml-chn", text: String(i + 1) }); h.createSpan({ cls: "mp-ml-chi", text: c.ic }); h.createEl("h3", { cls: "mp-ml-cht", text: c.t }); const ok = h.createSpan({ cls: "mp-ml-chok" }); setIcon(ok, "check-circle-2");
		const b = sec.createDiv("mp-ml-chb"); alatBab(hub, h, sec, b, { judul: `${x.name} — ${c.t}`, bab: c.t, lipat: true, tanda: () => !!s.mk?.[x.id]?.includes(c.id), setTanda: (on) => { s.mk ??= {}; const L = (s.mk[x.id] ?? []).filter((y) => y !== c.id); if (on) L.push(c.id); if (L.length) s.mk[x.id] = L; else delete s.mk[x.id]; save(hub); tb[c.id].toggleClass("is-mark", on); } });
		try { c.draw(b); } catch (e) { console.error(e); }
		const f = sec.createDiv("mp-ml-chf");
		const qb = f.createEl("button", { cls: "mp-ml-mini", text: "🧠 Uji cepat" });
		const pk = f.createEl("button", { cls: "mp-ml-mini mp-ml-pk" + (done.has(c.id) ? " is-on" : ""), text: done.has(c.id) ? "✓ Sudah paham" : "Saya paham bab ini" });
		const qh = sec.createDiv("mp-ml-qhost");
		const setOn = (on: boolean) => { mark(c, on); sec.toggleClass("is-done", on); pk.toggleClass("is-on", on); pk.setText(on ? "✓ Sudah paham" : "Saya paham bab ini"); };
		qb.onclick = () => { qb.remove(); quick(hub, qh, x, c.kinds, () => { if (!done.has(c.id)) setOn(true); }); };
		pk.onclick = () => setOn(!done.has(c.id));
	});
	paint(); const lompat = (i: number) => tb[chs[i].id].click(), isi = daftarIsi(hub, wrap, () => chs.map((c) => ({ t: c.t, ic: c.ic, done: done.has(c.id), mark: !!s.mk?.[x.id]?.includes(c.id) })), lompat);
	babBerjalan(area, () => chs.map((c) => els[c.id]), (i) => { chs.forEach((c, j) => tb[c.id].toggleClass("is-cur", i === j)); isi.paint(i); const c = chs[i]; if (c && done.size < chs.length) catatBaca(hub, { j: "pf", id: x.id, n: x.name, bab: c.id, bt: c.t, i, dari: chs.length }); });
	if (JUMP) { const j = chs.findIndex((c) => c.id === JUMP); JUMP = ""; if (j >= 0) tujuBab(wrap); if (j >= 0) window.setTimeout(() => { const e = els[chs[j].id]; if (e?.isConnected) tepatKe(e); }, 160); }
	if (!dp) body.createDiv({ cls: "mp-ml-auto", text: "🤖 Materi pendalaman (dasar teori, indikasi, alasan tiap langkah, kesalahan umum, kasus) untuk pemeriksaan ini sedang dilengkapi; bab lain tersusun dari materi dasar." });
	body.createDiv({ cls: "mp-small mp-muted mp-ml-foot", text: "Ditulis ulang dengan bahasa sendiri merujuk Macleod's Clinical Examination 15th ed., Bates' Guide 13th ed., modul keterampilan klinis FK Indonesia & rubrik OSCE." });
}
