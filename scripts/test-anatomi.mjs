// MedPro 7.3 — uji otomatis aset atlas 3D (format ZA3D). Pakai: node scripts/test-anatomi.mjs
// Memeriksa integritas berkas, geometri (NaN, indeks di luar rentang, nama ganda), aturan perbaikan sisi kiri–kanan
// (cermin dari fixSides di src/anat3d-store.ts) dan proporsi tubuh terhadap rentang antropometri dewasa yang lebar.
// Rentang ini hanya penjaga regresi aset, BUKAN klaim akurasi anatomis.
import fs from "node:fs"; import zlib from "node:zlib"; import path from "node:path";
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "assets");
let ok = 0, bad = 0; const fail = (m) => { bad++; console.log("  GAGAL", m); }; const pass = () => ok++;
const check = (c, m) => (c ? pass() : fail(m));
// struktur yang memang menyeberang garis tengah (bukan tertukar)
const CROSS_OK = /^(Vagus nerve \(X\))$/;
const FILES = [["anat3d.bin", "m"], ["anat3d-hd.bin", "m"], ["anat3d-female2.bin", "f"], ["anat3d-female2-hd.bin", "f"]];

for (const [file, sex] of FILES) {
	const f = path.join(DIR, file); if (!fs.existsSync(f)) { console.log("lewati (tidak ada):", file); continue; }
	console.log(file);
	const B = fs.readFileSync(f);
	check(B.subarray(0, 4).toString() === "ZA3D", "magic ZA3D");
	const n = B.readUInt32LE(4); const h = JSON.parse(zlib.inflateSync(B.subarray(8, 8 + n)).toString()); const G0 = 8 + n;
	const need = sex === "f" ? ["1", "3", "4", "5", "6", "7", "8", "9", "10", "11"] : ["1", "3", "4", "5", "6", "7", "8", "9"];
	check(need.every((id) => h.systems.some((s) => s.id === id)), "semua lapisan ada: " + need.join(","));
	const all = []; let nan = 0, oor = 0, palBad = 0;
	for (const s of h.systems) {
		const [off, len, rawLen] = s.off; const raw = zlib.inflateSync(B.subarray(G0 + off, G0 + off + len));
		check(raw.length === rawLen, `sistem ${s.id}: panjang data ${raw.length} = ${rawLen}`);
		const nv = s.nv, nt = s.nt; const pos = new Float32Array(nv * 3); let p = 0;
		for (let c = 0; c < 3; c++) { const lo = raw.subarray(p, p + nv), hi = raw.subarray(p + nv, p + 2 * nv); p += 2 * nv; for (const o of s.objs) { let q = 0; for (let k = o[2]; k < o[2] + o[3]; k++) { const z = lo[k] | (hi[k] << 8); q = (q + ((z >>> 1) ^ -(z & 1))) & 0xffff; pos[k * 3 + c] = h.bmin[c] + q * h.scale[c]; } } }
		const pal = raw.subarray(p, p + nv); for (const x of pal) if (x >= h.palette.length) palBad++;
		p += nv; const ni = nt * 3; const lo = raw.subarray(p, p + ni), hi = raw.subarray(p + ni, p + 2 * ni);
		const b2 = s.i32 ? raw.subarray(p + 2 * ni, p + 3 * ni) : null, b3 = s.i32 ? raw.subarray(p + 3 * ni, p + 4 * ni) : null;
		const names = new Set(); let dup = 0;
		for (const o of s.objs) {
			if (names.has(o[0])) dup++; names.add(o[0]);
			let hw = 0; for (let k = o[4] * 3; k < (o[4] + o[5]) * 3; k++) { const code = b2 ? (lo[k] | (hi[k] << 8) | (b2[k] << 16) | (b3[k] << 24)) >>> 0 : lo[k] | (hi[k] << 8); const v = hw - code; if (code === 0) hw++; if (v < 0 || v >= o[3]) oor++; }
			const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
			for (let v = o[2]; v < o[2] + o[3]; v++) for (let c = 0; c < 3; c++) { const x = pos[v * 3 + c]; if (!Number.isFinite(x)) nan++; if (x < mn[c]) mn[c] = x; if (x > mx[c]) mx[c] = x; }
			const m = /^(.*)\.(l|r)$/.exec(o[0]);
			all.push({ sys: s.id, n: o[0], base: m ? m[1] : o[0], side: m ? m[2] : "", cx: h.bmin[0] + o[6] * h.scale[0], mn, mx }); // = AObj.c[0] di anat3d-store
		}
		check(dup === 0, `sistem ${s.id}: tidak ada nama ganda (${dup})`);
	}
	check(nan === 0, `tidak ada koordinat NaN (${nan})`);
	check(oor === 0, `tidak ada indeks di luar objek (${oor})`);
	check(palBad === 0, `indeks palet valid (${palBad})`);
	// cermin fixSides: tukar pasangan yang keduanya di sisi salah, lalu sisa ketidakcocokan harus hanya struktur penyeberang
	const by = new Map(); for (const o of all) if (o.side) { const k = o.sys + "|" + o.base; const e = by.get(k) ?? {}; e[o.side] = o; by.set(k, e); }
	let swapped = 0; for (const { l, r } of by.values()) if (l && r && l.cx < -0.01 && r.cx > 0.01) { l.side = "r"; r.side = "l"; swapped++; }
	const wrong = all.filter((o) => (o.side === "l" && o.cx < -0.01) || (o.side === "r" && o.cx > 0.01)).filter((o) => !CROSS_OK.test(o.base));
	check(wrong.length === 0, `sisi kiri–kanan konsisten setelah perbaikan (${swapped} pasangan ditukar; sisa: ${wrong.map((o) => o.n).slice(0, 5).join(", ")})`);
	// proporsi (penjaga regresi, rentang dewasa yang lebar)
	const ext = (L, c, k) => (k === "min" ? Math.min(...L.map((o) => o.mn[c])) : Math.max(...L.map((o) => o.mx[c])));
	const skin = all.filter((o) => o.sys === "9" && !/hair|eyelash/i.test(o.n)); const bones = all.filter((o) => o.sys === "1");
	const H = ext(skin, 1, "max") - ext(skin, 1, "min");
	const one = (re) => bones.find((o) => re.test(o.n)); const L3 = (o) => o ? Math.hypot(o.mx[0] - o.mn[0], o.mx[1] - o.mn[1], o.mx[2] - o.mn[2]) : NaN;
	const fem = L3(one(/^Femur\.r$/)), hum = L3(one(/^Humerus\.r$/)), chin = ext(bones.filter((o) => /^Mandible/.test(o.n)), 1, "min");
	const heads = H / (ext(skin, 1, "max") - chin);
	const pel = bones.filter((o) => /^(Hip bone|Coxal bone)/.test(o.n)); const pw = pel.length ? ext(pel, 0, "max") - ext(pel, 0, "min") : NaN;
	console.log(`  tinggi ${H.toFixed(3)} m · ${heads.toFixed(1)} kepala · femur/tinggi ${(fem / H).toFixed(3)} · humerus/tinggi ${(hum / H).toFixed(3)} · panggul ${pw.toFixed(3)} m`);
	check(H > 1.5 && H < 1.95, "tinggi tubuh 1,50–1,95 m");
	check(heads > 7 && heads < 8.6, "tinggi tubuh 7–8,6 kali tinggi kepala");
	check(fem / H > 0.24 && fem / H < 0.30, "rasio femur/tinggi 0,24–0,30");
	check(hum / H > 0.17 && hum / H < 0.22, "rasio humerus/tinggi 0,17–0,22");
	// semua objek non-kehamilan berada di dalam amplop kulit (toleransi 2 cm); lapisan kehamilan (11) dicatat sebagai model konseptual
	const smn = [0, 1, 2].map((c) => ext(skin, c, "min")), smx = [0, 1, 2].map((c) => ext(skin, c, "max"));
	const outside = all.filter((o) => o.sys !== "9" && o.sys !== "11" && [0, 1, 2].some((c) => o.mn[c] < smn[c] - 0.02 || o.mx[c] > smx[c] + 0.02));
	check(outside.length === 0, `struktur berada di dalam amplop kulit (${outside.map((o) => o.sys + ":" + o.n).slice(0, 5).join(", ")})`);
	if (sex === "f") { const preg = all.filter((o) => o.sys === "11"); const z = ext(preg, 2, "max") - smx[2]; console.log(`  catatan: lapisan kehamilan menonjol ${(z * 100).toFixed(1)} cm di depan kulit — ditampilkan dengan catatan model konseptual`); }
	if (sex === "f") { const pm = all.filter((o) => o.sys === "1"); check(pw / H > 0.16, "panggul perempuan relatif lebar (> 0,16 × tinggi)"); void pm; }
}
console.log(`\n${ok} lulus, ${bad} gagal`); process.exit(bad ? 1 : 0);
