/**
 * MedPro 3.0 — kartu info struktur: nama Latin, penjelasan Indonesia, OIIA otot, jalur saraf, aliran limfe,
 * relevansi klinis, penyakit terkait, cara memeriksa, sumber (Radiopaedia/Wikipedia).
 */
import type { AObj, AGroup } from "../anat3d-store";
import { cleanEn, definition, groupChain, groupName, groups, latinFull, nameOf, objects, objsUnder } from "../anat3d-store";
import { aid, AINFO_LABEL, AInfo } from "../aid/index";
import { AnatTopic } from "../anat3d-content";
import { copyText } from "../medis";
import { acc, ibtn } from "../med-ui";
import { Ctx, openUrl, radiopaedia, wikiId } from "./ctx";
import { LAYERS, cardsFor, groupTopics, objsForTopic, tmeta, topicBody, topicCards, topicsFor } from "./topics";
import { addPinAt } from "./tools";
import { nerveTargets, nervePathObjs } from "./clin3";
import { infoExtra, sayBtn } from "./info58";

export interface InfoAct { selectGroup: (g: number) => void; selectTopic: (t: AnatTopic) => void; selectObj: (o: AObj) => void; refresh: () => void; clear: () => void }

function fields(el: HTMLElement, a: AInfo, skip: string[] = []) {
	const rows = AINFO_LABEL.filter(([k]) => a[k] && !skip.includes(k as string));
	if (!rows.length) return;
	const g = el.createDiv("mp-x3-fields");
	for (const [k, lbl, ic] of rows) {
		const r = g.createDiv("mp-x3-field");
		r.createDiv({ cls: "mp-x3-fk", text: `${ic} ${lbl}` });
		r.createDiv({ cls: "mp-x3-fv", text: String(a[k]) });
	}
}
function sources(el: HTMLElement, en: string, la: string) {
	const s = el.createDiv("mp-x3-src");
	s.createSpan({ cls: "mp-small mp-muted", text: "Pelajari lebih lanjut:" });
	const b1 = s.createEl("button", { cls: "mp-x3-srcb", text: "🩻 Radiopaedia" }); b1.onclick = () => openUrl(radiopaedia(en));
	const b2 = s.createEl("button", { cls: "mp-x3-srcb", text: "📖 Wikipedia ID" }); b2.onclick = () => openUrl(wikiId(la || en));
}

