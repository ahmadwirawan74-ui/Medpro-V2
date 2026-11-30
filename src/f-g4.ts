/**
 * MedPro 2.2 — Pendekatan klinis & penyakit kronis: algoritma keluhan utama, vertigo (HINTS, Dix-Hallpike, Epley 3D),
 * hematologi praktis, hipertensi & risiko kardiovaskular, gagal jantung (GDMT), asma & PPOK, berhenti merokok.
 * Rujukan: ESC Chest pain/ACS 2023; NICE headache (CG150); ESC Syncope 2018; Kattah HINTS (Stroke 2009); AAO-HNS BPPV (2017);
 * BSH/WHO anemia; ESH 2023, PERHI 2021, ESC CVD prevention 2021; ESC HF 2021/2023; GINA 2024; GOLD 2024; Fagerström 1991;
 * WHO/Kemenkes Upaya Berhenti Merokok (5A/5R).
 */
import * as THREE from "three";
import type { HubView } from "./hub-view";
import { alertBox, card, fmtN, result, seg, store } from "./kit";
import { md, numIn, refPage, scoreCalc, tree, TNode } from "./f-ref";
import { mannequin, miniViewer, group, at, box, mat } from "./f-three-kit";
import { play } from "./sound";

// ================================================================== KELUHAN UTAMA
const TREES: Record<string, { t: string; n: Record<string, TNode> }> = {
	dada: { t: "Nyeri dada", n: {
		start: { q: "Tanda vital tidak stabil (syok, hipoksia, penurunan kesadaran)?", o: [["Ya", "unstable"], ["Tidak", "ekg"]] },
		unstable: { r: "Resusitasi + EKG 12 sadapan < 10 menit", tone: "red", tx: ["ABC, O₂ bila SpO₂ < 90%, akses IV, monitor", "Pikirkan 6 diagnosis mematikan: SKA, diseksi aorta, emboli paru, tension pneumotoraks, tamponade, ruptur esofagus"] },
		ekg: { q: "EKG: elevasi ST ≥ 2 sadapan bersebelahan / LBBB baru?", o: [["Ya", "stemi"], ["Tidak", "ciri"]] },
		stemi: { r: "STEMI — reperfusi segera", tone: "red", tx: ["Aspirin 160–320 mg kunyah + klopidogrel/tikagrelor", "IKP primer ≤ 120 menit atau fibrinolisis ≤ 30 menit bila IKP tidak tersedia", "Lihat menu Gawat darurat & EKG 12 sadapan"] },
		ciri: { q: "Ciri nyeri yang dominan?", o: [["Tekan/berat, menjalar ke lengan/rahang, keringat dingin, faktor risiko", "acs"], ["Robek/menusuk tembus ke punggung, mendadak, beda TD kedua lengan", "diseksi"], ["Pleuritik + sesak mendadak, takikardia, tungkai bengkak", "pe"], ["Pleuritik + demam/batuk", "pneu"], ["Tajam, membaik condong ke depan, gesekan perikard", "peri"], ["Terbakar di ulu hati, terkait makan/berbaring", "gerd"], ["Nyeri tekan dinding dada, terlokalisasi", "msk"]] },
		acs: { r: "Curiga SKA tanpa elevasi ST", tone: "amber", tx: ["EKG serial & troponin (0 dan 1–3 jam)", "Aspirin bila tidak ada kontraindikasi, nitrat bila TD cukup", "Skor GRACE/HEART untuk stratifikasi → rujuk"] },
		diseksi: { r: "Curiga diseksi aorta", tone: "red", tx: ["JANGAN beri antikoagulan/trombolitik", "Kontrol nyeri & TD sistolik 100–120 (beta-bloker IV dulu)", "CT angiografi / rujuk segera bedah toraks"] },
		pe: { r: "Curiga emboli paru", tone: "red", tx: ["Skor Wells; D-dimer bila probabilitas rendah", "CT angiografi paru; antikoagulan bila probabilitas tinggi tanpa kontraindikasi", "Syok → trombolisis"] },
		pneu: { r: "Pneumonia / pleuritis", tone: "blue", tx: ["Foto toraks, CURB-65", "Antibiotik sesuai derajat"] },
		peri: { r: "Perikarditis akut", tone: "blue", tx: ["EKG: elevasi ST cekung difus + depresi PR", "Ekokardiografi (efusi/tamponade)", "Ibuprofen/aspirin dosis tinggi + kolkisin"] },
		gerd: { r: "Kemungkinan GERD/dispepsia — setelah SKA disingkirkan", tone: "green", tx: ["Jangan menyimpulkan GERD sebelum EKG pada pasien berisiko", "PPI 4–8 minggu, modifikasi gaya hidup"] },
		msk: { r: "Nyeri muskuloskeletal (kostokondritis)", tone: "green", tx: ["Diagnosis eksklusi setelah EKG normal pada pasien berisiko", "Analgesik, edukasi"] },
	} },
	sesak: { t: "Sesak napas", n: {
		start: { q: "Tanda gagal napas (SpO₂ < 90% dengan O₂, bicara kata demi kata, sianosis, penurunan kesadaran, napas paradoksal)?", o: [["Ya", "gagal"], ["Tidak", "onset"]] },
		gagal: { r: "Gagal napas — amankan jalan napas", tone: "red", tx: ["O₂ aliran tinggi, posisi duduk, siapkan BVM/intubasi/NIV", "Singkirkan tension pneumotoraks (dekompresi), anafilaksis (epinefrin IM), obstruksi jalan napas"] },
		onset: { q: "Onset & petunjuk utama?", o: [["Mendadak + nyeri dada pleuritik, suara napas hilang sepihak", "ptx"], ["Mengi, riwayat asma/PPOK", "obs"], ["Ronki basah, edema tungkai, JVP ↑, ortopnea", "chf"], ["Demam, batuk produktif, ronki fokal", "pneu"], ["Setelah alergen + urtikaria/angioedema", "ana"], ["Takikardia tanpa temuan paru, faktor risiko DVT", "pe"], ["Napas Kussmaul, gula darah tinggi/keton", "kad"]] },
		ptx: { r: "Pneumotoraks", tone: "red", tx: ["Tension (syok, deviasi trakea): dekompresi jarum ICS IV–V aksilaris anterior → WSD", "Spontan kecil & stabil: O₂, observasi/aspirasi"] },
		obs: { r: "Asma/PPOK eksaserbasi", tone: "amber", tx: ["Salbutamol ± ipratropium nebul, steroid sistemik", "PPOK: target SpO₂ 88–92%, antibiotik bila sputum purulen", "Lihat menu Asma & PPOK"] },
		chf: { r: "Gagal jantung akut / edema paru", tone: "red", tx: ["Posisi duduk, O₂/CPAP, furosemid IV 40–80 mg", "Nitrat bila TD sistolik > 110", "EKG & troponin (cari pencetus SKA)"] },
		pneu: { r: "Pneumonia", tone: "amber", tx: ["CURB-65, foto toraks, kultur", "Antibiotik empiris sesuai derajat (menu Antibiotik)"] },
		ana: { r: "Anafilaksis", tone: "red", tx: ["Epinefrin 0,5 mg IM segera, ulang tiap 5 menit", "Cairan, O₂, salbutamol"] },
		pe: { r: "Curiga emboli paru", tone: "red", tx: ["Wells, D-dimer/CTPA", "Antikoagulan bila probabilitas tinggi"] },
		kad: { r: "Asidosis metabolik (KAD, uremia, sepsis)", tone: "amber", tx: ["AGD, keton, elektrolit", "Protokol KAD di menu Gawat darurat"] },
	} },
	kepala: { t: "Sakit kepala", n: {
		start: { q: "Ada red flag (SNOOP)?", d: "Systemic (demam, BB turun, kanker, HIV) · Neurologic deficit/penurunan kesadaran · Onset mendadak (thunderclap) · Older > 50 th onset baru · Pattern berubah/progresif, dipicu Valsalva/posisi, papiledema, hamil/pascapersalinan", o: [["Ya", "red"], ["Tidak", "primer"]] },
		red: { q: "Red flag mana yang paling menonjol?", o: [["Mendadak, terberat seumur hidup", "sah"], ["Demam + kaku kuduk", "men"], ["Defisit fokal / penurunan kesadaran / papiledema", "sol"], ["> 50 th, nyeri pelipis, klaudikasio rahang, LED tinggi", "ga"], ["Hamil/pascapersalinan + TD tinggi", "pe"]] },
		sah: { r: "Curiga perdarahan subaraknoid", tone: "red", tx: ["CT kepala segera; bila negatif > 6 jam → pungsi lumbal", "Rujuk bedah saraf"] },
		men: { r: "Curiga meningitis/ensefalitis", tone: "red", tx: ["Antibiotik empiris + deksametason segera, jangan tunda karena CT", "Lihat Analisis cairan tubuh (lab) → LCS"] },
		sol: { r: "Curiga lesi desak ruang / stroke", tone: "red", tx: ["CT/MRI kepala segera", "Stroke: aktivasi jalur stroke"] },
		ga: { r: "Curiga arteritis sel raksasa", tone: "amber", tx: ["LED/CRP, mulai prednison 40–60 mg segera (cegah kebutaan)", "Rujuk"] },
		pe: { r: "Preeklamsia berat / eklamsia", tone: "red", tx: ["MgSO₄ & antihipertensi (menu Obstetri → Dosis obstetri)"] },
		primer: { q: "Pola nyeri kepala?", o: [["Berdenyut sepihak, mual, fotofobia, 4–72 jam", "mig"], ["Seperti diikat bilateral, tanpa mual", "tth"], ["Periorbita sepihak sangat hebat 15–180 menit, mata merah berair", "cluster"], ["Hampir tiap hari, pemakaian analgesik ≥ 10–15 hari/bulan", "moh"]] },
		mig: { r: "Migren", tone: "green", tx: ["Akut: parasetamol/ibuprofen/aspirin dosis penuh + metoklopramid; triptan bila tersedia", "Profilaksis bila ≥ 4 hari/bulan: propranolol, amitriptilin, flunarizin, topiramat"] },
		tth: { r: "Tension-type headache", tone: "green", tx: ["Parasetamol/OAINS, batasi ≤ 2 hari/minggu", "Kronik: amitriptilin 10–25 mg malam, manajemen stres"] },
		cluster: { r: "Nyeri kepala klaster", tone: "amber", tx: ["O₂ 100% 12–15 L/menit 15 menit (sungkup NRM)", "Profilaksis verapamil; rujuk neurologi"] },
		moh: { r: "Nyeri kepala akibat penggunaan obat berlebih", tone: "amber", tx: ["Hentikan analgesik berlebih (bertahap untuk opioid)", "Mulai profilaksis"] },
	} },
	sinkop: { t: "Sinkop", n: {
		start: { q: "Benar sinkop (hilang kesadaran singkat, pulih spontan & penuh)?", o: [["Ya", "risk"], ["Tidak — kejang/hipoglikemia/intoksikasi/trauma kepala", "nonsync"]] },
		nonsync: { r: "Bukan sinkop — evaluasi penyebab lain", tone: "blue", tx: ["Kejang: lidah tergigit lateral, postiktal bingung lama", "Periksa gula darah"] },
		risk: { q: "Ada ciri risiko tinggi?", d: "Saat aktivitas/berbaring, berdebar sebelumnya, nyeri dada/sesak, riwayat penyakit jantung struktural, riwayat keluarga mati mendadak, EKG abnormal (blok AV, QT panjang, Brugada, pre-eksitasi), Hb rendah, TD sistolik < 90", o: [["Ya", "card"], ["Tidak", "low"]] },
		card: { r: "Curiga sinkop kardiak — rawat & monitor", tone: "red", tx: ["EKG, monitor jantung, ekokardiografi, troponin", "Rujuk kardiologi"] },
		low: { q: "Pemicu khas?", o: [["Berdiri lama, panas, nyeri, takut — prodromal pucat/keringat", "vaso"], ["Pusing saat berdiri, obat antihipertensi/diuretik, dehidrasi, lansia", "orto"], ["Saat batuk, berkemih, menelan", "sit"]] },
		vaso: { r: "Sinkop vasovagal (refleks)", tone: "green", tx: ["Edukasi: kenali prodromal, counter-pressure maneuver (silangkan kaki, kepal tangan)", "Cukup cairan & garam"] },
		orto: { r: "Hipotensi ortostatik", tone: "amber", tx: ["Ukur TD berbaring & berdiri 3 menit (turun sistolik ≥ 20 / diastolik ≥ 10)", "Tinjau obat, rehidrasi, bangun bertahap"] },
		sit: { r: "Sinkop situasional", tone: "green", tx: ["Hindari pemicu, edukasi"] },
	} },
	punggung: { t: "Nyeri punggung bawah", n: {
		start: { q: "Ada red flag?", d: "Inkontinensia/retensi urin, saddle anesthesia, kelemahan tungkai progresif · riwayat kanker, BB turun · demam/IV drug user/imunokompromais · trauma berat atau osteoporosis · usia < 20 atau > 50 onset baru · nyeri malam hari tidak membaik istirahat", o: [["Sindrom kauda ekuina", "cauda"], ["Kanker / infeksi (TB spondilitis)", "ca"], ["Trauma / osteoporosis", "fx"], ["Tidak ada red flag", "nonspec"]] },
		cauda: { r: "Sindrom kauda ekuina — kegawatan bedah", tone: "red", tx: ["MRI lumbal segera & rujuk bedah saraf/ortopedi dalam 24–48 jam"] },
		ca: { r: "Curiga keganasan/infeksi tulang belakang", tone: "red", tx: ["LED/CRP, darah rutin, foto/MRI", "Spondilitis TB (gibbus, nyeri ketuk) sering di Indonesia"] },
		fx: { r: "Curiga fraktur kompresi", tone: "amber", tx: ["Foto lumbal; analgesik, rujuk"] },
		nonspec: { q: "Menjalar ke tungkai di bawah lutut sesuai dermatom?", o: [["Ya", "radik"], ["Tidak", "mek"]] },
		radik: { r: "Radikulopati (HNP)", tone: "amber", tx: ["Laseque positif; tes motorik/sensorik L4–S1", "Analgesik, tetap aktif; MRI bila defisit progresif atau > 6 minggu tanpa perbaikan"] },
		mek: { r: "Nyeri punggung mekanik nonspesifik", tone: "green", tx: ["Tetap aktif, hindari tirah baring, kompres hangat", "OAINS jangka pendek; fisioterapi; tidak perlu foto < 6 minggu"] },
	} },
	demam: { t: "Demam pada anak", n: {
		start: { q: "Ada tanda bahaya umum (tidak bisa minum, muntah semua, kejang, letargi/tidak sadar) atau usia < 3 bulan?", o: [["Ya", "danger"], ["Tidak", "dur"]] },
		danger: { r: "Penyakit sangat berat — rujuk segera setelah pra-rujukan", tone: "red", tx: ["Antibiotik IM pertama (ampisilin + gentamisin / seftriakson), cegah hipoglikemia, jaga hangat", "Bayi < 3 bulan demam ≥ 38 °C: evaluasi sepsis lengkap"] },
		dur: { q: "Lama demam & petunjuk?", o: [["≤ 7 hari, hari ke-3–5, petekie/nyeri perut/perdarahan", "dbd"], ["Daerah malaria", "mal"], ["Batuk + napas cepat", "pneu"], ["Ruam + batuk pilek + mata merah", "campak"], ["≥ 7 hari, lidah kotor, gangguan pencernaan", "tif"], ["Nyeri berkemih/BAK sering", "isk"], ["Tanpa fokus, < 3 hari, anak tampak baik", "viral"]] },
		dbd: { r: "Curiga dengue", tone: "amber", tx: ["Pantau tanda bahaya (nyeri perut, muntah persisten, perdarahan mukosa, letargi, hepatomegali, Ht naik + trombosit turun)", "Cairan sesuai fase (menu Penyakit tropis → DBD)"] },
		mal: { r: "Periksa malaria (RDT/mikroskopis)", tone: "amber", tx: ["Positif → DHP + primakuin sesuai BB"] },
		pneu: { r: "Pneumonia", tone: "amber", tx: ["Napas cepat sesuai usia; tarikan dinding dada → pneumonia berat", "Amoksisilin 2 × 40–45 mg/kg 5 hari"] },
		campak: { r: "Campak", tone: "amber", tx: ["Vitamin A sesuai usia hari 1 & 2", "Cari komplikasi (pneumonia, diare, kornea)"] },
		tif: { r: "Curiga tifoid", tone: "amber", tx: ["Tubex/kultur darah; menu Penyakit tropis → Tifoid"] },
		isk: { r: "Curiga ISK", tone: "amber", tx: ["Urinalisis & kultur sebelum antibiotik"] },
		viral: { r: "Kemungkinan infeksi virus", tone: "green", tx: ["Parasetamol 10–15 mg/kg bila tidak nyaman, cukup minum", "Kembali bila demam > 3 hari atau muncul tanda bahaya"] },
	} },
};
function keluhan(hub: HubView, el: HTMLElement) {
	const s = store<{ k: string }>(hub, "keluhan", () => ({ k: "dada" }));
	seg(el, Object.entries(TREES).map(([k, v]) => [k, v.t] as [string, string]), s.k, (v) => { s.k = v; hub.plugin.requestSave(); hub.renderPage(); });
	tree(el, TREES[s.k].n);
}

