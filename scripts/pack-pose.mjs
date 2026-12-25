// Susun paket deteksi pose: assets/medpro-pose.bin dari paket npm @mediapipe/pose (Apache-2.0).
// Pakai: npm pack @mediapipe/pose lalu ekstrak, kemudian  node scripts/pack-pose.mjs <folder package>
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
const dir = process.argv[2]; if (!dir) { console.error("folder paket @mediapipe/pose belum disebut"); process.exit(1); }
const pk = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")); if (pk.license !== "Apache-2.0") throw new Error("lisensi bukan Apache-2.0: " + pk.license);
const F = ["pose.js", "pose_web.binarypb", "pose_solution_packed_assets_loader.js", "pose_solution_packed_assets.data", "pose_solution_simd_wasm_bin.js", "pose_solution_simd_wasm_bin.wasm", "pose_landmark_lite.tflite", "pose_landmark_full.tflite"];
const B = F.map((f) => zlib.gzipSync(fs.readFileSync(path.join(dir, f)), { level: 9 })); let o = 0; const h = { nama: "@mediapipe/pose", versi: pk.version, lis: "Apache-2.0", berkas: F.map((f, i) => { const r = { n: f, o, l: B[i].length, u: fs.statSync(path.join(dir, f)).size }; o += B[i].length; return r; }) };
const j = Buffer.from(JSON.stringify(h)), k = Buffer.alloc(12); k.write("MPPS", 0, "latin1"); k[4] = 1; k.writeUInt32LE(j.length, 8); const out = Buffer.concat([k, j, ...B]); fs.writeFileSync("assets/medpro-pose.bin", out); console.log("medpro-pose.bin", (out.length / 1e6).toFixed(2), "MB", h.versi, F.map((f, i) => `${f} ${(B[i].length / 1e6).toFixed(2)}`).join(", "));