export function objCard3(c: Ctx, el: HTMLElement, o: AObj, act: InfoAct) {
	const v = c.v;
	const lay = LAYERS.find((l) => l.id === o.sys)!;
	const a = aid(o.base) ?? {};
	const card = el.createDiv("mp-x3-card");
	card.style.setProperty("--pc", lay.color);
	card.createDiv({ cls: "mp-x3-kicker", text: `${lay.icon} ${lay.label}${o.side ? (o.side === "l" ? " · kiri" : " · kanan") : ""}` });
	card.createEl("h3", { cls: "mp-x3-name", text: nameOf(o) });
	const la = latinFull(o.base);
	const sub = card.createDiv("mp-x3-names");
	if (la && la !== nameOf(o.base)) { const d = sub.createDiv({ cls: "mp-58-lal", text: `Latin: ${la} ` }); sayBtn(d, o); }
	else if (la) sayBtn(card.querySelector<HTMLElement>(".mp-x3-name") ?? sub, o);
	sub.createDiv({ text: `Inggris: ${cleanEn(o.base)}` });
	if (a.aw) sub.createDiv({ cls: "mp-x3-aw", text: `Nama awam: ${a.aw}` });
	// rantai grup
	const chain = groupChain(o.g).slice(-4);
	if (chain.length) {
		const bc = card.createDiv("mp-x3-crumbs");
		for (const g of chain) { const b = bc.createEl("button", { cls: "mp-x3-crumb", text: groupName(g) }); b.onclick = () => act.selectGroup(g.i); }
	}
	// aksi
	const ac = card.createDiv("mp-x3-acts");
	ibtn(ac, "focus", "Fokus", () => v.focus([o]), "mp-mx-sm");
	ibtn(ac, "scan", "Isolasi", () => { v.isolate([o]); v.focus([o]); act.refresh(); }, "mp-mx-sm");
	ibtn(ac, "eye-off", "Sembunyikan", () => { v.hide([o]); act.clear(); act.refresh(); }, "mp-mx-sm");
	ibtn(ac, "sparkles", "Sorot tembus", () => v.setGlow([o]), "mp-mx-sm");
	ibtn(ac, "map-pin", "Pin", () => { addPinAt(c, o.c, nameOf(o), o.base); }, "mp-mx-sm");
	ibtn(ac, "copy", "Salin", () => copyText(`${nameOf(o)} (${la || cleanEn(o.base)})${a.d ? ": " + a.d : ""}`), "mp-mx-sm");
	ibtn(ac, "layers", "Flashcard", () => void cardsFor(c.hub, [o]), "mp-mx-sm");

	if (a.d) card.createDiv({ cls: "mp-x3-desc", text: a.d });
	else if (a.o) card.createDiv({ cls: "mp-x3-desc", text: `Otot ${nameOf(o.base)}: berorigo di ${a.o.toLowerCase()} dan berinsersio di ${a.i?.toLowerCase() ?? "—"}; dipersarafi ${a.v ?? "—"}.` });
	const oina = o.sys === "4" && !!(a.o || a.i || a.v || a.a);
	fields(card, a, oina ? ["o", "i", "v", "a"] : []);
	try { infoExtra(c, card, o); } catch (e) { console.warn("info58", e); }
	if (a.k) { const k = card.createDiv("mp-x3-klinis"); k.createDiv({ cls: "mp-x3-kh", text: "🩺 Relevansi klinis" }); k.createDiv({ text: a.k }); }
	// jalur saraf / otot yang dipersarafi
	if (o.sys === "7" && (a.m || a.s || a.l)) {
		const row = card.createDiv("mp-x3-acts");
		const b = row.createEl("button", { cls: "mp-btn mp-btn-sm mp-btn-primary", text: "⚡ Tampilkan jalur & otot yang dipersarafi" });
		b.onclick = () => {
			const path = nervePathObjs(o); const mus = nerveTargets(o);
			const ls = new Set(c.layers()); ls.add("7"); if (mus.length) ls.add("4"); c.setLayers([...ls]);
			v.show([...path, ...mus]); v.select(o, [...path, ...mus].map((x) => x.i)); v.setGlow(path); v.focus([...path, ...mus.slice(0, 20)]);
			c.toast(mus.length ? `${mus.length} otot dipersarafi saraf ini (kuning)` : "Jalur saraf disorot");
		};
	}
	if (o.sys === "4" && a.v) {
		const row = card.createDiv("mp-x3-acts");
		const b = row.createEl("button", { cls: "mp-btn mp-btn-sm", text: "⚡ Cari sarafnya di model" });
		b.onclick = () => {
			const key = (a.v ?? "").replace(/\(.*?\)/g, "").split(/[,;]/)[0].replace(/^N\.\s*/i, "").trim().toLowerCase().split(" ")[0];
			const n = objects().find((x) => x.sys === "7" && (aid(x.base)?.id ?? "").toLowerCase().includes(key));
			if (n) act.selectObj(n); else c.toast("Saraf tidak ditemukan di model");
		};
	}
	const ts = topicsFor(o);
	for (const t of ts.slice(0, 2)) topicBody(c.hub, card, t, true);
	const def = definition(o.base);
	if (def) {
		const w = acc(card, "📖", "Definisi asli (Wikipedia, bahasa Inggris)", false);
		w.createDiv({ cls: "mp-a3-def", text: def });
		w.createDiv({ cls: "mp-small mp-muted", text: "Sumber: Wikipedia, lewat Z-Anatomy — CC BY-SA." });
	}
	sources(card, cleanEn(o.base), la);
}

