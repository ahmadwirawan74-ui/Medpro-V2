/**
 * Penyesuaian styles.css saat dirakit, tanpa mengubah tampilan.
 *
 * perluasKelas: `[class*="mp-9"] .x` ditulis menjadi `:is(.mp-9, .mp-9-abc, …) .x`. Pemilih atribut `class` di depan pemilih lain membuat browser memeriksa ulang
 *   isi SETIAP unsur yang kelasnya berubah, termasuk milik Obsidian di luar MedPro. Dengan kelas yang disebut satu per satu, hanya perubahan pada kelas itu yang berpengaruh.
 * diamkanKalender: saat animasi dimatikan, setiap animasi dan transisi kalender ditiadakan satu per satu, bukan lewat pemilih menyeluruh.
 */
import { pecahKoma, uraiPemilih } from "./ringkas-pemilih.mjs";
/** Jalankan f(pemilih, isi) pada tiap aturan gaya; f mengembalikan pemilih baru. CSS sudah dipadatkan dan tanpa aturan bersarang. */
export function tiapAturan(css, f) {
	let o = "", a = 0; const T = [];
	for (let i = 0; i < css.length; i++) {
		const c = css[i]; if (c === "\\") { i++; continue; } if (c === '"' || c === "'") { let j = i + 1; while (css[j] !== c) j += css[j] === "\\" ? 2 : 1; i = j; continue; } if (c === "/" && css[i + 1] === "*") { i = css.indexOf("*/", i) + 1; continue; }
		if (c === "(") { let d = 1; while (d) { i++; if (css[i] === "\\") { i++; continue; } if (css[i] === '"' || css[i] === "'") { const q = css[i]; i++; while (css[i] !== q) i += css[i] === "\\" ? 2 : 1; continue; } if (css[i] === "(") d++; else if (css[i] === ")") d--; } continue; }
		if (c === "{") { const h = css.slice(a, i), t = h.replace(/^(?:\s|\/\*[\s\S]*?\*\/)*/, ""); if (t[0] === "@") { T.push(/^@(?:media|supports|container|layer|scope|starting-style)\b/.test(t) ? "g" : "x"); o += css.slice(a, i + 1); a = i + 1; continue; } if (T[T.length - 1] === "x") { T.push("r"); continue; } let j = i + 1, d = 1; while (d) { const x = css[j]; if (x === "\\") { j += 2; continue; } if (x === '"' || x === "'") { let k = j + 1; while (css[k] !== x) k += css[k] === "\\" ? 2 : 1; j = k + 1; continue; } if (x === "{") d++; else if (x === "}") d--; j++; } const isi = css.slice(i + 1, j - 1); o += h.slice(0, h.length - t.length) + f(t, isi) + "{" + isi + "}"; a = j; i = j - 1; continue; }
		if (c === "}") { T.pop(); o += css.slice(a, i + 1); a = i + 1; continue; } if (c === ";" && !T.length) { o += css.slice(a, i + 1); a = i + 1; }
	}
	return o + css.slice(a);
}
const SUB = /\[class\*=["']?([\w-]+)["']?\]/g;
export function perluasKelas(css, sumber) {
	const tk = [...new Set(sumber.match(/[A-Za-z][\w-]*/g))], C = new Map(), daftar = (x) => { let L = C.get(x); if (!L) { L = tk.filter((k) => k.includes(x) && /^[a-z]/.test(k) && !k.endsWith("-")).sort(); C.set(x, L); } return L; }; let n = 0;
	return { css: tiapAturan(css, (s) => { if (!s.includes("[class*=")) return s; return pecahKoma(s).map((p) => { const R = uraiPemilih(p); if (!R || R.length < 2) return p; const akhir = R[R.length - 1][1].join(""), depan = p.slice(0, p.length - akhir.length); if (!p.endsWith(akhir) || !depan.includes("[class*=")) return p; return depan.replace(SUB, (u, x) => { const L = daftar(x); if (!L.length || L.length > 600) throw new Error(`gaya-ringan: ${L.length} kelas cocok dengan ${u}`); n++; return `:is(${L.map((k) => "." + k).join(",")})`; }) + akhir; }).join(","); }), n };
}
export function diamkanKalender(css, sumberKalender = "") {
	/* kendali umum yang dipakai di dalam kalender (tombol, pilihan, isian) tidak bernama mp-kal: transisinya ikut ditiadakan */
	const K = new Set(sumberKalender.match(/\bmp-[\w-]*[\w]/g) ?? []), T = new Set(), umum = (x) => /\.mp-(?:ds|k|flow)-/.test(x) || (x.match(/\.(mp-[\w-]+)/g) ?? []).some((c) => K.has(c.slice(1))) || /(?:^|[(,\s])(?:button|input|select|textarea|a|label|summary)(?![\w-])/.test(x);
	tiapAturan(css, (s, isi) => { if (/(?:^|;)transition(?:-\w+)?:(?!none)/.test(isi)) for (const p of pecahKoma(s)) { if (p.includes(".mp-kal") || p.includes(":not(.mp-no-motion)") || !/^\.mp(?=[\s.[:>])/.test(p)) continue; const R = uraiPemilih(p); if (R?.length && umum(R[R.length - 1][1].join(""))) T.add(p.replace(/^\.mp(?=[\s.[:>])/, ".mp.mp-no-motion")); } return s; });
	const L = new Set(); tiapAturan(css, (s, isi) => { if (s.includes(".mp-kal") && /(?:^|;)(?:animation|transition)(?:-\w+)?:(?!none)/.test(isi)) for (const p of pecahKoma(s)) { if (!p.includes(".mp-kal")) continue; const q = p.replace(/^\.mp(?=[\s.[:>])/, ".mp.mp-no-motion"); if (q === p) throw new Error("gaya-ringan: pemilih kalender tidak diawali .mp: " + p.slice(0, 120)); L.add(q); } return s; });
	return { css: `${css}${L.size ? `${[...L].join(",")}{animation:none!important;transition:none!important}` : ""}${T.size ? `${[...T].join(",")}{transition:none!important}` : ""}`, n: L.size, umum: T.size };
}
/**
 * `.mp *::before` dan `.mp *::after` membuat browser menghitung gaya dua unsur semu untuk SETIAP unsur, walau hampir semuanya tidak punya isi. Isinya hanya mematikan gerak
 * (setelan perangkat "kurangi gerak") dan blur (HP), jadi diganti dengan daftar unsur semu yang memang bergerak. Tidak ada unsur semu yang memakai blur; bila kelak ada, perakitan ini gagal.
 */
export function semuTepat(css) {
	const SEMU = /::?(?:before|after)$/, MENYELURUH = /^\.mp(?:\.mp-narrow|\[data-mp-theme\^=["']?pro["']?\])? \*::?(?:before|after)$/, L = new Set(); let n = 0;
	tiapAturan(css, (s, isi) => { for (const p of pecahKoma(s)) { if (!SEMU.test(p) || MENYELURUH.test(p) || p.startsWith(".pcl-root")) continue; if (/backdrop-filter:(?!none)/.test(isi)) throw new Error("gaya-ringan: unsur semu dengan blur perlu dimatikan di HP: " + p.slice(0, 120)); if (/(?:^|;)(?:animation|transition)(?:-\w+)?:(?!none)/.test(isi)) L.add(p); } return s; });
	const baru = tiapAturan(css, (s, isi) => { const P = pecahKoma(s), K = P.filter((p) => !MENYELURUH.test(p)); if (K.length === P.length) return s; if (!K.length || !isi.split(";").filter(Boolean).every((d) => /^(?:-webkit-)?(?:backdrop-filter|animation|transition|scroll-behavior)/.test(d.trim()))) throw new Error("gaya-ringan: aturan unsur semu menyeluruh yang belum dikenal: " + s.slice(0, 120)); n += P.length - K.length; return K.join(","); });
	return { css: `${baru}@media (prefers-reduced-motion:reduce){${[...L].join(",")}{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}`, n, jumlah: L.size };
}
/**
 * Kaca buram (backdrop-filter) pada bilah lengket, tombol mengambang, dan lembar yang tersembunyi membuat GPU membaca dan mengaburkan ulang isi di belakangnya pada tiap bingkai saat digulir.
 * Di sini dilepas, dan warna yang tadinya sedikit tembus pandang dicampur dengan warna halaman, jadi tampilannya saat diam sama. Yang dipertahankan: penampil anatomi 3D, dialog yang menutup layar, kartu lisensi, dan game.
 */
const KACA = /\.mp-(?:x3-(?:stage|search|cube|tools|clip|hid|hint|toast|sres)|x7-|58-|a3-|bd-zoom|ar-ov|fc-ov|lic-)|\.pcl-/;
export function lepasKaca(css) {
	let n = 0; const s = css.split("}").map((r) => { const i = r.lastIndexOf("{"), d = r.slice(i + 1); if (i < 0 || !/backdrop-filter:(?!none)/.test(d) || KACA.test(r.slice(r.lastIndexOf("{", i - 1) + 1, i))) return r; n++;
		return r.slice(0, i + 1) + d.replace(/(?:^|;)(?:-webkit-)?backdrop-filter:[^;]+/g, "").replace(/^;/, "").replace(/(^|;)(background(?:-color)?:)color-mix\(in srgb,((?:[^()]|\([^()]*\))+?) (\d+)%,transparent\)/, (m, a, b, x, p) => (+p >= 70 ? `${a}${b}color-mix(in srgb,${x} ${p}%,var(--ds-bg,var(--background-primary)))` : m)); }).join("}"); return { css: s, n };
}
/**
 * Animasi masuk ber-`both` menahan nilai akhirnya selamanya. Walau nilainya sama dengan keadaan biasa (tidak pudar, tidak bergeser), tiap unsur itu tetap menjadi lapisan GPU sendiri, dan semua yang menumpuk di atasnya ikut dipisah:
 * satu halaman bisa punya 70–100 lapisan. `backwards` memberi gerakan yang sama lalu melepas unsurnya. Hanya untuk keyframes yang bingkai akhirnya memang keadaan biasa.
 */
/* Kartu "sudah" dan langkah "belum" punya kepekatan sendiri yang selama ini tertutup oleh nilai akhir animasinya; dibiarkan supaya tampilannya tidak berubah. */
const TAHAN = new Set(["mp-rw-in", "mp-rs-in"]);
export function lepasAkhir(css) {
	const BIASA = /^(?:opacity:1|transform:(?:none|translate(?:[XY]|3d)?\((?:0(?:px|%)?,?)+\)|scale\(1\)|scale[XY]\(1\)|translate(?:[XY])?\(0\) scale\(1\)|scale\(1\) translate(?:[XY])?\(0\))|filter:none|filter:blur\(0(?:px)?\))$/, ok = new Set(), semua = new Map();
	for (const m of css.matchAll(/@(?:-webkit-)?keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)) { const F = [...m[2].matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter((x) => x[1].split(",").some((k) => /^\s*(?:to|100%)\s*$/.test(k))), D = F.flatMap((x) => x[2].split(";").map((d) => d.trim()).filter(Boolean)), biasa = D.every((d) => /^animation-timing-function:/.test(d) || BIASA.test(d)); semua.set(m[1], (semua.get(m[1]) ?? true) && biasa); }
	for (const [k, v] of semua) if (v && !TAHAN.has(k)) ok.add(k); let n = 0; const s = css.split("}").map((r) => { const i = r.lastIndexOf("{"), d = r.slice(i + 1); if (i < 0 || !/(?:^|;)animation:[^;]*\bboth\b/.test(d)) return r; return r.slice(0, i + 1) + d.replace(/(^|;)animation:([^;]*)/g, (m, a, v) => { const L = v.split(/,(?![^()]*\))/); return `${a}animation:${L.map((x) => { const w = x.trim().replace(/!important$/, "").split(/\s+(?![^()]*\))/), nama = w.find((k) => semua.has(k)); if (!/\bboth\b/.test(x) || !nama || !ok.has(nama)) return x; n++; return x.replace(/\bboth\b/, "backwards"); }).join(",")}`; }); }).join("}"); return { css: s, n, tetap: [...semua].filter(([, v]) => !v).map(([k]) => k) };
}
/** Untuk uji: pemilih yang masih bergantung pada atribut class di depan pemilih lain. */
export function sisaAtributKelas(css) { const R = []; tiapAturan(css, (s) => { if (s.includes("[class")) for (const p of pecahKoma(s)) { const U = uraiPemilih(p); if (U?.slice(0, -1).some(([, q]) => q.some((x) => x.includes("[class")))) R.push(p); } return s; }); return R; }
