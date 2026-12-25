import esbuild from "esbuild";
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";
/** 3.0: model HD dibundel sebagai teks base64 dan baru didekode saat dipakai (tidak memakan RAM biner sejak awal). */
export const b64Plugin = { name: "b64", setup(b) {
  b.onResolve({ filter: /\.(bin|gz)\?b64$/ }, (a) => ({ path: new URL(a.path.replace(/\?b64$/, ""), "file://" + a.resolveDir + "/").pathname, namespace: "b64" }));
  b.onLoad({ filter: /.*/, namespace: "b64" }, (a) => ({ contents: "export default " + JSON.stringify(fs.readFileSync(a.path).toString("base64")) + ";", loader: "js" }));
} };
/** 5.5: berkas teks besar (MapLibre GL JS, batas wilayah Indonesia) dibundel sebagai gzip+base64 dan baru
 *  didekompresi saat peta pertama kali dibuka — tidak menambah waktu muat plugin. Berkas aslinya tetap utuh di repo. */
export const gzb64Plugin = { name: "gzb64", setup(b) {
  b.onResolve({ filter: /\?gzb64$/ }, (a) => ({ path: new URL(a.path.replace(/\?gzb64$/, ""), "file://" + a.resolveDir + "/").pathname, namespace: "gzb64" }));
  b.onLoad({ filter: /.*/, namespace: "gzb64" }, (a) => ({ contents: "export default " + JSON.stringify(zlib.gzipSync(fs.readFileSync(a.path), { level: 9 }).toString("base64")) + ";", loader: "js", watchFiles: [a.path] }));
} };
/** 5.0: mesin game Pixel Clinic (src/game/engine/*.js, urut nama berkas) digabung menjadi satu modul virtual "pcl-engine". */
const AKAR = path.dirname(fileURLToPath(import.meta.url)), DIR_GAME = path.join(AKAR, "src", "game", "engine"), berkasGame = () => fs.readdirSync(DIR_GAME).filter((f) => f.endsWith(".js")).sort().map((f) => path.join(DIR_GAME, f));
export const mesinGame = () => berkasGame().map((f) => fs.readFileSync(f, "utf8")).join("\n");
export const pclEnginePlugin = { name: "pcl-engine", setup(b) {
  b.onResolve({ filter: /^pcl-engine$/ }, () => ({ path: "pcl-engine", namespace: "pcl" }));
  b.onLoad({ filter: /.*/, namespace: "pcl" }, () => ({ contents: mesinGame(), loader: "js", resolveDir: DIR_GAME, watchFiles: berkasGame() }));
} };
const prod = process.argv[2] === "production", satu = process.argv.includes("--satu");
/** Produksi: main.js dirakit per kelompok (scripts/rakit), supaya kecil dan ringan. `--satu` membuat bundel biasa untuk pembanding. */
if (process.argv[1]?.endsWith("esbuild.config.mjs") && prod && !satu) {
  const { rakit } = await import("./scripts/rakit/rakit.mjs"), t0 = Date.now(), r = await rakit({ esbuild, akar: AKAR, plugins: [b64Plugin, gzb64Plugin, pclEnginePlugin], mesinGame }); fs.writeFileSync(path.join(AKAR, "main.js"), r.js);
  const mb = (n) => (n / 1e6).toFixed(2).replace(".", ","); for (const [g, n, a, b] of r.lapor.sort((x, y) => y[3] - x[3])) console.log(`  ${g.padEnd(11)} ${String(n).padStart(3)} modul  ${mb(a).padStart(6)} MB -> ${mb(b).padStart(5)} MB`); console.log(`  main.js ${mb(r.js.length)} MB (${((Date.now() - t0) / 1000).toFixed(1)} dtk)`);
  const peta = process.argv.find((x) => x.startsWith("--peta=")); if (peta) fs.writeFileSync(peta.slice(7), JSON.stringify({ nama: [...r.id], ukuran: r.ukuran }));
} else if (process.argv[1]?.endsWith("esbuild.config.mjs")) {
const ctx = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian", "electron", "@codemirror/*", "@lezer/*", "html2canvas", "dompurify", "canvg"],
  format: "cjs",
  target: "es2020",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  minify: prod,
  loader: { ".bin": "binary" },
  plugins: [b64Plugin, gzb64Plugin, pclEnginePlugin],
  outfile: "main.js",
});
if (prod) { await ctx.rebuild(); process.exit(0); } else { await ctx.watch(); }
}