// ================================================================== VERTIGO
function vertigo(hub: HubView, el: HTMLElement) {
	scoreCalc(hub, el, { id: "hints", t: "HINTS (sindrom vestibular akut: vertigo kontinu + nistagmus)", sub: "Satu temuan 'sentral' = curiga stroke batang otak/serebelum — lebih sensitif daripada MRI dini", items: [["Head Impulse Test", [["Abnormal (saccade koreksi) — perifer", 0], ["Normal — SENTRAL", 1]]], ["Nistagmus", [["Horizontal satu arah — perifer", 0], ["Berubah arah / vertikal — SENTRAL", 1]]], ["Test of Skew (cover-uncover)", [["Tidak ada deviasi vertikal", 0], ["Skew deviation — SENTRAL", 1]]], ["Gangguan pendengaran akut baru (HINTS-plus)", [["Tidak", 0], ["Ya — curiga infark AICA", 1]]]], bands: [[0, "Pola perifer (neuritis vestibular)", "green", "Simptomatik singkat (betahistin/antihistamin ≤ 3 hari), steroid dini pertimbangan, rehabilitasi vestibular"], [1, "Curiga SENTRAL (stroke)", "red", "MRI/CT angiografi, aktivasi jalur stroke; HINTS hanya untuk vertigo kontinu dengan nistagmus, bukan BPPV episodik"]] });
	md(el, `## BPPV — vertigo posisional singkat (< 1 menit)
1. Dix-Hallpike :: Pasien duduk, kepala menoleh 45° ke sisi diperiksa → baringkan cepat dengan kepala menggantung 20° di bawah bidang tempat tidur. Positif: nistagmus torsional ke atas (geotropik) dengan latensi 2–5 detik, hilang < 60 detik → BPPV kanal posterior sisi tersebut.
2. Supine roll test :: Untuk BPPV kanal horizontal (nistagmus horizontal saat kepala ditoleh kiri-kanan dalam posisi berbaring).
3. Tata laksana :: Manuver reposisi (Epley untuk kanal posterior) — keberhasilan ± 80% setelah 1–3 kali; obat penekan vestibular tidak dianjurkan rutin.`);
	const c = card(el, { title: "Manuver Epley beranimasi (kanal posterior)", icon: "rotate-3d" });
	const side = store<{ s: "kanan" | "kiri" }>(hub, "epley", () => ({ s: "kanan" }));
	seg(c, [["kanan", "BPPV kanan"], ["kiri", "BPPV kiri"]], side.s, (v) => { side.s = v; hub.plugin.requestSave(); hub.renderPage(); }, "Sisi");
	const k = side.s === "kanan" ? 1 : -1;
	const bed = group(at(box(0.8, 0.1, 2.0, mat(0xecece8), 0.03), 0, -0.05, 0.3));
	const body = mannequin(); const pivot = new THREE.Group(); pivot.add(body); body.position.set(0, -0.85, 0); bed.add(pivot);
	const head = body.children.find((x) => x.userData.region === "kepala")!;
	head.add(at(box(0.035, 0.05, 0.06, mat(0xb5463e), 0.01), 0, -0.01, 0.1)); head.add(at(box(0.02, 0.05, 0.03, mat(0xd9a77f), 0.008), 0.105, 0, 0), at(box(0.02, 0.05, 0.03, mat(0xd9a77f), 0.008), -0.105, 0, 0));
	const STEPS: [string, number, number, number, number][] = [ // [teks, rotasi tubuh x (rebah), rotasi tubuh z (miring), rotasi kepala y, rotasi kepala x]
		["1. Duduk, kepala menoleh 45° ke sisi sakit", 0, 0, k * 0.78, 0],
		["2. Baringkan cepat, kepala menggantung 20° — tahan 30–60 detik (sampai nistagmus hilang)", -1.57, 0, k * 0.78, 0.35],
		["3. Putar kepala 90° ke sisi sehat (tetap menggantung) — tahan 30–60 detik", -1.57, 0, -k * 0.78, 0.35],
		["4. Gulingkan badan ke sisi sehat, kepala menghadap lantai 45° — tahan 30–60 detik", -1.57, -k * 1.2, -k * 1.3, 0.2],
		["5. Duduk perlahan dengan kepala tetap menoleh, lalu dagu sedikit menunduk", 0, 0, -k * 0.6, -0.3],
	];
	const vw = c.createDiv(); miniViewer(vw, bed, { h: 280, auto: false, bg: 0xf3f2ee });
	const txt = c.createDiv({ cls: "mp-neo-msg", text: STEPS[0][0] }); const r = c.createDiv("mp-k-row"); let i = 0, tgt = STEPS[0]; let raf = 0;
	const anim = () => { if (!vw.isConnected) return; pivot.rotation.x += (tgt[1] - pivot.rotation.x) * 0.08; pivot.rotation.z += (tgt[2] - pivot.rotation.z) * 0.08; head.rotation.y += (tgt[3] - head.rotation.y) * 0.08; head.rotation.x += (tgt[4] - head.rotation.x) * 0.08; raf = requestAnimationFrame(anim); };
	raf = requestAnimationFrame(anim); void raf;
	const go = (d: number) => { i = (i + d + STEPS.length) % STEPS.length; tgt = STEPS[i]; txt.setText(STEPS[i][0]); play("click"); };
	const b1 = r.createEl("button", { cls: "mp-ts-key", text: "◀ SEBELUMNYA" }); b1.onclick = () => go(-1);
	const b2 = r.createEl("button", { cls: "mp-ts-key is-orange", text: "LANGKAH BERIKUTNYA ▶" }); b2.onclick = () => go(1);
	md(el, `> Setelah manuver: tidak perlu tidur tegak; edukasi bahwa pusing ringan beberapa hari wajar. Rujuk bila manuver gagal berulang, nistagmus atipikal (vertikal ke bawah murni, tanpa latensi, tidak lelah), atau ada tanda neurologis.
## Vertigo episodik lain
| Kondisi | Ciri | Tata laksana |
| Penyakit Ménière | Serangan 20 menit–12 jam + tuli fluktuatif + tinitus + telinga penuh | Diet rendah garam, betahistin, rujuk THT |
| Migren vestibular | Vertigo menit–jam dengan riwayat migren | Seperti migren (akut & profilaksis) |
| TIA vertebrobasilar | Vertigo + diplopia/disartria/ataksia/kelemahan | Kegawatan — evaluasi stroke |`);
}

