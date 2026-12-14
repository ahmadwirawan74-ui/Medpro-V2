/** MedPro 3.0 — materi topik anatomi (dari atlas 1.x–2.x), pohon struktur, dan flashcard. */
import { Notice } from "obsidian";
import type { HubView } from "../hub-view";
import { AObj, cleanEn, groupChain, groupName, groups, hasIdName, latinOf, nameOf, objects, objsUnder } from "../anat3d-store";
import { AnatTopic, TOPICS } from "../anat3d-content";
import { DISEASES } from "../med-dis";
import { PFM } from "../med-pf-skdi";
import { openDisease } from "../medis3";
import { openPfMat } from "../med-pfui";
import { acc, mlist } from "../med-ui";
import { play } from "../sound";
export const LAYERS: { id: string; label: string; icon: string; color: string }[] = [
	{ id: "9", label: "Kulit", icon: "🧍", color: "#f97316" },
	{ id: "4", label: "Otot", icon: "💪", color: "#ef4444" },
	{ id: "1", label: "Tulang", icon: "🦴", color: "#78716c" },
	{ id: "3", label: "Sendi & ligamen", icon: "🦵", color: "#8b5cf6" },
	{ id: "5", label: "Jantung & pembuluh", icon: "🫀", color: "#dc2626" },
	{ id: "7", label: "Saraf & indra", icon: "🧠", color: "#eab308" },
	{ id: "8", label: "Organ dalam", icon: "🫁", color: "#0ea5e9" },
	{ id: "6", label: "Limfoid", icon: "🟢", color: "#16a34a" },
	// 5.6: khusus model perempuan (HRA)
	{ id: "10", label: "Reproduksi & payudara", icon: "♀️", color: "#db2777" },
	{ id: "11", label: "Kehamilan (plasenta)", icon: "🤰", color: "#a855f7" },
];
export const PRESETS: { label: string; on: string[] }[] = [
	{ label: "Kerangka", on: ["1"] }, { label: "Otot", on: ["4", "1"] }, { label: "Organ", on: ["8", "5", "1"] },
	{ label: "Saraf", on: ["7", "1"] }, { label: "Sirkulasi", on: ["5", "8"] }, { label: "Kulit", on: ["9"] }, { label: "Semua", on: ["1", "3", "4", "5", "6", "7", "8"] },
];
/** 5.6: preset lapisan model perempuan. */
export const PRESETS_F: { label: string; on: string[] }[] = [
	{ label: "Kerangka", on: ["1"] }, { label: "Otot", on: ["4", "1"] }, { label: "Organ", on: ["8", "5", "10", "1"] }, { label: "Reproduksi", on: ["10", "1"] },
	{ label: "Kehamilan", on: ["10", "11", "1"] }, { label: "Saraf", on: ["7", "1"] }, { label: "Sirkulasi", on: ["5", "8"] }, { label: "Kulit", on: ["9"] },
	{ label: "Semua", on: ["1", "3", "4", "5", "6", "7", "8", "10"] },
];
/** Kelompok topik materi (dari atlas versi 1.0). */
export const TOPIC_META: Record<string, { name: string; icon: string; color: string }> = {
	kulit: { name: "Kulit (integumen)", icon: "🧴", color: "#f97316" }, otot: { name: "Otot (muskuloskeletal)", icon: "💪", color: "#ef4444" },
	tulang: { name: "Tulang (skeleton)", icon: "🦴", color: "#64748b" }, saraf: { name: "Otak & saraf pusat", icon: "🧠", color: "#8b5cf6" },
	jantung: { name: "Jantung", icon: "🫀", color: "#dc2626" }, paru: { name: "Paru & saluran napas", icon: "🫁", color: "#0ea5e9" },
	cerna: { name: "Saluran cerna & hepatobilier", icon: "🫃", color: "#f59e0b" }, ginjal: { name: "Ginjal & saluran kemih", icon: "🫘", color: "#b45309" },
	"repro-w": { name: "Reproduksi wanita", icon: "♀️", color: "#db2777" }, "repro-p": { name: "Reproduksi pria", icon: "♂️", color: "#2563eb" },
	endokrin: { name: "Sistem endokrin", icon: "🦋", color: "#7c3aed" }, mata: { name: "Mata", icon: "👁️", color: "#06b6d4" }, telinga: { name: "Telinga", icon: "👂", color: "#0891b2" },
};
/** Lapisan yang sebaiknya tampil untuk tiap kelompok topik. */
export const TOPIC_LAYERS: Record<string, string[]> = {
	kulit: ["9"], otot: ["4", "1"], tulang: ["1"], saraf: ["7"], jantung: ["5"], paru: ["8", "1"], cerna: ["8"], ginjal: ["8", "5"],
	"repro-w": ["8", "10"], "repro-p": ["8", "1"], endokrin: ["8", "7"], mata: ["7"], telinga: ["7", "1"],
};


