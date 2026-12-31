/** Memberi skrip uji isi aset yang di plugin dibaca dari anatomi.bin dan medpro-dasar.bin. Cukup diimpor sebelum bundel ujinya dimuat. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const A = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets"); let D = null;
export function asetUji(k) {
	if (k === "anat3d") return new Uint8Array(fs.readFileSync(path.join(A, "anatomi.bin"))); if (!D) { const b = new Uint8Array(fs.readFileSync(path.join(A, "medpro-dasar.bin"))), n = new DataView(b.buffer, b.byteOffset).getUint32(4, true); D = { b, awal: 8 + n, isi: JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))) }; }
	const q = D.isi[k]; return q ? D.b.subarray(D.awal + q[0], D.awal + q[0] + q[1]) : undefined;
}
globalThis.__MEDPRO_ASET = asetUji;
