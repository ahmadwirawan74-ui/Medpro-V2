/**
 * MedPro 3.4 — Basis pengetahuan tambahan per penyakit: tabel klasifikasi, algoritma tata laksana bertahap,
 * tabel perbandingan penyakit mirip, skor klinis bawaan, penyakit wajib lapor, komorbid, dan klasifikasi penunjang FKTP.
 * Ditulis ulang dengan bahasa sendiri dari PPK FKTP (KMK 1186/2022), WHO, GINA 2024, PERHI/PERKENI, KDIGO, GOLD, MTBS.
 */
import type { KT } from "./dz-plus";

// ------------------------------------------------------------------ tabel klasifikasi
export const KTAB: Record<string, KT[]> = {
	dengue: [
		{ t: "Derajat DBD (WHO 1997, dipakai di Indonesia)", h: ["Derajat", "Gambaran"], r: [["I", "Demam + uji tourniquet positif/mudah memar; tanpa perdarahan spontan"], ["II", "Derajat I + perdarahan spontan (kulit, gusi, hidung, saluran cerna)"], ["III", "Kegagalan sirkulasi: nadi cepat lemah, tekanan nadi ≤ 20 mmHg, hipotensi, akral dingin, gelisah (DSS)"], ["IV", "Syok berat: nadi tidak teraba, tekanan darah tidak terukur (DSS)"]] },
		{ t: "Klasifikasi WHO 2009", h: ["Kategori", "Ciri", "Tempat rawat"], r: [["Dengue tanpa warning signs", "Demam + 2 dari: mual-muntah, ruam, nyeri, tourniquet (+), leukopenia", "Rawat jalan dengan kontrol harian"], ["Dengue dengan warning signs", "Nyeri perut, muntah persisten, akumulasi cairan, perdarahan mukosa, letargi, hepatomegali, Ht ↑ + trombosit ↓ cepat", "Rawat inap"], ["Dengue berat", "Kebocoran plasma berat (syok/sesak), perdarahan berat, kerusakan organ berat", "Rawat intensif/rujuk"]] },
	],
	"diare-akut": [{ t: "Derajat dehidrasi (WHO/MTBS)", h: ["Tanda", "Tanpa dehidrasi (A)", "Ringan–sedang (B)", "Berat (C)"], r: [["Keadaan umum", "Baik, sadar", "Gelisah, rewel", "Letargi/tidak sadar"], ["Mata", "Normal", "Cekung", "Sangat cekung"], ["Minum", "Biasa", "Haus, minum lahap", "Malas/tidak bisa minum"], ["Turgor kulit", "Kembali cepat", "Kembali lambat", "Kembali sangat lambat (≥ 2 detik)"], ["Terapi", "Rencana A: oralit di rumah", "Rencana B: oralit 75 mL/kg dalam 3 jam", "Rencana C: RL 100 mL/kg IV"]], n: "Dehidrasi ringan–sedang bila ≥ 2 tanda kolom B; berat bila ≥ 2 tanda kolom C." }],
	asma: [
		{ t: "Derajat serangan asma (GINA)", h: ["Parameter", "Ringan–sedang", "Berat", "Mengancam jiwa"], r: [["Bicara", "Kalimat/frasa", "Kata per kata", "Tidak bisa"], ["Posisi", "Lebih suka duduk", "Duduk membungkuk", "Mengantuk/bingung"], ["Napas (dewasa)", "Meningkat", "> 30×/menit", "Paradoksal"], ["Nadi", "100–120", "> 120", "Bradikardia"], ["SpO₂", "90–95%", "< 90%", "< 90%, sianosis"], ["APE", "> 50% prediksi", "≤ 50%", "Tidak bisa diukur"], ["Mengi", "Ada", "Keras", "Silent chest"]] },
		{ t: "Tingkat kontrol asma (4 minggu terakhir)", h: ["Pertanyaan", "Ya/Tidak"], r: [["Gejala siang > 2×/minggu?", "□"], ["Terbangun malam karena asma?", "□"], ["Butuh pelega > 2×/minggu?", "□"], ["Aktivitas terbatas karena asma?", "□"]], n: "0 'ya' = terkontrol baik · 1–2 = terkontrol sebagian · 3–4 = tidak terkontrol." },
	],
	hipertensi: [{ t: "Klasifikasi tekanan darah (PERHI/ESH)", h: ["Kategori", "Sistolik", "", "Diastolik"], r: [["Optimal", "< 120", "dan", "< 80"], ["Normal", "120–129", "dan/atau", "80–84"], ["Normal tinggi", "130–139", "dan/atau", "85–89"], ["Hipertensi derajat 1", "140–159", "dan/atau", "90–99"], ["Hipertensi derajat 2", "160–179", "dan/atau", "100–109"], ["Hipertensi derajat 3", "≥ 180", "dan/atau", "≥ 110"], ["Hipertensi sistolik terisolasi", "≥ 140", "dan", "< 90"]] }],
	dm2: [{ t: "Kriteria diagnosis & prediabetes (PERKENI)", h: ["Pemeriksaan", "Normal", "Prediabetes", "Diabetes"], r: [["HbA1c", "< 5,7%", "5,7–6,4%", "≥ 6,5%"], ["Gula darah puasa", "70–99", "100–125 (GDPT)", "≥ 126"], ["TTGO 2 jam", "70–139", "140–199 (TGT)", "≥ 200"], ["Gula darah sewaktu", "—", "—", "≥ 200 + gejala klasik"]], n: "Satuan mg/dL. Tanpa gejala klasik, hasil abnormal diulang di hari lain." }],
	pneumonia: [
		{ t: "CURB-65 dan tempat perawatan", h: ["Skor", "Risiko kematian 30 hari", "Tindakan"], r: [["0–1", "Rendah (< 3%)", "Rawat jalan"], ["2", "Sedang (± 9%)", "Pertimbangkan rawat inap singkat/observasi"], ["3–5", "Tinggi (15–40%)", "Rawat inap; 4–5 pertimbangkan ICU"]] },
		{ t: "Klasifikasi batuk/sukar bernapas anak (MTBS)", h: ["Klasifikasi", "Tanda", "Tindakan"], r: [["Pneumonia berat", "Tanda bahaya umum, saturasi < 90%, atau stridor", "Antibiotik dosis pertama, rujuk segera"], ["Pneumonia", "Napas cepat dan/atau tarikan dinding dada ke dalam", "Amoksisilin 2× sehari 3–5 hari, kunjungan ulang 2 hari"], ["Batuk bukan pneumonia", "Tanpa tanda di atas", "Pelega tenggorok, kunjungan ulang 5 hari bila tidak membaik"]], n: "Napas cepat: < 2 bulan ≥ 60, 2–12 bulan ≥ 50, 1–5 tahun ≥ 40 ×/menit." },
	],
	oma: [{ t: "Stadium otitis media akut", h: ["Stadium", "Membran timpani", "Terapi"], r: [["Oklusi tuba", "Retraksi, suram", "Dekongestan (dewasa), atasi ISPA"], ["Hiperemis (presupurasi)", "Hiperemis, edema", "Antibiotik, analgesik"], ["Supurasi", "Bulging (menonjol), nyeri hebat", "Antibiotik; miringotomi bila sangat menonjol (rujuk)"], ["Perforasi", "Robek, otore", "Antibiotik oral + tetes ofloksasin, cuci telinga"], ["Resolusi", "Kembali normal/perforasi menutup", "Kontrol; > 2 bulan otore → OMSK"]] }],
	abortus: [{ t: "Jenis abortus", h: ["Jenis", "Perdarahan", "Ostium", "Jaringan", "Uterus"], r: [["Iminens", "Sedikit", "Tertutup", "Belum keluar", "Sesuai usia hamil"], ["Insipiens", "Sedang–banyak", "Terbuka", "Belum keluar", "Sesuai"], ["Inkomplit", "Banyak", "Terbuka", "Sebagian keluar", "Lebih kecil"], ["Komplit", "Sedikit/berhenti", "Tertutup", "Seluruh keluar", "Lebih kecil, kontraksi baik"], ["Missed", "Sedikit/tidak ada", "Tertutup", "Janin mati tertahan", "Lebih kecil dari usia hamil"]] }],
	"ruptur-perineum": [{ t: "Derajat ruptur perineum", h: ["Derajat", "Struktur yang robek", "Penanganan"], r: [["1", "Mukosa vagina, fourchette, kulit perineum", "Jahit/tanpa jahit bila tidak berdarah"], ["2", "+ otot perineum", "Jahit lapis demi lapis di FKTP"], ["3a/3b/3c", "+ sfingter ani eksterna < 50% / > 50% / interna", "Rujuk (repair oleh dokter kompeten)"], ["4", "+ mukosa rektum", "Rujuk"]] }],
	"luka-bakar-ringan": [
		{ t: "Kedalaman luka bakar", h: ["Derajat", "Lapisan", "Tampilan", "Nyeri", "Sembuh"], r: [["1 (superfisial)", "Epidermis", "Merah, kering, tanpa bula", "Nyeri", "3–7 hari tanpa parut"], ["2 superfisial", "Dermis superfisial", "Bula, dasar merah basah, pucat ditekan", "Sangat nyeri", "1–3 minggu"], ["2 dalam", "Dermis dalam", "Bula, dasar pucat-merah bercak", "Berkurang", "> 3 minggu, parut"], ["3 (full thickness)", "Seluruh dermis", "Putih/cokelat seperti kulit, kering", "Tidak nyeri", "Perlu tandur kulit"]] },
		{ t: "Luas — rule of nines (dewasa)", h: ["Area", "% luas"], r: [["Kepala & leher", "9"], ["Masing-masing lengan", "9"], ["Dada + perut", "18"], ["Punggung + bokong", "18"], ["Masing-masing tungkai", "18"], ["Genital/perineum", "1"]], n: "Anak: kepala lebih besar (bayi ± 18%). Telapak tangan pasien termasuk jari ± 1%." },
	],
	hemoroid: [{ t: "Derajat hemoroid interna", h: ["Derajat", "Prolaps", "Terapi"], r: [["1", "Tidak prolaps, hanya berdarah", "Serat, air, topikal"], ["2", "Prolaps saat mengejan, masuk spontan", "Konservatif ± ligasi"], ["3", "Prolaps, perlu dimasukkan manual", "Ligasi/hemoroidektomi (rujuk)"], ["4", "Prolaps menetap, tidak bisa dimasukkan", "Hemoroidektomi (rujuk)"]] }],
	obesitas: [{ t: "IMT Asia-Pasifik (WHO)", h: ["Kategori", "IMT (kg/m²)"], r: [["Berat badan kurang", "< 18,5"], ["Normal", "18,5–22,9"], ["Berat badan lebih", "23–24,9"], ["Obesitas I", "25–29,9"], ["Obesitas II", "≥ 30"]] }],
	malnutrisi: [{ t: "Status gizi anak (WHO, z-score)", h: ["Indeks", "Kategori", "Batas"], r: [["BB/PB atau BB/TB", "Gizi buruk (severely wasted)", "< -3 SD"], ["", "Gizi kurang (wasted)", "-3 s.d. < -2 SD"], ["", "Gizi baik", "-2 s.d. +1 SD"], ["", "Berisiko gizi lebih / gizi lebih / obesitas", "> +1 / > +2 / > +3 SD"], ["PB/U atau TB/U", "Sangat pendek / pendek (stunting)", "< -3 / -3 s.d. < -2 SD"], ["LILA 6–59 bulan", "Gizi buruk", "< 11,5 cm"]] }],
	depresi: [{ t: "PHQ-9: interpretasi skor", h: ["Skor", "Derajat", "Saran"], r: [["0–4", "Minimal", "Pantau"], ["5–9", "Ringan", "Konseling, ulang PHQ-9"], ["10–14", "Sedang", "Psikoterapi dan/atau antidepresan"], ["15–19", "Sedang-berat", "Antidepresan + psikoterapi"], ["20–27", "Berat", "Antidepresan + psikoterapi, pertimbangkan rujuk"]], n: "Butir 9 (pikiran mati/bunuh diri) positif → nilai risiko segera." }],
	kusta: [{ t: "Klasifikasi kusta untuk pengobatan (WHO)", h: ["Tanda", "Pausibasiler (PB)", "Multibasiler (MB)"], r: [["Bercak mati rasa", "1–5", "> 5"], ["Penebalan saraf + gangguan fungsi", "≤ 1 saraf", "> 1 saraf"], ["BTA kerokan", "Negatif", "Positif"], ["MDT", "6 blister dalam 6–9 bulan", "12 blister dalam 12–18 bulan"]], n: "BTA positif selalu MB." }],
	"kejang-demam": [{ t: "Kejang demam sederhana vs kompleks", h: ["Ciri", "Sederhana", "Kompleks"], r: [["Durasi", "< 15 menit", "≥ 15 menit"], ["Bentuk", "Umum (tonik-klonik)", "Fokal/parsial"], ["Berulang dalam 24 jam", "Tidak", "Ya"], ["Setelah kejang", "Sadar kembali", "Bisa ada paresis Todd"], ["Proporsi", "± 80%", "± 20%"]] }],
	"anemia-besi": [{ t: "Batas anemia (WHO, Hb g/dL)", h: ["Kelompok", "Anemia bila Hb <", "Berat bila <"], r: [["Anak 6–59 bulan", "11", "7"], ["Anak 5–11 tahun", "11,5", "8"], ["Anak 12–14 tahun", "12", "8"], ["Wanita tidak hamil", "12", "8"], ["Wanita hamil", "11", "7"], ["Pria ≥ 15 tahun", "13", "8"]] }],
	konjungtivitis: [{ t: "Membedakan konjungtivitis", h: ["Ciri", "Bakteri", "Virus", "Alergi"], r: [["Sekret", "Mukopurulen, kelopak lengket pagi", "Berair (serous)", "Berair/mukoid"], ["Gatal", "Minimal", "Minimal", "Sangat gatal"], ["Mata", "Sering unilateral lalu bilateral", "Unilateral → bilateral", "Bilateral"], ["Tanda khas", "Injeksi konjungtiva", "Folikel, KGB preaurikular", "Papil, kemosis, riwayat atopi"], ["Terapi", "Antibiotik topikal", "Suportif, kompres dingin", "Antihistamin/stabilisator sel mast topikal"]] }],
	ppok: [{ t: "Klasifikasi PPOK (GOLD 2024)", h: ["Derajat obstruksi", "FEV1 % prediksi"], r: [["GOLD 1 (ringan)", "≥ 80%"], ["GOLD 2 (sedang)", "50–79%"], ["GOLD 3 (berat)", "30–49%"], ["GOLD 4 (sangat berat)", "< 30%"]], n: "Syarat: FEV1/FVC pascabronkodilator < 0,70. Kelompok A/B/E berdasarkan gejala (mMRC/CAT) dan riwayat eksaserbasi." }],
	"ppok-stabil": [{ t: "Kelompok GOLD ABE & terapi awal", h: ["Kelompok", "Eksaserbasi/tahun", "Gejala", "Terapi awal"], r: [["A", "0–1 (tanpa rawat inap)", "mMRC 0–1, CAT < 10", "Bronkodilator"], ["B", "0–1", "mMRC ≥ 2, CAT ≥ 10", "LABA + LAMA"], ["E", "≥ 2 atau ≥ 1 rawat inap", "Apa pun", "LABA + LAMA (+ ICS bila eosinofil ≥ 300)"]] }],
	ckd: [{ t: "Stadium penyakit ginjal kronik (KDIGO)", h: ["Stadium", "eGFR (mL/menit/1,73 m²)", "Keterangan"], r: [["G1", "≥ 90", "Normal/tinggi (dengan tanda kerusakan ginjal)"], ["G2", "60–89", "Turun ringan"], ["G3a", "45–59", "Turun ringan–sedang"], ["G3b", "30–44", "Turun sedang–berat"], ["G4", "15–29", "Turun berat — persiapan terapi pengganti ginjal"], ["G5", "< 15", "Gagal ginjal"]], n: "Albuminuria: A1 < 30, A2 30–300, A3 > 300 mg/g (UACR)." }],
	"gagal-jantung": [{ t: "Kelas fungsional NYHA", h: ["Kelas", "Gambaran"], r: [["I", "Tanpa keterbatasan aktivitas fisik"], ["II", "Sedikit terbatas; aktivitas biasa menimbulkan sesak/lelah"], ["III", "Sangat terbatas; aktivitas ringan sudah menimbulkan gejala"], ["IV", "Gejala saat istirahat"]] }],
	preeklamsia: [{ t: "Kriteria preeklamsia (POGI)", h: ["Komponen", "Kriteria"], r: [["Tekanan darah", "≥ 140/90 setelah usia hamil 20 minggu (2× selang 15 menit)"], ["Ditambah salah satu", "Proteinuria ≥ +1 / ≥ 300 mg/24 jam, trombosit < 100.000, kreatinin > 1,1, transaminase 2× normal, edema paru, gangguan neurologis/visual, gangguan sirkulasi uteroplasenta"], ["Gejala berat", "TD ≥ 160/110, nyeri kepala hebat, nyeri epigastrium, gangguan penglihatan, edema paru, oliguria"]] }],
	"rinitis-alergi": [{ t: "Klasifikasi ARIA", h: ["Durasi", "Derajat"], r: [["Intermiten: < 4 hari/minggu atau < 4 minggu berturut", "Ringan: tidur, aktivitas, sekolah/kerja normal; gejala tidak mengganggu"], ["Persisten: ≥ 4 hari/minggu dan ≥ 4 minggu", "Sedang–berat: ≥ 1 gangguan (tidur, aktivitas, kerja) atau gejala mengganggu"]] }],
	tbparu: [{ t: "Klasifikasi pasien TB", h: ["Dasar", "Kategori"], r: [["Konfirmasi", "Terkonfirmasi bakteriologis (TCM/BTA/kultur) vs terdiagnosis klinis"], ["Lokasi", "TB paru vs TB ekstraparu"], ["Riwayat pengobatan", "Baru, kambuh, diobati setelah gagal, setelah putus berobat, lain-lain"], ["Resistansi", "Sensitif obat, TB RR, TB MDR, pre-XDR, XDR"], ["Status HIV", "Positif, negatif, tidak diketahui"]] }],
	"hiv-dewasa": [{ t: "Stadium klinis HIV (WHO)", h: ["Stadium", "Contoh kondisi"], r: [["1", "Asimtomatik, limfadenopati generalisata persisten"], ["2", "BB turun < 10%, ISPA berulang, herpes zoster, ulkus mulut berulang, dermatitis seboroik, infeksi jamur kuku"], ["3", "BB turun > 10%, diare/demam > 1 bulan, kandidiasis oral, TB paru, infeksi bakteri berat, anemia/neutropenia/trombositopenia"], ["4", "Wasting syndrome, PCP, toksoplasmosis otak, TB ekstraparu, kriptokokus, sarkoma Kaposi, ensefalopati HIV"]] }],
	malaria: [{ t: "Dosis DHP (dihidroartemisinin-piperakuin) per hari, 3 hari", h: ["BB (kg)", "Tablet DHP 40/320 mg", "Primakuin falciparum (hari 1)"], r: [["5–6", "⅓", "—"], ["7–10", "½", "¼"], ["11–17", "1", "½"], ["18–30", "1½", "¾"], ["31–40", "2", "1"], ["41–59", "3", "1½"], ["≥ 60", "4", "2"]], n: "Primakuin tablet 15 mg (0,25 mg/kg); tidak untuk hamil & bayi < 6 bulan. Vivax: primakuin 0,25 mg/kg 14 hari." }],
	"stroke-iskemik": [{ t: "Membedakan stroke iskemik & hemoragik (klinis)", h: ["Ciri", "Iskemik", "Hemoragik"], r: [["Onset", "Saat istirahat/bangun tidur", "Saat aktivitas"], ["Nyeri kepala, muntah", "Jarang", "Sering, hebat"], ["Penurunan kesadaran", "Jarang awal", "Sering"], ["Kepastian", "CT scan", "CT scan"]], n: "Skor klinis (Siriraj/Gajah Mada) hanya membantu bila CT tidak ada — CT tetap baku." }],
	"kehamilan-normal": [{ t: "Jadwal ANC minimal 6 kali (Kemenkes)", h: ["Trimester", "Kunjungan", "Pemeriksaan penting"], r: [["1 (0–12 mgg)", "2× (1× dokter)", "Skrining kesehatan ibu, lab triple eliminasi, USG"], ["2 (> 12–24 mgg)", "1×", "TD, TFU, DJJ, TTD, protein urin"], ["3 (> 24 mgg–lahir)", "3× (1× dokter, mgg 36)", "Letak janin, USG, rencana persalinan & KB, skrining preeklamsia"]] }],
	"psikotik-akut": [{ t: "Spektrum gangguan psikotik menurut lama gejala", h: ["Lama gejala", "Kemungkinan diagnosis"], r: [["< 1 bulan (onset ≤ 2 minggu)", "Gangguan psikotik akut & sementara (F23)"], ["≥ 1 bulan dengan gejala khas", "Skizofrenia (F20)"], ["≥ 3 bulan waham menetap tanpa halusinasi menonjol", "Gangguan waham menetap (F22)"], ["Bersamaan dengan episode mood", "Skizoafektif / gangguan mood dengan gejala psikotik"]] }],
};

