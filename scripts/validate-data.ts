/**
 * MedPro 5.1 — validasi data materi (dijalankan CI lewat `node scripts/validate-data.mjs`).
 * Memeriksa integritas penyakit, materi pendalaman, pemeriksaan fisik, tautan, dan mesin soal.
 * Galat (❌) menggagalkan CI; peringatan (⚠️) hanya dilaporkan.
 */
import { DISEASES } from "../src/med-dis";
import { DRUGS } from "../src/med-data";
import { PF } from "../src/med-pf";
import { PFM } from "../src/med-pf-skdi";
import { DEEP, deepCoverage } from "../src/dz51/index";
import { SYS_FRAME } from "../src/dz51/sys";
import { PF_DEEP, pfCoverage, pfQuiz } from "../src/pf51/index";
import { buildDzQuiz } from "../src/dz-quiz51";
import { appendFileSync } from "fs";

const err: string[] = [];
const warn: string[] = [];
const ids = new Set<string>();
for (const d of DISEASES) {
	if (ids.has(d.id)) err.push(`Penyakit ganda: ${d.id}`);
	ids.add(d.id);
	if (!d.def || d.def.length < 20) err.push(`Definisi kosong/terlalu pendek: ${d.id}`);
	if (!d.klinis.length) err.push(`Gambaran klinis kosong: ${d.id}`);
}
const drugIds = new Set(DRUGS.map((x) => x.id));
const pfIds = new Set(PFM.map((m) => m.id));
const pfMods = new Set(PF.map((m) => m.id));
let badDrug = 0;
for (const d of DISEASES) {
	for (const m of d.pfMod) if (!pfMods.has(m)) warn.push(`${d.id}: modul PF "${m}" tidak ada`);
	for (const x of d.drugs) if (!drugIds.has(x)) badDrug++;
}
if (badDrug) warn.push(`${badDrug} tautan obat di materi penyakit tidak ditemukan di database obat`);
// materi pendalaman penyakit
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
for (const [id, x] of Object.entries(DEEP)) {
	const d = DISEASES.find((y) => y.id === id);
	if (!d) { err.push(`Materi pendalaman untuk id tak dikenal: ${id}`); continue; }
	if (!x.nar?.length || x.nar.join(" ").length < 120) err.push(`${id}: uraian naratif terlalu pendek`);
	if (x.kasus) { const nm = norm(d.name.replace(/\s*\(.*?\)\s*/g, " ").trim()); if (nm.length > 6 && norm(x.kasus.s).includes(nm)) warn.push(`${id}: skenario kasus menyebut nama penyakit`); }
	for (const k of ["anam", "tl", "pearl"] as const) for (const t of x[k] ?? []) if (!t || t.length < 6) err.push(`${id}: butir ${k} kosong/terlalu pendek`);
	for (const [a, b] of x.bd ?? []) if (!a || !b) err.push(`${id}: diagnosis banding tanpa pembeda`);
	for (const [a, b] of x.pj ?? []) if (!a || !b) err.push(`${id}: interpretasi penunjang tidak lengkap`);
}
for (const [sys, f] of Object.entries(SYS_FRAME)) for (const [, pid] of f.pf) if (!pfIds.has(pid)) err.push(`Kerangka ${sys}: materi PF "${pid}" tidak ada`);
// materi pendalaman PF
for (const [id, x] of Object.entries(PF_DEEP)) {
	const m = PFM.find((y) => y.id === id);
	if (!m) { err.push(`Materi PF pendalaman untuk id tak dikenal: ${id}`); continue; }
	if (!x.dasar?.length) err.push(`PF ${id}: dasar teori kosong`);
	if (!x.ind?.length) err.push(`PF ${id}: indikasi kosong`);
	if (x.why && x.why.length > m.steps.length) warn.push(`PF ${id}: ${x.why.length} alasan langkah > ${m.steps.length} langkah`);
}
// mesin soal
let qTot = 0, qFew = 0;
const kinds: Record<string, number> = {};
for (const d of DISEASES) {
	const qs = buildDzQuiz(d, 2026, 10);
	qTot += qs.length;
	if (qs.length < 6) qFew++;
	for (const q of qs) {
		kinds[q.kind] = (kinds[q.kind] ?? 0) + 1;
		if (q.ans < 0 || q.ans >= q.opts.length) err.push(`${d.id}: kunci jawaban soal ${q.kind} tidak valid`);
		if (new Set(q.opts.map((o) => o.toLowerCase())).size !== q.opts.length) err.push(`${d.id}: pilihan ganda kembar pada soal ${q.kind}`);
		if (/\bICD\b|tingkat kemampuan SKDI/i.test(q.q)) err.push(`${d.id}: masih ada soal kode ICD/tingkat SKDI`);
	}
}
if (qFew) warn.push(`${qFew} penyakit menghasilkan < 6 soal`);
let pq = 0; for (const m of PFM) pq += pfQuiz(m, 7).length;

const dc = deepCoverage(); const pc = pfCoverage();
const lines = [
	"### 🩺 Validasi data materi MedPro",
	"",
	"| Data | Jumlah |",
	"|---|---|",
	`| Penyakit | ${DISEASES.length} |`,
	`| Materi pendalaman penyakit (5.1) | ${dc.n}/${dc.total} (${dc.pct}%) |`,
	`| Materi pemeriksaan fisik | ${PFM.length} |`,
	`| Materi pendalaman PF (5.1) | ${pc.n}/${pc.total} (${pc.pct}%) |`,
	`| Obat | ${DRUGS.length} |`,
	`| Soal penyakit (seed contoh) | ${qTot} (rata-rata ${(qTot / DISEASES.length).toFixed(1)}/penyakit) |`,
	`| Soal pemeriksaan fisik (seed contoh) | ${pq} |`,
	"",
	`Jenis soal penyakit: ${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(" · ")}`,
	"",
	err.length ? `❌ **${err.length} galat**` : "✅ **Tidak ada galat**",
	...err.slice(0, 40).map((e) => `- ❌ ${e}`),
	warn.length ? `⚠️ ${warn.length} peringatan` : "",
	...warn.slice(0, 25).map((w) => `- ⚠️ ${w}`),
];
const md = lines.join("\n");
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n");
if (err.length) process.exit(1);
