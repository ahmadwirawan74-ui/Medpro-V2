// Merakit styles.css dari folder css/: token → font → dasar → komponen → kerangka → modul → halaman → permainan.
// Dipakai `npm run build`, `bash build-css.sh`, dan CI. --periksa: gagal bila styles.css belum sesuai sumbernya.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import esbuild from "esbuild";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."); const dir = path.join(root, process.env.MP_CSS ?? "css8");
const ls = (d) => (fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d)).filter((f) => f.endsWith(".css")).sort().map((f) => path.join(d, f)) : []);
const files = [...fs.readdirSync(dir).filter((f) => f.endsWith(".css")).sort(), ...ls("modul"), ...ls("halaman"), ...ls("permainan")];
const raw = files.map((f) => `/* ${f} */\n` + fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
const { code, warnings } = await esbuild.transform(raw, { loader: "css", minify: true, target: "chrome111" });
for (const w of warnings) console.warn("CSS:", w.text, w.location?.lineText?.slice(0, 160) ?? "");
const out = `/* MedPro All In One — gaya plugin. Dirakit dari folder css8/ oleh scripts/build-css.mjs; jangan disunting langsung. */\n${code}`;
const dst = path.join(root, "styles.css");
if (process.argv.includes("--periksa")) { if (fs.readFileSync(dst, "utf8") !== out) { console.error("styles.css belum sesuai folder css/ — jalankan: npm run css"); process.exit(1); } console.log("styles.css sesuai folder css/"); }
else { fs.writeFileSync(dst, out); console.log("styles.css", (out.length / 1024).toFixed(0) + " KB dari", files.length, "berkas"); }
