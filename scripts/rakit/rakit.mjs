/**
 * Perakit main.js MedPro.
 *
 * Kenapa bukan satu bundel biasa: di HP, BRAT dan Obsidian melewatkan seluruh main.js sebagai satu teks lewat jembatan Android. Berkas 35 MB membuat
 * aplikasi kehabisan memori dan tertutup paksa. Di PC pun semua materi ikut diurai dan dijalankan setiap Obsidian dibuka.
 * Di sini tiap modul baru dijalankan saat pertama kali dipakai, dan teksnya disimpan per kelompok dalam bentuk padat (deflate, base64).
 */
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
import { KELOMPOK, SESUDAH, TUNDA } from "./kelompok.mjs";
const LUAR = ["obsidian", "electron", "@codemirror/*", "@lezer/*", "html2canvas", "dompurify", "canvg"], CJS = /^(?:tesseract\.js|lz-string|jsqr|qrcode-generator)$/;
const PEMBANTU = /^var __(?:create|defProp|getOwnPropDesc|getOwnPropNames|getProtoOf|hasOwnProp|export|copyProps|toESM|toCommonJS|publicField|defNormalProp|reExport) = /;
const lolos = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), vendor = (k) => k.startsWith("node_modules/"), namaV = (k) => /^node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(k)[1];
/** Buang pembantu esbuild di kepala modul; pemuat menyediakannya satu kali untuk semua. */
function tanpaKepala(c, k) {
	const L = c.split("\n"); let i = 0;
	for (; i < L.length; i++) { if (L[i] === '"use strict";') continue; if (!PEMBANTU.test(L[i])) break; if (/[{(]$/.test(L[i])) do i++; while (i < L.length && !/^[)}]+;$/.test(L[i])); }
	const r = L.slice(i).join("\n"); if (/^var __\w+ = /m.test(r)) throw new Error(`Perakit: pembantu esbuild yang belum dikenal di ${k}: ${/^var __\w+ = .{0,80}/m.exec(r)[0]}`); return r;
}
/** Hanya ASCII, supaya main.js tersimpan satu bita per huruf di memori. esbuild membiarkan huruf lain di dalam regex. */
const ascii = (s) => { let o = "", a = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c > 126) { o += s.slice(a, i) + "\\u" + c.toString(16).padStart(4, "0"); a = i + 1; } } return a ? o + s.slice(a) : s; };