// ------------------------------------------------------------------ algoritma tata laksana bertahap
export interface AN { q?: string; o?: [string, AN][]; r?: string; tone?: "red" | "amber" | "green" | "blue"; s?: string[] }
export const ALGO: Record<string, { t: string; root: AN }> = {
	dengue: { t: "Demam dengue/DBD di FKTP", root: { q: "Apakah ada tanda syok (akral dingin, CRT > 2 dtk, nadi lemah, tekanan nadi ≤ 20)?", o: [
		["Ya", { r: "Syok dengue (derajat III–IV)", tone: "red", s: ["Kristaloid RL/NaCl 0,9% 10–20 mL/kg dalam 15–60 menit", "O₂, pantau tanda vital tiap 15 menit, pasang kateter urin", "Rujuk segera dengan pendampingan sambil resusitasi"] }],
		["Tidak", { q: "Ada warning signs (nyeri perut, muntah terus, perdarahan mukosa, letargi, hepatomegali, Ht naik + trombosit turun cepat) atau komorbid/hamil/bayi?", o: [
			["Ya", { r: "Dengue dengan warning signs / kelompok risiko", tone: "amber", s: ["Rawat inap/rujuk", "Kristaloid 5–7 mL/kg/jam 1–2 jam lalu turunkan bertahap sesuai Ht & klinis", "Cek Ht tiap 4–6 jam"] }],
			["Tidak", { r: "Dengue tanpa warning signs — rawat jalan", tone: "green", s: ["Minum cukup (oralit, jus, air) ± 2 L/hari dewasa", "Parasetamol; hindari OAINS/aspirin", "Kontrol harian: Ht & trombosit, terutama hari 3–6", "Edukasi tanda bahaya untuk segera kembali"] }],
		] }],
	] } },
	"diare-akut": { t: "Diare akut (LINTAS Diare)", root: { q: "Nilai derajat dehidrasi: ≥ 2 tanda berat (letargi, mata sangat cekung, tidak bisa minum, turgor sangat lambat)?", o: [
		["Ya — dehidrasi berat", { r: "Rencana C", tone: "red", s: ["RL 100 mL/kg: bayi < 12 bl 30 mL/kg dalam 1 jam lalu 70 mL/kg dalam 5 jam; ≥ 12 bl 30 mL/kg dalam 30 menit lalu 70 mL/kg dalam 2½ jam", "Bila tidak bisa IV: NGT oralit 20 mL/kg/jam & rujuk", "Nilai ulang tiap 1–2 jam"] }],
		["Tidak", { q: "≥ 2 tanda: gelisah/rewel, mata cekung, haus/minum lahap, turgor lambat?", o: [
			["Ya — dehidrasi ringan–sedang", { r: "Rencana B", tone: "amber", s: ["Oralit 75 mL/kg dalam 3 jam di fasilitas", "Nilai ulang setelah 3 jam → pilih rencana A/B/C", "Zinc 10 hari, lanjutkan ASI"] }],
			["Tidak — tanpa dehidrasi", { r: "Rencana A", tone: "green", s: ["Oralit tiap BAB cair: < 2 th 50–100 mL, ≥ 2 th 100–200 mL", "Zinc 10 hari (< 6 bl 10 mg, ≥ 6 bl 20 mg)", "Lanjutkan ASI/makan, antibiotik hanya bila disentri/kolera", "Kembali bila tanda bahaya"] }],
		] }],
	] } },
	asma: { t: "Serangan asma di FKTP (dewasa)", root: { q: "Ada tanda mengancam jiwa (mengantuk/bingung, silent chest, sianosis)?", o: [
		["Ya", { r: "Mengancam jiwa", tone: "red", s: ["O₂, SABA + ipratropium nebul berulang, steroid sistemik/IV", "Siapkan bantuan napas; rujuk ke IGD/ICU segera"] }],
		["Tidak", { q: "Serangan berat? (bicara kata per kata, RR > 30, nadi > 120, SpO₂ < 90%, APE ≤ 50%)", o: [
			["Ya", { r: "Serangan berat", tone: "amber", s: ["O₂ target 93–95%", "Nebul SABA + ipratropium tiap 20 menit (3× dalam 1 jam)", "Prednison 40–50 mg oral/metilprednisolon IV", "Rujuk/rawat; nilai ulang tiap 20–60 menit"] }],
			["Tidak", { r: "Serangan ringan–sedang", tone: "green", s: ["SABA 4–10 semprot via spacer tiap 20 menit selama 1 jam (atau nebul)", "Prednison 1 mg/kg maks 50 mg 5–7 hari", "Respons baik (APE > 60–80%, SpO₂ > 94%) → pulang dengan ICS-formoterol/ICS, rencana aksi, kontrol 2–7 hari"] }],
		] }],
	] } },
	hipertensi: { t: "Tata laksana hipertensi (dewasa, PERHI)", root: { q: "TD ≥ 180/110 dengan gejala kerusakan organ (nyeri dada, sesak, defisit neurologis, penglihatan kabur)?", o: [
		["Ya", { r: "Emergensi hipertensi", tone: "red", s: ["Rujuk segera ke RS (obat IV)", "Turunkan TD ≤ 25% dalam 1 jam pertama — jangan terlalu cepat"] }],
		["Tidak", { q: "TD 130–139/85–89 (normal tinggi)?", o: [
			["Ya", { r: "Normal tinggi", tone: "blue", s: ["Modifikasi gaya hidup", "Obat bila risiko kardiovaskular sangat tinggi"] }],
			["Tidak — TD ≥ 140/90", { q: "Derajat 1 dengan risiko rendah-sedang?", o: [
				["Ya", { r: "Gaya hidup 3–6 bulan", tone: "green", s: ["Diet rendah garam, olahraga, berat badan ideal", "Bila tidak mencapai target → mulai obat tunggal (ACEi/ARB/CCB/tiazid)"] }],
				["Tidak (derajat 2–3 atau risiko tinggi)", { r: "Mulai obat segera", tone: "amber", s: ["Kombinasi 2 obat dosis rendah (ACEi/ARB + CCB atau diuretik)", "Kontrol 2–4 minggu; naikkan dosis lalu tambah obat ke-3", "Target < 140/90, idealnya < 130/80 bila ditoleransi"] }],
			] }],
		] }],
	] } },
	dm2: { t: "Terapi awal DM tipe 2 (PERKENI)", root: { q: "Ada gejala dekompensasi metabolik (KAD/HHS, BB turun cepat, GD > 300 dengan ketonuria)?", o: [
		["Ya", { r: "Insulin / rujuk", tone: "red", s: ["Rujuk ke RS untuk stabilisasi & insulin"] }],
		["Tidak", { q: "HbA1c saat diagnosis?", o: [
			["< 7,5%", { r: "Monoterapi", tone: "green", s: ["Gaya hidup + metformin (titrasi 500 → 2.000 mg/hari)", "Evaluasi HbA1c 3 bulan"] }],
			["7,5–9%", { r: "Kombinasi 2 obat", tone: "amber", s: ["Metformin + obat kedua (sulfonilurea, DPP-4i, SGLT2-i, atau acarbose)", "Penyakit kardiovaskular/CKD: utamakan SGLT2-i/GLP-1 RA"] }],
			["> 9% (tanpa gejala)", { r: "Kombinasi 2–3 obat atau insulin basal", tone: "amber", s: ["Metformin + 2 obat lain, atau metformin + insulin basal", "Bila > 10% dengan gejala → insulin"] }],
		] }],
	] } },
	faringitis: { t: "Faringitis akut (Centor/McIsaac)", root: { q: "Ada tanda bahaya (stridor, drooling, trismus, pseudomembran, tidak bisa minum)?", o: [
		["Ya", { r: "Rujuk segera", tone: "red", s: ["Pikirkan epiglotitis, abses peritonsil/retrofaring, difteri"] }],
		["Tidak", { q: "Skor McIsaac (lihat kalkulator)?", o: [
			["0–1", { r: "Kemungkinan virus", tone: "green", s: ["Simtomatik, tanpa antibiotik", "Kontrol bila tidak membaik 3–5 hari"] }],
			["2–3", { r: "Tes cepat/kultur bila tersedia", tone: "amber", s: ["Positif → amoksisilin 10 hari", "Tanpa tes: pertimbangkan antibiotik pada skor 3 atau observasi"] }],
			["≥ 4", { r: "Antibiotik empiris dapat dipertimbangkan", tone: "amber", s: ["Amoksisilin 3×500 mg (anak 50 mg/kg/hari) 10 hari atau benzatin penisilin dosis tunggal", "Alergi penisilin: azitromisin 5 hari"] }],
		] }],
	] } },
	isk: { t: "Infeksi saluran kemih", root: { q: "Demam, nyeri pinggang, mual-muntah, atau sepsis?", o: [
		["Ya", { r: "Pielonefritis/ISK berat", tone: "red", s: ["Kultur bila bisa; antibiotik (siprofloksasin 7 hari atau seftriakson)", "Rujuk bila sepsis, muntah, hamil, atau tidak membaik 48–72 jam"] }],
		["Tidak", { q: "Pasien wanita tidak hamil, tanpa kateter/kelainan saluran kemih?", o: [
			["Ya", { r: "Sistitis tanpa komplikasi", tone: "green", s: ["Nitrofurantoin 2×100 mg 5 hari, kotrimoksazol 2×960 mg 3 hari, atau fosfomisin 3 g dosis tunggal", "Minum cukup, kontrol bila tidak membaik 48–72 jam"] }],
			["Tidak (pria/hamil/anak/DM/kateter)", { r: "ISK komplikata", tone: "amber", s: ["Urinalisis + kultur", "Pria 7 hari; hamil: sefaleksin/amoksisilin-klavulanat 7 hari + kultur ulang", "Evaluasi penyebab (prostat, batu, anomali)"] }],
		] }],
	] } },
	anafilaksis: { t: "Anafilaksis", root: { q: "Onset akut gejala kulit/mukosa + gangguan napas atau hipotensi (atau 2 sistem setelah paparan alergen)?", o: [
		["Ya", { r: "Anafilaksis — adrenalin sekarang", tone: "red", s: ["Adrenalin 1:1.000 0,01 mg/kg IM paha anterolateral (maks 0,5 mg dewasa, 0,3 mg anak); ulang tiap 5–15 menit", "Panggil bantuan, posisi telentang tungkai diangkat (sesak: setengah duduk)", "O₂ tinggi, akses IV, NaCl 0,9% 20 mL/kg bila hipotensi", "Tambahan: antihistamin, steroid, nebul salbutamol bila bronkospasme", "Observasi ≥ 4–6 jam atau rujuk"] }],
		["Tidak", { r: "Reaksi alergi ringan", tone: "green", s: ["Antihistamin oral, observasi 1 jam", "Edukasi tanda anafilaksis"] }],
	] } },
	"kejang-demam": { t: "Kejang pada anak demam", root: { q: "Masih kejang saat tiba?", o: [
		["Ya", { r: "Hentikan kejang", tone: "red", s: ["Diazepam rektal 0,5 mg/kg (5 mg < 12 kg, 10 mg ≥ 12 kg) atau IV 0,2–0,5 mg/kg (maks 10 mg)", "Ulang 1× setelah 5 menit bila masih kejang", "Masih kejang → fenitoin/fenobarbital IV & rujuk (status epileptikus)"] }],
		["Tidak", { q: "Ada tanda infeksi SSP (kaku kuduk, UUB membonjol, penurunan kesadaran lama) atau kompleks/fokal?", o: [
			["Ya", { r: "Rujuk", tone: "amber", s: ["Evaluasi meningitis/ensefalitis (pungsi lumbal)", "Kejang fokal/berkepanjangan → neurologi anak"] }],
			["Tidak", { r: "Kejang demam sederhana", tone: "green", s: ["Cari & obati sumber demam", "Edukasi orang tua (tidak menyebabkan kerusakan otak, risiko berulang ± 30%)", "Diazepam rektal untuk di rumah bila perlu"] }],
		] }],
	] } },
	tbparu: { t: "Alur diagnosis TB paru (dewasa)", root: { q: "Terduga TB (batuk ≥ 2 minggu, atau gejala TB + faktor risiko)? Lakukan TCM.", o: [
		["MTB pos, Rif sensitif", { r: "TB sensitif obat", tone: "green", s: ["Mulai 2RHZE/4RH (KDT)", "Tes HIV & gula darah, investigasi kontak", "Catat di SITB"] }],
		["MTB pos, Rif resisten", { r: "TB RR", tone: "red", s: ["Rujuk ke fasyankes TB RO untuk regimen jangka pendek", "Investigasi kontak"] }],
		["MTB negatif", { q: "Foto toraks mendukung TB & tidak respons antibiotik non-OAT?", o: [
			["Ya", { r: "TB terdiagnosis klinis", tone: "amber", s: ["Mulai OAT berdasarkan keputusan klinis dokter", "Pertimbangkan pemeriksaan ulang"] }],
			["Tidak", { r: "Bukan TB / cari diagnosis lain", tone: "blue", s: ["Evaluasi asma, PPOK, bronkiektasis, keganasan", "Ulang evaluasi bila gejala menetap"] }],
		] }],
	] } },
	oma: { t: "Otitis media akut pada anak", root: { q: "Ada tanda bahaya (bengkak retroaurikular, paresis wajah, kaku kuduk)?", o: [
		["Ya", { r: "Rujuk segera (mastoiditis/komplikasi intrakranial)", tone: "red" }],
		["Tidak", { q: "Usia < 6 bulan, otore, atau gejala berat (nyeri sedang-berat > 48 jam, demam ≥ 39 °C)?", o: [
			["Ya", { r: "Antibiotik segera", tone: "amber", s: ["Amoksisilin 80–90 mg/kg/hari dibagi 2", "Gagal 48–72 jam → amoksisilin-klavulanat"] }],
			["Tidak", { r: "Watchful waiting 48–72 jam (≥ 2 tahun, gejala ringan)", tone: "green", s: ["Analgesik parasetamol/ibuprofen", "Antibiotik bila tidak membaik atau memburuk"] }],
		] }],
	] } },
	malaria: { t: "Malaria di FKTP", root: { q: "Ada tanda malaria berat (penurunan kesadaran, kejang, syok, ikterus, oliguria, Hb < 7, hipoglikemia, sesak, perdarahan)?", o: [
		["Ya", { r: "Malaria berat", tone: "red", s: ["Artesunat IV/IM 2,4 mg/kg (bila tersedia) sebelum rujuk; bila tidak ada artemeter IM", "Koreksi hipoglikemia, rujuk segera"] }],
		["Tidak", { q: "Jenis plasmodium (mikroskopis/RDT)?", o: [
			["P. falciparum", { r: "DHP 3 hari + primakuin dosis tunggal hari 1", tone: "green", s: ["Primakuin 0,25 mg/kg (tidak untuk hamil & bayi < 6 bulan)"] }],
			["P. vivax/ovale", { r: "DHP 3 hari + primakuin 14 hari", tone: "green", s: ["Primakuin 0,25 mg/kg/hari 14 hari (cek G6PD bila bisa)"] }],
			["Campuran", { r: "DHP 3 hari + primakuin 14 hari", tone: "amber" }],
		] }],
	] } },
	pneumonia: { t: "Pneumonia komunitas dewasa", root: { q: "Hitung CURB-65", o: [
		["0–1", { r: "Rawat jalan", tone: "green", s: ["Amoksisilin 3×1 g atau azitromisin/doksisiklin 5 hari", "Kontrol 48–72 jam"] }],
		["2", { r: "Pertimbangkan rawat inap/observasi", tone: "amber", s: ["Antibiotik dosis pertama, rujuk bila komorbid/SpO₂ rendah"] }],
		["≥ 3", { r: "Pneumonia berat — rujuk", tone: "red", s: ["O₂, akses IV, antibiotik parenteral (seftriakson) sebelum rujuk"] }],
	] } },
};

