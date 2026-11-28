/**
 * MedPro 2.5 — Peta patofisiologi per penyakit.
 * Data ditulis ulang dengan bahasa sendiri (rujukan: Porth's Essentials of Pathophysiology 5e, Huppert's Notes,
 * Mechanisms of Clinical Signs 2e, Rook's Dermatology Handbook, Clinical Parasitology 2e, ECG Interpretation,
 * CMDT 2026). Tidak ada teks atau gambar yang disalin dari buku.
 *
 * Format satu baris (berkas src/pato/*.ts):
 *   id|pemicu;pemicu|langkah>langkah>langkah|tanda=mekanisme;tanda=mekanisme|komplikasi;komplikasi|sasaran=terapi;sasaran=terapi
 * Bila belum ada data rinci, peta disusun otomatis dari etiologi, patofisiologi, gambaran klinis, komplikasi & terapi.
 */
import type { Disease } from "./med-dis";
import { PATO_ALL } from "./pato/index";

export interface PatoMap {
	/** pemicu, etiologi & faktor risiko */
	a: string[];
	/** rantai mekanisme berurutan */
	m: string[];
	/** [tanda/gejala, mengapa muncul] */
	g: [string, string][];
	/** komplikasi */
	k: string[];
	/** [sasaran mekanisme, terapi] */
	t: [string, string][];
	/** true bila ditulis rinci (bukan susunan otomatis) */
	rinci: boolean;
}

const RAW = new Map<string, string>();
for (const arr of PATO_ALL) for (const ln of arr) { const i = ln.indexOf("|"); if (i > 0) RAW.set(ln.slice(0, i).trim(), ln.slice(i + 1)); }

const sp = (s: string | undefined, c: string) => (s ?? "").split(c).map((x) => x.trim()).filter(Boolean);
const pair = (s: string): [string, string] => { const i = s.indexOf("="); return i < 0 ? [s.trim(), ""] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; };
export function parsePato(raw: string): PatoMap {
	const f = raw.split("|");
	return { a: sp(f[0], ";"), m: sp(f[1], ">"), g: sp(f[2], ";").map(pair), k: sp(f[3], ";"), t: sp(f[4], ";").map(pair), rinci: true };
}

/** Potong kalimat panjang menjadi frasa simpul yang ringkas. */
const clip = (s: string, n = 110) => { const t = s.replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const c = t.slice(0, n); const j = Math.max(c.lastIndexOf(", "), c.lastIndexOf("; "), c.lastIndexOf(" (")); return (j > 50 ? c.slice(0, j) : c.replace(/\s\S*$/, "")) + "…"; };
function autoMap(d: Disease): PatoMap {
	const steps = d.pato.flatMap((p) => p.split(/\s*(?:→|->)\s*/)).map((x) => x.replace(/[.;]\s*$/, "").trim()).filter((x) => x.length > 2);
	const ms = steps.length >= 2 ? steps : d.pato.flatMap((p) => p.split(/(?<=[.;])\s+(?=[A-ZÀ-Ý])/)).map((x) => x.replace(/[.;]\s*$/, ""));
	return {
		a: d.etio.slice(0, 6).map((x) => clip(x, 90)),
		m: ms.slice(0, 9).map((x) => clip(x, 130)),
		g: d.klinis.slice(0, 7).map((x) => [clip(x, 110), ""] as [string, string]),
		k: (d.komp ?? []).slice(0, 6).map((x) => clip(x, 90)),
		t: d.farm.slice(0, 4).map((x) => [clip(x, 120), ""] as [string, string]),
		rinci: false,
	};
}
const CACHE = new Map<string, PatoMap>();
export function patoMap(d: Disease): PatoMap {
	let p = CACHE.get(d.id);
	if (!p) { const r = RAW.get(d.id); p = r ? parsePato(r) : autoMap(d); if (r && !p.k.length && d.komp?.length) p.k = d.komp.slice(0, 5).map((x) => clip(x, 90)); CACHE.set(d.id, p); }
	return p;
}
export const hasRinci = (id: string) => RAW.has(id);
export const patoIds = () => [...RAW.keys()];
/** Untuk uji: baris yang tidak lengkap/format salah. */
export function patoLint(): string[] {
	const bad: string[] = [];
	for (const [id, r] of RAW) { const p = parsePato(r); if (r.split("|").length !== 5 || p.m.length < 2 || p.g.length < 2 || !p.a.length || !p.t.length || p.g.some(([, w]) => !w)) bad.push(id); }
	return bad;
}

