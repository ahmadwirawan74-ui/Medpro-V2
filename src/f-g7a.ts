/**
 * MedPro 2.3 — Modul klinis A: durasi tabung oksigen, dermatoskopi (ABCD/TDS & 7-point), kedokteran olahraga,
 * usia koreksi bayi prematur, checklist keselamatan bedah WHO (PDF), dan komunikasi kabar buruk (SPIKES) & surat empati.
 * Rujukan: WHO Surgical Safety Checklist (2009); Stolz W. ABCD rule of dermatoscopy (1994); Argenziano G. 7-point checklist
 * (1998, revisi 2011); ACSM's Guidelines for Exercise Testing & Prescription 11th ed. (2021); PAR-Q+ (2023);
 * Consensus statement on concussion in sport — Amsterdam 2022 (SCAT6); AAP — Age terminology during the perinatal period
 * (2004/2014); Baile WF et al. SPIKES (Oncologist 2000); prinsip open disclosure (Canadian Patient Safety Institute 2011).
 */
import type { HubView } from "./hub-view";
import { lengkap, belumHasil, isoDay, alertBox, btn, card, copy, fmtN, note, pdfBuild, pdfSave, result, seg, select, store, table, text, toggle } from "./kit";
import { md, numIn, refPage, scoreCalc } from "./f-ref";
import { docName } from "./f-common";
import { med } from "./medis";
import { tanya } from "./ui/ds";

// ================================================================== TABUNG OKSIGEN
const O2 = { mode: "bar" as "bar" | "psi" | "us", cap: 1000, full: 150, now: 120, res: 10, flow: 5, uscyl: "E", trip: 60 };
const USF: Record<string, number> = { D: 0.16, E: 0.28, M: 1.56, G: 2.41, H: 3.14, K: 3.14 };
function o2Calc(hub: HubView, el: HTMLElement) {
	const s = store(hub, "o2tank", () => ({ ...O2 }));
	const c = card(el, { title: "Hitung durasi tabung", icon: "timer" });
	seg(c, [["bar", "Tabung lokal (m³ · bar)"], ["psi", "Tabung lokal (m³ · psi)"], ["us", "Tabung tipe D/E/M (psi)"]], s.mode, (v) => { s.mode = v; hub.renderPage(); });
	const r = c.createDiv("mp-k-row");
	const out = el.createDiv();
	const draw = () => {
		out.empty();
		if (!lengkap(s.now, s.res, s.flow, s.trip, ...(s.mode === "us" ? [] : [s.full])) || s.flow <= 0 || (s.mode !== "us" && s.full <= 0)) { belumHasil(card(out, { title: "Hasil", icon: "gauge" }), "Perkiraan lama pemakaian", "Isi tekanan tabung, sisa aman, aliran, dan lama perjalanan", true); return; }
		let L = 0; // liter tersedia (dikurangi sisa aman)
		if (s.mode === "us") { const psiNow = s.now, psiRes = Math.max(200, s.res); L = Math.max(0, psiNow - psiRes) * USF[s.uscyl]; }
		else { const full = s.full, now = s.now, res = s.res; L = full > 0 ? Math.max(0, now - res) / full * s.cap : 0; }
		const min = s.flow > 0 ? L / s.flow : 0; const safe = min * 0.8;
		const k = card(out, { title: "Hasil", icon: "gauge", tone: safe < s.trip ? "red" : safe < s.trip * 1.5 ? "amber" : "green" });
		result(k, { label: "Perkiraan lama pemakaian", value: min >= 60 ? `${Math.floor(min / 60)} j ${Math.round(min % 60)} mnt` : `${Math.round(min)} menit`, sub: `${fmtN(L, 0)} L O₂ tersedia ÷ ${s.flow} L/menit`, tone: "blue", big: true });
		result(k, { label: "Dengan margin aman 20%", value: `${Math.round(safe)} menit`, tone: safe < s.trip ? "red" : "green" });
		const need = Math.ceil(s.trip * s.flow * 1.2);
		k.createDiv({ text: safe < s.trip ? `⚠️ Tidak cukup untuk perjalanan ${s.trip} menit — butuh ± ${need} L O₂ (termasuk cadangan 20%); bawa tabung tambahan.` : `✅ Cukup untuk perjalanan ${s.trip} menit (butuh ± ${need} L termasuk cadangan).` });
	};
	const N = (label: string, k: keyof typeof O2, unit: string, w = "130px") => numIn(r, label, s[k] as number, (v) => { (s as Record<string, unknown>)[k] = v; hub.plugin.requestSave(); draw(); }, unit, w);
	if (s.mode === "us") { select(r, "Tipe tabung", Object.keys(USF).map((k) => [k, `${k} (faktor ${USF[k]})`] as [string, string]), s.uscyl, (v) => { s.uscyl = v; draw(); }, { w: "150px" }); N("Tekanan sekarang", "now", "psi"); N("Sisa aman", "res", "psi"); }
	else {
		select(r, "Ukuran tabung", [["500", "0,5 m³ (± 500 L)"], ["1000", "1 m³ (± 1.000 L)"], ["1500", "1,5 m³"], ["2000", "2 m³"], ["6000", "6 m³ (besar)"]], String(s.cap), (v) => { s.cap = +v; draw(); }, { w: "180px" });
		N("Tekanan penuh", "full", s.mode); N("Tekanan sekarang", "now", s.mode); N("Sisa aman", "res", s.mode);
	}
	const r2 = c.createDiv("mp-k-row");
	numIn(r2, "Aliran O₂", s.flow, (v) => { s.flow = v; draw(); }, "L/mnt"); numIn(r2, "Lama perjalanan", s.trip, (v) => { s.trip = v; draw(); }, "menit");
	draw();
}
const O2REF = `## Rumus
- Tabung lokal: **liter tersedia = (tekanan sekarang − sisa aman) ÷ tekanan penuh × kapasitas gas**; durasi (menit) = liter ÷ aliran
- Tabung tipe D/E/M (AS): **durasi = (psi sekarang − 200) × faktor ÷ aliran**; faktor D 0,16 · E 0,28 · M 1,56 · G 2,41 · H/K 3,14
- Konversi: 1 bar ≈ 14,5 psi ≈ 1,02 kg/cm²; tabung penuh umumnya 150 bar (± 2.000–2.200 psi)
## Aliran tipikal per alat
| Alat | Aliran | FiO₂ perkiraan |
| Kanul nasal | 1–6 L/menit | 24–44% |
| Sungkup sederhana | 5–10 L/menit | 35–55% |
| Sungkup non-rebreathing | 10–15 L/menit | 60–90% |
| Bag-valve-mask (ventilasi) | 15 L/menit | ~100% dengan reservoir |
!! Keamanan tabung :: Tegak & terikat saat transport, jauhkan dari api/minyak (jangan pegang regulator dengan tangan berminyak), buka katup perlahan, ganti bila < 1/4 atau di bawah sisa aman
> Rujukan jauh: siapkan ≥ 1,5× kebutuhan perjalanan; mobil ambulans sering membawa 1 tabung besar + 1 portabel.`;
export function renderO2(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "o2", icon: "cylinder", title: "Durasi tabung oksigen", sub: "Berapa menit tabung bertahan pada aliran tertentu — untuk transport & rujukan", color: "#0284c7", tabs: [["hitung", "Kalkulator", "calculator", o2Calc], ["ref", "Rumus & alat", "book-open", O2REF]] });
}