// ------------------------------------------------------------------ tabel perbandingan penyakit mirip
export interface CMP { id: string; t: string; ids: string[]; h: string[]; r: string[][] }
export const CMPS: CMP[] = [
	{ id: "demam-tropis", t: "Demam tropis: tifoid vs dengue vs malaria vs leptospirosis", ids: ["tifoid", "dengue", "malaria", "leptospirosis"], h: ["Ciri", "Tifoid", "Dengue", "Malaria", "Leptospirosis"], r: [["Pola demam", "Bertahap naik (step-ladder), terutama sore-malam", "Mendadak tinggi 2–7 hari, pelana kuda", "Periodik (menggigil–panas–berkeringat)", "Mendadak, bifasik"], ["Gejala khas", "Lidah kotor, bradikardia relatif, konstipasi/diare", "Nyeri retro-orbita, mialgia, ruam, perdarahan", "Anemia, splenomegali", "Nyeri betis, conjunctival suffusion, ikterus"], ["Riwayat", "Makanan/air tercemar", "Daerah DBD, nyamuk Aedes", "Tinggal/bepergian ke daerah endemis", "Banjir, selokan, tikus, sawah"], ["Lab", "Leukopenia relatif; Tubex/kultur", "Trombositopenia, Ht naik; NS1/IgM", "Sediaan darah/RDT", "Kreatinin, bilirubin naik; IgM leptospira"], ["Terapi", "Antibiotik (kloramfenikol/sefiksim/azitromisin)", "Cairan, parasetamol (tanpa antibiotik)", "DHP + primakuin", "Doksisiklin/amoksisilin; berat penisilin IV"]] },
	{ id: "otitis", t: "Otitis: OMA vs OME vs OMSK vs otitis eksterna", ids: ["oma", "ome", "omsk", "otitis-eksterna"], h: ["Ciri", "OMA", "OME", "OMSK", "Otitis eksterna"], r: [["Onset", "Akut, sering setelah ISPA", "Subakut-kronik", "Kronik > 2 bulan", "Akut"], ["Nyeri", "Hebat", "Tidak/minimal", "Biasanya tidak", "Hebat, nyeri tarik aurikula/tragus"], ["Membran timpani", "Hiperemis, bulging", "Suram, air-fluid level/gelembung", "Perforasi", "Sulit dinilai (liang edema)"], ["Sekret", "Bila perforasi", "Tidak", "Terus/hilang timbul", "Dari liang telinga"], ["Terapi", "Analgesik ± amoksisilin", "Observasi 3 bulan, rujuk bila tuli", "Cuci telinga, tetes ofloksasin, rujuk", "Bersihkan + tetes antibiotik-steroid"]] },
	{ id: "mata-merah", t: "Mata merah: konjungtivitis vs keratitis vs uveitis anterior vs glaukoma akut", ids: ["konjungtivitis", "keratitis", "uveitis-anterior", "glaukoma-akut", "perdarahan-subkonjungtiva", "episkleritis"], h: ["Ciri", "Konjungtivitis", "Keratitis", "Uveitis anterior", "Glaukoma akut"], r: [["Visus", "Normal", "Turun", "Turun", "Sangat turun"], ["Nyeri", "Ringan (rasa berpasir)", "Sedang–berat", "Sedang", "Hebat + mual muntah"], ["Injeksi", "Konjungtiva", "Siliar", "Siliar", "Siliar/campuran"], ["Kornea", "Jernih", "Infiltrat/ulkus (fluoresein +)", "Jernih/presipitat", "Edema (keruh)"], ["Pupil", "Normal", "Normal/miosis", "Miosis", "Midriasis sedang, tidak reaktif"], ["TIO", "Normal", "Normal", "Normal/rendah", "Sangat tinggi"], ["Sikap", "Terapi FKTP", "Rujuk", "Rujuk", "Rujuk segera"]] },
	{ id: "duh-vagina", t: "Duh tubuh vagina: vaginosis bakterialis vs kandidiasis vs trikomoniasis", ids: ["vaginosis", "kandidiasis-vv", "vaginitis", "duh-tubuh-genital"], h: ["Ciri", "Vaginosis bakterialis", "Kandidiasis", "Trikomoniasis"], r: [["Duh", "Homogen abu-abu, tipis", "Putih kental seperti keju", "Kuning-hijau berbusa"], ["Bau", "Amis (terutama setelah sanggama)", "Tidak", "Bisa berbau"], ["Gatal", "Minimal", "Hebat", "Sedang"], ["pH", "> 4,5", "≤ 4,5", "> 4,5"], ["Mikroskop", "Clue cells, whiff (+)", "Pseudohifa/blastospora (KOH)", "Trichomonas bergerak"], ["Terapi", "Metronidazol 7 hari", "Flukonazol 150 mg/azol vagina", "Metronidazol + obati pasangan"], ["IMS?", "Tidak", "Tidak", "Ya"]] },
	{ id: "asma-ppok", t: "Asma vs PPOK", ids: ["asma", "ppok", "ppok-stabil"], h: ["Ciri", "Asma", "PPOK"], r: [["Onset", "Sering usia muda", "Usia > 40 tahun"], ["Riwayat", "Atopi, keluarga", "Merokok/asap biomassa"], ["Gejala", "Bervariasi, episodik, malam/pagi", "Progresif, menetap"], ["Spirometri", "Reversibel (FEV1 ↑ ≥ 12% & 200 mL)", "FEV1/FVC < 0,70 pascabronkodilator"], ["Terapi utama", "ICS (± LABA)", "Bronkodilator kerja panjang (LAMA/LABA)"]] },
	{ id: "ulkus-genital", t: "Ulkus genital: sifilis vs chancroid vs herpes genital", ids: ["sifilis", "chancroid", "herpes-genital"], h: ["Ciri", "Sifilis primer", "Chancroid", "Herpes genital"], r: [["Lesi", "Tunggal, bersih, indurasi (keras)", "Multipel, kotor, tepi bergaung, lunak", "Vesikel berkelompok → erosi"], ["Nyeri", "Tidak", "Nyeri", "Nyeri"], ["KGB", "Tidak nyeri, keras", "Bubo nyeri, bisa pecah", "Nyeri bilateral"], ["Terapi", "Benzatin penisilin 2,4 juta IU IM", "Azitromisin 1 g/seftriakson", "Asiklovir"]] },
	{ id: "vertigo", t: "Vertigo perifer vs sentral", ids: ["bppv", "vertigo-sentral"], h: ["Ciri", "Perifer (BPPV, neuritis vestibular)", "Sentral (stroke, tumor)"], r: [["Onset", "Mendadak, terkait posisi", "Bisa mendadak atau bertahap"], ["Intensitas", "Berat", "Lebih ringan, tetapi ataksia berat"], ["Nistagmus", "Horizontal-rotatoar searah, ada fatig", "Vertikal murni/berubah arah, tanpa fatig"], ["Gejala neurologis", "Tidak ada", "Ada (diplopia, disartria, kelemahan)"], ["Pendengaran", "Bisa terganggu (Ménière)", "Biasanya normal"], ["HINTS", "Head impulse abnormal", "Head impulse normal, skew deviation"]] },
	{ id: "nyeri-kepala", t: "Nyeri kepala primer: TTH vs migren vs cluster", ids: ["tth", "migren", "cluster-headache"], h: ["Ciri", "Tension-type", "Migren", "Cluster"], r: [["Lokasi", "Bilateral, seperti diikat", "Unilateral (bisa bilateral)", "Unilateral periorbita"], ["Kualitas", "Menekan", "Berdenyut", "Menusuk sangat hebat"], ["Durasi", "30 menit–7 hari", "4–72 jam", "15–180 menit, berkelompok"], ["Gejala penyerta", "Tidak ada mual", "Mual, fotofobia, fonofobia, aura", "Mata merah berair, hidung tersumbat ipsilateral, gelisah"], ["Akut", "Parasetamol/OAINS", "OAINS, triptan", "O₂ 100% 12–15 L/menit, triptan"]] },
	{ id: "ruam-anak", t: "Ruam pada anak: campak vs rubela vs varisela vs HFMD", ids: ["campak", "rubela", "varisela", "hfmd", "skarlatina"], h: ["Ciri", "Campak", "Rubela", "Varisela", "HFMD"], r: [["Prodromal", "3C, demam tinggi 3–4 hari", "Ringan, limfadenopati retroaurikular/oksipital", "Ringan 1–2 hari", "Demam ringan, nyeri mulut"], ["Ruam", "Makulopapular dari wajah ke bawah, sembuh hiperpigmentasi", "Makulopapular halus cepat menyebar, hilang 3 hari", "Vesikel berbagai stadium, sentripetal", "Vesikel di telapak tangan-kaki, ulkus mulut"], ["Tanda khas", "Bercak Koplik", "Bercak Forchheimer", "Tetesan embun di atas dasar merah", "Lesi oval di tangan-kaki"], ["Bahaya", "Pneumonia, ensefalitis, gizi buruk", "Sindrom rubela kongenital (ibu hamil)", "Infeksi sekunder, pneumonia (dewasa)", "Ensefalitis (EV71)"]] },
	{ id: "dermatitis", t: "Dermatitis atopik vs kontak iritan vs kontak alergi", ids: ["dermatitis-atopik", "dermatitis-kontak", "dermatitis-numularis"], h: ["Ciri", "Atopik", "Kontak iritan", "Kontak alergi"], r: [["Mekanisme", "Genetik + barier kulit + atopi", "Kerusakan langsung oleh bahan", "Hipersensitivitas tipe IV"], ["Lokasi", "Bayi: wajah, ekstensor; anak/dewasa: lipatan", "Tempat kontak (tangan)", "Tempat kontak, bisa menyebar"], ["Onset", "Kronik kambuhan", "Cepat (akut) atau kumulatif", "24–72 jam setelah paparan ulang"], ["Diagnosis", "Kriteria Hanifin-Rajka", "Riwayat paparan", "Uji tempel (patch test)"], ["Terapi", "Emolien, steroid topikal", "Hindari iritan, emolien, steroid", "Hindari alergen, steroid topikal"]] },
	{ id: "dm", t: "DM tipe 1 vs tipe 2", ids: ["dm1", "dm2"], h: ["Ciri", "Tipe 1", "Tipe 2"], r: [["Usia", "Anak/remaja (bisa dewasa)", "Dewasa (makin sering pada remaja obesitas)"], ["Tubuh", "Kurus", "Sering obesitas"], ["Onset", "Cepat, sering KAD", "Pelan, sering tanpa gejala"], ["Patogenesis", "Destruksi autoimun sel β", "Resistensi insulin + defek sekresi"], ["Terapi", "Insulin seumur hidup", "Gaya hidup + obat oral ± insulin"]] },
	{ id: "tiroid", t: "Hipertiroid vs hipotiroid", ids: ["hipertiroid", "hipotiroid", "goiter"], h: ["Ciri", "Hipertiroid", "Hipotiroid"], r: [["Berat badan", "Turun walau nafsu makan naik", "Naik"], ["Suhu", "Tidak tahan panas, berkeringat", "Tidak tahan dingin"], ["Jantung", "Takikardia, AF", "Bradikardia"], ["Saraf", "Tremor, gelisah", "Lambat, depresi, refleks relaksasi lambat"], ["Kulit/rambut", "Hangat lembap", "Kering kasar, rambut rontok"], ["Lab", "TSH ↓, FT4 ↑", "TSH ↑, FT4 ↓"]] },
	{ id: "mastitis", t: "Bendungan ASI vs mastitis vs abses payudara", ids: ["bendungan-asi", "mastitis"], h: ["Ciri", "Bendungan ASI", "Mastitis", "Abses"], r: [["Waktu", "Hari 3–5 postpartum", "Minggu 2–6", "Setelah mastitis tidak tuntas"], ["Lokasi", "Bilateral, menyeluruh", "Unilateral, sektoral", "Unilateral, massa"], ["Demam", "Ringan/tidak", "Tinggi, flu-like", "Bervariasi"], ["Teraba", "Penuh, keras, nyeri", "Merah, hangat, nyeri", "Fluktuasi"], ["Terapi", "Sering menyusui, kompres", "Lanjut menyusui + antibiotik", "Aspirasi/insisi"]] },
];

