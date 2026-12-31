/**
 * MedPro 2.2 — Pencegahan & kesehatan masyarakat: imunisasi kejar (catch-up), vaksinasi dewasa & perjalanan, skrining kanker,
 * epidemiologi & KLB, kesehatan kerja.
 * Rujukan: Permenkes 12/2017 & SE Imunisasi Rutin Kemenkes 2023–2024; Jadwal Imunisasi IDAI 2024 (termasuk tabel kejar);
 * Jadwal Imunisasi Dewasa PAPDI/Satgas Imunisasi Dewasa 2023; WHO International Travel & Health; KMK 34/2015 & Permenkes 29/2017
 * (deteksi dini kanker payudara & leher rahim); ACG/USPSTF kolorektal 2021; Permenkes 1501/2010 & Pedoman PE-KLB Kemenkes;
 * PMK 56/2016 Penyakit Akibat Kerja; Permenaker 5/2018 (NAB kebisingan 85 dBA/8 jam); NIOSH 1998.
 */
import { ambilTab } from "./f9/galeri";
import { linimasaVaksin } from "./f9/vaksin9";
import type { HubView } from "./hub-view";
import { lengkap, belumHasil, btn, card, fmtN, result, store, table, tgl } from "./kit";
import { md, numIn, refPage } from "./f-ref";
import { copyText } from "./medis";

