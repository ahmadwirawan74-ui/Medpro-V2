/**
 * MedPro 3.8 — Data segmen IGD: primary survey ABCDE, penanda waktu kritis, bundel kegawatan dengan dosis menurut BB,
 * template catatan tindakan (dengan kode ICD-9-CM), dan edukasi pulang + tanda bahaya.
 * Rujukan: ATLS 10th ed. (ACS 2018); Surviving Sepsis Campaign 2021; PERKI Pedoman Tata Laksana SKA 2024; AHA/ASA
 * Acute Ischemic Stroke 2019; ADA/PERKENI Krisis Hiperglikemia; WAO Anaphylaxis Guidance 2020; Neurocritical Care
 * Society Status Epilepticus 2012; WHO/POGI Perdarahan Pascapersalinan 2023; POGI Preeklamsia 2016; GINA 2024;
 * ADA Standards of Care 2025 (hipoglikemia); Brain Trauma Foundation 2016. Dosis wajib dicek ulang sebelum diberikan.
 */
export const f1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString("id-ID");
export const f0 = (n: number) => Math.round(n).toLocaleString("id-ID");

// ------------------------------------------------------------------ ABCDE
export interface AStep { k: string; t: string; e: string; c: string; checks: string[]; acts: { t: string; timer?: string; d?: (w: number) => string }[] }
export const ABCDE: AStep[] = [
	{ k: "A", t: "Airway", e: "🫁", c: "#dc2626", checks: ["Pasien bicara jelas (jalan napas paten)", "Snoring / gurgling / stridor", "Benda asing, darah, atau muntahan di mulut", "Curiga cedera servikal (mekanisme trauma)"],
		acts: [{ t: "Head tilt–chin lift / jaw thrust" }, { t: "Suction orofaring" }, { t: "Pasang OPA/NPA" }, { t: "Kolar servikal / imobilisasi" }, { t: "Airway definitif (intubasi) — konsul" }] },
	{ k: "B", t: "Breathing", e: "💨", c: "#f97316", checks: ["Laju napas & SpO₂ dinilai", "Gerak dada simetris", "Suara napas kanan = kiri", "Trakea di tengah, tidak ada emfisema subkutis", "Tidak ada retraksi / napas cuping hidung"],
		acts: [{ t: "O₂ nasal kanul 2–4 L/mnt" }, { t: "O₂ masker NRM 10–15 L/mnt" }, { t: "Nebulisasi salbutamol" }, { t: "Ventilasi BVM" }, { t: "Needle decompression (ICS 4–5 linea aksilaris anterior)" }, { t: "Kasa 3 sisi (luka dada terbuka)" }] },
	{ k: "C", t: "Circulation", e: "❤️", c: "#e11d48", checks: ["Nadi & CRT (≤ 2 detik)", "Akral hangat", "Tidak ada perdarahan aktif", "TD & MAP ≥ 65 mmHg", "JVP / bunyi jantung dinilai"],
		acts: [{ t: "Pasang 2 jalur IV kateter besar (16–18G)" }, { t: "Ambil darah: DL, GDS, elektrolit, ureum-kreatinin, cross-match" }, { t: "Bolus kristaloid", d: (w) => `NaCl 0,9%/RL ${f0(w * 20)} mL (20 mL/kg) cepat, nilai ulang` }, { t: "Bebat tekan / turniket" }, { t: "EKG 12 sadapan + monitor", timer: "ekg" }, { t: "Kateter urin (pantau diuresis)" }, { t: "Bidai panggul (curiga fraktur pelvis)" }] },
	{ k: "D", t: "Disability", e: "🧠", c: "#7c3aed", checks: ["GCS / AVPU", "Pupil: ukuran, isokor, refleks cahaya", "Lateralisasi / defisit fokal", "GDS diperiksa", "Kejang?"],
		acts: [{ t: "Cek GDS" }, { t: "Dekstrosa 40% IV", d: (w) => w < 40 ? `D10% ${f0(w * 2)}–${f0(w * 5)} mL (2–5 mL/kg)` : "D40% 25–50 mL IV, lanjut D10%" }, { t: "Diazepam IV", d: (w) => `${f1(Math.min(10, w * 0.2))} mg IV pelan (0,2 mg/kg, maks 10 mg)` }, { t: "Ulang GCS/pupil tiap 15 menit", timer: "gcs" }, { t: "Posisi miring stabil (recovery)" }] },
	{ k: "E", t: "Exposure", e: "🌡️", c: "#0891b2", checks: ["Seluruh pakaian dibuka & tubuh diperiksa", "Suhu diukur", "Jejas, ruam, petekie, gigitan dicari", "Log-roll: punggung diperiksa", "Cegah hipotermia"],
		acts: [{ t: "Selimut hangat / cairan hangat" }, { t: "Log-roll & periksa punggung" }, { t: "Kompres & antipiretik", d: (w) => `Parasetamol ${f0(Math.min(1000, w * 15))} mg (15 mg/kg)` }] },
];