// ------------------------------------------------------------------ penyakit wajib lapor
export interface NF { re: RegExp; jenis: string; waktu: string; ket: string }
export const NOTIF: NF[] = [
	{ re: /kolera|pes\b|difteri|polio|rabies|antraks|avian|flu burung|campak|morbili|pertusis|tetanus neonatorum|chikungunya|yellow fever|meningitis|leptospir|demam berdarah|dengue|malaria|hepatitis a|keracunan makanan|diare akut|disentri/i, jenis: "Penyakit menular potensial KLB/wabah (Permenkes 1501/2010)", waktu: "Laporan W1 dalam 1 × 24 jam bila curiga KLB; laporan mingguan W2/SKDR", ket: "Lapor ke Puskesmas/Dinas Kesehatan kabupaten-kota, lakukan penyelidikan epidemiologi (PE) & penanggulangan awal." },
	{ re: /tuberkulosis|\btb\b|tb paru/i, jenis: "Program TB nasional", waktu: "Setiap kasus dicatat di SITB", ket: "Lakukan investigasi kontak serumah & tawarkan terapi pencegahan TB." },
	{ re: /hiv|sifilis|gonore|hepatitis b|hepatitis c/i, jenis: "Program HIV-IMS & triple eliminasi", waktu: "Pencatatan & pelaporan rutin bulanan (SIHA)", ket: "Jaga kerahasiaan; notifikasi pasangan dengan persetujuan pasien." },
	{ re: /kusta|lepra|frambusia|filariasis|skistosomiasis/i, jenis: "Penyakit tropis terabaikan (program eliminasi)", waktu: "Pencatatan & pelaporan rutin", ket: "Pemeriksaan kontak & dukungan program eliminasi." },
	{ re: /afp|lumpuh layuh|poliomielitis/i, jenis: "Surveilans AFP (eradikasi polio)", waktu: "1 × 24 jam", ket: "Ambil 2 spesimen feses selang 24 jam dalam 14 hari kelumpuhan." },
	{ re: /gigitan|rabies/i, jenis: "Kasus gigitan hewan penular rabies (GHPR)", waktu: "1 × 24 jam", ket: "Koordinasi dengan dinas peternakan untuk observasi hewan 14 hari." },
];

