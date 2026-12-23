// Merakit styles.css. Urutan: css/ (71 berkas asli MedPro 5.13.0, tidak diubah — sumber identitas tampilan) → css/enhanced/ (gaya
// fitur setelah 5.13 dan penyempurnaannya, semuanya memakai token --ds-* 5.13).
// Dipakai `bash build-css.sh` dan CI. --periksa: gagal bila styles.css belum sesuai sumbernya.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import esbuild from "esbuild";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), dir = path.join(root, "css");
const ls = (d) => (fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d)).filter((f) => f.endsWith(".css")).sort().map((f) => path.join(d, f)) : []);
const files = ["base.css", "shell.css", ...ls("").filter((f) => /^\d/.test(f)), ...ls("enhanced")];
const raw = files.map((f) => `/* ${f} */\n` + fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
const { code, warnings } = await esbuild.transform(raw, { loader: "css", minify: true, target: "chrome111" });
for (const w of warnings) console.warn("CSS:", w.text, w.location?.lineText?.slice(0, 160) ?? "");
const out = `/* MedPro All In One — gaya plugin (desain 5.13). Dirakit dari folder css/ oleh scripts/build-css.mjs; jangan disunting langsung. */\n${code}`;
const dst = path.join(root, "styles.css");
if (process.argv.includes("--periksa")) { if (fs.readFileSync(dst, "utf8") !== out) { console.error("styles.css belum sesuai folder css/ — jalankan: bash build-css.sh"); process.exit(1); } console.log("styles.css sesuai folder css/"); }
else { fs.writeFileSync(dst, out); console.log("styles.css", (out.length / 1024).toFixed(0) + " KB dari", files.length, "berkas"); }