// ================================================================== HEMATOLOGI
function hemato(hub: HubView, el: HTMLElement) {
	const s = store<{ mcv: number; rbc: number; ret: number; hct: number }>(hub, "hemato", () => ({ mcv: 68, rbc: 5.6, ret: 1.2, hct: 30 }));
	const c = card(el, { title: "Indeks Mentzer & indeks retikulosit", icon: "droplet" }); const r = c.createDiv("mp-ref-row"); const o = c.createDiv();
	numIn(r, "MCV", s.mcv, (v) => { s.mcv = v; u(); }, "fL"); numIn(r, "Eritrosit (RBC)", s.rbc, (v) => { s.rbc = v; u(); }, "juta/µL"); numIn(r, "Retikulosit", s.ret, (v) => { s.ret = v; u(); }, "%"); numIn(r, "Hematokrit", s.hct, (v) => { s.hct = v; u(); }, "%");
	const u = () => { o.empty(); hub.plugin.requestSave(); const m = s.mcv / s.rbc; result(o, { label: "Indeks Mentzer (MCV ÷ RBC)", value: fmtN(m, 1), sub: m < 13 ? "< 13: curiga trait talasemia (RBC tinggi untuk anemianya) → Hb elektroforesis/HbA2" : "> 13: lebih mengarah anemia defisiensi besi → ferritin/SI-TIBC", tone: m < 13 ? "amber" : "blue" }); const mat2 = s.hct >= 35 ? 1 : s.hct >= 25 ? 1.5 : s.hct >= 20 ? 2 : 2.5; const ri = (s.ret * (s.hct / 45)) / mat2; result(o, { label: "Indeks produksi retikulosit", value: fmtN(ri, 1), sub: ri >= 2 ? "≥ 2: sumsum responsif → perdarahan atau hemolisis" : "< 2: hipoproliferatif → defisiensi (besi, B12, folat), penyakit kronik, gagal sumsum", tone: ri >= 2 ? "amber" : "blue" }); };
	u();
	md(el, `## Pendekatan anemia berdasarkan MCV
| Mikrositik (< 80 fL) | Normositik (80–100) | Makrositik (> 100) |
| Defisiensi besi (ferritin < 30) | Perdarahan akut | Defisiensi B12 / folat (hipersegmentasi neutrofil) |
| Talasemia (Mentzer < 13, RDW normal) | Penyakit kronik/inflamasi | Alkohol, penyakit hati |
| Anemia penyakit kronik lanjut | Penyakit ginjal kronik | Hipotiroid |
| Anemia sideroblastik | Hemolisis (retikulosit ↑, LDH ↑, bilirubin indirek ↑, haptoglobin ↓) | Obat (metotreksat, hidroksiurea, ARV) |
| Keracunan timbal | Aplasia, infiltrasi sumsum | Sindrom mielodisplastik |
## Gambaran apusan darah tepi
| Temuan | Makna |
| Sel target | Talasemia, penyakit hati, HbC |
| Sel pensil, mikrositik hipokrom | Defisiensi besi |
| Sferosit | Sferositosis herediter, AIHA |
| Skistosit (fragmen) | Hemolisis mikroangiopati (TTP, HUS, DIC, katup mekanik) — kegawatan |
| Sel tetesan air mata | Mielofibrosis, infiltrasi sumsum |
| Hipersegmentasi neutrofil | Defisiensi B12/folat |
| Blas | Leukemia akut — rujuk segera |
| Rouleaux | Mieloma multipel, inflamasi |
| Parasit dalam eritrosit | Malaria |
## Trombositopenia & pansitopenia
- Singkirkan pseudotrombositopenia (gumpalan EDTA) — ulang dengan tabung sitrat/apusan
- Trombositopenia + demam di Indonesia: dengue, malaria, leptospirosis, tifoid, sepsis
- Trombositopenia terisolasi, anak/dewasa sehat, setelah infeksi virus: ITP (prednison bila < 20.000 atau perdarahan)
- Trombositopenia + anemia hemolitik + gangguan neurologis/ginjal: TTP/HUS — kegawatan (jangan transfusi trombosit pada TTP)
- Pansitopenia: anemia aplastik, leukemia, infiltrasi, hipersplenisme, defisiensi B12 berat, obat (kloramfenikol, kemoterapi), sepsis/TB milier → rujuk hematologi (aspirasi sumsum tulang)
!! Rujuk segera :: Hb < 7 bergejala, trombosit < 20.000 dengan perdarahan, blas di apusan, neutrofil absolut < 500 dengan demam (neutropenia febril)`);
}