// ================================================================== DERMATOSKOPI
function tds(hub: HubView, el: HTMLElement) {
	const s = store(hub, "derm-tds", () => ({ a: 0, b: 0, c: [] as string[], d: [] as string[] }));
	const COL = ["Putih", "Merah", "Cokelat muda", "Cokelat tua", "Biru-abu", "Hitam"]; const STR = ["Jaringan pigmen (network)", "Area tanpa struktur/homogen", "Titik (dots)", "Globul", "Garis bercabang/streaks"];
	const c = card(el, { title: "Aturan ABCD dermatoskopi (Stolz) — Total Dermoscopy Score", icon: "scan" });
	const out = el.createDiv();
	const draw = () => {
		out.empty();
		if (!lengkap(s.a, s.b) || !s.c.length || !s.d.length) { belumHasil(card(out, { title: "TDS", icon: "gauge" }), "Total Dermoscopy Score", !lengkap(s.a, s.b) ? "Isi jumlah segmen tepi (0 sampai 8)" : "Pilih warna dan struktur yang tampak. Setiap lesi punya paling sedikit satu", true); return; }
		const C = Math.max(1, s.c.length), D = Math.max(1, s.d.length);
		const v = s.a * 1.3 + s.b * 0.1 + C * 0.5 + D * 0.5;
		const tone = v > 5.45 ? "red" : v >= 4.75 ? "amber" : "green";
		const k = card(out, { title: "TDS", icon: "gauge", tone });
		result(k, { label: "Total Dermoscopy Score", value: fmtN(v, 2), sub: `A ${s.a}×1,3 + B ${s.b}×0,1 + C ${C}×0,5 + D ${D}×0,5`, tone, big: true });
		k.createDiv({ text: v > 5.45 ? "> 5,45: sangat dicurigai melanoma — rujuk untuk eksisi/biopsi" : v >= 4.75 ? "4,75–5,45: lesi mencurigakan — eksisi atau pemantauan ketat (foto dermatoskopi ulang 3 bulan)" : "< 4,75: kemungkinan jinak — tetap pantau perubahan (ABCDE klinis)" });
	};
	seg(c, [["0", "A: simetris"], ["1", "A: asimetris 1 sumbu"], ["2", "A: asimetris 2 sumbu"]], String(s.a), (v) => { s.a = +v; draw(); }, "Asimetri (bentuk, warna, struktur)");
	numIn(c, "B: jumlah segmen tepi terpotong tajam (0–8)", s.b, (v) => { s.b = Math.max(0, Math.min(8, Math.round(v))); draw(); }, "", "120px");
	c.createDiv({ cls: "mp-k-label", text: "C: warna yang tampak (1–6)" }); const cr = c.createDiv("mp-k-row"); for (const x of COL) toggle(cr, x, s.c.includes(x), (on) => { s.c = on ? [...s.c, x] : s.c.filter((y) => y !== x); draw(); });
	c.createDiv({ cls: "mp-k-label", text: "D: struktur diferensial (1–5)" }); const dr = c.createDiv("mp-k-row"); for (const x of STR) toggle(dr, x, s.d.includes(x), (on) => { s.d = on ? [...s.d, x] : s.d.filter((y) => y !== x); draw(); });
	draw();
}
function seven(hub: HubView, el: HTMLElement) {
	scoreCalc(hub, el, { id: "derm7", t: "7-point checklist (Argenziano)", sub: "Kriteria mayor 2 poin, minor 1 poin", items: [["Jaringan pigmen atipik (mayor)", 2], ["Blue-whitish veil (mayor)", 2], ["Pola vaskular atipik (mayor)", 2], ["Streaks tidak teratur", 1], ["Titik/globul tidak teratur", 1], ["Bercak (blotch) tidak teratur", 1], ["Struktur regresi", 1]], bands: [[0, "Skor < 3: kemungkinan jinak", "green", "Pantau; foto ulang bila ada perubahan"], [3, "Skor ≥ 3: curiga melanoma", "red", "Rujuk spesialis kulit untuk eksisi/biopsi"]] });
	md(el, `## ABCDE klinis (mata telanjang)
| Huruf | Tanda waspada |
| A | Asimetri |
| B | Batas tidak rata/bergerigi |
| C | Warna beragam (cokelat, hitam, merah, biru, putih) |
| D | Diameter > 6 mm |
| E | Evolusi: berubah ukuran/bentuk/warna, gatal, berdarah |
! Tanda "ugly duckling" :: Satu tahi lalat yang tampak berbeda dari tahi lalat lain pada orang yang sama patut dicurigai
## Lesi jinak yang sering mirip
- Keratosis seboroik: milia-like cyst, comedo-like opening, gambaran "menempel"
- Nevus biru: biru homogen tanpa struktur
- Hemangioma/angioma: lakuna merah-ungu berbatas tegas
- Dermatofibroma: jaringan pigmen halus di tepi + bercak putih di tengah; dimple sign (+)
- Karsinoma sel basal (non-melanositik): pembuluh arboriform, sarang ovoid biru-abu, ulserasi
> Skor dermatoskopi membantu, bukan pengganti histopatologi. Akral (telapak): pola paralel ridge mencurigakan melanoma akral — umum di Asia.`);
}
export function renderDermo(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "dermo", icon: "scan-search", title: "Dermatoskopi", sub: "Aturan ABCD (Total Dermoscopy Score) & 7-point checklist untuk membedakan lesi melanositik jinak vs ganas", color: "#a16207", tabs: [["abcd", "ABCD / TDS", "calculator", tds], ["7p", "7-point & ABCDE", "list-checks", seven]] });
}

