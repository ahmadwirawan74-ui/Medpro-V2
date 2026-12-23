/** MedPro 9 — tanda bahaya per kelompok, masing-masing dengan alasan, populasi, dan sumber. Tidak ada skor gabungan. */
import type { Page } from "../../hub-view";
export interface Ttv { td?: string; n?: number; rr?: number; s?: number; spo2?: number; gcs?: number; usia?: number }
export interface Bahaya { id: string; t: string; w: string; p: string; r: string; go?: [Page, string]; auto?: (v: Ttv) => boolean | undefined; sym?: string }
export interface KelBahaya { id: string; t: string; i: string; L: Bahaya[] }
const b = (id: string, t: string, w: string, p: string, r: string, go?: [Page, string], auto?: Bahaya["auto"], sym?: string): Bahaya => ({ id, t, w, p, r, go, auto, sym });
const dw = (v: Ttv) => v.usia === undefined || v.usia >= 16, sis = (v: Ttv) => { const n = parseInt(v.td ?? "", 10); return Number.isFinite(n) ? n : undefined; };
const GD: [Page, string] = ["mgadar", "Pusat gawat darurat"], RS: [Page, string] = ["mresus", "Resusitasi"], AL: [Page, string] = ["malgo", "Algoritme kegawatan"];
export const BAHAYA: KelBahaya[] = [
	{ id: "A", t: "Airway", i: "wind", L: [
		b("a1", "Tidak bernapas atau napas tersengal", "Henti napas membutuhkan ventilasi segera.", "Semua usia", "etat16", RS),
		b("a2", "Jalan napas tersumbat: stridor, suara bergumam, atau tersedak", "Sumbatan bisa menjadi total dalam hitungan menit.", "Semua usia", "etat16", GD, undefined, "stridor"),
		b("a3", "Tidak mampu bicara atau menangis", "Menandakan aliran udara sangat berkurang.", "Semua usia", "etat16", GD),
		b("a4", "Bengkak bibir, lidah, atau tenggorok yang cepat bertambah", "Edema jalan napas pada anafilaksis atau angioedema.", "Semua usia", "wao20", AL),
	] },
	{ id: "B", t: "Breathing", i: "wind", L: [
		b("b1", "Sianosis sentral", "Hipoksemia berat.", "Semua usia", "etat16", GD),
		b("b2", "Distres napas berat: tarikan dinding dada dalam, napas cuping, kepala terangguk", "Cadangan napas hampir habis.", "Terutama anak", "etat16", GD, undefined, "sesak"),
		b("b3", "Frekuensi napas ≤ 8 atau ≥ 25 per menit", "Nilai ini mendapat skor tertinggi untuk satu parameter pada NEWS2.", "≥ 16 tahun, tidak hamil", "news2", GD, (v) => (v.rr === undefined || !dw(v) ? undefined : v.rr <= 8 || v.rr >= 25)),
		b("b4", "SpO₂ ≤ 91% (skala 1)", "Skor tertinggi satu parameter pada NEWS2. Skala 2 berlaku untuk gagal napas hiperkapnik yang sudah dikonfirmasi.", "≥ 16 tahun, tidak hamil", "news2", ["mo2", "Terapi oksigen"], (v) => (v.spo2 === undefined || !dw(v) ? undefined : v.spo2 <= 91)),
	] },
	{ id: "C", t: "Circulation", i: "heart-pulse", L: [
		b("c1", "Tekanan sistolik ≤ 90 atau ≥ 220 mmHg", "Skor tertinggi satu parameter pada NEWS2.", "≥ 16 tahun, tidak hamil", "news2", GD, (v) => { const s = sis(v); return s === undefined || !dw(v) ? undefined : s <= 90 || s >= 220; }, "hipotensi"),
		b("c2", "Nadi ≤ 40 atau ≥ 131 per menit", "Skor tertinggi satu parameter pada NEWS2.", "≥ 16 tahun, tidak hamil", "news2", AL, (v) => (v.n === undefined || !dw(v) ? undefined : v.n <= 40 || v.n >= 131)),
		b("c3", "Tangan dingin, pengisian kapiler lebih dari 3 detik, dan nadi lemah cepat", "Tiga tanda ini bersama-sama menandakan syok pada anak.", "Anak", "etat16", AL),
		b("c4", "Perdarahan aktif yang butuh torniket atau tampon dengan penekanan terus-menerus", "Kehilangan darah cepat.", "Semua usia, trauma", "ftg21", ["mhemo", "Hemodinamik & perdarahan"]),
	] },
	{ id: "D", t: "Disability", i: "brain", L: [
		b("d1", "Kebingungan baru, atau hanya berespons terhadap suara, nyeri, atau tidak berespons", "Perubahan kesadaran baru mendapat skor tertinggi satu parameter pada NEWS2.", "≥ 16 tahun, tidak hamil", "news2", GD, undefined, "penurunan_kesadaran"),
		b("d2", "Tidak dapat mengikuti perintah (motor GCS < 6)", "Kriteria merah triase lapangan pada pasien cedera.", "Semua usia, trauma", "ftg21", ["mneuro", "Neurologi"]),
		b("d3", "Sedang kejang", "Kejang yang berlanjut perlu dihentikan segera.", "Semua usia", "etat16", AL, undefined, "kejang"),
		b("d4", "GCS ≤ 8", "Kemampuan melindungi jalan napas perlu dinilai.", "Semua usia", "ats_gcs", RS, (v) => (v.gcs === undefined ? undefined : v.gcs <= 8)),
		b("d5", "Gula darah belum diperiksa pada pasien dengan perubahan kesadaran", "Hipoglikemia dapat dipulihkan dengan cepat dan merusak otak bila terlambat.", "Semua usia", "etat16", GD),
	] },
	{ id: "E", t: "Exposure", i: "thermometer", L: [
		b("e1", "Suhu ≤ 35,0 °C", "Skor tertinggi satu parameter pada NEWS2.", "≥ 16 tahun, tidak hamil", "news2", GD, (v) => (v.s === undefined || !dw(v) ? undefined : v.s <= 35)),
		b("e2", "Ruam keunguan yang tidak hilang bila ditekan, pasien tampak sakit berat", "Kemungkinan penyakit meningokokus.", "Semua usia", "ng240", GD, undefined, "perdarahan_kulit"),
		b("e3", "Lepuh luas dengan luka di mulut, mata, atau kelamin setelah minum obat", "Reaksi kulit berat akibat obat (SJS/TEN).", "Semua usia", "belum9", ["mdermo", "Dermatologi"], undefined, "vesikel"),
		b("e4", "Jejas atau luka tersembunyi yang belum diperiksa: punggung, selangkangan, lipatan", "Luka yang tidak terlihat sering terlewat pada survei awal.", "Trauma", "ftg21", ["mtrauma", "Peta tubuh trauma"]),
	] },
	{ id: "neuro", t: "Neurologis", i: "brain-circuit", L: [
		b("n1", "Nyeri kepala mendadak yang langsung mencapai puncak", "Perlu memikirkan perdarahan subaraknoid.", "Dewasa", "snnoop", ["mneurodx", "Diagnosis neurologi"], undefined, "sakit_kepala"),
		b("n2", "Wajah mencong, lemah sesisi, atau bicara pelo yang baru terjadi", "Kemungkinan stroke; waktu terapi reperfusi terbatas.", "Dewasa", "strokeaha", ["mneurodx", "Diagnosis neurologi"], undefined, "kelemahan"),
		b("n3", "Nyeri kepala dengan demam, defisit saraf, papiledema, atau riwayat keganasan", "Tanda nyeri kepala sekunder pada daftar SNNOOP10.", "Dewasa", "snnoop", ["mneurodx", "Diagnosis neurologi"]),
		b("n4", "Nyeri kepala baru pada usia di atas 65 tahun", "Tanda nyeri kepala sekunder pada daftar SNNOOP10.", "> 65 tahun", "snnoop"),
		b("n5", "Demam dengan kaku kuduk atau kesadaran menurun", "Kemungkinan meningitis.", "Semua usia", "ng240", GD, undefined, "kaku_kuduk"),
		b("n6", "Baal di selangkangan, retensi urine, atau tidak bisa menahan BAB bersama nyeri punggung", "Kemungkinan sindrom kauda ekuina.", "Dewasa", "ng59", ["mortho", "Ortopedi"], undefined, "retensi"),
	] },
	{ id: "kardio", t: "Kardiovaskular", i: "heart", L: [
		b("k1", "Nyeri dada tertekan lebih dari 20 menit, menjalar, atau dengan keringat dingin", "Kemungkinan sindrom koroner akut; EKG 12 sadapan dalam 10 menit.", "Dewasa", "esc23acs", ["medekg", "EKG"], undefined, "nyeri_dada_kiri"),
		b("k2", "Nyeri dada robek menembus punggung, atau beda tekanan darah kedua lengan", "Kemungkinan diseksi aorta.", "Dewasa", "esc23acs", GD),
		b("k3", "Pingsan saat aktivitas atau bersama nyeri dada", "Kemungkinan aritmia atau sumbatan aliran keluar jantung.", "Semua usia", "belum9", ["mkardio", "Kardiologi"], undefined, "sinkop"),
	] },
	{ id: "respirasi", t: "Respirasi", i: "wind", L: [
		b("r1", "Sesak mendadak dengan tungkai bengkak sebelah atau riwayat imobilisasi", "Kemungkinan emboli paru.", "Dewasa", "belum9", ["mparu", "Paru"], undefined, "nyeri_betis"),
		b("r2", "Suara napas hilang sesisi dengan trakea terdorong atau hipotensi", "Kemungkinan pneumotoraks tension; keputusan klinis tidak menunggu foto.", "Semua usia", "belum9", GD),
		b("r3", "Batuk darah lebih dari segelas", "Risiko asfiksia dan syok.", "Semua usia", "belum9", GD, undefined, "hemoptisis"),
		b("r4", "Mengi yang menghilang, mengantuk, atau hanya mampu bicara beberapa kata pada asma", "Tanda serangan yang mengancam nyawa.", "Semua usia", "belum9", ["mparu", "Paru"], undefined, "mengi"),
	] },
	{ id: "obstetri", t: "Obstetri", i: "baby", L: [
		b("o1", "Perdarahan dari jalan lahir", "Pada hamil tua atau nifas dapat cepat menjadi syok.", "Hamil & nifas", "pcpnc", ["mobstetri", "Obstetri"], undefined, "perdarahan_vagina"),
		b("o2", "Kejang", "Pikirkan eklampsia sampai terbukti bukan.", "Hamil & nifas", "pcpnc", ["mobstetri", "Obstetri"], undefined, "kejang"),
		b("o3", "Nyeri kepala berat dengan pandangan kabur", "Gejala preeklamsia berat.", "Hamil & nifas", "pcpnc", ["mobstetri", "Obstetri"]),
		b("o4", "Nyeri perut hebat", "Kemungkinan solusio plasenta, ruptur uteri, atau kehamilan ektopik.", "Hamil", "pcpnc", ["mobstetri", "Obstetri"], undefined, "nyeri_panggul"),
		b("o5", "Demam dengan sangat lemah sampai tidak bisa bangun", "Kemungkinan infeksi berat.", "Hamil & nifas", "pcpnc", ["mobstetri", "Obstetri"]),
		b("o6", "Napas cepat atau sulit bernapas", "Kemungkinan pneumonia, edema paru, atau emboli.", "Hamil & nifas", "pcpnc", GD),
	] },
	{ id: "pediatri", t: "Pediatri", i: "baby", L: [
		b("p1", "Tidak bisa minum atau menyusu", "Tanda bahaya umum pada MTBS.", "2 bulan – 5 tahun", "imci", ["mmtbs", "MTBS"]),
		b("p2", "Memuntahkan semuanya", "Tanda bahaya umum pada MTBS.", "2 bulan – 5 tahun", "imci", ["mmtbs", "MTBS"], undefined, "muntah"),
		b("p3", "Kejang dalam sakit ini", "Tanda bahaya umum pada MTBS.", "2 bulan – 5 tahun", "imci", ["mmtbs", "MTBS"], undefined, "kejang"),
		b("p4", "Letargi atau tidak sadar", "Tanda bahaya umum pada MTBS.", "2 bulan – 5 tahun", "imci", ["mmtbs", "MTBS"], undefined, "penurunan_kesadaran"),
		b("p5", "Diare dengan dua tanda: letargi, mata cekung, atau cubitan kulit kembali sangat lambat", "Dehidrasi berat pada anak.", "Anak", "etat16", ["mcairan37", "Cairan & infus"], undefined, "diare"),
		b("p6", "Demam pada bayi di bawah 2 bulan", "Bayi muda dapat mengalami infeksi berat dengan gejala minimal.", "< 2 bulan", "imci", ["mneonat", "Neonatus"]),
	] },
	{ id: "trauma", t: "Trauma", i: "bandage", L: [
		b("t1", "Luka tembus di kepala, leher, badan, atau lengan dan tungkai bagian proksimal", "Kriteria merah triase lapangan.", "Semua usia", "ftg21", GD),
		b("t2", "Deformitas tengkorak atau dugaan fraktur tengkorak", "Kriteria merah triase lapangan.", "Semua usia", "ftg21", GD),
		b("t3", "Dugaan cedera tulang belakang dengan kelemahan atau baal yang baru", "Kriteria merah triase lapangan.", "Semua usia", "ftg21", ["mortho", "Ortopedi"], undefined, "kesemutan"),
		b("t4", "Dinding dada tidak stabil atau dugaan flail chest", "Kriteria merah triase lapangan.", "Semua usia", "ftg21", GD),
		b("t5", "Dugaan fraktur panggul, atau dua tulang panjang proksimal atau lebih", "Kriteria merah triase lapangan; perdarahan tersembunyi.", "Semua usia", "ftg21", ["mfraktur", "Atlas fraktur"], undefined, "deformitas"),
		b("t6", "Anggota gerak hancur, terkelupas, tanpa nadi, atau amputasi di atas pergelangan", "Kriteria merah triase lapangan.", "Semua usia", "ftg21", ["mortho", "Ortopedi"]),
		b("t7", "Nadi lebih tinggi daripada tekanan sistolik", "Kriteria merah triase lapangan pada usia 10 tahun ke atas.", "≥ 10 tahun", "ftg21", ["mhemo", "Hemodinamik & perdarahan"], (v) => { const s = sis(v); return s === undefined || v.n === undefined || (v.usia !== undefined && v.usia < 10) ? undefined : v.n > s; }),
	] },
	{ id: "infeksi", t: "Infeksi", i: "bug", L: [
		b("i1", "Dugaan infeksi dengan kebingungan, napas cepat, atau tekanan darah rendah", "Kemungkinan sepsis; nilai laktat dan mulai penanganan awal.", "Dewasa", "ssc21", GD, undefined, "hipotensi"),
		b("i2", "Dengue dengan nyeri perut, muntah terus, perdarahan mukosa, gelisah, atau hati membesar", "Tanda bahaya dengue menurut WHO.", "Semua usia", "dengue09", ["mtropis", "Penyakit tropis"], undefined, "perdarahan_kulit"),
		b("i3", "Nyeri hebat yang tidak sebanding dengan tampilan kulit, krepitasi, atau cepat meluas", "Kemungkinan infeksi jaringan lunak nekrotikans.", "Semua usia", "belum9", GD),
		b("i4", "Satu sendi bengkak, sangat nyeri, dan demam", "Kemungkinan artritis septik.", "Semua usia", "belum9", ["mortho", "Ortopedi"], undefined, "nyeri_sendi"),
	] },
];
export const semuaBahaya = () => BAHAYA.flatMap((k) => k.L.map((x) => ({ ...x, k })));
