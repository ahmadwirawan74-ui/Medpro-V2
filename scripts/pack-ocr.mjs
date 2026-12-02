// Gabungkan aset OCR (inti WASM, worker, model eng) menjadi satu paket rilis: assets/medpro-ocr.bin
// Format: "MPOC" + 3 × (u32 panjang + data gzip) — core, worker, eng.
import fs from "fs";
const parts = ["assets/ocr/core.gz", "assets/ocr/worker.gz", "assets/ocr/eng.gz"].map((f) => fs.readFileSync(f));
const out = [Buffer.from("MPOC")];
for (const p of parts) { const h = Buffer.alloc(4); h.writeUInt32LE(p.length); out.push(h, p); }
fs.writeFileSync("assets/medpro-ocr.bin", Buffer.concat(out));
console.log("medpro-ocr.bin", Buffer.concat(out).length);