// ================================================================== OLAHRAGA
function fitt(hub: HubView, el: HTMLElement) {
	const s = store(hub, "fitt", () => ({ age: 40, rest: 70, lo: 40, hi: 59, goal: "umum" as "umum" | "bb" | "dm" | "ht" }));
	const c = card(el, { title: "Zona denyut nadi latihan (Karvonen)", icon: "heart-pulse" });
	const r = c.createDiv("mp-k-row");
	const out = el.createDiv();
	const draw = () => {
		out.empty();
		if (!lengkap(s.age, s.rest, s.lo, s.hi)) { belumHasil(card(out, { title: "Target denyut", icon: "activity" }), "Zona latihan", "Isi usia, denyut istirahat, dan batas intensitas", true); return; }
		const mx = Math.round(208 - 0.7 * s.age), hrr = mx - s.rest;
		const z = (p: number) => Math.round(s.rest + hrr * p / 100);
		const k = card(out, { title: "Target denyut", icon: "activity" });
		result(k, { label: "Denyut maksimal (Tanaka)", value: `${mx}`, unit: "x/mnt", sub: `220 − usia = ${220 - s.age}` });
		result(k, { label: `Zona latihan ${s.lo}–${s.hi}% cadangan`, value: `${z(s.lo)}–${z(s.hi)}`, unit: "x/mnt", tone: "green", big: true });
		table(k, ["Intensitas", "% cadangan denyut", "Denyut", "Talk test"], [["Ringan", "30–39%", `${z(30)}–${z(39)}`, "Bisa bernyanyi"], ["Sedang", "40–59%", `${z(40)}–${z(59)}`, "Bisa bicara, tidak bisa bernyanyi"], ["Berat", "60–89%", `${z(60)}–${z(89)}`, "Sulit bicara lebih dari beberapa kata"]]);
		const G: Record<string, string[]> = {
			umum: ["F: aerobik 3–5×/minggu; kekuatan 2–3×/minggu (otot besar, tidak berturut-turut)", "I: sedang (40–59%) atau berat (60–89%)", "T: 150–300 menit/minggu sedang ATAU 75–150 menit berat; kekuatan 8–10 gerakan × 8–12 repetisi", "T: jalan cepat, bersepeda, renang, senam; + latihan kelenturan & keseimbangan (lansia)"],
			bb: ["F: 5–7×/minggu", "I: sedang", "T: mulai 150 menit/minggu → naikkan ke 250–300 menit/minggu untuk menurunkan & mempertahankan BB", "T: aerobik berbeban rendah (jalan, sepeda, renang) + latihan kekuatan; dikombinasikan defisit kalori 500–750 kkal/hari"],
			dm: ["F: aerobik ≥ 3×/minggu, jangan > 2 hari berturut-turut tanpa latihan; kekuatan 2–3×/minggu", "I: sedang–berat", "T: ≥ 150 menit/minggu; selingi duduk lama tiap 30 menit", "T: cek GD sebelum latihan bila memakai insulin/SU: < 100 mg/dL → makan 15–30 g karbohidrat; > 250 + keton → tunda; periksa kaki"],
			ht: ["F: aerobik hampir setiap hari", "I: sedang (40–59%)", "T: 90–150 menit/minggu; latihan isometrik genggam juga efektif", "T: hindari menahan napas (Valsava) saat angkat beban; TD > 180/110 → kontrol dulu sebelum latihan"],
		};
		const f = card(out, { title: "Resep FITT", icon: "clipboard-list" });
		for (const x of G[s.goal]) f.createDiv({ cls: "mp-fitt-row", text: x });
	};
	numIn(r, "Usia", s.age, (v) => { s.age = v; draw(); }, "th"); numIn(r, "Denyut istirahat", s.rest, (v) => { s.rest = v; draw(); }, "x/mnt");
	numIn(r, "Intensitas bawah", s.lo, (v) => { s.lo = v; draw(); }, "%"); numIn(r, "Intensitas atas", s.hi, (v) => { s.hi = v; draw(); }, "%");
	seg(c, [["umum", "Kebugaran umum"], ["bb", "Turun BB"], ["dm", "Diabetes"], ["ht", "Hipertensi"]], s.goal, (v) => { s.goal = v; draw(); }, "Tujuan");
	draw();
}
function parq(hub: HubView, el: HTMLElement) {
	scoreCalc(hub, el, { id: "parq", t: "PAR-Q+ — skrining sebelum aktivitas fisik", sub: "Jawab YA/TIDAK untuk 7 pertanyaan umum", items: [["Pernah dikatakan dokter memiliki penyakit jantung ATAU tekanan darah tinggi?", 1], ["Nyeri dada saat istirahat, aktivitas sehari-hari, atau saat beraktivitas fisik?", 1], ["Kehilangan keseimbangan karena pusing atau kehilangan kesadaran dalam 12 bulan terakhir?", 1], ["Pernah didiagnosis penyakit kronis lain (selain jantung/HT)?", 1], ["Sedang minum obat untuk penyakit kronis?", 1], ["Masalah tulang, sendi, atau jaringan lunak yang bisa memburuk bila lebih aktif?", 1], ["Dokter pernah mengatakan sebaiknya hanya melakukan aktivitas fisik dengan pengawasan medis?", 1]], bands: [[0, "Semua TIDAK — boleh mulai lebih aktif", "green", "Mulai perlahan dan tingkatkan bertahap; ikuti pedoman aktivitas fisik"], [1, "Ada jawaban YA — lanjutkan ke pertanyaan PAR-Q+ lanjutan / evaluasi dokter", "amber", "Evaluasi medis, pertimbangkan uji latih jantung sesuai risiko"]] });
	md(el, `## Evaluasi pra-partisipasi atlet (PPE) — poin penting
- Riwayat pribadi: nyeri dada saat latihan, sinkop/hampir pingsan saat latihan (bukan vasovagal), sesak/lelah berlebihan, murmur, hipertensi
- Riwayat keluarga: kematian mendadak < 50 tahun, kardiomiopati, sindrom QT panjang/Brugada, Marfan
- Pemeriksaan: murmur (berdiri & Valsava), nadi femoral, stigmata Marfan, TD lengan kanan
!! Hentikan & rujuk kardiologi :: Sinkop saat latihan, nyeri dada saat latihan, murmur yang mengeras saat Valsava/berdiri (curiga HCM), riwayat keluarga kematian jantung mendadak muda
> EKG 12 sadapan skrining atlet: interpretasi memakai kriteria internasional (Seattle/International criteria 2017).`);
}
const CEDERA = `## Sprain pergelangan kaki
- Ottawa ankle rules: foto bila nyeri malleolus + nyeri tekan tepi posterior/ujung malleolus, basis metatarsal V, navikular, atau tidak mampu menumpu 4 langkah
- Akut: PEACE (Protect, Elevate, Avoid anti-inflamasi berlebihan, Compress, Educate) → LOVE (Load bertahap, Optimism, Vascularisation/aerobik, Exercise)
- Latihan proprioseptif (berdiri satu kaki, papan keseimbangan) mencegah kambuh
## Cedera lutut
- ACL: bunyi "pop", bengkak cepat (hemartrosis), tes Lachman (+) → rujuk ortopedi
- Meniskus: nyeri garis sendi, terkunci, tes McMurray/Thessaly (+)
- Patellofemoral pain: nyeri depan lutut saat naik tangga/jongkok → penguatan kuadrisep & pinggul
## Otot & tendon
- Strain hamstring: nyeri mendadak belakang paha saat sprint → latihan eksentrik (Nordic); kembali bertahap
- Tendinopati Achilles/patela: latihan beban eksentrik/heavy slow resistance 12 minggu; hindari injeksi steroid ke tendon
- Medial tibial stress syndrome (shin splints): nyeri tibia medial difus; bila nyeri titik + nyeri malam → curiga fraktur stres (MRI)
## Cedera kepala olahraga (gegar otak) {amber}
1. Curiga gegar otak → keluarkan dari pertandingan; jangan kembali di hari yang sama :: Nilai dengan SCAT6 (≥ 13 th) / Child SCAT6
2. Istirahat relatif 24–48 jam :: Aktivitas ringan yang tidak memperberat gejala boleh
3. Kembali bertahap 6 tahap (masing-masing ≥ 24 jam) :: aktivitas harian → aerobik ringan → latihan spesifik olahraga → latihan tanpa kontak → latihan kontak penuh → bertanding
!! Tanda bahaya (rujuk IGD) :: Nyeri leher hebat, penglihatan ganda, kelemahan/kesemutan anggota gerak, sakit kepala makin berat, kejang, muntah berulang, penurunan kesadaran, makin gelisah
## Penyakit panas akibat aktivitas {red}
- Heat exhaustion: lelah, pusing, mual, suhu < 40 °C, kesadaran baik → tempat teduh, kipas, minum elektrolit
- Exertional heat stroke: suhu inti > 40 °C + gangguan SSP (bingung, kejang, koma) → **dinginkan dulu, baru transport**: rendam air es/air dingin sampai suhu ~39 °C
- Kram otot: regangkan, cairan & elektrolit`;
export function renderOlahraga(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "olahraga", icon: "dumbbell", title: "Kedokteran olahraga", sub: "Skrining sebelum olahraga (PAR-Q+, PPE), resep latihan FITT & zona denyut, dan cedera olahraga umum", color: "#ea580c", tabs: [["fitt", "Resep FITT", "activity", fitt], ["skrining", "Skrining", "clipboard-check", parq], ["cedera", "Cedera olahraga", "bandage", CEDERA]] });
}

