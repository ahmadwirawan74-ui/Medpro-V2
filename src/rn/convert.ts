/**
 * MedPro 5.12 — pengubah ekspor RemNote (rem.json + cards.json) menjadi paket catatan MedPro.
 * Modul murni (tanpa obsidian) agar bisa diuji di Node.
 *
 * Yang diambil: struktur catatan (urutan sesuai RemNote), teks kaya (tebal/miring/sorot/kode, cloze, rujukan,
 * LaTeX), gambar (URL) beserta kotak image occlusion, kartu (maju, balik, cloze, occlusion) dan jadwal ulangannya.
 * Yang TIDAK diambil: email, id pengguna/akun, nama perangkat, riwayat sesi, dan Daily Document.
 */
import type { CardKind, Occ, RnCard, RnNode, RnPack, Seg } from "./types";

interface OccItem { type?: string; shape?: string; x?: number; y?: number; width?: number; height?: number; occlusionCard?: { cId?: string }; text?: unknown }
interface RemEl { i?: string; text?: unknown; b?: unknown; l?: unknown; u?: unknown; q?: unknown; h?: unknown; cId?: unknown; _id?: unknown; url?: unknown; width?: unknown; height?: unknown; drawingData?: { items?: OccItem[]; bounds?: { width?: number; height?: number } } }
export interface RemDoc { _id: string; key?: unknown; value?: unknown; parent?: string | null; f?: unknown; type?: unknown; pd?: Record<string, { d?: boolean } | undefined> }
export interface CardDoc { rId?: unknown; k?: unknown; n?: unknown; l?: unknown; h?: unknown }

/** Jarak ulangan (hari) per kotak — dipakai juga oleh penjadwal MedPro. */
export const RN_GAP = [1, 3, 7, 14, 30, 60, 120];
const SKIP_ROOT = /^(daily documents?|dokumen harian|daily notes?)$/i;
const MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december|januari|februari|maret|mei|juni|juli|agustus|oktober|desember";
const DATE_RE = new RegExp(`^(${MONTHS})\\s+\\d{1,2}(st|nd|rd|th)?,?\\s+\\d{4}$`, "i");

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const r4 = (x: number) => Math.round(x * 10000) / 10000;
const dayOf = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** Teks polos dari teks kaya RemNote (untuk judul, pencarian, rujukan yang tidak ikut diimpor). */
export function flatRem(rt: unknown, byId: Map<string, RemDoc>, depth = 0): string {
	if (typeof rt === "string") return rt;
	if (!Array.isArray(rt)) return "";
	let s = "";
	for (const e of rt) {
		if (typeof e === "string") s += e;
		else if (isObj(e)) {
			const el = e as RemEl;
			if (el.i === "m" || el.i === "x") s += typeof el.text === "string" ? el.text : "";
			else if (el.i === "q" && typeof el._id === "string" && depth < 3) { const r = byId.get(el._id); if (r) s += flatRem(r.key, byId, depth + 1); }
		}
	}
	return s;
}

export interface ConvertOpt { name?: string; exported?: string; now?: number }

