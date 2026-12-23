/**
 * MedPro 9.1 — Melengkapi 10 penyakit yang belum punya lapisan pendalaman, dan bagian kosong pada 8 penyakit lain.
 * Sumber yang dibaca langsung 23 Desember 2026 tercatat di SUMBER_91 dan ikut tampil di daftar rujukan penyakitnya.
 * Angka prognosis, waktu, dan batas injeksi hanya ditulis bila ada di sumber itu. Tanda bahaya dan pemeriksaan awal disusun
 * dari materi MedPro dan pengetahuan klinis umum. Seluruhnya belum ditelaah klinisi.
 */
import type { DzPlus } from "./dz-plus";

export const PLUS_R: Record<string, DzPlus> = {
	"stenosis-lumbal": {
		lab: [["Diagnosis klinis; raba nadi kaki untuk membedakan klaudikasio vaskular"], ["Rontgen lumbal, termasuk fleksi-ekstensi bila curiga tidak stabil", "MRI lumbal bila direncanakan tindakan; CT atau CT-mielografi bila MRI tidak bisa"]],
		rf: ["Baal di daerah sadel, gangguan BAK atau BAB (kauda ekuina, darurat bedah)", "Kelemahan tungkai yang memberat, kaki jatuh (foot drop)", "Tidak mampu berjalan"],
		pre: ["Analgesik jangka pendek dan latihan fleksi lumbal", "Jelaskan tanda kauda ekuina dan minta segera ke IGD bila muncul"], ke: "Ortopedi atau bedah saraf",
		ktrl: ["Nilai jarak berjalan, nyeri tungkai, dan kekuatan otot tiap kunjungan", "Rujuk bila tetap mengganggu setelah 3 bulan terapi konservatif"],
		prog: "Terapi tanpa operasi tidak melebarkan kanal, tetapi banyak pasien merasa lebih ringan. Setelah operasi hasilnya baik pada sebagian besar pasien, dan nyeri tungkai lebih membaik daripada nyeri punggung.",
		hy: ["Membaik saat membungkuk atau mendorong troli, memberat saat berdiri tegak", "Injeksi epidural mengurangi nyeri dan baal, bukan kelemahan; paling banyak 3 kali setahun"],
	},
	piriformis: {
		lab: [["Diagnosis klinis: nyeri tekan tengah bokong, tes FAIR"], ["Pencitraan lumbal bila ada tanda radikulopati"]],
		rf: ["Defisit neurologis tungkai", "Gangguan BAK atau BAB, baal sadel (pikirkan kauda ekuina)"],
		ktrl: ["Nilai ulang nyeri dan fungsi setelah peregangan rutin", "Tidak membaik dalam 6–8 minggu: rujuk rehabilitasi medik"],
		cegah: ["Hindari duduk lama dan dompet di saku belakang", "Peregangan bokong sebelum dan sesudah berlari"],
		prog: "Umumnya ditangani tanpa operasi dengan peregangan dan mengurangi pencetus. Angka kesembuhan yang pasti tidak tersedia di sumber MedPro.",
		hy: ["Pemeriksaan neurologis biasanya normal; bila abnormal, cari radikulopati lumbal"],
	},
	"rotator-cuff": {
		lab: [["Diagnosis klinis: painful arc, Neer, Hawkins-Kennedy, empty can, drop arm"], ["Rontgen bahu biasanya normal atau menunjukkan taji tulang kecil", "USG atau MRI bila curiga robekan"]],
		rf: ["Drop arm atau kelemahan nyata sesudah trauma (robekan)", "Demam atau sendi bahu merah dan panas (artritis septik)", "Nyeri dada atau sesak yang menjalar ke bahu"],
		pre: ["Kurangi gerakan di atas kepala, OAINS jangka pendek", "Mulai peregangan, lalu penguatan setelah nyeri berkurang"], ke: "Ortopedi atau rehabilitasi medik",
		ktrl: ["Nilai rentang gerak dan kekuatan tiap kunjungan", "Belum membaik setelah 3–6 bulan: rujuk"],
		cegah: ["Latihan rotator cuff dan stabilisator skapula secara rutin", "Atur pekerjaan agar lengan tidak lama di atas kepala"],
		prog: "Banyak pasien membaik bertahap; pemulihan penuh dapat memerlukan beberapa minggu sampai beberapa bulan. Setelah operasi, nyeri biasanya hilang dalam 2–4 bulan, kadang sampai 1 tahun.",
		hy: ["Gerak pasif relatif normal; bila pasif juga terbatas, pikirkan bahu beku"],
	},
	epikondilitis: {
		lab: [["Diagnosis klinis; pencitraan tidak rutin"], ["Rontgen bila curiga artritis siku", "EMG bila curiga jepitan saraf; MRI bila diagnosis meragukan"]],
		rf: ["Bengkak, merah, panas, atau demam (infeksi sendi)", "Kelemahan atau baal menetap (jepitan saraf, radikulopati servikal)", "Trauma dengan deformitas"],
		ktrl: ["Nilai nyeri saat menggenggam dan kepatuhan latihan", "Belum membaik setelah 6–12 bulan terapi konservatif: rujuk"],
		cegah: ["Jeda dan variasi gerakan pada pekerjaan yang menggenggam berulang", "Teknik dan ukuran raket yang sesuai"],
		prog: "Terapi tanpa operasi berhasil pada sekitar 80–95% pasien. Operasi berhasil pada sekitar 80–90%, dan sebagian kehilangan sedikit kekuatan.",
		hy: ["Injeksi steroid dipakai hemat karena pemakaian berlebihan melemahkan tendon"],
	},
	"trigger-finger": {
		lab: [["Diagnosis klinis; rontgen umumnya tidak diperlukan", "Gula darah bila banyak jari terkena"], []],
		rf: ["Jari terkunci dan tidak bisa diluruskan", "Bengkak seluruh jari, sangat nyeri saat diluruskan pasif, demam (tenosinovitis infeksi)"],
		pre: ["Kurangi menggenggam kuat, bidai jari pada malam hari", "OAINS bila tidak ada kontraindikasi"], ke: "Ortopedi atau bedah tangan",
		ktrl: ["Setelah injeksi pada pengguna insulin, pantau gula darah karena dapat naik selama 10–14 hari", "Injeksi dapat diulang sampai tiga kali; bila gagal, rujuk untuk pembebasan katrol"],
		cegah: ["Kendalikan diabetes", "Kurangi gerakan mencubit dan menggenggam berulang"],
		prog: "Sebagian besar membaik dengan terapi yang tepat. Injeksi lebih sering gagal pada diabetes, keluhan lama, dan ibu jari. Setelah operasi, kaku dan bengkak dapat bertahan 4–6 bulan.",
		hy: ["Terkunci paling berat saat bangun tidur dan melonggar setelah dipakai"],
	},
	"nyeri-miofasial": {
		lab: [["Diagnosis klinis: pita tegang, titik nyeri, nyeri alih"], ["Pemeriksaan lain hanya untuk menyingkirkan penyebab lain"]],
		rf: ["Defisit neurologis", "Demam, berat badan turun, nyeri malam", "Nyeri dada kiri atau rahang yang menyerupai angina"],
		ktrl: ["Nilai ulang titik nyeri, tidur, dan postur kerja", "Nyeri menetap walau sudah diterapi: rujuk rehabilitasi medik atau klinik nyeri"],
		cegah: ["Ganti posisi berkala saat bekerja", "Olahraga aerobik teratur dan tidur cukup"],
		prog: "Dipengaruhi oleh terkendalinya pencetus seperti postur, stres, dan kurang tidur. Angka kesembuhan yang pasti tidak tersedia di sumber MedPro.",
		hy: ["Berbeda dari fibromialgia: nyerinya setempat dengan titik picu dan nyeri alih"],
	},
	fibromialgia: {
		lab: [["Darah lengkap, LED atau CRP, dan TSH untuk menyingkirkan penyakit lain"], ["Pemeriksaan autoimun hanya bila ada tanda klinis penyakit reumatik"]],
		rf: ["Sendi bengkak, kaku pagi lama, atau LED tinggi (artritis inflamasi)", "Kelemahan otot nyata (miopati)", "Pikiran bunuh diri"],
		pre: ["Jelaskan bahwa nyerinya nyata dan tidak merusak sendi", "Mulai aktivitas aerobik ringan dan naikkan pelan"], ke: "Penyakit dalam atau reumatologi; psikiatri bila gangguan jiwa berat",
		ktrl: ["Nilai nyeri, tidur, aktivitas, dan suasana hati tiap kunjungan", "Tinjau manfaat obat dan hentikan yang tidak menolong"],
		prog: "Belum ada obat yang menyembuhkan. Gabungan olahraga, terapi psikologis, dan obat dapat mengurangi gejala.",
		hy: ["Sering bersama depresi, cemas, nyeri punggung kronik, dan IBS; dapat menyertai artritis reumatoid atau lupus"],
	},
	"kram-otot": {
		lab: [["Tidak rutin. Bila sering atau berat: kreatinin, kalium, kalsium, gula darah"], ["Magnesium, TSH", "Elektromiografi bila ada kelemahan"]],
		rf: ["Kelemahan, otot mengecil, atau fasikulasi (penyakit saraf motorik)", "Tungkai bengkak sebelah dan nyeri (trombosis vena dalam)", "Nyeri tungkai saat berjalan yang hilang saat istirahat (penyakit arteri perifer)"],
		ktrl: ["Tinjau obat yang dapat memicu: diuretik, statin, beta-agonis", "Nilai ulang bila kram bertambah sering atau muncul kelemahan"],
		cegah: ["Peregangan betis sebelum tidur", "Cukup minum dan pemanasan sebelum aktivitas berat"],
		prog: "Kram idiopatik tidak berbahaya tetapi dapat berulang dan mengganggu tidur. Kram sekunder mengikuti penyebabnya.",
		hy: ["Kina tidak dianjurkan karena efek samping berat", "Restless legs: ingin menggerakkan kaki, tanpa otot mengeras"],
	},
	"cedera-acl": {
		lab: [["Rontgen lutut untuk melihat fraktur avulsi; ligamen tidak tampak"], ["MRI menilai ligamen, meniskus, dan tulang rawan; tidak wajib untuk diagnosis"]],
		rf: ["Lutut terkunci (robekan meniskus)", "Tidak bisa menumpu, curiga fraktur", "Nadi kaki lemah atau baal (dislokasi lutut, cedera arteri poplitea)"],
		pre: ["Istirahat, es, kompresi, elevasi; kruk bila nyeri", "Periksa nadi dan sensasi kaki sebelum merujuk"], ke: "Ortopedi atau kedokteran olahraga",
		ktrl: ["Nilai bengkak, rentang gerak, kekuatan kuadriseps, dan rasa goyah", "Jangan kembali berolahraga sebelum dinyatakan siap"],
		cegah: ["Program latihan neuromuskular: teknik mendarat, keseimbangan, dan kekuatan", "Jaga kekuatan kuadriseps dan otot tungkai"],
		prog: "Bengkak dan nyeri dapat reda sendiri, tetapi kembali beraktivitas berat dengan lutut goyah dapat menambah kerusakan meniskus dan tulang rawan. Keputusan operasi bergantung pada usia, aktivitas, dan rasa tidak stabil.",
		hy: ["Bengkak dalam 24 jam setelah lutut terpuntir: pikirkan robekan ACL", "Atlet perempuan 2–8 kali lebih sering terkena"],
	},
	pms: {
		lab: [["Catatan gejala harian, tidak ada pemeriksaan tunggal", "Tes kehamilan bila haid terlambat"], ["TSH atau Hb bila ada gejala hipotiroid atau anemia"]],
		rf: ["Pikiran bunuh diri atau menyakiti diri", "Gejala menetap setelah haid selesai (pikirkan depresi atau gangguan cemas)"],
		ktrl: ["Tinjau catatan gejala setelah 2–3 siklus", "Bila memakai SSRI, nilai manfaat dan efek samping tiap kunjungan"],
		cegah: ["Aktivitas aerobik teratur dan tidur sekitar 8 jam", "Kurangi garam, kafein, dan gula pada dua minggu sebelum haid", "Tidak merokok"],
		prog: "Gejala mereda dalam beberapa hari setelah haid mulai dan berhenti setelah menopause. Dapat memberat menjelang menopause dan dapat muncul lagi setelah kehamilan.",
		hy: ["Gejala muncul dalam 5 hari sebelum haid dan hilang dalam 4 hari setelah haid mulai, pada minimal 3 siklus berturut-turut", "PMDD adalah bentuk berat dan mengenai kurang dari 5% perempuan usia subur"],
	},
};
/** Bagian yang kosong pada entri lama. Hanya mengisi yang belum ada. */
export const ISI_R: Record<string, DzPlus> = {
	lbp: { lab: [["Tidak rutin tanpa tanda bahaya", "Darah lengkap dan LED bila curiga infeksi atau keganasan"], ["Rontgen bila curiga fraktur; MRI bila defisit neurologis atau curiga infeksi"]] },
	"nyeri-leher": { lab: [["Tidak rutin tanpa tanda bahaya"], ["Rontgen servikal setelah trauma sesuai Canadian C-spine rule", "MRI bila curiga mielopati atau radikulopati berat"]], ktrl: ["Nilai ulang nyeri, gerak leher, dan kekuatan lengan", "Tanda mielopati muncul: rujuk segera"], prog: "Tergantung penyebab. Tanpa tanda bahaya, tata laksana dimulai dengan tetap aktif, peregangan, dan perbaikan postur. Angka kesembuhan yang pasti tidak tersedia di sumber MedPro." },
	cts: { lab: [["Diagnosis klinis: Phalen, Tinel", "Gula darah; TSH bila ada gejala"], ["Elektromiografi dan hantaran saraf bila meragukan atau sebelum operasi"]], prog: "Ringan sampai sedang dapat dicoba dengan bidai dan mengurangi pencetus. Atrofi tenar atau kelemahan menandakan kerusakan saraf yang lebih lanjut, jadi jangan menunda rujukan." },
	"frozen-shoulder": { lab: [["Diagnosis klinis: gerak aktif dan pasif terbatas", "Gula darah"], ["Rontgen bahu untuk menyingkirkan artritis atau dislokasi"]], rf: ["Trauma dengan deformitas", "Demam atau sendi merah dan panas", "Riwayat kanker dengan nyeri malam"] },
	"fasiitis-plantaris": { lab: [["Diagnosis klinis"], ["Rontgen untuk menyingkirkan fraktur atau artritis", "USG atau MRI hanya bila curiga penyebab lain"]], rf: ["Baal atau rasa terbakar (jepitan saraf)", "Nyeri tumit mendadak dengan memar (ruptur fasia)", "Tidak bisa menumpu (fraktur kalkaneus)"], ktrl: ["Nilai nyeri langkah pertama dan kepatuhan peregangan", "Belum membaik setelah 12 bulan terapi konservatif yang baik: pertimbangkan bedah"], prog: "Lebih dari 90% pasien membaik dalam 10 bulan sejak memulai terapi sederhana. Injeksi steroid dibatasi karena dapat menyebabkan ruptur fasia plantaris." },
	konstipasi: { lab: [["Tidak rutin tanpa tanda bahaya", "Hb dan darah samar feses bila ada kecurigaan"], ["TSH, kalsium", "Kolonoskopi bila ada tanda bahaya"]], ktrl: ["Nilai frekuensi dan bentuk feses, serta obat pencetus", "Pemakaian pencahar lama: kurangi pelan-pelan dengan pengawasan"], cegah: ["Cukup serat, minum, dan aktivitas fisik", "BAB pada jam yang sama setiap hari, sekitar 15–45 menit setelah sarapan"], prog: "Banyak kasus membaik dengan perubahan kebiasaan. Bila tidak, obat diberikan untuk jangka pendek dan penyebab sekunder dicari." },
	"dismenore-primer": { lab: [["Diagnosis klinis; tes kehamilan bila haid terlambat"], ["USG panggul bila curiga dismenore sekunder"]], ktrl: ["Nilai respons OAINS setelah beberapa siklus", "Tidak membaik: cari endometriosis atau penyebab lain"], cegah: ["Olahraga teratur", "Mulai OAINS saat awal haid atau sedikit sebelumnya bila siklus teratur"], prog: "Bukan tanda kerusakan organ. Nyeri yang makin berat tiap siklus atau tidak membaik dengan OAINS mengarah ke penyebab sekunder." },
	prediabetes: { rf: ["Gejala klasik: banyak minum, banyak kencing, berat badan turun (periksa diabetes)", "Gula darah sewaktu ≥ 200 mg/dL"] },
};
/** Sumber yang dibaca untuk 9.1. */
export const SUMBER_91: Record<string, { t: string; url: string }> = {
	"stenosis-lumbal": { t: "AAOS OrthoInfo — Lumbar Spinal Stenosis", url: "https://www.orthoinfo.org/bodypart/back/lumbar-spinal-stenosis" }, "rotator-cuff": { t: "AAOS OrthoInfo — Shoulder Impingement/Rotator Cuff Tendinitis", url: "https://www.orthoinfo.org/bodypart/shoulder/shoulder-impingementrotator-cuff-tendinitis" },
	epikondilitis: { t: "AAOS OrthoInfo — Tennis Elbow (Lateral Epicondylitis)", url: "https://www.orthoinfo.org/bodypart/elbow/tennis-elbow-lateral-epicondylitis" }, "trigger-finger": { t: "AAOS OrthoInfo — Trigger Finger", url: "https://www.orthoinfo.org/bodypart/hand-wrist/trigger-finger" },
	fibromialgia: { t: "NIAMS — Fibromyalgia", url: "https://www.niams.nih.gov/health-topics/fibromyalgia" }, "cedera-acl": { t: "AAOS OrthoInfo — Anterior Cruciate Ligament (ACL) Injuries", url: "https://www.orthoinfo.org/diseases--conditions/anterior-cruciate-ligament-acl-injuries" },
	pms: { t: "Office on Women's Health — Premenstrual Syndrome (2026)", url: "https://www.womenshealth.gov/menstrual-cycle/premenstrual-syndrome" }, "fasiitis-plantaris": { t: "AAOS OrthoInfo — Plantar Fasciitis and Bone Spurs", url: "https://www.orthoinfo.org/diseases--conditions/plantar-fasciitis-and-bone-spurs" },
	konstipasi: { t: "NIDDK — Treatment for Constipation (2018)", url: "https://www.niddk.nih.gov/health-information/digestive-diseases/constipation/treatment" },
};
/** Obat yang sudah tertulis di tata laksana penyakitnya tetapi belum tertaut. Dipilih satu per satu; obat yang disebut untuk DIHINDARI tidak dimasukkan. */
export const OBAT_91: Record<string, string[]> = {
	hidrosefalus: ["asetazolamid", "furosemid"], "cerebral-palsy": ["diazepam"], "tics-facialis": ["haloperidol", "risperidon"], als: ["amitriptilin"], siringomielia: ["gabapentin", "amitriptilin"], "tanda-konjungtiva": ["azitromisin"], "retinitis-pigmentosa": ["asetazolamid"], nistagmus: ["gabapentin"], "stenosis-pilorik": ["nacl"], botulisme: ["metronidazol"], "tumor-hati": ["paracetamol"], hirschsprung: ["metronidazol", "ampisilin", "gentamisin"], nec: ["ampisilin", "gentamisin", "metronidazol"], polihidramnion: ["indometasin"], "prolaps-tali-pusat": ["terbutalin"], mieloma: ["deksametason"], "displasia-fibrosa": ["vitd"],
};