// ================================================================== USIA KOREKSI
function koreksi(hub: HubView, el: HTMLElement) {
	const iso = (d: Date) => isoDay(d);
	const s = store(hub, "koreksi", () => ({ dob: iso(new Date(Date.now() - 120 * 864e5)), gaw: 32, gad: 0, today: "" }));
	const c = card(el, { title: "Data bayi", icon: "baby" });
	const r = c.createDiv("mp-k-row");
	const out = el.createDiv();
	const draw = () => {
		out.empty();
		const dob = new Date(s.dob); const now = s.today ? new Date(s.today) : new Date();
		if (isNaN(+dob) || now < dob) { note(out, "Tanggal lahir tidak valid.", "amber"); return; }
		if (!lengkap(s.gaw)) { belumHasil(card(out, { title: "Hasil", icon: "calendar-clock" }), "Usia koreksi", "Isi usia gestasi saat lahir", true); return; } if (!lengkap(s.gad)) s.gad = 0;
		const days = Math.floor((+now - +dob) / 864e5); const ga = s.gaw * 7 + s.gad; const pre = Math.max(0, 280 - ga);
		const corr = days - pre; const pma = ga + days;
		const wk = (d: number) => `${Math.floor(d / 7)} mgg ${d % 7} hr`;
		const mo = (d: number) => { const m = d / 30.4375; return m < 1 ? wk(d) : `${Math.floor(m)} bln ${Math.round((m % 1) * 30.4)} hr`; };
		const k = card(out, { title: "Hasil", icon: "calendar-clock" });
		result(k, { label: "Usia kronologis", value: mo(days), sub: `${days} hari sejak lahir` });
		result(k, { label: "Usia pascamenstruasi (PMA)", value: wk(pma), sub: "usia gestasi + usia kronologis" });
		if (ga >= 259) k.createDiv({ text: "Bayi cukup bulan (≥ 37 minggu): tidak perlu koreksi usia." });
		else result(k, { label: "Usia koreksi", value: corr < 0 ? `Belum mencapai cukup bulan (PMA ${wk(pma)})` : mo(corr), sub: `dikurangi ${wk(pre)} (40 mgg − usia gestasi)`, tone: "green", big: true });
		const chron = days / 30.4375;
		alertBox(out, "blue", "Cara memakai", [
			pma < 50 * 7 ? "Grafik pertumbuhan: PMA < 50 minggu → kurva Fenton/INTERGROWTH-21st (usia gestasi)" : "Grafik pertumbuhan & KPSP/milestone: pakai USIA KOREKSI pada grafik WHO",
			chron < 24 ? "Koreksi dipakai sampai usia kronologis 24 bulan (sebagian ahli sampai 36 bulan bila lahir < 28 minggu)" : "Usia kronologis ≥ 24 bulan: umumnya tidak perlu koreksi lagi",
			"IMUNISASI memakai USIA KRONOLOGIS (tidak dikoreksi)",
			"Hepatitis B pada berat lahir < 2.000 g: dosis lahir tetap diberikan (bersama HBIG bila ibu HBsAg positif/tidak diketahui) tetapi tidak dihitung — seri diulang mulai usia 1 bulan (sesuai rekomendasi IDAI)",
		]);
	};
	text(r, "Tanggal lahir", s.dob, (v) => { s.dob = v; draw(); }, { type: "date", w: "170px" });
	numIn(r, "Usia gestasi saat lahir", s.gaw, (v) => { s.gaw = Math.max(22, Math.min(42, Math.round(v))); draw(); }, "mgg", "120px");
	numIn(r, "+ hari", s.gad, (v) => { s.gad = Math.max(0, Math.min(6, Math.round(v))); draw(); }, "hr", "90px");
	text(r, "Tanggal periksa (kosong = hari ini)", s.today, (v) => { s.today = v; draw(); }, { type: "date", w: "190px" });
	draw();
}
export function renderKoreksi(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "koreksi", icon: "baby", title: "Usia koreksi bayi prematur", sub: "Usia kronologis, usia pascamenstruasi & usia koreksi — untuk menilai tumbuh kembang dan jadwal imunisasi yang tepat", color: "#db2777", tabs: [["hitung", "Kalkulator", "calculator", koreksi]] });
}