export function groupCard3(c: Ctx, el: HTMLElement, gi: number, act: InfoAct) {
	const v = c.v; const G = groups(); const O = objects(); const g: AGroup = G[gi];
	const os = objsUnder(gi).map((i) => O[i]);
	const a = aid(g.name) ?? {};
	const card = el.createDiv("mp-x3-card");
	card.createDiv({ cls: "mp-x3-kicker", text: "🌳 Kelompok struktur" });
	card.createEl("h3", { cls: "mp-x3-name", text: groupName(g) });
	card.createDiv({ cls: "mp-x3-names", text: [latinFull(g.name), cleanEn(g.name)].filter(Boolean).join(" · ") + ` · ${new Set(os.map((x) => x.base)).size} struktur` });
	const chain = groupChain(g.parent).slice(-3);
	if (chain.length) { const bc = card.createDiv("mp-x3-crumbs"); for (const x of chain) { const b = bc.createEl("button", { cls: "mp-x3-crumb", text: groupName(x) }); b.onclick = () => act.selectGroup(x.i); } }
	const ac = card.createDiv("mp-x3-acts");
	ibtn(ac, "focus", "Fokus", () => v.focus(os), "mp-mx-sm");
	ibtn(ac, "scan", "Isolasi", () => { v.isolate(os); v.focus(os); act.refresh(); }, "mp-mx-sm");
	ibtn(ac, "eye-off", "Sembunyikan", () => { v.hide(os); v.select(null); act.refresh(); }, "mp-mx-sm");
	ibtn(ac, "sparkles", "Sorot tembus", () => v.setGlow(os), "mp-mx-sm");
	ibtn(ac, "layers", "Flashcard", () => void cardsFor(c.hub, os), "mp-mx-sm");
	if (a.d) card.createDiv({ cls: "mp-x3-desc", text: a.d });
	fields(card, a);
	if (a.k) { const k = card.createDiv("mp-x3-klinis"); k.createDiv({ cls: "mp-x3-kh", text: "🩺 Relevansi klinis" }); k.createDiv({ text: a.k }); }
	for (const t of groupTopics(g.name)) topicBody(c.hub, card, t, true);
	if (g.children.length) {
		const w = acc(card, "📂", `Subkelompok (${g.children.length})`, true);
		const row = w.createDiv("mp-x3-chips");
		for (const ch of g.children.slice(0, 80)) { const b = row.createEl("button", { cls: "mp-x3-chip", text: groupName(G[ch]) }); b.onclick = () => act.selectGroup(ch); }
	}
	const direct = g.objs.map((i) => O[i]);
	if (direct.length) {
		const w = acc(card, "🧩", `Struktur (${new Set(direct.map((x) => x.base)).size})`, true);
		const row = w.createDiv("mp-x3-chips"); const seen = new Set<string>();
		for (const o of direct) { if (seen.has(o.base)) continue; seen.add(o.base); const b = row.createEl("button", { cls: "mp-x3-chip", text: nameOf(o.base) }); b.onclick = () => act.selectObj(o); }
	}
	sources(card, cleanEn(g.name), latinFull(g.name));
}

export function topicCard3(c: Ctx, el: HTMLElement, t: AnatTopic) {
	const v = c.v; const mt = tmeta(t);
	const card = el.createDiv("mp-x3-card");
	card.style.setProperty("--pc", mt.color);
	card.createDiv({ cls: "mp-x3-kicker", text: `${mt.icon} ${mt.name}` });
	card.createEl("h3", { cls: "mp-x3-name", text: t.name });
	card.createDiv({ cls: "mp-x3-names", text: t.latin });
	const os = objsForTopic(t);
	const ac = card.createDiv("mp-x3-acts");
	if (os.length) {
		ibtn(ac, "focus", "Fokus", () => v.focus(os), "mp-mx-sm");
		ibtn(ac, "scan", "Isolasi", () => { v.isolate(os); v.focus(os); }, "mp-mx-sm");
		ibtn(ac, "sparkles", "Sorot tembus", () => v.setGlow(os), "mp-mx-sm");
	} else card.createDiv({ cls: "mp-a3-approx mp-small", text: "ℹ️ Struktur ini tidak ada di model 3D (model pria dewasa, tanpa lapisan mikroskopis). Materinya tetap bisa dipelajari di sini." });
	ibtn(ac, "copy", "Salin", () => copyText(`${t.name} (${t.latin}): ${t.fn}`), "mp-mx-sm");
	ibtn(ac, "layers", "Flashcard", () => void topicCards(c.hub, [t]), "mp-mx-sm");
	topicBody(c.hub, card, t, false);
	sources(card, t.latin || t.name, t.latin);
}