// ================================================================== KARDIOMETABOLIK
const HT = `## Pilihan antihipertensi menurut kondisi (ESH 2023 / PERHI 2021)
| Kondisi | Pilihan utama | Hindari |
| Tanpa komorbid | Kombinasi dosis rendah ACEi/ARB + CCB (atau diuretik tiazid-like) dalam 1 tablet | — |
| Diabetes / albuminuria / PGK | ACEi atau ARB (+ SGLT2i bila PGK/DM) | Kombinasi ACEi + ARB |
| Gagal jantung HFrEF | ARNI/ACEi, beta-bloker, MRA, SGLT2i | Diltiazem, verapamil |
| Pasca-IMA / angina | Beta-bloker + ACEi/ARB | — |
| Fibrilasi atrium | Beta-bloker / CCB non-dihidropiridin untuk kontrol laju | — |
| Hamil | Metildopa, nifedipin, labetalol | ACEi, ARB, spironolakton |
| Lansia / hipertensi sistolik terisolasi | CCB dihidropiridin, diuretik tiazid-like | — |
| Asma | CCB, ACEi/ARB | Beta-bloker non-selektif |
| Gout | Losartan, CCB | Diuretik tiazid/loop dosis tinggi |
## Target & tahapan
1. Target umum < 140/90, idealnya 120–129/70–79 bila ditoleransi :: Lansia ≥ 80 th: 140–150 sistolik.
2. Mulai kombinasi 2 obat dalam 1 tablet :: Kecuali hipertensi derajat 1 risiko rendah, lansia ≥ 80 th, atau rapuh — mulai monoterapi.
3. Naikkan ke 3 obat (ACEi/ARB + CCB + tiazid) :: Masih belum terkontrol → hipertensi resisten: tambah spironolakton 25–50 mg (cek kalium), cari penyebab sekunder & ketidakpatuhan.
4. Kontrol tiap 2–4 minggu sampai target, lalu tiap 3–6 bulan :: Ukur TD di rumah (HBPM) bila memungkinkan.
## Kategori risiko kardiovaskular (ESC 2021) & target LDL
| Kategori | Kriteria contoh | Target LDL |
| Sangat tinggi | PJK/stroke/PAD terbukti, DM dengan kerusakan organ atau ≥ 3 faktor risiko, PGK eGFR < 30, FH dengan faktor risiko | < 55 mg/dL dan turun ≥ 50% |
| Tinggi | Satu faktor risiko sangat berat (TD ≥ 180/110, kolesterol total > 310), DM tanpa kerusakan organ ≥ 10 tahun, PGK eGFR 30–59 | < 70 mg/dL dan turun ≥ 50% |
| Sedang | DM muda (< 35 th T1DM / < 50 th T2DM) < 10 tahun tanpa faktor risiko lain; hipertensi/dislipidemia dengan risiko sedang | < 100 mg/dL |
| Rendah | Tanpa faktor risiko bermakna | < 116 mg/dL |
> Untuk estimasi risiko 10 tahun berbasis populasi, gunakan grafik risiko WHO (2019) regional Asia Tenggara dari laman resmi WHO — MedPro tidak mereplikasi tabel tersebut.`;
function gj(hub: HubView, el: HTMLElement) {
	md(el, `## Empat pilar obat gagal jantung (HFrEF, LVEF ≤ 40%) — ESC 2021/2023
| Pilar | Dosis awal | Dosis target | Perhatikan |
| ARNI (sakubitril/valsartan) — atau ACEi/ARB | 24/26 mg 2× | 97/103 mg 2× | Jeda 36 jam dari ACEi; TD, K, kreatinin |
| ACEi: ramipril / kaptopril | 1,25–2,5 mg 1× / 6,25 mg 3× | 10 mg 1× / 50 mg 3× | Batuk, angioedema |
| Beta-bloker: bisoprolol / karvedilol | 1,25 mg 1× / 3,125 mg 2× | 10 mg 1× / 25 mg 2× (50 mg bila > 85 kg) | Mulai saat euvolemik; nadi > 60 |
| MRA: spironolakton | 12,5–25 mg 1× | 25–50 mg 1× | K < 5,0, eGFR > 30; ginekomastia |
| SGLT2i: dapagliflozin / empagliflozin | 10 mg 1× | 10 mg 1× (tanpa titrasi) | eGFR ≥ 20–25; infeksi genital; stop saat sakit akut |
| Diuretik loop: furosemid | 20–40 mg | Sesuai kongesti | Untuk gejala, bukan prognosis |`);
	const s = store<{ v: number }>(hub, "gdmt", () => ({ v: 1 }));
	const c = card(el, { title: "Perencana titrasi per kunjungan (setiap 1–2 minggu)", icon: "calendar-range" });
	seg(c, [["1", "Kunjungan 1"], ["2", "Kunjungan 2"], ["3", "Kunjungan 3"], ["4", "Kunjungan 4+"]], String(s.v) as "1" | "2" | "3" | "4", (v) => { s.v = +v; hub.plugin.requestSave(); hub.renderPage(); });
	const plan: Record<number, string[]> = { 1: ["Mulai keempat pilar dosis awal bersamaan bila TD & K memungkinkan (pendekatan cepat STRONG-HF), atau SGLT2i + beta-bloker dulu bila TD rendah", "Diuretik loop sesuai kongesti", "Cek K & kreatinin 1–2 minggu"], 2: ["Naikkan ARNI/ACEi atau beta-bloker satu tingkat (bukan keduanya bila TD borderline)", "Cek K, kreatinin: kenaikan kreatinin ≤ 30% dapat diterima", "Turunkan diuretik bila euvolemik"], 3: ["Naikkan obat yang belum dinaikkan", "Pastikan MRA berjalan (K < 5,0)", "Nadi < 50 → turunkan beta-bloker; TD sistolik < 90 bergejala → kurangi diuretik dulu"], 4: ["Lanjutkan hingga dosis target atau dosis maksimal yang ditoleransi", "Ekokardiografi ulang 3–6 bulan: LVEF ≤ 35% menetap → pertimbangkan ICD/CRT", "Edukasi: timbang BB harian (naik > 2 kg/3 hari → kontrol), batasi garam, vaksin influenza & pneumokokus"] };
	alertBox(c, "blue", `Kunjungan ${s.v}`, plan[s.v]);
}

