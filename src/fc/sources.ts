/**
 * MedPro 5.13 — sumber kartu Studio Flashcard: penyakit, obat, pemeriksaan fisik (MedPro), catatan RemNote,
 * flashcard catatan Obsidian (#flashcards) dan image occlusion buatan sendiri. Semua menjadi FcItem dengan id FSRS stabil.
 */
import { TFile } from "obsidian";
import type { HubView } from "../hub-view";
import { BAGIAN, bagianById, dzOf } from "../bagian-data";
import { cardsOf } from "../dz-extra";
import { CATS, DRUGS, type Drug } from "../med-data";
import { DISEASES, diseaseById, type Disease } from "../med-dis";
import { regText } from "../med-engine";
import { PFM, type PfMat } from "../med-pf-skdi";
import { PF_GROUPS, openPfMat } from "../med-pfui";
import { openDrug } from "../medis";
import { openDisease } from "../medis3";
import { segText, nodeTitle } from "../rn/convert";
import { ioItems, ioLoad } from "../rn/io";
import { istItems } from "../f9/istana";
import { rlItems } from "../rl/kartu";
import { subEnd } from "../rn/quiz";
import { rnCardFace, rnCtx, RN_NAV } from "../rn/render";
import { rnLoad } from "../rn/store";
import type { RnCard, RnPack } from "../rn/types";
import { fcTopic, hasFcTag, mdPlain, mdRender, parseMd, type MdCard } from "./mdparse";
import { allCards, allFlags, fcSet } from "./store";
import type { FcItem, Sel } from "./types";

// ------------------------------------------------------------------ wajah kartu teks
function lines(host: HTMLElement, s: string) {
	const ls = s.split("\n").map((x) => x.trim()).filter(Boolean);
	if (ls.length > 1) { const ul = host.createEl("ul", { cls: "mp-fc-ul" }); for (const l of ls) ul.createEl("li", { text: l.replace(/^[-•]\s*/, "") }); }
	else host.createDiv({ cls: "mp-fc-p", text: ls[0] ?? "" });
}
export function qaFace(host: HTMLElement, q: string, a: string, reveal: boolean) {
	const qq = host.createDiv("mp-fc-q"); lines(qq, q);
	if (reveal) { const aa = host.createDiv("mp-fc-a"); lines(aa, a); }
}

