/**
 * Mempercepat styles.css tanpa mengubah tampilan.
 *
 * Browser menyimpan aturan CSS menurut kelas pada bagian paling kanan pemilihnya. Aturan yang berakhir dengan `:is(.a, .b, …)` tidak punya satu kelas pun,
 * jadi diuji ke SETIAP unsur di layar. Di MedPro ada ratusan aturan seperti itu. Di sini `X :is(.a, .b)` ditulis menjadi `X .a, X .b`.
 * Bobot (specificity) `:is()` sama dengan pilihan terberatnya; pilihan yang lebih ringan diberi pengganjal `:is(…, .mp-00.mp-00)` yang tidak pernah cocok, sehingga urutan menang-kalah aturan tetap sama.
 */
const NAMA = /^(?:[-\w\u0080-\uffff]|\\.)+/;
/** Pecah menurut koma di tingkat teratas. */
export function pecahKoma(s) { const L = []; let d = 0, q = "", a = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === "\\") { i++; continue; } if (q) { if (c === q) q = ""; continue; } if (c === '"' || c === "'") q = c; else if (c === "(" || c === "[") d++; else if (c === ")" || c === "]") d--; else if (c === "," && !d) { L.push(s.slice(a, i)); a = i + 1; } } L.push(s.slice(a)); return L.map((x) => x.trim()); }
/** Pemilih menjadi deret [penghubung, potongan sederhana[]]. */
function urai(s) {
	const R = []; let i = 0, hub = "", P = []; const tutup = () => { if (P.length) { R.push([hub, P]); P = []; } };
	while (i < s.length) {
		const c = s[i];
		if (/[\s>+~]/.test(c)) { let j = i, h = " "; while (j < s.length && /[\s>+~]/.test(s[j])) { if (!/\s/.test(s[j])) h = s[j]; j++; } tutup(); hub = h; i = j; continue; }
		if (c === "[" || c === ":") { let j = i, d = 0, q = ""; if (c === ":") { j++; if (s[j] === ":") j++; const m = NAMA.exec(s.slice(j)); if (!m) return null; j += m[0].length; if (s[j] !== "(") { P.push(s.slice(i, j)); i = j; continue; } } for (; j < s.length; j++) { const x = s[j]; if (x === "\\") { j++; continue; } if (q) { if (x === q) q = ""; continue; } if (x === '"' || x === "'") q = x; else if (x === "(" || x === "[") d++; else if (x === ")" || x === "]") { if (!--d) { j++; break; } } } P.push(s.slice(i, j)); i = j; continue; }
		if (c === "*") { P.push("*"); i++; continue; } const t = c === "." || c === "#" ? 1 : 0, m = NAMA.exec(s.slice(i + t)); if (!m) return null; P.push(s.slice(i, i + t + m[0].length)); i += t + m[0].length;
	}
	tutup(); return R;
}
export const uraiPemilih = urai;
const isi = (p) => /^:{1,2}[-\w]+\(([\s\S]*)\)$/.exec(p)?.[1] ?? "", tambah = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], banding = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2], NOL = [0, 0, 0];
/** Bobot satu potongan; null bila tidak yakin. */
function bobotP(p) { if (p === "*") return NOL; if (p[0] === "#") return [1, 0, 0]; if (p[0] === "." || p[0] === "[") return [0, 1, 0]; if (p.startsWith("::")) return [0, 0, 1]; if (p[0] !== ":") return [0, 0, 1]; const n = /^:([-\w]+)/.exec(p)[1]; if (n === "where") return NOL; if (/^(?:is|not|has)$/.test(n)) return terberat(isi(p)); if (/^nth-(?:last-)?child$/.test(n)) { const o = isi(p).split(/\bof\b/)[1]; if (!o) return [0, 1, 0]; const b = terberat(o); return b && tambah([0, 1, 0], b); } if (/^(?:before|after|first-line|first-letter)$/.test(n)) return [0, 0, 1]; if (/^(?:host|host-context|slotted|part|matches|any|-webkit-any)$/.test(n)) return null; return [0, 1, 0]; }
export function bobot(s) { const R = urai(s); if (!R) return null; let b = NOL; for (const [, P] of R) for (const p of P) { const x = bobotP(p); if (!x) return null; b = tambah(b, x); } return b; }
const terberat = (d) => { let m = NOL; for (const s of pecahKoma(d)) { const b = bobot(s); if (!b) return null; if (banding(b, m) > 0) m = b; } return m; };
const kunci = (P) => P.find((p) => p[0] === "#") ?? P.find((p) => p[0] === ".") ?? P.find((p) => p[0] === "[") ?? P.find((p) => p !== "*" && p[0] !== ":"), /** Pengganjal bobot: nama yang tidak pernah dipakai unsur mana pun. Diperiksa build-css.mjs terhadap kode sumber. */ NIHIL = "mp-00", ganjal = ([a, b, c]) => (c > 1 ? "mp-z ".repeat(c - 1) : "") + (c ? "mp-z" : "") + `#${NIHIL}`.repeat(a) + `.${NIHIL}`.repeat(b);
/** Satu pemilih menjadi satu atau beberapa pemilih yang setara. */
export function ringkas(s) {
	const R = urai(s); if (!R?.length) return [s]; const P = R[R.length - 1][1]; if (kunci(P)) return [s]; const n = P.findIndex((p) => /^:(?:is|where)\(/.test(p) && pecahKoma(isi(p)).length > 1); if (n < 0) return [s];
	const A = pecahKoma(isi(P[n])), nol = P[n].startsWith(":where("), U = A.map(urai); if (U.some((u) => !u?.length || u[0][0] || u.some(([, q]) => q.some((x) => x.startsWith("::"))))) return [s];
	/* pilihan tanpa kelas di ujungnya (".a *") tetap menyeluruh; cukup dia yang tertinggal di dalam :is() */ const bisa = U.map((u) => !!kunci(u[u.length - 1][1])); if (!bisa.some(Boolean)) return [s];
	const B = A.map(bobot); if (B.some((b) => !b)) return [s]; const m = B.reduce((a, b) => (banding(b, a) > 0 ? b : a), NOL), sisa = P.filter((p, i) => i !== n && p !== "*"), depan = s.slice(0, s.length - P.join("").length); if (!s.endsWith(P.join(""))) return [s];
	const SA = A.filter((_, i) => !bisa[i]), mS = B.filter((_, i) => !bisa[i]).reduce((a, b) => (banding(b, a) > 0 ? b : a), NOL), tinggal = SA.length ? [`${depan}:${nol ? "where" : "is"}(${SA.join(",")}${!nol && banding(mS, m) ? "," + ganjal(m) : ""})${sisa.join("")}`] : [];
	return tinggal.concat(A.flatMap((a, i) => { if (!bisa[i]) return []; const k = kunci(U[i][U[i].length - 1][1]), utuh = U[i].length === 1; if (nol) return `${depan}:where(${utuh ? a : `${k}`})${utuh ? "" : `:where(${a})`}${sisa.join("")}`; if (utuh && !banding(B[i], m)) return depan + a + sisa.join(""); return `${depan}:where(${k}):is(${a}${banding(B[i], m) ? "," + ganjal(m) : ""})${sisa.join("")}`; }));
}
/** Seluruh berkas CSS yang sudah dipadatkan (tanpa aturan bersarang). */
export function ringkasCss(css) {
	let o = "", i = 0, a = 0, n = 0; const T = []; // tumpukan: "gaya" berisi aturan gaya, "lewat" dilewati apa adanya
	while (i < css.length) {
		const c = css[i]; if (c === "\\") { i += 2; continue; } if (c === '"' || c === "'") { let j = i + 1; while (css[j] !== c) j += css[j] === "\\" ? 2 : 1; i = j + 1; continue; } if (c === "/" && css[i + 1] === "*") { i = css.indexOf("*/", i) + 2; continue; }
		if (c === "(") { let d = 1, j = i + 1, q = ""; while (d) { const x = css[j]; if (x === "\\") { j += 2; continue; } if (q) { if (x === q) q = ""; } else if (x === '"' || x === "'") q = x; else if (x === "(") d++; else if (x === ")") d--; j++; } i = j; continue; }
		if (c === ";") { if (!T.length || T[T.length - 1] === "gaya") { o += css.slice(a, i + 1); a = i + 1; } i++; continue; }
		if (c === "{") {
			const mentah = css.slice(a, i), kepala = mentah.replace(/^(?:\s*\/\*[\s\S]*?\*\/)*\s*/, ""), luar = !T.length || T[T.length - 1] === "gaya";
			if (!luar) { i++; T.push("lewat"); continue; } if (kepala[0] === "@") { T.push(/^@(?:media|supports|container|layer|scope|starting-style)\b/.test(kepala) ? "gaya" : "lewat"); o += css.slice(a, i + 1); a = ++i; continue; }
			const L = pecahKoma(kepala), B = L.flatMap(ringkas); if (B.length !== L.length) n++; o += mentah.slice(0, mentah.length - kepala.length) + (B.length !== L.length ? B.join(",") : kepala) + "{"; a = ++i; T.push("lewat"); continue;
		}
		if (c === "}") { T.pop(); i++; if (!T.length || T[T.length - 1] === "gaya") { o += css.slice(a, i); a = i; } continue; } i++;
	}
	return { css: o + css.slice(a), aturan: n };
}
