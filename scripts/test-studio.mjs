/** Uji Resep Studio: perhitungan murni (src/resep/hitung.ts). Nilai harapan dihitung tangan. npm run test:studio */
import esbuild from "esbuild"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";
const root = path.join(path.dirname(new URL(import.meta.url).pathname), ".."), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "medpro-st-")), keluar = path.join(tmp, "b.mjs");
await esbuild.build({ entryPoints: [path.join(root, "src/resep/hitung.ts")], bundle: true, format: "esm", platform: "node", target: "node18", outfile: keluar, logLevel: "error" });
const H = await import(pathToFileURL(keluar).href); let lulus = 0; const salah = [];
const ok = (n, s, i = "") => { if (s) lulus++; else salah.push(`${n}${i ? " — " + i : ""}`); }, dekat = (n, a, b, e = 1e-6) => ok(n, Math.abs(a - b) <= e, `dapat ${a}, harap ${b}`), eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), `dapat ${JSON.stringify(a)}, harap ${JSON.stringify(b)}`);
// masukan
for (const [s, n] of [["2,5", 2.5], ["2.5", 2.5], ["½", .5], ["1½", 1.5], ["1/2", .5], ["1.000", 1000], ["1.250,5", 1250.5], ["0,125", .125], ["500", 500]]) dekat(`baca ${s}`, H.bacaAngka(s), n);
for (const s of ["", " ", "abc", "-5", "0", "1/0", "5mg", "1,2,3", "--", "NaN"]) ok(`tolak "${s}"`, Number.isNaN(H.bacaAngka(s)), String(H.bacaAngka(s)));
// satuan
dekat("mcg→mg", H.ubahMassa(500, "mcg", "mg"), .5); dekat("g→mg", H.ubahMassa(1.5, "g", "mg"), 1500); dekat("mg→mcg", H.ubahMassa(.05, "mg", "mcg"), 50); dekat("g→mcg", H.ubahMassa(.001, "g", "mcg"), 1000);
dekat("120 mg/5 mL", H.kadar(120, 5), 24); dekat("250 mg/5 mL", H.kadar(250, 5), 50); ok("kadar tanpa volume", Number.isNaN(H.kadar(120, 0)));
// jumlah
let b = H.butuhObat({ per: 1, freq: 3, hari: 5, sat: "tablet", utuh: true }); eq("3×1 5 hari", [b.total, b.bulat, b.hari], [15, 15, 3]);
b = H.butuhObat({ per: .5, freq: 3, hari: 3, sat: "tablet", utuh: true }); eq("3×½ 3 hari", [b.total, b.bulat], [4.5, 5]); ok("pembulatan diberi tahu", b.ingat.some((x) => /Dosis pasien tidak berubah/.test(x)));
b = H.butuhObat({ per: 7.5, freq: 3, hari: 5, sat: "mL", isi: 60, kemasan: "botol" }); eq("7,5 mL 3× 5 hari", [b.total, b.kemas], [112.5, 2]); dekat("sisa sirup", b.sisa, 7.5);
b = H.butuhObat({ per: 1, freq: .5, hari: 7, sat: "tablet", utuh: true }); eq("tiap 48 jam 7 hari = 4 kali", b.total, 4);
b = H.butuhObat({ per: 1, freq: 24 / 8, hari: 7, sat: "kapsul", utuh: true }); eq("tiap 8 jam 7 hari", b.total, 21);
b = H.butuhObat({ per: 10, freq: 1, hari: 30, sat: "mL", isi: 100 }); eq("pas kemasan tidak berlebih", [b.kemas, b.sisa], [3, 0]);
for (const x of [{ per: 0, freq: 3, hari: 3 }, { per: 1, freq: 0, hari: 3 }, { per: 1, freq: 3, hari: 0 }, { per: NaN, freq: 3, hari: 3 }, { per: -1, freq: 3, hari: 3 }]) ok(`jumlah menolak ${JSON.stringify(x)}`, "galat" in H.butuhObat({ ...x, sat: "tab" }));
// dosis: per dosis vs per hari
let d = H.hitungDosis({ nilai: 15, dasar: "kg/dosis", freq: 4, bb: 10 }); eq("15 mg/kg/dosis × 10 kg × 4", [d.per, d.hari], [150, 600]);
d = H.hitungDosis({ nilai: 50, dasar: "kg/hari", freq: 3, bb: 12 }); eq("50 mg/kg/hari × 12 kg ÷ 3", [d.per, d.hari], [200, 600]); ok("per dosis ≠ per hari", H.hitungDosis({ nilai: 50, dasar: "kg/dosis", freq: 3, bb: 12 }).per === 600);
d = H.hitungDosis({ nilai: 15, dasar: "kg/dosis", freq: 4, bb: 90, maks: 1000 }); eq("batas per dosis", [d.per, d.hari, d.dibatasi.length], [1000, 4000, 1]);
d = H.hitungDosis({ nilai: 15, dasar: "kg/dosis", freq: 6, bb: 60, maks: 1000, maksHari: 4000 }); dekat("batas per hari", d.per, 4000 / 6, 1e-6); eq("batas per hari total", d.hari, 4000);
d = H.hitungDosis({ nilai: 75, dasar: "m2/dosis", freq: 1, lpt: 1.6 }); dekat("per m²", d.per, 120); d = H.hitungDosis({ nilai: 500, dasar: "dosis", freq: 3 }); eq("dosis tetap", [d.per, d.hari], [500, 1500]);
d = H.hitungDosis({ nilai: 2, dasar: "hari", freq: 4, sat: "g" }); eq("g per hari", [d.per, d.hari], [.5, 2]);
ok("tanpa BB ditolak", "galat" in H.hitungDosis({ nilai: 15, dasar: "kg/dosis", freq: 3 })); ok("BB 0 ditolak", "galat" in H.hitungDosis({ nilai: 15, dasar: "kg/dosis", freq: 3, bb: 0 })); ok("tanpa LPT ditolak", "galat" in H.hitungDosis({ nilai: 15, dasar: "m2/hari", freq: 3 })); ok("tanpa frekuensi ditolak", "galat" in H.hitungDosis({ nilai: 15, dasar: "kg/dosis", freq: 0, bb: 10 }));
// salah koma
ok("10× terlalu besar", /di atas/.test(H.salahKoma(1500, 100, 150) ?? "")); ok("10× terlalu kecil", /di bawah/.test(H.salahKoma(10, 100, 150) ?? "")); eq("dalam rentang", H.salahKoma(120, 100, 150), null); eq("2× di atas bukan salah koma", H.salahKoma(300, 100, 150), null); eq("tanpa rentang", H.salahKoma(120, 0, 0), null);
// racikan
let r = H.racikBagi([{ nama: "A", target: 120, kuat: 500 }, { nama: "B", target: 1, kuat: 4 }], 10); eq("puyer total", r.item.map((x) => x.total), [1200, 10]); eq("puyer sumber", r.item.map((x) => +x.ambil.toFixed(3)), [2.4, 2.5]); ok("2,4 tablet diberi peringatan", r.item[0].ingat.some((x) => /tidak bisa diambil/.test(x))); ok("2,5 tablet: boleh dibelah?", r.item[1].ingat.some((x) => /boleh dibelah/.test(x)));
eq("saran jumlah bungkus", H.saranUnit([{ nama: "A", target: 125, kuat: 500 }, { nama: "B", target: 1, kuat: 4 }], 10), [8, 12, 6, 14]); ok("semua saran benar kelipatan ½", H.saranUnit([{ nama: "A", target: 100, kuat: 500 }], 9).every((n) => (100 * n / 500 * 2) % 1 === 0));
r = H.racikBagi([{ nama: "A", target: 100 }], 10); eq("kekuatan tak diketahui → null", r.item[0].ambil, null); r = H.racikBagi([{ nama: "A", target: NaN, kuat: 500 }], 10); ok("target kosong", r.item[0].ingat.length === 1 && r.item[0].ambil === null); ok("n pecahan ditolak", H.racikBagi([{ nama: "A", target: 1, kuat: 1 }], 2.5).galat.length === 1); ok("n nol ditolak", H.racikBagi([], 0).galat.length === 2);
let c = H.racikCair([{ nama: "A", target: 10, kuat: 100 }], 5, 100); eq("cair 100 mL / 5 mL", [c.dosis, c.item[0].total, c.item[0].ambil], [20, 200, 2]); ok("volume bukan kelipatan", H.racikCair([{ nama: "A", target: 10, kuat: 100 }], 5, 62).galat.length === 1); ok("takaran nol", H.racikCair([], 0, 60).galat.length >= 1);
// volume & spuit
dekat("200 mg pada 24 mg/mL", H.keVolume(200, 24), 8.3333, 1e-3); dekat("5 mL pada 24 mg/mL", H.keMassa(5, 24), 120); ok("kadar 0", Number.isNaN(H.keVolume(200, 0)));
eq("pilih spuit", [.4, 1, 1.2, 4, 5.1, 12, 25].map((x) => H.pilihSpuit(x)?.kap ?? null), [1, 1, 3, 5, 10, 20, null]); dekat("skala 8,33 mL di spuit 10", H.keSkala(8.3333, H.SPUIT[3]).garis, 8.4); dekat("skala 0,37 mL", H.keSkala(.37, H.SPUIT[0]).garis, .37);
for (const s of H.SPUIT) ok(`skala spuit ${s.kap} habis dibagi`, Math.abs(s.kap / s.kecil - Math.round(s.kap / s.kecil)) < 1e-9 && Math.abs(s.besar / s.kecil - Math.round(s.besar / s.kecil)) < 1e-9);
// jadwal & umur
eq("tiap 8 jam mulai 06.00", H.jamInterval("06:00", 8), ["06:00", "14:00", "22:00"]); eq("tiap 12 jam mulai 20.30", H.jamInterval("20:30", 12), ["08:30", "20:30"]); eq("tiap 6 jam", H.jamInterval("00:00", 6), ["00:00", "06:00", "12:00", "18:00"]); eq("tiap 24 jam", H.jamInterval("07:00", 24), ["07:00"]);
const N = new Date(2026, 11, 23); eq("umur dewasa", H.umurDari("1990-05-10", N).teks, "36 tahun"); eq("umur anak", H.umurDari("2021-03-23", N).teks, "5 tahun 9 bulan"); eq("umur bayi", H.umurDari("2026-04-20", N).teks, "8 bulan"); eq("umur neonatus", H.umurDari("2026-12-10", N).teks, "13 hari"); eq("masa depan", H.umurDari("2027-01-01", N), null); eq("31 Februari", H.umurDari("2020-02-31", N), null); eq("bukan tanggal", H.umurDari("kemarin", N), null);
console.log(`\nResep Studio: ${lulus} lulus, ${salah.length} gagal`); if (salah.length) { for (const s of salah) console.log("  ✗ " + s); process.exit(1); }