// ------------------------------------------------------------------ penanda waktu kritis
export const TIMERS: { k: string; t: string; min: number; e: string; g: string }[] = [
	{ k: "ekg", t: "Door-to-EKG (nyeri dada)", min: 10, e: "📈", g: "Jantung" },
	{ k: "needle", t: "Door-to-needle fibrinolitik STEMI", min: 30, e: "💉", g: "Jantung" },
	{ k: "pci", t: "Rujuk PCI primer (FMC-to-device)", min: 120, e: "🚑", g: "Jantung" },
	{ k: "trop", t: "Troponin ulang", min: 180, e: "🧪", g: "Jantung" },
	{ k: "ct", t: "Door-to-CT stroke", min: 25, e: "🧠", g: "Stroke" },
	{ k: "tpa", t: "Door-to-needle stroke (alteplase)", min: 60, e: "⏱️", g: "Stroke" },
	{ k: "abx", t: "Antibiotik sepsis (≤ 1 jam)", min: 60, e: "🦠", g: "Sepsis" },
	{ k: "lakt", t: "Ulang laktat", min: 120, e: "🧪", g: "Sepsis" },
	{ k: "gcs", t: "Ulang GCS & pupil", min: 15, e: "👁️", g: "Monitor" },
	{ k: "ttv15", t: "Ulang TTV (15 menit)", min: 15, e: "🩺", g: "Monitor" },
	{ k: "ttv30", t: "Ulang TTV (30 menit)", min: 30, e: "🩺", g: "Monitor" },
	{ k: "ttv60", t: "Ulang TTV (1 jam)", min: 60, e: "🩺", g: "Monitor" },
	{ k: "nyeri", t: "Nilai ulang nyeri setelah analgesik", min: 30, e: "😣", g: "Monitor" },
	{ k: "adr", t: "Ulang adrenalin IM (anafilaksis)", min: 5, e: "💉", g: "Lainnya" },
	{ k: "mg", t: "Cek refleks/RR/urin (MgSO₄)", min: 60, e: "🤰", g: "Lainnya" },
	{ k: "gds", t: "Ulang GDS (15 menit)", min: 15, e: "🩸", g: "Lainnya" },
	{ k: "obs2", t: "Observasi 2 jam", min: 120, e: "⏳", g: "Lainnya" },
	{ k: "obs6", t: "Observasi 6 jam", min: 360, e: "⏳", g: "Lainnya" },
];

