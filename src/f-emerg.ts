/**
 * MedPro 1.2 — Gawat darurat interaktif + pencatat Code Blue.
 * Algoritma mengikuti AHA 2020 (pembaruan fokus 2023/2025), WAO 2020 (anafilaksis), AES 2016/ESETT (status epileptikus),
 * dan konsensus ADA/EASD 2024 (krisis hiperglikemia). Ditulis ulang ringkas; selalu ikuti protokol RS setempat.
 */
import { ingatPasien, isianObjek } from "./shell/state";
import { setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { play } from "./sound";
import { addCpptNote, docName, patientById, patientSelect } from "./f-common";
import { askText, alertBox, backBar, badge, btn, bullets, card, checklist, copy, empty, fmtN, grid, jam, listItem, mmss, note, num, pageHead, pdfBuild, pdfSave, save, seg, steps, store, tabs, tgl, ticker, tile, toN, uid, Tone } from "./kit";
import { tanya } from "./ui/ds";

// ================================================================ alur keputusan
export interface FNode { t: string; tone?: Tone; d?: string[]; dose?: string[]; warn?: string; opts?: { l: string; to: string; tone?: Tone }[]; end?: boolean }
export interface Flow { id: string; name: string; icon: string; color: string; sub: string; start: string; nodes: Record<string, FNode>; src: string }

export const FLOWS: Flow[] = [
	{
		id: "bls", name: "BLS dewasa", icon: "hand-heart", color: "#e11d48", sub: "Bantuan hidup dasar: kenali henti jantung, RJP berkualitas, AED", start: "a", src: "AHA BLS 2020/2025",
		nodes: {
			a: { t: "Pastikan lingkungan aman, cek respons", d: ["Tepuk bahu dan panggil dengan keras.", "Tidak respons → minta tolong, aktifkan sistem gawat darurat (code blue), minta AED/defibrilator."], opts: [{ l: "Tidak respons", to: "b", tone: "red" }, { l: "Respons", to: "ok" }] },
			b: { t: "Cek napas & nadi karotis bersamaan (≤10 detik)", opts: [{ l: "Tidak bernapas / gasping, nadi tidak teraba", to: "cpr", tone: "red" }, { l: "Tidak bernapas normal, nadi ada", to: "rb", tone: "amber" }, { l: "Napas normal, nadi ada", to: "ok" }] },
			rb: { t: "Napas bantuan", d: ["1 napas tiap 6 detik (10x/menit) dengan bag-valve-mask.", "Cek nadi tiap 2 menit; bila nadi hilang → mulai RJP.", "Curiga overdosis opioid → nalokson 0,4–2 mg IV/IM/IN."], opts: [{ l: "Nadi hilang", to: "cpr", tone: "red" }] },
			cpr: { t: "Mulai RJP 30:2", tone: "red", d: ["Tekan di setengah bawah sternum, kedalaman 5–6 cm, kecepatan 100–120x/menit.", "Biarkan dada mengembang penuh, minimalkan jeda (<10 detik).", "Ganti kompresor tiap 2 menit.", "Jalan napas lanjut terpasang → kompresi kontinu + 1 napas tiap 6 detik."], opts: [{ l: "AED/defibrilator datang", to: "aed" }] },
			aed: { t: "Nyalakan AED, tempel pad, analisis irama", opts: [{ l: "Irama dapat dikejut (VF/VT tanpa nadi)", to: "shock", tone: "red" }, { l: "Tidak dapat dikejut", to: "noshock" }] },
			shock: { t: "Berikan 1 kejutan, segera lanjut RJP 2 menit", tone: "red", d: ["Pastikan tidak ada yang menyentuh pasien.", "Jangan cek nadi setelah kejut — langsung kompresi."], opts: [{ l: "Analisis lagi setelah 2 menit", to: "aed" }, { l: "Buka ACLS henti jantung", to: "@acls" }] },
			noshock: { t: "Lanjut RJP 2 menit, analisis ulang", d: ["Lanjutkan sampai tim ALS mengambil alih atau pasien bergerak."], opts: [{ l: "Analisis lagi", to: "aed" }, { l: "Buka ACLS henti jantung", to: "@acls" }] },
			ok: { t: "Pantau, posisi pemulihan bila perlu", d: ["Nilai ABCDE, cari penyebab, tunggu tim datang."], end: true },
		},
	},
	{
		id: "acls", name: "ACLS henti jantung", icon: "heart-pulse", color: "#dc2626", sub: "VF/pVT dan asistol/PEA dengan dosis obat", start: "a", src: "AHA ACLS 2020/2025",
		nodes: {
			a: { t: "Mulai RJP, beri O₂, pasang monitor/defibrilator", tone: "red", d: ["Gunakan tombol Code Blue di tab pertama untuk mencatat waktu."], opts: [{ l: "VF / VT tanpa nadi", to: "vf", tone: "red" }, { l: "Asistol / PEA", to: "pea", tone: "amber" }] },
			vf: { t: "Kejut (shock)", tone: "red", dose: ["Bifasik: 120–200 J (sesuai rekomendasi alat; bila tidak tahu pakai maksimal)", "Monofasik: 360 J", "Anak: 2 J/kg → 4 J/kg → ≥4 J/kg (maks 10 J/kg atau dosis dewasa)"], d: ["Langsung RJP 2 menit setelah kejut.", "Pasang akses IV/IO."], opts: [{ l: "Cek irama: masih VF/pVT", to: "vf2", tone: "red" }, { l: "Asistol/PEA", to: "pea" }, { l: "ROSC", to: "rosc", tone: "green" }] },
			vf2: { t: "Kejut ke-2 → RJP 2 menit + EPINEFRIN", tone: "red", dose: ["Epinefrin 1 mg IV/IO, ulang tiap 3–5 menit (anak 0,01 mg/kg = 0,1 mL/kg larutan 0,1 mg/mL)"], d: ["Pertimbangkan jalan napas lanjut + kapnografi (ETCO₂ <10 mmHg → perbaiki kualitas RJP)."], opts: [{ l: "Cek irama: masih VF/pVT", to: "vf3", tone: "red" }, { l: "Asistol/PEA", to: "pea" }, { l: "ROSC", to: "rosc", tone: "green" }] },
			vf3: { t: "Kejut ke-3 → RJP 2 menit + AMIODARON / LIDOKAIN", tone: "red", dose: ["Amiodaron 300 mg IV/IO bolus; dosis ke-2 150 mg (anak 5 mg/kg, dapat diulang hingga 3x)", "atau Lidokain 1–1,5 mg/kg; berikutnya 0,5–0,75 mg/kg"], d: ["Atasi penyebab reversibel (H & T).", "Ulangi siklus: kejut → RJP 2 menit → epinefrin tiap 3–5 menit → antiaritmia."], opts: [{ l: "Ulangi siklus VF", to: "vf2", tone: "red" }, { l: "Asistol/PEA", to: "pea" }, { l: "ROSC", to: "rosc", tone: "green" }, { l: "Lihat H & T", to: "ht" }] },
			pea: { t: "Epinefrin SECEPATNYA + RJP 2 menit", tone: "amber", dose: ["Epinefrin 1 mg IV/IO, ulang tiap 3–5 menit"], d: ["Jangan dikejut.", "Cari dan atasi penyebab reversibel (H & T).", "Pertimbangkan jalan napas lanjut + kapnografi."], opts: [{ l: "Cek irama: VF/pVT", to: "vf", tone: "red" }, { l: "Tetap asistol/PEA", to: "pea2" }, { l: "ROSC", to: "rosc", tone: "green" }, { l: "Lihat H & T", to: "ht" }] },
			pea2: { t: "Lanjut RJP 2 menit, epinefrin tiap 3–5 menit, atasi penyebab", tone: "amber", d: ["Pertimbangkan menghentikan resusitasi bila tidak ada respons setelah upaya adekuat (ETCO₂ <10 mmHg setelah 20 menit RJP berkualitas mendukung prognosis buruk) — keputusan tim & sesuai kebijakan RS."], opts: [{ l: "Cek irama: VF/pVT", to: "vf", tone: "red" }, { l: "ROSC", to: "rosc", tone: "green" }, { l: "Lihat H & T", to: "ht" }] },
			ht: { t: "Penyebab reversibel (H & T)", d: ["Hipovolemia → cairan/darah", "Hipoksia → oksigenasi, jalan napas", "Hidrogen ion (asidosis) → ventilasi, bikarbonat bila indikasi", "Hipo/hiperkalemia → kalsium glukonat 10% 30 mL / kalsium klorida 10 mL, insulin-dekstrosa, bikarbonat", "Hipotermia → hangatkan", "Tension pneumothorax → dekompresi jarum ICS 4–5 linea aksilaris anterior/mid", "Tamponade jantung → perikardiosentesis", "Toksin → antidot (lihat menu Antidot)", "Trombosis paru → pertimbangkan trombolitik", "Trombosis koroner → PCI/trombolitik setelah ROSC"], opts: [{ l: "Kembali ke VF/pVT", to: "vf2" }, { l: "Kembali ke asistol/PEA", to: "pea2" }] },
			rosc: { t: "ROSC tercapai → perawatan pasca henti jantung", tone: "green", opts: [{ l: "Buka algoritma pasca-ROSC", to: "@rosc" }], end: true },
		},
	},
	{
		id: "rosc", name: "Pasca-ROSC", icon: "activity", color: "#16a34a", sub: "Stabilisasi setelah sirkulasi spontan kembali", start: "a", src: "AHA 2020/2025",
		nodes: {
			a: { t: "Kelola jalan napas & ventilasi", tone: "green", d: ["Pasang jalan napas lanjut bila belum; kapnografi.", "Target SpO₂ 92–98%, PaCO₂ 35–45 mmHg; mulai 10 napas/menit.", "Hindari hiperventilasi dan hiperoksia."], opts: [{ l: "Lanjut: hemodinamik", to: "b" }] },
			b: { t: "Hemodinamik", d: ["Target MAP ≥65 mmHg dan sistolik ≥90 mmHg.", "Kristaloid bolus 1–2 L bila hipovolemik.", "Vasopresor: norepinefrin 0,1–0,5 mcg/kg/menit atau epinefrin 0,1–0,5 mcg/kg/menit (lihat Kalkulator klinis → Obat drip & koreksi)."], opts: [{ l: "Lanjut: EKG 12 sadapan", to: "c" }] },
			c: { t: "EKG 12 sadapan segera", opts: [{ l: "STEMI / curiga oklusi koroner", to: "pci", tone: "red" }, { l: "Tidak", to: "d" }] },
			pci: { t: "Rujuk/aktifkan kateterisasi koroner segera", tone: "red", d: ["Bila PCI tidak tersedia ≤120 menit → pertimbangkan fibrinolitik sesuai indikasi."], opts: [{ l: "Lanjut: status neurologis", to: "d" }] },
			d: { t: "Apakah pasien mengikuti perintah?", opts: [{ l: "Tidak (koma)", to: "ttm", tone: "amber" }, { l: "Ya", to: "e" }] },
			ttm: { t: "Manajemen suhu terarah (TTM)", tone: "amber", d: ["Target 32–37,5°C, cegah demam aktif minimal 36–72 jam (sesuai fasilitas).", "CT kepala, EEG bila tersedia, pantau kejang."], opts: [{ l: "Lanjut", to: "e" }] },
			e: { t: "Perawatan lanjutan", d: ["Cari & atasi penyebab henti jantung.", "Gula darah: hindari hipoglikemia (target 140–180 mg/dL).", "Elektrolit, AGD, laktat, troponin, foto toraks.", "Rawat di ICU / rujuk ke fasilitas yang mampu."], end: true },
		},
	},
	{
		id: "brady", name: "Bradikardia", icon: "heart", color: "#2563eb", sub: "Bradikardia dengan nadi (<50x/menit dan bergejala)", start: "a", src: "AHA ACLS 2020/2025",
		nodes: {
			a: { t: "Nilai & tangani", d: ["Jalan napas, O₂ bila SpO₂ <94%, monitor, akses IV, EKG 12 sadapan.", "Cari penyebab: hipoksia, iskemia, obat (beta-bloker, CCB, digoksin), hiperkalemia, hipotermia."], opts: [{ l: "Ada tanda tidak stabil", to: "b", tone: "red" }, { l: "Stabil", to: "obs" }] },
			obs: { t: "Pantau & observasi", d: ["Tidak stabil = hipotensi, penurunan kesadaran akut, tanda syok, nyeri dada iskemik, gagal jantung akut.", "Konsultasi ahli (blok AV derajat 2 tipe Mobitz II / derajat 3 berisiko memburuk)."], end: true },
			b: { t: "ATROPIN", tone: "red", dose: ["Atropin 1 mg IV bolus, ulang tiap 3–5 menit, maks 3 mg"], d: ["Kurang efektif pada blok derajat tinggi / transplantasi jantung."], opts: [{ l: "Tidak efektif", to: "c", tone: "red" }, { l: "Membaik", to: "obs" }] },
			c: { t: "Pacu transkutan ATAU infus kronotropik", tone: "red", dose: ["Dopamin 5–20 mcg/kg/menit, titrasi", "Epinefrin 2–10 mcg/menit, titrasi", "Pacu transkutan: atur frekuensi 60–80x/menit, naikkan arus hingga capture; beri analgesia/sedasi"], d: ["Konsultasi ahli, siapkan pacu transvena.", "Overdosis beta-bloker/CCB: glukagon, kalsium, insulin dosis tinggi."], end: true },
		},
	},
	{
		id: "tachy", name: "Takikardia", icon: "zap", color: "#f97316", sub: "Takikardia dengan nadi (biasanya ≥150x/menit)", start: "a", src: "AHA ACLS 2020/2025",
		nodes: {
			a: { t: "Nilai & tangani", d: ["Jalan napas, O₂, monitor, akses IV, EKG 12 sadapan bila memungkinkan.", "Cari penyebab: hipoksia, demam, hipovolemia, nyeri, sepsis."], opts: [{ l: "Tidak stabil", to: "cv", tone: "red" }, { l: "Stabil", to: "w" }] },
			cv: { t: "KARDIOVERSI TERSINKRONISASI", tone: "red", dose: ["QRS sempit teratur: 50–100 J", "QRS sempit tidak teratur (AF): 120–200 J bifasik", "QRS lebar teratur: 100 J", "QRS lebar tidak teratur: dosis defibrilasi (TIDAK disinkron)"], d: ["Sedasi bila sadar. Naikkan energi bertahap bila gagal.", "Takikardia sempit teratur: boleh adenosin sambil menyiapkan kardioversi."], end: true },
			w: { t: "QRS lebar (≥0,12 detik)?", opts: [{ l: "Ya — QRS lebar", to: "wide", tone: "amber" }, { l: "Tidak — QRS sempit", to: "narrow" }] },
			wide: { t: "Takikardia QRS lebar stabil", tone: "amber", dose: ["Adenosin hanya bila teratur & monomorfik", "Amiodaron 150 mg IV dalam 10 menit, ulang bila perlu; lanjut infus 1 mg/menit selama 6 jam", "Prokainamid 20–50 mg/menit (hindari pada QT memanjang/gagal jantung)"], d: ["Konsultasi ahli. Polimorfik (torsade) → magnesium sulfat 1–2 g IV."], end: true },
			narrow: { t: "Teratur?", opts: [{ l: "Teratur (curiga SVT)", to: "svt" }, { l: "Tidak teratur (AF/flutter)", to: "af", tone: "amber" }] },
			svt: { t: "Manuver vagal → ADENOSIN", dose: ["Manuver Valsalva termodifikasi (tiup 15 detik lalu angkat kaki)", "Adenosin 6 mg IV bolus cepat + bilas 20 mL NaCl; bila gagal 12 mg (anak 0,1 mg/kg maks 6 mg → 0,2 mg/kg maks 12 mg)"], d: ["Bila gagal: beta-bloker (metoprolol 2,5–5 mg IV) atau CCB (diltiazem 15–20 mg IV / verapamil 2,5–5 mg IV).", "Kontraindikasi adenosin relatif pada asma berat."], end: true },
			af: { t: "Kendali laju AF/flutter", tone: "amber", dose: ["Diltiazem 0,25 mg/kg IV dalam 2 menit", "Metoprolol 2,5–5 mg IV tiap 5 menit (maks 15 mg)", "Gagal jantung: digoksin 0,25–0,5 mg IV atau amiodaron"], d: ["Nilai risiko stroke (CHA₂DS₂-VASc) & antikoagulasi.", "Onset >48 jam: hindari kardioversi tanpa antikoagulasi/TEE kecuali tidak stabil."], end: true },
		},
	},
	{
		id: "anaf", name: "Anafilaksis", icon: "shield-alert", color: "#db2777", sub: "Reaksi alergi berat dengan gangguan napas/sirkulasi", start: "a", src: "WAO 2020, Resus Council UK 2021, PERDOSKI/PAPDI",
		nodes: {
			a: { t: "Kenali anafilaksis", d: ["Onset menit–jam setelah paparan alergen: kulit/mukosa (urtikaria, angioedema) DAN gangguan napas, hipotensi, atau gejala GI berat.", "Atau hipotensi/bronkospasme/laring segera setelah alergen yang diketahui, walau tanpa gejala kulit."], opts: [{ l: "Ya, curiga anafilaksis", to: "b", tone: "red" }] },
			b: { t: "EPINEFRIN IM SEGERA", tone: "red", dose: ["Epinefrin 1 mg/mL (1:1000) IM di paha anterolateral", "Dewasa & anak >12 th: 0,5 mg (0,5 mL)", "Anak 6–12 th: 0,3 mg · <6 th: 0,15 mg · atau 0,01 mg/kg (maks 0,5 mg)", "Ulang tiap 5 menit bila belum membaik"], d: ["Hentikan alergen (infus obat, sengatan).", "Panggil bantuan. Posisi: telentang kaki diangkat (sesak → setengah duduk; hamil → miring kiri).", "O₂ aliran tinggi, pasang akses IV besar."], opts: [{ l: "Lanjut", to: "c" }] },
			c: { t: "Cairan & bronkodilator", dose: ["Kristaloid bolus: dewasa 500–1000 mL, anak 10–20 mL/kg; ulang sesuai respons", "Bronkospasme: salbutamol 2,5–5 mg nebulisasi"], opts: [{ l: "Membaik", to: "obs", tone: "green" }, { l: "Tidak membaik setelah 2 dosis epinefrin IM", to: "ref", tone: "red" }] },
			ref: { t: "Anafilaksis refrakter", tone: "red", dose: ["Infus epinefrin: 1 mg dalam 100 mL NaCl (10 mcg/mL), mulai 0,05–0,1 mcg/kg/menit, titrasi (butuh monitor)", "Pasien dengan beta-bloker: glukagon 1–5 mg IV dalam 5 menit, lalu 5–15 mcg/menit", "Pertimbangkan vasopresor lain & bantuan ICU/anestesi untuk jalan napas"], end: true },
			obs: { t: "Terapi tambahan & observasi", tone: "green", dose: ["Antihistamin (setelah stabil, untuk gejala kulit): difenhidramin 25–50 mg IV/IM atau klorfeniramin 10 mg IV", "Kortikosteroid tidak lagi rutin; boleh pada asma/syok berkepanjangan: metilprednisolon 1–2 mg/kg IV"], d: ["Observasi minimal 6–12 jam (reaksi bifasik).", "Edukasi: hindari alergen, catat alergi di CPPT, resepkan epinefrin autoinjektor bila tersedia."], end: true },
		},
	},
	{
		id: "se", name: "Status epileptikus", icon: "brain", color: "#7c3aed", sub: "Kejang ≥5 menit atau berulang tanpa pulih kesadaran", start: "a", src: "AES 2016, ESETT 2019, PERDOSNI/IDAI",
		nodes: {
			a: { t: "0–5 menit: stabilisasi", d: ["ABC, posisi miring, O₂, monitor, catat waktu mulai kejang.", "Cek gula darah kapiler. Akses IV.", "GDS <60 mg/dL: dewasa tiamin 100 mg IV lalu D40% 50 mL; anak D10% 2–5 mL/kg."], opts: [{ l: "Kejang masih berlangsung ≥5 menit", to: "b", tone: "red" }] },
			b: { t: "5–20 menit: BENZODIAZEPIN", tone: "red", dose: ["Diazepam IV 0,15–0,2 mg/kg (maks 10 mg/dosis), boleh ulang 1x", "Tanpa akses IV: midazolam IM 10 mg (>40 kg) / 5 mg (13–40 kg), atau midazolam bukal/intranasal 0,3 mg/kg", "Diazepam rektal 0,2–0,5 mg/kg (maks 20 mg)", "Lorazepam IV 0,1 mg/kg (maks 4 mg) bila tersedia"], d: ["Maksimal 2 dosis benzodiazepin (hindari depresi napas)."], opts: [{ l: "Kejang berlanjut", to: "c", tone: "red" }, { l: "Berhenti", to: "post", tone: "green" }] },
			c: { t: "20–40 menit: OBAT LINI KEDUA (pilih satu)", tone: "red", dose: ["Fenitoin 20 mg/kg IV (maks 1500 mg) dalam NaCl, kecepatan ≤50 mg/menit (anak ≤1 mg/kg/menit); monitor EKG & TD", "Asam valproat 40 mg/kg IV (maks 3000 mg) dalam 10 menit — hindari pada penyakit hati/anak <2 th/hamil", "Levetirasetam 60 mg/kg IV (maks 4500 mg) dalam 15 menit", "Fenobarbital 15–20 mg/kg IV (bila lainnya tidak ada)"], opts: [{ l: "Kejang berlanjut (>40 menit)", to: "d", tone: "red" }, { l: "Berhenti", to: "post", tone: "green" }] },
			d: { t: "40–60 menit: status epileptikus refrakter", tone: "red", dose: ["Intubasi & rawat ICU", "Midazolam 0,2 mg/kg bolus lalu 0,05–2 mg/kg/jam", "atau propofol 1–2 mg/kg lalu 20–200 mcg/kg/menit", "atau tiopental/pentobarbital; pantau EEG bila ada"], d: ["Rujuk ke fasilitas dengan ICU bila tidak tersedia."], end: true },
			post: { t: "Setelah kejang berhenti", tone: "green", d: ["Cari penyebab: elektrolit (Na, Ca, Mg), gula, infeksi SSP, stroke, putus obat/alkohol, toksin, eklampsia (wanita hamil → MgSO₄).", "Lanjut OAE rumatan; observasi kesadaran (kejang non-konvulsif bila tidak pulih)."], end: true },
		},
	},
	{
		id: "kad", name: "KAD & HHS", icon: "droplets", color: "#0891b2", sub: "Ketoasidosis diabetik & status hiperglikemik hiperosmolar", start: "a", src: "Konsensus ADA/EASD/JBDS/AACE 2024, PERKENI",
		nodes: {
			a: { t: "Diagnosis", d: ["KAD: gula darah ≥200 mg/dL (atau riwayat DM) + keton ≥3 mmol/L (atau urin ≥2+) + pH <7,3 dan/atau HCO₃ <18 mEq/L.", "HHS: gula darah ≥600 mg/dL + osmolalitas efektif >300 mOsm/kg (atau total >320) tanpa ketoasidosis bermakna.", "Periksa: GD, elektrolit, ureum/kreatinin, AGD, keton, osmolalitas, DL, EKG; cari pencetus (infeksi, putus insulin, IMA)."], opts: [{ l: "Mulai tata laksana", to: "b", tone: "red" }] },
			b: { t: "1. CAIRAN", tone: "red", dose: ["Jam pertama: NaCl 0,9% atau Ringer laktat 1–1,5 L (15–20 mL/kg)", "Selanjutnya 250–500 mL/jam sesuai hidrasi, diuresis, & natrium terkoreksi", "Tambahkan D5–D10% saat GD <250 mg/dL (HHS: <300 mg/dL), lanjut insulin"], d: ["Hati-hati gagal jantung/ginjal. Anak: protokol cairan tersendiri (lebih lambat, risiko edema serebri)."], opts: [{ l: "2. Kalium", to: "c" }] },
			c: { t: "2. KALIUM (sebelum insulin!)", tone: "amber", dose: ["K <3,5 mEq/L: TUNDA insulin, beri KCl 10–20 mEq/jam sampai K ≥3,5", "K 3,5–5,0: tambahkan 20–40 mEq KCl per liter cairan, target K 4–5", "K >5,0: jangan beri K, cek tiap 2 jam"], d: ["Pastikan diuresis baik sebelum suplementasi."], opts: [{ l: "3. Insulin", to: "d" }] },
			d: { t: "3. INSULIN DRIP", tone: "red", dose: ["Insulin reguler 0,1 U/kg/jam infus kontinu (boleh bolus 0,1 U/kg) atau 0,14 U/kg/jam tanpa bolus", "Target penurunan GD 50–75 mg/dL/jam; bila turun <50 → naikkan dosis", "GD <250 mg/dL: turunkan ke 0,02–0,05 U/kg/jam + dekstrosa; pertahankan GD 150–250 mg/dL", "KAD ringan tanpa komplikasi: alternatif insulin analog SC tiap 1–2 jam"], d: ["Gunakan kalkulator insulin drip di Kalkulator klinis → Obat drip & koreksi."], opts: [{ l: "4. Bikarbonat & pemantauan", to: "e" }] },
			e: { t: "4. Bikarbonat, fosfat & pemantauan", dose: ["Bikarbonat hanya bila pH <7,0: 100 mmol NaHCO₃ dalam 400 mL air + 20 mEq KCl selama 2 jam, ulang sampai pH ≥7,0", "Fosfat bila <1,0 mg/dL, gagal jantung, atau depresi napas"], d: ["GD tiap jam; elektrolit, pH vena & keton tiap 2–4 jam.", "Natrium terkoreksi = Na + 1,6 × (GD − 100)/100."], opts: [{ l: "5. Resolusi & transisi", to: "f" }] },
			f: { t: "5. Resolusi & transisi ke insulin SC", tone: "green", d: ["KAD teratasi: keton <0,6 mmol/L dan pH vena ≥7,3 (atau HCO₃ ≥18).", "HHS teratasi: osmolalitas <300, GD <250, diuresis baik, kesadaran pulih.", "Beri insulin basal SC 1–2 jam SEBELUM infus dihentikan; mulai makan bila mampu.", "Total dosis harian awal ≈ 0,5–0,6 U/kg/hari (basal-bolus)."], end: true },
		},
	},
];
export const flowById = (id: string) => FLOWS.find((f) => f.id === id);

// ================================================================ state
interface CBEvent { t: number; k: string; l: string; d?: string }
interface CBSession { id: string; start: number; end?: number; pid: string; peds: boolean; w: number; events: CBEvent[]; cycle: number; lastEpi: number; shocks: number; rhythm: string; outcome?: string; ht: Record<string, boolean> }
interface ES { tab: string; flow: string; path: string[]; cur: CBSession | null; logs: CBSession[] }
const ui = { tab: "code", flow: "", path: [] as string[], view: "", awal: { peds: false, w: 0 } }; isianObjek("codeblue", ui, "awal");
/** Langkah algoritma yang sedang ditelusuri milik satu pasien; pasien berikutnya mulai dari langkah pertama. */
ingatPasien("algoritma", { get: () => (ui.flow && ui.path.length > 1 ? { flow: ui.flow, path: [...ui.path] } : undefined), set: (v) => { const m = v as { flow: string; path: string[] } | undefined; if (m) { ui.flow = m.flow; ui.path = m.path; } else ui.path = []; } });

function es(hub: HubView): ES { return store<ES>(hub, "emerg", () => ({ tab: "code", flow: "", path: [], cur: null, logs: [] })); }

const RHYTHMS: [string, string, Tone][] = [["vf", "VF / VT tanpa nadi", "red"], ["pea", "PEA", "amber"], ["asys", "Asistol", "amber"], ["rosc", "ROSC", "green"]];
const HT = ["Hipovolemia", "Hipoksia", "Asidosis (H⁺)", "Hipo/hiperkalemia", "Hipotermia", "Tension pneumotoraks", "Tamponade jantung", "Toksin", "Trombosis paru", "Trombosis koroner"];

export function renderEmerg(hub: HubView, el: HTMLElement) {
	const s = es(hub);
	const act = pageHead(el, { icon: "siren", title: "Gawat darurat", sub: "Pencatat Code Blue dengan timer RJP & epinefrin, plus algoritma ACLS, anafilaksis, kejang, dan KAD langkah demi langkah", color: "#dc2626", badge: s.cur && !s.cur.end ? "CODE AKTIF" : undefined });
	btn(act, "Kartu darurat anak", "baby", () => hub.navigate("medemerg"), "soft");
	tabs(el, [{ id: "code", label: "Code Blue", icon: "siren" }, { id: "alur", label: "Algoritma", icon: "git-branch" }, { id: "log", label: "Riwayat", icon: "history", n: s.logs.length }], ui.tab, (id) => { ui.tab = id; ui.view = ""; hub.renderPage(); });
	if (ui.tab === "code") renderCode(hub, el, s);
	else if (ui.tab === "alur") renderFlows(hub, el);
	else renderLogs(hub, el, s);
}

/** Buka halaman dengan algoritma tertentu (dipakai dari tempat lain). */
export function openFlow(hub: HubView, id: string) { ui.tab = "alur"; ui.flow = id; ui.path = []; hub.navigate("mdarurat"); }

// ---------------------------------------------------------------- algoritma
function renderFlows(hub: HubView, el: HTMLElement) {
	const f = flowById(ui.flow);
	if (!f) {
		const g = grid(el, 250);
		for (const x of FLOWS) tile(g, { icon: x.icon, title: x.name, sub: x.sub, color: x.color, on: () => { ui.flow = x.id; ui.path = [x.start]; hub.renderPage(); } });
		note(el, "Algoritma ringkas untuk membantu saat jaga. Dosis adalah dosis dewasa lazim kecuali disebut anak. Selalu sesuaikan dengan kondisi pasien dan protokol RS.", "blue");
		return;
	}
	if (!ui.path.length) ui.path = [f.start];
	const wrap = el.createDiv("mp-fl");
	wrap.style.setProperty("--c", f.color);
	const top = wrap.createDiv("mp-fl-top");
	backBar(top, "Semua algoritma", () => { ui.flow = ""; ui.path = []; hub.renderPage(); });
	const tt = top.createDiv("mp-fl-title");
	setIcon(tt.createSpan("mp-fl-title-ic"), f.icon);
	tt.createSpan({ text: f.name });
	const tb = top.createDiv("mp-fl-tools");
	btn(tb, "Ulang", "rotate-ccw", () => { ui.path = [f.start]; hub.renderPage(); }, "ghost");
	// riwayat langkah
	const trail = wrap.createDiv("mp-fl-trail");
	ui.path.forEach((id, i) => {
		const n = f.nodes[id];
		const last = i === ui.path.length - 1;
		const st = trail.createDiv("mp-fl-node" + (last ? " is-cur" : " is-past") + (n.tone ? " is-" + n.tone : ""));
		const h = st.createDiv("mp-fl-node-h");
		h.createSpan({ cls: "mp-fl-node-n", text: String(i + 1) });
		h.createSpan({ cls: "mp-fl-node-t", text: n.t });
		if (!last) { h.onclick = () => { ui.path = ui.path.slice(0, i + 1); hub.renderPage(); }; return; }
		const b = st.createDiv("mp-fl-node-b");
		if (n.dose?.length) { const d = b.createDiv("mp-fl-dose"); d.createDiv({ cls: "mp-fl-dose-h", text: "💉 Dosis" }); bullets(d, n.dose); }
		if (n.d?.length) bullets(b, n.d);
		if (n.warn) alertBox(b, "amber", n.warn, []);
		if (n.opts?.length) {
			const o = b.createDiv("mp-fl-opts");
			for (const op of n.opts) {
				const bt = o.createEl("button", { cls: "mp-fl-opt" + (op.tone ? " is-" + op.tone : ""), text: op.l });
				bt.onclick = () => {
					if (op.to.startsWith("@")) { ui.flow = op.to.slice(1); ui.path = []; }
					else ui.path.push(op.to);
					hub.renderPage();
					window.setTimeout(() => wrapScroll(hub), 30);
				};
			}
		}
		if (n.end) b.createDiv({ cls: "mp-fl-end", text: "✓ Akhir algoritma" });
	});
	wrap.createDiv({ cls: "mp-k-muted mp-fl-src", text: "Sumber: " + f.src });
}
function wrapScroll(hub: HubView) { const c = hub.mainEl.querySelector(".mp-fl-node.is-cur"); c?.scrollIntoView({ behavior: "smooth", block: "center" }); }

// ---------------------------------------------------------------- Code Blue
function renderCode(hub: HubView, el: HTMLElement, s: ES) {
	const c = s.cur;
	if (!c || c.end) {
		const hero = el.createDiv("mp-cb-start");
		const big = hero.createEl("button", { cls: "mp-cb-bigbtn" });
		setIcon(big.createSpan("mp-cb-bigbtn-ic"), "siren");
		big.createSpan({ cls: "mp-cb-bigbtn-t", text: "MULAI CODE BLUE" });
		big.createSpan({ cls: "mp-cb-bigbtn-s", text: "Waktu mulai dicatat sekarang" });
		const opt = hero.createDiv("mp-cb-startopt");
		let pid = ""; const awal = ui.awal;
		patientSelect(opt, hub, "", (v) => (pid = v), "Pasien (opsional)");
		seg(opt, [["d", "Dewasa"], ["a", "Anak"]], awal.peds ? "a" : "d", (v) => (awal.peds = v === "a"), "Pasien");
		num(opt, "Berat badan (anak)", awal.w || "", (v) => (awal.w = isFinite(v) ? v : 0), { unit: "kg", w: "120px" });
		big.onclick = () => {
			s.cur = { id: uid(), start: Date.now(), pid, peds: awal.peds, w: awal.w, events: [{ t: Date.now(), k: "start", l: "Code blue dimulai — RJP dimulai" }], cycle: Date.now(), lastEpi: 0, shocks: 0, rhythm: "", ht: {} };
			save(hub); play("hit"); hub.renderPage();
		};
		note(el, "Satu ketukan mencatat jam. Timer RJP berbunyi tiap 2 menit untuk cek irama & ganti kompresor; pengingat epinefrin menyala setelah 3 menit. Catatan bisa diekspor ke PDF atau dimasukkan ke CPPT.", "blue");
		return;
	}
	const now = () => Date.now();
	const log = (k: string, l: string, d?: string) => { c.events.push({ t: now(), k, l, d }); save(hub); };
	const panel = el.createDiv("mp-cb");
	// --- timer utama
	const timers = panel.createDiv("mp-cb-timers");
	const tMain = timers.createDiv("mp-cb-t is-main");
	tMain.createDiv({ cls: "mp-cb-t-l", text: "Durasi resusitasi" });
	const vMain = tMain.createDiv("mp-cb-t-v");
	tMain.createDiv({ cls: "mp-cb-t-s", text: "Mulai " + jam(c.start) });
	const tCyc = timers.createDiv("mp-cb-t is-cyc");
	tCyc.createDiv({ cls: "mp-cb-t-l", text: "Siklus RJP (2 menit)" });
	const vCyc = tCyc.createDiv("mp-cb-t-v");
	const ring = tCyc.createDiv("mp-cb-ring").createDiv("mp-cb-ring-f");
	const tEpi = timers.createDiv("mp-cb-t is-epi");
	tEpi.createDiv({ cls: "mp-cb-t-l", text: "Sejak epinefrin terakhir" });
	const vEpi = tEpi.createDiv("mp-cb-t-v");
	const sEpi = tEpi.createDiv("mp-cb-t-s");
	let beeped = false;
	const tick = () => {
		vMain.setText(mmss(now() - c.start));
		const cy = now() - c.cycle;
		vCyc.setText(mmss(Math.max(0, 120000 - cy)));
		ring.style.width = Math.min(100, (cy / 120000) * 100) + "%";
		const due = cy >= 120000;
		tCyc.toggleClass("is-due", due);
		if (due && !beeped) { beeped = true; play("chime"); navigator.vibrate?.([300, 120, 300]); vCyc.setText("CEK IRAMA"); }
		if (due) vCyc.setText("CEK IRAMA");
		if (!c.lastEpi) { vEpi.setText("—"); sEpi.setText(c.rhythm === "pea" || c.rhythm === "asys" ? "Non-shockable: beri epinefrin SECEPATNYA" : "Belum diberikan"); tEpi.toggleClass("is-due", c.rhythm === "pea" || c.rhythm === "asys"); }
		else { const e = now() - c.lastEpi; vEpi.setText(mmss(e)); const st = e < 180000 ? "" : e < 300000 ? "due" : "late"; tEpi.toggleClass("is-due", st === "due"); tEpi.toggleClass("is-late", st === "late"); sEpi.setText(st === "" ? "Berikutnya dalam " + mmss(180000 - e) : st === "due" ? "Saatnya epinefrin (3–5 menit)" : "Lewat 5 menit — beri epinefrin"); }
	};
	tick();
	ticker(panel, 500, tick);

	// --- panduan langkah berikutnya
	const guide = panel.createDiv("mp-cb-guide");
	const g = nextStep(c);
	setIcon(guide.createSpan("mp-cb-guide-ic"), "lightbulb");
	const gt = guide.createDiv();
	gt.createDiv({ cls: "mp-cb-guide-t", text: g.t });
	if (g.d) gt.createDiv({ cls: "mp-cb-guide-d", text: g.d });

	// --- irama
	const rw = panel.createDiv("mp-cb-sec");
	rw.createDiv({ cls: "mp-cb-sec-h", text: "Cek irama" });
	const rr = rw.createDiv("mp-cb-rhythm");
	for (const [id, l, tone] of RHYTHMS) {
		const b = rr.createEl("button", { cls: `mp-cb-rb is-${tone}` + (c.rhythm === id ? " is-on" : ""), text: l });
		b.onclick = () => { c.rhythm = id; c.cycle = now(); log("rhythm", "Irama: " + l); if (id === "rosc") { c.outcome = "ROSC"; play("victory"); } hub.renderPage(); };
	}
	// --- aksi cepat
	const aw = panel.createDiv("mp-cb-sec");
	aw.createDiv({ cls: "mp-cb-sec-h", text: "Aksi cepat (ketuk untuk mencatat)" });
	const ag = aw.createDiv("mp-cb-acts");
	const w = c.w;
	const pd = c.peds && w > 0;
	const energy = pd ? `${Math.round(Math.min(c.shocks === 0 ? 2 * w : 4 * w, 10 * w))} J` : "200 J bifasik";
	const act = (icon: string, l: string, sub: string, tone: string, fn: () => void) => {
		const b = ag.createEl("button", { cls: "mp-cb-act is-" + tone });
		setIcon(b.createSpan("mp-cb-act-ic"), icon);
		b.createSpan({ cls: "mp-cb-act-l", text: l });
		b.createSpan({ cls: "mp-cb-act-s", text: sub });
		b.onclick = () => { fn(); play("click"); hub.renderPage(); };
	};
	act("zap", `Kejut #${c.shocks + 1}`, energy, "red", () => { c.shocks++; c.cycle = now(); log("shock", `Kejut ke-${c.shocks}`, energy); });
	act("syringe", "Epinefrin", pd ? `${fmtN(0.01 * w, 2)} mg (0,01 mg/kg)` : "1 mg IV/IO", "amber", () => { c.lastEpi = now(); log("epi", "Epinefrin", pd ? `${fmtN(0.01 * w, 2)} mg IV/IO` : "1 mg IV/IO"); });
	const nAmio = c.events.filter((e) => e.k === "amio").length;
	act("pill", "Amiodaron", pd ? `${fmtN(5 * w, 0)} mg (5 mg/kg)` : nAmio ? "150 mg (dosis ke-2)" : "300 mg bolus", "violet", () => log("amio", "Amiodaron", pd ? `${fmtN(5 * w, 0)} mg` : nAmio ? "150 mg" : "300 mg"));
	act("pill", "Lidokain", pd ? `${fmtN(1 * w, 0)} mg (1 mg/kg)` : "1–1,5 mg/kg", "violet", () => log("lido", "Lidokain"));
	act("refresh-cw", "Siklus RJP baru", "reset timer 2 menit", "blue", () => { c.cycle = now(); beeped = false; log("cpr", "Siklus RJP 2 menit / ganti kompresor"); });
	act("droplet", "Akses IV/IO", "terpasang", "slate", () => log("iv", "Akses IV/IO terpasang"));
	act("wind", "Jalan napas lanjut", "intubasi/SGA", "slate", () => log("airway", "Jalan napas lanjut terpasang"));
	act("gauge", "ETCO₂", "catat nilai", "slate", async () => { const v = await askText("ETCO₂ (mmHg)?"); if (v) log("etco2", "ETCO₂ " + v + " mmHg"); });
	act("message-square-plus", "Catatan", "obat/temuan lain", "slate", async () => { const v = await askText("Catatan", "", "mis. NaHCO₃ 50 mEq, Ca glukonat 10%"); if (v) log("note", v); });
	act("undo-2", "Batalkan", "hapus catatan terakhir", "ghost", () => { if (c.events.length > 1) { const e = c.events.pop()!; if (e.k === "shock") c.shocks = Math.max(0, c.shocks - 1); if (e.k === "epi") c.lastEpi = [...c.events].reverse().find((x) => x.k === "epi")?.t ?? 0; save(hub); } });

	// --- H & T
	const hw = panel.createDiv("mp-cb-sec");
	hw.createDiv({ cls: "mp-cb-sec-h", text: "Penyebab reversibel (H & T)" });
	const hh = hw.createDiv("mp-k-chips");
	HT.forEach((h, i) => {
		const b = hh.createEl("button", { cls: "mp-k-chip" + (c.ht[i] ? " is-on" : ""), text: h });
		b.onclick = () => { c.ht[i] = !c.ht[i]; if (c.ht[i]) log("ht", "Dinilai/diatasi: " + h); save(hub); b.toggleClass("is-on", !!c.ht[i]); };
	});

	// --- log
	const lw = panel.createDiv("mp-cb-sec");
	const lh = lw.createDiv("mp-cb-sec-h");
	lh.createSpan({ text: `Catatan kejadian (${c.events.length})` });
	const lst = lw.createDiv("mp-cb-log");
	for (const e of [...c.events].reverse()) {
		const r = lst.createDiv("mp-cb-log-r is-" + e.k);
		r.createSpan({ cls: "mp-cb-log-t", text: jam(e.t) });
		r.createSpan({ cls: "mp-cb-log-rel", text: "+" + mmss(e.t - c.start) });
		r.createSpan({ cls: "mp-cb-log-l", text: e.l + (e.d ? " — " + e.d : "") });
	}
	// --- akhiri
	const end = panel.createDiv("mp-cb-end");
	btn(end, "ROSC — selesai", "heart-handshake", () => finish(hub, s, "ROSC"), "primary");
	btn(end, "Hentikan resusitasi", "square", async () => { if (await tanya("Hentikan resusitasi dan catat waktu kematian?")) finish(hub, s, "Resusitasi dihentikan (TOD " + jam(Date.now()) + ")"); }, "danger");
	btn(end, "Buka algoritma ACLS", "git-branch", () => { ui.tab = "alur"; ui.flow = "acls"; ui.path = []; hub.renderPage(); }, "ghost");
}

function nextStep(c: CBSession): { t: string; d?: string } {
	const n = (k: string) => c.events.filter((e) => e.k === k).length;
	if (!c.rhythm) return { t: "RJP berkualitas 30:2, pasang monitor/defibrilator, lalu cek irama.", d: "Tekan 5–6 cm, 100–120x/menit, recoil penuh, jeda <10 detik." };
	if (c.rhythm === "rosc") return { t: "ROSC: perawatan pasca henti jantung.", d: "SpO₂ 92–98%, MAP ≥65 mmHg, EKG 12 sadapan, cari penyebab. Tekan ‘ROSC — selesai’ untuk menutup sesi." };
	if (c.rhythm === "vf") {
		if (c.shocks === 0) return { t: "VF/pVT: KEJUT segera, lalu RJP 2 menit.", d: "Pasang akses IV/IO selama RJP." };
		if (c.shocks === 1) return { t: "Setelah siklus: kejut ke-2, lanjut RJP, lalu EPINEFRIN 1 mg.", d: "Epinefrin tiap 3–5 menit. Pertimbangkan jalan napas lanjut." };
		if (n("amio") === 0 && n("lido") === 0) return { t: "Kejut ke-3 → RJP → AMIODARON 300 mg (atau lidokain).", d: "Lanjutkan epinefrin tiap 3–5 menit. Atasi H & T." };
		return { t: "Ulangi: kejut → RJP 2 menit → epinefrin tiap 3–5 menit.", d: n("amio") === 1 ? "Amiodaron dosis ke-2: 150 mg." : "Cari & atasi penyebab reversibel." };
	}
	return { t: c.lastEpi ? "Asistol/PEA: RJP 2 menit, epinefrin tiap 3–5 menit, atasi H & T." : "Asistol/PEA: beri EPINEFRIN 1 mg SECEPATNYA, RJP 2 menit.", d: "Jangan dikejut. Cek irama tiap 2 menit." };
}

function finish(hub: HubView, s: ES, outcome: string) {
	const c = s.cur!;
	c.end = Date.now(); c.outcome = outcome;
	c.events.push({ t: c.end, k: "end", l: outcome });
	s.logs.unshift(c); s.logs = s.logs.slice(0, 50);
	s.cur = null;
	save(hub); play(outcome === "ROSC" ? "victory" : "defeat");
	ui.tab = "log"; ui.view = c.id; hub.renderPage();
}

// ---------------------------------------------------------------- riwayat
function sessionText(hub: HubView, c: CBSession): string {
	const pt = c.pid ? patientById(hub, c.pid) : undefined;
	const lines = [`CATATAN RESUSITASI (CODE BLUE)`, pt ? `Pasien: ${pt.name}${pt.rm ? " (RM " + pt.rm + ")" : ""}` : "", `Mulai: ${tgl(c.start, true)} · Durasi: ${mmss((c.end ?? Date.now()) - c.start)} · Kejut: ${c.shocks}x · Epinefrin: ${c.events.filter((e) => e.k === "epi").length}x`, `Hasil: ${c.outcome ?? "-"}`, "", ...c.events.map((e) => `${jam(e.t)} (+${mmss(e.t - c.start)}) ${e.l}${e.d ? " — " + e.d : ""}`)];
	return lines.filter((x, i) => x || i > 3).join("\n");
}
function renderLogs(hub: HubView, el: HTMLElement, s: ES) {
	const c = s.logs.find((x) => x.id === ui.view);
	if (c) {
		backBar(el, "Semua riwayat", () => { ui.view = ""; hub.renderPage(); });
		const pt = c.pid ? patientById(hub, c.pid) : undefined;
		const b = card(el, { title: `Resusitasi ${tgl(c.start, true)}`, icon: "siren", sub: (pt ? pt.name + " · " : "") + (c.outcome ?? ""), tone: c.outcome === "ROSC" ? "green" : "red" });
		const g = grid(b, 140);
		const r = (l: string, v: string) => { const x = g.createDiv("mp-k-res"); x.createDiv({ cls: "mp-k-res-l", text: l }); x.createDiv({ cls: "mp-k-res-v", text: v }); };
		r("Durasi", mmss((c.end ?? c.start) - c.start)); r("Kejut", String(c.shocks)); r("Epinefrin", String(c.events.filter((e) => e.k === "epi").length) + "x"); r("Hasil", c.outcome?.startsWith("ROSC") ? "ROSC" : "Meninggal");
		const lst = b.createDiv("mp-cb-log");
		for (const e of c.events) { const x = lst.createDiv("mp-cb-log-r is-" + e.k); x.createSpan({ cls: "mp-cb-log-t", text: jam(e.t) }); x.createSpan({ cls: "mp-cb-log-rel", text: "+" + mmss(e.t - c.start) }); x.createSpan({ cls: "mp-cb-log-l", text: e.l + (e.d ? " — " + e.d : "") }); }
		const a = el.createDiv("mp-k-row");
		btn(a, "Ekspor PDF", "file-down", () => void exportPdf(hub, c), "primary");
		btn(a, "Salin teks", "copy", () => void copy(sessionText(hub, c)));
		const pw = el.createDiv("mp-k-row");
		let pid = c.pid;
		patientSelect(pw, hub, pid, (v) => (pid = v), "Masukkan ke CPPT pasien", true, false);
		btn(pw, "Tambah ke CPPT", "clipboard-plus", () => { if (addCpptNote(hub, pid, { s: "", o: sessionText(hub, c), a: "Henti jantung — " + (c.outcome ?? ""), p: c.outcome === "ROSC" ? "Perawatan pasca-ROSC: target SpO₂ 92–98%, MAP ≥65, EKG 12 sadapan, cari penyebab" : "" })) { c.pid = pid; save(hub); } });
		btn(el.createDiv("mp-k-row"), "Hapus catatan ini", "trash-2", async () => { if (await tanya("Hapus catatan resusitasi ini?")) { s.logs = s.logs.filter((x) => x.id !== c.id); ui.view = ""; save(hub); hub.renderPage(); } }, "ghost");
		return;
	}
	if (!s.logs.length) { empty(el, "history", "Belum ada riwayat resusitasi", "Sesi Code Blue yang selesai akan tersimpan di sini."); return; }
	for (const x of s.logs) {
		const pt = x.pid ? patientById(hub, x.pid) : undefined;
		listItem(el, { icon: "siren", title: `${tgl(x.start, true)} · ${mmss((x.end ?? x.start) - x.start)}`, sub: `${pt ? pt.name + " · " : ""}${x.shocks} kejut · ${x.events.filter((e) => e.k === "epi").length} epinefrin`, right: x.outcome?.startsWith("ROSC") ? "ROSC" : "Berhenti", tone: x.outcome?.startsWith("ROSC") ? "green" : "red", on: () => { ui.view = x.id; hub.renderPage(); } });
	}
}
async function exportPdf(hub: HubView, c: CBSession) {
	const pt = c.pid ? patientById(hub, c.pid) : undefined;
	const d = hub.plugin.data.med?.doc;
	const pdf = pdfBuild({
		title: "Catatan Resusitasi (Code Blue)",
		kop: { title: (hub.plugin.data.med as Record<string, any>)?.cppt?.header?.faskes || d?.addr || "Fasilitas kesehatan", lines: [(hub.plugin.data.med as Record<string, any>)?.cppt?.header?.unit ?? ""], right: tgl(Date.now(), true) },
		blocks: [
			{ kv: [["Pasien", pt ? `${pt.name}${pt.rm ? " · RM " + pt.rm : ""}` : "-"], ["Mulai", tgl(c.start, true)], ["Selesai", c.end ? tgl(c.end, true) : "-"], ["Durasi", mmss((c.end ?? c.start) - c.start)], ["Jumlah kejut", String(c.shocks)], ["Epinefrin", c.events.filter((e) => e.k === "epi").length + " kali"], ["Hasil", c.outcome ?? "-"]] },
			{ h: "Kronologi" },
			{ table: { head: ["Jam", "Menit ke-", "Kejadian"], rows: c.events.map((e) => [jam(e.t), mmss(e.t - c.start), e.l + (e.d ? " — " + e.d : "")]), widths: [24, 24, 134] } },
			{ sign: { city: d?.city, name: docName(hub), sub: d?.sip ? "SIP " + d.sip : "" } },
		],
	});
	await pdfSave(hub, pdf, "Gawat darurat", `Code Blue ${pt?.name ?? ""}`);
}
export const _test = { nextStep, FLOWS, toN, steps, checklist, badge };
