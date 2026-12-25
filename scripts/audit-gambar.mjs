#!/usr/bin/env node
/**
 * Audit gambar dan data latihan Studio Rehab. Dijalankan otomatis oleh `npm run build` dan CI.
 * Memeriksa berkas (bukan hanya daftar): gambar hilang/rusak/kembar, animasi yang tidak ada atau bergerak tidak wajar,
 * petunjuk yang belum berbahasa Indonesia, otot, alat, dan kategori yang tidak cocok antar sumber.
 * Ikon umum tidak pernah dihitung sebagai gambar latihan. Keluar dengan kode 1 bila ada gambar hilang atau rusak.
 *
 *   node scripts/audit-gambar.mjs            tulis docs/rehab-studio/AUDIT-GAMBAR.md dan daftar-gambar.csv
 *   node scripts/audit-gambar.mjs --cek      hanya memeriksa, tidak menulis berkas
 */
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { muatRehab, root } from "./uji/bundel-rehab.mjs";
const M = await muatRehab(`export * from "./rehab/studio/katalog"; export { petunjuk } from "./rehab/studio/petunjuk"; export { sumberAset } from "./rehab/studio/aset"; export { paketGerak, CAT_KLIP, OTOT_BETUL } from "./rehab/gerak/paket"; export { rangka } from "./rehab/gerak/hitung"; export { keKel, KEL } from "./rehab/studio/otot"; export { PROGS, RXS } from "./rehab/data"; export { SEMUA } from "./rehab/studio/program2";`);
const lib = M.lib, K = M.katalog(), P = M.paketGerak(), id = (n) => n.toLocaleString("id-ID"), pr = (n, t) => ((n / t) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + "%";

// ------------------------------------------------------------------ berkas gambar WebP
function webp(b) { if (b.length < 30) return "terlalu pendek"; const s = Buffer.from(b.buffer, b.byteOffset, b.length); if (s.toString("latin1", 0, 4) !== "RIFF" || s.toString("latin1", 8, 12) !== "WEBP") return "bukan WebP"; if (s.readUInt32LE(4) + 8 > b.length) return "terpotong"; const j = s.toString("latin1", 12, 16); let w, h; if (j === "VP8 ") { if (s[23] !== 0x9d || s[24] !== 0x01 || s[25] !== 0x2a) return "tanda bingkai rusak"; w = s.readUInt16LE(26) & 0x3fff; h = s.readUInt16LE(28) & 0x3fff; } else if (j === "VP8L") { if (s[20] !== 0x2f) return "tanda bingkai rusak"; const v = s.readUInt32LE(21); w = (v & 0x3fff) + 1; h = ((v >> 14) & 0x3fff) + 1; } else if (j === "VP8X") { w = 1 + s.readUIntLE(24, 3); h = 1 + s.readUIntLE(27, 3); } else return "jenis tidak dikenal"; return w < 64 || h < 64 ? `terlalu kecil ${w}×${h}` : [w, h]; }
const rusak = [], hash = new Map(), ukuran = new Map(); let nGambar = 0;
for (const e of lib.ex) for (const k of ["s", "p", "m"]) { const r = e.im?.[k]; if (!r) continue; nGambar++; const b = lib.blob.subarray(r[0], r[0] + r[1]), q = b.length === r[1] ? webp(b) : "di luar paket"; if (typeof q === "string") { rusak.push(`${e.id} (${{ s: "pose awal", p: "pose puncak", m: "gambar tunggal" }[k]}): ${q}`); continue; } const u = q.join("×"); ukuran.set(u, (ukuran.get(u) ?? 0) + 1); const h = createHash("sha1").update(b).digest("hex"); (hash.get(h) ?? hash.set(h, new Set()).get(h)).add(e.id); }
const kembar = [...hash.values()].filter((s) => s.size > 1).map((s) => [...s].sort()); const kembarU = [...new Map(kembar.map((x) => [x.join("|"), x])).values()].sort((a, b) => a[0].localeCompare(b[0]));

// ------------------------------------------------------------------ animasi: ada, utuh, dan geraknya wajar
const hilang = [], lantai = [], aneh = [], dipakai = new Set();
for (const l of K) { if (l.gbr !== "3d") continue; const k = M.klipLat(l); if (!k) { hilang.push(l.x); continue; } if (dipakai.has(k.id)) continue; dipakai.add(k.id); if (!(k.d > 0) || !k.sendi.length || k.sendi.some(([j]) => j < 0 || j >= P.sendi.length)) { aneh.push(`${k.id}: data gerak tidak lengkap`); continue; } let lo = 9, na = ""; for (let i = 0; i < 16; i++) { const r = M.rangka(P, k, (k.d * i) / 16); for (let j = 0; j < r.p.length; j++) { const p = r.p[j]; if (!p.every(Number.isFinite) || Math.hypot(...p) > 6) { aneh.push(`${k.id}: posisi sendi ${P.sendi[j].nama} tidak wajar`); i = 99; break; } if (p[1] < lo) { lo = p[1]; na = P.sendi[j].nama; } } } if (lo < -0.08) lantai.push(`${k.id}: ${na} ${Math.round(-lo * 100)} cm di bawah lantai`); }

// ------------------------------------------------------------------ data: petunjuk, otot, alat, kategori, nama
const belum = K.filter((l) => M.petunjuk(l).jn === "pola"), ototBeda = [], alatBeda = [], kategori = K.filter((l) => !l.katT || l.katT === l.kat).map((l) => l.x), tanpaOtot = K.filter((l) => !l.o.length && !l.b.length).map((l) => l.x);
const BEBAN = { dumbbell: /dumbbell/, barbell: /barbell|straight-bar|smith|squat-rack|ez-bar|trap-bar|secure-low-bar|pull-up-bar/, ez_bar: /ez-bar/, kettlebell: /kettlebell/, medicine_ball: /medicine-ball/ };
for (const l of K) { if (!l.lib || l.rx || l.gbr !== "3d") continue; const k = M.klipLat(l), a = k.alat.map((x) => x.k).join(" "), pm = M.keKel(l.lib.pm); if (pm.length && l.o.length && !pm.some((g) => l.o.includes(g) || l.b.includes(g))) ototBeda.push(`${l.lib.id}: pustaka ${pm.map((g) => M.KEL[g].n).join(", ")}; animasi ${l.o.map((g) => M.KEL[g].n).join(", ")}`); for (const [e, r] of Object.entries(BEBAN)) { const minta = l.lib.eq.includes(e), punya = r.test(a); if (minta && !punya) alatBeda.push(`${l.lib.id}: pustaka menyebut ${e.replace("_", " ")}, animasinya memakai ${[...new Set(k.alat.map((x) => x.k))].join(", ") || "tanpa alat"}`); } if ((l.lib.eq.includes("none") || l.lib.eq.includes("bodyweight")) && l.lib.eq.length === 1 && /dumbbell|barbell|kettlebell|weight-plate/.test(a)) alatBeda.push(`${l.lib.id}: pustaka tanpa alat, animasinya memakai beban`); }
const nama = new Map(); for (const e of lib.ex) { const n = e.n.toLowerCase().replace(/[^a-z0-9]/g, ""); (nama.get(n) ?? nama.set(n, []).get(n)).push(e.id); } const namaGanda = [...nama.values()].filter((x) => x.length > 1).map((x) => x.sort());
const ada = new Set(K.map((l) => l.x)), prog = []; for (const p of M.SEMUA()) for (const f of p.ph) for (const [x] of f.ex) if (!ada.has(x)) prog.push(`${p.id}: ${x}`); else if (K.find((l) => l.x === x).gbr === "tanpa") prog.push(`${p.id}: ${x} tanpa gambar`);

// ------------------------------------------------------------------ hasil
const J = { "3d": 0, dua: 0, satu: 0, diagram: 0, tanpa: 0 }, S = {}; for (const l of K) { J[l.gbr]++; const s = M.sumberAset(l).sumber; S[s] = (S[s] ?? 0) + 1; } const medpro = K.filter((l) => l.gbr === "3d" && M.klipLat(l)?.medpro).length, T = K.length;
const jn = { medpro: 0, terjemah: 0, pola: 0 }; for (const l of K) jn[M.petunjuk(l).jn]++;
const gagal = rusak.length + hilang.length + aneh.length + J.tanpa + prog.length, daftar = (L, n = 400) => (L.length ? L.slice(0, n).map((x) => `- ${Array.isArray(x) ? x.join(", ") : x}`).join("\n") + (L.length > n ? `\n- dan ${id(L.length - n)} lagi` : "") : "Tidak ada."), bagian = (t, k, L) => `## ${t}\n\n${k}\n\n${daftar(L)}\n`;
const md = `# Audit gambar latihan

Dibuat otomatis oleh \`scripts/audit-gambar.mjs\` setiap kali plugin dibangun. Angka dihitung dari isi paket, bukan ditulis tangan. Ikon umum tidak dihitung sebagai gambar latihan.

## Cakupan

| Jenis gambar | Latihan | Bagian |
|---|---:|---:|
| Animasi 3D | ${id(J["3d"])} | ${pr(J["3d"], T)} |
| Dua pose (awal dan puncak) | ${id(J.dua)} | ${pr(J.dua, T)} |
| Satu pose | ${id(J.satu)} | ${pr(J.satu, T)} |
| Diagram anatomi | ${id(J.diagram)} | ${pr(J.diagram, T)} |
| Belum ada gambar | ${id(J.tanpa)} | ${pr(J.tanpa, T)} |
| **Jumlah latihan** | **${id(T)}** | 100% |

Dari ${id(J["3d"])} latihan beranimasi, ${id(J["3d"] - medpro)} memakai animasi GitHub apa adanya dan ${id(medpro)} memakai tubuh GitHub yang sama dengan urutan gerak susunan MedPro. ${id(dipakai.size)} animasi berbeda dipakai. Pewarnaan otot pada ${id(M.OTOT_BETUL.reduce((a, [x]) => a + x.split(" ").length, 0))} animasi sumber dibetulkan oleh MedPro karena menunjuk otot yang keliru (daftar di \`src/rehab/gerak/paket.ts\`).

| Sumber gambar | Latihan |
|---|---:|
${Object.entries(S).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${id(v)} |`).join("\n")}

