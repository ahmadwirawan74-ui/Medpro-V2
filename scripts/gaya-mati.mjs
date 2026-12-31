/**
 * Membuang aturan CSS yang tidak mungkin berlaku: pemilihnya memerlukan kelas mp-… yang tidak pernah disebut di kode sumber.
 * Tampilannya dari versi lama yang sudah diganti, tetapi browser tetap membaca dan menyimpannya setiap kali Obsidian dibuka.
 *
 * Kelas dianggap terpakai bila disebut utuh, bila berawalan potongan yang disambung di kode (`mp-x-${id}`, "mp-x-" + id), atau bila merupakan kelas yang disebut utuh
 * ditambah akhiran yang disambung (`${dasar}-isi`). Kelas lain (is-…, milik Obsidian, .pcl-…) tidak pernah dijadikan alasan membuang.
 */
import { pecahKoma, uraiPemilih } from "./ringkas-pemilih.mjs"; import { tiapAturan } from "./gaya-ringan.mjs";
export function kelasTerpakai(sumber) {
	const U = new Set(sumber.match(/\bmp-[\w-]*\w/g)), awal = new Set(), akhir = new Set();
	for (const m of sumber.matchAll(/\b(mp-[\w-]*)(?:\$\{|["'`]\s*\+)/g)) awal.add(m[1]); for (const m of sumber.matchAll(/(?:\}|\+\s*["'`])(-[\w-]*\w)/g)) akhir.add(m[1]);
	if ([...awal].some((a) => a.length < 5)) throw new Error("gaya-mati: kelas dirangkai dari awalan yang terlalu pendek: " + [...awal].filter((a) => a.length < 5).join(", ")); const A = [...awal], S = [...akhir], T = new Map();
	return (k) => { let r = T.get(k); if (r === undefined) { r = U.has(k) || A.some((a) => k.startsWith(a)) || S.some((s) => k.endsWith(s) && U.has(k.slice(0, -s.length))); T.set(k, r); } return r; };
}
/** Pemilih tanpa pilihan yang mati; null bila seluruhnya tidak mungkin cocok. */
export function saring(s, hidup) {
	const R = uraiPemilih(s); if (!R) return s; let o = "";
	for (const [hub, P] of R) {
		let q = ""; for (const p of P) {
			if (p[0] === ".") { const k = p.slice(1).replace(/\\/g, ""); if (/^mp-/.test(k) && !hidup(k)) return null; q += p; continue; }
			const m = /^:(is|where|has|not)\(([\s\S]*)\)$/.exec(p); if (!m) { q += p; continue; }
			const L = pecahKoma(m[2]), T = L.map((x) => (/^[>+~]/.test(x) ? x : saring(x, hidup))).filter((x) => x !== null); if (m[1] === "not") { q += p; continue; } /* bobot :is() mengikuti pilihan terberat: bila yang terberat ikut terbuang, daftarnya dibiarkan utuh */
			if (!T.length) return null; q += T.length === L.length || (m[1] === "is" && !samaBerat(L, T)) || m[1] === "has" ? p : `:${m[1]}(${T.join(",")})`;
		}
		o += (hub === " " ? " " : hub) + q;
	}
	return o;
}
import { bobot } from "./ringkas-pemilih.mjs"; const berat = (L) => L.map(bobot).reduce((a, b) => (!a || !b ? null : a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0 ? a : b), samaBerat = (L, T) => { const x = L.every((y) => bobot(y)) && berat(L), y = T.every((z) => bobot(z)) && berat(T); return !!x && !!y && x.join() === y.join(); };
export function buangMati(css, sumber) {
	const hidup = kelasTerpakai(sumber), MATI = "\u0000"; let n = 0, sebagian = 0; const mati = new Set();
	let o = tiapAturan(css, (s) => { if (!s.includes(".mp-")) return s; const L = pecahKoma(s), T = L.map((x) => saring(x, hidup)).filter((x) => x !== null); if (T.length === L.length) return T.join(","); if (!T.length) { n++; for (const m of s.matchAll(/\.(mp-[\w-]+)/g)) if (!hidup(m[1])) mati.add(m[1]); return MATI; } sebagian++; return T.join(","); });
	o = buangTanda(o, MATI); const kf = buangKeyframes(o); return { css: kf.css, n, sebagian, keyframes: kf.n, mati: [...mati].sort() };
}
/** Hapus "\0{…}" beserta pembungkus @media/@supports/@container yang menjadi kosong. */
function buangTanda(css, t) { let o = ""; for (let i = 0; i < css.length; ) { if (css[i] === t) { let j = css.indexOf("{", i), d = 0; for (; j < css.length; j++) { const c = css[j]; if (c === '"' || c === "'") { j++; while (css[j] !== c) j += css[j] === "\\" ? 2 : 1; continue; } if (c === "{") d++; else if (c === "}" && !--d) break; } i = j + 1; continue; } const j = css.indexOf(t, i); o += css.slice(i, j < 0 ? css.length : j); i = j < 0 ? css.length : j; } for (let l = -1; l !== o.length; ) { l = o.length; o = o.replace(/@(?:media|supports|container)[^{};]*\{\}/g, ""); } return o; }
/** Buang @keyframes yang namanya tidak dipakai aturan mana pun. */
function buangKeyframes(css) { const N = [...css.matchAll(/@(?:-webkit-)?keyframes ([\w-]+)\{/g)].map((m) => m[1]); let n = 0; for (const k of new Set(N)) { const r = new RegExp(`(?:animation(?:-name)?|--[\\w-]+):[^;}]*(?<![\\w-])${k}(?![\\w-])`); if (r.test(css)) continue; css = css.replace(new RegExp(`@(?:-webkit-)?keyframes ${k}\\{(?:[^{}]*\\{[^{}]*\\})*\\}`, "g"), () => { n++; return ""; }); } return { css, n }; }