// ================================================================== CHECKLIST KESELAMATAN BEDAH WHO
const SSC: [string, string, string[]][] = [
	["in", "SIGN IN — sebelum induksi anestesi", ["Pasien telah mengonfirmasi identitas, lokasi operasi, prosedur, dan persetujuan tindakan", "Lokasi operasi sudah ditandai / tidak relevan", "Pemeriksaan keamanan mesin & obat anestesi lengkap", "Pulse oximeter terpasang dan berfungsi", "Alergi pasien diketahui (tulis bila ada)", "Risiko jalan napas sulit/aspirasi dinilai — alat & bantuan tersedia bila ya", "Risiko perdarahan > 500 mL (7 mL/kg pada anak) dinilai — akses IV & cairan/darah disiapkan bila ya"]],
	["out1", "TIME OUT — sebelum insisi kulit", ["Semua anggota tim memperkenalkan nama dan peran", "Konfirmasi nama pasien, prosedur, dan lokasi insisi", "Antibiotik profilaksis diberikan ≤ 60 menit sebelum insisi / tidak relevan", "Operator: langkah kritis/non-rutin, lama operasi, perkiraan perdarahan", "Anestesi: masalah khusus pasien", "Perawat: sterilitas terkonfirmasi (termasuk indikator), masalah alat", "Pencitraan penting ditampilkan / tidak relevan"]],
	["out2", "SIGN OUT — sebelum pasien keluar kamar operasi", ["Perawat mengonfirmasi lisan nama prosedur yang dilakukan", "Hitung instrumen, kasa, dan jarum lengkap (atau tidak relevan)", "Spesimen diberi label (dibacakan, termasuk nama pasien)", "Masalah alat yang perlu ditindaklanjuti dicatat", "Operator, anestesi & perawat meninjau hal penting untuk pemulihan & tata laksana pasien"]],
];
function sscTab(hub: HubView, el: HTMLElement) {
	const s = store(hub, "ssc", () => ({ pt: "", rm: "", proc: "", op: "", an: "", nurse: "", allergy: "", ok: {} as Record<string, boolean>, at: {} as Record<string, number> }));
	const c = card(el, { title: "Identitas", icon: "user" });
	const r = c.createDiv("mp-k-row"); text(r, "Nama pasien", s.pt, (v) => (s.pt = v)); text(r, "No. RM", s.rm, (v) => (s.rm = v), { w: "140px" });
	text(c, "Prosedur & lokasi", s.proc, (v) => (s.proc = v), { ph: "mis. Appendektomi, perut kanan bawah" });
	const r2 = c.createDiv("mp-k-row"); text(r2, "Operator", s.op, (v) => (s.op = v)); text(r2, "Anestesi", s.an, (v) => (s.an = v)); text(r2, "Perawat sirkuler", s.nurse, (v) => (s.nurse = v));
	text(c, "Alergi", s.allergy, (v) => (s.allergy = v), { ph: "Tidak ada / sebutkan" });
	for (const [id, title, items] of SSC) {
		const done = items.every((_, i) => s.ok[`${id}${i}`]);
		const k = card(el, { title, icon: done ? "check-circle" : "circle", tone: done ? "green" : undefined, sub: s.at[id] ? `Selesai ${new Date(s.at[id]).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : "" });
		items.forEach((t, i) => toggle(k, t, !!s.ok[`${id}${i}`], (v) => { s.ok[`${id}${i}`] = v; if (items.every((_, j) => s.ok[`${id}${j}`])) s.at[id] = Date.now(); else delete s.at[id]; hub.plugin.requestSave(); hub.renderPage(); }));
	}
	const a = el.createDiv("mp-k-row");
	btn(a, "Ekspor PDF", "file-down", () => {
		const blocks: Parameters<typeof pdfBuild>[0]["blocks"] = [{ kv: [["Pasien", `${s.pt}${s.rm ? " · RM " + s.rm : ""}`], ["Prosedur", s.proc], ["Operator / anestesi / perawat", [s.op, s.an, s.nurse].filter(Boolean).join(" / ")], ["Alergi", s.allergy || "-"], ["Tanggal", new Date().toLocaleDateString("id-ID", { dateStyle: "long" })]] }];
		for (const [id, title, items] of SSC) { blocks.push({ h: title + (s.at[id] ? ` (pukul ${new Date(s.at[id]).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })})` : "") }); blocks.push({ check: items.map((t, i) => [t, !!s.ok[`${id}${i}`]] as [string, boolean]) }); }
		blocks.push({ table: { head: ["Operator", "Anestesi", "Perawat"], rows: [["\n\n\n" + (s.op || "(..........)"), "\n\n\n" + (s.an || "(..........)"), "\n\n\n" + (s.nurse || "(..........)")]] } });
		const d = med(hub.plugin).doc;
		const pdf = pdfBuild({ title: "CHECKLIST KESELAMATAN BEDAH (WHO)", kop: { title: d?.addr || "Fasilitas Kesehatan", lines: [] }, blocks, footer: `Checklist keselamatan bedah · ${s.pt}` });
		void pdfSave(hub, pdf, "Checklist bedah", `Checklist bedah ${s.pt || "pasien"}`);
	}, "primary");
	btn(a, "Kosongkan untuk pasien baru", "rotate-ccw", async () => { if (await tanya("Hapus semua isian checklist?")) { s.ok = {}; s.at = {}; s.pt = s.rm = s.proc = s.allergy = ""; hub.plugin.requestSave(); hub.renderPage(); } }, "ghost");
	note(el, "Checklist WHO 2009 boleh disesuaikan dengan kebutuhan lokal (mis. penandaan implan, DVT profilaksis). Time out dilakukan dengan berhenti sejenak dan dibacakan keras oleh seluruh tim.", "blue");
	
}
export function renderBedahWho(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "ssc", icon: "shield-check", title: "Checklist keselamatan bedah WHO", sub: "Sign in, time out & sign out interaktif dengan jam pelaksanaan — ekspor PDF dengan kop & tanda tangan tim", color: "#0f766e", tabs: [["cek", "Checklist", "list-checks", sscTab]] });
}

// ================================================================== SPIKES & SURAT EMPATI
const SPIKES = `## SPIKES — menyampaikan kabar buruk
1. S — Setting (persiapan) :: Ruang privat, duduk sejajar, matikan gangguan, hadirkan keluarga yang diinginkan pasien, siapkan tisu, sediakan waktu cukup
2. P — Perception (gali pemahaman) :: "Apa yang Bapak/Ibu ketahui sejauh ini tentang hasil pemeriksaan/penyakitnya?"
3. I — Invitation (minta izin) :: "Bagaimana Bapak/Ibu ingin saya menyampaikan hasilnya — secara rinci, atau garis besarnya dulu?"
4. K — Knowledge (sampaikan informasi) :: Beri tembakan peringatan ("Mohon maaf, hasilnya kurang baik…"), bahasa sederhana tanpa istilah, sedikit demi sedikit, cek pemahaman
5. E — Emotions (tanggapi dengan empati) :: Diam sejenak, kenali emosi, sebutkan ("Saya lihat Ibu sangat terkejut"), validasi ("Wajar sekali merasa seperti itu")
6. S — Strategy & Summary :: Rencana tindak lanjut bersama, pilihan terapi, harapan yang realistis, jadwal bertemu lagi, ringkas kembali
## Kalimat yang membantu {green}
- "Saya ingin menyampaikan sesuatu yang sulit…"
- "Saya akan tetap mendampingi Bapak/Ibu dalam langkah selanjutnya."
- "Apa yang paling Bapak/Ibu khawatirkan saat ini?"
- "Kita berharap yang terbaik, sambil bersiap untuk kemungkinan lain."
## Hindari {red}
- "Tidak ada lagi yang bisa kami lakukan" → ganti: "Kami akan fokus pada kenyamanan dan kualitas hidup"
- Istilah medis tanpa penjelasan, memberi angka harapan hidup yang pasti, menyalahkan pasien/keluarga
- Menyampaikan lewat telepon bila masih memungkinkan bertatap muka`;
const KIND: [string, string][] = [["dx", "Diagnosis berat"], ["mati", "Kabar kematian"], ["paliatif", "Peralihan ke perawatan paliatif"], ["maaf", "Permintaan maaf (kejadian tidak diharapkan)"], ["duka", "Surat ucapan duka"]];
function gen(hub: HubView, el: HTMLElement) {
	const s = store(hub, "spikes", () => ({ kind: "dx", nama: "", hub2: "", dx: "", detail: "", rencana: "" }));
	const c = card(el, { title: "Generator kalimat & surat", icon: "message-square-heart" });
	select(c, "Situasi", KIND, s.kind, (v) => { s.kind = v; hub.renderPage(); });
	const r = c.createDiv("mp-k-row");
	text(r, s.kind === "duka" ? "Nama almarhum/ah" : "Nama pasien", s.nama, (v) => { s.nama = v; draw(); });
	text(r, "Nama/hubungan keluarga", s.hub2, (v) => { s.hub2 = v; draw(); }, { ph: "mis. Ibu Ani (istri)" });
	text(c, s.kind === "maaf" ? "Apa yang terjadi (fakta singkat)" : "Diagnosis / kondisi", s.dx, (v) => { s.dx = v; draw(); });
	text(c, s.kind === "maaf" ? "Langkah yang sudah & akan diambil" : "Rencana selanjutnya", s.rencana, (v) => { s.rencana = v; draw(); }, { area: true, rows: 2 });
	const out = el.createDiv();
	const draw = () => {
		out.empty();
		const p = s.nama || "Bapak/Ibu"; const kel = s.hub2 || "Bapak/Ibu"; const dn = docName(hub);
		const T: Record<string, string> = {
			dx: `Persiapan: ruang privat, keluarga yang diinginkan pasien hadir.\n\n"${p}, sebelum saya menjelaskan, boleh saya tahu apa yang ${p} pahami sejauh ini tentang pemeriksaan kemarin?"\n\n"Apakah ${p} ingin saya jelaskan secara rinci, atau garis besarnya dulu?"\n\n"Mohon maaf, hasil pemeriksaannya kurang baik. Hasilnya menunjukkan ${s.dx || "[diagnosis]"}." (berhenti sejenak, beri waktu)\n\n"Saya lihat ini sangat berat untuk didengar. Wajar sekali merasa terkejut/sedih."\n\n"Langkah selanjutnya yang bisa kita lakukan: ${s.rencana || "[rencana]"}. Saya dan tim akan mendampingi ${p}."\n\n"Apa yang paling ${p} khawatirkan saat ini? Kita bertemu lagi pada [jadwal] untuk membahas pertanyaan yang mungkin muncul."`,
			mati: `Persiapan: ruang tenang, duduk, keluarga utama hadir.\n\n"${kel}, saya ${dn}. Saya merawat ${p}. Boleh saya tahu apa yang sudah ${kel} ketahui tentang kondisi ${p} hari ini?"\n\n"Saya harus menyampaikan kabar yang sangat berat. Meskipun tim sudah berusaha sebaik-baiknya${s.dx ? ` (${s.dx})` : ""}, ${p} telah meninggal dunia pada pukul [jam]."\n\n(diam, beri waktu; jangan tergesa menjelaskan detail medis)\n\n"Kami turut berduka sedalam-dalamnya. Apakah ada yang ingin ${kel} tanyakan, atau ingin melihat ${p} sekarang?"\n\n"Kami akan membantu urusan selanjutnya: ${s.rencana || "surat keterangan kematian, pemulasaraan, dan kebutuhan keluarga"}."`,
			paliatif: `"${p}, kita sudah menjalani pengobatan ${s.dx ? "untuk " + s.dx + " " : ""}dengan sungguh-sungguh. Hasil terakhir menunjukkan penyakitnya terus berkembang walaupun sudah diobati."\n\n"Saya ingin memastikan perawatan ke depan sesuai keinginan ${p}. Apa yang paling penting bagi ${p} saat ini?"\n\n"Kami akan berfokus pada kenyamanan: mengendalikan nyeri, sesak, dan keluhan lain, serta menjaga ${p} tetap dekat dengan keluarga."\n\n"Ini bukan berarti kami berhenti merawat — kami tetap mendampingi setiap hari. Rencananya: ${s.rencana || "[rencana perawatan paliatif]"}."`,
			maaf: `Prinsip keterbukaan (open disclosure): sampaikan sesegera mungkin, jujur, tanpa menyalahkan, fokus pada pasien.\n\n"${kel}, saya ${dn}. Saya ingin menyampaikan secara terbuka tentang kejadian yang dialami ${p}."\n\n"Yang terjadi: ${s.dx || "[fakta yang diketahui, tanpa spekulasi]"}."\n\n"Kami sungguh meminta maaf atas kejadian ini dan dampaknya bagi ${p} dan keluarga."\n\n"Yang sudah dan akan kami lakukan: ${s.rencana || "[penanganan, pemantauan, dan pencegahan agar tidak terulang]"}. Kejadian ini juga kami laporkan dan telaah agar tidak terulang."\n\n"Saya akan terus memberi kabar. ${kel} dapat menghubungi saya/tim kapan saja. Apa yang ingin ${kel} tanyakan?"`,
			duka: `Kepada Yth.\n${kel}\ndi tempat\n\nDengan hormat,\n\nKami segenap tim ${med(hub.plugin).doc?.addr || "fasilitas kesehatan kami"} turut berduka cita sedalam-dalamnya atas berpulangnya ${p}.\n\nMerupakan kehormatan bagi kami dapat merawat ${p}. Kami menyaksikan ketabahan ${p} dan kasih sayang keluarga yang selalu mendampingi.\n\nSemoga ${p} mendapat tempat terbaik di sisi-Nya, dan keluarga yang ditinggalkan diberi kekuatan, ketabahan, dan penghiburan.\n\nBila ada yang dapat kami bantu, jangan ragu menghubungi kami.\n\nDengan simpati yang tulus,\n\n${dn}`,
		};
		const t = T[s.kind];
		const k = card(out, { title: KIND.find((x) => x[0] === s.kind)![1], icon: "file-text" });
		k.createDiv({ cls: "mp-jw-msg", text: t });
		const b = k.createDiv("mp-k-row");
		btn(b, "Salin", "copy", () => void copy(t), "soft");
		if (s.kind === "duka") btn(b, "Ekspor PDF", "file-down", () => { const pdf = pdfBuild({ title: "SURAT UCAPAN DUKA CITA", kop: { title: med(hub.plugin).doc?.addr || "", lines: [] }, blocks: t.split("\n\n").slice(0, -1).map((x) => ({ p: x })).concat([{ sign: { name: dn, city: med(hub.plugin).doc?.city } } as never]) }); void pdfSave(hub, pdf, "Surat", `Surat duka ${s.nama || ""}`); }, "primary");
	};
	draw();
}
export function renderSpikes(hub: HubView, el: HTMLElement) {
	refPage(hub, el, { key: "spikes", icon: "heart-handshake", title: "Kabar buruk & surat empati", sub: "Metode SPIKES, kalimat empatik, permintaan maaf terbuka, dan surat ucapan duka — siap salin/PDF", color: "#be185d", tabs: [["gen", "Generator", "wand-2", gen], ["spikes", "Panduan SPIKES", "book-open", SPIKES]] });
}
