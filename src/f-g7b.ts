/**
 * MedPro 2.3 — Modul kesmas & mikrobiologi: Posyandu digital (SKDN, KMS/BB-U, rekap bulanan), penjaringan kesehatan
 * anak sekolah & BIAS, inspeksi kesehatan lingkungan (rumah sehat, sarana air, jamban, STBM), mikrobiologi interaktif
 * (Gram → kuman → antibiotik empiris), dan peta penyakit endemis Indonesia.
 * Rujukan: Juknis Posyandu & KMS — tabel Kenaikan Berat Minimal (Kemenkes); Permenkes 2/2020 Standar Antropometri Anak;
 * Juknis Penjaringan Kesehatan Anak Sekolah (Kemenkes); Permenkes 12/2017 Penyelenggaraan Imunisasi & Juknis BIAS;
 * Kepmenkes 829/1999 Persyaratan Kesehatan Perumahan; Permenkes 3/2014 STBM; WHO Sanitary Inspection forms;
 * Sanford Guide / IDSA; Pedoman Tata Laksana Malaria, Kusta, Rabies, Filariasis, Schistosomiasis (Kemenkes).
 */
import type { HubView } from "./hub-view";
import { alertBox, btn, card, copy, fmtN, note, result, seg, select, store, table, text, toggle } from "./kit";
import { md, numIn, refPage } from "./f-ref";
import { bestChart, gInterp, gTab } from "./f-growth";
import { normalizePath, Notice } from "obsidian";
import { tanya } from "./ui/ds";

/** z-score WHO dari tabel LMS bawaan MedPro. */
export function zWho(ind: "wfa" | "bfa" | "lhfa", sex: "L" | "P", ageM: number, x: number): number | null {
	const ch = bestChart("who", ind, ageM); if (!ch || !(x > 0)) return null;
	const lms = gInterp(gTab(ch, sex === "L" ? "m" : "f"), ageM); if (!lms) return null;
	const [L, M, S] = lms; return L === 0 ? Math.log(x / M) / S : (Math.pow(x / M, L) - 1) / (L * S);
}
const ageMonths = (dob: string, at = new Date()) => { const d = new Date(dob); return isNaN(+d) ? NaN : (+at - +d) / (30.4375 * 864e5); };
async function saveFile(hub: HubView, folder: string, name: string, content: string) {
	const v = hub.plugin.app.vault; const dir = normalizePath(`MedPro/${folder}`);
	if (!v.getAbstractFileByPath(dir)) { try { await v.createFolder(dir); } catch { /* ada */ } }
	let p = normalizePath(`${dir}/${name}`); for (let i = 2; v.getAbstractFileByPath(p); i++) p = normalizePath(`${dir}/${name.replace(/(\.\w+)$/, ` (${i})$1`)}`);
	await v.create(p, content); new Notice(`💾 ${p}`);
}
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map((v) => { const s = String(v ?? ""); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(";")).join("\r\n");

// ================================================================== POSYANDU
function penjaringan(hub: HubView, el: HTMLElement) {
	const s = store(hub, "penjaringan", () => ({ nama: "", sex: "L" as "L" | "P", dob: "", kelas: "1 SD", sekolah: "", bb: 0, tb: 0, td: "", visus: "", gigi: 0, ok: {} as Record<string, boolean>, rows: [] as string[][] }));
	const c = card(el, { title: "Data murid", icon: "graduation-cap" });
	const r = c.createDiv("mp-k-row");
	text(r, "Nama", s.nama, (v) => (s.nama = v)); select(r, "JK", [["L", "L"], ["P", "P"]], s.sex, (v) => { s.sex = v; draw(); }, { w: "90px" }); text(r, "Tgl lahir", s.dob, (v) => { s.dob = v; draw(); }, { type: "date", w: "160px" });
	select(r, "Kelas", [["1 SD", "Kelas 1 SD"], ["4 SD", "Kelas 4 SD"], ["7 SMP", "Kelas 7 SMP"], ["10 SMA", "Kelas 10 SMA/SMK"], ["lain", "Lainnya"]], s.kelas, (v) => (s.kelas = v), { w: "170px" });
	const r2 = c.createDiv("mp-k-row");
	numIn(r2, "BB", s.bb, (v) => { s.bb = v; draw(); }, "kg"); numIn(r2, "TB", s.tb, (v) => { s.tb = v; draw(); }, "cm"); text(r2, "TD", s.td, (v) => (s.td = v), { w: "110px", ph: "110/70" }); text(r2, "Visus OD/OS", s.visus, (v) => (s.visus = v), { w: "150px", ph: "6/6 · 6/9" }); numIn(r2, "Gigi karies (D/d)", s.gigi, (v) => (s.gigi = v), "gigi");
	const ITEMS = ["Konjungtiva pucat (curiga anemia)", "Buta warna", "Serumen prop / gangguan dengar", "Skabies/infeksi kulit", "Kutu rambut (pedikulosis)", "Kuku panjang/kotor", "Gigi berlubang perlu rujuk", "Tanda kecacingan/perut buncit", "Masalah perilaku/emosi (rujuk SDQ)", "Belum lengkap imunisasi"];
	const ck = card(el, { title: "Temuan pemeriksaan", icon: "list-checks" }); const cr = ck.createDiv("mp-pj-grid");
	for (const it of ITEMS) toggle(cr, it, !!s.ok[it], (v) => { s.ok[it] = v; draw(); });
	const out = el.createDiv();
	const draw = () => {
		out.empty();
		const age = ageMonths(s.dob); const imt = s.bb && s.tb ? s.bb / Math.pow(s.tb / 100, 2) : 0;
		const z = imt && age >= 60 ? zWho("bfa", s.sex, age, imt) : null; const zt = s.tb && age >= 60 ? zWho("lhfa", s.sex, age, s.tb) : null;
		const giz = z == null ? "–" : z < -3 ? "Gizi buruk (sangat kurus)" : z < -2 ? "Gizi kurang (kurus)" : z <= 1 ? "Gizi baik (normal)" : z <= 2 ? "Gizi lebih (gemuk)" : "Obesitas";
		const k = card(out, { title: "Hasil", icon: "clipboard-check", tone: z != null && (z < -2 || z > 1) ? "amber" : undefined });
		result(k, { label: "IMT", value: imt ? fmtN(imt, 1) : "–", unit: "kg/m²", sub: z != null ? `IMT/U ${fmtN(z, 1)} SD → ${giz}` : "Isi BB, TB & tgl lahir (usia ≥ 5 th)" });
		if (zt != null) result(k, { label: "TB/U", value: `${fmtN(zt, 1)} SD`, sub: zt < -3 ? "Sangat pendek" : zt < -2 ? "Pendek (stunted)" : "Normal" });
		const temu = Object.keys(s.ok).filter((x) => s.ok[x]);
		if (temu.length || (z != null && z < -2)) alertBox(k, "amber", "Tindak lanjut / rujukan", [...temu, ...(z != null && z < -2 ? ["Status gizi kurang/buruk → rujuk puskesmas"] : [])]);
		const b = k.createDiv("mp-k-row");
		btn(b, "Simpan ke daftar", "plus", () => { s.rows.push([s.nama, s.sex, s.kelas, s.dob, String(s.bb), String(s.tb), imt ? fmtN(imt, 1) : "", z != null ? fmtN(z, 1) : "", giz, s.td, s.visus, String(s.gigi), temu.join("; ")]); s.nama = ""; s.bb = 0; s.tb = 0; s.td = ""; s.visus = ""; s.gigi = 0; s.ok = {}; hub.plugin.requestSave(); hub.renderPage(); }, "primary");
		if (s.rows.length) btn(b, `Ekspor CSV (${s.rows.length} murid)`, "file-down", () => void saveFile(hub, "Penjaringan", `Penjaringan ${s.sekolah || "sekolah"} ${new Date().toISOString().slice(0, 10)}.csv`, csv([["Nama", "JK", "Kelas", "Tgl lahir", "BB", "TB", "IMT", "IMT/U (SD)", "Status gizi", "TD", "Visus", "Karies", "Temuan"], ...s.rows])), "soft");
		if (s.rows.length) btn(b, "Kosongkan daftar", "trash", async () => { if (await tanya("Hapus semua data murid tersimpan?")) { s.rows = []; hub.plugin.requestSave(); hub.renderPage(); } }, "ghost");
	};
	text(c, "Nama sekolah", s.sekolah, (v) => (s.sekolah = v));
	draw();
}
const BIAS = `## Jadwal BIAS (Bulan Imunisasi Anak Sekolah)
| Sasaran | Vaksin | Bulan |
| Kelas 1 SD/MI | Campak-Rubela (MR) | Agustus |
| Kelas 1 SD/MI | DT | November |
| Kelas 2 SD/MI | Td | November |
| Kelas 5 SD/MI | Td | November |
| Siswi kelas 5 (dan kelas 6 sesuai kebijakan) | HPV | Agustus/November sesuai juknis |
! Selalu cek juknis BIAS tahun berjalan :: Jadwal & jumlah dosis HPV dapat berubah mengikuti kebijakan nasional terbaru
## Persiapan & pelaksanaan
1. Pendataan sasaran & koordinasi sekolah/UKS, surat pemberitahuan orang tua :: Informed consent sesuai kebijakan setempat
2. Rantai dingin: vaccine carrier + cool pack, VVM, cek kedaluwarsa
3. Skrining sebelum imunisasi :: Demam tinggi, riwayat reaksi berat sebelumnya, imunokompromais (MR kontraindikasi), hamil (MR)
4. Suntik: MR 0,5 mL subkutan lengan kiri atas; DT/Td 0,5 mL intramuskular lengan kiri atas; HPV 0,5 mL IM deltoid
5. Observasi 30 menit; siapkan kit anafilaksis (epinefrin)
6. Catat di buku/kartu imunisasi & laporan; sweeping bagi yang tidak hadir
## Penjaringan kesehatan (kelas 1, 7, 10)
- Status gizi (IMT/U, TB/U), tanda vital, kebersihan diri
- Mata (visus, buta warna), telinga (serumen, pendengaran), gigi & mulut (karies)
- Kesehatan reproduksi (remaja), mental emosional (SDQ), riwayat imunisasi
> Hasil penjaringan ditindaklanjuti: rujuk ke puskesmas, konseling orang tua, dan pembinaan UKS.`;
export function renderSekolah(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "sekolah", icon: "school", title: "Penjaringan anak sekolah & BIAS", sub: "Formulir pemeriksaan murid (IMT/U, TB/U, mata, telinga, gigi, kulit) + jadwal & pelaksanaan BIAS", color: "#2563eb", tabs: [["form", "Penjaringan", "clipboard-list", penjaringan], ["bias", "BIAS & panduan", "syringe", BIAS]] });
}

