// Membundel potongan TypeScript Pixel Hospital supaya bisa diuji di Node tanpa Obsidian.
import esbuild from "esbuild"; import path from "node:path"; import fs from "node:fs"; import os from "node:os"; import { pathToFileURL, fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export async function muat(kode) {
	const r = await esbuild.build({ stdin: { contents: kode, resolveDir: root + "/src", loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", loader: { ".bin": "binary" }, logLevel: "error", plugins: [{ name: "tiruan", setup(b) {
		b.onResolve({ filter: /^obsidian$/ }, () => ({ path: root + "/scripts/uji/obsidian-tiruan.mjs" })); b.onResolve({ filter: /\?(gz)?b64$/ }, () => ({ path: "x", namespace: "kosong" })); b.onLoad({ filter: /.*/, namespace: "kosong" }, () => ({ contents: "export default ''" }));
	} }] }); const f = path.join(os.tmpdir(), `rs-${process.pid}-${Date.now()}.mjs`); fs.writeFileSync(f, r.outputFiles[0].text); try { return await import(pathToFileURL(f).href); } finally { fs.unlinkSync(f); }
}