/** Garis besar Markdown (untuk disalin ke catatan). */
export function patoMarkdown(d: Disease, p: PatoMap): string {
	const L = [`# Patofisiologi ${d.name}`, "", "## Pemicu & faktor risiko", ...p.a.map((x) => `- ${x}`), "", "## Mekanisme", ...p.m.map((x, i) => `${i + 1}. ${x}`), "", "## Manifestasi klinis", ...p.g.map(([s, w]) => `- **${s}**${w ? ` — ${w}` : ""}`)];
	if (p.k.length) L.push("", "## Komplikasi", ...p.k.map((x) => `- ${x}`));
	L.push("", "## Sasaran terapi", ...p.t.map(([s, w]) => `- **${s}**${w ? ` → ${w}` : ""}`), "", "_Dibuat dari MedPro — materi ditulis ulang dengan bahasa sendiri._");
	return L.join("\n");
}

/** Berkas .canvas Obsidian: peta pikiran yang bisa disunting/digeser. */
export function patoCanvas(d: Disease, p: PatoMap): string {
	type N = { id: string; type: "text"; text: string; x: number; y: number; width: number; height: number; color?: string };
	const nodes: N[] = []; const edges: { id: string; fromNode: string; fromSide: string; toNode: string; toSide: string; color?: string }[] = [];
	const h = (t: string, w: number) => Math.max(60, Math.ceil(t.length / (w / 9)) * 26 + 34);
	const add = (id: string, text: string, x: number, y: number, w: number, color?: string) => { const n: N = { id, type: "text", text, x, y, width: w, height: h(text, w), color }; nodes.push(n); return n; };
	const link = (a: string, b: string, fs: string, ts: string, color?: string) => edges.push({ id: `e${edges.length}`, fromNode: a, fromSide: fs, toNode: b, toSide: ts, color });
	const c = add("c", `# ${d.name}`, 0, 0, 340, "5");
	const col = (key: string, title: string, items: string[], x: number, color: string, side: "left" | "right", chain = false) => {
		if (!items.length) return;
		const hd = add(key, `## ${title}`, x, -60 - items.length * 55, 320, color);
		link("c", key, side === "right" ? "right" : "left", side === "right" ? "left" : "right", color);
		let y = hd.y + hd.height + 30; let prev = key;
		items.forEach((t, i) => { const n = add(`${key}${i}`, t, x + (side === "right" ? 40 : -40), y, 320, color); link(chain ? prev : key, n.id, chain ? "bottom" : side === "right" ? "bottom" : "bottom", "top", color); if (chain) prev = n.id; y += n.height + 24; });
	};
	col("a", "Pemicu & faktor risiko", p.a, -820, "2", "left");
	col("m", "Mekanisme", p.m.map((x, i) => `**${i + 1}.** ${x}`), 440, "4", "right", true);
	col("g", "Manifestasi klinis", p.g.map(([s, w]) => (w ? `**${s}**\n${w}` : `**${s}**`)), 860, "6", "right");
	col("k", "Komplikasi", p.k, -420, "1", "left");
	col("t", "Sasaran terapi", p.t.map(([s, w]) => (w ? `**${s}**\n→ ${w}` : s)), 1280, "3", "right");
	void c;
	return JSON.stringify({ nodes, edges }, null, "\t");
}
