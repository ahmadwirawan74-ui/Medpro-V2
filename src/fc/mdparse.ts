/**
 * MedPro 5.13 — pembaca flashcard di catatan Obsidian (format plugin "Flashcard Hafalan"):
 *   Tanya :: Jawab · Istilah ::: Definisi (dua arah) · kalimat {{rumpang|petunjuk}} ·
 *   multi-baris dengan baris "?" (atau "??" = juga dibalik) · daftar "- " · pilihan ganda "- [x]" · tabel.
 * Catatan dikenali dari tag #flashcards atau #flashcards/<topik> (frontmatter atau badan catatan).
 * Murni teks → mudah diuji, tanpa obsidian.
 */
export type MdKind = "satu" | "balik" | "cloze" | "multi" | "daftar" | "pg" | "tabel";
export interface MdCard {
	id: string;
	kind: MdKind;
	/** pertanyaan (markdown sebaris/multibaris) */
	q: string;
	/** jawaban */
	a: string;
	/** cloze: teks utuh + indeks rumpang yang ditanyakan */
	cz?: { text: string; i: number };
	/** pilihan ganda */
	opts?: { t: string; ok: boolean }[];
	why?: string;
	/** konteks judul (# › ## › ###) */
	ctx: string;
	line: number;
}

const fnv = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
const clean = (s: string) => s.replace(/\s+/g, " ").trim();
export const CLOZE = /\{\{([^{}|]+?)(?:\|([^{}]*?))?\}\}/g;