// ------------------------------------------------------------------ penyakit
const DZ_ORD = new Map(DISEASES.map((d, i) => [d.id, i]));
export function dzItems(hub: HubView, d: Disease): FcItem[] {
	const base = (DZ_ORD.get(d.id) ?? 0) * 100;
	return cardsOf(d).map((c, k) => ({
		id: c.id, src: "dz", grp: d.name, ord: base + k, kind: "Materi MedPro", ctx: `${d.name} · SKDI ${d.lvl}`, dz: [d.id],
		face: (h, r) => qaFace(h, c.q, c.a, r), say: () => [c.q, c.a], open: () => openDisease(hub, d.id, "buku"),
	}));
}
// ------------------------------------------------------------------ obat
const list = (xs: string[] | undefined, n = 6) => (xs ?? []).filter(Boolean).slice(0, n).join("\n");
export function drugItems(hub: HubView, d: Drug, ord0 = 0): FcItem[] {
	const C: { k: string; q: string; a: string }[] = [];
	if (d.ind?.length) C.push({ k: "ind", q: `Indikasi utama ${d.name}?`, a: list(d.ind) });
	const reg = (who: string) => d.regs.filter((r) => r.who === who).slice(0, 4).map((r) => `${r.label}${r.route ? ` (${r.route})` : ""}: ${regText(r)}`).join("\n");
	const rd = reg("dewasa"); if (rd) C.push({ k: "dos", q: `Dosis dewasa ${d.name}?`, a: rd });
	const ra = reg("anak"); if (ra) C.push({ k: "dosa", q: `Dosis anak ${d.name}?`, a: ra });
	C.push({ k: "cls", q: `${d.name} termasuk golongan apa${d.mech ? " dan bagaimana mekanismenya" : ""}?`, a: [d.cls, d.mech].filter(Boolean).join("\n") });
	if (d.ci?.length) C.push({ k: "ci", q: `Kontraindikasi ${d.name}?`, a: list(d.ci) });
	if (d.se?.length) C.push({ k: "se", q: `Efek samping penting ${d.name}?`, a: list(d.se) });
	if (d.preg || d.lact) C.push({ k: "preg", q: `Keamanan ${d.name} pada kehamilan & menyusui?`, a: [d.preg && `Hamil: ${d.preg}`, d.lact && `Menyusui: ${d.lact}`].filter(Boolean).join("\n") });
	if (d.antidote) C.push({ k: "anti", q: `Antidot/penanganan overdosis ${d.name}?`, a: d.antidote });
	if (d.monitor) C.push({ k: "mon", q: `Apa yang dipantau saat memberi ${d.name}?`, a: d.monitor });
	if (d.renal) C.push({ k: "renal", q: `Penyesuaian ${d.name} pada gangguan ginjal?`, a: d.renal });
	return C.map((c, k) => ({ id: `obat:${d.id}:${c.k}`, src: "obat", grp: d.name, ord: ord0 + k, kind: "Obat", ctx: `💊 ${d.name} · ${d.cls}`, face: (h, r) => qaFace(h, c.q, c.a, r), say: () => [c.q, c.a], open: () => openDrug(hub, d.id) }));
}
// ------------------------------------------------------------------ pemeriksaan fisik
export function pfItems(hub: HubView, m: PfMat, ord0 = 0): FcItem[] {
	const C: { k: string; q: string; a: string }[] = [];
	if (m.goal) C.push({ k: "goal", q: `Tujuan pemeriksaan: ${m.name}?`, a: m.goal });
	if (m.steps.length) C.push({ k: "step", q: `Urutan langkah ${m.name}?`, a: m.steps.map(([t], i) => `${i + 1}. ${t}`).join("\n") });
	m.steps.slice(0, 8).forEach(([t, how], i) => C.push({ k: `s${i}`, q: `${m.name} — langkah ${i + 1}: "${t}". Bagaimana caranya?`, a: how }));
	if (m.normal.length) C.push({ k: "norm", q: `Hasil normal ${m.name}?`, a: m.normal.join("\n") });
	m.abn.slice(0, 8).forEach(([f, mean], i) => C.push({ k: `a${i}`, q: `${m.name}: temuan "${f}" — artinya?`, a: mean }));
	if (m.key.length) C.push({ k: "key", q: `Poin kunci OSCE ${m.name}?`, a: m.key.join("\n") });
	if (m.doc) C.push({ k: "doc", q: `Contoh dokumentasi ${m.name}?`, a: m.doc });
	return C.map((c, k) => ({ id: `pf:${m.id}:${c.k}`, src: "pf", grp: m.name, ord: ord0 + k, kind: "Pemeriksaan fisik", ctx: `🩺 ${m.name}`, dz: m.dz?.length ? m.dz : undefined, face: (h, r) => qaFace(h, c.q, c.a, r), say: () => [c.q, c.a], open: () => openPfMat(hub, m.id) }));
}
// ------------------------------------------------------------------ RemNote
const RN_KIND: Record<RnCard["k"], string> = { f: "RemNote · tanya-jawab", b: "RemNote · balik", c: "RemNote · cloze", o: "RemNote · image occlusion" };
const DZ_OF_NODE = new WeakMap<RnPack, Map<number, string[]>>();
function dzOfNode(pk: RnPack): Map<number, string[]> {
	let m = DZ_OF_NODE.get(pk); if (m) return m;
	m = new Map(); const e = subEnd(pk);
	for (const t of pk.topics) for (let i = t.n; i < e[t.n]; i++) { const a = m.get(i); if (a) a.push(...t.dz.filter((x) => !a.includes(x))); else m.set(i, [...t.dz]); }
	DZ_OF_NODE.set(pk, m); return m;
}
export function rnItems(hub: HubView, pk: RnPack, cards: RnCard[], one = false): FcItem[] {
	const dzm = dzOfNode(pk);
	return cards.map((c) => ({
		id: c.id, src: "rn", grp: nodeTitle(pk, pk.nodes[c.n].p >= 0 ? pk.nodes[c.n].p : c.n) || "Catatan", ord: c.n * 4 + "fbco".indexOf(c.k), kind: RN_KIND[c.k], img: c.k === "o",
		ctx: rnCtx(pk, c.n), dz: dzm.get(c.n),
		ans: c.k === "c" ? clozeAns(pk, c) : undefined,
		face: (h, r) => rnCardFace(h, hub, pk, c, r, one ? "one" : "all"),
		say: () => [segText(pk, c.k === "b" ? pk.nodes[c.n].v : pk.nodes[c.n].k), segText(pk, c.k === "b" ? pk.nodes[c.n].k : pk.nodes[c.n].v)],
		open: () => RN_NAV.goNode(hub, pk.nodes[c.n].c?.length ? c.n : Math.max(0, pk.nodes[c.n].p)),
	}));
}
function clozeAns(pk: RnPack, c: RnCard): string | undefined {
	const n = pk.nodes[c.n]; const xs = [...n.k, ...(n.v ?? [])];
	const t = xs.filter((x): x is { t: string; c?: string } => typeof x === "object" && "t" in x && x.c === c.z).map((x) => x.t).join(" ");
	return t || undefined;
}
// ------------------------------------------------------------------ flashcard Obsidian
interface MdFile { path: string; name: string; topic: string; mtime: number; cards: MdCard[] }
const MD_CACHE = new Map<string, MdFile>();
let MD_SCAN: { t: number; files: string[] } | null = null;
const MAX_MD = 400_000;
/** Daftar catatan bertag #flashcards (dibaca sekali per perubahan berkas). */
export async function mdFiles(hub: HubView, force = false): Promise<MdFile[]> {
	const app = hub.plugin.app; const tag = fcSet().mdTag || "flashcards";
	const files = app.vault.getMarkdownFiles().filter((f) => !f.path.startsWith(".") && !f.path.includes("/Kartu/") && (f.stat?.size ?? 0) < MAX_MD);
	if (!force && MD_SCAN && Date.now() - MD_SCAN.t < 15000) return MD_SCAN.files.map((p) => MD_CACHE.get(p)).filter((x): x is MdFile => !!x);
	const out: MdFile[] = [];
	for (const f of files) {
		const cached = MD_CACHE.get(f.path);
		if (cached && cached.mtime === (f.stat?.mtime ?? 0) && (f.stat?.mtime ?? 0) > 0) { out.push(cached); continue; }
		// jalur cepat: metadata Obsidian (tag) bila tersedia
		const fc = app.metadataCache.getFileCache(f) as { tags?: { tag: string }[]; frontmatter?: { tags?: unknown; tag?: unknown } } | null;
		if (fc) {
			const ft = fc.frontmatter?.tags ?? fc.frontmatter?.tag; const tags = [...(fc.tags ?? []).map((x) => x.tag), ...(Array.isArray(ft) ? ft : typeof ft === "string" ? ft.split(/[\s,]+/) : []).map(String)];
			if (!tags.some((t) => new RegExp(`^#?${tag}(\\/|$)`, "i").test(t))) { MD_CACHE.delete(f.path); continue; }
		}
		const text = await app.vault.cachedRead(f);
		if (!hasFcTag(text, tag)) { MD_CACHE.delete(f.path); continue; }
		const mf: MdFile = { path: f.path, name: f.basename, topic: fcTopic(text, tag), mtime: f.stat?.mtime ?? 0, cards: parseMd(text) };
		MD_CACHE.set(f.path, mf); if (mf.cards.length) out.push(mf);
	}
	MD_SCAN = { t: Date.now(), files: out.map((x) => x.path) };
	return out;
}
export function mdItems(hub: HubView, f: MdFile, ord0 = 0): FcItem[] {
	const open = () => { const tf = hub.plugin.app.vault.getAbstractFileByPath(f.path); if (tf instanceof TFile) void hub.plugin.app.workspace.getLeaf(true).openFile(tf); };
	return f.cards.map((c, k) => ({
		id: c.id, src: "md", grp: f.name, ord: ord0 + k, kind: { satu: "Obsidian · tanya-jawab", balik: "Obsidian · dua arah", cloze: "Obsidian · cloze", multi: "Obsidian · multi-baris", daftar: "Obsidian · daftar", pg: "Obsidian · pilihan ganda", tabel: "Obsidian · tabel" }[c.kind],
		ctx: [f.name, c.ctx].filter(Boolean).join(" › "), ans: c.kind === "satu" || c.kind === "balik" || c.kind === "cloze" ? mdPlain(c.a) : undefined,
		face: (h, rev) => {
			const q = h.createDiv("mp-fc-q");
			if (c.cz) mdRender(q, c.cz.text, { cloze: c.cz.i, reveal: rev }); else mdRender(q, c.q);
			if (c.opts) {
				const ol = h.createDiv("mp-fc-opts");
				c.opts.forEach((o, i) => { const b = ol.createDiv("mp-fc-opt" + (rev ? (o.ok ? " is-right" : " is-dim") : "")); b.createSpan({ cls: "mp-fc-optl", text: "ABCDEFG"[i] }); mdRender(b.createSpan(), o.t); });
				if (rev && c.why) mdRender(h.createDiv("mp-fc-a"), c.why);
				return;
			}
			if (rev && !c.cz) mdRender(h.createDiv("mp-fc-a"), c.a);
		},
		say: () => [mdPlain(c.cz ? c.cz.text.replace(/\{\{[^}]*\}\}/g, "titik-titik") : c.q), mdPlain(c.a)],
		open,
	}));
}