// ================================================================== KESEHATAN LINGKUNGAN
type Opt = [string, number][];
const RUMAH: [string, string, Opt][] = [
	["k", "Langit-langit", [["Tidak ada", 0], ["Ada, kotor/sulit dibersihkan", 1], ["Ada, bersih & rawan kecelakaan rendah", 2]]],
	["k", "Dinding", [["Bukan tembok (bambu/papan tanpa plester)", 1], ["Semi permanen / setengah tembok", 2], ["Permanen (tembok/pasangan bata) diplester", 3]]],
	["k", "Lantai", [["Tanah", 0], ["Papan/anyaman bambu dekat tanah", 1], ["Diplester/ubin/keramik/papan rumah panggung", 2]]],
	["k", "Jendela kamar tidur", [["Tidak ada", 0], ["Ada", 1]]],
	["k", "Jendela ruang keluarga", [["Tidak ada", 0], ["Ada", 1]]],
	["k", "Ventilasi", [["Tidak ada", 0], ["Ada, < 10% luas lantai", 1], ["Ada, ≥ 10% luas lantai", 2]]],
	["k", "Lubang asap dapur", [["Tidak ada", 0], ["Ada, < 10% luas dapur", 1], ["Ada, ≥ 10% / exhaust fan", 2]]],
	["k", "Pencahayaan", [["Tidak terang, tidak bisa membaca", 0], ["Kurang terang", 1], ["Terang, tidak silau", 2]]],
	["s", "Sarana air bersih", [["Tidak ada", 0], ["Ada, bukan milik sendiri & tidak memenuhi syarat", 1], ["Ada, milik sendiri & tidak memenuhi syarat", 2], ["Ada, bukan milik sendiri & memenuhi syarat", 3], ["Ada, milik sendiri & memenuhi syarat", 4]]],
	["s", "Jamban", [["Tidak ada", 0], ["Ada, bukan leher angsa, tidak tertutup, langsung ke sungai/kolam", 1], ["Ada, bukan leher angsa, tertutup, ke sungai/kolam", 2], ["Ada, bukan leher angsa, ada tutup, ke septic tank", 3], ["Ada, leher angsa, ke septic tank", 4]]],
	["s", "Saluran pembuangan air limbah (SPAL)", [["Tidak ada, menggenang", 0], ["Ada, ke sungai/kolam", 1], ["Ada, ke tanah terbuka", 2], ["Ada, saluran tertutup ke sumur resapan/IPAL", 3]]],
	["s", "Tempat sampah", [["Tidak ada", 0], ["Ada, tidak kedap air & tidak tertutup", 1], ["Ada, kedap air & tidak tertutup", 2], ["Ada, kedap air & tertutup", 3]]],
	["p", "Membuka jendela kamar tidur", [["Tidak pernah", 0], ["Kadang-kadang", 1], ["Setiap hari", 2]]],
	["p", "Membuka jendela ruang keluarga", [["Tidak pernah", 0], ["Kadang-kadang", 1], ["Setiap hari", 2]]],
	["p", "Membersihkan rumah & halaman", [["Tidak pernah", 0], ["Kadang-kadang", 1], ["Setiap hari", 2]]],
	["p", "Membuang tinja bayi/balita ke jamban", [["Ke sungai/kebun/sembarang", 0], ["Kadang ke jamban", 1], ["Setiap hari ke jamban", 2]]],
	["p", "Membuang sampah ke tempat sampah", [["Ke sungai/kebun/sembarang", 0], ["Kadang ke tempat sampah", 1], ["Setiap hari ke tempat sampah", 2]]],
];
const BOBOT: Record<string, number> = { k: 31, s: 25, p: 44 };
function rumah(hub: HubView, el: HTMLElement) {
	const s = store(hub, "kesling", () => ({ kk: "", alamat: "", v: {} as Record<number, number> }));
	const c = card(el, { title: "Identitas rumah", icon: "home" });
	const r = c.createDiv("mp-k-row"); text(r, "Kepala keluarga", s.kk, (v) => (s.kk = v)); text(r, "Alamat", s.alamat, (v) => (s.alamat = v));
	const out = el.createDiv();
	const groups: [string, string][] = [["k", "A. Komponen rumah (bobot 31)"], ["s", "B. Sarana sanitasi (bobot 25)"], ["p", "C. Perilaku penghuni (bobot 44)"]];
	for (const [g, t] of groups) { const k = card(el, { title: t, icon: g === "k" ? "building" : g === "s" ? "droplets" : "users" }); RUMAH.forEach(([gg, label, opts], i) => { if (gg !== g) return; select(k, label, opts.map(([l, v]) => [String(v), `${l} (${v})`] as [string, string]), String(s.v[i] ?? 0), (v) => { s.v[i] = +v; hub.plugin.requestSave(); draw(); }); }); }
	const draw = () => {
		out.empty();
		let tot = 0, max = 0; const per: Record<string, [number, number]> = { k: [0, 0], s: [0, 0], p: [0, 0] };
		RUMAH.forEach(([g, , opts], i) => { const mx = Math.max(...opts.map((o) => o[1])); const v = s.v[i] ?? 0; per[g][0] += v * BOBOT[g]; per[g][1] += mx * BOBOT[g]; });
		for (const g of Object.keys(per)) { tot += per[g][0]; max += per[g][1]; }
		const pctv = max ? (tot / max) * 100 : 0; const sehat = pctv >= 80;
		const k = card(out, { title: "Hasil penilaian", icon: "gauge", tone: sehat ? "green" : "amber" });
		result(k, { label: "Skor (nilai × bobot)", value: `${tot} / ${max}`, sub: `${fmtN(pctv, 0)}% → ${sehat ? "RUMAH SEHAT" : "RUMAH TIDAK/KURANG SEHAT"}`, tone: sehat ? "green" : "amber", big: true });
		table(k, ["Komponen", "Skor", "%"], Object.entries(per).map(([g, [a, b]]) => [{ k: "Komponen rumah", s: "Sarana sanitasi", p: "Perilaku penghuni" }[g]!, `${a}/${b}`, `${b ? Math.round((a / b) * 100) : 0}%`]));
		const low = RUMAH.map(([, label, opts], i) => [label, s.v[i] ?? 0, Math.max(...opts.map((o) => o[1]))] as [string, number, number]).filter(([, v, mx]) => v < mx / 2).map(([l]) => l);
		if (low.length) alertBox(k, "amber", "Prioritas perbaikan & edukasi", low);
		btn(k, "Salin ringkasan", "copy", () => void copy(`Penilaian rumah sehat — ${s.kk} (${s.alamat})\nSkor ${tot}/${max} (${fmtN(pctv, 0)}%) → ${sehat ? "Rumah sehat" : "Rumah tidak sehat"}\nPerbaikan: ${low.join(", ") || "-"}`), "soft");
	};
	draw();
	note(el, "Item mengikuti formulir penilaian rumah sehat (Kepmenkes 829/1999). Ambang “sehat” ≥ 80% dipakai sebagai acuan praktis — sesuaikan dengan kriteria dinas kesehatan setempat.", "slate");
}
const AIR: string[] = ["Ada jamban/septic tank < 10 m dari sumur", "Jamban/septic tank lebih tinggi dari sumur (letak di hulu)", "Ada sumber pencemar lain (kandang, sampah, genangan) < 10 m", "Saluran pembuangan air rusak/tidak ada dalam radius 2 m", "Lantai semen sekitar sumur < 1 m lebarnya", "Ada genangan air di lantai sumur", "Lantai sumur retak/rusak", "Ember & tali timba diletakkan sembarangan (tercemar)", "Dinding sumur tidak kedap sampai kedalaman 3 m", "Bibir sumur < 1 m / tidak ada", "Sumur tidak memiliki penutup"];
function air(hub: HubView, el: HTMLElement) {
	const s = store(hub, "kesling-air", () => ({ ok: {} as Record<number, boolean>, jamban: {} as Record<number, boolean>, stbm: {} as Record<number, boolean> }));
	const c = card(el, { title: "Inspeksi sanitasi sumur gali (risiko pencemaran)", icon: "droplets", sub: "Centang bila JAWABAN YA (ada risiko)" });
	const out = c.createDiv();
	AIR.forEach((t, i) => toggle(c, t, !!s.ok[i], (v) => { s.ok[i] = v; hub.plugin.requestSave(); draw(); }));
	const draw = () => { out.empty(); const n = AIR.filter((_, i) => s.ok[i]).length; const [lab, tone] = n >= 9 ? ["Amat tinggi", "red"] : n >= 6 ? ["Tinggi", "red"] : n >= 3 ? ["Sedang", "amber"] : ["Rendah", "green"]; result(out, { label: "Tingkat risiko pencemaran", value: `${n}/11 · ${lab}`, tone: tone as "red", big: true }); };
	draw();
	const JS = ["Kloset leher angsa (atau cemplung dengan penutup)", "Tidak mencemari sumber air minum (septic tank ≥ 10 m dari sumur)", "Lantai kedap air, tidak licin, mudah dibersihkan", "Tidak berbau & tidak dijangkau serangga/tikus (ada penutup)", "Ada dinding & atap pelindung", "Tersedia air & sabun untuk cuci tangan"];
	const j = card(el, { title: "Kriteria jamban sehat", icon: "check-square" });
	JS.forEach((t, i) => toggle(j, t, !!s.jamban[i], (v) => { s.jamban[i] = v; hub.plugin.requestSave(); hub.renderPage(); }));
	j.createDiv({ cls: "mp-k-muted", text: `${JS.filter((_, i) => s.jamban[i]).length}/${JS.length} kriteria terpenuhi` });
	const ST = ["1. Stop buang air besar sembarangan (Stop BABS)", "2. Cuci tangan pakai sabun (CTPS) di 5 waktu penting", "3. Pengelolaan air minum & makanan rumah tangga (PAMMRT)", "4. Pengamanan sampah rumah tangga (PSRT)", "5. Pengamanan limbah cair rumah tangga (PLCRT)"];
	const t = card(el, { title: "5 pilar STBM", icon: "shield-check" });
	ST.forEach((x, i) => toggle(t, x, !!s.stbm[i], (v) => { s.stbm[i] = v; hub.plugin.requestSave(); hub.renderPage(); }));
	note(el, "5 waktu penting CTPS: sebelum makan, sesudah BAB/menceboki anak, sebelum menyiapkan makanan, sebelum menyusui/menyuapi, sesudah memegang hewan/unggas.", "blue");
}
export function renderKesling(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "kesling", icon: "trees", title: "Inspeksi kesehatan lingkungan", sub: "Penilaian rumah sehat (nilai × bobot), inspeksi sanitasi sumur, jamban sehat & 5 pilar STBM untuk program puskesmas", color: "#15803d", tabs: [["rumah", "Rumah sehat", "home", rumah], ["air", "Air, jamban & STBM", "droplets", air]] });
}