// ------------------------------------------------------------------ komorbid yang sering menyertai
export const KOMORB: Record<string, string[]> = {
	dm2: ["hipertensi", "dislipidemia", "obesitas", "ckd", "neuropati-diabetik", "kaki-diabetik", "tbparu", "depresi", "sindrom-metabolik"],
	hipertensi: ["dm2", "dislipidemia", "obesitas", "ckd", "gagal-jantung", "stroke-iskemik", "gout"],
	dislipidemia: ["dm2", "hipertensi", "obesitas", "sindrom-metabolik", "ska"],
	obesitas: ["dm2", "hipertensi", "dislipidemia", "gout", "osteoartritis", "gerd", "depresi"],
	gout: ["hipertensi", "ckd", "dislipidemia", "obesitas", "sindrom-metabolik", "batu-saluran-kemih"],
	tbparu: ["hiv-dewasa", "dm2", "malnutrisi", "anemia-besi"],
	"hiv-dewasa": ["tbparu", "kandidiasis-oral", "sifilis", "hepatitis-b", "hepatitis-c", "herpes-zoster", "depresi"],
	asma: ["rinitis-alergi", "dermatitis-atopik", "gerd", "obesitas", "rinosinusitis-akut"],
	"rinitis-alergi": ["asma", "dermatitis-atopik", "rinosinusitis-akut", "konjungtivitis"],
	"dermatitis-atopik": ["asma", "rinitis-alergi", "alergi-makanan"],
	depresi: ["gad", "dm2", "hipertensi", "tth", "insomnia"],
	skizofrenia: ["obesitas", "dm2", "dislipidemia", "skizofrenia-eps"],
	ckd: ["hipertensi", "dm2", "anemia-besi", "gout", "gagal-jantung"],
	"gagal-jantung": ["hipertensi", "ska", "fibrilasi-atrium", "dm2", "ckd"],
	"anemia-besi": ["cacing-tambang", "askariasis", "malnutrisi", "hemoroid", "dispepsia"],
	malnutrisi: ["tbparu", "diare-akut", "pneumonia", "anemia-besi", "stunting", "defisiensi-vitamin"],
	stunting: ["malnutrisi", "anemia-besi", "askariasis", "diare-akut"],
	gerd: ["obesitas", "asma", "dispepsia"],
	"kehamilan-normal": ["anemia-kehamilan", "emesis-gravidarum", "isk", "preeklamsia"],
	les: ["ckd", "anemia-hemolitik", "hipertensi"],
	"artritis-reumatoid": ["anemia-besi", "osteoartritis", "depresi"],
	ppok: ["gagal-jantung", "pneumonia", "depresi", "osteoartritis"],
};

