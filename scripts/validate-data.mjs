// Jalankan validasi data: bundel scripts/validate-data.ts dengan esbuild (devDependency) lalu eksekusi di Node.
import esbuild from "esbuild";
import { execFileSync } from "child_process";
import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import path from "path";
const out = path.join(mkdtempSync(path.join(tmpdir(), "medpro-")), "validate.cjs");
await esbuild.build({ entryPoints: ["scripts/validate-data.ts"], bundle: true, platform: "node", format: "cjs", target: "node20", outfile: out, logLevel: "warning", external: ["obsidian"], loader: { ".bin": "empty", ".gz": "empty" } });
try { execFileSync(process.execPath, [out], { stdio: "inherit" }); } catch { process.exit(1); }