// ================================================================== IMUNISASI KEJAR
interface VRec { n: number; last: string }
interface CU { dob: string; v: Record<string, VRec> }
const DAY = 864e5;
const VAX: { id: string; t: string; max: (am: number) => number; minAge: number; gap: (i: number, am: number) => number; note?: (am: number) => string; until?: number }[] = [
	{ id: "bcg", t: "BCG", max: (am) => (am < 12 ? 1 : 0), minAge: 0, gap: () => 0, note: (am) => (am >= 3 ? "Usia ≥ 3 bulan: uji tuberkulin dulu (IDAI); ≥ 12 bulan tidak rutin" : "") },
	{ id: "dpt", t: "DPT-HB-Hib", max: (am) => (am >= 84 ? 0 : am >= 18 ? 4 : 3), minAge: 1.5, gap: (i) => (i === 3 ? 6 : 1), note: (am) => (am >= 84 ? "Usia ≥ 7 tahun: gunakan Td (3 dosis: 0, 1, 7–13 bulan)" : "Dosis ke-4 (lanjutan) usia ≥ 18 bulan, ≥ 6 bulan setelah dosis ke-3") },
	{ id: "polio", t: "Polio tetes (bOPV)", max: (am) => (am < 60 ? 4 : 0), minAge: 0, gap: () => 1 },
	{ id: "ipv", t: "Polio suntik (IPV)", max: (am) => (am < 60 ? 2 : 0), minAge: 4, gap: () => 1, note: () => "Jadwal program: 4 & 9 bulan" },
	{ id: "pcv", t: "PCV (pneumokokus)", max: (am) => (am < 7 ? 3 : am < 12 ? 3 : am < 24 ? 2 : am < 60 ? 1 : 0), minAge: 1.5, gap: (i, am) => (am >= 12 ? 2 : i === 2 ? 2 : 1), note: (am) => (am < 12 ? "Dosis terakhir (booster) usia ≥ 12 bulan" : am < 24 ? "Usia 12–23 bulan: 2 dosis selang ≥ 8 minggu" : am < 60 ? "Usia 24–59 bulan: 1 dosis" : "≥ 5 tahun sehat: tidak perlu") },
	{ id: "rota", t: "Rotavirus", max: (am) => (am <= 8 ? 3 : 0), minAge: 1.5, gap: () => 1, until: 8, note: () => "Dosis pertama paling lambat 15 minggu (± 3½ bulan), seluruh dosis selesai sebelum 8 bulan" },
	{ id: "mr", t: "Campak-Rubela (MR)", max: (am) => (am >= 18 ? 2 : am >= 9 ? 2 : 0), minAge: 9, gap: (i, am) => (am >= 18 ? 1 : 9), note: () => "Dosis 1 usia 9 bulan, dosis 2 usia 18 bulan (kejar: selang ≥ 4 minggu)" },
	{ id: "hpv", t: "HPV (perempuan)", max: (am) => (am >= 108 && am < 180 ? 2 : am >= 180 && am < 540 ? 3 : 0), minAge: 108, gap: (i, am) => (am < 180 ? 6 : i === 1 ? 1 : 5), note: () => "Program BIAS kelas 5 & 6 SD; 9–14 th: 2 dosis (0, 6–12 bulan); ≥ 15 th: 3 dosis (0, 1–2, 6 bulan)" },
];
function catchup(hub: HubView, el: HTMLElement) {
	const s = store<CU>(hub, "catchup", () => ({ dob: "", v: {} }));
	const c = card(el, { title: "Data anak", icon: "baby" });
	const f = c.createDiv("mp-k-field"); f.createEl("label", { cls: "mp-k-label", text: "Tanggal lahir" }); const di = f.createDiv("mp-k-inbox").createEl("input", { cls: "mp-k-in", type: "date" }); di.value = s.dob; di.onchange = () => { s.dob = di.value; hub.plugin.requestSave(); hub.renderPage(); };
	if (!s.dob) { c.createDiv({ cls: "mp-k-muted", text: "Isi tanggal lahir untuk menyusun jadwal kejar." }); return; }
	const dob = new Date(s.dob).getTime(); const now = Date.now(); const am = (now - dob) / (30.44 * DAY);
	c.createDiv({ cls: "mp-strong", text: `Usia ${Math.floor(am / 12)} tahun ${Math.floor(am % 12)} bulan` });
	const tb = card(el, { title: "Riwayat imunisasi (dari buku KIA)", icon: "book-open" });
	const rows: (string | number)[][] = [];
	for (const v of VAX) {
		const r = (s.v[v.id] ??= { n: 0, last: "" });
		const row = tb.createDiv("mp-ref-row"); row.createDiv({ cls: "mp-ref-il", text: v.t }).style.minWidth = "160px";
		numIn(row, "Dosis diterima", r.n, (x) => { r.n = isFinite(x) ? Math.max(0, Math.round(x)) : 0; hub.plugin.requestSave(); }, "", "110px");
		const f2 = row.createDiv("mp-k-field"); f2.createEl("label", { cls: "mp-k-label", text: "Tanggal dosis terakhir" }); const li = f2.createDiv("mp-k-inbox").createEl("input", { cls: "mp-k-in", type: "date" }); li.value = r.last; li.onchange = () => { r.last = li.value; hub.plugin.requestSave(); };
		const need = v.max(am);
		if (v.until && am > v.until && r.n < 3) { rows.push([v.t, `${r.n}`, "—", "Lewat batas usia — tidak diberikan", v.note?.(am) ?? ""]); continue; }
		if (r.n >= need) { rows.push([v.t, `${r.n}`, "Lengkap", "—", v.note?.(am) ?? ""]); continue; }
		const minDate = dob + v.minAge * 30.44 * DAY; const last = r.last ? new Date(r.last).getTime() : 0; const gapM = r.n ? v.gap(r.n, am) : 0;
		let due = Math.max(now, minDate, last ? last + gapM * 30.44 * DAY : 0);
		if (v.id === "dpt" && r.n === 3) due = Math.max(due, dob + 18 * 30.44 * DAY);
		if (v.id === "pcv" && am < 12 && r.n === 2) due = Math.max(due, dob + 12 * 30.44 * DAY);
		if (v.id === "mr" && am < 18 && r.n === 1) due = Math.max(due, dob + 18 * 30.44 * DAY);
		rows.push([v.t, `${r.n}/${need}`, due <= now + DAY ? "SEKARANG" : tgl(due), `${need - r.n} dosis lagi`, v.note?.(am) ?? ""]);
	}
	btn(tb, "Susun jadwal kejar", "calendar-check", () => hub.renderPage(), "primary");
	const res = card(el, { title: "Jadwal kejar", icon: "calendar" });
	table(res, ["Vaksin", "Status", "Berikutnya", "Sisa", "Catatan"], rows);
	const txt = rows.filter((r) => r[2] !== "Lengkap" && r[2] !== "—").map((r) => `- ${r[0]}: ${r[2]} (${r[3]})`).join("\n");
	btn(res, "Salin jadwal", "copy", () => copyText(`Jadwal imunisasi kejar (usia ${Math.floor(am / 12)} th ${Math.floor(am % 12)} bln):\n${txt}`), "soft");
	md(el, `> Prinsip kejar (IDAI): tidak perlu mengulang dari awal bila jadwal terlambat — lanjutkan dosis berikutnya. Beberapa vaksin boleh diberikan bersamaan di lokasi berbeda. Selang minimal antar dosis yang sama umumnya 4 minggu; vaksin hidup berbeda (MR, varisela) bila tidak bersamaan diberi jarak ≥ 4 minggu. Verifikasi dengan jadwal IDAI terbaru.`);
}
const DEWASA = `## Vaksinasi dewasa (Satgas Imunisasi Dewasa PAPDI 2023)
| Vaksin | Siapa | Jadwal |
| Influenza | Semua dewasa, terutama lansia, hamil, penyakit kronik, tenaga kesehatan | 1× setiap tahun |
| Pneumokokus (PCV13/15/20, PPSV23) | ≥ 60–65 th, penyakit kronik, imunokompromais | PCV lalu PPSV23 ≥ 1 tahun kemudian (atau PCV20 tunggal) |
| Hepatitis B | Anti-HBs negatif: tenaga kesehatan, pasangan pengidap, dialisis | 0, 1, 6 bulan; cek anti-HBs 1–2 bulan setelah dosis 3 (tenaga kesehatan) |
| Td / Tdap | Semua dewasa | Booster tiap 10 tahun; Tdap tiap kehamilan (27–36 minggu) |
| HPV | Perempuan & laki-laki 9–26 th (hingga 45 th diskusi) | 3 dosis (0, 1–2, 6 bulan) bila mulai ≥ 15 th |
| Varisela | Belum pernah cacar air & bukan hamil | 2 dosis selang 4–8 minggu |
| MMR | Belum imun, bukan hamil | 1–2 dosis selang 4 minggu |
| Zoster rekombinan | ≥ 50 th | 2 dosis selang 2–6 bulan |
| Tifoid | Pengolah makanan, perjalanan endemis | Polisakarida Vi tiap 3 tahun |
| Hepatitis A | Risiko, perjalanan, penyakit hati kronik | 2 dosis selang 6–12 bulan |
## Kedokteran perjalanan
| Tujuan / situasi | Rekomendasi |
| Umrah & haji (Arab Saudi) | Meningokokus kuadrivalen (ACWY) wajib ≥ 10 hari sebelum berangkat (masa berlaku sesuai jenis vaksin, umumnya 3–5 tahun); influenza; pertimbangkan pneumokokus untuk lansia |
| Afrika sub-Sahara / Amerika Selatan tertentu | Demam kuning (sertifikat ICV, berlaku seumur hidup), ≥ 10 hari sebelum berangkat |
| Daerah endemis malaria | Profilaksis: doksisiklin 100 mg/hari mulai 1–2 hari sebelum hingga 4 minggu setelah kembali, atau atovakuon-proguanil (1 hari sebelum–7 hari setelah); kelambu & repelen DEET |
| Daerah polio aktif | Booster IPV dalam 12 bulan terakhir bila tinggal > 4 minggu |
| Rabies (risiko tinggi, akses jauh) | PrEP rabies 2 dosis (hari 0 & 7) |
| Diare pelancong | Makanan matang, air kemasan; oralit; azitromisin 1 g dosis tunggal bila disentri/berat |
> Ibu hamil: vaksin hidup (MMR, varisela, demam kuning — kecuali risiko sangat tinggi) dikontraindikasikan; Td/Tdap, influenza, hepatitis B aman.`;
const KANKER = `## Kanker leher rahim (IVA/papsmear/HPV DNA)
| Aspek | Ringkasan |
| Sasaran | Perempuan 30–69 tahun (atau sudah pernah berhubungan seksual) |
| Metode | IVA (inspeksi visual asam asetat 3–5%) tiap 5 tahun; papsmear tiap 3 tahun; tes HPV DNA tiap 5 tahun (program nasional bertahap) |
| IVA positif | Plak putih tebal berbatas tegas (acetowhite) di zona transformasi → krioterapi/termoablasi (see & treat) bila lesi memenuhi syarat |
| Rujuk | Lesi > 75% serviks, meluas ke dinding vagina/kanal, curiga kanker (massa, perdarahan kontak) |
## Kanker payudara (SADARI & SADANIS)
- SADARI tiap bulan hari ke-7–10 sejak haid pertama (menopause: tanggal tetap)
- SADANIS oleh tenaga kesehatan: perempuan 30–50 tahun minimal tiap 3–5 tahun
- Mamografi tiap 1–2 tahun mulai 40–50 tahun (lebih awal bila risiko tinggi: BRCA, riwayat keluarga derajat 1)
!! Rujuk segera :: Benjolan keras tidak nyeri terfiksir, kulit jeruk (peau d'orange), retraksi puting, keluar darah dari puting, benjolan aksila
## Kanker kolorektal
- Risiko rata-rata: mulai 45–50 tahun — FIT (tes darah samar feses imunokimia) tiap tahun, atau kolonoskopi tiap 10 tahun
- Risiko tinggi (keluarga derajat 1 < 60 th, polip adenoma, IBD): kolonoskopi lebih awal & lebih sering
!! Tanda bahaya :: Perubahan pola BAB > 6 minggu, darah dalam tinja, anemia defisiensi besi pada laki-laki/pascamenopause, BB turun, massa abdomen/rektal
## Kanker lain
| Kanker | Skrining / deteksi dini |
| Paru | CT dosis rendah tahunan: usia 50–80, ≥ 20 pack-years, masih merokok/berhenti < 15 tahun |
| Hati | USG ± AFP tiap 6 bulan pada sirosis & hepatitis B kronik |
| Nasofaring | Gejala: hidung tersumbat sepihak, epistaksis berulang, benjolan leher, telinga penuh → rujuk THT (endemis di Indonesia) |
| Anak (retinoblastoma, leukemia) | Leukokoria ("mata kucing"), pucat-memar-demam berkepanjangan → rujuk segera |
| Prostat | PSA bukan skrining rutin; diskusi keputusan bersama usia 55–69 th |`;
// ================================================================== EPIDEMIOLOGI & KLB
function epid(hub: HubView, el: HTMLElement) {
	const s = store<{ cases: number; pop: number; deaths: number; dates: string }>(hub, "epid", () => ({ cases: 24, pop: 300, deaths: 1, dates: "" }));
	const c = card(el, { title: "Ukuran frekuensi", icon: "percent" }); const r = c.createDiv("mp-ref-row"); const out = c.createDiv();
	numIn(r, "Kasus", s.cases, (v) => { s.cases = v; u(); }, "orang"); numIn(r, "Populasi berisiko", s.pop, (v) => { s.pop = v; u(); }, "orang"); numIn(r, "Meninggal", s.deaths, (v) => { s.deaths = v; u(); }, "orang");
	const u = () => { out.empty(); hub.plugin.requestSave(); if (!lengkap(s.cases, s.pop, s.deaths) || s.pop <= 0) { belumHasil(out, "Ukuran frekuensi", "Isi jumlah kasus, populasi berisiko, dan yang meninggal"); return; } result(out, { label: "Attack rate", value: fmtN((s.cases / s.pop) * 100, 1), unit: "%", sub: `${s.cases} kasus dari ${s.pop} orang berisiko` }); result(out, { label: "Case fatality rate", value: fmtN((s.deaths / Math.max(1, s.cases)) * 100, 1), unit: "%" }); };
	u();
	const k = card(el, { title: "Kurva epidemi dari tanggal mulai sakit", icon: "bar-chart-3", sub: "Satu tanggal per baris (YYYY-MM-DD) atau dipisah koma" });
	const ta = k.createEl("textarea", { cls: "mp-k-in mp-k-ta", attr: { rows: "4", placeholder: "2026-11-02, 2026-11-03, 2026-11-03, …" } }); ta.value = s.dates;
	const chart = k.createDiv();
	const draw = () => {
		chart.empty(); s.dates = ta.value; hub.plugin.requestSave();
		const ds = ta.value.split(/[\s,;]+/).map((x) => x.trim()).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort(); if (!ds.length) return;
		const cnt = new Map<string, number>(); for (const d of ds) cnt.set(d, (cnt.get(d) ?? 0) + 1);
		const t0 = new Date(ds[0]).getTime(), t1 = new Date(ds[ds.length - 1]).getTime(); const days = Math.round((t1 - t0) / DAY) + 1;
		const max = Math.max(...cnt.values()); const NS = "http://www.w3.org/2000/svg"; const W = Math.max(300, days * 22), H = 160;
		const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H + 30}`); svg.setAttribute("class", "mp-epi-svg");
		for (let i = 0; i < days; i++) { const d = new Date(t0 + i * DAY).toISOString().slice(0, 10); const n = cnt.get(d) ?? 0; for (let j = 0; j < n; j++) { const rc = document.createElementNS(NS, "rect"); rc.setAttribute("x", String(i * 22 + 2)); rc.setAttribute("y", String(H - (j + 1) * (H / Math.max(max, 6)))); rc.setAttribute("width", "18"); rc.setAttribute("height", String(H / Math.max(max, 6) - 2)); rc.setAttribute("fill", "#dc2626"); svg.appendChild(rc); } if (i % Math.ceil(days / 12) === 0) { const tx = document.createElementNS(NS, "text"); tx.setAttribute("x", String(i * 22 + 2)); tx.setAttribute("y", String(H + 16)); tx.setAttribute("font-size", "10"); tx.textContent = d.slice(5); svg.appendChild(tx); } }
		chart.appendChild(svg);
		const peakDay = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0];
		chart.createDiv({ cls: "mp-k-muted", text: `${ds.length} kasus · ${days} hari · puncak ${peakDay[0]} (${peakDay[1]} kasus). Satu puncak tajam = sumber bersama titik (point source); bertahap/bergelombang = propagasi orang-ke-orang.` });
	};
	ta.oninput = draw; draw();
	const w = card(el, { title: "Laporan W1 (KLB dalam 24 jam)", icon: "file-text" });
	const txt = () => `LAPORAN KEJADIAN LUAR BIASA (W1)\nPuskesmas/Fasyankes: ........\nTanggal laporan: ${new Date().toLocaleDateString("id-ID")}\nPenyakit/dugaan: ........\nLokasi (desa/kecamatan): ........\nTanggal mulai sakit kasus pertama: ${s.dates.split(/[\s,;]+/).filter(Boolean).sort()[0] ?? "........"}\nJumlah kasus: ${s.cases}  · Meninggal: ${s.deaths}\nPopulasi berisiko: ${s.pop} · Attack rate: ${fmtN((s.cases / s.pop) * 100, 1)}% · CFR: ${fmtN((s.deaths / Math.max(1, s.cases)) * 100, 1)}%\nGejala utama: ........\nTindakan yang sudah dilakukan: ........\nPelapor: ........`;
	btn(w, "Salin draf W1", "copy", () => copyText(txt()), "primary");
	const w2 = card(el, { title: "Laporan W2 (mingguan, SKDR)", icon: "calendar-range" });
	w2.createEl("p", { cls: "mp-ref-p", text: "Laporan mingguan penyakit potensial KLB (Sistem Kewaspadaan Dini & Respons) dikirim setiap minggu, termasuk bila nihil. Isi jumlah kasus per penyakit untuk minggu epidemiologi berjalan." });
	const W2 = ["Diare akut", "Disentri", "Suspek tifoid", "Sindrom jaundis akut", "Suspek demam dengue", "Suspek chikungunya", "Pneumonia", "ILI (influenza-like illness)", "Suspek campak", "Suspek difteri", "Suspek pertusis", "AFP (lumpuh layuh akut)", "Gigitan hewan penular rabies", "Suspek antraks", "Suspek leptospirosis", "Suspek malaria konfirmasi", "Kluster penyakit tidak lazim"];
	const W2v: Record<string, string> = {};
	const g2 = w2.createDiv("mp-ref-w2");
	for (const k of W2) { const r2 = g2.createDiv("mp-ref-w2r"); r2.createSpan({ text: k }); const i2 = r2.createEl("input", { type: "number", cls: "mp-k-in mp-ref-w2i", attr: { min: "0", placeholder: "0" } }); i2.oninput = () => (W2v[k] = i2.value); }
	const wk = () => { const d = new Date(); const j1 = new Date(d.getFullYear(), 0, 1); return Math.ceil(((+d - +j1) / 864e5 + j1.getDay() + 1) / 7); };
	btn(w2, "Salin draf W2", "copy", () => copyText(`LAPORAN MINGGUAN W2 (SKDR)\nFasyankes: ........\nMinggu epidemiologi ke-${wk()} tahun ${new Date().getFullYear()}\n\n${W2.map((k) => `${k}: ${W2v[k] || 0}`).join("\n")}\n\nKeterangan: ........\nPetugas: ........`), "soft");
	md(el, `## Langkah penyelidikan epidemiologi KLB
1. Persiapan lapangan :: Tim, logistik, formulir, APD, bahan sampel.
2. Pastikan diagnosis :: Gejala, pemeriksaan lab (ambil spesimen sebelum terapi bila mungkin).
3. Pastikan KLB :: Bandingkan dengan data minggu/bulan/tahun sebelumnya (kriteria Permenkes 1501/2010: kasus baru penyakit yang tidak ada sebelumnya, kenaikan 2× atau lebih, CFR naik ≥ 50%, dll.).
4. Definisi kasus :: Suspek, probabel, konfirmasi berdasar orang-tempat-waktu.
5. Cari kasus & deskripsi epidemiologi :: Line list, kurva epidemi, peta spot, attack rate per kelompok.
6. Rumuskan & uji hipotesis :: Studi kasus-kontrol/kohort retrospektif (mis. keracunan makanan: food-specific attack rate, relative risk).
7. Penanggulangan & pencegahan :: Langsung sejak awal: isolasi, pengobatan, imunisasi, sanitasi, edukasi.
8. Laporan W1 ≤ 24 jam, laporan akhir & surveilans ketat :: Pantau sampai 2× masa inkubasi terpanjang tanpa kasus baru.
## Penyakit potensial KLB yang wajib dilaporkan (contoh)
- Diare akut/kolera, DBD, campak, difteri, polio/AFP, pertusis, rabies, antraks, leptospirosis, keracunan pangan, hepatitis A, chikungunya, malaria, flu burung/penyakit infeksi emerging`);
}
// ================================================================== KESEHATAN KERJA
function kerja(hub: HubView, el: HTMLElement) {
	const s = store<{ db: number; h: number }>(hub, "bising", () => ({ db: 91, h: 8 }));
	const c = card(el, { title: "Paparan kebisingan (NAB 85 dBA/8 jam, exchange rate 3 dB)", icon: "volume-2" }); const r = c.createDiv("mp-ref-row"); const out = c.createDiv();
	numIn(r, "Tingkat bising", s.db, (v) => { s.db = v; u(); }, "dBA"); numIn(r, "Lama paparan", s.h, (v) => { s.h = v; u(); }, "jam/hari");
	const u = () => { out.empty(); hub.plugin.requestSave(); const T = 8 / Math.pow(2, (s.db - 85) / 3); const dose = (s.h / T) * 100; result(out, { label: "Waktu paparan yang diizinkan", value: T >= 1 ? fmtN(T, 1) : fmtN(T * 60, 0), unit: T >= 1 ? "jam/hari" : "menit/hari" }); result(out, { label: "Dosis kebisingan", value: fmtN(dose, 0), unit: "%", sub: dose > 100 ? "Melebihi NAB — wajib pengendalian (teknis, administratif, APT: earplug/earmuff), audiometri berkala" : "Di bawah NAB", tone: dose > 100 ? "red" : dose > 50 ? "amber" : "green", big: true }); };
	u();
	md(el, `## Diagnosis penyakit akibat kerja (PAK) — 7 langkah
1. Diagnosis klinis :: Anamnesis, pemeriksaan, penunjang.
2. Pajanan di tempat kerja :: Fisik (bising, getaran, radiasi, panas), kimia, biologi, ergonomi, psikososial — jenis pekerjaan & proses kerja.
3. Hubungan pajanan dengan penyakit :: Bukti ilmiah (literatur, daftar PAK PMK 56/2016).
4. Besar pajanan cukup :: Kadar, lama, frekuensi, APD; hasil pengukuran lingkungan kerja.
5. Peran faktor individu :: Riwayat penyakit, genetik, kebiasaan (merokok).
6. Faktor lain di luar pekerjaan :: Hobi, pajanan di rumah, pekerjaan sampingan.
7. Kesimpulan :: PAK / diperberat pekerjaan / bukan PAK → pelaporan & klaim BPJS Ketenagakerjaan.
## Surat keterangan laik
| Jenis | Yang dinilai |
| Laik kerja (pra-kerja/berkala) | Anamnesis riwayat kerja, pemeriksaan fisik lengkap, visus & buta warna, audiometri/spirometri sesuai pajanan, lab dasar; kesimpulan: laik / laik dengan catatan / tidak laik sementara / tidak laik |
| Laik terbang (penumpang) | Kontraindikasi: pneumotoraks < 2–3 minggu, operasi perut/mata/otak baru, IMA < 2–3 minggu, anemia berat (Hb < 8), hamil > 36 minggu (tunggal) / > 32 (kembar), infeksi menular aktif; kebutuhan O₂ (SpO₂ < 92% udara ruang) |
| Laik menyelam | Kontraindikasi: epilepsi, asma tidak terkontrol/bullae, pneumotoraks spontan, penyakit jantung sianotik, perforasi membran timpani, hamil; pemeriksaan telinga (Valsalva), spirometri, rontgen toraks |
## Pencegahan
- Hierarki pengendalian: eliminasi → substitusi → rekayasa teknik → administratif → APD
- Pemeriksaan kesehatan pra-kerja, berkala, khusus, dan purna-kerja
- Ergonomi kerja duduk/komputer: aturan 20-20-20 untuk mata (tiap 20 menit, lihat 20 kaki/6 m, selama 20 detik), istirahat peregangan tiap jam`);
}

export function renderVaksin(hub: HubView, el: HTMLElement) { const t9 = ambilTab(hub, "mvaksin"), rt = store<Record<string, string>>(hub, "reftab", () => ({})); if (t9) rt.vaksin = t9; else rt.vaksin ??= "kejar"; refPage(hub, el, { key: "vaksin", icon: "syringe", title: "Imunisasi kejar & vaksin dewasa", sub: "Jadwal susulan otomatis dari riwayat buku KIA, vaksinasi dewasa, umrah/haji & kedokteran perjalanan", color: "#16a34a", tabs: [["linimasa", "Linimasa vaksin", "gantt-chart", linimasaVaksin], ["kejar", "Imunisasi kejar anak", "calendar-check", catchup], ["dewasa", "Dewasa & perjalanan", "plane", DEWASA]] }); }
export function renderSkrining(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "skrining", icon: "scan-search", title: "Skrining kanker", sub: "IVA/papsmear/HPV, SADARI & SADANIS, kolorektal (FIT), paru, hati, nasofaring, tanda bahaya & alur rujukan", color: "#be185d", tabs: [["kanker", "Skrining", "scan-search", KANKER]] }); }
export function renderEpid(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "epid", icon: "trending-up", title: "Epidemiologi & KLB", sub: "Attack rate & CFR, kurva epidemi dari tanggal sakit, langkah penyelidikan KLB, draf laporan W1", color: "#ea580c", tabs: [["epid", "KLB", "trending-up", epid]] }); }
export function renderKerja(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "kerja", icon: "hard-hat", title: "Kesehatan kerja", sub: "Kalkulator paparan bising, 7 langkah diagnosis penyakit akibat kerja, surat laik kerja/terbang/menyelam", color: "#ca8a04", tabs: [["kerja", "Kesehatan kerja", "hard-hat", kerja]] }); }
export const _g3 = { VAX };

