// Kumpulkan catatan MedPro per struktur (nama, keterangan, kaitan klinis) dari src/aid dan src/anat3d-names.ts menjadi aid.json, masukan ilmu.py.
// Pemakaian: node tools/anat-lab/dump-aid.mjs <folder data>     Model sumbernya assets/anat3d-hd.bin dan assets/anat3d-female2-hd.bin (env SUMBER = folder lain).
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { muatWidget, root } from "../../scripts/uji/bundel-widget.mjs";
const keluar = process.argv[2]; if (!keluar) { console.log("Pemakaian: node tools/anat-lab/dump-aid.mjs <folder data>"); process.exit(1); }
const M = await muatWidget('export { aid } from "./aid/index"; export { NAME_ID } from "./anat3d-names";'), SUM = process.env.SUMBER ?? path.join(root, "assets");
const baca = (f) => { const b = fs.readFileSync(path.join(SUM, f)), n = b.readUInt32LE(4); return JSON.parse(zlib.inflateSync(b.subarray(8, 8 + n)).toString()); }, m = baca("anat3d-hd.bin"), f = baca("anat3d-female2-hd.bin"), O = {};
for (const h of [m, f]) for (const s of h.systems) for (const o of s.objs) { const b = o[0].replace(/\.[lr]$/, ""); if (O[b]) continue; const a = M.aid(b) ?? {}; O[b] = { s: s.id, g: o[1], en: b, la: h.latin[b] ?? "", id: M.NAME_ID[b] ?? "", a }; }
fs.mkdirSync(keluar, { recursive: true }); fs.writeFileSync(path.join(keluar, "aid.json"), JSON.stringify({ O, groups: m.groups })); const V = Object.values(O);
console.log(`${V.length} nama dasar, ${V.filter((x) => Object.keys(x.a).length).length} punya keterangan, ${V.filter((x) => x.s === "4" && x.a.v).length} otot dengan persarafan, ${V.filter((x) => !x.la && !x.a.la).length} tanpa nama Latin, ${V.filter((x) => !x.id && !x.a.id).length} tanpa nama Indonesia`);
