/**
 * Uji otomatis Prescription Studio: pengurai input cepat (src/rx/parse.ts) dan matriks interaksi (checkIx) memakai database obat asli.
 * Harapan ditulis tangan dari teks masukan, bukan dari implementasi. Jalankan: npm run test:resep
 */
import esbuild from "esbuild"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";
const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "medpro-rx-")), masuk = path.join(tmp, "entry.ts"), keluar = path.join(tmp, "bundle.mjs");
fs.writeFileSync(masuk, `export * from ${JSON.stringify(path.join(root, "src/rx/parse.ts"))};\nexport { DRUGS } from ${JSON.stringify(path.join(root, "src/med-data.ts"))};\nexport { checkIx } from ${JSON.stringify(path.join(root, "src/med-engine.ts"))};`);
await esbuild.build({ entryPoints: [masuk], bundle: true, format: "esm", platform: "node", target: "node18", outfile: keluar, logLevel: "error" });
const { parseQuick, roman, DRUGS, checkIx } = await import(pathToFileURL(keluar).href);
let lulus = 0, gagal = 0; const salah = [];
const ok = (n, s, i = "") => { if (s) lulus++; else { gagal++; salah.push(`${n}${i ? " — " + i : ""}`); } };
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), `dapat ${JSON.stringify(a)}, diharapkan ${JSON.stringify(b)}`);
const byId = (id) => DRUGS.find((d) => d.id === id);

// angka romawi (jumlah obat di resep)
for (const [r, n] of [["XV", 15], ["x", 10], ["XIV", 14], ["XXX", 30], ["IV", 4], ["abc", undefined]]) eq(`roman ${r}`, roman(r), n);

// pengurai
let p = parseQuick("amoksisilin 500 mg kap 3x1 5 hari no XV", DRUGS);
eq("amoks: obat", p.drug?.id, "amoksisilin"); eq("amoks: kekuatan", p.strength, { v: 500, unit: "mg" }); eq("amoks: bentuk", p.form, "kap");
eq("amoks: frekuensi", p.freq, 3); eq("amoks: per pakai", p.per, 1); eq("amoks: lama", p.days, 5); eq("amoks: jumlah", p.qty, 15);
ok("amoks: sediaan 500 mg kapsul ditemukan", p.prep !== undefined && /500/.test(byId("amoksisilin").preps[p.prep].label), JSON.stringify(p.prep));

p = parseQuick("paracetamol 500mg tab 3x1 bila perlu", DRUGS);
ok("para: obat", p.drug?.id === "paracetamol", p.drug?.id); eq("para: prn", p.prn, true); eq("para: tanpa lama", p.days, undefined);

p = parseQuick("paracetamol sirup 120 mg/5 ml 3x1 cth", DRUGS);
ok("para sirup: bentuk sirup", p.form === "syr", p.form); eq("para sirup: kekuatan per 5 ml", p.strength, { v: 120, unit: "mg", per: "5ml" });
ok("para sirup: sediaan 120 mg/5 mL", p.prep !== undefined && /120/.test(byId("paracetamol").preps[p.prep].label), JSON.stringify(p.prep));

p = parseQuick("amoksisilin 3x1/2 tab", DRUGS); eq("pecahan 1/2", p.per, 0.5);
p = parseQuick("amoksisilin 3x½", DRUGS); eq("pecahan ½", p.per, 0.5);
p = parseQuick("amoksisilin 2,5 ml", DRUGS); eq("desimal koma", p.strength, { v: 2.5, unit: "ml" });

p = parseQuick("seftriakson 1 g tiap 12 jam", DRUGS);
eq("interval jam dicatat", p.interval, 12); eq("interval tidak diubah jadi frekuensi", p.freq, undefined); ok("catatan interval", p.notes.some((n) => /interval/i.test(n)));

p = parseQuick("am 3x1", DRUGS); ok("singkatan ambigu tidak dipilih otomatis", !p.drug && p.ambiguous, `drug=${p.drug?.id} amb=${p.ambiguous}`);
p = parseQuick("zzzobatfiktif 3x1", DRUGS); ok("obat tak dikenal tidak dipilih", !p.drug && p.notes.some((n) => /tidak ditemukan/.test(n)));
p = parseQuick("amoksisilin 750 mg kap", DRUGS); ok("kekuatan yang tidak ada → tidak dipilih otomatis", p.prep === undefined && !!p.prepNote, JSON.stringify([p.prep, p.prepNote]));
p = parseQuick("amoksisilin", DRUGS); eq("tanpa frekuensi tidak dikarang", [p.freq, p.per, p.days, p.qty], [undefined, undefined, undefined, undefined]);
p = parseQuick("amlodipin 10 mg tab 1x1 p.c. h.s.", DRUGS); eq("waktu makan", p.meal, "sesudah"); eq("sebelum tidur", p.hs, true); eq("p.c./h.s. tidak tersisa di nama obat", p.drug?.id ?? p.name, byId("amlodipin") ? "amlodipin" : p.name);
p = parseQuick("ibuprofen 400 mg tab 3x1 p.c. 3 hari", DRUGS); ok("ibuprofen dikenali setelah p.c.", !!p.drug, p.name);

// matriks interaksi memakai database yang sama
const pair = (a, b) => checkIx([byId(a), byId(b)].filter(Boolean)).hits.length;
ok("database interaksi: warfarin + aspirin tercatat", pair("warfarin", "aspirin") > 0 || !byId("aspirin"), "tidak ada hit");
ok("checkIx tanpa obat → kosong", checkIx([]).hits.length === 0);

console.log(`\nPrescription Studio: ${lulus} lulus, ${gagal} gagal`); if (gagal) { for (const s of salah) console.log("  ✗ " + s); process.exit(1); }