export function convertRemNote(rems: RemDoc[], cards: CardDoc[], o: ConvertOpt = {}): RnPack {
	const byId = new Map<string, RemDoc>();
	for (const r of rems) if (r && typeof r._id === "string") byId.set(r._id, r);
	const kids = new Map<string, RemDoc[]>();
	const roots: RemDoc[] = [];
	for (const r of byId.values()) {
		const p = typeof r.parent === "string" && byId.has(r.parent) ? r.parent : null;
		if (!p) roots.push(r); else { const a = kids.get(p); if (a) a.push(r); else kids.set(p, [r]); }
	}
	const ford = (a: RemDoc, b: RemDoc) => { const x = typeof a.f === "string" ? a.f : "", y = typeof b.f === "string" ? b.f : ""; return x < y ? -1 : x > y ? 1 : 0; };
	for (const a of kids.values()) a.sort(ford);
	roots.sort(ford);

	// --- isi nyata? (teks, gambar, rujukan, portal)
	const hasContent = (r: RemDoc): boolean => {
		if (r.type === 6 && isObj(r.pd) && Object.values(r.pd).some((x) => x && !x.d)) return true;
		for (const rt of [r.key, r.value]) {
			if (typeof rt === "string" && rt.trim()) return true;
			if (!Array.isArray(rt)) continue;
			for (const e of rt) {
				if (typeof e === "string" && e.trim()) return true;
				if (isObj(e) && ((e.i === "m" && typeof e.text === "string" && e.text.trim()) || e.i === "i" || e.i === "q" || e.i === "x")) return true;
			}
		}
		return false;
	};
	// --- pilih yang diimpor (pasca-urut): node berisi, atau punya keturunan berisi
	const keep = new Set<string>();
	const visit = (r: RemDoc): boolean => {
		let any = false;
		for (const c of kids.get(r._id) ?? []) if (visit(c)) any = true;
		const ok = any || hasContent(r);
		if (ok) keep.add(r._id);
		return ok;
	};
	const top: RemDoc[] = [];
	for (const r of roots) {
		const t = flatRem(r.key, byId).trim();
		if (SKIP_ROOT.test(t) || DATE_RE.test(t)) continue;
		// dokumen yang hanya berisi judul (tanpa isi) dilewati
		if (visit(r) && (kids.get(r._id) ?? []).some((c) => keep.has(c._id))) top.push(r);
	}
	// --- indeks pra-urut
	const idx = new Map<string, number>();
	const order: RemDoc[] = [];
	const parentIdx: number[] = [];
	const stack: [RemDoc, number][] = top.slice().reverse().map((r) => [r, -1]);
	while (stack.length) {
		const [r, p] = stack.pop()!;
		idx.set(r._id, order.length); order.push(r); parentIdx.push(p);
		const me = order.length - 1;
		const ch = (kids.get(r._id) ?? []).filter((c) => keep.has(c._id));
		for (let i = ch.length - 1; i >= 0; i--) stack.push([ch[i], me]);
	}
	// --- gambar & teks kaya
	const img: string[] = []; const imgIdx = new Map<string, number>();
	const clozes = new Map<number, Set<string>>(); const occs = new Map<number, Set<string>>();
	const conv = (rt: unknown, me: number): Seg[] => {
		const out: Seg[] = [];
		const push = (s: Seg) => { const last = out[out.length - 1]; if (typeof s === "string" && typeof last === "string") out[out.length - 1] = last + s; else if (s !== "") out.push(s); };
		if (typeof rt === "string") { push(rt); return out; }
		if (!Array.isArray(rt)) return out;
		for (const e of rt) {
			if (typeof e === "string") { push(e); continue; }
			if (!isObj(e)) continue;
			const el = e as RemEl;
			if (el.i === "m") {
				const t = typeof el.text === "string" ? el.text : ""; if (!t) continue;
				const f = (el.b ? 1 : 0) | (el.l ? 2 : 0) | (el.u ? 4 : 0) | (el.q ? 8 : 0) | (el.h ? 16 : 0);
				const c = typeof el.cId === "string" && el.cId ? el.cId : undefined;
				if (c) { let s = clozes.get(me); if (!s) clozes.set(me, (s = new Set())); s.add(c); }
				if (!f && !c) push(t); else push({ t, ...(f ? { f } : {}), ...(c ? { c } : {}) });
			} else if (el.i === "q" && typeof el._id === "string") {
				const j = idx.get(el._id);
				if (j !== undefined) push({ r: j });
				else { const r = byId.get(el._id); const t = r ? flatRem(r.key, byId).trim() : ""; if (t) push(t); }
			} else if (el.i === "i" && typeof el.url === "string" && /^https?:\/\//.test(el.url)) {
				let m = imgIdx.get(el.url); if (m === undefined) { m = img.length; img.push(el.url); imgIdx.set(el.url, m); }
				const w = typeof el.width === "number" ? Math.round(el.width) : undefined; const h = typeof el.height === "number" ? Math.round(el.height) : undefined;
				const seg: { m: number; w?: number; h?: number; o?: Occ[] } = { m, ...(w ? { w } : {}), ...(h ? { h } : {}) };
				const dd = el.drawingData;
				if (dd && Array.isArray(dd.items)) {
					const bw = dd.bounds?.width || w || 0, bh = dd.bounds?.height || h || 0;
					const os: Occ[] = [];
					for (const it of dd.items) {
						const id = it?.occlusionCard?.cId;
						if (!id || it.shape !== "rect" || !bw || !bh) continue;
						const x = (it.x ?? 0) / bw, y = (it.y ?? 0) / bh, ww = (it.width ?? 0) / bw, hh = (it.height ?? 0) / bh;
						if (!(ww > 0 && hh > 0)) continue;
						const l = flatRem(it.text, byId).trim();
						os.push({ x: r4(Math.max(0, x)), y: r4(Math.max(0, y)), w: r4(Math.min(1, ww)), h: r4(Math.min(1, hh)), id, ...(l ? { l } : {}) });
						let s = occs.get(me); if (!s) occs.set(me, (s = new Set())); s.add(id);
					}
					if (os.length) seg.o = os;
				}
				out.push(seg);
			} else if (el.i === "x" && typeof el.text === "string") out.push({ x: el.text });
			else if (el.i === "s") out.push({ s: 1 });
			else if (typeof el.text === "string") push(el.text);
		}
		return out;
	};
	const nodes: RnNode[] = order.map((r, i) => {
		const n: RnNode = { k: [], p: parentIdx[i] };
		if (r.type === 6 && isObj(r.pd)) {
			const refs = Object.entries(r.pd).filter(([, x]) => x && !x.d).map(([id]) => id);
			const segs: Seg[] = [];
			for (const id of refs) { const j = idx.get(id); const t = j === undefined ? flatRem(byId.get(id)?.key, byId).trim() : ""; if (j === undefined && !t) continue; if (segs.length) segs.push(" · "); segs.push(j !== undefined ? { r: j } : t); }
			n.k = segs; n.pt = 1;
		} else {
			n.k = conv(r.key, i);
			const v = conv(r.value, i); if (v.length) n.v = v;
		}
		return n;
	});
	for (let i = 0; i < nodes.length; i++) { const p = nodes[i].p; if (p >= 0) (nodes[p].c ??= []).push(i); }
	// --- kartu
	const out: RnCard[] = []; const seen = new Set<string>();
	for (const c of cards) {
		if (!c || typeof c.rId !== "string" || typeof c.k !== "string") continue;
		const n = idx.get(c.rId); if (n === undefined) continue;
		const suf = c.k.slice(c.k.indexOf(".") + 1);
		let k: CardKind; let z: string | undefined;
		if (suf === "f" || suf === "b") k = suf;
		else if (clozes.get(n)?.has(suf)) { k = "c"; z = suf; }
		else if (occs.get(n)?.has(suf)) { k = "o"; z = suf; }
		else continue;
		const id = `${c.rId}.${suf}`; if (seen.has(id)) continue; seen.add(id);
		const card: RnCard = { id, n, k, ...(z ? { z } : {}) };
		// 5.13: simpan riwayat ulangan (nilai RemNote 0/0,5/1/1,5 → FSRS 1/2/3/4; "lewati" diabaikan)
		if (Array.isArray(c.h)) {
			const hist: [number, number][] = [];
			for (const e of c.h as { date?: unknown; score?: unknown }[]) {
				const t = typeof e?.date === "number" ? e.date : 0; const sc = typeof e?.score === "number" ? e.score : -1;
				if (!t || sc < 0 || (sc > 0 && sc < 0.25)) continue;
				hist.push([Math.round(t), sc < 0.25 ? 1 : sc < 0.75 ? 2 : sc < 1.25 ? 3 : 4]);
			}
			if (hist.length) card.h = hist.sort((a, b) => a[0] - b[0]);
		}
		if (Array.isArray(c.h) && c.h.length && typeof c.n === "number" && c.n > 0) {
			card.due = dayOf(c.n);
			const gap = typeof c.l === "number" && c.l > 0 ? (c.n - c.l) / 864e5 : 1;
			let b = 0; for (let i = 0; i < RN_GAP.length; i++) if (RN_GAP[i] <= gap * 1.25) b = i;
			card.b = b;
		}
		out.push(card);
	}
	// sidik isi per node (FNV-1a dari teks kunci+nilai) untuk membandingkan impor ulang
	const hx = nodes.map((n) => { const s = JSON.stringify([n.k, n.v ?? null]); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; });
	return { v: 1, name: o.name ?? "RemNote", made: o.now ?? Date.now(), ...(o.exported ? { exp: o.exported } : {}), mv: 0, roots: nodes.map((n, i) => (n.p < 0 ? i : -1)).filter((i) => i >= 0), nodes, img, cards: out, topics: [], bag: [], rid: order.map((r) => r._id), hx };
}

