/**
 * MedPro 5.1 — Kerangka belajar per sistem organ: anamnesis terarah, pemeriksaan fisik kunci (tertaut ke materi PF),
 * penunjang dasar di FKTP, dan tanda bahaya umum. Dipakai sebagai kerangka di halaman materi penyakit dan sebagai
 * pelengkap otomatis bila suatu penyakit belum punya materi pendalaman tertulis.
 */
export interface SysFrame {
	/** Judul singkat sistem. */
	t: string;
	/** Kerangka anamnesis sistem — "Pertanyaan → arah klinis". */
	anam: string[];
	/** Pemeriksaan fisik kunci: [uraian, id materi PF]. */
	pf: [string, string][];
	/** Penunjang dasar yang umumnya tersedia di FKTP. */
	pj: string[];
	/** Tanda bahaya umum sistem ini. */
	red: string[];
}

export const SYS_FRAME: Record<string, SysFrame> = {
	saraf: {
		t: "Neurologi",
		anam: [
			"Onset: mendadak (detik–menit) atau bertahap? → mendadak mengarah vaskular (stroke, perdarahan subaraknoid), bertahap mengarah tumor/degeneratif/infeksi kronik",
			"Pola waktu: menetap, hilang-timbul, progresif? → episodik pada epilepsi, migren, TIA; progresif pada tumor & penyakit degeneratif",
			"Defisit fokal: kelemahan sesisi, wajah mencong, bicara pelo, gangguan penglihatan, kesemutan? → lesi struktural, tentukan sisi & tingkat lesi",
			"Nyeri kepala: lokasi, karakter, intensitas, gejala penyerta (mual, fotofobia, aura) & tanda bahaya (thunderclap, demam, kaku kuduk)",
			"Kejang: deskripsi dari saksi (awal fokal/umum, durasi, mata, lidah tergigit, mengompol), keadaan pascaiktal",
			"Gangguan kesadaran/kognisi: kapan mulai, fluktuatif (delirium) atau progresif (demensia)",
			"Riwayat faktor risiko: hipertensi, DM, dislipidemia, merokok, AF, trauma kepala, infeksi telinga/gigi, HIV, obat & alkohol",
			"Fungsi otonom & sfingter: retensi/inkontinensia urin-alvi (kompresi medula, cauda equina)",
		],
		pf: [["Tingkat kesadaran kualitatif & GCS", "gcs"], ["Pupil & refleks cahaya", "pupil"], ["Saraf kranial (terutama N. VII & gerak bola mata)", "n7-fasialis"], ["Motorik: kekuatan, tonus, trofi", "motorik"], ["Refleks fisiologis & patologis", "refleks-patologis"], ["Tanda rangsang meningeal", "meningeal"], ["Sensorik & koordinasi", "sensorik"]],
		pj: ["Gula darah sewaktu (wajib pada penurunan kesadaran/defisit akut)", "Darah rutin, elektrolit bila tersedia", "EKG (stroke kardioemboli, sinkop)", "Rujuk untuk CT/MRI kepala, EEG, pungsi lumbal sesuai indikasi"],
		red: ["Defisit neurologis fokal mendadak (curiga stroke — hitung waktu sejak onset)", "Nyeri kepala terberat seumur hidup/thunderclap", "Demam + kaku kuduk + penurunan kesadaran", "Kejang > 5 menit atau berulang tanpa sadar penuh (status epileptikus)", "GCS ≤ 8 atau penurunan GCS ≥ 2 poin", "Kelemahan kedua tungkai + gangguan BAK/BAB (kompresi medula)"],
	},
	psikiatri: {
		t: "Psikiatri",
		anam: [
			"Keluhan utama dari pasien (autoanamnesis) dan dari keluarga (alloanamnesis) — bandingkan keduanya",
			"Onset & pencetus: stresor psikososial, zat, penyakit fisik, pascapersalinan",
			"Gejala inti mood: sedih/hilang minat (depresi) ≥ 2 minggu atau euforia/iritabel + kurang tidur tanpa lelah (mania)",
			"Gejala psikotik: halusinasi (terutama auditorik), waham, bicara kacau, perilaku aneh",
			"Kecemasan: khawatir berlebihan, serangan panik, fobia, obsesi-kompulsi, kilas balik trauma",
			"Risiko: ide/rencana/percobaan bunuh diri, ide menyakiti orang lain, kemampuan merawat diri",
			"Penggunaan zat: alkohol, sabu, ganja, obat penenang — jumlah, terakhir pakai, gejala putus zat",
			"Fungsi: pekerjaan/sekolah, relasi, tidur, nafsu makan; riwayat gangguan jiwa & pengobatan sebelumnya; riwayat keluarga",
		],
		pf: [["Wawancara psikiatri terstruktur", "wawancara-psikiatri"], ["Status mental: penampilan, kesadaran, orientasi, persepsi", "status-mental-a"], ["Status mental: mood-afek, proses & isi pikir, tilikan", "status-mental-b"], ["Keadaan umum & tanda vital (singkirkan penyebab organik)", "ku-kesadaran"]],
		pj: ["Gula darah, tanda vital, saturasi (singkirkan penyebab organik)", "Skrining zat bila tersedia", "Instrumen skrining: PHQ-9, GAD-7, SRQ-20", "Rujuk untuk pemeriksaan tiroid, CT kepala bila ada tanda organik"],
		red: ["Ide/rencana bunuh diri, terutama dengan akses sarana", "Gaduh gelisah dengan risiko kekerasan", "Kebingungan akut/penurunan kesadaran (delirium — cari penyebab organik)", "Tidak makan-minum (katatonia, depresi berat)", "Demam + rigiditas + kesadaran berubah pada pengguna antipsikotik (sindrom neuroleptik maligna)"],
	},
	indra: {
		t: "Mata & THT",
		anam: [
			"Mata: penurunan visus (mendadak/bertahap), mata merah, nyeri, silau, kotoran mata, riwayat trauma atau benda asing",
			"Mata: satu atau kedua mata? halo di sekitar lampu, mual-muntah (glaukoma akut), floaters/kilatan cahaya (ablasio retina)",
			"Telinga: nyeri, keluar cairan (warna, bau, lama), pendengaran turun, tinitus, vertigo, riwayat ISPA, berenang, mengorek telinga",
			"Hidung: hidung tersumbat (satu/dua sisi), ingus (bening/purulen/darah), bersin pagi, gangguan penciuman, mimisan",
			"Tenggorok: nyeri menelan, suara serak (lama > 3 minggu?), sulit menelan, sesak/ngorok, benjolan leher",
			"Faktor pencetus & alergi: debu, tungau, bulu hewan; paparan bising; obat ototoksik",
			"Riwayat penyakit sistemik: DM & hipertensi (retinopati), penggunaan steroid lama (katarak, glaukoma)",
		],
		pf: [["Tajam penglihatan (visus)", "visus"], ["Segmen anterior mata (kornea, BMD, lensa)", "segmen-anterior"], ["Adneksa & konjungtiva", "adneksa-mata"], ["Otoskopi & membran timpani", "otoskopi"], ["Tes garpu tala (Rinne, Weber, Schwabach)", "garpu-tala"], ["Rinoskopi anterior & sinus", "hidung"], ["Orofaring & tonsil", "orofaring"]],
		pj: ["Visus dengan Snellen/pinhole", "Tes fluoresein (defek epitel kornea)", "Tonometri Schiøtz bila curiga glaukoma", "Rujuk untuk audiometri, nasoendoskopi, slit lamp, funduskopi midriatik"],
		red: ["Penurunan visus mendadak", "Mata merah + nyeri hebat + visus turun + pupil mid-dilatasi (glaukoma akut)", "Trauma tembus/kimia pada mata (bilas segera ≥ 15–30 menit)", "Stridor, drooling, trismus, posisi tripod (sumbatan jalan napas atas)", "Otore dengan nyeri retroaurikular, demam, atau defisit saraf (komplikasi OMSK)", "Epistaksis yang tidak berhenti dengan penekanan 10–15 menit"],
	},
	respirasi: {
		t: "Respirasi",
		anam: [
			"Batuk: sejak kapan (akut < 3 minggu, subakut 3–8 minggu, kronik > 8 minggu), berdahak/kering, warna dahak, darah (hemoptisis)",
			"Sesak: onset, pencetus (aktivitas, malam hari, alergen, dingin), mengi, ortopnea/PND (pikirkan jantung)",
			"Demam, keringat malam, penurunan berat badan → TB, keganasan",
			"Nyeri dada pleuritik (makin nyeri saat menarik napas) → pleuritis, pneumonia, pneumotoraks, emboli paru",
			"Kontak TB serumah, riwayat OAT sebelumnya, HIV, DM",
			"Merokok (indeks Brinkman), paparan biomassa/debu kerja, riwayat atopi & asma keluarga",
			"Anak: imunisasi, riwayat tersedak (benda asing), napas cepat & tarikan dinding dada",
		],
		pf: [["Penilaian distres napas & laju napas", "distres-napas"], ["Inspeksi toraks", "inspeksi-toraks"], ["Palpasi: trakea, ekspansi, fremitus", "palpasi-toraks"], ["Perkusi toraks", "perkusi-toraks"], ["Auskultasi paru", "auskultasi-paru"], ["Saturasi oksigen", "oksimetri"]],
		pj: ["Saturasi oksigen (oksimetri)", "Arus puncak ekspirasi (APE)", "TCM/BTA sputum pada batuk ≥ 2 minggu", "Darah rutin; foto toraks bila tersedia/rujuk"],
		red: ["SpO₂ < 92–94% atau sianosis", "Laju napas > 30×/menit (dewasa), tarikan dinding dada dalam (anak)", "Bicara terputus-putus, silent chest, gelisah/kesadaran turun", "Hemoptisis masif (> 100–600 mL/24 jam)", "Deviasi trakea + hipotensi (tension pneumothorax)", "Stridor saat istirahat"],
	},
	kardio: {
		t: "Kardiovaskular",
		anam: [
			"Nyeri dada: lokasi, karakter (tertekan/berat vs tajam), penjalaran ke lengan/rahang, durasi, pencetus aktivitas, hilang dengan istirahat/nitrat",
			"Sesak saat aktivitas (kelas NYHA), ortopnea, paroxysmal nocturnal dyspnea, bengkak tungkai, BB naik cepat",
			"Berdebar: mulai/berhenti mendadak, teratur atau tidak, disertai pusing/pingsan",
			"Sinkop: saat aktivitas (stenosis aorta, aritmia), didahului gejala prodromal (vasovagal), posisi berdiri (ortostatik)",
			"Klaudikasio (nyeri betis saat berjalan, hilang istirahat) → penyakit arteri perifer",
			"Faktor risiko: hipertensi, DM, dislipidemia, merokok, obesitas, riwayat keluarga PJK dini, CKD",
			"Riwayat demam rematik/nyeri sendi berpindah saat anak, penggunaan obat (NSAID, steroid, kontrasepsi)",
		],
		pf: [["Tekanan darah (kedua lengan pada kunjungan pertama)", "tekanan-darah"], ["Nadi & tanda vital", "tanda-vital"], ["Tekanan vena jugularis", "jvp"], ["Inspeksi & palpasi prekordium", "prekordium"], ["Auskultasi jantung", "auskultasi-jantung"], ["Edema & arteri perifer", "edema"]],
		pj: ["EKG 12 sadapan (wajib pada nyeri dada — dalam 10 menit)", "Gula darah, profil lipid, kreatinin, urinalisis (proteinuria)", "Troponin rapid bila tersedia", "Rujuk untuk ekokardiografi, foto toraks, uji latih"],
		red: ["Nyeri dada tipikal > 20 menit, keringat dingin (SKA — EKG segera)", "Sesak berat + ronki basah + SpO₂ turun (edema paru akut)", "TD ≥ 180/120 dengan kerusakan organ target (emergensi hipertensi)", "Sinkop saat aktivitas atau dengan nyeri dada/berdebar", "Nadi < 40 atau > 150×/menit dengan tanda syok", "Nyeri dada robek menjalar ke punggung + beda TD antarlengan (diseksi aorta)"],
	},
	gi: {
		t: "Gastrointestinal & hepatobilier",
		anam: [
			"Nyeri perut: lokasi (kuadran), onset, karakter (kolik vs menetap), penjalaran, faktor yang memperberat/meringankan, hubungan dengan makan",
			"Mual-muntah: isi muntahan (makanan, empedu, darah/kopi), frekuensi, kemampuan minum",
			"Pola BAB: diare (frekuensi, konsistensi, darah/lendir, durasi), konstipasi, perubahan pola BAB pada usia > 50 tahun",
			"Perdarahan saluran cerna: hematemesis, melena (BAB hitam lengket), hematokezia",
			"Ikterus, urin seperti teh, feses dempul, gatal → hepatoseluler vs kolestasis",
			"Disfagia, cepat kenyang, BB turun, anemia → tanda alarm keganasan",
			"Riwayat obat (NSAID, jamu, OAT, parasetamol dosis tinggi), alkohol, makanan/minuman tidak higienis, transfusi/penasun (hepatitis)",
		],
		pf: [["Inspeksi & auskultasi abdomen", "inspeksi-auskultasi-abdomen"], ["Palpasi abdomen (nyeri tekan, defans, organomegali)", "palpasi-abdomen"], ["Perkusi abdomen", "perkusi-abdomen"], ["Tanda peritoneal & apendisitis", "apendisitis-sign"], ["Asites (shifting dullness)", "asites"], ["Status dehidrasi", "dehidrasi"], ["Colok dubur", "colok-dubur"]],
		pj: ["Darah rutin (Hb, leukosit, trombosit)", "Feses rutin (leukosit, eritrosit, telur cacing, amuba)", "Tes fungsi hati (SGOT/SGPT, bilirubin) bila tersedia", "HBsAg/anti-HCV rapid; Widal/tubex sesuai indikasi; rujuk untuk USG"],
		red: ["Perut papan/defans muskular & nyeri lepas (peritonitis)", "Hematemesis/melena dengan tanda syok", "Dehidrasi berat, tidak bisa minum, letargi", "Muntah proyektil/fekal + distensi + tidak flatus (obstruksi)", "Ikterus + demam + nyeri kanan atas (kolangitis) atau penurunan kesadaran (ensefalopati)", "Tanda alarm dispepsia: usia > 55 tahun gejala baru, BB turun, disfagia, anemia, massa"],
	},
	ginjal: {
		t: "Ginjal & saluran kemih",
		anam: [
			"Gejala berkemih: nyeri/panas saat BAK, sering, anyang-anyangan, urgensi, nokturia, pancaran lemah, menetes",
			"Warna & volume urin: merah (hematuria — awal/akhir/total), keruh, berbusa, urin sedikit (oliguria)",
			"Nyeri pinggang: kolik menjalar ke lipat paha (batu) vs nyeri tumpul menetap + demam (pielonefritis)",
			"Demam, menggigil, mual-muntah → infeksi saluran kemih atas",
			"Bengkak kelopak mata pagi hari, edema tungkai, TD tinggi → glomerulonefritis/sindrom nefrotik",
			"Riwayat infeksi kulit/tenggorok 1–3 minggu sebelumnya (GNAPS), DM, hipertensi, obat nefrotoksik, minum air kurang",
			"Pria: gejala prostat (LUTS), keluar duh tubuh uretra; perilaku seksual berisiko",
		],
		pf: [["Tekanan darah & status cairan", "tekanan-darah"], ["Nyeri ketok CVA, perkusi kandung kemih", "ginjal-kk"], ["Palpasi abdomen bimanual (ginjal)", "palpasi-abdomen"], ["Edema", "edema"], ["Genitalia eksterna pria", "genital-pria"], ["Colok dubur (prostat)", "colok-dubur"]],
		pj: ["Urinalisis/dipstik (leukosit esterase, nitrit, darah, protein)", "Sedimen urin (silinder leukosit/eritrosit)", "Kreatinin & ureum bila tersedia, hitung eGFR", "Rujuk untuk kultur urin, USG ginjal, BNO-IVP"],
		red: ["Anuria/oliguria berat atau retensi urin akut", "Demam tinggi + menggigil + hipotensi (urosepsis)", "Hematuria makroskopis tanpa nyeri pada usia > 40 tahun (curiga keganasan)", "Hiperkalemia/sesak + edema berat (gangguan ginjal berat)", "Nyeri skrotum akut mendadak pada remaja (torsio testis — < 6 jam)", "Kolik dengan demam atau ginjal tunggal"],
	},
	reproduksi: {
		t: "Reproduksi, obstetri & ginekologi",
		anam: [
			"HPHT & siklus haid (teratur, lama, banyaknya) → tentukan kemungkinan hamil pada setiap perempuan usia reproduksi",
			"Riwayat obstetri: G-P-A, cara persalinan, komplikasi kehamilan sebelumnya, kontrasepsi",
			"Perdarahan per vaginam: jumlah (ganti pembalut/jam), bekuan/jaringan, nyeri, hubungan dengan kehamilan/senggama",
			"Nyeri perut bawah/panggul: onset, siklik atau tidak, disertai demam, nyeri goyang serviks",
			"Duh tubuh: warna, bau, gatal, jumlah; keluhan pasangan; perilaku seksual berisiko",
			"Kehamilan: gerak janin, kontraksi, keluar air ketuban, nyeri kepala/pandangan kabur/nyeri ulu hati (preeklamsia)",
			"Payudara: benjolan, nyeri, puting tertarik/keluar cairan, menyusui",
		],
		pf: [["Abdomen ibu hamil: TFU, Leopold, DJJ", "leopold-djj"], ["Inspekulo & genitalia eksterna", "genital-wanita-spekulum"], ["Pemeriksaan bimanual", "bimanual"], ["Payudara", "payudara"], ["Pemeriksaan postpartum", "postpartum"], ["Tekanan darah (preeklamsia)", "tekanan-darah"]],
		pj: ["Tes kehamilan urin (β-hCG)", "Hb, golongan darah, protein urin (dipstik) pada kehamilan", "Sediaan basah duh tubuh (KOH, salin), pH vagina, uji amin (whiff)", "Rujuk untuk USG obstetri/transvaginal, kultur"],
		red: ["Perdarahan kehamilan banyak atau dengan syok", "TD ≥ 160/110, kejang, nyeri kepala hebat, gangguan visus pada hamil (preeklamsia berat/eklamsia)", "Nyeri perut hebat + amenore + tanda syok (kehamilan ektopik terganggu)", "Ketuban pecah dengan demam atau tali pusat menumbung", "Perdarahan pascapersalinan > 500 mL atau uterus lembek", "Gerak janin berkurang/tidak ada"],
	},
	endokrin: {
		t: "Endokrin, metabolik & nutrisi",
		anam: [
			"Gejala klasik hiperglikemia: poliuria, polidipsia, polifagia, BB turun tanpa sebab",
			"Gejala hipoglikemia: gemetar, berkeringat, berdebar, lapar, bingung — hubungan dengan obat/insulin & makan",
			"Gejala tiroid: berdebar, tremor, tidak tahan panas, BB turun (hiper) vs lemas, tidak tahan dingin, konstipasi, BB naik (hipo); benjolan leher",
			"Perubahan berat badan, nafsu makan, pola makan & aktivitas fisik",
			"Komplikasi kronik DM: kesemutan kaki, luka sulit sembuh, penglihatan kabur, disfungsi ereksi",
			"Riwayat keluarga DM/penyakit tiroid, riwayat DM gestasional/bayi besar, obat (steroid, antipsikotik)",
			"Anak: kurva pertumbuhan, asupan, riwayat ASI-MPASI, penyakit infeksi berulang",
		],
		pf: [["Antropometri dewasa & status gizi (IMT, lingkar pinggang)", "antropometri-gizi"], ["Antropometri anak & kurva WHO", "antropometri-anak"], ["Leher & kelenjar tiroid", "leher-tiroid"], ["Kulit & kuku ekstremitas (kaki diabetik)", "kuku-kulit-ekstremitas"], ["Tanda vital & status hidrasi", "dehidrasi"]],
		pj: ["Gula darah sewaktu/puasa/2 jam PP; HbA1c bila tersedia", "Profil lipid, asam urat, kreatinin", "Urinalisis (glukosuria, ketonuria, albuminuria)", "Rujuk untuk TSH/FT4, kortisol, elektrolit lengkap"],
		red: ["Gula darah < 70 mg/dL dengan penurunan kesadaran", "Gula darah sangat tinggi + napas Kussmaul/bau keton + dehidrasi (KAD) atau osmolaritas tinggi (SHH)", "Demam tinggi + takikardia hebat + gelisah pada hipertiroid (krisis tiroid)", "Gizi buruk dengan komplikasi (tidak mau makan, hipotermia, dehidrasi, infeksi)"],
	},
	hemato: {
		t: "Hematologi, imunologi & infeksi sistemik",
		anam: [
			"Demam: hari ke berapa, pola (kontinu, intermiten, remiten, bifasik), menggigil, keringat",
			"Riwayat bepergian/tinggal di daerah endemis (malaria, dengue, leptospirosis), banjir, paparan tikus/hewan",
			"Tanda perdarahan: mimisan, gusi berdarah, ptekie/memar, menstruasi berlebihan, BAB hitam",
			"Gejala anemia: lemas, pusing, berdebar, sesak saat aktivitas; pica; menstruasi banyak; cacingan",
			"Benjolan (KGB) & BB turun, keringat malam → TB, limfoma, HIV",
			"Riwayat transfusi, penasun, perilaku seksual berisiko, status HIV",
			"Reaksi alergi: pajanan (obat, makanan, sengatan), onset menit, gejala kulit-napas-sirkulasi",
		],
		pf: [["Tanda vital & keadaan umum", "tanda-vital"], ["Uji tourniquet (Rumple-Leede)", "rumple-leede"], ["Kelenjar getah bening", "kgb"], ["Palpasi hepar & lien", "palpasi-abdomen"], ["Kulit: ptekie, pucat, ikterus", "efloresensi"]],
		pj: ["Darah rutin + hitung jenis + hematokrit (serial pada dengue)", "Apusan darah tepi/RDT malaria", "NS1/IgM-IgG dengue sesuai hari demam", "Rapid HIV (dengan konseling), indeks eritrosit (MCV, MCH)"],
		red: ["Tanda syok: akral dingin, nadi lemah, CRT > 2 detik, tekanan nadi ≤ 20 mmHg", "Perdarahan spontan masif", "Penurunan kesadaran/kejang pada demam (malaria berat, meningitis)", "Hb < 7 g/dL dengan gagal jantung atau perdarahan aktif", "Anafilaksis: stridor, mengi, hipotensi setelah pajanan alergen"],
	},
	muskulo: {
		t: "Muskuloskeletal",
		anam: [
			"Nyeri: lokasi tepat, satu sendi atau banyak (mono/oligo/poliartikular), simetris atau tidak",
			"Pola: inflamasi (kaku pagi > 30–60 menit, membaik dengan gerak) vs mekanik (memberat dengan aktivitas, membaik dengan istirahat)",
			"Onset & mekanisme trauma: arah gaya, posisi saat jatuh, bunyi 'krek', langsung tidak bisa menumpu",
			"Bengkak, merah, panas sendi + demam → artritis septik (kegawatan)",
			"Gejala neurologis: kesemutan, kelemahan, nyeri menjalar sesuai dermatom; gangguan BAK/BAB",
			"Gejala sistemik: demam, BB turun, nyeri malam hari (infeksi, keganasan), ruam, mata merah, diare/uretritis sebelumnya",
			"Riwayat: asam urat, makanan/alkohol, obat (diuretik), aktivitas kerja/olahraga berulang",
		],
		pf: [["Sendi ekstremitas: look-feel-move", "sendi-umum"], ["Tulang belakang", "tulang-belakang"], ["Lasègue & Patrick", "lasegue-patrick"], ["Lutut (ligamen & meniskus)", "lutut"], ["Bahu", "bahu"], ["Tangan & pergelangan (Phalen, Tinel, Finkelstein)", "tangan-pergelangan"]],
		pj: ["Asam urat, darah rutin, LED/CRP bila tersedia", "Foto rontgen 2 posisi (AP & lateral) bila curiga fraktur — rujuk", "Analisis cairan sendi di RS bila curiga artritis septik/kristal"],
		red: ["Sendi panas-bengkak-nyeri + demam (artritis septik)", "Fraktur terbuka, deformitas berat, atau gangguan neurovaskular distal (5P)", "Nyeri hebat tidak sesuai cedera + nyeri saat regang pasif (sindrom kompartemen)", "Nyeri punggung + saddle anesthesia + retensi urin (sindrom cauda equina)", "Nyeri punggung dengan demam, riwayat kanker, BB turun, atau usia > 50 tahun gejala baru"],
	},
	kulit: {
		t: "Kulit & kelamin",
		anam: [
			"Lesi: kapan muncul, lokasi awal & penyebaran, berubah bentuk (makula → vesikel → krusta), simetris atau tidak",
			"Gatal (terutama malam hari → skabies), nyeri/panas (zoster, selulitis), mati rasa (kusta)",
			"Pencetus: obat baru (1–3 minggu terakhir), makanan, kosmetik/bahan kontak, sinar matahari, gigitan serangga",
			"Kontak dengan orang serumah yang punya keluhan serupa (skabies, tinea, varisela, impetigo)",
			"Riwayat atopi (asma, rinitis, eksim), DM, imunosupresi, HIV",
			"Lesi genital: ulkus (nyeri/tidak), duh tubuh, riwayat seksual & pasangan",
			"Gejala sistemik: demam, nyeri sendi, lesi mukosa (mata, mulut, genital) — waspada SJS/TEN",
		],
		pf: [["Deskripsi efloresensi", "efloresensi"], ["Tanda khusus (Köbner, Auspitz, Nikolsky)", "tanda-khusus-kulit"], ["Mukosa & perianal", "mukosa-perianal"], ["Lampu Wood", "wood-lamp"], ["Pemeriksaan saraf tepi kusta", "kusta-saraf"], ["Rambut & kulit kepala", "rambut-skalp"]],
		pj: ["Kerokan kulit KOH 10–20% (jamur)", "Pewarnaan Gram (impetigo, uretritis)", "Uji Tzanck bila tersedia (infeksi herpes)", "Kerokan kulit/kuas mencari tungau (skabies); BTA kerokan jaringan kulit (kusta)"],
		red: ["Lepuh luas + erosi mukosa ≥ 2 lokasi + demam (SJS/TEN) — hentikan obat tersangka", "Eritroderma (> 90% permukaan tubuh merah)", "Selulitis cepat meluas, nyeri hebat tidak sebanding, krepitasi (fasiitis nekrotikans)", "Urtikaria + angioedema + sesak/hipotensi (anafilaksis)", "Herpes zoster oftalmikus (lesi di ujung hidung — tanda Hutchinson)"],
	},
	forensik: {
		t: "Forensik & medikolegal",
		anam: [
			"Kronologi kejadian dari korban/pengantar: waktu, tempat, benda/cara kekerasan (dicatat apa adanya)",
			"Pastikan ada Surat Permintaan Visum (SPV) dari penyidik untuk VeR",
			"Riwayat penyakit sebelumnya, obat, dan kondisi sebelum kejadian",
			"Pada dugaan kekerasan seksual: waktu kejadian, sudah mandi/berganti pakaian, kemungkinan hamil, kebutuhan kontrasepsi darurat & profilaksis",
			"Pada kematian: waktu terakhir terlihat hidup, posisi saat ditemukan, riwayat penyakit, obat & racun di sekitar",
		],
		pf: [["Deskripsi luka & kualifikasi luka", "deskripsi-luka"], ["Pemeriksaan luar jenazah", "luar-jenazah"], ["Lebam & kaku mayat", "lebam-kaku"], ["Tanda asfiksia & tenggelam", "asfiksia-tenggelam"], ["Anogenital korban kekerasan seksual", "anogenital"], ["Pembuatan Visum et Repertum", "visum"]],
		pj: ["Dokumentasi foto dengan skala (izin korban)", "Swab/sampel bukti dengan rantai bukti (chain of custody)", "Tes kehamilan & skrining IMS pada kekerasan seksual", "Toksikologi di laboratorium forensik bila diperlukan"],
		red: ["Korban dengan luka yang mengancam nyawa — stabilkan dahulu, VeR kemudian", "Risiko keselamatan korban (KDRT/anak) — libatkan unit perlindungan", "Kematian tidak wajar — jangan terbitkan surat kematian biasa, laporkan ke penyidik"],
	},
};

/** Nama tampilan pendek kategori soal & bab. */
export const SYS_NAME = (id: string) => SYS_FRAME[id]?.t ?? id;