let BASE2T: Map<string, AnatTopic[]> | null = null;
let GROUP2T: Map<string, AnatTopic[]> | null = null;
export function topicIndex() {
	if (BASE2T && GROUP2T) return;
	BASE2T = new Map(); GROUP2T = new Map();
	for (const t of TOPICS) for (const x of t.t) {
		if (x.startsWith("g:")) { const a = GROUP2T.get(x.slice(2)) ?? []; a.push(t); GROUP2T.set(x.slice(2), a); }
		else if (!x.startsWith("sys:")) { const a = BASE2T.get(x) ?? []; a.push(t); BASE2T.set(x, a); }
	}
}
/** Topik materi yang menaungi objek ini (langsung atau lewat grupnya). */
export function topicsFor(o: AObj): AnatTopic[] {
	topicIndex();
	const out = [...(BASE2T!.get(o.base) ?? [])];
	for (const g of groupChain(o.g)) for (const t of GROUP2T!.get(g.name) ?? []) if (!out.includes(t)) out.push(t);
	if (o.sys === "9" && !out.length) out.push(...TOPICS.filter((t) => t.t.includes("sys:9")).slice(0, 1));
	return out;
}
/** Objek 3D untuk sebuah topik. */
export function objsForTopic(t: AnatTopic): AObj[] {
	const O = objects(); const G = groups();
	const out: AObj[] = [];
	for (const x of t.t) {
		if (x.startsWith("g:")) { const g = G.find((gg) => gg.name === x.slice(2)); if (g) out.push(...objsUnder(g.i).map((i) => O[i])); }
		else if (x.startsWith("sys:")) out.push(...O.filter((o) => o.sys === x.slice(4) && !o.defHidden));
		else out.push(...O.filter((o) => o.base === x));
	}
	return t.side ? out.filter((o) => !o.side || o.side === t.side) : out;
}
export const tmeta = (t: AnatTopic) => TOPIC_META[t.topic] ?? { name: t.topicName, icon: "🫀", color: "#e11d48" };

// ---------------- API untuk modul lain (bentuk {s, p} dipertahankan) ----------------
export type Ref = { s: { id: string; name: string; icon: string; color: string }; p: { id: string; name: string } };
export const ref = (t: AnatTopic): Ref => ({ s: { id: t.topic, ...tmeta(t) }, p: { id: t.id, name: t.name } });

export function topicBody(hub: HubView, card: HTMLElement, t: AnatTopic, titled: boolean) {
	const wrap = card.createDiv("mp-a3-topic");
	if (titled) wrap.createDiv({ cls: "mp-a3-topic-h", text: `📚 ${t.name}` });
	if (t.approx) wrap.createDiv({ cls: "mp-a3-approx mp-small", text: "ℹ️ " + t.approx });
	wrap.createDiv({ cls: "mp-an-fn", text: t.fn });
	if (t.det) { const d = acc(wrap, "🔬", "Detail anatomi", false); d.createDiv({ cls: "mp-small", text: t.det }); }
	if (t.k.length) { const k = acc(wrap, "🩺", "Relevansi klinis", true); mlist(k, t.k); }
	const dz = t.dz.map((id) => DISEASES.find((d) => d.id === id)).filter(Boolean) as typeof DISEASES;
	if (dz.length) {
		const w = acc(wrap, "🦠", `Penyakit terkait (${dz.length})`, true);
		const row = w.createDiv("mp-an-dz");
		for (const d of dz) { const b = row.createEl("button", { cls: "mp-md-rchip is-link", text: d.name }); b.onclick = () => openDisease(hub, d.id); }
	}
	const pf = t.pf.map((id) => PFM.find((x) => x.id === id)).filter(Boolean) as typeof PFM;
	if (pf.length) {
		const w = acc(wrap, "🔍", "Cara memeriksa", false);
		const row = w.createDiv("mp-an-dz");
		for (const x of pf) { const b = row.createEl("button", { cls: "mp-md-rchip is-link", text: x.name }); b.onclick = () => openPfMat(hub, x.id); }
	}
}

