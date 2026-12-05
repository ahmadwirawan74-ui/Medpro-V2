/**
 * MedPro 3.5 — Alur tata laksana ringkas penyakit tingkat 4 (bagian A: infeksi, metabolik, GI, urogenital, saraf, jiwa).
 * Langkah pertama (tanda bahaya → stabilkan & rujuk) dibuat otomatis; di sini pertanyaan kunci berikutnya.
 * Ditulis ulang dengan bahasa sendiri dari PPK FKTP (KMK 1186/2022), PNPK, WHO, MTBS, PERKENI, PAPDI, PERDOSKI.
 */
import type { A4T } from "./dz-plus";

export const A4_A: Record<string, A4T> = {
	bronkiolitis: { t: "Bronkiolitis pada bayi", q: "Bayi minum baik, SpO₂ ≥ 92–94%, napas < 60×/menit, tanpa apnea?", o: [
		["Ya — ringan", "Rawat jalan", "green", ["Cuci hidung NaCl 0,9% + isap lendir sebelum menyusu", "ASI lebih sering dengan porsi kecil", "Tidak perlu bronkodilator, steroid, atau antibiotik rutin", "Kontrol 1–2 hari; puncak gejala hari 3–5"]],
		["Tidak — sedang/berat", "Rawat inap/rujuk", "amber", ["O₂ bila SpO₂ < 92%", "Cairan IV/NGT bila asupan < 50–75% kebutuhan", "Rujuk segera bila apnea, sianosis, retraksi berat, usia < 3 bulan, prematur, atau PJB"]],
	], red: ["O₂ nasal kanul, posisi setengah duduk", "Isap lendir hidung", "Rujuk dengan pendampingan; pantau apnea selama perjalanan"] },
	tifoid: { t: "Demam tifoid di FKTP", q: "Pasien masih bisa makan-minum per oral dan tanpa komplikasi?", o: [
		["Ya", "Rawat jalan dengan antibiotik oral", "green", ["Kloramfenikol 4×500 mg 14 hari, atau tiamfenikol, atau kotrimoksazol 2×960 mg 14 hari", "Alternatif: sefiksim 2×100–200 mg, azitromisin 1×500 mg 7 hari (dewasa)", "Tirah baring sampai bebas demam; diet lunak rendah serat", "Kontrol 3 hari: demam harus turun 3–5 hari"]],
		["Tidak (muntah terus, lemah berat, hamil, anak kecil)", "Rawat inap/rujuk", "amber", ["Cairan IV, seftriakson 2–4 g/hari (anak 80 mg/kg/hari) 3–5 hari", "Pantau tanda perforasi & perdarahan usus (minggu ke-2–3)"]],
	], red: ["Akses IV, resusitasi cairan kristaloid", "Puasakan bila nyeri perut hebat/akut abdomen", "Seftriakson IV dosis pertama lalu rujuk (bedah bila perforasi)"] },
	leptospirosis: { t: "Leptospirosis", q: "Ada ikterik, oliguria, perdarahan, sesak, atau hipotensi (sindrom Weil)?", o: [
		["Tidak — ringan (anikterik)", "Rawat jalan + antibiotik oral", "green", ["Doksisiklin 2×100 mg 7 hari (dewasa), atau amoksisilin 4×500 mg 7 hari (hamil/anak)", "Parasetamol, cukup minum", "Kontrol 2–3 hari; ukur urin & cek ikterik"]],
		["Ya — berat", "Rujuk segera", "red", ["Penisilin G 1,5 juta IU IV tiap 6 jam atau seftriakson 1 g IV sebelum rujuk", "Cairan IV hati-hati (risiko perdarahan paru)", "Catat diuresis; dialisis mungkin diperlukan"]],
	] },
	campak: { t: "Campak (morbili)", q: "Ada komplikasi (pneumonia, diare berat, kejang/penurunan kesadaran, gizi buruk, kekeruhan kornea)?", o: [
		["Tidak", "Rawat jalan & isolasi", "green", ["Vitamin A 2 dosis (hari 1 & 2): < 6 bl 50.000 IU, 6–11 bl 100.000 IU, ≥ 12 bl 200.000 IU", "Antipiretik, cukup cairan & gizi", "Isolasi sampai 4 hari setelah ruam muncul", "Laporkan sebagai kasus suspek campak (surveilans)"]],
		["Ya", "Rujuk/rawat inap", "amber", ["Vitamin A dosis ke-3 bila ada kelainan mata (2–4 minggu kemudian)", "Antibiotik bila pneumonia/otitis", "Rujuk bila ensefalitis atau gizi buruk"]],
	] },
	hipoglikemia: { t: "Hipoglikemia (GD < 70 mg/dL)", q: "Pasien sadar dan bisa menelan?", o: [
		["Ya", "Aturan 15–15", "green", ["Beri 15–20 g glukosa (3–4 sdm gula/120–150 mL jus manis)", "Cek ulang GD 15 menit; ulangi bila masih < 70", "Setelah normal beri makanan berkarbohidrat kompleks", "Cari penyebab: dosis SU/insulin, telat makan, olahraga, alkohol, ginjal"]],
		["Tidak — penurunan kesadaran", { r: "Hipoglikemia berat", tone: "red", s: ["Dekstrosa 40% 25–50 mL IV (anak: D10% 2–5 mL/kg)", "Lanjut infus D10% dan cek GD tiap 15–30 menit", "Tanpa akses IV: glukagon 1 mg IM/SC", "Hipoglikemia akibat sulfonilurea → observasi ≥ 24 jam/rujuk"] }],
	] },
	dislipidemia: { t: "Dislipidemia (PERKENI 2021)", q: "Pasien termasuk risiko sangat tinggi (PJK/stroke/PAD, DM dengan kerusakan organ, CKD berat)?", o: [
		["Ya", "Statin intensitas tinggi", "amber", ["Atorvastatin 40–80 mg atau rosuvastatin 20–40 mg", "Target LDL < 55 mg/dL dan turun ≥ 50%", "Tambah ezetimib bila target tidak tercapai"]],
		["Tidak", { q: "Risiko tinggi/sedang (DM, hipertensi, merokok, LDL ≥ 190)?", o: [
			["Ya", { r: "Statin intensitas sedang–tinggi + gaya hidup", tone: "blue", s: ["Simvastatin 20–40 mg atau atorvastatin 10–20 mg", "Target LDL < 70 (tinggi) / < 100 mg/dL (sedang)", "Cek profil lipid 4–12 minggu setelah mulai"] }],
			["Tidak", { r: "Gaya hidup dahulu 3 bulan", tone: "green", s: ["Diet rendah lemak jenuh, serat tinggi, aktivitas 150 menit/minggu, berhenti merokok", "TG ≥ 500 mg/dL → fibrat (cegah pankreatitis)"] }],
		] }],
	] },
	gout: { t: "Artritis gout & hiperurisemia", q: "Sedang serangan akut (sendi merah, bengkak, nyeri hebat)?", o: [
		["Ya", "Atasi serangan dahulu", "amber", ["Kolkisin 1 mg lalu 0,5 mg 1 jam kemudian (maks 1,5 mg hari pertama), lanjut 0,5–1 mg/hari", "Atau OAINS dosis penuh (natrium diklofenak, naproksen) 5–7 hari", "Atau prednison 30–35 mg/hari 5 hari bila OAINS kontraindikasi", "Jangan mulai/hentikan alopurinol saat serangan; istirahat & kompres dingin"]],
		["Tidak — fase interkritikal", "Terapi penurun asam urat bila indikasi", "blue", ["Indikasi: ≥ 2 serangan/tahun, tofus, artropati, batu ginjal", "Alopurinol mulai 100 mg/hari (CKD lebih rendah), naikkan 100 mg tiap 2–4 minggu", "Target asam urat < 6 mg/dL (< 5 bila tofus)", "Profilaksis kolkisin 0,5–1 mg/hari 3–6 bulan pertama"]],
	] },
	"anemia-besi": { t: "Anemia defisiensi besi", q: "Hb < 7 g/dL, gagal jantung, atau perdarahan aktif?", o: [
		["Tidak", "Besi oral + cari penyebab", "green", ["Sulfas ferosus 1×(60–120 mg besi elemental) atau selang sehari; anak 3 mg/kg/hari", "Cari sumber perdarahan: cacing, menstruasi berat, GI (dewasa > 50 th/pria → rujuk endoskopi)", "Cek Hb 4 minggu: naik ≥ 1–2 g/dL = respons baik", "Lanjutkan 3 bulan setelah Hb normal untuk mengisi cadangan"]],
		["Ya", "Rujuk untuk transfusi/besi IV", "red", ["O₂ bila sesak; batasi aktivitas", "Rujuk ke RS; transfusi PRC bertahap bila simtomatik/gagal jantung"]],
	] },
	gerd: { t: "GERD", q: "Ada alarm (disfagia, BB turun, muntah darah/melena, anemia, usia > 55 th onset baru)?", o: [
		["Tidak", "PPI empiris", "green", ["Omeprazol 20 mg/lansoprazol 30 mg 1× sehari 30 menit sebelum makan pagi, 4–8 minggu", "Tinggikan kepala tempat tidur, makan terakhir ≥ 3 jam sebelum tidur, turunkan BB", "Respons baik → turunkan bertahap/on-demand", "Gagal 8 minggu → rujuk endoskopi"]],
		["Ya", "Rujuk endoskopi", "amber", ["Mulai PPI sambil menunggu", "Hematemesis/melena → tatalaksana perdarahan saluran cerna atas"]],
	] },
	dispepsia: { t: "Dispepsia & gastritis", q: "Ada alarm (usia > 55 th onset baru, BB turun, disfagia, muntah persisten, anemia, melena)?", o: [
		["Tidak", "Terapi empiris", "green", ["Antasida/PPI 2–4 minggu; hindari OAINS, kopi, alkohol, rokok", "Dominan nyeri epigastrium → PPI; dominan rasa penuh/kembung → prokinetik (domperidon 3×10 mg)", "Pertimbangkan tes & eradikasi H. pylori bila berulang"]],
		["Ya", "Rujuk endoskopi", "amber", ["Hentikan OAINS", "Hematemesis/melena → stabilisasi & rujuk"]],
	] },
	disentri: { t: "Disentri (BAB berdarah)", q: "Ada dehidrasi berat, anak < 2 bulan, gizi buruk, atau tampak toksik?", o: [
		["Tidak", "Disentri basiler: antibiotik oral", "green", ["Siprofloksasin 2×500 mg 3 hari (anak 15 mg/kg 2×/hari 3 hari)", "Ditemukan trofozoit amuba → metronidazol 3×500–750 mg 7–10 hari (anak 10 mg/kg 3×)", "Oralit + zinc (anak), lanjutkan makan", "Kontrol 2 hari: bila tidak membaik ganti antibiotik/rujuk"]],
		["Ya", "Rawat inap/rujuk", "red", ["Rehidrasi sesuai rencana C bila berat", "Antibiotik parenteral (seftriakson)"]],
	] },
	"hepatitis-a": { t: "Hepatitis A", q: "Ada tanda gagal hati (penurunan kesadaran, INR memanjang, perdarahan) atau ikterik berat dengan muntah terus?", o: [
		["Tidak", "Suportif, rawat jalan", "green", ["Istirahat, makan cukup kalori, hindari alkohol & obat hepatotoksik (parasetamol maks 2 g/hari)", "Kebersihan tangan; isolasi enterik sampai 1 minggu setelah ikterik", "Kontak serumah: vaksin hepatitis A dalam 2 minggu bila tersedia", "Cek SGOT/SGPT & bilirubin 1–2 minggu"]],
		["Ya", "Rujuk segera", "red", ["Infus dekstrosa, cegah hipoglikemia", "Hindari sedatif"]],
	] },
	askariasis: { t: "Kecacingan usus (STH)", q: "Ada tanda obstruksi usus/bilier (nyeri perut hebat, muntah, perut kembung, ikterik)?", o: [
		["Tidak", "Obat cacing dosis tunggal", "green", ["Albendazol 400 mg dosis tunggal (anak 1–2 th 200 mg)", "Atau mebendazol 500 mg dosis tunggal / pirantel pamoat 10 mg/kg", "Trikuriasis berat: albendazol 400 mg 3 hari", "POPM: ulangi tiap 6 bulan di daerah endemis; jaga higiene & jamban"]],
		["Ya", "Rujuk bedah", "red", ["Puasakan, pasang NGT, cairan IV", "Jangan beri obat cacing saat obstruksi lengkap"]],
	] },
	pielonefritis: { t: "Pielonefritis akut", q: "Pasien bisa minum obat oral, tidak hamil, tanpa sepsis/obstruksi?", o: [
		["Ya", "Rawat jalan", "green", ["Siprofloksasin 2×500 mg 7 hari atau levofloksasin 750 mg 5 hari", "Alternatif: sefiksim 2×200 mg 10–14 hari", "Kultur urin sebelum antibiotik bila tersedia", "Kontrol 48–72 jam: demam harus turun"]],
		["Tidak", "Rawat inap/rujuk", "amber", ["Seftriakson 1–2 g IV/hari", "Hamil: rawat inap; hindari kuinolon", "USG ginjal bila curiga obstruksi/abses"]],
	] },
	vaginosis: { t: "Vaginosis bakterialis", q: "Pasien sedang hamil?", o: [
		["Tidak", "Metronidazol", "green", ["Metronidazol 2×500 mg 7 hari (hindari alkohol)", "Alternatif: klindamisin krim 2% intravaginal 7 hari", "Pasangan tidak perlu diobati rutin", "Kambuh ≥ 3×/tahun → terapi supresi"]],
		["Ya", "Obati bila bergejala", "blue", ["Metronidazol oral 2×500 mg 7 hari aman di trimester 2–3", "Trimester 1: klindamisin 2×300 mg 7 hari", "Risiko persalinan preterm & KPD — edukasi"]],
	] },
	"kandidiasis-vv": { t: "Vulvovaginitis kandida", q: "Kasus berat (eritema luas, fisura) atau berulang ≥ 4×/tahun, atau hamil?", o: [
		["Tidak — tanpa komplikasi", "Antijamur dosis singkat", "green", ["Flukonazol 150 mg oral dosis tunggal", "Atau klotrimazol tablet vagina 500 mg dosis tunggal / 100 mg 7 hari", "Pakaian dalam katun, hindari douching"]],
		["Ya", "Terapi diperpanjang", "amber", ["Berat: flukonazol 150 mg tiap 72 jam 2–3 dosis", "Berulang: induksi lalu flukonazol 150 mg/minggu 6 bulan; cek DM", "Hamil: hanya azol topikal 7 hari (flukonazol oral dihindari)"]],
	] },
	gonore: { t: "Gonore tanpa komplikasi", q: "Ada komplikasi (PID, epididimitis, gonore diseminata) atau neonatus?", o: [
		["Tidak", "Terapi sindromik", "green", ["Seftriakson 250 mg IM dosis tunggal (Pedoman IMS Kemenkes; dosis 500–1.000 mg menurut pedoman internasional terbaru)", "+ terapi klamidia: doksisiklin 2×100 mg 7 hari (hamil: azitromisin 1 g)", "Obati pasangan seksual; abstinensi 7 hari", "Tawarkan tes HIV & sifilis; notifikasi pasangan"]],
		["Ya", "Rujuk", "red", ["Seftriakson dosis pertama sebelum rujuk", "Konjungtivitis gonore neonatus: seftriakson 25–50 mg/kg IM, rujuk"]],
	] },
	tth: { t: "Tension-type headache", q: "Nyeri kepala ≥ 15 hari/bulan selama > 3 bulan (kronik) atau pemakaian analgesik ≥ 10–15 hari/bulan?", o: [
		["Tidak — episodik", "Analgesik + non-farmakologi", "green", ["Parasetamol 500–1.000 mg atau ibuprofen 400 mg saat nyeri, batasi < 2–3 hari/minggu", "Relaksasi, pijat, perbaiki postur & tidur", "Buku harian nyeri kepala"]],
		["Ya", "Profilaksis + atasi overuse", "amber", ["Amitriptilin 10–25 mg malam, naikkan perlahan", "Hentikan analgesik berlebihan (medication overuse headache)", "Skrining depresi/cemas; rujuk bila tidak membaik"]],
	] },
	migren: { t: "Migren", q: "Serangan ≥ 4 hari/bulan atau sangat mengganggu (perlu profilaksis)?", o: [
		["Tidak", "Terapi akut", "green", ["Ibuprofen 400–800 mg / parasetamol 1 g / aspirin 900 mg sedini mungkin", "+ antiemetik (metoklopramid 10 mg / domperidon 10 mg)", "Berat: sumatriptan 50–100 mg bila tersedia (hindari pada PJK/stroke)", "Istirahat di ruang gelap & tenang; hindari pencetus"]],
		["Ya", "Tambah profilaksis", "blue", ["Propranolol 2×20–40 mg, atau flunarizin 5–10 mg malam, atau amitriptilin 10–25 mg", "Evaluasi 2–3 bulan; target serangan turun ≥ 50%", "Batasi analgesik < 10 hari/bulan"]],
	] },
	"bells-palsy": { t: "Bell's palsy", q: "Dahi ikut lumpuh (tipe perifer), tanpa defisit neurologis lain, onset < 72 jam?", o: [
		["Ya", "Steroid + perawatan mata", "green", ["Prednison 60 mg/hari 5 hari lalu turunkan 5 hari (1 mg/kg/hari), mulai ≤ 72 jam", "Berat (House-Brackmann V–VI): tambah asiklovir 5×400 mg/valasiklovir 3×1 g 7 hari", "Air mata buatan siang, salep mata & tutup mata malam", "Fisioterapi wajah; 70–85% pulih dalam 3–6 bulan"]],
		["Tidak — dahi tidak lumpuh/defisit lain", "Curiga lesi sentral (stroke)", "red", ["Rujuk segera ke IGD/neurologi", "Vesikel di telinga → Ramsay Hunt: asiklovir + steroid, rujuk THT"]],
	] },
	bppv: { t: "BPPV", q: "Dix-Hallpike positif (nistagmus torsional-vertikal, laten 1–5 detik, < 1 menit, kelelahan)?", o: [
		["Ya — kanal posterior", "Manuver reposisi", "green", ["Manuver Epley ke sisi yang positif; ulangi sampai Dix-Hallpike negatif", "Latihan Brandt-Daroff di rumah", "Betahistin/antihistamin hanya singkat bila mual hebat", "Kambuh bisa terjadi; ajarkan manuver mandiri"]],
		["Tidak/ragu", "Cari penyebab lain", "amber", ["Supine roll test untuk kanal horizontal (manuver Lempert/BBQ roll)", "Nistagmus vertikal murni/arah berubah, ataksia berat, nyeri kepala → curiga sentral, rujuk"]],
	] },
	depresi: { t: "Depresi ringan–sedang di FKTP", q: "Ada ide/rencana bunuh diri, gejala psikotik, atau tidak mampu merawat diri?", o: [
		["Tidak", { q: "Derajat (PHQ-9)?", o: [
			["Ringan (5–9)", { r: "Psikoedukasi & intervensi psikososial", tone: "green", s: ["Aktivasi perilaku, aktivitas fisik, perbaiki tidur", "Konseling/pemecahan masalah; libatkan keluarga", "Kontrol 2–4 minggu dengan PHQ-9 ulang"] }],
			["Sedang (10–19)", { r: "Antidepresan + psikoterapi", tone: "amber", s: ["Fluoksetin 10–20 mg pagi (atau sertralin 25–50 mg), naikkan setelah 4 minggu bila perlu", "Efek muncul 2–4 minggu; lanjutkan 6–12 bulan setelah remisi", "Kontrol 1–2 minggu pertama (efek samping, ide bunuh diri)"] }],
		] }],
		["Ya", { r: "Depresi berat/risiko bunuh diri — rujuk", tone: "red", s: ["Jangan tinggalkan pasien sendirian; jauhkan alat berbahaya", "Libatkan keluarga; rujuk ke psikiater/RS jiwa"] }],
	] },
	"psikotik-akut": { t: "Gangguan psikotik akut", q: "Pasien gaduh gelisah/agresif membahayakan diri atau orang lain?", o: [
		["Ya", "Tenangkan & amankan", "red", ["Pendekatan verbal tenang; fiksasi fisik hanya bila perlu dan sesuai prosedur", "Haloperidol 5 mg IM ± diazepam 10 mg IV/IM (atau lorazepam), ulangi 30–60 menit bila perlu", "Singkirkan penyebab organik (demam, hipoglikemia, intoksikasi, cedera kepala)", "Rujuk ke RS jiwa"]],
		["Tidak", "Antipsikotik oral + observasi", "amber", ["Risperidon 1–2 mg/hari atau haloperidol 2×1,5–5 mg", "Kontrol tiap minggu; pantau EPS (trihexyphenidyl 2 mg bila perlu)", "Lanjutkan 1–3 bulan setelah remisi; rujuk bila > 1 bulan tidak membaik"]],
	] },
	skizofrenia: { t: "Skizofrenia di FKTP (rujuk balik)", q: "Pasien stabil (tidak gaduh, tidak ada ide bunuh diri, minum obat teratur)?", o: [
		["Ya", "Lanjutkan terapi pemeliharaan", "green", ["Lanjutkan antipsikotik dosis efektif terendah (risperidon 2–4 mg, haloperidol 5–10 mg, klorpromazin 100–300 mg)", "Pantau efek samping: EPS, BB, GD, lipid (antipsikotik atipikal)", "Psikoedukasi keluarga, rehabilitasi psikososial, cegah pasung", "Kontrol tiap bulan; injeksi depot (flufenazin dekanoat) bila tidak patuh"]],
		["Tidak — kambuh", "Tingkatkan terapi / rujuk", "amber", ["Cari pencetus: putus obat, zat, stres", "Naikkan dosis bertahap; gaduh gelisah → tatalaksana akut lalu rujuk"]],
	] },
	"skizofrenia-eps": { t: "Efek samping antipsikotik", q: "Jenis keluhan?", o: [
		["Distonia akut (leher kaku, mata mendelik)", "Antikolinergik segera", "amber", ["Difenhidramin 50 mg IM/IV atau sulfas atropin 0,25–0,5 mg IM", "Lanjut trihexyphenidyl 2×2 mg beberapa hari"]],
		["Parkinsonisme/akatisia", "Sesuaikan dosis", "blue", ["Turunkan dosis atau ganti ke atipikal", "Parkinsonisme: trihexyphenidyl 2–3×2 mg", "Akatisia: propranolol 2×10–20 mg"]],
		["Demam tinggi, rigid, kesadaran turun", "Curiga sindrom neuroleptik maligna", "red", ["Hentikan antipsikotik, dinginkan, cairan IV", "Rujuk segera (CK, fungsi ginjal)"]],
	] },
	"gangguan-penyesuaian": { t: "Gangguan penyesuaian", q: "Ada ide bunuh diri atau gejala memenuhi depresi berat/PTSD?", o: [
		["Tidak", "Intervensi psikososial", "green", ["Konseling suportif, pemecahan masalah terkait stresor", "Teknik relaksasi, perbaiki tidur & aktivitas", "Obat simtomatik singkat bila perlu (hindari benzodiazepin jangka panjang)", "Gejala umumnya mereda ≤ 6 bulan setelah stresor berakhir"]],
		["Ya", "Rujuk/terapi sesuai diagnosis", "red", ["Tatalaksana risiko bunuh diri; rujuk psikiater"]],
	] },
	"gaduh-gelisah-nonorganik": { t: "Gaduh gelisah", q: "Sudah disingkirkan penyebab organik (hipoglikemia, hipoksia, demam/infeksi SSP, intoksikasi, cedera kepala)?", o: [
		["Belum/ragu", "Cari penyebab organik", "amber", ["Cek GD, SpO₂, suhu, tanda rangsang meningeal, riwayat zat", "Organik → tatalaksana penyebab & rujuk"]],
		["Sudah — nonorganik", "Tranquilisasi cepat", "red", ["Amankan pasien & petugas; bujukan verbal dahulu", "Haloperidol 5 mg IM ± diazepam 10 mg IV pelan (atau lorazepam 2 mg IM)", "Ulangi 30–60 menit bila perlu; pantau napas & tanda vital", "Rujuk ke RS jiwa setelah tenang"]],
	] },
	"distonia-akut": { t: "Distonia akut akibat obat", q: "Ada stridor/laringospasme (distonia laring)?", o: [
		["Tidak", "Antikolinergik/antihistamin", "green", ["Difenhidramin 25–50 mg IM/IV (anak 1 mg/kg) atau sulfas atropin 0,5 mg IM", "Respons dalam 10–30 menit; lanjut trihexyphenidyl 2×2 mg 2–3 hari", "Kurangi dosis/ganti obat pencetus (haloperidol, metoklopramid)"]],
		["Ya", "Gawat darurat jalan napas", "red", ["Difenhidramin IV segera, O₂, siapkan bantuan napas", "Rujuk ke IGD"]],
	] },
	skabies: { t: "Skabies", q: "Pasien bayi < 2 bulan, hamil, atau skabies krustosa (kulit tebal berskuama luas)?", o: [
		["Tidak", "Permetrin 5%", "green", ["Oles permetrin 5% seluruh tubuh dari leher ke bawah (bayi termasuk kepala), bilas setelah 8–12 jam; ulangi 7 hari", "Obati seluruh anggota keluarga/kontak serumah bersamaan", "Cuci pakaian & sprei air panas/jemur; benda tak bisa dicuci disimpan 3 hari dalam plastik", "Gatal dapat menetap 2–4 minggu; antihistamin"]],
		["Ya", "Regimen khusus", "amber", ["Bayi/hamil: krim sulfur presipitatum 5–10% 3 malam berturut-turut", "Krustosa: permetrin + ivermektin oral, rujuk SpKK", "Infeksi sekunder (impetigo) → antibiotik"]],
	] },
	tinea: { t: "Tinea korporis/kruris & pitiriasis versikolor", q: "Lesi luas, mengenai kulit kepala/kuku, atau gagal terapi topikal?", o: [
		["Tidak", "Antijamur topikal", "green", ["Mikonazol/klotrimazol 2% atau terbinafin 1% krim 2×/hari, oles melebihi tepi lesi", "Lanjutkan 1–2 minggu setelah klinis sembuh (total 2–4 minggu)", "Pitiriasis versikolor: sampo ketokonazol 2%/selenium sulfida 5–10 menit, 3–5 hari", "Jaga kulit kering, jangan berbagi handuk"]],
		["Ya", "Antijamur oral", "amber", ["Terbinafin 250 mg/hari 2–4 minggu atau itrakonazol 100–200 mg/hari 2 minggu", "Griseofulvin 10–20 mg/kg/hari untuk tinea kapitis anak 6–8 minggu", "Cek fungsi hati bila terapi lama"]],
	] },
	"herpes-zoster": { t: "Herpes zoster", q: "Mengenai mata (V1/Hutchinson sign), telinga (Ramsay Hunt), diseminata, atau imunokompromais?", o: [
		["Tidak", "Antivirus oral bila ≤ 72 jam", "green", ["Asiklovir 5×800 mg 7 hari atau valasiklovir 3×1 g 7 hari", "Analgesik (parasetamol/OAINS); nyeri berat → tambah gabapentin/amitriptilin", "Kompres basah bila vesikel pecah; jaga kebersihan", "Lansia > 50 th: risiko neuralgia pascaherpes — edukasi"]],
		["Ya", "Rujuk spesialis", "red", ["Mulai asiklovir oral/IV sebelum rujuk", "Zoster oftalmikus → rujuk mata; imunokompromais → asiklovir IV"]],
	] },
	varisela: { t: "Varisela", q: "Usia > 12 th/dewasa, hamil, neonatus, imunokompromais, atau ada komplikasi?", o: [
		["Tidak — anak sehat", "Simtomatik", "green", ["Parasetamol (jangan aspirin — sindrom Reye)", "Bedak salisil/kalamin, antihistamin untuk gatal; potong kuku", "Isolasi sampai semua lesi menjadi krusta", "Asiklovir 4×20 mg/kg 5 hari dapat diberikan ≤ 24 jam onset"]],
		["Ya", "Antivirus ± rujuk", "amber", ["Dewasa: asiklovir 5×800 mg 7 hari", "Hamil/imunokompromais/pneumonia/ensefalitis → rujuk (asiklovir IV)", "Neonatus dari ibu varisela peripartum → rujuk"]],
	] },
	impetigo: { t: "Impetigo", q: "Lesi sedikit dan terlokalisasi (≤ 5 lesi, area kecil)?", o: [
		["Ya", "Antibiotik topikal", "green", ["Bersihkan krusta dengan kompres NaCl/air hangat", "Mupirosin 2% atau asam fusidat 2% 3×/hari 5–7 hari", "Cuci tangan, potong kuku, jangan berbagi handuk"]],
		["Tidak — luas/bulosa/gejala sistemik", "Antibiotik oral", "amber", ["Kloksasilin/dikloksasilin 4×250–500 mg (anak 25–50 mg/kg/hari) 7 hari", "Atau sefaleksin 4×250–500 mg; alergi penisilin → eritromisin/klindamisin", "Waspadai GNAPS (urin merah/edema) 1–3 minggu kemudian"]],
	] },
	akne: { t: "Akne vulgaris", q: "Derajat akne?", o: [
		["Ringan (komedo ± papul sedikit)", "Topikal", "green", ["Retinoid topikal (tretinoin 0,025–0,05%/adapalen 0,1%) malam hari", "+ benzoil peroksida 2,5–5% pagi", "Sabun lembut, jangan memencet, hindari kosmetik komedogenik", "Evaluasi 6–8 minggu"]],
		["Sedang (papul-pustul banyak)", "Topikal kombinasi ± antibiotik oral", "amber", ["Retinoid + BPO + klindamisin topikal", "Doksisiklin 2×50–100 mg 6–12 minggu (bukan monoterapi; hindari pada hamil/anak < 8 th)", "Perempuan: pertimbangkan pil KB kombinasi"]],
		["Berat (nodul/kista, skar)", "Rujuk SpKK", "red", ["Kandidat isotretinoin (wajib kontrasepsi)", "Mulai doksisiklin + topikal sambil menunggu"]],
	] },
	urtikaria: { t: "Urtikaria akut", q: "Ada angioedema bibir/lidah, sesak, stridor, hipotensi, atau muntah hebat?", o: [
		["Tidak", "Antihistamin non-sedatif", "green", ["Setirizin 10 mg/loratadin 10 mg 1×/hari; boleh dinaikkan sampai 4× dosis bila tidak terkontrol", "Hindari pencetus (obat, makanan, OAINS)", "Kortikosteroid singkat (prednison 3–5 hari) hanya bila berat", "> 6 minggu → urtikaria kronik"]],
		["Ya", { r: "Anafilaksis", tone: "red", s: ["Adrenalin 0,3–0,5 mg IM paha anterolateral (anak 0,01 mg/kg, maks 0,3 mg), ulangi 5–15 menit", "Baringkan, kaki diangkat; O₂; cairan kristaloid 20 mL/kg", "Rujuk setelah stabil"] }],
	] },
	sifilis: { t: "Sifilis primer, sekunder & laten", q: "Stadium?", o: [
		["Primer/sekunder/laten dini (< 1 tahun)", "Benzatin penisilin dosis tunggal", "green", ["Benzatin benzilpenisilin 2,4 juta IU IM dosis tunggal (2 sisi bokong)", "Alergi penisilin (tidak hamil): doksisiklin 2×100 mg 14 hari", "Obati pasangan; tes HIV", "Waspadai reaksi Jarisch-Herxheimer (demam beberapa jam setelah suntik)"]],
		["Laten lanjut/tidak diketahui", "Penisilin 3 dosis", "amber", ["Benzatin penisilin 2,4 juta IU IM 1×/minggu selama 3 minggu", "Alergi: doksisiklin 2×100 mg 28 hari", "Cek RPR/VDRL 6, 12, 24 bulan (target turun ≥ 4×)"]],
		["Hamil", "Wajib penisilin", "red", ["Tidak ada alternatif yang aman bagi janin — desensitisasi bila alergi", "Bayi lahir dari ibu sifilis → evaluasi sifilis kongenital"]],
	] },
	"hiv-dewasa": { t: "HIV dewasa tanpa komplikasi", q: "Ada infeksi oportunistik aktif (TB, kriptokokus, PCP) atau CD4 sangat rendah dengan gejala?", o: [
		["Tidak", "Mulai ARV segera (test & treat)", "green", ["TLD: tenofovir 300 mg + lamivudin 300 mg + dolutegravir 50 mg 1×/hari", "Skrining TB tiap kunjungan; TPT (INH/3HP) bila tidak TB aktif", "Kotrimoksazol profilaksis bila CD4 < 200 atau stadium 3–4", "Viral load 6 bulan, lalu tiap 12 bulan; konseling kepatuhan"]],
		["Ya", "Atasi IO dulu/rujuk", "amber", ["TB: OAT dulu, ARV dalam 2 minggu (CD4 < 50) atau ≤ 8 minggu", "Meningitis kriptokokus: tunda ARV 4–6 minggu, rujuk", "Pantau IRIS"]],
	] },
	"kelainan-refraksi": { t: "Kelainan refraksi", q: "Visus membaik dengan pinhole?", o: [
		["Ya", "Koreksi kacamata", "green", ["Refraksi subjektif: miopia → lensa sferis negatif terkecil dengan visus terbaik; hipermetropia → positif terbesar", "Astigmatisme ringan → silinder; rujuk bila perlu refraksi objektif", "Anak: kontrol tiap 6–12 bulan; aktivitas luar ruang ≥ 2 jam/hari memperlambat miopia"]],
		["Tidak", "Bukan kelainan refraksi murni", "amber", ["Cari katarak, kelainan retina/saraf optik, ambliopia", "Rujuk ke SpM"]],
	] },
	presbiopia: { t: "Presbiopia", q: "Usia ≥ 40 tahun, visus jauh normal, keluhan baca dekat?", o: [
		["Ya", "Kacamata baca (adisi)", "green", ["Adisi sesuai usia: 40 th +1,0 D; 45 th +1,5; 50 th +2,0; 55 th +2,5; ≥ 60 th +3,0", "Tambahkan ke koreksi jauh (bifokal/progresif bila perlu)", "Uji baca jarak 33 cm"]],
		["Tidak/visus jauh turun", "Periksa penyebab lain", "amber", ["Koreksi refraksi jauh; curiga katarak/glaukoma bila tidak membaik", "Ukur TIO bila tersedia"]],
	] },
	blefaritis: { t: "Blefaritis", q: "Ada kalazion/hordeolum berulang, keratitis, atau penurunan visus?", o: [
		["Tidak", "Higiene kelopak", "green", ["Kompres hangat 5–10 menit 2×/hari", "Bersihkan tepi kelopak dengan sampo bayi encer/pembersih kelopak", "Salep antibiotik (kloramfenikol/eritromisin) tepi kelopak 1–2 minggu bila stafilokokus", "Air mata buatan; atasi dermatitis seboroik/rosasea"]],
		["Ya", "Rujuk SpM", "amber", ["Pertimbangkan doksisiklin oral dosis rendah (rosasea okular)"]],
	] },
	hordeolum: { t: "Hordeolum", q: "Ada selulitis preseptal/orbita (bengkak luas, demam, nyeri gerak bola mata, proptosis)?", o: [
		["Tidak", "Kompres hangat", "green", ["Kompres hangat 10–15 menit 3–4×/hari; pijat lembut ke arah tepi kelopak", "Salep antibiotik topikal bila pecah/infeksi kulit sekitar", "Jangan dipencet; tidak sembuh 1–2 minggu → insisi (rujuk/insisi FKTP terlatih)"]],
		["Ya", "Antibiotik sistemik & rujuk", "red", ["Preseptal ringan: amoksisilin-klavulanat oral, kontrol 24–48 jam", "Tanda orbita → rujuk segera (antibiotik IV)"]],
	] },
	trikiasis: { t: "Trikiasis", q: "Hanya beberapa bulu mata tanpa entropion & kornea jernih?", o: [
		["Ya", "Epilasi", "green", ["Cabut bulu mata dengan pinset (epilasi) — kambuh 4–6 minggu", "Salep antibiotik bila ada erosi kornea", "Cari riwayat trakoma/blefaritis kronik"]],
		["Tidak (entropion, banyak bulu, ulkus kornea)", "Rujuk SpM", "amber", ["Bedah koreksi kelopak/elektrolisis", "Ulkus kornea → rujuk segera"]],
	] },
	"benda-asing-konjungtiva": { t: "Benda asing konjungtiva", q: "Ada curiga trauma tembus (riwayat palu-logam, kecepatan tinggi, pupil tidak bulat, bilik mata dangkal)?", o: [
		["Tidak", "Ekstraksi di FKTP", "green", ["Tetes anestesi topikal (tetrakain/pantokain)", "Eversi kelopak atas; angkat dengan lidi kapas basah/jarum 25G tangensial", "Fluoresein untuk cek erosi kornea", "Salep antibiotik 3–5 hari; jangan beri tetes anestesi untuk dibawa pulang"]],
		["Ya", "Trauma tembus — rujuk segera", "red", ["Jangan tekan bola mata; pasang pelindung (eye shield) tanpa bebat tekan", "Puasakan, antiemetik, analgesik; rujuk SpM"]],
	] },
	"perdarahan-subkonjungtiva": { t: "Perdarahan subkonjungtiva", q: "Ada trauma tembus, penurunan visus, nyeri hebat, berulang, atau gangguan perdarahan/antikoagulan?", o: [
		["Tidak", "Edukasi & observasi", "green", ["Tidak perlu obat; air mata buatan bila iritasi", "Hilang sendiri 1–3 minggu, warna berubah merah → kuning", "Cek tekanan darah (hipertensi) & GD"]],
		["Ya", "Evaluasi lanjut/rujuk", "amber", ["Trauma → singkirkan ruptur bola mata", "Berulang → periksa darah lengkap, faal hemostasis, INR"]],
	] },
	"mata-kering": { t: "Mata kering", q: "Ada penurunan visus, nyeri hebat, defek epitel kornea, atau curiga Sjögren/SJS?", o: [
		["Tidak", "Lubrikan & lingkungan", "green", ["Air mata buatan 4–6×/hari (tanpa pengawet bila > 4×)", "Kedip teratur, aturan 20-20-20 saat layar, humidifier, hindari kipas/AC langsung", "Kompres hangat & higiene kelopak bila disfungsi kelenjar meibom", "Tinjau obat (antihistamin, antikolinergik, isotretinoin)"]],
		["Ya", "Rujuk SpM", "amber", ["Pertimbangkan siklosporin topikal/punctal plug di spesialis"]],
	] },
	episkleritis: { t: "Episkleritis", q: "Nyeri berat menjalar, visus turun, atau merah keunguan yang tidak memucat dengan fenilefrin (curiga skleritis)?", o: [
		["Tidak", "Simtomatik", "green", ["Kompres dingin, air mata buatan", "OAINS oral (ibuprofen 3×400 mg) bila nyeri", "Steroid topikal ringan singkat hanya bila berat (sebaiknya dengan konsultasi SpM)", "Sembuh 1–3 minggu; berulang → cari penyakit autoimun"]],
		["Ya", "Curiga skleritis — rujuk", "red", ["Rujuk SpM dalam 24 jam; skleritis dapat mengancam penglihatan"]],
	] },
	influenza: { t: "Influenza", q: "Termasuk risiko tinggi (lansia ≥ 65 th, hamil, anak < 2 th, komorbid kronik) atau gejala berat?", o: [
		["Tidak", "Simtomatik", "green", ["Istirahat, cukup cairan, parasetamol", "Antibiotik tidak diperlukan", "Etika batuk, masker; di rumah sampai 24 jam bebas demam", "Kembali bila sesak, nyeri dada, demam > 3–5 hari"]],
		["Ya", "Oseltamivir ± rujuk", "amber", ["Oseltamivir 2×75 mg 5 hari, idealnya ≤ 48 jam onset (bila tersedia)", "Sesak/SpO₂ < 94% → rujuk (pneumonia)", "Vaksinasi influenza tahunan untuk kelompok risiko"]],
	] },
	pertusis: { t: "Pertusis", q: "Usia < 6 bulan, apnea/sianosis saat batuk, kejang, atau pneumonia?", o: [
		["Tidak", "Makrolid + isolasi", "green", ["Azitromisin 10 mg/kg hari 1, lalu 5 mg/kg hari 2–5 (dewasa 500 mg lalu 250 mg)", "Atau eritromisin 4×12,5 mg/kg 14 hari", "Isolasi 5 hari setelah antibiotik; profilaksis kontak serumah", "Lengkapi imunisasi DPT; laporkan (penyakit PD3I)"]],
		["Ya", "Rawat inap/rujuk", "red", ["O₂ dan isap lendir saat serangan", "Rujuk ke RS; bayi kecil berisiko apnea fatal"]],
	] },
	"laringitis-akut": { t: "Laringitis akut", q: "Ada stridor, sesak, drooling, atau gejala > 3 minggu (dewasa perokok)?", o: [
		["Tidak", "Istirahat suara", "green", ["Istirahat bicara (bukan berbisik), minum hangat, uap air", "Hindari rokok, alkohol, kafein", "Antibiotik hanya bila jelas infeksi bakteri", "Pertimbangkan GERD (laryngopharyngeal reflux) bila berulang"]],
		["Ya", "Rujuk", "amber", ["Stridor anak → tatalaksana croup/epiglotitis", "Suara serak > 3 minggu → laringoskopi (singkirkan keganasan)"]],
	] },
	"bronkitis-akut": { t: "Bronkitis akut", q: "Ada tanda pneumonia (napas cepat, ronki fokal, SpO₂ turun, demam tinggi > 3 hari) atau PPOK/asma?", o: [
		["Tidak", "Simtomatik — tanpa antibiotik", "green", ["Batuk dapat berlangsung 1–3 minggu; edukasi", "Parasetamol, cukup minum, madu (anak > 1 th)", "Bronkodilator bila mengi", "Kembali bila sesak atau batuk > 3 minggu"]],
		["Ya", "Evaluasi pneumonia/eksaserbasi", "amber", ["Foto toraks bila tersedia; tatalaksana sesuai pneumonia/eksaserbasi PPOK", "Batuk > 2 minggu → periksa TB (TCM)"]],
	] },
	"tb-laten": { t: "Infeksi TB laten (TPT)", q: "TB aktif sudah disingkirkan (tanpa gejala, foto toraks normal)?", o: [
		["Ya", "Terapi pencegahan TB", "green", ["3HP: isoniazid + rifapentin 1×/minggu selama 12 minggu (≥ 2 th)", "Atau 6H: isoniazid 5 mg/kg (maks 300 mg) 6 bulan + vitamin B6", "Atau 3HR (anak): INH + rifampisin harian 3 bulan", "Pantau hepatotoksisitas & kepatuhan; kontak MDR → konsultasi"]],
		["Tidak/ragu", "Periksa TB aktif dulu", "amber", ["TCM dahak, foto toraks", "Jangan beri TPT pada TB aktif (risiko resistansi)"]],
	] },
};