// ------------------------------------------------------------------ pilihan materi → kartu
export interface Resolved { items: FcItem[]; label: string }
const uniq = (xs: FcItem[]) => { const s = new Set<string>(); return xs.filter((x) => (s.has(x.id) ? false : (s.add(x.id), true))); };
const rnRangeOf = (pk: RnPack, rid: string): [number, number] | null => { const n = pk.rid?.indexOf(rid) ?? -1; if (n < 0) return null; return [n, subEnd(pk)[n]]; };
export function selLabel(s: Sel): string {
	switch (s.k) {
		case "dz": return diseaseById(s.id)?.name ?? s.id;
		case "bag": return `Bagian ${bagianById(s.id)?.name ?? s.id}`;
		case "obat": return DRUGS.find((d) => d.id === s.id)?.name ?? s.id;
		case "obatcat": return `Obat · ${CATS.find((c) => c.id === s.id)?.name ?? s.id}`;
		case "pf": return PFM.find((m) => m.id === s.id)?.name ?? s.id;
		case "pfg": return `Pemfis · ${PF_GROUPS.find((g) => g.id === s.id)?.name ?? s.id}`;
		case "rn": return `📒 ${s.t ?? "Catatan RemNote"}`;
		case "rnall": return "📒 Semua catatan RemNote";
		case "md": return `📝 ${s.path.split("/").pop()?.replace(/\.md$/, "")}`;
		case "mdall": return "📝 Semua flashcard Obsidian";
		case "io": return "🖼️ Image occlusion";
		case "ioall": return "🖼️ Semua image occlusion buatanmu";
		case "ist": return "🏛️ Istana memori";
		case "rl": return s.id === "rad" ? "Kartu citra radiologi" : s.id === "alat" ? "Kartu alat medis" : "Kartu visual";
		case "leech": return "🩹 Kartu sering lupa";
		case "star": return "⭐ Kartu berbintang";
	}
}
export async function resolveSel(hub: HubView, sels: Sel[], o: { ioOne?: boolean } = {}): Promise<FcItem[]> {
	const out: FcItem[] = [];
	const needRn = sels.some((s) => s.k === "rn" || s.k === "rnall" || s.k === "bag" || s.k === "dz" || s.k === "leech" || s.k === "star");
	const pk = needRn ? await rnLoad(hub) : null;
	let sOrd = 0;
	for (const s of sels) {
		const base = (sOrd++) * 1e7;
		const add = (xs: FcItem[]) => { for (const x of xs) out.push({ ...x, ord: base + x.ord }); };
		switch (s.k) {
			case "dz": { const d = diseaseById(s.id); if (d) add(dzItems(hub, d)); if (pk) { const tn = pk.topics.filter((t) => t.dz.includes(s.id)).map((t) => t.n); const e = subEnd(pk); add(rnItems(hub, pk, pk.cards.filter((c) => tn.some((n) => c.n >= n && c.n < e[n])), o.ioOne)); } break; }
			case "bag": { const b = bagianById(s.id); if (b) for (const d of dzOf(b)) add(dzItems(hub, d)); if (pk) { const e = subEnd(pk); const ns = pk.bag.filter(([, x]) => x === s.id).map(([n]) => n); add(rnItems(hub, pk, pk.cards.filter((c) => ns.some((n) => c.n >= n && c.n < e[n])), o.ioOne)); } break; }
			case "obat": { const d = DRUGS.find((x) => x.id === s.id); if (d) add(drugItems(hub, d)); break; }
			case "obatcat": DRUGS.filter((d) => d.cat === s.id).forEach((d, i) => add(drugItems(hub, d, i * 20))); break;
			case "pf": { const m = PFM.find((x) => x.id === s.id); if (m) add(pfItems(hub, m)); break; }
			case "pfg": PFM.filter((m) => m.g === s.id).forEach((m, i) => add(pfItems(hub, m, i * 40))); break;
			case "rn": if (pk) { const r = rnRangeOf(pk, s.r); if (r) add(rnItems(hub, pk, pk.cards.filter((c) => c.n >= r[0] && c.n < r[1]), o.ioOne)); } break;
			case "rnall": if (pk) add(rnItems(hub, pk, pk.cards, o.ioOne)); break;
			case "md": { const fs = await mdFiles(hub); const f = fs.find((x) => x.path === s.path); if (f) add(mdItems(hub, f)); break; }
			case "mdall": { const fs = await mdFiles(hub); fs.forEach((f, i) => add(mdItems(hub, f, i * 5000))); break; }
			case "io": { const m = await ioLoad(hub.plugin); const it = m.get(s.id); if (it) add(ioItems(hub, it, 0, o.ioOne || undefined)); break; }
			case "ioall": { const m = await ioLoad(hub.plugin); [...m.values()].forEach((it, i) => add(ioItems(hub, it, i * 200, o.ioOne || undefined))); break; }
			case "ist": add(istItems(hub, s.id)); break;
			case "rl": add(rlItems(hub, s.id)); break;
			case "leech": case "star": {
				const ids = new Set<string>();
				if (s.k === "leech") { const L = fcSet().leech || 4; for (const [id, r] of allCards()) if (r[5] >= L) ids.add(id); }
				else for (const [id, f] of allFlags()) if (f[1] === 1) ids.add(id);
				if (ids.size) add((await itemsByIds(hub, ids)).filter((x) => ids.has(x.id)));
				break;
			}
		}
	}
	return uniq(out);
}
/** Cari kartu dari daftar id (untuk dek "sering lupa", "berbintang", pengingat). */
export async function itemsByIds(hub: HubView, ids: Set<string>): Promise<FcItem[]> {
	const out: FcItem[] = []; const want = [...ids];
	const dzIds = new Set(want.filter((i) => i.includes("#")).map((i) => i.split("#")[0]));
	for (const id of dzIds) { const d = diseaseById(id); if (d) out.push(...dzItems(hub, d).filter((x) => ids.has(x.id))); }
	const ob = new Set(want.filter((i) => i.startsWith("obat:")).map((i) => i.split(":")[1]));
	for (const id of ob) { const d = DRUGS.find((x) => x.id === id); if (d) out.push(...drugItems(hub, d).filter((x) => ids.has(x.id))); }
	const pf = new Set(want.filter((i) => i.startsWith("pf:")).map((i) => i.split(":")[1]));
	for (const id of pf) { const m = PFM.find((x) => x.id === id); if (m) out.push(...pfItems(hub, m).filter((x) => ids.has(x.id))); }
	if (want.some((i) => i.startsWith("rl:"))) out.push(...rlItems(hub).filter((x) => ids.has(x.id)));
	if (want.some((i) => i.startsWith("io:"))) { const m = await ioLoad(hub.plugin); for (const it of m.values()) out.push(...ioItems(hub, it).filter((x) => ids.has(x.id))); }
	if (want.some((i) => i.startsWith("ist:"))) out.push(...istItems(hub).filter((x) => ids.has(x.id)));
	if (want.some((i) => i.startsWith("md:"))) { for (const f of await mdFiles(hub)) out.push(...mdItems(hub, f).filter((x) => ids.has(x.id))); }
	const rnIds = want.filter((i) => !i.includes("#") && !/^(obat|pf|io|md|ist):/.test(i));
	if (rnIds.length) { const pk = await rnLoad(hub); if (pk) { const s = new Set(rnIds); out.push(...rnItems(hub, pk, pk.cards.filter((c) => s.has(c.id)))); } }
	return out;
}
/** Semua kartu yang sudah punya jadwal (untuk "ulang semua yang jatuh tempo"). */
export async function scheduledItems(hub: HubView): Promise<FcItem[]> { return itemsByIds(hub, new Set(allCards().keys())); }

