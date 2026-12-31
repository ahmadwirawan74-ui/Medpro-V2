// Langkah terakhir pembangunan paket: baca ulang paket dengan pembaca milik plugin sendiri, periksa bentuknya, lalu tulis batas tubuh yang sebenarnya ke header.
// Pemakaian: node tools/anat-lab/batas.mjs <paket.bin> [paket lain ...]
import fs from "node:fs"; import path from "node:path"; import { strFromU8, strToU8, unzlibSync, zlibSync } from "fflate"; import { muatWidget } from "../../scripts/uji/bundel-widget.mjs";
const S = await muatWidget('export * from "./anat3d-store";');
for (const f of process.argv.slice(2)) {
	const b = new Uint8Array(fs.readFileSync(f)); S.setSource(b); const O = S.objects(), a = [9, 9, 9], z = [-9, -9, -9]; let nv = 0, nt = 0;
	for (const s of S.systems()) { const g = S.sysGeo(s.id); if (g.pos.length !== s.nv * 3) throw new Error(`${f}: jumlah titik sistem ${s.id} tidak cocok`); nv += s.nv; nt += s.nt; for (const o of O) if (o.sys === s.id && !o.defHidden) for (let v = o.v0 * 3; v < (o.v0 + o.vn) * 3; v += 3) for (let i = 0; i < 3; i++) { const x = g.pos[v + i]; if (!Number.isFinite(x)) throw new Error(`${f}: koordinat rusak pada ${o.n}`); if (x < a[i]) a[i] = x; if (x > z[i]) z[i] = x; } }
	if (z[1] - a[1] < 1.4 || z[1] - a[1] > 2.1) throw new Error(`${f}: tinggi tubuh ${(z[1] - a[1]).toFixed(2)} m di luar akal`);
	const n = new DataView(b.buffer, b.byteOffset).getUint32(4, true), h = JSON.parse(strFromU8(unzlibSync(b.subarray(8, 8 + n)))); h.bb = [...a, ...z].map((x) => Math.round(x * 1e4) / 1e4); const hz = zlibSync(strToU8(JSON.stringify(h)), { level: 9 }), k = new Uint8Array(8 + hz.length + b.length - 8 - n); k.set(b.subarray(0, 4)); new DataView(k.buffer).setUint32(4, hz.length, true); k.set(hz, 8); k.set(b.subarray(8 + n), 8 + hz.length); fs.writeFileSync(f, k);
	console.log(path.basename(f), h.bb.join(" "), `${O.length} struktur, ${nv} titik, ${nt} segitiga, ${(k.length / 1e6).toFixed(2)} MB`);
}