export async function rakit({ esbuild, akar, plugins, mesinGame }) {
	const dasar = { absWorkingDir: akar, external: LUAR, format: "cjs", target: "es2020", loader: { ".bin": "binary" }, logLevel: "error", write: false };
	// 1. peta modul dari bundel biasa, sekaligus tahu modul mana yang memang terpakai
	const B = await esbuild.build({ ...dasar, entryPoints: ["src/main.ts"], bundle: true, metafile: true, treeShaking: true, plugins, outfile: "main.js" }), I = B.metafile.inputs, pakai = new Set(Object.keys(Object.values(B.metafile.outputs)[0].inputs));
	const id = new Map(), no = (k) => { let n = id.get(k); if (n === undefined) id.set(k, (n = id.size)); return n; }, M = new Map(), V = new Map(); no("src/main.ts");
	const paketV = (p, dari, nama, c) => {
		const k = namaV(p), o = V.get(k) ?? { N: new Map(), utuh: new Set() }; V.set(k, o); const S = o.N.get(dari) ?? new Set(); o.N.set(dari, S); if (nama === undefined) { o.utuh.add(dari); return; }
		for (const m of c.matchAll(new RegExp(`\\b${lolos(nama)}\\.(\\w+)`, "g"))) S.add(m[1]); const semua = (c.match(new RegExp(`\\b${lolos(nama)}\\b`, "g")) ?? []).length - 1, titik = (c.match(new RegExp(`\\b${lolos(nama)}\\.\\w+`, "g")) ?? []).length; if (semua !== titik) o.utuh.add(dari);
	};
	// 2. ubah tiap modul: impor biasa menjadi z(n), dipanggil di tempat pemakaian
	const antre = ["src/main.ts"], lihat = new Set(antre);
	for (let k; (k = antre.shift()); ) {
		const P = new Map(I[k].imports.filter((x) => !x.external).map((x) => [x.original ?? x.path, x.path])), sasar = new Set(), ke = (p) => { const t = vendor(p) ? "v:" + namaV(p) : p; if (!vendor(p)) sasar.add(p); return no(t); }; let c;
		if (/^src\/.*\.ts$|^pcl:/.test(k)) {
			c = tanpaKepala((await esbuild.transform(k.startsWith("pcl:") ? mesinGame() : fs.readFileSync(path.join(akar, k), "utf8"), { loader: k.endsWith(".ts") ? "ts" : "js", format: "cjs", target: "es2020", sourcefile: k, tsconfigRaw: { compilerOptions: { target: "ES2021" } } })).code, k);
			const malas = [];
			c = c.replace(/^var (\w+) = (__toESM\()?require\("([^"]+)"\)\)?;$/gm, (utuh, nama, esm, dari) => {
				const p = P.get(dari); if (!p) return utuh; if (vendor(p)) paketV(p, dari, nama, c); const n = ke(p);
				if ((c.match(new RegExp(`\\b${lolos(nama)}\\b`, "g")) ?? []).length === 1) return TUNDA.has(p) ? "" : `z(${n})();`; // impor tanpa nama
				if (!nama.startsWith("import_")) return `var ${nama} = ${esm ? "__toESM(" : ""}z(${n})()${esm ? ")" : ""};`; // import * as X
				malas.push(nama); return `var $${nama} = z(${n});`;
			});
			for (const nama of malas) c = c.replace(new RegExp(`\\bnew ${nama}((?:\\.\\w+)+)`, "g"), `new ($$${nama}()$1)`).replace(new RegExp(`(?<!\\$)\\b${nama}\\b`, "g"), `$$${nama}()`);
			c = c.replace(/^[ \t]*void \$import_\w+\(\)(?:\.\w+)*;$/gm, ""); // "void nama;" hanya penanda pemeriksa tipe; bila dibiarkan, modulnya ikut dimuat
			c = c.replace(/\bimport\("([^"]+)"\)/g, (utuh, dari) => { const p = P.get(dari); if (!p) return utuh; if (vendor(p)) paketV(p, dari); return `Promise.resolve().then(z(${ke(p)}))`; });
			const sisa = /.{0,50}\brequire\("(?!(?:obsidian|electron|html2canvas|dompurify|canvg|@codemirror\/[\w-]+|@lezer\/[\w-]+)")[^)]*\).{0,30}/.exec(c); if (sisa) throw new Error(`Perakit: impor yang belum dikenal di ${k}: ${sisa[0]}`);
		} else if (k.startsWith("b64:")) c = `module.exports = { default: ${JSON.stringify(fs.readFileSync(k.slice(4)).toString("base64"))} };`;
		else if (k.startsWith("gzb64:")) c = `module.exports = { default: ${JSON.stringify(zlib.gzipSync(fs.readFileSync(k.slice(6)), { level: 9 }).toString("base64"))} };`;
		else if (k.endsWith(".bin")) c = `module.exports = { default: __biner(${JSON.stringify(fs.readFileSync(path.join(akar, k)).toString("base64"))}) };`;
		else if (k.endsWith(".json")) c = `module.exports = ${fs.readFileSync(path.join(akar, k), "utf8")};`; else throw new Error("Perakit: jenis modul belum dikenal: " + k);
		M.set(k, c); for (const p of sasar) if (!lihat.has(p) && new RegExp(`\\bz\\(${id.get(p)}\\)`).test(c)) { lihat.add(p); antre.push(p); }
		for (const p of SESUDAH[k] ?? []) { no(p); if (!lihat.has(p)) { lihat.add(p); antre.push(p); } }
	}
	for (const [k, L] of Object.entries(SESUDAH)) for (const q of [k, ...L]) if (!id.has(q)) throw new Error(`Perakit: ${q} disebut di kelompok.mjs tetapi tidak ada di plugin`);
	// 3. pustaka pihak ketiga: satu modul per paket, hanya nama yang dipakai
	for (const [k, o] of V) {
		const isi = CJS.test(k) ? `module.exports = require(${JSON.stringify([...o.N.keys()][0])});` : [...o.N].map(([d, S]) => (S.size && !o.utuh.has(d) ? `export { ${[...S].join(", ")} } from ${JSON.stringify(d)};` : `export * from ${JSON.stringify(d)};`)).join("\n");
		M.set("v:" + k, (await esbuild.build({ ...dasar, stdin: { contents: isi, resolveDir: akar, loader: "js" }, bundle: true, minify: true })).outputFiles[0].text);
	}
	// 4. padatkan, susun per kelompok, lalu bungkus dengan pemuat
	const G = new Map(), ukuran = {}; for (const [k, c] of M) { const kecil = /^(?:v|b64|gzb64):|\.bin$/.test(k) ? c : (await esbuild.transform(c, { loader: "js", format: "cjs", target: "es2020", minify: true, charset: "ascii" })).code.trim(), g = KELOMPOK(k); ukuran[k] = kecil.length; (G.get(g) ?? G.set(g, []).get(g)).push(`${no(k)}:function(module,exports){${ascii(kecil)}\n}`); }
	const keping = {}, teks = {}, letak = [], lapor = []; for (const [k, n] of id) if (M.has(k)) letak[n] = KELOMPOK(k);
	for (const [g, L] of G) { const t = `(function(z,require,__defProp,__export,__toCommonJS,__toESM,__reExport,__publicField,__biner){"use strict";return{${L.join(",\n")}}})`; teks[g] = t; keping[g] = zlib.deflateRawSync(Buffer.from(t, "latin1"), { level: 9 }).toString("base64"); lapor.push([g, L.length, t.length, keping[g].length]); }
	const nomorG = [...G.keys()], pemuat = (await esbuild.build({ ...dasar, entryPoints: [path.join(akar, "scripts/rakit/awal.js")], bundle: true, minify: true })).outputFiles[0].text;
	const js = `"use strict";var KEPING=${JSON.stringify(keping)},LETAK=${JSON.stringify(letak.map((g) => nomorG.indexOf(g)))}.map(function(i){return ${JSON.stringify(nomorG)}[i]}),SESUDAH=${JSON.stringify(Object.fromEntries(Object.entries(SESUDAH).map(([k, L]) => [no(k), L.map(no)])))},MASUK=${no("src/main.ts")};\n${pemuat}`;
	const hilang = [...pakai].filter((k) => !vendor(k) && !M.has(k) && !k.includes("<runtime>")); if (hilang.length) throw new Error("Perakit: modul tertinggal: " + hilang.slice(0, 8).join(", "));
	/* urutan muat bundel biasa, dipakai uji sebagai pembanding */ const urutan = [], sudah = new Set(), telusur = (k) => { if (sudah.has(k)) return; sudah.add(k); for (const x of I[k]?.imports ?? []) if (!x.external && x.kind === "import-statement") telusur(x.path); if (M.has(k)) urutan.push(k); }; telusur("src/main.ts");
	return { js, lapor, id, ukuran, teks, letak, urutan };
}