| Petunjuk langkah | Latihan |
|---|---:|
| Ditulis MedPro dalam bahasa Indonesia | ${id(jn.medpro)} |
| Terjemahan petunjuk animasi | ${id(jn.terjemah)} |
| Hanya panduan umum pola gerak | ${id(jn.pola)} |

## Pemeriksaan berkas

| Pemeriksaan | Hasil |
|---|---:|
| Gambar pose diperiksa | ${id(nGambar)} |
| Gambar rusak | ${id(rusak.length)} |
| Animasi hilang | ${id(hilang.length)} |
| Animasi dengan data atau posisi sendi tidak wajar | ${id(aneh.length)} |
| Animasi dengan sendi lebih dari 8 cm di bawah lantai | ${id(lantai.length)} |
| Kelompok gambar kembar | ${id(kembarU.length)} |
| Latihan program yang tidak ditemukan atau tanpa gambar | ${id(prog.length)} |

Ukuran gambar: ${[...ukuran].sort((a, b) => b[1] - a[1]).map(([u, n]) => `${u} (${id(n)})`).join(", ")}.

${bagian("Gambar rusak", "Berkas yang tidak terbaca sebagai WebP utuh.", rusak)}
${bagian("Animasi bermasalah", "Klip yang hilang, datanya tidak lengkap, atau posisinya tidak wajar.", [...hilang.map((x) => `${x}: animasi tidak ditemukan`), ...aneh, ...prog])}
${bagian("Sendi di bawah lantai", "Latihan yang memang turun lebih rendah dari lantai acuan, misalnya di antara dua alas. Perlu dilihat satu per satu.", lantai)}
${bagian("Gambar kembar", "Berkas yang isinya sama persis dan dipakai lebih dari satu latihan di sumbernya (RepDB). Gambarnya benar untuk gerakan dasarnya, tetapi tidak memperlihatkan bedanya.", kembarU)}
${bagian("Petunjuk belum khusus", "Latihan yang baru memakai panduan umum pola gerak.", belum.map((l) => l.x))}
${bagian("Otot utama berbeda antar sumber", "Tidak satu pun otot utama di pustaka muncul di animasi. MedPro menampilkan otot dari animasi supaya warna dan tulisannya sama.", ototBeda)}
${bagian("Alat berbeda antar sumber", "Alat di data pustaka tidak tampak di animasinya.", alatBeda)}
${bagian("Latihan tanpa catatan otot", "Sumber tidak mencatat ototnya.", tanpaOtot)}
${bagian("Nama ganda di pustaka", "Nama yang sama pada dua sumber (RepDB dan MoveKit).", namaGanda)}
${bagian("Kategori tidak dikenal", "Kategori yang belum punya nama Indonesia.", kategori)}`;
console.log(`Audit gambar: ${id(T)} latihan; animasi ${id(J["3d"])}, dua pose ${id(J.dua)}, satu pose ${id(J.satu)}, diagram ${id(J.diagram)}, tanpa ${id(J.tanpa)}; ${id(nGambar)} gambar diperiksa, rusak ${rusak.length}, hilang ${hilang.length}, tidak wajar ${aneh.length}, bawah lantai ${lantai.length}, kembar ${kembarU.length}; petunjuk umum ${jn.pola}; otot beda ${ototBeda.length}; alat beda ${alatBeda.length}; program ${prog.length}`);
if (!process.argv.includes("--cek")) { const D = path.join(root, "docs/rehab-studio"); fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(path.join(D, "AUDIT-GAMBAR.md"), md.replace(/\n{3,}/g, "\n\n").trimEnd() + "\n"); const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`; fs.writeFileSync(path.join(D, "daftar-gambar.csv"), ["ID latihan,Nama,Nama asli,Jenis gambar,ID gambar,Sumber,Lisensi,Peninjauan,Petunjuk", ...K.map((l) => { const s = M.sumberAset(l), k = l.gbr === "3d" ? M.klipLat(l) : null; return [l.x, l.n, l.en, { "3d": k?.medpro ? "animasi, gerak MedPro" : "animasi GitHub", dua: "dua pose", satu: "satu pose", diagram: "diagram anatomi", tanpa: "belum ada" }[l.gbr], s.id, s.sumber, s.lisensi, s.tinjau, { medpro: "Indonesia, ditulis MedPro", terjemah: "Indonesia, terjemahan", pola: "umum" }[M.petunjuk(l).jn]].map(q).join(","); })].join("\n") + "\n"); }
if (gagal) { console.error("Audit gambar menemukan masalah:", [...rusak, ...hilang, ...aneh, ...prog, ...K.filter((l) => l.gbr === "tanpa").map((l) => l.x + ": belum ada gambar")].slice(0, 20).join("; ")); process.exit(1); }