// ------------------------------------------------------------------ bundel kegawatan
export interface BItem { t: string; d?: (w: number, kid: boolean) => string; timer?: string; crit?: boolean }
export interface Bundle { id: string; t: string; e: string; c: string; sub: string; items: BItem[] }
export const BUNDLES: Bundle[] = [
	{ id: "sepsis", t: "Sepsis (Hour-1)", e: "🦠", c: "#dc2626", sub: "qSOFA ≥ 2 / curiga infeksi + disfungsi organ", items: [
		{ t: "Ukur laktat", crit: true }, { t: "Kultur darah 2 set sebelum antibiotik" },
		{ t: "Antibiotik spektrum luas ≤ 1 jam", d: (w, k) => k ? `Seftriakson ${f0(Math.min(2000, w * 80))} mg IV (80 mg/kg/hari, maks 2 g)` : "Seftriakson 2 g IV (sesuaikan sumber infeksi & pola kuman)", timer: "abx", crit: true },
		{ t: "Kristaloid bila hipotensi/laktat ≥ 4", d: (w, k) => k ? `${f0(w * 10)}–${f0(w * 20)} mL bolus (10–20 mL/kg), nilai ulang tiap bolus` : `${f0(w * 30)} mL (30 mL/kg) dalam 3 jam pertama` },
		{ t: "Vasopresor bila MAP < 65 setelah cairan", d: (w) => `Norepinefrin 0,05–0,5 mcg/kg/mnt = ${f1(w * 0.05 * 60 / 1000)}–${f1(w * 0.5 * 60 / 1000)} mg/jam` },
		{ t: "Target diuresis", d: (w) => `≥ 0,5 mL/kg/jam = ${f0(w * 0.5)} mL/jam (pasang kateter urin)` }, { t: "Ulang laktat 2–4 jam bila awal > 2", timer: "lakt" }, { t: "Cari & kendalikan sumber infeksi" } ] },
	{ id: "ska", t: "Sindrom koroner akut", e: "🫀", c: "#e11d48", sub: "Nyeri dada tipikal > 20 menit", items: [
		{ t: "EKG 12 sadapan ≤ 10 menit", timer: "ekg", crit: true }, { t: "Aspirin kunyah", d: () => "160–320 mg (bila belum minum & tidak alergi)", crit: true },
		{ t: "Antiplatelet kedua", d: () => "Klopidogrel 300 mg (600 mg bila PCI; usia > 75 th: 75 mg pada fibrinolisis) atau ticagrelor 180 mg" },
		{ t: "Nitrat sublingual", d: () => "ISDN 5 mg SL, ulang tiap 5 menit maks 3× — tidak bila TD sistolik < 90, infark ventrikel kanan, atau PDE-5 inhibitor < 48 jam" },
		{ t: "O₂ hanya bila SpO₂ < 90%" }, { t: "Analgesik bila nyeri menetap", d: () => "Morfin 2–4 mg IV pelan, ulang 5–15 menit" },
		{ t: "Antikoagulan", d: (w) => `Enoksaparin ${f0(w)} mg SC (1 mg/kg) tiap 12 jam; ≥ 75 th: 0,75 mg/kg = ${f0(w * 0.75)} mg` },
		{ t: "STEMI: reperfusi", d: () => "Fibrinolitik ≤ 30 menit (streptokinase 1,5 juta IU dalam 30–60 menit) bila PCI tidak mungkin ≤ 120 menit", timer: "needle", crit: true }, { t: "Troponin awal & ulang 3 jam", timer: "trop" } ] },
	{ id: "stroke", t: "Stroke akut", e: "🧠", c: "#7c3aed", sub: "BE-FAST positif", items: [
		{ t: "Catat onset / terakhir terlihat normal", crit: true }, { t: "GDS segera (singkirkan hipoglikemia)", crit: true }, { t: "NIHSS & GCS" },
		{ t: "CT kepala tanpa kontras ≤ 25 menit", timer: "ct", crit: true },
		{ t: "Kontrol TD", d: () => "Kandidat trombolisis: < 185/110 sebelum & < 180/105 setelah; bukan kandidat: turunkan hanya bila > 220/120" },
		{ t: "Alteplase (onset ≤ 4,5 jam, tanpa kontraindikasi)", d: (w) => { const tot = Math.min(90, w * 0.9); return `Total ${f1(tot)} mg (0,9 mg/kg, maks 90): bolus ${f1(tot * 0.1)} mg dalam 1 menit, sisa ${f1(tot * 0.9)} mg dalam 60 menit`; }, timer: "tpa" },
		{ t: "Skrining menelan sebelum makan/minum/obat oral" }, { t: "Posisi kepala 0–30°, O₂ bila SpO₂ < 94%" } ] },
	{ id: "kad", t: "Ketoasidosis diabetik", e: "🩸", c: "#ea580c", sub: "GD > 250, keton +, pH < 7,3 / HCO₃ < 18", items: [
		{ t: "Cairan jam pertama", d: (w, k) => k ? `NaCl 0,9% ${f0(w * 10)} mL (10 mL/kg) dalam 1 jam — hati-hati edema serebri` : `NaCl 0,9% ${f0(w * 15)}–${f0(w * 20)} mL (15–20 mL/kg) ≈ 1–1,5 L`, crit: true },
		{ t: "Cek kalium SEBELUM insulin", d: () => "K < 3,3: tunda insulin, koreksi KCl 20–30 mEq/jam dulu", crit: true },
		{ t: "Insulin reguler IV kontinu", d: (w, k) => k ? `${f1(w * 0.05)}–${f1(w * 0.1)} U/jam (0,05–0,1 U/kg/jam), tanpa bolus` : `${f1(w * 0.1)} U/jam (0,1 U/kg/jam) atau ${f1(w * 0.14)} U/jam tanpa bolus` },
		{ t: "Kalium dalam cairan", d: () => "K 3,3–5,2: KCl 20–30 mEq per liter cairan; K > 5,2: tunda, cek ulang 2 jam" },
		{ t: "GD < 250: ganti D5% + NaCl 0,45%", d: () => "Target penurunan GD 50–75 mg/dL/jam" }, { t: "GDS tiap jam, elektrolit tiap 2–4 jam" }, { t: "Cari pencetus (infeksi, putus insulin, SKA)" } ] },
	{ id: "anaf", t: "Anafilaksis", e: "⚠️", c: "#db2777", sub: "Gejala kulit + napas/sirkulasi/GI mendadak", items: [
		{ t: "Hentikan pencetus, panggil bantuan" },
		{ t: "Adrenalin 1 mg/mL IM paha anterolateral", d: (w, k) => { const mg = Math.min(k ? 0.3 : 0.5, w * 0.01); return `${mg.toFixed(2).replace(".", ",")} mg = ${mg.toFixed(2).replace(".", ",")} mL (0,01 mg/kg, maks ${k ? "0,3" : "0,5"} mg); ulang tiap 5–15 menit`; }, timer: "adr", crit: true },
		{ t: "Baringkan, tungkai diangkat (duduk bila sesak)" }, { t: "O₂ 6–8 L/mnt (NRM)" },
		{ t: "Cairan cepat", d: (w, k) => k ? `NaCl 0,9% ${f0(w * 20)} mL (20 mL/kg)` : "NaCl 0,9% 1–2 L cepat" },
		{ t: "Salbutamol nebul bila bronkospasme" },
		{ t: "Terapi tambahan (bukan pengganti adrenalin)", d: (w) => `Difenhidramin ${f0(Math.min(50, w))} mg IV; metilprednisolon ${f0(Math.min(125, w * 1))}–${f0(Math.min(125, w * 2))} mg IV` },
		{ t: "Observasi ≥ 6–12 jam (reaksi bifasik)", timer: "obs6" } ] },
	{ id: "se", t: "Status epileptikus", e: "⚡", c: "#9333ea", sub: "Kejang ≥ 5 menit / berulang tanpa sadar", items: [
		{ t: "0–5 mnt: ABC, O₂, posisi miring, GDS", crit: true },
		{ t: "5–20 mnt: benzodiazepin", d: (w) => `Diazepam ${f1(Math.min(10, w * 0.2))} mg IV (0,2 mg/kg) · rektal ${f1(Math.min(w < 12 ? 5 : 10, w * 0.5))} mg · atau midazolam IM ${w > 40 ? 10 : 5} mg — boleh diulang 1×`, crit: true },
		{ t: "Hipoglikemia/alkohol", d: () => "Tiamin 100 mg IV lalu D40% 50 mL (dewasa)" },
		{ t: "20–40 mnt: obat lini kedua", d: (w) => `Fenitoin ${f0(w * 20)} mg IV (20 mg/kg, ≤ 50 mg/mnt dalam NaCl, monitor EKG) · atau valproat ${f0(Math.min(3000, w * 40))} mg · atau levetirasetam ${f0(Math.min(4500, w * 60))} mg` },
		{ t: "> 40 mnt (refrakter): ICU, intubasi, infus midazolam/propofol — rujuk" } ] },
	{ id: "hpp", t: "Perdarahan pascapersalinan", e: "🩸", c: "#be123c", sub: "Perdarahan ≥ 500 mL / syok pascapersalinan", items: [
		{ t: "Panggil bantuan, 2 jalur IV besar, ambil darah & cross-match", crit: true }, { t: "Masase uterus", crit: true },
		{ t: "Oksitosin", d: () => "10 IU IM, lalu 20–40 IU dalam 1 L kristaloid 60 tetes/menit", crit: true },
		{ t: "Asam traneksamat ≤ 3 jam", d: () => "1 g IV dalam 10 menit; ulang 1 g bila masih berdarah setelah 30 menit" },
		{ t: "Uterotonika lain", d: () => "Metilergometrin 0,2 mg IM (tidak pada hipertensi) · misoprostol 800 mcg SL" },
		{ t: "Cari 4T: Tonus, Trauma (robekan), Tissue (sisa plasenta), Thrombin" }, { t: "Kateter urin, KBI/KBE bila atonia menetap" }, { t: "Transfusi & rujuk bila tidak terkontrol" } ] },
	{ id: "pe", t: "Preeklamsia berat / eklampsia", e: "🤰", c: "#c026d3", sub: "TD ≥ 160/110 atau kejang pada kehamilan", items: [
		{ t: "MgSO₄ dosis awal", d: () => "4 g IV (MgSO₄ 20%, 20 mL) dalam 15–20 menit", crit: true },
		{ t: "MgSO₄ rumatan", d: () => "1 g/jam (6 g dalam 500 mL RL 28 tetes/menit) selama 24 jam", timer: "mg" },
		{ t: "Syarat MgSO₄ terpenuhi", d: () => "Refleks patela +, RR ≥ 16x/mnt, urin ≥ 30 mL/jam; siapkan antidot kalsium glukonat 10% 10 mL IV" },
		{ t: "Antihipertensi bila ≥ 160/110", d: () => "Nifedipin 10 mg oral, ulang 30 menit (maks 120 mg/24 jam)" },
		{ t: "Kateter urin, pantau DJJ" }, { t: "Rujuk / terminasi kehamilan sesuai indikasi" } ] },
	{ id: "asma", t: "Asma eksaserbasi berat", e: "🌬️", c: "#0284c7", sub: "Bicara kata per kata, SpO₂ < 90%, PEF < 50%", items: [
		{ t: "O₂ target SpO₂ 93–95% (anak 94–98%)", crit: true },
		{ t: "Salbutamol nebul tiap 20 menit × 3", d: (w, k) => k ? `${w < 20 ? "2,5" : "5"} mg per nebul` : "5 mg per nebul", crit: true },
		{ t: "Ipratropium bromida", d: (w, k) => k ? "0,25 mg dicampur nebul salbutamol" : "0,5 mg dicampur nebul salbutamol" },
		{ t: "Kortikosteroid sistemik", d: (w, k) => k ? `Prednison ${f0(Math.min(40, w * 1))}–${f0(Math.min(40, w * 2))} mg oral` : "Metilprednisolon 40–80 mg IV atau prednison 40–50 mg oral" },
		{ t: "MgSO₄ IV bila tidak membaik", d: (w, k) => k ? `${f0(Math.min(2000, w * 40))} mg dalam 20 menit (25–75 mg/kg)` : "2 g IV dalam 20 menit" },
		{ t: "Evaluasi ulang 1 jam (SpO₂, PEF, kerja napas)", timer: "ttv60" } ] },
	{ id: "hipo", t: "Hipoglikemia", e: "🍬", c: "#f59e0b", sub: "GDS < 70 mg/dL", items: [
		{ t: "Sadar: 15–20 g glukosa oral (3 sdm gula/150 mL jus)" },
		{ t: "Tidak sadar: dekstrosa IV", d: (w, k) => k ? `D10% ${f0(w * 2)}–${f0(w * 5)} mL (2–5 mL/kg)` : "D40% 25–50 mL IV bolus", crit: true },
		{ t: "Ulang GDS 15 menit", timer: "gds" }, { t: "Lanjut D10% rumatan & makan" }, { t: "Sulfonilurea/insulin kerja panjang: observasi ≥ 24 jam" } ] },
	{ id: "syok", t: "Syok hemoragik / trauma", e: "🚑", c: "#b91c1c", sub: "Trauma dengan takikardi, hipotensi, akral dingin", items: [
		{ t: "Hentikan perdarahan eksternal (bebat tekan/turniket)", crit: true }, { t: "2 jalur IV besar, darah untuk cross-match" },
		{ t: "Kristaloid hangat awal", d: (w, k) => k ? `${f0(w * 20)} mL (20 mL/kg)` : "1 L, lalu nilai respons (cepat/sementara/tidak)" },
		{ t: "Asam traneksamat ≤ 3 jam", d: (w, k) => k ? `${f0(Math.min(1000, w * 15))} mg IV (15 mg/kg)` : "1 g IV dalam 10 menit, lalu 1 g dalam 8 jam" },
		{ t: "Transfusi PRC dini (rasio 1:1:1 bila protokol transfusi masif)" }, { t: "Hipotensi permisif (sistolik 80–90) — kecuali cedera kepala" }, { t: "FAST, bidai panggul, rujuk bedah" } ] },
	{ id: "cks", t: "Cedera kepala", e: "🤕", c: "#4f46e5", sub: "Trauma kepala dengan penurunan kesadaran", items: [
		{ t: "GCS & pupil tiap 15 menit", timer: "gcs", crit: true }, { t: "SpO₂ > 94%, sistolik ≥ 100–110 mmHg" }, { t: "Kepala 30°, imobilisasi servikal" },
		{ t: "CT kepala sesuai Canadian CT Head Rule" },
		{ t: "Tanda herniasi: manitol", d: (w) => `${f0(w * 0.25)}–${f0(w * 1)} g IV (0,25–1 g/kg) dalam 15–20 menit` }, { t: "Rujuk bedah saraf bila GCS ≤ 13 / lesi di CT" } ] },
];

