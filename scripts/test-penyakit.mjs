// 7.7 · Uji modul Penyakit (tanpa DOM): jumlah & id penyakit, aturan kalkulator terkait tidak mati, pemilihan kalkulator hanya dari daftar.
// Kecocokan aturan → kalkulator nyata diuji end-to-end di harness (chip "Kalkulator terkait" muncul), lihat TEST-REPORT.md.
import { build } from "esbuild"; import fs from "node:fs";
const out = "/tmp/dz-test.mjs";
await build({ stdin: { contents: 'export * from "./src/dz/kalk-map"; export * from "./src/dz/cari"; export { DISEASES } from "./src/med-dis";', resolveDir: ".", loader: "ts" }, bundle: true, format: "esm", outfile: out, platform: "node", logLevel: "error" });
const m = await import(out + "?" + Date.now()); let ok = 0, bad = 0; const t = (c, l) => { if (c) ok++; else { bad++; console.log("GAGAL", l); } };
const D = m.DISEASES, hay = (d) => `${d.name} ${d.en ?? ""} ${d.icd ?? ""}`;
t(D.length >= 815, `jumlah penyakit ${D.length} ≥ 815`);
t(new Set(D.map((d) => d.id)).size === D.length, "id penyakit unik");
t(D.every((d) => d.name && d.sys && d.lvl), "setiap penyakit punya nama, sistem, SKDI");
const sample = [];
for (const [re, kt] of m.RULES) { const hit = D.find((d) => re.test(hay(d))); t(!!hit, `aturan ${re} cocok dengan ≥1 penyakit`); if (hit) sample.push({ re: String(re), kt: String(kt), id: hit.id, name: hit.name }); }
const FAKE = [{ id: "a", t: "CURB-65" }, { id: "b", t: "PSI/PORT" }, { id: "c", t: "Glasgow Coma Scale" }, { id: "d", t: "qSOFA" }, { id: "e", t: "Fungsi ginjal (eGFR)" }, { id: "f", t: "Tetesan infus" }, { id: "g", t: "IMT & BSA" }, { id: "h", t: "Anion gap" }];
let n = 0; for (const d of D) { const r = m.relatedCalcsFrom(d, FAKE); n += r.length; t(r.length <= 6, `${d.name}: ≤ 6 kalkulator`); t(r.every((c) => c.id === "@mlukabakar" || FAKE.some((f) => f.id === c.id)), `${d.name}: hanya dari daftar`); t(new Set(r.map((c) => c.id)).size === r.length, `${d.name}: tanpa duplikat`); }
t(n > 0, "ada penyakit dengan kalkulator terkait");
const pn = D.find((d) => /^Pneumonia komunitas/.test(d.name)); t(pn && m.relatedCalcsFrom(pn, FAKE).some((c) => c.id === "a"), "pneumonia → CURB-65");
t(m.relatedCalcsFrom({ name: "Hal lain", en: "", icd: "" }, FAKE).length === 0, "tanpa kecocokan → kosong (tidak ditebak)");
// pencarian toleran salah ketik
t(m.editDist("pneumonia", "pnemonia", 2) === 1, "jarak edit: huruf hilang = 1"); t(m.editDist("asma", "amsa", 1) === 1, "jarak edit: transposisi = 1"); t(m.editDist("abc", "xyz", 1) === 2, "jarak edit: melebihi batas → batas+1");
const key = (d) => (d.name + " " + (d.en ?? "") + " " + (d.icd ?? "")).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const top = (q) => D.map((d) => [d, m.fuzzyScore(key(d), q)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map((x) => x[0].name);
for (const [q, want] of [["pnemonia", /pneumonia/i], ["tuberkolosis", /tuberkulosis/i], ["hipertensii", /hipertensi/i], ["apendistis", /apendisitis/i], ["diabtes", /diabetes/i], ["demma tifoid", /demam tifoid/i]]) { const r = top(q); t(r.slice(0, 5).some((n) => want.test(n)), `salah ketik "${q}" → ${want} (dapat: ${r.slice(0, 3).join("; ")})`); }
t(top("zzzzqqq").length === 0, "kueri acak → tidak ada hasil (tidak ditebak)"); t(m.fuzzyScore("asma bronkial", "as") === 0, "kata < 3 huruf tidak dipakai kabur");
fs.writeFileSync("/tmp/dz-rule-sample.json", JSON.stringify(sample, null, 1));
console.log(`Penyakit 7.7: ${ok} lulus, ${bad} gagal`); process.exit(bad ? 1 : 0);