// ================================================================== MIKROBIOLOGI
type Gram = "pos" | "neg" | "ta" | "none" | "jamur";
interface Bug { g: Gram; shape: string; arr: string; name: string; key: string; abx: string; ex?: string }
const BUGS: Bug[] = [
	{ g: "pos", shape: "kokus", arr: "kelompok", name: "Staphylococcus aureus", key: "Katalase +, koagulase +; koloni kuning, β-hemolisis", abx: "MSSA: sefazolin/kloksasilin/flukloksasilin IV, sefaleksin/dikloksasilin oral. MRSA: vankomisin, linezolid; kulit komunitas: kotrimoksazol/klindamisin/doksisiklin", ex: "Impetigo, selulitis/abses, osteomielitis, endokarditis, pneumonia pasca-influenza" },
	{ g: "pos", shape: "kokus", arr: "kelompok", name: "Stafilokokus koagulase-negatif (S. epidermidis)", key: "Katalase +, koagulase −; sering kontaminan kultur darah", abx: "Sering resisten metisilin → vankomisin bila infeksi nyata (kateter/implan); cabut kateter", ex: "Infeksi kateter, prostesis; S. saprophyticus: ISK wanita muda" },
	{ g: "pos", shape: "kokus", arr: "rantai", name: "Streptococcus pyogenes (grup A, β-hemolitik)", key: "Katalase −, β-hemolisis, sensitif basitrasin", abx: "Penisilin V/amoksisilin 10 hari; alergi: makrolid/klindamisin; infeksi invasif: penisilin G + klindamisin", ex: "Faringitis, impetigo, erisipelas, fasiitis nekrotikans, demam rematik/GNAPS" },
	{ g: "pos", shape: "kokus", arr: "rantai", name: "Streptococcus agalactiae (grup B)", key: "β-hemolisis, CAMP +", abx: "Penisilin G/ampisilin (profilaksis intrapartum)", ex: "Sepsis & meningitis neonatus, infeksi postpartum" },
	{ g: "pos", shape: "kokus", arr: "pasangan", name: "Streptococcus pneumoniae", key: "Diplokokus bentuk lanset, α-hemolisis, optokin sensitif, larut empedu", abx: "Amoksisilin dosis tinggi; seftriakson (pneumonia berat/meningitis + vankomisin bila curiga resisten)", ex: "Pneumonia, otitis media, sinusitis, meningitis" },
	{ g: "pos", shape: "kokus", arr: "pasangan", name: "Enterococcus faecalis/faecium", key: "Pasangan/rantai pendek, tumbuh di empedu-esculin & NaCl 6,5%", abx: "Ampisilin/amoksisilin (± gentamisin pada endokarditis); VRE: linezolid. Resisten alami sefalosporin", ex: "ISK, endokarditis, infeksi intraabdomen" },
	{ g: "pos", shape: "batang", arr: "tunggal", name: "Corynebacterium diphtheriae", key: "Batang bentuk gada, susunan huruf Cina, granul metakromatik", abx: "ADS (antitoksin) segera + penisilin prokain/eritromisin; profilaksis kontak", ex: "Difteri (pseudomembran tonsil, bull neck)" },
	{ g: "pos", shape: "batang", arr: "tunggal", name: "Listeria monocytogenes", key: "Batang pendek, motilitas tumbling, tumbuh pada suhu dingin", abx: "Ampisilin ± gentamisin (alergi: kotrimoksazol). Resisten alami sefalosporin", ex: "Meningitis neonatus/lansia/imunokompromais, ibu hamil (keju/susu mentah)" },
	{ g: "pos", shape: "batang", arr: "tunggal", name: "Clostridium (C. perfringens, C. tetani, C. difficile)", key: "Batang besar berspora, anaerob", abx: "Gas gangren: debridemen + penisilin G + klindamisin. Tetanus: HTIG + metronidazol. C. difficile: vankomisin oral/fidaksomisin", ex: "Gas gangren, tetanus, diare pascaantibiotik" },
	{ g: "pos", shape: "batang", arr: "bercabang", name: "Actinomyces / Nocardia", key: "Filamen bercabang; Nocardia tahan asam lemah; Actinomyces granul sulfur", abx: "Actinomyces: penisilin/amoksisilin jangka panjang. Nocardia: kotrimoksazol", ex: "Abses servikofasial (Actinomyces); infeksi paru/otak imunokompromais (Nocardia)" },
	{ g: "neg", shape: "kokus", arr: "pasangan", name: "Neisseria gonorrhoeae", key: "Diplokokus bentuk ginjal intraseluler PMN, oksidase +", abx: "Seftriakson 500 mg–1 g IM dosis tunggal (sesuai pedoman nasional) + obati klamidia (doksisiklin 7 hari / azitromisin) bila belum disingkirkan; obati pasangan", ex: "Uretritis, servisitis, oftalmia neonatorum" },
	{ g: "neg", shape: "kokus", arr: "pasangan", name: "Neisseria meningitidis", key: "Diplokokus intraseluler pada LCS, oksidase +", abx: "Seftriakson 2 g tiap 12 jam IV; profilaksis kontak: siprofloksasin 500 mg dosis tunggal/rifampisin", ex: "Meningitis, meningokoksemia (purpura)" },
	{ g: "neg", shape: "kokus", arr: "pasangan", name: "Moraxella catarrhalis", key: "Diplokokus, oksidase +, β-laktamase +", abx: "Amoksisilin-klavulanat, makrolid, sefalosporin generasi 2–3", ex: "Otitis media, sinusitis, eksaserbasi PPOK" },
	{ g: "neg", shape: "batang", arr: "tunggal", name: "Enterobacterales (E. coli, Klebsiella, Proteus)", key: "Batang, laktosa ± (E. coli & Klebsiella +), oksidase −", abx: "ISK sederhana: nitrofurantoin/fosfomisin; pielonefritis/sepsis: seftriakson; ESBL: karbapenem (meropenem/ertapenem). Sesuaikan antibiogram lokal", ex: "ISK, pneumonia (Klebsiella — sputum currant jelly), infeksi intraabdomen, sepsis" },
	{ g: "neg", shape: "batang", arr: "tunggal", name: "Salmonella Typhi", key: "Laktosa −, H2S + (lemah), Widal/kultur darah minggu 1", abx: "Seftriakson IV, azitromisin oral; fluorokuinolon bila sensitif (resistensi meningkat)", ex: "Demam tifoid" },
	{ g: "neg", shape: "batang", arr: "tunggal", name: "Pseudomonas aeruginosa", key: "Oksidase +, non-fermenter, pigmen hijau-biru, bau anggur", abx: "Seftazidim, sefepim, piperasilin-tazobaktam, meropenem, siprofloksasin (± aminoglikosida)", ex: "Infeksi nosokomial, luka bakar, otitis eksterna maligna, fibrosis kistik" },
	{ g: "neg", shape: "kokobasil", arr: "tunggal", name: "Haemophilus influenzae", key: "Kokobasil kecil, butuh faktor X & V (agar coklat)", abx: "Amoksisilin-klavulanat; invasif (meningitis/epiglotitis): seftriakson", ex: "Otitis, sinusitis, pneumonia, epiglotitis, meningitis (tipe b)" },
	{ g: "neg", shape: "kokobasil", arr: "tunggal", name: "Acinetobacter baumannii", key: "Kokobasil, non-fermenter, sering MDR di ICU", abx: "Sesuai kultur: ampisilin-sulbaktam, karbapenem, kolistin (MDR)", ex: "Pneumonia terkait ventilator, infeksi aliran darah" },
	{ g: "neg", shape: "spiral", arr: "tunggal", name: "Vibrio cholerae", key: "Batang bengkok (koma), motil lesat (darting), media TCBS kuning", abx: "Rehidrasi agresif (utama) + doksisiklin 300 mg dosis tunggal/azitromisin 1 g", ex: "Kolera — diare air cucian beras" },
	{ g: "neg", shape: "spiral", arr: "tunggal", name: "Campylobacter / Helicobacter", key: "Batang spiral/sayap camar; H. pylori urease +", abx: "Campylobacter: azitromisin. H. pylori: PPI + amoksisilin + klaritromisin (± metronidazol/bismut) 14 hari", ex: "Diare berdarah (Campylobacter, Guillain-Barré); gastritis & ulkus peptik (H. pylori)" },
	{ g: "neg", shape: "batang", arr: "tunggal", name: "Bacteroides fragilis (anaerob)", key: "Batang Gram negatif anaerob, flora usus", abx: "Metronidazol, amoksisilin-klavulanat, piperasilin-tazobaktam, karbapenem", ex: "Abses intraabdomen, infeksi kaki diabetik campuran" },
	{ g: "ta", shape: "batang", arr: "tunggal", name: "Mycobacterium tuberculosis", key: "BTA (Ziehl-Neelsen merah), tumbuh lambat; TCM (GeneXpert) untuk diagnosis & rifampisin", abx: "OAT: 2HRZE/4HR (dewasa, KDT); RR/MDR: paduan jangka pendek sesuai program", ex: "TB paru & ekstraparu" },
	{ g: "ta", shape: "batang", arr: "kelompok", name: "Mycobacterium leprae", key: "BTA dalam globi pada kerokan kulit (indeks bakteri)", abx: "MDT WHO: PB 6 bulan (rifampisin + dapson + klofazimin sesuai kebijakan terbaru), MB 12 bulan", ex: "Kusta" },
	{ g: "none", shape: "spiral", arr: "tunggal", name: "Treponema pallidum", key: "Spiroket — tidak terwarnai Gram; lapangan gelap; serologi VDRL/RPR + TPHA", abx: "Benzatin penisilin G 2,4 juta IU IM (dosis tunggal untuk sifilis dini)", ex: "Sifilis" },
	{ g: "none", shape: "spiral", arr: "tunggal", name: "Leptospira", key: "Spiroket berkait; serologi (MAT/IgM), riwayat banjir/tikus", abx: "Ringan: doksisiklin 2×100 mg 7 hari; berat: penisilin G/seftriakson IV", ex: "Leptospirosis (penyakit Weil)" },
	{ g: "none", shape: "kokobasil", arr: "tunggal", name: "Atipik: Mycoplasma, Chlamydia, Rickettsia", key: "Tidak terlihat pada pewarnaan Gram (tanpa dinding sel/intraseluler)", abx: "Makrolid (azitromisin), doksisiklin, fluorokuinolon respirasi. Rickettsia: doksisiklin", ex: "Pneumonia atipik, uretritis non-gonore, scrub typhus/murine typhus" },
	{ g: "jamur", shape: "ragi", arr: "tunggal", name: "Candida spp.", key: "Sel ragi bertunas ± pseudohifa (Gram +), germ tube + (C. albicans)", abx: "Mukokutan: flukonazol/nistatin; kandidemia: ekinokandin (kaspofungin) lalu flukonazol", ex: "Oral thrush, vulvovaginitis, kandidemia" },
	{ g: "jamur", shape: "ragi", arr: "tunggal", name: "Cryptococcus neoformans", key: "Ragi berkapsul — tinta India, antigen kriptokokus (CrAg)", abx: "Induksi amfoterisin B + flusitosin (atau flukonazol dosis tinggi) → konsolidasi flukonazol", ex: "Meningitis pada HIV (CD4 < 100)" },
	{ g: "jamur", shape: "hifa", arr: "bercabang", name: "Aspergillus spp.", key: "Hifa bersepta, bercabang sudut lancip 45°", abx: "Vorikonazol (aspergillosis invasif); aspergiloma: bedah/itrakonazol", ex: "Aspergilosis paru invasif, aspergiloma, ABPA" },
];
const GL: Record<Gram, string> = { pos: "Gram positif (ungu)", neg: "Gram negatif (merah muda)", ta: "Tahan asam (Ziehl-Neelsen)", none: "Tidak terwarnai Gram", jamur: "Jamur" };
const SH: Record<string, string> = { kokus: "Kokus (bulat)", batang: "Batang", kokobasil: "Kokobasil", spiral: "Spiral/koma", ragi: "Ragi (sel bertunas)", hifa: "Hifa" };
const AR: Record<string, string> = { kelompok: "Berkelompok (anggur)", rantai: "Berantai", pasangan: "Berpasangan (diplo)", tunggal: "Tunggal/tersebar", bercabang: "Bercabang/filamen" };
function microSvg(g: Gram, shape: string, arr: string): string {
	const col = g === "pos" || g === "jamur" ? "#6d28d9" : g === "ta" ? "#dc2626" : g === "neg" ? "#ec4899" : "#94a3b8";
	const bg = g === "ta" ? "#dbeafe" : "#fdf2f8"; let s = "";
	const rnd = (i: number) => (Math.sin(i * 12.9898) * 43758.5453) % 1;
	const pts: [number, number][] = [];
	if (arr === "kelompok") for (let c = 0; c < 4; c++) { const cx = 40 + c * 55, cy = 45 + (c % 2) * 30; for (let i = 0; i < 9; i++) pts.push([cx + Math.cos(i) * (i % 3) * 7, cy + Math.sin(i) * (i % 3) * 7]); }
	else if (arr === "rantai") for (let c = 0; c < 3; c++) for (let i = 0; i < 7; i++) pts.push([25 + i * 15 + c * 20, 30 + c * 30 + Math.sin(i) * 4]);
	else if (arr === "pasangan") for (let i = 0; i < 9; i++) { const x = 25 + (i % 5) * 45, y = 30 + Math.floor(i / 5) * 50; pts.push([x, y], [x + 11, y + 2]); }
	else for (let i = 0; i < 16; i++) pts.push([20 + Math.abs(rnd(i)) * 220, 15 + Math.abs(rnd(i + 99)) * 90]);
	for (const [x, y] of pts) {
		if (shape === "kokus") s += `<circle cx="${x}" cy="${y}" r="5.5" fill="${col}"/>`;
		else if (shape === "batang") s += `<rect x="${x - 9}" y="${y - 3.5}" width="18" height="7" rx="3.5" fill="${col}" transform="rotate(${(x * 7) % 180} ${x} ${y})"/>`;
		else if (shape === "kokobasil") s += `<rect x="${x - 5.5}" y="${y - 3.5}" width="11" height="7" rx="3.5" fill="${col}"/>`;
		else if (shape === "spiral") s += `<path d="M${x - 10} ${y} q2.5 -6 5 0 t5 0 t5 0 t5 0" stroke="${col}" stroke-width="2.4" fill="none"/>`;
		else if (shape === "ragi") s += `<ellipse cx="${x}" cy="${y}" rx="7" ry="5.5" fill="${col}"/><circle cx="${x + 8}" cy="${y - 3}" r="3" fill="${col}"/>`;
		else if (shape === "hifa") s += `<path d="M${x - 14} ${y + 6} l14 -6 l12 -10 M${x} ${y} l12 6" stroke="${col}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
	}
	return `<svg viewBox="0 0 260 120" class="mp-micro-svg"><rect width="260" height="120" rx="12" fill="${bg}"/>${s}</svg>`;
}
function micro(hub: HubView, el: HTMLElement) {
	const s = store(hub, "mikro", () => ({ g: "pos" as Gram, shape: "kokus", arr: "kelompok" }));
	const c = card(el, { title: "Hasil pewarnaan", icon: "microscope" });
	seg(c, Object.entries(GL) as [Gram, string][], s.g, (v) => { s.g = v; const sh = [...new Set(BUGS.filter((b) => b.g === v).map((b) => b.shape))]; if (!sh.includes(s.shape)) s.shape = sh[0]; hub.renderPage(); }, "Pewarnaan");
	const shapes = [...new Set(BUGS.filter((b) => b.g === s.g).map((b) => b.shape))];
	seg(c, shapes.map((x) => [x, SH[x]] as [string, string]), s.shape, (v) => { s.shape = v; const ar = [...new Set(BUGS.filter((b) => b.g === s.g && b.shape === v).map((b) => b.arr))]; if (!ar.includes(s.arr)) s.arr = ar[0]; hub.renderPage(); }, "Bentuk");
	const arrs = [...new Set(BUGS.filter((b) => b.g === s.g && b.shape === s.shape).map((b) => b.arr))];
	if (!arrs.includes(s.arr)) s.arr = arrs[0];
	seg(c, arrs.map((x) => [x, AR[x]] as [string, string]), s.arr, (v) => { s.arr = v; hub.renderPage(); }, "Susunan");
	c.createDiv({ cls: "mp-micro-box" }).innerHTML = microSvg(s.g, s.shape, s.arr);
	const hits = BUGS.filter((b) => b.g === s.g && b.shape === s.shape && b.arr === s.arr);
	for (const b of hits) {
		const k = card(el, { title: b.name, icon: "bug", sub: b.key });
		if (b.ex) k.createDiv({ cls: "mp-k-muted", text: `Penyakit: ${b.ex}` });
		alertBox(k, "green", "Antibiotik empiris", [b.abx]);
	}
	note(el, "Antibiotik empiris adalah titik awal — sesuaikan dengan kultur & uji kepekaan, antibiogram lokal, fungsi ginjal, alergi, dan kehamilan. Ambil spesimen sebelum antibiotik pertama bila memungkinkan.", "amber");
}
const MIKREF = `## Langkah pewarnaan Gram
1. Fiksasi sediaan (panas/metanol)
2. Kristal violet 1 menit → bilas
3. Lugol (iodin) 1 menit → bilas
4. Dekolorisasi alkohol/aseton 5–10 detik → bilas segera :: Langkah paling kritis — terlalu lama membuat Gram positif tampak negatif
5. Safranin 30–60 detik → bilas, keringkan, minyak imersi 100×
- Gram positif: dinding peptidoglikan tebal menahan kristal violet → ungu
- Gram negatif: membran luar & peptidoglikan tipis → luntur, mengambil safranin → merah muda
## Kualitas sputum (Bartlett/Murray-Washington)
- Layak diperiksa bila < 10 sel epitel skuamosa dan > 25 leukosit per lapang pandang kecil (100×)
## Ziehl-Neelsen (BTA)
- Karbol fuksin dipanaskan → asam-alkohol → metilen biru; BTA tampak batang merah pada latar biru
| Skala IUATLD | Temuan |
| Negatif | Tidak ditemukan BTA dalam 100 lapang pandang |
| Scanty | 1–9 BTA/100 lapang pandang (tulis jumlahnya) |
| 1+ | 10–99 BTA/100 lapang pandang |
| 2+ | 1–10 BTA per lapang pandang (minimal 50 lapang) |
| 3+ | > 10 BTA per lapang pandang (minimal 20 lapang) |`;
export function renderMikro(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "mikro", icon: "microscope", title: "Mikrobiologi interaktif", sub: "Pewarnaan Gram & bentuk kuman → dugaan bakteri/jamur, tes kunci, dan pilihan antibiotik empiris", color: "#7c3aed", tabs: [["id", "Identifikasi", "microscope", micro], ["ref", "Teknik pewarnaan", "book-open", MIKREF]] });
}

// ================================================================== PETA ENDEMIS
// [kode, nama, kolom, baris]
const PROV: [string, string, number, number][] = [
	["AC", "Aceh", 0, 0], ["SU", "Sumatera Utara", 1, 1], ["SB", "Sumatera Barat", 1, 2], ["RI", "Riau", 2, 2], ["KR", "Kepulauan Riau", 3, 1], ["JA", "Jambi", 2, 3], ["BE", "Bengkulu", 1, 3], ["SS", "Sumatera Selatan", 3, 3], ["BB", "Bangka Belitung", 4, 3], ["LA", "Lampung", 3, 4],
	["BT", "Banten", 4, 5], ["JK", "DKI Jakarta", 5, 4], ["JB", "Jawa Barat", 5, 5], ["JT", "Jawa Tengah", 6, 5], ["YO", "DI Yogyakarta", 6, 6], ["JI", "Jawa Timur", 7, 5], ["BA", "Bali", 8, 6], ["NB", "Nusa Tenggara Barat", 9, 6], ["NT", "Nusa Tenggara Timur", 10, 6],
	["KB", "Kalimantan Barat", 6, 2], ["KT", "Kalimantan Tengah", 7, 3], ["KS", "Kalimantan Selatan", 8, 3], ["KI", "Kalimantan Timur", 8, 2], ["KU", "Kalimantan Utara", 8, 1],
	["SA", "Sulawesi Utara", 11, 1], ["GO", "Gorontalo", 10, 1], ["ST", "Sulawesi Tengah", 10, 2], ["SR", "Sulawesi Barat", 9, 3], ["SN", "Sulawesi Selatan", 10, 3], ["SG", "Sulawesi Tenggara", 11, 3],
	["MU", "Maluku Utara", 12, 1], ["MA", "Maluku", 12, 3], ["PD", "Papua Barat Daya", 13, 2], ["PB", "Papua Barat", 14, 2], ["PA", "Papua", 15, 2], ["PT", "Papua Tengah", 14, 3], ["PP", "Papua Pegunungan", 15, 3], ["PS", "Papua Selatan", 15, 4],
];
const PAPUA = ["PD", "PB", "PA", "PT", "PP", "PS"];
type Lv = 0 | 1 | 2 | 3;
interface Dz { id: string; name: string; legend: [string, string][]; lv: (k: string) => Lv; tips: string }
const inS = (k: string, l: string[]) => l.includes(k);
const DZ: Dz[] = [
	{ id: "malaria", name: "Malaria", legend: [["#16a34a", "Mayoritas kab/kota eliminasi / kasus sporadis"], ["#facc15", "Fokus penularan terbatas"], ["#f97316", "Endemis sedang"], ["#dc2626", "Endemis tinggi"]],
		lv: (k) => (inS(k, PAPUA) ? 3 : inS(k, ["NT"]) ? 2 : inS(k, ["MA", "MU", "KI", "KT", "KU", "KB", "ST", "SR", "LA", "BB", "AC", "SU", "JA", "BE", "KR", "NB", "SG", "SN", "GO", "SA", "KS", "RI", "SS", "SB"]) ? 1 : 0),
		tips: "Papua menyumbang sebagian besar kasus nasional. Diagnosis wajib konfirmasi mikroskopis/RDT; terapi ACT (DHP) + primakuin (cek G6PD bila tersedia untuk radikal vivax). Pendatang/PPDS/internsip ke daerah endemis: kelambu berinsektisida, repelan; kemoprofilaksis doksisiklin 100 mg/hari (mulai 1–2 hari sebelum, sampai 4 minggu setelah) sesuai pedoman." },
	{ id: "dbd", name: "Demam berdarah dengue", legend: [["#f97316", "Endemis (seluruh provinsi)"], ["#dc2626", "Insiden sering tinggi"]],
		lv: (k) => (inS(k, ["BA", "KI", "KU", "JK", "JB", "KT", "YO"]) ? 3 : 2),
		tips: "Dengue endemis di seluruh provinsi; insiden per provinsi berubah setiap tahun (puncak musim hujan). Kenali fase kritis (hari 3–6 saat demam turun), pantau Ht & trombosit, cairan sesuai protokol, waspada tanda bahaya. Vaksin dengue tersedia untuk usia tertentu." },
	{ id: "filaria", name: "Filariasis (kaki gajah)", legend: [["#16a34a", "Kab/kota endemis sedikit / sudah lulus survei"], ["#f97316", "Banyak kab/kota endemis"], ["#dc2626", "Beban tinggi"]],
		lv: (k) => (inS(k, [...PAPUA, "NT"]) ? 3 : inS(k, ["JK", "YO", "BA"]) ? 0 : 2),
		tips: "Program eliminasi: POPM (pemberian obat pencegahan massal) DEC + albendazol tahunan di kab/kota endemis. Diagnosis: mikrofilaria darah jari malam hari (22.00–02.00) atau tes cepat antigen/antibodi. Tata laksana limfedema: higiene kaki, perawatan luka, elevasi." },
	{ id: "kusta", name: "Kusta", legend: [["#16a34a", "Sudah eliminasi tingkat provinsi (< 1/10.000)"], ["#dc2626", "Belum eliminasi tingkat provinsi"]],
		lv: (k) => (inS(k, ["SA", "GO", "MA", "MU", "PB", "PA", "PD", "PT", "PP", "PS"]) ? 3 : 0),
		tips: "Jumlah kasus absolut terbanyak di Jawa (Jatim, Jabar, Jateng), tetapi prevalensi tertinggi di Indonesia timur. Curigai pada bercak mati rasa/penebalan saraf; diagnosis klinis + BTA kerokan. MDT PB/MB sesuai pedoman; kemoprofilaksis rifampisin dosis tunggal bagi kontak (program)." },
	{ id: "rabies", name: "Rabies", legend: [["#16a34a", "Provinsi bebas rabies"], ["#dc2626", "Endemis rabies"]],
		lv: (k) => (inS(k, ["KR", "BB", "JK", "JT", "YO", "JI", ...PAPUA]) ? 0 : 3),
		tips: "Gigitan hewan penular rabies (anjing, kucing, kera) di daerah endemis: cuci luka 15 menit dengan sabun & air mengalir, VAR (vaksin anti rabies) ± SAR untuk luka risiko tinggi (kepala-leher, jari, luka multipel, dalam). Status bebas rabies dapat berubah bila ada kasus impor — cek dinkes setempat." },
	{ id: "schisto", name: "Schistosomiasis", legend: [["#16a34a", "Tidak endemis"], ["#dc2626", "Endemis (fokus)"]],
		lv: (k) => (k === "ST" ? 3 : 0),
		tips: "Satu-satunya daerah endemis di Indonesia: dataran tinggi Lindu, Napu, dan Bada — Sulawesi Tengah (S. japonicum, keong Oncomelania hupensis lindoensis). Diagnosis telur di tinja (Kato-Katz); terapi praziquantel 60 mg/kg dibagi 2 dosis dalam 1 hari; POPM rutin." },
];
const LVC = (d: Dz, lv: Lv) => { const l = d.legend; return lv === 0 ? l[0][0] : lv === 3 ? l[l.length - 1][0] : l[Math.min(lv, l.length - 1)][0]; };
function peta(hub: HubView, el: HTMLElement) {
	const s = store(hub, "endemis", () => ({ dz: "malaria", prov: "" }));
	const d = DZ.find((x) => x.id === s.dz) ?? DZ[0];
	const c = card(el, { title: "Pilih penyakit", icon: "map" });
	seg(c, DZ.map((x) => [x.id, x.name] as [string, string]), s.dz, (v) => { s.dz = v; hub.renderPage(); });
	const m = card(el, { title: `Peta ${d.name}`, icon: "map", sub: "Peta skematis per provinsi — ketuk provinsi untuk detail" });
	const grid = m.createDiv("mp-endemis-grid");
	for (const [k, name, col, row] of PROV) {
		const t = grid.createDiv({ cls: "mp-endemis-t" + (s.prov === k ? " is-on" : ""), text: k, attr: { title: name } });
		t.style.gridColumn = String(col + 1); t.style.gridRow = String(row + 1); t.style.background = LVC(d, d.lv(k));
		t.onclick = () => { s.prov = k; hub.renderPage(); };
	}
	const lg = m.createDiv("mp-endemis-lg"); for (const [col, l] of d.legend) { const i = lg.createDiv("mp-endemis-lgi"); i.createSpan({ cls: "mp-endemis-sw" }).style.background = col; i.createSpan({ text: l }); }
	if (s.prov) {
		const p = PROV.find((x) => x[0] === s.prov)!;
		const k = card(el, { title: p[1], icon: "map-pin" });
		table(k, ["Penyakit", "Status"], DZ.map((z) => { const lv = z.lv(p[0]); const lab = lv === 0 ? z.legend[0][1] : lv === 3 ? z.legend[z.legend.length - 1][1] : z.legend[Math.min(lv, z.legend.length - 1)][1]; return [z.name, lab]; }));
	}
	alertBox(el, "blue", `Catatan klinis — ${d.name}`, [d.tips]);
	const lst = card(el, { title: "Daftar per wilayah", icon: "list" });
	const groups: [string, string[]][] = [["Sumatera", ["AC", "SU", "SB", "RI", "KR", "JA", "BE", "SS", "BB", "LA"]], ["Jawa–Bali–Nusa Tenggara", ["BT", "JK", "JB", "JT", "YO", "JI", "BA", "NB", "NT"]], ["Kalimantan", ["KB", "KT", "KS", "KI", "KU"]], ["Sulawesi", ["SA", "GO", "ST", "SR", "SN", "SG"]], ["Maluku–Papua", ["MU", "MA", ...PAPUA]]];
	for (const [g, ks] of groups) { lst.createDiv({ cls: "mp-k-label", text: g }); const r = lst.createDiv("mp-endemis-chips"); for (const k of ks) { const p = PROV.find((x) => x[0] === k)!; const ch = r.createSpan({ cls: "mp-endemis-chip", text: p[1] }); ch.style.borderLeftColor = LVC(d, d.lv(k)); ch.onclick = () => { s.prov = k; hub.renderPage(); }; } }
	note(el, "Klasifikasi bersifat ringkasan kualitatif tingkat provinsi dari laporan program Kemenkes (± 2022–2024); status endemis berbeda antar kabupaten/kota dan berubah dari tahun ke tahun. Untuk keputusan program/profilaksis, gunakan data dinas kesehatan setempat terbaru.", "amber");
}
export function renderEndemis(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "endemis", icon: "map", title: "Peta penyakit endemis Indonesia", sub: "Malaria, DBD, filariasis, kusta, rabies & schistosomiasis per provinsi — bekal internsip dan penugasan ke daerah", color: "#b45309", tabs: [["peta", "Peta", "map", peta]] });
}
void md;