// ------------------------------------------------------------------ catatan tindakan
export type FieldT = [string, string, "text" | "num" | "opt", string[]?, string?];
export interface ProcT { k: string; t: string; e: string; icd9: string; f: FieldT[]; out: (v: Record<string, string>) => string }
export const PROC_T: ProcT[] = [
	{ k: "hecting", t: "Penjahitan luka (hecting)", e: "🪡", icd9: "86.59", f: [["lok", "Lokasi", "text", undefined, "regio antebrachii sinistra"], ["pj", "Panjang", "num", undefined, "3"], ["dlm", "Kedalaman", "opt", ["sampai subkutis", "sampai fasia", "superfisial"]], ["kont", "Kontaminasi", "opt", ["bersih", "kotor", "terkontaminasi berat"]], ["anest", "Anestesi", "opt", ["lidokain 2% infiltrasi lokal", "blok digital lidokain 2%", "tanpa anestesi"]], ["ml", "Volume anestesi (mL)", "num", undefined, "3"], ["bng", "Benang", "opt", ["nylon 4-0", "nylon 3-0", "nylon 5-0", "polyglactin 3-0 (dalam)", "silk 3-0"]], ["tek", "Teknik", "opt", ["simpul tunggal", "matras vertikal", "matras horizontal", "jelujur"]], ["jml", "Jumlah jahitan", "num", undefined, "4"], ["tt", "Profilaksis tetanus", "opt", ["ATS/TT diberikan", "imunisasi lengkap, tidak perlu", "dianjurkan ke puskesmas"]]],
		out: (v) => `Luka robek di ${v.lok} ukuran ±${v.pj} cm, kedalaman ${v.dlm}, ${v.kont}. Asepsis-antisepsis, anestesi ${v.anest}${v.anest.startsWith("tanpa") ? "" : ` ${v.ml} mL`}. Irigasi NaCl 0,9%, eksplorasi: tidak ada benda asing/cedera tendon. Dijahit ${v.bng} teknik ${v.tek} ${v.jml} jahitan, ditutup kasa steril. ${v.tt}. Edukasi: luka kering, kontrol 3 hari, angkat jahitan 7–10 hari (wajah 5 hari).` },
	{ k: "kateter", t: "Pemasangan kateter urin", e: "🚰", icd9: "57.94", f: [["ind", "Indikasi", "opt", ["retensi urin", "pemantauan diuresis", "persiapan operasi", "hematuria/bekuan"]], ["fr", "Ukuran (Fr)", "num", undefined, "16"], ["bal", "Isi balon (mL)", "num", undefined, "10"], ["urin", "Urin keluar (mL)", "num", undefined, "300"], ["warna", "Warna urin", "opt", ["kuning jernih", "kuning pekat", "kemerahan", "keruh"]]],
		out: (v) => `Indikasi ${v.ind}. Asepsis-antisepsis, jeli lidokain, dipasang kateter Foley ${v.fr} Fr, balon diisi aquades ${v.bal} mL, terfiksasi. Urin keluar ${v.urin} mL ${v.warna}. Pasien tidak mengeluh nyeri; urine bag di bawah setinggi kandung kemih.` },
	{ k: "ngt", t: "Pemasangan NGT", e: "🧵", icd9: "96.07", f: [["ind", "Indikasi", "opt", ["dekompresi lambung", "pemberian makan/obat", "bilas lambung", "perdarahan saluran cerna atas (evaluasi)"]], ["fr", "Ukuran (Fr)", "num", undefined, "16"], ["pj", "Panjang masuk (cm)", "num", undefined, "55"], ["kon", "Konfirmasi posisi", "opt", ["aspirasi cairan lambung (pH ≤ 5)", "auskultasi udara epigastrium", "foto toraks"]], ["isi", "Isi lambung", "opt", ["cairan jernih", "cairan kehijauan", "kopi (coffee ground)", "darah segar", "tidak ada"]]],
		out: (v) => `Indikasi ${v.ind}. NGT ${v.fr} Fr dipasang via hidung, kedalaman ${v.pj} cm (NEX), dikonfirmasi dengan ${v.kon}. Isi lambung: ${v.isi}. Difiksasi di hidung.` },
	{ k: "reposisi", t: "Reposisi / imobilisasi", e: "🦴", icd9: "79.00", f: [["lok", "Lokasi", "text", undefined, "fraktur radius distal sinistra"], ["jenis", "Tindakan", "opt", ["reposisi tertutup + gips/spalk", "pemasangan bidai (spalk)", "reposisi dislokasi", "imobilisasi arm sling"]], ["anest", "Anestesi/analgesi", "opt", ["hematoma block lidokain", "analgesik IV", "tanpa anestesi"]], ["nvd", "Neurovaskular distal pasca", "opt", ["baik (nadi teraba, CRT < 2 dtk, sensorik-motorik baik)", "terganggu — konsul segera"]]],
		out: (v) => `${v.jenis} pada ${v.lok} dengan ${v.anest}. Neurovaskular distal sebelum: baik; sesudah: ${v.nvd}. Rontgen kontrol dianjurkan. Edukasi elevasi, tanda sindrom kompartemen (nyeri hebat, kesemutan, pucat) — segera kembali.` },
	{ k: "insisi", t: "Insisi & drainase abses", e: "🔪", icd9: "86.04", f: [["lok", "Lokasi", "text", undefined, "regio gluteus dekstra"], ["uk", "Ukuran (cm)", "text", undefined, "3 × 2"], ["pus", "Pus keluar (mL)", "num", undefined, "5"], ["tamp", "Tampon", "opt", ["tampon kasa betadin", "drain karet", "tanpa tampon"]]],
		out: (v) => `Abses di ${v.lok} ukuran ${v.uk} cm, fluktuasi +. Asepsis-antisepsis, anestesi lidokain 2% infiltrasi, insisi, pus keluar ±${v.pus} mL, lokulasi dilepas, irigasi NaCl 0,9%, dipasang ${v.tamp}, ditutup kasa. Ganti balut tiap hari, kontrol 2 hari.` },
	{ k: "infus", t: "Pemasangan infus", e: "💧", icd9: "38.93", f: [["lok", "Lokasi", "text", undefined, "vena metakarpal dorsalis sinistra"], ["g", "Kateter IV (G)", "opt", ["20G", "18G", "22G", "24G", "16G"]], ["cair", "Cairan", "text", undefined, "RL"], ["tts", "Tetesan", "text", undefined, "20 tpm"]],
		out: (v) => `Terpasang IV line kateter ${v.g} di ${v.lok}, sekali tusuk, darah balik +, cairan ${v.cair} ${v.tts}, terfiksasi baik.` },
	{ k: "nebu", t: "Nebulisasi", e: "🌫️", icd9: "93.94", f: [["obat", "Obat", "opt", ["salbutamol 2,5 mg", "salbutamol 5 mg", "salbutamol + ipratropium (Combivent)", "budesonid 0,5 mg", "NaCl 3%"]], ["ke", "Nebul ke-", "num", undefined, "1"], ["res", "Respons", "opt", ["membaik — sesak berkurang, wheezing berkurang", "parsial — ulang nebul", "tidak membaik — eskalasi terapi"]], ["spo2", "SpO₂ setelah (%)", "num", undefined, "96"]],
		out: (v) => `Nebulisasi ke-${v.ke} dengan ${v.obat}, 10–15 menit via masker. Respons: ${v.res}; SpO₂ setelah ${v.spo2}%.` },
	{ k: "rawat", t: "Rawat luka / debridemen", e: "🩹", icd9: "86.28", f: [["lok", "Lokasi", "text", undefined, "regio cruris dekstra"], ["jenis", "Jenis luka", "opt", ["luka lecet (ekskoriasi)", "luka bakar derajat II", "ulkus", "luka gigitan", "luka tusuk"]], ["uk", "Ukuran", "text", undefined, "4 × 3 cm"], ["tindak", "Tindakan", "opt", ["irigasi & debridemen jaringan nekrotik", "irigasi & dressing", "pecah bula + silver sulfadiazin"]]],
		out: (v) => `${v.jenis} di ${v.lok} ukuran ${v.uk}. Dilakukan ${v.tindak} dengan NaCl 0,9%, ditutup kasa steril/dressing. Edukasi perawatan luka dan tanda infeksi.` },
	{ k: "ba", t: "Ekstraksi benda asing", e: "🔎", icd9: "98.11", f: [["lok", "Lokasi", "opt", ["telinga", "hidung", "mata (konjungtiva/kornea superfisial)", "kulit/subkutis", "tenggorok/faring"]], ["benda", "Benda", "text", undefined, "biji jagung"], ["alat", "Alat", "opt", ["pinset/forsep aligator", "pengait serumen", "spuit irigasi", "jarum 25G (kornea)", "insisi kecil"]], ["has", "Hasil", "opt", ["berhasil utuh, tidak ada sisa", "berhasil sebagian — rujuk THT/mata", "gagal — rujuk"]]],
		out: (v) => `Benda asing ${v.benda} di ${v.lok}, diekstraksi dengan ${v.alat}. Hasil: ${v.has}. Pemeriksaan pasca: tidak tampak perdarahan/laserasi bermakna.` },
	{ k: "kuku", t: "Ekstraksi kuku (unguis incarnatus)", e: "💅", icd9: "86.23", f: [["jari", "Jari", "text", undefined, "hallux dekstra"], ["jenis", "Tindakan", "opt", ["ekstraksi parsial (wedge)", "ekstraksi total"]]],
		out: (v) => `Unguis incarnatus ${v.jari}. Blok digital lidokain 2%, dilakukan ${v.jenis}, perdarahan dirawat, ditutup kasa + salep antibiotik. Kontrol 2–3 hari.` },
	{ k: "ekg", t: "Perekaman EKG", e: "📈", icd9: "89.52", f: [["ritme", "Irama", "opt", ["sinus", "fibrilasi atrium", "takikardi supraventrikular", "blok AV", "VT"]], ["hr", "Laju (x/mnt)", "num", undefined, "80"], ["st", "ST-T", "opt", ["normal", "ST elevasi", "ST depresi", "T inversi", "LBBB baru"]], ["lok", "Lokasi (bila ada)", "text", undefined, ""]],
		out: (v) => `EKG 12 sadapan: irama ${v.ritme}, laju ${v.hr} x/mnt, ST-T ${v.st}${v.lok ? " di " + v.lok : ""}.` },
	{ k: "bilas", t: "Bilas lambung", e: "🧴", icd9: "96.33", f: [["zat", "Zat tertelan", "text", undefined, ""], ["vol", "Volume bilas (mL)", "num", undefined, "2000"], ["has", "Hasil", "text", undefined, "cairan jernih pada akhir bilasan"]],
		out: (v) => `Bilas lambung (indikasi: ${v.zat || "keracunan oral < 1 jam"}) via NGT dengan NaCl 0,9% hangat total ${v.vol} mL bertahap 200–300 mL; hasil ${v.has}. Posisi miring kiri, jalan napas aman.` },
];