// ------------------------------------------------------------------ penyakit endemik yang bisa ditandai
export const ENDEMIC: [string, string][] = [["malaria", "Malaria"], ["dengue", "Dengue/DBD"], ["filariasis", "Filariasis"], ["leptospirosis", "Leptospirosis"], ["skistosomiasis", "Skistosomiasis"], ["kusta", "Kusta"], ["frambusia", "Frambusia"], ["rabies", "Rabies"], ["tifoid", "Demam tifoid"], ["tbparu", "Tuberkulosis"], ["taeniasis", "Taeniasis/sistiserkosis"], ["cacing-tambang", "Cacing tambang"]];

// ------------------------------------------------------------------ penunjang: tersedia di FKTP atau rujukan
const FKTP_RE = /\b(darah (rutin|lengkap|tepi)|hb\b|hemoglobin|hematokrit|leukosit|trombosit|hitung jenis|led\b|gula darah|gds|gdp|gd2pp|glukosa|urin(alisis)?|dipstik|protein urin|keton|feses|tinja|bta\b|tcm\b|tes cepat|rapid|rdt\b|ns1|igm|igg|widal|tubex|tes kehamilan|plano|hcg|hbsag|anti-?hiv|tes hiv|sifilis|vdrl|rpr|golongan darah|koh\b|gram\b|sediaan basah|apusan|tzanck|asam urat|kolesterol|spo2|saturasi|oksimetri|ekg\b|peak flow|ape\b|tourniquet|lampu wood|garpu tala|snellen|visus|tonometri schiotz|fluoresein|otoskop|tes selotip|monofilamen|lila|antropometri)/i;
export function labSplit(items: string[]): [string[], string[]] {
	const a: string[] = [], b: string[] = [];
	for (const x of items) (FKTP_RE.test(x) && !/\b(ct|mri|kultur|biopsi|endoskopi|kolonoskopi|ekokardio|spirometri|histopatologi|pcr|elisa|angiografi|hormon|tsh|ft4|feritin|eeg|emg|serologi lanjut)\b/i.test(x) ? a : b).push(x);
	return [a, b];
}