// ------------------------------------------------------------------ teks dari paket
export function segText(pk: RnPack, s: Seg[] | undefined, o: { cloze?: string; hideAll?: boolean; depth?: number } = {}): string {
	if (!s) return "";
	let out = "";
	for (const x of s) {
		if (typeof x === "string") out += x;
		else if ("t" in x) out += x.c && (o.hideAll || x.c === o.cloze) ? "[…]" : x.t;
		else if ("r" in x) out += (o.depth ?? 0) < 3 ? segText(pk, pk.nodes[x.r]?.k, { depth: (o.depth ?? 0) + 1 }) : "";
		else if ("x" in x) out += x.x;
		else if ("s" in x) out += " → ";
	}
	return out.replace(/\s+/g, " ").trim();
}
export const nodeTitle = (pk: RnPack, i: number) => segText(pk, pk.nodes[i]?.k) || (pk.nodes[i]?.k.some((s) => typeof s === "object" && "m" in s) ? "🖼️ Gambar" : "");
/** Jalur judul dari akar ke node (tanpa node itu sendiri). */
export function nodePath(pk: RnPack, i: number): number[] { const out: number[] = []; let p = pk.nodes[i]?.p ?? -1; let g = 0; while (p >= 0 && g++ < 60) { out.unshift(p); p = pk.nodes[p].p; } return out; }
export const hasImg = (s: Seg[] | undefined) => !!s?.some((x) => typeof x === "object" && "m" in x);