// ------------------------------------------------------------------ katalog untuk pemilih materi
export const CATALOG = {
	bagian: () => BAGIAN.map((b) => ({ id: b.id, name: b.name, n: dzOf(b).length, c: b.c })),
	dz: (q = "") => { const s = q.trim().toLowerCase(); return DISEASES.filter((d) => !s || d.name.toLowerCase().includes(s) || (d.en ?? "").toLowerCase().includes(s)).slice(0, 80); },
	obatCat: () => CATS.map((c) => ({ ...c, n: DRUGS.filter((d) => d.cat === c.id).length })).filter((c) => c.n),
	obat: (q = "") => { const s = q.trim().toLowerCase(); return DRUGS.filter((d) => !s || d.name.toLowerCase().includes(s) || (d.alias ?? []).some((a) => a.toLowerCase().includes(s))).slice(0, 80); },
	pfg: () => PF_GROUPS.map((g) => ({ ...g, n: PFM.filter((m) => m.g === g.id).length })).filter((g) => g.n),
	pf: (q = "") => { const s = q.trim().toLowerCase(); return PFM.filter((m) => !s || m.name.toLowerCase().includes(s)).slice(0, 80); },
};
/** Ringkasan pohon RemNote untuk pemilih (judul tingkat atas + jumlah kartu). */
export function rnTree(pk: RnPack): { n: number; rid: string; t: string; depth: number; cards: number; kids: number }[] {
	const e = subEnd(pk); const cnt = new Int32Array(pk.nodes.length + 1);
	for (const c of pk.cards) cnt[c.n]++;
	const pre = new Int32Array(pk.nodes.length + 1); for (let i = 0; i < pk.nodes.length; i++) pre[i + 1] = pre[i] + cnt[i];
	const out: { n: number; rid: string; t: string; depth: number; cards: number; kids: number }[] = [];
	const walk = (n: number, depth: number) => {
		const cards = pre[e[n]] - pre[n]; if (!cards) return;
		out.push({ n, rid: pk.rid?.[n] ?? "", t: nodeTitle(pk, n) || "(tanpa judul)", depth, cards, kids: (pk.nodes[n].c ?? []).length });
		if (depth < 2) for (const c of pk.nodes[n].c ?? []) if (pk.nodes[c].c?.length) walk(c, depth + 1);
	};
	for (const r of pk.roots) walk(r, 0);
	return out;
}