// ------------------------------------------------------------------ skor klinis bawaan
export interface SI { l: string; p?: number; o?: [string, number][] }
export interface SC { id: string; t: string; items: SI[]; interp: [number, string, "green" | "amber" | "red"][]; note?: string }
const yes = (l: string, p = 1): SI => ({ l, p });
export const SCORES: SC[] = [
	{ id: "centor", t: "Skor Centor/McIsaac (faringitis)", items: [yes("Suhu > 38 °C"), yes("Tidak ada batuk"), yes("Pembesaran/eksudat tonsil"), yes("KGB servikal anterior membesar & nyeri"), { l: "Usia", o: [["3–14 tahun", 1], ["15–44 tahun", 0], ["≥ 45 tahun", -1]] }], interp: [[1, "0–1: tidak perlu tes/antibiotik (risiko SGA 1–10%)", "green"], [3, "2–3: tes cepat/kultur; antibiotik bila positif (risiko 11–35%)", "amber"], [99, "≥ 4: risiko SGA 51–53% — antibiotik empiris dapat dipertimbangkan", "red"]] },
	{ id: "curb65", t: "CURB-65 (pneumonia)", items: [yes("Confusion (bingung baru)"), yes("Ureum > 7 mmol/L (BUN > 19 mg/dL)"), yes("Respiratory rate ≥ 30×/menit"), yes("Blood pressure: sistolik < 90 atau diastolik ≤ 60"), yes("Usia ≥ 65 tahun")], interp: [[1, "0–1: rawat jalan", "green"], [2, "2: pertimbangkan rawat inap", "amber"], [99, "≥ 3: pneumonia berat — rawat inap/ICU", "red"]], note: "Tanpa ureum dapat dipakai CRB-65 (0 rawat jalan, ≥ 1 pertimbangkan rujuk)." },
	{ id: "phq9", t: "PHQ-9 (depresi) — 2 minggu terakhir", items: ["Kurang minat/senang melakukan sesuatu", "Merasa sedih, murung, putus asa", "Sulit tidur, tidur tidak nyenyak, atau terlalu banyak tidur", "Lelah atau kurang tenaga", "Nafsu makan berkurang atau berlebihan", "Merasa buruk tentang diri sendiri/gagal", "Sulit konsentrasi", "Bergerak/bicara lambat atau gelisah berlebihan", "Pikiran lebih baik mati atau menyakiti diri"].map((l) => ({ l, o: [["Tidak pernah", 0], ["Beberapa hari", 1], ["> separuh hari", 2], ["Hampir setiap hari", 3]] as [string, number][] })), interp: [[4, "Minimal", "green"], [9, "Ringan", "green"], [14, "Sedang", "amber"], [19, "Sedang-berat", "red"], [99, "Berat", "red"]], note: "Butir terakhir > 0 → tanyakan rencana bunuh diri secara langsung." },
	{ id: "gad7", t: "GAD-7 (cemas) — 2 minggu terakhir", items: ["Merasa gugup, cemas, atau tegang", "Tidak bisa menghentikan/mengendalikan rasa khawatir", "Terlalu khawatir tentang banyak hal", "Sulit santai", "Sangat gelisah sehingga sulit duduk diam", "Mudah kesal atau marah", "Takut seolah sesuatu yang buruk akan terjadi"].map((l) => ({ l, o: [["Tidak pernah", 0], ["Beberapa hari", 1], ["> separuh hari", 2], ["Hampir setiap hari", 3]] as [string, number][] })), interp: [[4, "Minimal", "green"], [9, "Ringan", "green"], [14, "Sedang", "amber"], [99, "Berat", "red"]] },
	{ id: "qsofa", t: "qSOFA (curiga sepsis)", items: [yes("Napas ≥ 22×/menit"), yes("Perubahan status mental (GCS < 15)"), yes("Sistolik ≤ 100 mmHg")], interp: [[1, "< 2: risiko rendah — tetap pantau", "green"], [99, "≥ 2: risiko luaran buruk — tata laksana sepsis & rujuk", "red"]] },
	{ id: "chads", t: "CHA₂DS₂-VASc (fibrilasi atrium)", items: [yes("Gagal jantung/disfungsi ventrikel kiri"), yes("Hipertensi"), { l: "Usia", o: [["< 65", 0], ["65–74", 1], ["≥ 75", 2]] }, yes("Diabetes melitus"), yes("Riwayat stroke/TIA/tromboemboli", 2), yes("Penyakit vaskular (infark, PAD, plak aorta)"), yes("Perempuan")], interp: [[0, "0 (pria): tidak perlu antikoagulan", "green"], [1, "1 (pria) / 2 (wanita): pertimbangkan antikoagulan", "amber"], [99, "≥ 2 (pria) / ≥ 3 (wanita): antikoagulan dianjurkan (rujuk)", "red"]] },
	{ id: "wellspe", t: "Wells (emboli paru)", items: [yes("Tanda klinis DVT", 3), yes("Diagnosis lain kurang mungkin dibanding EP", 3), yes("Nadi > 100", 1.5), yes("Imobilisasi ≥ 3 hari atau operasi 4 minggu terakhir", 1.5), yes("Riwayat DVT/EP", 1.5), yes("Hemoptisis"), yes("Keganasan aktif")], interp: [[4, "≤ 4: EP kurang mungkin (periksa D-dimer)", "amber"], [99, "> 4: EP mungkin — rujuk untuk CT angiografi", "red"]] },
	{ id: "gerdq", t: "GERD-Q (7 hari terakhir)", items: [{ l: "Rasa terbakar di dada (heartburn)", o: [["0 hari", 0], ["1 hari", 1], ["2–3 hari", 2], ["4–7 hari", 3]] }, { l: "Isi lambung naik ke tenggorok/mulut", o: [["0 hari", 0], ["1 hari", 1], ["2–3 hari", 2], ["4–7 hari", 3]] }, { l: "Nyeri ulu hati", o: [["0 hari", 3], ["1 hari", 2], ["2–3 hari", 1], ["4–7 hari", 0]] }, { l: "Mual", o: [["0 hari", 3], ["1 hari", 2], ["2–3 hari", 1], ["4–7 hari", 0]] }, { l: "Sulit tidur karena heartburn/regurgitasi", o: [["0 hari", 0], ["1 hari", 1], ["2–3 hari", 2], ["4–7 hari", 3]] }, { l: "Minum obat tambahan (antasida)", o: [["0 hari", 0], ["1 hari", 1], ["2–3 hari", 2], ["4–7 hari", 3]] }], interp: [[7, "< 8: GERD kurang mungkin", "green"], [99, "≥ 8: kemungkinan GERD tinggi — uji terapi PPI", "amber"]] },
	{ id: "findrisc", t: "FINDRISC (risiko DM 10 tahun)", items: [{ l: "Usia", o: [["< 45", 0], ["45–54", 2], ["55–64", 3], ["> 64", 4]] }, { l: "IMT", o: [["< 25", 0], ["25–30", 1], ["> 30", 3]] }, { l: "Lingkar perut (pria/wanita)", o: [["< 94 / < 80", 0], ["94–102 / 80–88", 3], ["> 102 / > 88", 4]] }, { l: "Aktivitas fisik ≥ 30 menit/hari", o: [["Ya", 0], ["Tidak", 2]] }, { l: "Makan sayur/buah setiap hari", o: [["Ya", 0], ["Tidak", 1]] }, yes("Pernah minum obat antihipertensi", 2), yes("Pernah gula darah tinggi", 5), { l: "Keluarga dengan DM", o: [["Tidak", 0], ["Kakek/nenek, paman/bibi, sepupu", 3], ["Orang tua, saudara kandung, anak", 5]] }], interp: [[6, "< 7: risiko rendah (1%)", "green"], [11, "7–11: sedikit meningkat (4%)", "green"], [14, "12–14: sedang (17%) — skrining GDP", "amber"], [99, "≥ 15: tinggi (33–50%) — periksa gula darah", "red"]] },
	{ id: "mmrc", t: "mMRC (sesak pada PPOK)", items: [{ l: "Derajat sesak", o: [["0: sesak hanya saat olahraga berat", 0], ["1: sesak saat jalan cepat/menanjak", 1], ["2: jalan lebih lambat dari sebaya karena sesak", 2], ["3: berhenti setelah jalan ± 100 m", 3], ["4: terlalu sesak untuk keluar rumah/berpakaian", 4]] }], interp: [[1, "0–1: gejala sedikit", "green"], [99, "≥ 2: gejala banyak (kelompok B/E)", "amber"]] },
];
export const SCORE_FOR: Record<string, string[]> = { faringitis: ["centor"], "tonsilitis-kronik": ["centor"], pneumonia: ["curb65"], depresi: ["phq9"], "campuran-cemas-depresi": ["phq9", "gad7"], gad: ["gad7"], sepsis: ["qsofa"], "fibrilasi-atrium": ["chads"], "emboli-paru": ["wellspe"], gerd: ["gerdq"], dispepsia: ["gerdq"], dm2: ["findrisc"], obesitas: ["findrisc"], "sindrom-metabolik": ["findrisc"], ppok: ["mmrc"], "ppok-stabil": ["mmrc"] };

// ------------------------------------------------------------------ mnemonik tambahan & kata kunci ICD-9-CM
export const ICD9_HINT: [RegExp, string[]][] = [
	[/nebul/i, ["nebul", "inhalasi"]], [/jahit|hecting|vulnus|laserat/i, ["jahit", "suture", "luka"]], [/insisi|abses|drainase/i, ["insisi", "drainase"]], [/ekstraksi|benda asing/i, ["benda asing", "removal"]], [/irigasi|serumen/i, ["serumen", "irigasi"]], [/sirkumsisi|fimosis/i, ["sirkumsisi"]], [/tampon|epistaksis/i, ["tampon", "epistaksis"]], [/infus|cairan iv|rehidrasi/i, ["infus", "injeksi"]], [/ekg/i, ["ekg", "elektrokardiogram"]], [/persalinan|partus/i, ["persalinan", "partus"]], [/akdr|iud|implan|kb/i, ["iud", "implan", "kontrasepsi"]], [/injeksi|im\b|suntik/i, ["injeksi"]], [/kuretase|evakuasi|avm/i, ["kuretase", "aspirasi"]],
];