export function renderMateri(hub: HubView, el: HTMLElement, pick: (t: AnatTopic) => void, seenBases: string[] = []) {
	el.createDiv({ cls: "mp-small mp-muted", text: `${TOPICS.length} materi anatomi berbahasa Indonesia, lengkap dengan relevansi klinis, penyakit terkait, dan cara memeriksa. Ketuk untuk melihatnya di model 3D.` });
	const byT = new Map<string, AnatTopic[]>();
	for (const t of TOPICS) { const a = byT.get(t.topic) ?? []; a.push(t); byT.set(t.topic, a); }
	const seen = new Set(seenBases);
	for (const [k, ts] of byT) {
		const mt = TOPIC_META[k] ?? { name: k, icon: "🫀", color: "#e11d48" };
		const w = acc(el, mt.icon, `${mt.name} (${ts.length})`, false);
		const row = w.createDiv("mp-an-list");
		for (const t of ts) {
			const b = row.createEl("button", { cls: "mp-an-li" + (!t.t.length ? " is-flat" : "") + (t.t.some((x) => seen.has(x)) ? " is-seen" : ""), text: t.name });
			b.style.setProperty("--c", mt.color);
			if (!t.t.length) b.title = "Tanpa model 3D";
			b.onclick = () => pick(t);
		}
	}
}
export function renderTree(el: HTMLElement, layers: () => string[], pickObj: (o: AObj) => void, pickGroup: (g: number) => void) {
	const G = groups(); const O = objects();
	const lay = new Set(layers());
	el.createDiv({ cls: "mp-small mp-muted", text: "Jelajahi hierarki Terminologia Anatomica. Ketuk nama grup untuk menyorot seluruh anggotanya." });
	const hasVisible = (gi: number) => objsUnder(gi).some((i) => lay.has(O[i].sys));
	const roots = G.filter((g) => g.parent < 0 && hasVisible(g.i));
	const build = (parent: HTMLElement, gi: number, depth: number) => {
		const g = G[gi];
		const d = parent.createEl("details", { cls: "mp-a3-tnode" });
		const s = d.createEl("summary");
		const nm = s.createSpan({ cls: "mp-a3-tname", text: groupName(g) });
		s.createSpan({ cls: "mp-a3-tcount", text: String(objsUnder(gi).filter((i) => lay.has(O[i].sys)).length) });
		nm.onclick = (e) => { e.preventDefault(); pickGroup(gi); };
		let built = false;
		d.addEventListener("toggle", () => {
			if (!d.open || built) return; built = true;
			const inner = d.createDiv("mp-a3-tkids");
			for (const c of g.children) if (hasVisible(c)) build(inner, c, depth + 1);
			const seen = new Set<string>();
			for (const i of g.objs) {
				const o = O[i]; if (!lay.has(o.sys) || seen.has(o.base)) continue; seen.add(o.base);
				const b = inner.createEl("button", { cls: "mp-a3-tleaf" + (hasIdName(o.base) ? " is-id" : ""), text: nameOf(o.base) });
				b.onclick = () => pickObj(o);
			}
		});
	};
	if (!roots.length) el.createDiv({ cls: "mp-small mp-muted", text: "Aktifkan minimal satu lapisan." });
	for (const r of roots) build(el, r.i, 0);
}


export async function cardsFor(hub: HubView, os: AObj[]) {
	const seen = new Set<string>(); const L: string[] = [];
	for (const o of os) {
		if (seen.has(o.base)) continue; seen.add(o.base);
		const lat = latinOf(o.base); const nm = nameOf(o.base);
		const ts = topicsFor(o).filter((t) => !t.t.includes("sys:9"));
		if (lat && lat !== nm) L.push(`Nama Latin ${nm}? :: ${lat}`);
		else L.push(`Nama Indonesia/Latin untuk "${cleanEn(o.base)}"? :: ${nm}`);
		for (const t of ts.slice(0, 1)) { L.push(`Fungsi ${t.name}? :: ${t.fn}`); if (t.k[0]) L.push(`Relevansi klinis ${t.name}? :: ${t.k.join("; ")}`); }
	}
	await writeCards(hub, L);
}
export async function topicCards(hub: HubView, ts: AnatTopic[]) {
	const L: string[] = [];
	for (const t of ts) { L.push(`Fungsi ${t.name}? :: ${t.fn}`); if (t.k[0]) L.push(`Relevansi klinis ${t.name}? :: ${t.k.join("; ")}`); if (t.latin) L.push(`Nama Latin ${t.name}? :: ${t.latin}`); }
	await writeCards(hub, L);
}
export async function writeCards(hub: HubView, lines: string[]) {
	if (!lines.length) return;
	const p = hub.plugin;
	const path = `${p.data.settings.noteFolder || "MedPro"}/Anatomi/Atlas 3D`;
	const body = ["#flashcards", "", `> Ditambahkan oleh MedPro dari atlas anatomi 3D — ${new Date().toLocaleDateString("id-ID")}.`, "", ...lines].join("\n");
	const f = await p.appendToNote(path, body);
	if (f) { new Notice(`🃏 ${lines.length} kartu ditambahkan ke ${f.path}`); play("chime"); }
}
/** 2.1: buka atlas dengan lapisan sistem tertentu (dipakai Lab Anatomi di ruang 3D). */
export const groupTopics = (name: string) => { topicIndex(); return GROUP2T!.get(name) ?? []; };