/** Apakah teks catatan bertag flashcard? (tag default "flashcards") */
export function hasFcTag(text: string, tag = "flashcards"): boolean {
	const t = tag.replace(/^#/, "").toLowerCase();
	const fm = /^---\n([\s\S]*?)\n---/.exec(text);
	if (fm) {
		const y = fm[1].toLowerCase();
		const re = new RegExp(`(^|[\\s\\[,"'-])#?${t.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}(\\/[\\w/-]+)?(?=$|[\\s,\\]"'])`, "m");
		if (/^tags?\s*:/m.test(y) && re.test(y)) return true;
	}
	const body = fm ? text.slice(fm[0].length) : text;
	return new RegExp(`(^|\\s)#${t.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}(\\/[\\w/-]+)?(?=$|\\s)`, "im").test(body);
}

/** Tag flashcards/<topik> pertama (untuk pengelompokan). */
export function fcTopic(text: string, tag = "flashcards"): string {
	const m = new RegExp(`#?${tag}\\/([\\w/-]+)`, "i").exec(text);
	return m ? m[1] : "";
}

/** Baca semua kartu dalam satu catatan. */
export function parseMd(text: string): MdCard[] {
	const out: MdCard[] = [];
	let src = text.replace(/\r\n?/g, "\n");
	let off = 0;
	const fm = /^---\n[\s\S]*?\n---\n?/.exec(src);
	if (fm) { off = fm[0].split("\n").length - 1; src = src.slice(fm[0].length); }
	const lines = src.split("\n");
	const H: string[] = [];
	let fence = false;
	let block: { t: string; ln: number }[] = [];
	const ctx = () => H.filter(Boolean).join(" › ");
	const push = (c: Omit<MdCard, "id" | "ctx"> & { key: string }) => { const { key, ...rest } = c; out.push({ ...rest, ctx: ctx(), id: `md:${fnv(key)}` }); };
	const single = (raw: string, ln: number) => {
		const s = raw.replace(/^\s*(?:[-*+]|\d+[.)])\s+(?!\[[ xX]\])/, "").trim();
		if (!s) return;
		const bi = s.indexOf(":::");
		if (bi > 0) {
			const q = s.slice(0, bi).trim(); const a = s.slice(bi + 3).trim();
			if (q && a) { push({ kind: "balik", q, a, line: ln, key: `${q}\u0001${a}\u0001f` }); push({ kind: "balik", q: a, a: q, line: ln, key: `${q}\u0001${a}\u0001r` }); }
			return;
		}
		const i = s.indexOf("::");
		if (i > 0 && s.indexOf("::", i + 2) < 0) {
			const q = s.slice(0, i).trim(); const a = s.slice(i + 2).trim();
			if (q && a && !/^https?$/i.test(q)) push({ kind: "satu", q, a, line: ln, key: `${q}\u0001${a}` });
			return;
		}
		const cz = [...s.matchAll(CLOZE)];
		if (cz.length) cz.forEach((m, k) => push({ kind: "cloze", q: s, a: m[1].trim(), cz: { text: s, i: k }, line: ln, key: `${s}\u0001c${k}` }));
	};
	const flush = () => {
		if (!block.length) return;
		const qi = block.findIndex((b) => /^\?{1,2}$/.test(b.t.trim()));
		if (qi > 0 && qi < block.length - 1) {
			const q = block.slice(0, qi).map((b) => b.t).join("\n").trim();
			const rev = block[qi].t.trim() === "??";
			const ans = block.slice(qi + 1).map((b) => b.t);
			const ln = block[0].ln;
			const opts = ans.filter((l) => /^\s*[-*]\s+\[[ xX]\]\s+/.test(l));
			if (opts.length >= 2) {
				const o = opts.map((l) => ({ t: l.replace(/^\s*[-*]\s+\[[ xX]\]\s+/, "").trim(), ok: /\[[xX]\]/.test(l) }));
				const why = ans.filter((l) => !/^\s*[-*]\s+\[/.test(l)).join("\n").trim();
				push({ kind: "pg", q, a: o.filter((x) => x.ok).map((x) => x.t).join("; "), opts: o, why: why || undefined, line: ln, key: `${q}\u0001pg` });
			} else {
				const a = ans.join("\n").trim();
				const kind: MdKind = ans.every((l) => /^\s*\|/.test(l)) ? "tabel" : ans.filter((l) => l.trim()).every((l) => /^\s*([-*+]|\d+[.)])\s+/.test(l)) ? "daftar" : "multi";
				push({ kind, q, a, line: ln, key: `${q}\u0001m` });
				if (rev) push({ kind, q: a, a: q, line: ln, key: `${q}\u0001m\u0001r` });
			}
		} else for (const b of block) single(b.t, b.ln);
		block = [];
	};
	lines.forEach((raw, k) => {
		const ln = k + off + 1;
		if (/^\s*(```|~~~)/.test(raw)) { flush(); fence = !fence; return; }
		if (fence) return;
		const h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(raw);
		if (h) { flush(); const lv = h[1].length; H.length = lv; H[lv - 1] = clean(h[2].replace(/#\S+/g, "")); return; }
		if (/^\s*>/.test(raw) || /^\s*%%/.test(raw)) { flush(); return; }
		if (!raw.trim()) { flush(); return; }
		block.push({ t: raw, ln });
	});
	flush();
	return out;
}

// ------------------------------------------------------------------ tampilan markdown sederhana (tanpa obsidian)
function inline(host: HTMLElement, s: string) {
	// **tebal**, *miring*, ==sorot==, `kode`, [[tautan|alias]]
	const re = /(\*\*[^*]+\*\*|__[^_]+__|==[^=]+==|`[^`]+`|\[\[[^\]]+\]\]|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
	let at = 0;
	for (const m of s.matchAll(re)) {
		const i = m.index ?? 0; if (i > at) host.appendText(s.slice(at, i));
		const t = m[0];
		if (t.startsWith("**") || t.startsWith("__")) host.createEl("b", { text: t.slice(2, -2) });
		else if (t.startsWith("==")) host.createEl("mark", { text: t.slice(2, -2) });
		else if (t.startsWith("`")) host.createEl("code", { text: t.slice(1, -1) });
		else if (t.startsWith("[[")) host.createSpan({ cls: "mp-fc-wl", text: t.slice(2, -2).split("|").pop() ?? "" });
		else host.createEl("i", { text: t.slice(1, -1) });
		at = i + t.length;
	}
	if (at < s.length) host.appendText(s.slice(at));
}
/** Markdown ringan → DOM: paragraf, daftar, tabel, cloze (tersembunyi/terbuka). */
export function mdRender(host: HTMLElement, md: string, o: { cloze?: number; reveal?: boolean } = {}) {
	const lines = md.split("\n");
	let i = 0;
	while (i < lines.length) {
		const l = lines[i];
		if (/^\s*\|/.test(l)) {
			const rows: string[][] = [];
			while (i < lines.length && /^\s*\|/.test(lines[i])) { const r = lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()); if (!r.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(r); i++; }
			const wrap = host.createDiv("mp-fc-tblw"); const t = wrap.createEl("table", { cls: "mp-fc-tbl" });
			rows.forEach((r, k) => { const tr = t.createEl("tr"); for (const c of r) inline(tr.createEl(k ? "td" : "th"), c); });
			continue;
		}
		if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
			const ol = /^\s*\d/.test(l); const list = host.createEl(ol ? "ol" : "ul", { cls: "mp-fc-ul" });
			while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) { inline(list.createEl("li"), lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, "")); i++; }
			continue;
		}
		const p = host.createDiv("mp-fc-p");
		if (o.cloze !== undefined) {
			let k = 0; let at = 0;
			for (const m of l.matchAll(CLOZE)) {
				const s = m.index ?? 0; if (s > at) inline(p, l.slice(at, s));
				const sp = p.createSpan({ cls: "mp-rn-cz" });
				if (k === o.cloze) { if (o.reveal) { sp.addClass("is-ans"); sp.setText(m[1]); } else { sp.addClass("is-hidden"); sp.setText(m[2] ? `[ ${m[2]} ]` : "[ … ]"); } }
				else sp.setText(m[1]);
				k++; at = s + m[0].length;
			}
			if (at < l.length) inline(p, l.slice(at));
		} else inline(p, l);
		i++;
	}
}
export const mdPlain = (s: string) => s.replace(CLOZE, "$1").replace(/[*_=`]|\[\[|\]\]/g, "").replace(/^\s*[-*+]\s+(\[[ xX]\]\s+)?/gm, "").replace(/\|/g, " ").replace(/\s+/g, " ").trim();
