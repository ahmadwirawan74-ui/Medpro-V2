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
export const pclEnginePlugin = { name: "pcl-engine", setup(b) {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "src", "game", "engine");
  b.onResolve({ filter: /^pcl-engine$/ }, () => ({ path: "pcl-engine", namespace: "pcl" }));
  b.onLoad({ filter: /.*/, namespace: "pcl" }, () => {
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".js")).sort();
    return { contents: files.map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n"), loader: "js", resolveDir: dir, watchFiles: files.map((f) => path.join(dir, f)) };
  });
} };
const prod = process.argv[2] === "production";
if (process.argv[1]?.endsWith("esbuild.config.mjs")) {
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