// ------------------------------------------------------------------ edukasi pulang
export const EDU_PULANG: [RegExp, string, string[]][] = [
	[/demam|febris|dbd|dengue|tifoid/i, "Demam", ["Minum banyak (≥ 2 L/hari), istirahat, kompres hangat", "Obat penurun panas sesuai aturan", "Kembali bila: demam > 3 hari, mimisan/gusi berdarah, bintik merah, muntah terus, nyeri perut hebat, lemas/pingsan, kaki-tangan dingin"]],
	[/diare|gea|mencret/i, "Diare", ["Oralit tiap BAB cair (anak: zink 10 hari)", "Makan seperti biasa, porsi kecil sering, hindari pedas/santan", "Kembali bila: lemas, mata cekung, tidak BAK > 6 jam, BAB berdarah, muntah terus, demam tinggi"]],
	[/kepala|cks|ckr|trauma kapitis|head/i, "Cedera kepala", ["Didampingi orang dewasa 24 jam, bangunkan tiap 2–3 jam malam pertama", "Hindari aktivitas berat & alkohol", "Kembali SEGERA bila: muntah berulang, nyeri kepala makin berat, kejang, lemah sebelah, bicara pelo, sulit dibangunkan, cairan keluar dari hidung/telinga"]],
	[/luka|vulnus|hecting|laserasi|abses/i, "Luka", ["Jaga luka kering 24–48 jam, ganti balut bila basah", "Minum obat sesuai resep, kontrol 3 hari", "Kembali bila: luka bengkak, merah, bernanah, berbau, demam, kesemutan/kaku rahang"]],
	[/dada|ska|angina|nstemi|stemi/i, "Nyeri dada", ["Minum obat jantung teratur, jangan berhenti sendiri", "Batasi garam, berhenti merokok", "Kembali SEGERA bila nyeri dada > 15 menit, keringat dingin, sesak, pingsan"]],
	[/asma|sesak|ppok|bronk/i, "Sesak / asma", ["Gunakan inhaler sesuai cara yang diajarkan, bawa pelega", "Hindari pencetus (asap, debu, dingin)", "Kembali bila: inhaler tidak mempan, bicara terputus, bibir kebiruan"]],
	[/hipertensi|ht\b|tekanan darah/i, "Hipertensi", ["Minum obat setiap hari, kurangi garam (< 1 sdt/hari)", "Kembali bila: nyeri kepala hebat, nyeri dada, lemah sebelah, pandangan kabur"]],
	[/kejang|epilep/i, "Kejang", ["Minum obat antikejang teratur", "Saat kejang: miringkan, jangan masukkan benda ke mulut, catat lama kejang", "Kembali bila kejang > 5 menit atau berulang"]],
	[/nyeri perut|dispepsia|gastritis|maag/i, "Nyeri perut", ["Makan teratur porsi kecil, hindari pedas, asam, kopi", "Kembali bila: nyeri berpindah ke kanan bawah, muntah darah/BAB hitam, perut keras, demam"]],
];
export const EDU_UMUM = ["Minum obat sesuai resep sampai habis (antibiotik)", "Istirahat cukup, makan bergizi", "Kembali ke IGD bila keluhan memberat atau muncul keluhan baru"];
export function eduFor(cc: string, dx: string): string {
	const txt = `${cc} ${dx}`;
	const hits = EDU_PULANG.filter(([re]) => re.test(txt));
	const L: string[] = [];
	for (const [, t, items] of hits) { L.push(`*${t}*`); items.forEach((i) => L.push(`• ${i}`)); }
	if (!hits.length) EDU_UMUM.forEach((i) => L.push(`• ${i}`));
	return L.join("\n");
}

// ------------------------------------------------------------------ bantu triase (ESI)
export const ESI_Q = [
	{ q: "Butuh tindakan penyelamatan nyawa SEGERA?", s: "Henti napas/jantung, intubasi, syok, tidak responsif, SpO₂ < 90% dengan O₂", yes: 1 },
	{ q: "Situasi risiko tinggi / bingung-letargi / nyeri hebat (≥ 7)?", s: "Nyeri dada khas, stroke, sepsis, perdarahan, keracunan, ide bunuh diri", yes: 2 },
];
export const RES_OPTS = ["Lab darah", "Rontgen/CT", "Cairan IV", "Obat IV/IM/nebul", "Konsul spesialis", "Tindakan (jahit/kateter)"];