// ================================================================== ASMA, PPOK, ROKOK
const ACT: [string, [string, number][]][] = [["Dalam 4 minggu, seberapa sering asma mengganggu aktivitas?", [["Selalu", 1], ["Sering", 2], ["Kadang", 3], ["Jarang", 4], ["Tidak pernah", 5]]], ["Seberapa sering sesak napas?", [["> 1×/hari", 1], ["1×/hari", 2], ["3–6×/minggu", 3], ["1–2×/minggu", 4], ["Tidak pernah", 5]]], ["Terbangun malam/pagi karena asma?", [["≥ 4 malam/minggu", 1], ["2–3 malam/minggu", 2], ["1×/minggu", 3], ["1–2× sebulan", 4], ["Tidak pernah", 5]]], ["Memakai inhaler pelega?", [["≥ 3×/hari", 1], ["1–2×/hari", 2], ["2–3×/minggu", 3], ["≤ 1×/minggu", 4], ["Tidak pernah", 5]]], ["Penilaian kontrol asma sendiri", [["Tidak terkontrol", 1], ["Buruk", 2], ["Cukup", 3], ["Baik", 4], ["Sangat baik", 5]]]];
const ASMA = `## GINA 2024 — Track 1 (pelega: ICS-formoterol, dipilih)
| Step | Terapi pengontrol & pelega |
| 1–2 | ICS-formoterol (budesonid-formoterol) dosis rendah hanya bila perlu (anti-inflamasi pelega) |
| 3 | ICS-formoterol dosis rendah rutin (rumatan & pelega/MART) |
| 4 | ICS-formoterol dosis sedang MART |
| 5 | Tambah LAMA (tiotropium), rujuk fenotipe (biologik, azitromisin) |
> Track 2 (pelega SABA): step 1 ICS setiap memakai SABA; step 2 ICS dosis rendah rutin; step 3 ICS-LABA rendah; step 4 ICS-LABA sedang–tinggi. SABA saja tanpa ICS TIDAK dianjurkan.
## GOLD 2024 — PPOK (konfirmasi spirometri FEV1/FVC < 0,7 pascabronkodilator)
| Grup | Kriteria | Terapi awal |
| A | Eksaserbasi 0–1 (tanpa rawat inap), mMRC 0–1 / CAT < 10 | Satu bronkodilator (LAMA atau LABA) |
| B | Eksaserbasi 0–1, mMRC ≥ 2 / CAT ≥ 10 | LABA + LAMA |
| E | ≥ 2 eksaserbasi atau ≥ 1 rawat inap | LABA + LAMA; tambah ICS bila eosinofil ≥ 300/µL |
- Semua: berhenti merokok, vaksin influenza/pneumokokus/pertusis, rehabilitasi paru, teknik inhaler
- Eksaserbasi: SABA ± SAMA, prednison 40 mg 5 hari, antibiotik bila sputum purulen, target SpO₂ 88–92%
## Memilih alat inhalasi
| Kemampuan pasien | Alat yang cocok |
| Bisa tarik napas cepat & kuat (> 30 L/mnt) | DPI (Turbuhaler, Diskus, Ellipta, Breezhaler) |
| Koordinasi tekan-tarik buruk, lansia lemah, anak | MDI + spacer (± masker) |
| Tarikan lemah tapi koordinasi baik | Soft mist inhaler (Respimat) atau MDI + spacer |
| Eksaserbasi berat / tidak mampu | Nebulizer |
> Periksa teknik di setiap kunjungan — kesalahan teknik penyebab tersering asma "tidak terkontrol". Panduan teknik ada di Kalkulator dosis → Edukasi obat.`;
function rokok(hub: HubView, el: HTMLElement) {
	scoreCalc(hub, el, { id: "fager", t: "Tes Fagerström (ketergantungan nikotin)", items: [["Rokok pertama setelah bangun", [["> 60 menit", 0], ["31–60 menit", 1], ["6–30 menit", 2], ["≤ 5 menit", 3]]], ["Sulit tidak merokok di tempat terlarang", [["Tidak", 0], ["Ya", 1]]], ["Rokok yang paling sulit dilepas", [["Lainnya", 0], ["Pertama di pagi hari", 1]]], ["Batang per hari", [["≤ 10", 0], ["11–20", 1], ["21–30", 2], ["≥ 31", 3]]], ["Lebih banyak merokok di pagi hari", [["Tidak", 0], ["Ya", 1]]], ["Tetap merokok saat sakit berat", [["Tidak", 0], ["Ya", 1]]]], bands: [[0, "Ketergantungan rendah (0–3)", "green", "Konseling perilaku; NRT dosis rendah bila perlu"], [4, "Sedang (4–6)", "amber", "Konseling + NRT kombinasi (patch + gum/lozenge)"], [7, "Tinggi (7–10)", "red", "Konseling intensif + NRT kombinasi dosis tinggi atau vareniklin; layanan berhenti merokok (Quitline 0800-177-6565)"]] });
	md(el, `## Konseling 5A (bagi yang ingin berhenti)
1. Ask — tanyakan status merokok setiap kunjungan
2. Advise — nasihati berhenti dengan jelas, kuat, personal
3. Assess — nilai kesiapan berhenti dalam 30 hari
4. Assist — tetapkan tanggal berhenti, obat (NRT/vareniklin), strategi hadapi pemicu, dukungan keluarga
5. Arrange — jadwalkan kontrol (minggu 1, bulan 1, bulan 3)
## 5R (bagi yang belum siap)
- Relevance — kaitkan dengan kondisi pasien (anak, kehamilan, penyakit)
- Risks — risiko jangka pendek & panjang, perokok pasif
- Rewards — manfaat: hemat uang, napas lega, rasa makanan kembali
- Roadblocks — hambatan (berat badan naik, gejala putus nikotin) & cara mengatasinya
- Repetition — ulangi di setiap kunjungan
## Terapi pengganti nikotin (NRT)
| Batang/hari | Patch | Gum / lozenge |
| > 20 | 21 mg/24 jam 4–6 minggu → 14 mg 2 minggu → 7 mg 2 minggu | 4 mg tiap 1–2 jam bila ingin (maks 20/hari) |
| 10–20 | 14 mg/24 jam 6 minggu → 7 mg 2 minggu | 2–4 mg |
| < 10 | 7–14 mg | 2 mg |
> Kombinasi patch + bentuk cepat paling efektif. Vareniklin 0,5 mg 1× hari 1–3, 0,5 mg 2× hari 4–7, lalu 1 mg 2× selama 12 minggu (mulai 1 minggu sebelum tanggal berhenti). NRT relatif aman pada penyakit jantung stabil; pada kehamilan konseling dulu.`);
}

export function renderKeluhan(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "keluhan", icon: "git-branch", title: "Pendekatan keluhan utama", sub: "Algoritma bercabang: nyeri dada, sesak, sakit kepala (red flags), sinkop, nyeri punggung bawah, demam anak", color: "#e11d48", tabs: [["k", "Algoritma", "git-branch", keluhan]], foot: "Algoritma membantu penalaran awal; pertimbangkan konteks pasien dan kegawatan." }); }
export function renderVertigo(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "vertigo", icon: "rotate-3d", title: "Vertigo", sub: "HINTS sentral vs perifer, Dix-Hallpike, manuver Epley beranimasi 3D, vertigo episodik lain", color: "#7c3aed", tabs: [["v", "Vertigo", "rotate-3d", vertigo]] }); }
export function renderHemato(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "hemato", icon: "droplet", title: "Hematologi praktis", sub: "Anemia berdasarkan MCV, indeks Mentzer & retikulosit, apusan darah tepi, trombositopenia & pansitopenia", color: "#b91c1c", tabs: [["h", "Hematologi", "droplet", hemato]] }); }
export function renderKardio(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "kardio", icon: "heart-pulse", title: "Hipertensi & gagal jantung", sub: "Pilihan antihipertensi sesuai komorbid, tahapan & target, kategori risiko kardiovaskular & target LDL, titrasi 4 pilar gagal jantung", color: "#e11d48", tabs: [["ht", "Hipertensi & risiko", "activity", HT], ["gj", "Gagal jantung", "heart", gj]] }); }
export function renderParu(hub: HubView, el: HTMLElement) { refPage(hub, el, { key: "paru", icon: "wind", title: "Asma, PPOK & berhenti merokok", sub: "GINA 2024, GOLD 2024, skor ACT, memilih inhaler, Fagerström, konseling 5A/5R, dosis NRT", color: "#0284c7", tabs: [["asma", "Asma & PPOK", "wind", (h, e) => { scoreCalc(h, e, { id: "act", t: "Asthma Control Test (ACT, usia ≥ 12 th)", items: ACT, bands: [[5, "Tidak terkontrol (≤ 19)", "red", "Periksa teknik inhaler & kepatuhan, lalu naikkan 1 step"], [20, "Terkontrol baik (20–24)", "green", "Pertahankan; pertimbangkan turun step setelah 3 bulan stabil"], [25, "Terkontrol total (25)", "green"]] }); md(e, ASMA); }], ["rokok", "Berhenti merokok", "cigarette-off", rokok]] }); }
export const _g4 = { TREES, ACT };

